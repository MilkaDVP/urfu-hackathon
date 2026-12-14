import React from 'react'
import Papa from 'papaparse'
import {place} from './model.mjs'

const fmt=(x,n=2)=>x==null?'—':x.toFixed(n).replace('.',',').replace('-','−')
const link=rows=>'data:text/csv;charset=utf-8,%EF%BB%BF'+encodeURIComponent(Papa.unparse(rows,{escapeFormulae:true}))
const methods={mdi:'MDI',oob:'MDI-OOB',pi:'PI'}

export function Relations({pairs}){
 const best=pairs[0]
 if(!best)return <p>Выберите хотя бы два числовых признака, чтобы сравнить их.</p>
 return <>
  <h2>Связи <em>в таблице</em></h2>
  <p>{best.r===null?'Для расчёта нужны совместные наблюдения и разные значения обоих признаков.':<>Наибольшая по модулю корреляция у пары «{best.a}» и «{best.b}» (<b>r = {fmt(best.r)}</b>). {Math.abs(best.r)<.01?'Линейная связь почти незаметна.':best.r<0?'При росте первого показателя второй в среднем снижается.':'Значения чаще растут вместе.'}</>}</p>
  <div className="instrument relations">
   <div className="relLine relHead"><span>Признаки</span><div><span>−1</span><span>0</span><span>+1</span></div><span>r</span><span>Строк</span></div>
   {pairs.map(({i,j,a,b,r,n})=><div className="relLine" key={i+'-'+j}>
    <span>{a} × {b}</span>
    <div className="axis">{r!==null&&<i style={{left:(50+Math.min(0,r)*50)+'%',width:Math.abs(r)*50+'%',background:r<0?'var(--coral)':'var(--teal)'}}/>}</div>
    <span>{fmt(r)}</span><span>{n}</span>
   </div>)}
  </div>
  <p className="explain">Корреляция Пирсона близка к −1 при обратной связи, к +1 при прямой. Около нуля линейная связь слабая. Для каждой пары берём только заполненные строки. Связь сама по себе не доказывает причину.</p>
  <a download="correlations.csv" href={link(pairs.map(p=>({'Первый':p.a,'Второй':p.b,'Корреляция':p.r,'Строк':p.n})))}>Скачать связи CSV ↓</a>
 </>
}

export function CopyResults({runs,K,trees}){
 const [active,pick]=React.useState(2)
 const r=runs[active],{scores,source}=r
 const original=scores[source],copy=scores.at(-1)
 const vals=[original.pi,copy.pi,r.joint]
 const all=runs.flatMap(s=>[s.scores[s.source].pi,s.scores.at(-1).pi,s.joint])
 const lo=Math.min(0,...all),hi=Math.max(0,...all),span=hi-lo||1
 const rows=runs.flatMap(run=>run.scores.map(s=>({
   'Оригинал':original.name,'Уровни шума':K||'Непрерывный','Деревья':trees,'Целевая связь':run.rho,'Связь на проверке':run.observed,
   'Признак':s.name,MDI:s.mdi,'MDI-OOB':s.oob,PI:s.pi,'Место MDI':place(run.scores,s.j,'mdi'),'Место MDI-OOB':place(run.scores,s.j,'oob'),'Место PI':place(run.scores,s.j,'pi'),
   'PI пары':run.joint,'Ошибка Брайера':run.base,'Проверочных строк':run.n
 })))
 return <>
  <h2>Что меняет <em>копия?</em></h2>
  <p>К признаку «{original.name}» добавили искусственный столбец. Нажмите на силу связи, чтобы увидеть, как меняется ошибка.</p>
  <div className="instrument copyPanel">
   <div className="caption">Место оригинала из {scores.length} · 1 означает лидера</div>
   <table><thead><tr><th>Метод</th>{runs.map((s,i)=><th key={i}><button aria-label={'Целевая корреляция '+fmt(s.rho)} aria-pressed={i===active} onClick={()=>pick(i)}>{fmt(s.rho)}</button></th>)}</tr></thead>
    <tbody>{Object.entries(methods).map(([k,name])=><tr key={k}><td>{name}</td>{runs.map((s,i)=><td key={i} className={i===active?'selected':''}>{place(s.scores,s.source,k)}</td>)}</tr>)}</tbody>
   </table>
   <div className="observed">Задали связь {fmt(r.rho)} · на проверке получили {fmt(r.observed)}</div>
  </div>
  <h3>Как меняется ошибка при перемешивании?</h3>
  {['Оригинал','Копия','Оба вместе'].map((s,i)=><div className="lossLine" key={s}><span>{s}</span><div><span className="origin" style={{left:-100*lo/span+'%'}}/><i style={{left:100*(Math.min(0,vals[i])-lo)/span+'%',width:100*Math.abs(vals[i])/span+'%',background:vals[i]<0?'var(--accent)':'var(--blue)'}}/></div><b>{fmt(vals[i],4)}</b></div>)}
  <p className="explain">{r.joint>Math.max(0,original.pi,copy.pi)?'Если перемешать оба столбца, ошибка растёт сильнее, чем для каждого по отдельности.':'В этом опыте вместе столбцы не дали большего роста ошибки, чем по отдельности.'}</p>
  <div className="labLinks">
   <a download="copy-experiment.csv" href={link(rows)}>Скачать три опыта CSV ↓</a>
   <details><summary>Как устроен опыт?</summary><p>Чем больше выросла ошибка Брайера при перемешивании, тем сильнее модель опиралась на эти данные. Отрицательная оценка означает, что после перемешивания ошибка снизилась. При 0 новый столбец содержит случайные числа. При 0,50 и 0,95 он всё больше похож на оригинал. Заданная корреляция может отличаться от наблюдаемой на {r.n} проверочных строках. Если на проверке нет разброса, вместо коэффициента стоит прочерк. Во всех трёх опытах сохраняются исходные строки, шум, выборки для деревьев и порядок перестановок. Одно разбиение даёт предварительный результат.</p></details>
  </div>
 </>
}
