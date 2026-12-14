import React, {useState} from 'react'
import Papa from 'papaparse'
import {csv,place} from './model.mjs'

const fmt=(x,n=2)=>x==null?'—':x.toFixed(n).replace('.',',').replace('-','−')
const download=(file,rows)=>[file+'.csv','data:text/csv;charset=utf-8,%EF%BB%BF'+encodeURIComponent(
  typeof rows==='string'?rows:Papa.unparse(rows,{escapeFormulae:true})
)]
const methods={mdi:'MDI',oob:'MDI-OOB',pi:'PI'}
const levels=[[2,'2 числа'],[16,'16 чисел'],[0,'Непрерывный']]
const meaning={mdi:'Вклад при обучении',oob:'Вклад на новых строках',pi:'Рост ошибки при перемешивании'}
const names=Object.keys(methods)

function Switch({label,options,selected,onChange}) {
  return <div className="labSwitch" role="group" aria-label={label}>{options.map(([id,text])=>
    <button key={id} aria-pressed={id===selected} onClick={()=>onChange(id)}>{text}</button>
  )}</div>
}

function Indicator({value,lo,hi}) {
  const scale=100/(hi-lo||1)
  return <div className="labBar" aria-hidden="true">
    {lo<0&&<i style={{left:-lo*scale+'%'}}/>}
    {value!=null&&<span style={{left:(Math.min(value,0)-lo)*scale+'%',width:Math.abs(value)*scale+'%'}}/>}
  </div>
}

function QuickModel({cfg,n}) {
  return <p>Случайный лес из {cfg.trees} деревьев. Обучение на {cfg.data.rows.length-n} строках, проверка на {n}. Это один запуск. Пропуски заполняем медианой по обучающим строкам. На слайдах исследование с шестью разбиениями.</p>
}

function Methods() {
  return <dl className="methodText">
    <dt>MDI</dt><dd>Насколько признак помогал деревьям разделять примеры при обучении.</dd>
    <dt>MDI-OOB</dt><dd>Как эти разделения работали на строках, которых дерево не видело.</dd>
    <dt>PI</dt><dd>Насколько выросла ошибка на проверке, когда значения столбца перемешали.</dd>
  </dl>
}

function rankInsight(result,method) {
  const {scores,base,ref}=result
  if(base>=ref)return <>Модель не смогла обойти простой прогноз по частоте классов. Рейтингу пока доверять рано.</>
  const noise=scores.at(-1),ordered=scores.slice().sort((a,b)=>b[method]-a[method])
  const first=ordered[0]
  if(first[method]===ordered[1][method])return <>У нескольких признаков одинаковая оценка. Единственного лидера нет.</>
  if(first===noise)return <>Случайный шум обошёл все признаки. Перепроверьте результат на других данных.</>
  const position=place(scores,noise.j,method)
  const near=method==='mdi' && scores.find(s=>s!==noise && s.mdi!==noise.mdi && fmt(s.mdi*100,1)===fmt(noise.mdi*100,1))
  const text=near ? '«'+near.name+'» и случайный шум почти наравне.'
    : position===scores.length ? 'Случайный шум на последнем месте.'
    : position===scores.length-1 && noise[method]>ordered.at(-1)[method] ? 'Случайный шум обошёл «'+ordered.at(-1).name+'».'
    : 'Случайный шум на '+position+'-м месте из '+scores.length+'.'
  return <>Лидирует <strong>«{first.name}»</strong>. {text}</>
}

function RankBars({scores,method}) {
  const noise=scores.at(-1)
  const sorted=scores.slice().sort((a,b)=>b[method]-a[method])
  const hi=Math.max(0,sorted[0][method]),lo=Math.min(0,sorted.at(-1)[method])
  return <ol className="ranking" aria-label={'Рейтинг по '+methods[method]} key={method}>
    {sorted.map(s=>{
      const value=s[method],pos=place(scores,s.j,method)
      const close=method==='mdi' && scores.some(other=>other.mdi!==value && fmt(other.mdi*100,1)===fmt(value*100,1))
      const score=method==='mdi'?fmt(value*100,close?3:1)+' %':fmt(value,4)
      return <li key={s.j} className={s===noise?'isNoise':''} title={s.name+' · '+fmt(value,6)}>
        <span className="position">{pos}</span>
        <span className="varName">{s===noise?'Шум':s.name}</span>
        <Indicator value={value} hi={hi} lo={lo}/>
        <span className="barNumber">{score}</span>
      </li>
    })}
  </ol>
}

