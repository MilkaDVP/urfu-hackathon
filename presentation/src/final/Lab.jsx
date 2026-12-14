import React,{useState,useRef,useEffect} from 'react'
import {parse,inspect,fit,csv} from './model.mjs'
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
 const cols=React.useMemo(()=>inspect(data),[data])
 const ref=useRef(),report=useRef()
 useEffect(()=>{if(result && window.innerWidth<=900)report.current.scrollIntoView()},[result])
 useEffect(()=>{ref.current.showModal();return ()=>ref.current?.close()},[])
 function edit(change){set({...cfg,...change});warn('');show(null)}
 async function load(file){
  if(!file)return
  try{
   if(file.size>2000000)throw Error('Размер файла до 2 МБ.')
   const data=parse(await file.text()),fields=inspect(data)
   if(!fields.some(c=>c.binary))throw Error('Нет столбца с двумя классами без пропусков.')
   edit({data,title:file.name,target:-1,features:[]})
  }catch(e){warn(e.message+' Сохранена предыдущая таблица.')}
 }
 function run(){
  wait(true);warn('')
  setTimeout(()=>{try{show(fit(data,target,features,trees,K))}catch(e){warn(e.message)}finally{wait(false)}},35)
 }
 return <dialog ref={ref} onCancel={close} aria-label="Анализ данных">
  <header>
   <div className="labBrand"><img src={urfu} className="urfu" alt="УрФУ"/><span>TRUST THE RANK<em>?</em></span></div>
   <div className="labActions"><button aria-label="Сменить тему анализатора" title="Сменить тему" onClick={()=>theme(!dark)}>{dark?'☀':'◐'}</button><button onClick={close}>К слайдам ×</button></div>
  </header>
  <div className="lab">
  <fieldset disabled={busy}>
   <div className="kicker">Настройки анализа</div>
   <div className="sourceControls">
    <label className="pick">Загрузить CSV ↑<input type="file" accept=".csv,.tsv,text/csv" onChange={e=>{load(e.target.files[0]);e.target.value=''}}/></label>
    <button onClick={()=>edit(defaults)}>Пример UCI</button>
   </div>
   <small>Только обезличенные данные. До 5 000 строк, 60 столбцов и 2 МБ. Файл остаётся в браузере.</small>
   <h3>Что предсказываем?</h3>
   <select aria-label="Цель" value={target} onChange={e=>edit({target:+e.target.value,features:[]})}><option disabled value={-1}>Выберите цель</option>{cols.map((c,i)=>c.binary&&<option key={i} value={i}>{c.name}</option>)}</select>
   <h3>Числовые признаки <span>{features.length} / 20</span></h3>
   <div className="checks">{cols.map((c,i)=>i!==target&&c.usable&&<label key={i}><input type="checkbox" disabled={!features.includes(i)&&features.length>=20} checked={features.includes(i)} onChange={e=>edit({features:e.target.checked?[...features,i]:features.filter(j=>j!==i)})}/>{c.name}</label>)}</div>
   <small>Исключите номера строк и столбцы, которые выдают ответ.</small>
   <div className="params"><label>Деревья<select value={trees} onChange={e=>edit({trees:+e.target.value})}>{[16,36,64].map(n=><option key={n}>{n}</option>)}</select></label>
   <label>Шум<select value={K} onChange={e=>edit({K:+e.target.value})}><option value="2">2 значения</option><option value="16">16 значений</option><option value="0">Непрерывный</option></select></label></div>
   <button className="primary" onClick={run}>{busy?'Обучаем лес…':'Рассчитать важность'}</button>
   <div role="alert">{err}</div>
  </fieldset>
  <section ref={report} aria-live="polite">
   <div className="kicker">{title} · {data.rows.length} строк</div>
   {result?<Report result={result}/>:<>
    <h2>Какой признак <em>важнее?</em></h2>
    <p>Сравните три рейтинга и узнайте, какие показатели уступают случайному столбцу.</p>
    <div className="instrument sample">
     <div className="caption">Первые 5 строк <span>{target>=0?'Цель · '+data.names[target]:'Цель не выбрана'}</span></div>
     <div className="preview"><table><thead><tr>{data.names.map((n,j)=><th className={j===target?'goal':''} key={j}>{n}</th>)}</tr></thead><tbody>{data.rows.slice(0,5).map((r,i)=><tr key={i}>{r.map((v,j)=><td key={j} className={j===target?'goal':''}>{v||'—'}</td>)}</tr>)}</tbody></table></div>
    </div>
    <div className="labLinks"><a download="heart-example.csv" href={download(study.demo)}>Скачать пример CSV ↓</a>
    <details><summary>О данных и методе</summary>
    <p>Пример содержит четыре показателя из 920 записей <a href="https://doi.org/10.24432/C52P4X">Heart Disease</a>, Janosi, Steinbrunn, Pfisterer и Detrano (1989), <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. Названия переведены, цель бинарная.</p>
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
 <div className="insight">{flags.length?'Кого опередил шум? '+flags.join('. ')+'. Перепроверьте эти признаки на других разбиениях.':'Шум никого не опередил. Это не гарантирует устойчивости рейтинга.'}</div>
 </div>
 {pair&&<p>Связаны «{scores[pair.a].name}» и «{scores[pair.b].name}» (r = {fmt(pair.r)}). Рост ошибки при перемешивании пары {fmt(pair.pi)}, по одному {fmt(scores[pair.a].pi)} и {fmt(scores[pair.b].pi)}.</p>}
 <div className="labLinks"><a download="importance.csv" href={download(csv(rank(order)))}>Скачать оценки CSV ↓</a>
 <details><summary>Как читать результаты?</summary><p>MDI учитывает разделения при обучении. MDI-OOB оценивает их на строках вне выборки дерева. PI измеряет рост ошибки после перемешивания. При |r| ≥ 0,7 проверяем самую связанную пару. Пропуски заполняем медианой обучения. При равенстве места совпадают. Наведите курсор на место, чтобы увидеть оценку.</p></details></div>
 <small>Ошибка Брайера на {r.n} проверочных строках · лес {fmt(r.base)}, постоянная вероятность {fmt(r.ref)}. Чем меньше, тем лучше. {r.base>=r.ref&&'Лес не улучшил прогноз. Рейтинг ненадёжен.'}</small>
 </>
}
