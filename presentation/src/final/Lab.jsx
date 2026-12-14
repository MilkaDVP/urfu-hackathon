import React,{useState,useRef,useEffect} from 'react'
import {parse,inspect,associations,csv} from './model.mjs'
import AnalysisWorker from './analysis.worker.js?worker&inline'
import {Relations,CopyResults} from './Relations'
import study from './study.json'
import urfu from '../logo.png'
import './lab.css'

const demo=parse(study.demo)
const methods={mdi:'MDI',oob:'MDI-OOB',pi:'PI'}
const fmt=n=>n.toFixed(4).replace('.',',')
const download=s=>'data:text/csv;charset=utf-8,%EF%BB%BF'+encodeURIComponent(s)
const defaults={data:demo,title:'UCI Heart Disease',target:4,features:[0,1,2,3],trees:36,K:16}
export default function Lab({close,dark,theme}){
 const [cfg,set]=useState(defaults),[result,show]=useState(null),[err,warn]=useState(''),[busy,wait]=useState(false)
 const {data,title,target,features,trees,K}=cfg
 const [view,setView]=useState('data'),[runs,saveRuns]=useState(null),[column,choose]=useState(2)
 const worker=useRef(null)
 const pairs=React.useMemo(()=>associations(data,features),[data,features])
 const focus=features.includes(column)?column:features[0]
 const cols=React.useMemo(()=>inspect(data),[data])
 const options=cols.flatMap((c,i)=>i!==target&&c.usable?[i]:[])
 const ref=useRef(),report=useRef(),settings=useRef()
 useEffect(()=>{if(view!=='data'&&innerWidth<=900)report.current.scrollIntoView({block:'start'})},[view,result,runs])
 useEffect(()=>{const dialog=ref.current;dialog.showModal();return ()=>{worker.current?.terminate();dialog.close()}},[])
 function edit(change){
   set({...cfg,...change});warn('');show(null);saveRuns(null)
   if(view!=='relations'||change.data||change.target!=null)setView('data')
   if(change.data||change.target!=null)choose(change.data===demo?2:-1)
 }
 async function load(file){
  if(!file)return
  try{
   if(file.size>2000000)throw Error('Размер файла до 2 МБ.')
   const data=parse(await file.text()),fields=inspect(data)

   const targets=fields.flatMap((f,i)=>f.binary?[i]:[])
   const target=targets.length===1&&fields.some((c,i)=>i!==targets[0]&&c.usable)?targets[0]:-1
   edit({data,title:file.name,target,features:[]})
  }catch(e){warn(e.message+' Сохранена предыдущая таблица.')}
 }
 function run(kind){
  warn('')
  if(kind==='relations'&&features.length<2){
   warn('Для корреляции отметьте хотя бы два числовых признака.')
   settings.current.scrollIntoView({block:'start'})
   return
  }
  if(kind==='relations'||kind==='data'||(kind==='rank'&&result)||(kind==='copy'&&runs)){
    setView(kind)
    if(innerWidth<=900)report.current.scrollIntoView()
    return
  }
  if(target<0||!features.length){
   warn(target<0?'Для модели нужна цель с двумя классами без пропусков. Корреляции доступны без цели.':'Сначала отметьте числовые признаки.')
   settings.current.scrollIntoView({block:'start'})
   return
  }

  wait(kind)
  function done({value,error}){
   worker.current?.terminate();worker.current=null;wait(false)
   if(error){warn(error);settings.current.scrollIntoView({block:'start'});return}
   if(kind==='copy')saveRuns(value)
   else show(value)
   setView(kind)
  }
  try{
   const w=new AnalysisWorker()
   worker.current=w
   w.onmessage=e=>done(e.data)
   w.onerror=()=>done({error:'Не удалось запустить расчёт. Откройте страницу в современном браузере.'})
   w.postMessage({cfg,column:kind==='copy'?focus:null})
  }catch(e){done({error:e.message})}
 }
 return <dialog ref={ref} onCancel={close} aria-label="Анализ данных">
  <header>
   <div className="labBrand"><img src={urfu} className="urfu" alt="УрФУ"/><span>TRUST THE RANK<em>?</em></span></div>
   <div className="labActions"><button aria-label="Сменить тему анализатора" title="Сменить тему" onClick={()=>theme(!dark)}>{dark?'☀':'◐'}</button><button onClick={close}>К слайдам ×</button></div>
  </header>
  <div className="lab">
  <fieldset ref={settings} disabled={!!busy}>
   <div className="kicker">Настройки анализа</div>
   <div className="sourceControls">
    <label className="pick">Загрузить CSV ↑<input type="file" accept=".csv,.tsv,text/csv" onChange={e=>{load(e.target.files[0]);e.target.value=''}}/></label>
    <button onClick={()=>edit(defaults)}>Пример UCI</button>
   </div>
   <small>Только обезличенный CSV до 2 МБ. Файл остаётся в браузере.</small>
   <div role="alert">{err}</div>
   <h3>Что предсказываем?</h3>
   <select aria-label="Цель" value={target} onChange={e=>edit({target:+e.target.value,features:features.filter(i=>i!==+e.target.value)})}><option value={-1}>{cols.some(c=>c.binary)?'Без цели · только связи':'Нет цели с двумя классами'}</option>{cols.map((c,i)=>c.binary&&<option key={i} value={i}>{c.name}</option>)}</select>
   <h3>Числовые признаки <span>{features.length} / 20</span></h3>
   {data!==demo&&options.length>1&&options.length<=20&&<button className="selectAll" onClick={()=>edit({features:features.length===options.length?[]:options})}>{features.length===options.length?'Снять все отметки':'Выбрать все числовые'}</button>}
   <div className="checks">{cols.map((c,i)=>i!==target&&c.usable&&<label key={i}><input type="checkbox" disabled={!features.includes(i)&&features.length>=20} checked={features.includes(i)} onChange={e=>edit({features:e.target.checked?[...features,i]:features.filter(j=>j!==i)})}/>{c.name}</label>)}</div>
   <small>{cols.some((c,i)=>i!==target&&c.usable)?'Не выбирайте ID и столбцы с ответом.':'Нет подходящих числовых признаков.'}</small>
   <div className="params"><label>Деревья<select value={trees} onChange={e=>edit({trees:+e.target.value})}>{[16,36,64].map(n=><option key={n}>{n}</option>)}</select></label>
   <label>Значения шума<select value={K} onChange={e=>edit({K:+e.target.value})}><option value="2">2 значения</option><option value="16">16 значений</option><option value="0">Непрерывный</option></select></label></div>
   <button className="primary" onClick={()=>run('rank')}>{busy==='rank'?'Обучаем лес…':'Рассчитать важность'}</button>
   <div className="copySetup">
    <h3>Корреляция с копией</h3>
    <select aria-label="Признак для копии" disabled={!features.length} value={focus??''} onChange={e=>{choose(+e.target.value);saveRuns(null);warn('');if(view==='copy')setView('data')}}>
     {!features.length&&<option value="">Сначала отметьте признаки</option>}
     {features.map(i=><option key={i} value={i}>{data.names[i]}</option>)}
    </select>
    <button onClick={()=>run('copy')}>{busy==='copy'?'Сравниваем три модели…':'Сравнить 0 · 0,50 · 0,95'}</button>
   </div>

  </fieldset>
  <section ref={report} aria-live="polite">
   <div className="labTitle"><div className="kicker">{title} · {data.rows.length} строк</div><button onClick={()=>ref.current.scrollTo({top:0})}>↑ Настройки</button></div>
   <div className="labTabs" aria-label="Разделы анализатора">
   {Object.entries({data:'Таблица',rank:'Рейтинг',relations:'Корреляции',copy:'Опыт с копией'}).map(([key,label])=><button key={key} disabled={!!busy} aria-pressed={view===key} onClick={()=>run(key)}>{label}</button>)}
   </div>
   {busy&&<div role="status">{busy==='copy'?'Обучаем три леса на одном разбиении…':'Сравниваем три метода…'}</div>}
   {view==='relations'?<Relations pairs={pairs}/>:view==='copy'&&runs?<CopyResults runs={runs} K={K} trees={trees}/>:view==='rank'&&result?<Report result={result}/>:<>
    <h2>Какой признак <em>важнее?</em></h2>
    <p>{data===demo?'Посмотрите, какие признаки связаны, или проверьте, как копия пульса изменит его место в рейтинге.':'Отметьте два числовых признака для просмотра корреляций. Для обучения модели выберите также цель с двумя классами.'}</p>
    <div className="instrument sample">
     <div className="caption">Первые 5 строк <span>{target>=0?'Цель · '+data.names[target]:'Цель не выбрана'}</span></div>
     <div className="preview"><table><thead><tr>{data.names.map((n,j)=><th className={j===target?'goal':''} key={j}>{n}</th>)}</tr></thead><tbody>{data.rows.slice(0,5).map((r,i)=><tr key={i}>{r.map((v,j)=><td key={j} className={j===target?'goal':''}>{v||'—'}</td>)}</tr>)}</tbody></table></div>
    </div>
    <div className="labLinks"><a download="heart-example.csv" href={download(study.demo)}>Скачать пример CSV ↓</a>
    <details><summary>О данных и методе</summary>
    <p>Формат CSV — от 40 до 5 000 строк и до 60 столбцов. В каждом классе нужно хотя бы 10 строк. Пример содержит четыре показателя из 920 записей <a href="https://doi.org/10.24432/C52P4X">Heart Disease</a>, Janosi, Steinbrunn, Pfisterer и Detrano (1989), <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. Названия переведены, цель бинарная.</p>
    <p>Быстрый расчёт использует одно разбиение 70/30. В исследовании на слайдах больше признаков и шесть разбиений.</p></details></div>
    </>}
  </section></div></dialog>
}
function Report({result:r}){
 const {scores,pair}=r
 const [order,sort]=useState("pi")
 const rank=k=>scores.slice().sort((a,b)=>b[k]-a[k])
 const noise=scores[scores.length-1]
 const flags=Object.entries(methods).flatMap(([k,name])=>{
   const below=scores.filter(s=>s[k]<noise[k])
   return below.length?[name+' — '+below.map(s=>s.name).join(', ')]:[]
 })
 return <>
 <h2>Места в <em>рейтинге</em></h2>
 <p>Первое место означает самую высокую оценку. Нажмите на метод, чтобы отсортировать признаки.</p>
 <div className="instrument scorePanel">
 <table><thead><tr><th>Признак</th>{Object.entries(methods).map(([k,m])=><th key={k} aria-sort={order===k?'ascending':'none'}><button onClick={()=>sort(k)} aria-pressed={order===k}>{m}{order===k?' ↑':''}</button></th>)}</tr></thead><tbody>
 {rank(order).map(s=><tr key={s.j} className={s.j===noise.j?'noise':''}><td>{s.name}</td>{Object.keys(methods).map(k=>{
 const pos=1+scores.filter(t=>t[k]>s[k]).length
 return <td key={k} className={pos===1?'top':''} title={fmt(s[k])}><span>{pos}</span></td>
 })}</tr>)}</tbody></table>
 <div className="insight">{flags.length?'Шум выше следующих признаков. '+flags.join('. ')+'. Перепроверьте эти признаки на других разбиениях.':'Шум никого не опередил. Это не гарантирует устойчивости рейтинга.'}</div>
 </div>
 {pair&&<p>Связаны «{scores[pair.a].name}» и «{scores[pair.b].name}» (r = {fmt(pair.r)}). Рост ошибки при перемешивании пары {fmt(pair.pi)}, по одному {fmt(scores[pair.a].pi)} и {fmt(scores[pair.b].pi)}.</p>}
 <div className="labLinks"><a download="importance.csv" href={download(csv(rank(order)))}>Скачать оценки CSV ↓</a>
 <details><summary>Как читать результаты?</summary><p>MDI учитывает разделения при обучении. MDI-OOB оценивает их на строках вне выборки дерева. PI измеряет рост ошибки после перемешивания. При |r| ≥ 0,7 проверяем самую связанную пару. Пропуски заполняем медианой обучения. При равенстве места совпадают. Наведите курсор на место, чтобы увидеть оценку.</p></details></div>
 <small>Ошибка Брайера на {r.n} проверочных строках · лес {fmt(r.base)}, постоянная вероятность {fmt(r.ref)}. Чем меньше, тем лучше. {r.base>=r.ref&&'Лес не улучшил прогноз. Рейтинг ненадёжен.'}</small>
 </>
}