function RankInfo({result,cfg}) {
  const {scores,n,pair}=result
  return <>
    <p>Шум — столбец случайных чисел. Выберите 2, 16 или непрерывный диапазон значений и посмотрите, меняется ли его место.</p>
    <Methods/>
    <h4>Места по трём методам</h4>
    <table><thead><tr><th>Признак</th>{Object.values(methods).map(name=><th key={name}>{name}</th>)}</tr></thead>
      <tbody>{scores.map(s=><tr key={s.j}><td>{s.name}</td>{names.map(m=><td key={m}>{place(scores,s.j,m)}</td>)}</tr>)}</tbody>
    </table>
    <p>Первое место — наивысшая оценка. Для сравнения берём числа до округления. При равных оценках место общее.</p>
    {pair&&<p>Самая связанная пара на обучении — «{scores[pair.a].name}» и «{scores[pair.b].name}» (r = {fmt(pair.r)}). Изменение ошибки при общей перестановке {fmt(pair.pi,4)}, по отдельности {fmt(scores[pair.a].pi,4)} и {fmt(scores[pair.b].pi,4)}.</p>}
    <QuickModel cfg={cfg} n={n}/>
    <p>Ошибка Брайера на проверке у леса {fmt(result.base,4)}, у прогноза с постоянной вероятностью {fmt(result.ref,4)}. Чем меньше, тем лучше. Низкое место само по себе не повод удалять признак.</p>
  </>
}

export function RankView(result,{cfg,method,chooseMethod,changeNoise}) {
  return {
    summary:result&&rankInsight(result,method),
    chart:<>
      <div className="caption">Прогноз · {cfg.data.names[cfg.target]}</div>
      <div className="methodRow">
        <Switch label="Метод оценки" options={Object.entries(methods)} selected={method} onChange={chooseMethod}/>
        <span>{meaning[method]}</span>
      </div>
      {result ? <RankBars scores={result.scores} method={method}/> : <div className="pendingChart"/>}
      <div className="noiseSwitch"><span>Шум</span>
        <Switch label="Число значений шума" options={levels} selected={cfg.K} onChange={changeNoise}/>
      </div>
    </>,
    details:result&&<RankInfo result={result} cfg={cfg}/>,
    file:result&&download('importance',csv(result.scores.slice().sort((a,b)=>b[method]-a[method])))
  }
}

export function RelationView(pairs,isDemo) {
  const best=pairs[0]
  const summary=best.r===null ? 'Недостаточно совместных наблюдений с разными значениями.'
    : Math.abs(best.r)<.05 ? 'Выраженной линейной связи между выбранными столбцами не видно.'
    : isDemo && best.i===0 && best.j===2 ? <>Чем старше пациент, тем ниже в среднем его <strong>максимальный пульс</strong>.</>
    : <>Сильнее всего связаны <strong>«{best.a}» и «{best.b}»</strong>. {best.r<0?'Чем выше первый показатель, тем ниже в среднем второй.':'Оба показателя в среднем растут вместе.'}</>
  return {
    summary,
    chart:<>
      <div className="caption">Корреляция Пирсона</div>
      <div className="relLegend"><span>Обратная</span><span>Прямая</span></div>
      <div className="pairList">
        {pairs.map(p=><div key={p.i+'-'+p.j} className={'pairLine'+(p.r<0?' isNoise':'')} title={p.a+' × '+p.b+' · '+p.n+' строк'}>
          <span>{p.a} × {p.b}</span>
          <Indicator value={p.r} lo={-1} hi={1}/>
          <span className="barNumber">{fmt(p.r)}</span>
        </div>)}
      </div>
    </>,
    details:<>
      <p>Коэффициент Пирсона показывает, как два признака меняются вместе. Ближе к +1 — в одну сторону, к −1 — в противоположные. Около нуля линейная связь слабая.</p>
      <p>Берём только строки, где заполнены оба поля. Прочерк означает, что коэффициент не определён. Корреляция не доказывает причинную связь.</p>
      <table><thead><tr><th>Пара</th><th>Связь с копией</th><th>Строк</th></tr></thead>
        <tbody>{pairs.map(p=><tr key={p.i+'-'+p.j}><td>{p.a} × {p.b}</td><td>{fmt(p.r)}</td><td>{p.n}</td></tr>)}</tbody>
      </table>
    </>,
    file:download('correlations',pairs.map(p=>({'Первый':p.a,'Второй':p.b,'Корреляция':p.r,'Строк':p.n})))
  }
}

