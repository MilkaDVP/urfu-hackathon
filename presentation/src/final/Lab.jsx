import React,{useState,useRef,useEffect} from 'react'
import {parse,inspect,fit,csv} from './model.mjs'
import study from './study.json'

const demo=parse(study.demo)
const methods={mdi:'MDI',oob:'MDI-OOB',pi:'PI'}
const fmt=n=>n.toFixed(4).replace('.',',')
const download=s=>'data:text/csv;charset=utf-8,%EF%BB%BF'+encodeURIComponent(s)
const defaults={data:demo,title:'UCI Heart Disease',target:4,features:[0,1,2,3],trees:36,K:16}
export default function Lab({close}){
 const [cfg,set]=useState(defaults),[result,show]=useState(null),[err,warn]=useState(''),[busy,wait]=useState(false)
 const {data,title,target,features,trees,K}=cfg
 const cols=React.useMemo(()=>inspect(data),[data])
 const ref=useRef(),report=useRef()
 useEffect(()=>{if(result && window.innerWidth<=760)report.current.scrollIntoView()},[result])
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
  <header><b>Trust the Rank · Анализ CSV</b><button onClick={close}>К слайдам ×</button></header>
  <div className="lab">
  <fieldset disabled={busy}>
   <h3>1. Таблица</h3>
   <label className="pick">Загрузить CSV<input type="file" accept=".csv,.tsv,text/csv" onChange={e=>{load(e.target.files[0]);e.target.value=''}}/></label> <button onClick={()=>edit(defaults)}>Пример UCI</button>
   <p>{title} · {data.rows.length} строк</p>
   <small>Только обезличенные данные. Файл остаётся в браузере. До 5 000 строк, 60 столбцов, 2 МБ.</small>
   <h3>2. Что предсказываем?</h3>
   <select aria-label="Цель" value={target} onChange={e=>edit({target:+e.target.value,features:[]})}><option disabled value={-1}>Выберите цель</option>{cols.map((c,i)=>c.binary&&<option key={i} value={i}>{c.name}</option>)}</select>
   <h3>3. Числовые признаки</h3>
   <div className="checks">{cols.map((c,i)=>i!==target&&c.usable&&<label key={i}><input type="checkbox" checked={features.includes(i)} onChange={e=>edit({features:e.target.checked?[...features,i]:features.filter(j=>j!==i)})}/>{c.name}</label>)}</div>
   <small>До 20 признаков. Исключите номера строк и столбцы, которые выдают ответ.</small>
   <div className="params"><label>Деревья <select value={trees} onChange={e=>edit({trees:+e.target.value})}>{[16,36,64].map(n=><option key={n}>{n}</option>)}</select></label>
   <label>Шум <select value={K} onChange={e=>edit({K:+e.target.value})}><option value="2">2 значения</option><option value="16">16 значений</option><option value="0">Непрерывный</option></select></label></div>
   <button className="primary" onClick={run}>{busy?'Обучаем лес…':'Рассчитать важность'}</button>
   <div role="alert">{err}</div>
  </fieldset>
  <section ref={report} aria-live="polite">
   {result?<Report result={result}/>:<>
    <h2>Какой признак важнее?</h2>
    <p>Проверьте, как меняется лидер при смене метода. Для сравнения добавим случайный столбец.</p>
    <div className="preview"><table><thead><tr>{data.names.map((n,j)=><th key={j}>{n}</th>)}</tr></thead><tbody>{data.rows.slice(0,5).map((r,i)=><tr key={i}>{r.map((v,j)=><td key={j}>{v||'—'}</td>)}</tr>)}</tbody></table></div>
    <a download="heart-example.csv" href={download(study.demo)}>Скачать пример CSV</a>
    <div><small>Выборка столбцов из <a href="https://doi.org/10.24432/C52P4X">Heart Disease</a>, Janosi, Steinbrunn, Pfisterer и Detrano (1989), <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. Названия переведены, цель бинарная.</small></div>
    <p>Быстрый расчёт использует одно разбиение 70/30. В примере четыре числовых признака из всех 920 записей. В исследовании на слайдах больше признаков и шесть разбиений.</p>
    </>}
  </section></div></dialog>
}
function Report({result:r}){
 const {scores,pair}=r
 const rank=k=>scores.slice().sort((a,b)=>b[k]-a[k])
 const noise=scores[scores.length-1]
 const flags=Object.entries(methods).flatMap(([k,name])=>{
   const below=scores.filter(s=>s[k]<noise[k])
   return below.length?[name+' — '+below.map(s=>s.name).join(', ')]:[]
 })
 return <>
 <h2>Места в рейтинге</h2>
 <p>Чем ближе к первому месту, тем выше оценка метода.</p>
 <table><thead><tr><th>Признак</th>{Object.values(methods).map(m=><th key={m}>{m}</th>)}</tr></thead><tbody>
 {rank('pi').map(s=><tr key={s.j} className={s.j===noise.j?'noise':''}><td>{s.name}</td>{Object.keys(methods).map(k=>{
 const pos=1+scores.filter(t=>t[k]>s[k]).length
 return <td key={k} className={pos===1?'top':''} title={fmt(s[k])}>{pos}</td>
 })}</tr>)}</tbody></table>
 <p>{flags.length?'Кого опередил шум? '+flags.join('. ')+'. Перепроверьте эти признаки на других разбиениях.':'Шум никого не опередил. Это не гарантирует устойчивости рейтинга.'}</p>
 {pair&&<p>Связаны «{scores[pair.a].name}» и «{scores[pair.b].name}» (r = {fmt(pair.r)}). Рост ошибки при перемешивании пары {fmt(pair.pi)}, по одному {fmt(scores[pair.a].pi)} и {fmt(scores[pair.b].pi)}.</p>}
 <p>Ошибка Брайера на {r.n} проверочных строках · лес {fmt(r.base)}, постоянная вероятность {fmt(r.ref)}. Чем меньше, тем лучше. {r.base>=r.ref&&'Лес не улучшил прогноз. Рейтинг ненадёжен.'}</p>
 <details><summary>Как читать результаты?</summary>MDI учитывает разделения при обучении. MDI-OOB оценивает их на строках вне выборки дерева. PI измеряет рост ошибки после перемешивания. При |r| ≥ 0,7 проверяем самую связанную пару. Пропуски заполняем медианой обучения. При равенстве места совпадают. Наведите курсор на место, чтобы увидеть оценку.</details>
 <a download="importance.csv" href={download(csv(scores))}>Скачать оценки CSV ↓</a></>
}
