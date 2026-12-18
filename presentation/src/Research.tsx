import {useState,useEffect} from 'react'
import {QR} from './slides/s8'
import {TEAM,MENTOR,REPO_URL as repo} from './data/content'
import {seeds,avg,fmt,baseAuc,centers,n,rows,methods,levels,correlations,group,rankSet,hits,share,trio,bothWin,individualFalls,compare,allRanks,comparisons} from './lib/evidence'

const branch='feature/interactive-research-presentation'
const code=repo+'/tree/'+branch
const notebook=code+'/notebooks/heart-disease'
const fileRoot=notebook.replace('/tree/','/blob/')
const papers=['https://doi.org/10.1186/1471-2105-8-25','https://doi.org/10.1186/1471-2105-9-307','https://proceedings.neurips.cc/paper/2019/hash/702cafa3bb4c9c86e4a3b6834b45aedd-Abstract.html']
const ext={target:'_blank',rel:'noreferrer'}
const order=[0,1,2]

function Toggle({labels,i,pick,name}:{labels:string[],i:number,pick:(v:number)=>void,name:string}){
 return <div className="choose" role="group" aria-label={name}>{labels.map((v,j)=>
   <button key={j} aria-pressed={i===j} onClick={()=>pick(j)}>{v}</button>)}</div>
}
// One guided pass. The first manual selection takes precedence over playback.
function useTour(start:number,steps:number[],delay=5100,still=start):[number,(i:number)=>void]{
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 const [value,set]=useState(reduced?still:start),[manual,stop]=useState(false)
 const sequence=steps.join(',')
 useEffect(()=>{
   if(manual||matchMedia('(prefers-reduced-motion: reduce)').matches)return
   const ids=sequence.split(',').map((v,i)=>setTimeout(()=>set(+v),delay*(i+1)))
   return ()=>ids.forEach(clearTimeout)
 },[manual,sequence,delay])
 return [value,(i)=>{stop(true);set(i)}]
}
function Title(){
 const [active,pick]=useState(2)
 const x=[78,425,772],y=(v:number)=>80+(v-7)*80
 const line=(values:number[])=>'M'+x[0]+' '+y(values[0])+values.slice(1).map((v,i)=>{
    const middle=(x[i]+x[i+1])/2
    return ' C'+middle+' '+y(values[i])+' '+middle+' '+y(v)+' '+x[i+1]+' '+y(v)
 }).join('')
 return <div className="split cover">
   <div><div className="over">УНЦ ИИ № 1</div>
    <h1>Может ли<br/><em>шум</em> обойти<br/>давление?</h1>
    <p>Как число значений и связь признаков меняют их важность для модели</p>
    <b>LARP-DISRUPT PDLC</b>
   </div>
   <div className="traces">
    <div className="key"><span className="mint">Давление</span><span className="coral">Случайный шум</span></div>
    <svg viewBox="0 0 850 636" role="img" aria-label="Среднее место по MDI. Чем выше линия, тем выше место.">
    {x.map(v=><path key={v} d={'M'+v+' 45V592'} stroke="#ffffff30" strokeDasharray="4 9"/>)}
    {(['pressure','noise'] as const).map(f=>{
     const lines=group(0).map(row=>order.map(k=>group(k,row.r).find(a=>a.seed===row.seed)!.m[0][f]))
     const means=order.map(k=>avg(lines.map(a=>a[k])))
     return <g key={f} style={{color:f==='noise'?'var(--peach)':'var(--mint)'}}>
       {lines.map((l,i)=><path d={line(l)} key={i} className="trail" pathLength={1} stroke="currentColor" strokeWidth="2" fill="none" opacity=".15"/>)}
       <path d={line(means)} className="trail glowLine" pathLength={1} stroke="currentColor" strokeWidth="7" strokeLinecap="round" fill="none"/>
       {means.map((v,i)=><g key={i}><circle cx={x[i]} cy={y(v)} r={i===active?13:8} fill="currentColor"/>
        {i===active&&<text style={{paintOrder:"stroke",stroke:"#202c27",strokeWidth:9}} x={x[i]} y={y(v)+(v>9.3?64:-31)} textAnchor="middle" fill="currentColor" fontSize="39">{fmt(v)}</text>}</g>)}
     </g>
    })}
    </svg>
    <div className="traceButtons">{['2 значения','16 значений','Непрерывный'].map((l,i)=><button key={i} aria-pressed={i===active} onClick={()=>pick(i)}>{l}</button>)}</div>
    <div className="subtle">Среднее место среди 13 признаков по MDI. Выше значит важнее.</div>
   </div>
 </div>
}
function Data(){
 return <div className="split dataPage">
   <div><h2>Какой показатель оставить в модели?</h2>
   <p>Исследователь строит модель прогноза болезни сердца. Допустим, пульс внизу рейтинга. Можно ли убрать его из модели?</p>
   <p className="accent">Проверим, что могло изменить его место.</p></div>
   <div><div className="over"><a {...ext} href="https://doi.org/10.24432/C52P4X">Набор данных UCI Heart Disease ↗</a></div>
   <div className="magnitude mint">{n} <small>обследований</small></div>
   <div className="centers">{centers.map(c=><div key={c.label}><span>{c.label}</span><div className="rail"><i style={{width:100*c.n/centers[0].n+'%'}}/></div><b>{c.n}</b></div>)}</div>
   <div className="subtle">Отслеживаем максимальный пульс при нагрузке.</div></div>
 </div>
}
function Hypotheses(){
 const [j,pick]=useTour(0,[1,2],12800)
 return <>
   <h2>Что меняет место признака?</h2>
   <div className="split hypo">
    <div className="questions">{[
      'Чем больше у шума разных значений, тем выше его оценка при обучении.',
      'Когда у пульса есть копия, его вклад по отдельности кажется меньше.',
      'Преобладающий эффект зависит от метода оценки.'
    ].map((text,i)=><button key={i} onClick={()=>pick(i)} aria-pressed={j===i}>
      <span>H{i+1}</span><div>{text}</div>
    </button>)}</div>
    <div key={j} className="example appear">
    {j===0?<><div className="over">Кардинальность</div><h3>Сколько разных чисел в столбце?</h3>
     <div className="samples">{[[0,1,1,0,1],[.14,.36,.25,.87,.61]].map((v,i)=>
      <div key={i}><span>{i?'Непрерывный шум':'Два значения'}</span><div>{v.map((a,b)=><i key={b} style={{background:'rgba(250,158,124,'+(.10+a*.36)+')'}}>{fmt(a,i?2:0)}</i>)}</div></div>)}</div>
     <div className="subtle">Пример. Больше значений дают дереву больше порогов для разделения строк.</div></>
    :j===1?<><div className="over">Корреляция</div><h3>Один сигнал в двух столбцах</h3>
     <svg viewBox="0 0 700 225" className="waves" role="img" aria-label="Схема пульса и похожего на него столбца">
      {[0,1].map(i=><polyline key={i} fill="none" stroke={i?'var(--peach)':'var(--mint)'} strokeWidth={5} points={[110,90,120,178,122,131,82,60,90,145,183,120,91,104].map((v,t)=>[18+50*t,v+(i?18*Math.sin(t*21)+17:0)].join(',')).join(' ')}/>)}
     </svg><div className="subtle">Схема. Если перемешать только пульс, модель может опереться на его копию.</div></>
    :<><div className="over">Сравнение</div><h3>Что сильнее сдвигает пульс в рейтинге?</h3><div className="contrast"><span className="coral">Число значений шума</span><i>или</i><span className="mint">Связь пульса с копией</span></div><div className="subtle">Меняем один фактор, остальные условия сохраняем.</div></>}
    </div>
   </div>
 </>
}
function Literature(){
 const facts=[
 ['MDI','Насколько признак разделяет классы при обучении?','Много порогов дают шуму больше шансов.','Strobl и др., 2007'],
 ['PI','Как вырастет ошибка, если перемешать столбец на проверке?','Копия может заменить оригинал.','Strobl и др., 2008'],
 ['MDI-OOB','Помогло ли разделение на новых для дерева строках?','Меньше риск переоценить шум. Оценка зависит от выборки.','Li и др., 2019']
 ]
 return <>
  <h2>Три способа оценить важность</h2>
  <div className="methodTable"><div><span>Метод</span><span>Что измеряем</span><span>Что учитывать</span></div>
   {facts.map(([name,question,risk,author],i)=><div key={name}>
    <section><strong>{name}</strong><a {...ext} href={papers[i]}>{author} ↗</a></section><span>{question}</span><span>{risk}</span>
   </div>)}
  </div>
  <div className="subtle"><a {...ext} href="https://doi.org/10.1023/A:1010933404324">Случайный лес, Breiman, 2001 ↗</a>　 Оценки на разных шкалах, поэтому сравниваем места.</div>
 </>
}
function Design(){
 return <>
 <h2>Одни и те же строки, девять условий</h2>
 <div className="split protocol">
   <div><h3>Случайный лес из 36 деревьев</h3>
   <div className="train"><span>645 <small>обучение</small></span><span>275 <small>проверка</small></span></div>
   <p>Сохраняем пропорции центров и классов. Пропуски заполняем по обучающим данным.</p>
   <div className="subtle">В рейтинге 10 показателей, центр, шум и копия пульса.</div></div>
   <div><div className="formula">3 <i>×</i> 3 <i>×</i> 6 <i>=</i> <em>{rows.length}</em></div>
   <div className="lines">{[['Шум','2 значения, 16 или непрерывный'],['Связь с копией','0, 0,50 или 0,95'],['Разбиения','6 повторов каждого условия']].map(([a,b])=><div key={a}><span>{a}</span>{b}</div>)}</div>
   <div className="subtle">Без шума и копии средняя ROC AUC равна {fmt(baseAuc,3)}.</div>
   </div>
 </div>
 <div className="aiLine"><b>Роль ИИ</b><span>ИИ помог с кодом и графиками. Мы сверили формулу на одном дереве вручную и повторили расчёты по коду ноутбука.</span></div>
 </>
}
function Noise(){
 const [k,pick]=useTour(0,[1,2],7100,2)
 return <>
   <h2>Когда шум обгоняет давление?</h2>
   <div className="split result">
   <div><div className="over">Сравнения по MDI</div>
    <div className="magnitude coral" key={k}>{hits(k,0)} <small>из {group(k).length}</small></div>
    <h3>{k===2?'Шум обошёл давление в большинстве сравнений.':'Здесь давление каждый раз выше шума.'}</h3>
    <p>Средняя доля важности шума по MDI выросла с {fmt(share(0),2)}% до {fmt(share(2),2)}%.</p>
   </div>
   <div><Toggle labels={levels} i={k} pick={pick} name="Значения шума"/>
    <div className="counts">{methods.map((m,i)=><div key={m}>
     <div><b>{m}</b><span>{hits(k,i)} из 18</span></div>
     <div className="blocks">{group(k).map(a=><i key={a.seed+'-'+a.r} className={a.m[i].noise<a.m[i].pressure?'win':''}
      title={'Разбиение '+a.seed+', связь '+correlations[a.r]+'. Шум '+a.m[i].noise+', давление '+a.m[i].pressure}/>)}</div>
    </div>)}</div>
    <div className="subtle">Оранжевый квадрат означает, что шум обошёл давление. Каждая тройка показывает одно разбиение при трёх уровнях связи.</div>
   </div></div>
 </>
}
function Pair(){
 const [r,pick]=useTour(0,[1,2],8300,2)
 const values=trio(r)
 return <>
   <h2>Копия скрывает вклад пульса</h2>
   <div className="split result">
   <div>
    <div className="over">Совместное перемешивание</div>
    <div className="magnitude mint" key={r}>{fmt(values[2]/values[0],2)}×</div>
    <h3>Прирост ошибки для пары по сравнению с одним пульсом</h3>
    <p>{r===2?<>Во всех <strong>{bothWin} сравнениях</strong> пара влияла сильнее каждого столбца по отдельности.</>:<>При переходе от 0 к 0,95 вклад пульса по PI снизился в <strong>{individualFalls} из 18</strong> сравнений.</>}</p>
   </div>
   <div><div className="controlLabel">Связь пульса с копией</div><Toggle labels={correlations} i={r} pick={pick} name="Связь пульса с копией"/>
     <div className="bars">{values.map((v,i)=><div key={i}>
      <div><span>{['Пульс','Копия','Оба вместе'][i]}</span><b>{fmt(v,5)}</b></div>
      <div className="rail"><i style={{width:100*v/.008+'%',background:['var(--mint)','var(--peach)','var(--gold)'][i]}}/></div>
     </div>)}</div>
     <div className="subtle">Длина полосы показывает средний прирост ошибки Брайера после перемешивания. Чем он больше, тем важнее данные для прогноза.</div>
   </div></div>
 </>
}
function MapView(){
 const [m,method]=useState(1),[cell,select]=useState(2)
 const k=Math.floor(cell/3),r=cell%3
 const values=rankSet(k,r,m)
 return <>
   <h2>Как меняется место пульса?</h2>
   <div className="split heatpage"><div>
    <div className="over">Среднее место из 13 по методу {methods[m]}</div>
    <table className="heatmap"><thead><tr><th>Шум</th><th colSpan={3}>Связь с копией</th></tr>
      <tr><th/>{correlations.map(c=><th key={c}>{c}</th>)}</tr></thead>
      <tbody>{levels.map((text,i)=><tr key={i}><th>{text}</th>{order.map(j=>{
       const v=avg(rankSet(i,j,m))
       return <td key={j}><button style={{background:'rgba(159, 231, 207,'+(.11+(13-v)*.059)+')'}}
         aria-label={text+', связь '+correlations[j]+', место '+fmt(v,2)} aria-pressed={i===k&&j===r}
         onClick={()=>select(3*i+j)}>{fmt(v,2)}</button></td>
      })}</tr>)}</tbody>
    </table>
    <div className="subtle">Чем меньше число, тем выше место. Выберите ячейку для разбора.</div>
   </div>
   <div className="inspect">
    <Toggle labels={methods} i={m} pick={method} name="Метод оценки важности"/>
    <div className="over">Шесть разбиений</div>
    <div key={cell+'-'+m} className="observed appear">{values.map((v,i)=><span key={i} title={'Разбиение '+seeds[i]}>{v}</span>)}</div>
    <p>При связи {correlations[r]} среднее место <strong className="mint">{fmt(avg(values),2)}</strong>. При связи {r?'0':'0,95'} и том же шуме получаем <strong>{fmt(avg(rankSet(k,r?0:2,m)),2)}</strong>.</p>
    <a className="dataLink" {...allRanks}>Скачать все оценки CSV ↓</a>
   </div></div>
 </>
}
function Dominance(){
 const [mode,pick]=useState(0)
 const groups=order.map(i=>compare(i,mode===1))
 return <>
   <h2>Какой фактор сильнее сдвигает рейтинг?</h2>
   <div className="split decision">
    <div><Toggle labels={['Метка UCI','Контрольный опыт']} i={mode} pick={pick} name="Исход исследования"/>
     <h3>{mode?'На искусственном исходе связь сильнее во всех повторах.':'На данных UCI ответ зависит от метода.'}</h3>
     <p>{mode?'В контрольном опыте мы сами задали полезный сигнал. Здесь измеряем место этого сигнала и добавляем его копию.':'По PI чаще преобладает связь с копией. По MDI чаще преобладает число значений шума.'}</p>
    </div>
    <div>
     <div className="legend"><span>Связь с копией</span><span>Число значений шума</span><span>Поровну</span></div>
     <div className="compare">{groups.map((g,i)=><div key={i}><b>{methods[i]}</b>
       {g.map(a=><i key={a.seed} className={a.winner} title={'Разбиение '+a.seed+'. Сдвиг от шума '+fmt(a.k,2)+', от связи '+fmt(a.r,2)}
        aria-label={a.winner==='corr'?'Связь':a.winner==='noise'?'Шум':'Поровну'}/>)}
       <strong>{g.filter(a=>a.winner==='corr').length}/6</strong>
     </div>)}</div>
     <div className="subtle">Одна точка соответствует разбиению. Справа указано, сколько раз связь с копией сильнее меняла место признака.</div>
    </div>
   </div>
 </>
}
function People(){
 return <>
  <h2>Кто за что отвечал</h2>
  <div className="split people">
   <div><h3>LARP-DISRUPT PDLC</h3>
     <div className="timeline">{[
       ['1 декабря','Протокол и задачи в GitHub',repo+'/issues/2'],
       ['5 декабря','Прототип на 303 записях Cleveland',fileRoot+'/cleveland_protocol.ipynb'],
       ['15 декабря','Графики по всем четырём центрам',repo+'/commit/d4c8710'],
       ['18 декабря','Повторный расчёт по коду команды',fileRoot+'/verify_final.py']
     ].map(([date,title,url])=><a key={date} {...ext} href={url}><span>{date}</span>{title}</a>)}</div>
   </div>
   <div className="roles">{TEAM.map(t=><div key={t.n}><b>{t.name}</b><span>{t.role}</span></div>)}
    <div className="mentor"><b>{MENTOR.name}</b><span>Ментор команды</span></div>
   </div>
  </div>
 </>
}
function Proof(){
 const [checked,check]=useState(false)
 return <>
   <h2>От исходных данных до графика</h2>
   <div className="split proof">
    <div>
      <div className="proofLinks">{[
       ['Исходные данные','920 обследований',notebook+'/datasets'],
       ['Код эксперимента','Ноутбук команды',fileRoot+'/heart_disease_importance_baseline.ipynb'],
       ['Результаты','Таблицы CSV',notebook+'/results'],
       ['Код графиков','Расчёт и отрисовка',code+'/presentation/src'],
       ['GitHub Issues','6 из 15 задач закрыты',repo+'/issues?q=is%3Aissue'],
      ].map(([title,value,url])=><a key={title} {...ext} href={url}><b>{title}</b><span>{value} ↗</span></a>)}</div>
      <div className="subtle">Протокол и серия из 9 условий готовы. В планах независимая проверка MDI-OOB.</div>
    </div>
    <div>
      <div className="over">{checked?'MDI при непрерывном шуме':'Воспроизведение эксперимента'}</div>
      {checked?<div className="proofGrid appear">
        <div><b>Связь</b>{seeds.map((_,i)=><span key={i}>{i+1}</span>)}</div>
        {correlations.map((r,j)=><div key={r}><b>{r}</b>{group(2,j).map(a=>
          <span key={a.seed} className={a.m[0].noise<a.m[0].pressure?'higher':''}>{a.m[0].noise} / {a.m[0].pressure}</span>)}</div>)}
        <p><strong className="coral">{hits(2,0)} из 18.</strong> Слева место шума, справа давления. В каждом столбце одно разбиение.</p>
      </div>:<><h3>При повторном запуске совпали все {rows.length * 3 * 13} оценок важности.</h3>
       <p>Команда повторного запуска</p>
       <a className="command" {...ext} href={code+'#readme'}>python verify_final.py</a></>}
      <div className="buttons"><button className="action" onClick={()=>check(!checked)}>{checked?'К инструкции':'Проверить по CSV'}</button>
       <a className="dataLink" {...comparisons}>Сравнения CSV ↓</a></div>
   </div></div>
 </>
}
function End(){
 return <div className="split finish">
  <div><h2>Прежде чем исключать признак, <em>проверьте его.</em></h2>
   <div className="advice">{[
    ['Добавьте шум.','Если он высоко по MDI, сравните с PI и MDI-OOB.'],
    ['Перемешайте пару.','Так можно увидеть общий вклад похожих признаков.'],
    ['Повторите расчёт.','Проверьте качество модели без признака на новых данных.']
   ].map(([a,b],i)=><div key={a}><span>0{i+1}</span><div><b>{a}</b> {b}</div></div>)}</div>
   <p>Один набор данных, один тип модели, шесть разбиений. По рейтингу нельзя судить о клинической пользе.</p>
  </div>
  <a className="qr" href={code} {...ext}><QR size={418} url={code}/><b>Код и результаты ↗</b><span>MilkaDVP / urfu-hackathon</span></a>
 </div>
}
export const screens=[Title,Data,Hypotheses,Literature,Design,Noise,Pair,MapView,Dominance,People,Proof,End]