function copyInsight(runs) {
  const [base,,last]=runs
  const name=base.scores[base.source].name
  const shifts=names.map(m=>{
    const a=place(base.scores,base.source,m),b=place(last.scores,last.source,m)
    return {a,b,m,d:Math.abs(b-a)}
  }).sort((a,b)=>b.d-a.d)
  const {a,b,m,d}=shifts[0]
  if(!d)return <>При связи 0 и 0,95 у признака <strong>«{name}»</strong> совпадают места по всем трём методам.</>
  return <>По {methods[m]} <strong>«{name}»</strong> при нулевой связи на {a}-м месте, при сильной — на {b}-м.</>
}

function CopyInfo({runs,cfg}) {
  const [active,pick]=useState(2)
  const r=runs[active],{scores,source}=r
  const values=[scores[source].pi,scores.at(-1).pi,r.joint]
  const all=runs.flatMap(s=>[s.scores[s.source].pi,s.scores.at(-1).pi,s.joint])
  const lo=Math.min(0,...all),hi=Math.max(0,...all)
  return <>
    <p>Добавляем искусственный столбец. При нулевой связи в нём случайные числа. При 0,95 это почти копия выбранного показателя. В каждой колонке показано место оригинала.</p>
    <h4>Как меняется ошибка при перемешивании?</h4>
    <Switch label="Целевая корреляция" options={runs.map((s,i)=>[i,fmt(s.rho)])} selected={active} onChange={pick}/>
    <p>Задали связь {fmt(r.rho)}. На проверке получили {fmt(r.observed)}.</p>
    {['Оригинал','Копия','Оба вместе'].map((s,i)=><div className="lossLine" key={s}>
      <span>{s}</span><Indicator value={values[i]} lo={lo} hi={hi}/><span className="barNumber">{fmt(values[i],4)}</span>
    </div>)}
    <p>Чем сильнее выросла ошибка Брайера, тем больше модель опиралась на эти данные. Отрицательная оценка означает, что ошибка снизилась.</p>
    <Methods/>
    <QuickModel cfg={cfg} n={r.n}/>
    <p>Три уровня связи проверяем на тех же строках и при одинаковом шуме ({cfg.K || 'непрерывный'}). Это отдельный опыт с дополнительным столбцом.</p>
  </>
}

export function CopyView(runs,{cfg,column,chooseColumn}) {
  const rows=runs?.flatMap(run=>run.scores.map(s=>({
    'Оригинал':cfg.data.names[column],'Уровни шума':cfg.K||'Непрерывный','Деревья':cfg.trees,'Целевая связь':run.rho,'Связь на проверке':run.observed,
    'Признак':s.name,MDI:s.mdi,'MDI-OOB':s.oob,PI:s.pi,'Место MDI':place(run.scores,s.j,'mdi'),'Место MDI-OOB':place(run.scores,s.j,'oob'),'Место PI':place(run.scores,s.j,'pi'),
    'PI пары':run.joint,'Ошибка Брайера':run.base,'Проверочных строк':run.n
  })))
  return {
    summary:runs&&copyInsight(runs),
    chart:<>
      <label className="caption">Что копируем?
        <select aria-label="Признак для копии" value={column} onChange={e=>chooseColumn(+e.target.value)}>
          {cfg.features.map(i=><option key={i} value={i}>{cfg.data.names[i]}</option>)}
        </select>
      </label>
      <table className="copyGrid">
        <thead><tr><th>Связь с копией</th><th>0</th><th>0,50</th><th>0,95</th></tr></thead>
        <tbody>{names.map(m=><tr key={m}><th>{methods[m]}</th>
          {[0,1,2].map(i=>{
            const r=runs?.[i],rank=r&&place(r.scores,r.source,m)
            return <td key={i} style={{'--tone':rank ? (1-(rank-1)/(r.scores.length-1))*.47+.08 : 0}}>{rank??'…'}</td>
          })}
        </tr>)}</tbody>
      </table>
      <div className="copyNote">Место исходного признака в рейтинге из {cfg.features.length+2}</div>
    </>,
    details:runs&&<CopyInfo runs={runs} cfg={cfg}/>,
    file:rows&&download('copy-experiment',rows)
  }
}
