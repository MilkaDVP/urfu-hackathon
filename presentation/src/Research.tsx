import {useState,useEffect} from 'react'
import {QR} from './slides/s8'
import {TreeViz, PermViz, OobViz} from './slides/s4'
import {Ranking,NoiseShare,Scatter,Contrast} from './ui/StudyPlots'
import {TEAM,MENTOR,REPO_URL as repo} from './data/content'
import {controlShare,seeds,avg,fmt,baseAuc,centers,n,rows,methods,levels,correlations,group,rankSet,hits,share,trio,bothWin,individualFalls,allRanks} from './lib/evidence'

const branch='feature/interactive-research-presentation'
const code=repo+'/tree/'+branch
const notebook=code+'/notebooks/heart-disease'
const fileRoot=notebook.replace('/tree/','/blob/')
const papers=['https://doi.org/10.1186/1471-2105-8-25','https://doi.org/10.1186/1471-2105-9-307','https://proceedings.neurips.cc/paper/2019/hash/702cafa3bb4c9c86e4a3b6834b45aedd-Abstract.html']
const order=[0,1,2]
const ext={target:'_blank',rel:'noreferrer'}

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
 const [k,pick]=useTour(0,[1,2],3450,2)
 return <div className="split cover">
   <div><div className="over">УНЦ ИИ № 1</div>
    <h1>Почему <em>шум</em><br/>выше<br/>давления?</h1>
    <p>Можно ли доверять объяснениям ИИ, когда врач решает, кого направить на обследование?</p>
    <b>Кардиология · 4 центра · 920 обследований</b>
   </div>
   <div className="rankDemo">
     <div className="rankHead"><b>Рейтинг модели по MDI</b><span>Доля важности</span></div>
     <Ranking k={k}/>
     <Toggle labels={levels} i={k} pick={pick} name="Тип шума на первом разбиении"/>
     <div className="subtle">Первое разбиение UCI. Заданная корреляция 0.</div>
   </div>
 </div>
}
function Data(){
 return <div className="split dataPage">
   <div><h2>Какой показатель оставить в модели?</h2>
   <p>Команда выбирает данные для прогноза болезни сердца. Пульс внизу рейтинга. Можно ли исключить его из модели?</p>
   <p className="accent">Возможно, другой показатель уже даёт модели ту же информацию.</p></div>
   <div><div className="over"><a {...ext} href="https://doi.org/10.24432/C52P4X">Набор данных UCI Heart Disease ↗</a></div>
   <div className="magnitude mint">{n} <small>обследований</small></div>
   <div className="centers">{centers.map(c=><div key={c.label}><span>{c.label}</span><div className="rail"><i style={{width:100*c.n/centers[0].n+'%'}}/></div><b>{c.n}</b></div>)}</div>
   <div className="subtle">Отслеживаем максимальный пульс при нагрузке.</div></div>
 </div>
}
function Hypotheses(){
 const [j,pick]=useTour(0,[1,2],9100)
 return <>
   <h2>Что меняет место признака?</h2>
   <div className="split hypo">
    <div className="questions">{[
      'Чем больше у шума разных значений, тем выше его оценка при обучении.',
      'Чем точнее копия пульса, тем меньше кажется вклад самого пульса.',
      'Какой эффект сильнее, зависит от метода оценки.'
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
  ['Как признак разделяет группы при обучении?', 'Чем больше порогов, тем легче найти случайное совпадение.','Strobl и др., 2007'],
  ['Насколько вырастет ошибка, если перемешать столбец?', 'Копия может заменить оригинал.','Strobl и др., 2008'],
  ['Помогают ли решения дерева на новых для него строках?', 'Оценка меньше зависит от случайных совпадений при обучении.','Li и др., 2019']
 ]
 return <>
   <h2>Как оценить важность признака?</h2>
   <div className="approaches">{[TreeViz,PermViz,OobViz].map((Chart,i)=>
    <div key={i}>
     <div className="methodHead"><b>{methods[i]}</b><a href={papers[i]} {...ext}>{facts[i][2]} ↗</a></div>
     <Chart on/>
     <h3>{facts[i][0]}</h3>
     <p>{facts[i][1]}</p>
    </div>)}</div>
   <div className="subtle"><a {...ext} href="https://doi.org/10.1023/A:1010933404324">Случайный лес, Breiman, 2001 ↗</a>　 У каждого метода своя шкала. Сравниваем места в рейтинге.</div>
 </>
}
function Design(){
 return <>
 <h2>Как мы сравнили девять условий</h2>
 <div className="split protocol">
   <div><h3>Случайный лес из 36 деревьев</h3>
   <div className="train"><span>645 <small>обучение</small></span><span>275 <small>проверка</small></span></div>
   <p>Сохраняем пропорции центров и классов. Пропуски заполняем по обучающим данным.</p>
   <div className="subtle">В рейтинге 10 показателей, центр, шум и копия пульса.</div></div>
   <div><div className="formula">3 <i>×</i> 3 <i>×</i> 6 <i>=</i> <em>{rows.length}</em></div>
   <div className="lines">{[['Шум','2 значения · 16 значений · непрерывный'],['Связь с копией','0 · 0,50 · 0,95'],['Разбиения','6 повторов каждого условия']].map(([a,b])=><div key={a}><span>{a}</span>{b}</div>)}</div>
   <div className="subtle">Без шума и копии средняя ROC AUC равна {fmt(baseAuc,3)}.</div>
   </div>
 </div>
 </>
}
function ResearchAI(){
 return <>
   <h2>Как мы работали с ИИ</h2>
   <div className="split aiStudy">
     <div className="workchain">
       {[
        ['План исследования','С помощью ИИ разобрали статьи и уточнили три гипотезы.'],
        ['Код и тесты','С Codex написали тесты. Формулу MDI-OOB проверили вручную на одном дереве.'],
        ['Визуализация','С Qwen и Claude подготовили интерактивные графики.']
       ].map(([label,info],i)=><div key={i}><span>0{i+1}</span><div><h3>{label}</h3><p>{info}</p></div></div>)}
     </div>
     <div className="audit">
       <div className="over">Непрерывный шум</div>
       <h3>Почему у шума две оценки MDI?</h3>
       <div className="auditBars">
       {['Контрольный опыт','Данные UCI'].map((title,i)=>{
         const val=i===0?controlShare:share(2)
         return <div key={title}><div><span>{title}</span><b>{fmt(val,2)}%</b></div><div className="rail"><i style={{width:val*10+'%'}}/></div></div>
       })}
       </div>
       <p>Проверили, что предсказывал лес. В первом опыте ответ задали сами, во втором взяли из UCI.</p>
     </div>
   </div>
 </>
}
function Noise(){
 const [k,pick]=useTour(0,[1,2],5500,2)
 return <>
   <h2>Когда шум обгоняет давление?</h2>
   <div className="split result">
   <div><div className="over">Шум выше давления по MDI</div>
    <div className="magnitude coral" key={k}>{hits(k,0)} <small>из {group(k).length}</small></div>
    <Toggle labels={levels} i={k} pick={pick} name="Значения шума"/>
    <div className="sideCounts"><span>По PI <b>{hits(k,1)} из 18</b></span><span>По MDI-OOB <b>{hits(k,2)} из 18</b></span></div>
    <p>Шесть разбиений и три уровня связи с копией дают 18 сравнений.</p>
   </div>
   <NoiseShare k={k} pick={pick}/></div>
 </>
}
function Pair(){
 const [r,pick]=useTour(0,[1,2],6500,2)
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
   <div className="pairDetails"><div className="pairControl"><div className="controlLabel">Связь с копией</div><Toggle labels={correlations} i={r} pick={pick} name="Связь пульса с копией"/></div>
     <Scatter r={r}/>
     <div className="bars">{values.map((v,i)=><div key={i}>
      <div><span>{['Пульс','Копия','Оба вместе'][i]}</span><b>{fmt(v,5)}</b></div>
      <div className="rail"><i style={{width:100*v/.008+'%',background:['var(--mint)','var(--peach)','var(--gold)'][i]}}/></div>
     </div>)}</div>
     <div className="subtle">Полосы показывают средний прирост ошибки Брайера после перемешивания.</div>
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

 return <>
   <h2>Какой фактор сильнее сдвигает рейтинг?</h2>
   <div className="split decision">
    <div><Toggle labels={['Метка UCI','Контрольный опыт']} i={mode} pick={pick} name="Исход исследования"/>
     <h3>{mode?'На искусственном исходе связь сильнее во всех повторах.':'На данных UCI ответ зависит от метода.'}</h3>
     <p>{mode?'В контрольном опыте мы сами задали полезный сигнал. Здесь следим за его местом при добавлении шума и копии.':'Для PI чаще преобладала связь с копией, для MDI — число значений шума.'}</p>
    </div>
    <Contrast sim={mode===1}/>
   </div>
 </>
}
function People(){
 return <>
  <h2>Кто за что отвечал</h2>
  <div className="split people">
   <div><h3>Этапы работы</h3>
     <div className="timeline">{[
       ['1 декабря','Постановка задачи и план исследования',fileRoot+'/cleveland_protocol.ipynb'],
       ['5 декабря','Прототип на 303 записях Cleveland',fileRoot+'/cleveland_protocol.ipynb'],
       ['15 декабря','Графики по всем четырём центрам',repo+'/commit/d4c8710'],
       ['18 декабря','Сравнение методов и выводы',notebook+'/results']
     ].map(([date,title,url])=><a key={date} {...ext} href={url}><span>{date}</span>{title}</a>)}</div>
   </div>
   <div className="roles">{TEAM.map(t=><div key={t.n}><b>{t.name}</b><span>{t.role}</span></div>)}
    <div className="mentor"><b>{MENTOR.name}</b><span>Ментор команды</span></div>
   </div>
  </div>
 </>
}
function End(){
 return <div className="split finish">
  <div><h2>Низкое место <em>может скрывать пользу.</em></h2>
   <div className="advice">{[
    ['Добавьте шум.','Если он высоко по MDI, сравните с PI и MDI-OOB.'],
    ['Перемешайте пару.','Так можно увидеть общий вклад похожих признаков.'],
    ['Сравните прогнозы.','На новых данных сравните ошибки модели с пульсом и без него.']
   ].map(([a,b],i)=><div key={a}><span>0{i+1}</span><div><b>{a}</b> {b}</div></div>)}</div>
   <p>Один набор данных, один тип модели, шесть разбиений. По рейтингу нельзя судить о клинической пользе.</p>
  </div>
  <a className="qr" href={code} {...ext}><QR size={418} url={code}/><b>Код и результаты ↗</b><span>MilkaDVP / urfu-hackathon</span></a>
 </div>
}
export const screens=[Title,Data,Hypotheses,Literature,Design,Noise,Pair,MapView,Dominance,ResearchAI,People,End]
