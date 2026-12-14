import React,{useEffect,useState} from 'react'
import Papa from 'papaparse'
import {RankingChart} from '../charts/RankingChart'
import {Scatter} from '../charts/Scatter'
import {gaussian,makeRng} from '../sim/rng'
import d from './study.json'

const names={cp:'Боль в груди',age:'Возраст',sex:'Пол',center:'Центр',thalach:'Макс. пульс',oldpeak:'Сдвиг ST',exang:'Стенокардия',trestbps:'Давление',fbs:'Сахар крови',restecg:'ЭКГ в покое',slope:'Наклон ST',proxy:'Копия пульса',noise:'Шум'}
const ks=[2,16,'continuous'],rs=[0,.5,.95],kLabels=['2 значения','16 значений','Непрерывный'],rho=['0','0,50','0,95']
const methods=['Permutation','MDI','MDI-OOB']
const fmt=v=>String(v).replace('.',',')
export function Tabs({items,value,change}){
 return <div className="tabs">{items.map((s,i)=><button key={i} aria-pressed={i===value} onClick={()=>change(i)}>{s}</button>)}</div>
}
// Each visual controls its own cycle. A manual selection freezes all controls
// on that slide until the component is mounted again.
function useCycle(ms,advance){
 const [active,enable]=useState(true)
 const next=React.useRef(advance)
 next.current=advance
 useEffect(()=>{
  if(!active)return
  const id=setInterval(()=>{
   if(!document.hidden&&!document.querySelector('dialog[open],.overlay,aside'))next.current()
  },ms)
  return ()=>clearInterval(id)
 },[active,ms])
 return ()=>enable(false)
}
export function Hook(){
 const [step,set]=useState(0)
 const [rh,resize]=useState(innerHeight)
 useEffect(()=>{const on=()=>resize(innerHeight);window.addEventListener('resize',on);return()=>window.removeEventListener('resize',on)},[])
 const stop=useCycle(3500,()=>set(i=>(i+1)%3))
 const items=d.hook[step].map(({feature:key,rank,score:value})=>({key,label:names[key],rank,value,kind:key==='proxy'?'copy':key==='noise'?'noise':'orig'}))
 return <div className="instrument hook">
 <div className="caption">Рейтинг MDI · 1-й повтор</div>
 <Tabs items={kLabels} value={step} change={i=>{stop();set(i)}}/>
 <RankingChart items={items} compact domain={[0,.3]} rowH={Math.min(35,Math.max(23,Math.floor((rh-322)/13)))} ariaLabel="Рейтинг признаков в первом повторе по MDI"/>
 <div className="hookrank">Шум <span>{items.find(i=>i.key==='noise').rank} из 13</span></div></div>
}
const short=['Возраст','Пол','Боль в груди','Давление','Холестерин','Сахар > 120','ЭКГ в покое','Макс. пульс','Стенокардия','Сдвиг ST','Наклон ST','Сосуды','Тест с таллием']
const tr={male:'Мужской',typical_angina:'Типичная',above_120:'Да',lv_hypertrophy:'Гипертрофия',no:'Нет',downsloping:'Вниз','0_vessels':'0',fixed_defect:'Фикс. дефект'}
export function Record(){
 const [full,show]=useState(false)
 const stop=useCycle(6500,()=>show(v=>!v))
 return <div className="instrument patient">
 <div className="caption">Кливленд · запись 001</div>
 <div className="cells">{d.record.map((v,i)=>(full||[0,3,7,9].includes(i))&&<div key={i} className={i===7?'focus':''}><small>{short[i]}</small><b>{tr[v]||fmt(v)}</b></div>)}</div>
 <p>Метка 0 · заболевание не выявлено</p>
 <button onClick={()=>{stop();show(!full)}}>{full?'Свернуть ↑':'Все 13 исходных признаков ↓'}</button></div>
}
const rng=makeRng(241)
const x=Array.from({length:130},()=>gaussian(rng)),z=x.map(()=>gaussian(rng))
export function Design(){
 const [k,setK]=useState(0),[r,setR]=useState(0)
 const stop=useCycle(3300,()=>{
  setR((r+1)%3)
  if(r===2)setK((k+1)%3)
 })
 return <div className="split">
 <div><h3>Сколько значений у шума?</h3>
 <Tabs items={kLabels} value={k} change={i=>{stop();setK(i)}}/>
 <div className="ticks">{Array.from({length:[2,16,65][k]},(_,i)=><i key={i}/>)}</div>
 <p>{['Один возможный порог','До 15 порогов','До 644 порогов на 645 строках'][k]}</p>
 <p>Больше порогов дают дереву больше шансов найти случайное совпадение.</p></div>
 <div className="instrument"><div className="caption">Связь пульса с копией · иллюстрация</div><Tabs items={rho} value={r} change={i=>{stop();setR(i)}}/>
 <Scatter xs={x} ys={x.map((v,i)=>rs[r]*v+Math.sqrt(1-rs[r]**2)*z[i])} xDomain={[-3,3]} yDomain={[-3,3]} xLabel="Пульс, стандартная шкала" yLabel="Копия" ariaLabel="Иллюстрация корреляции" height={235} color="#f08b68"/></div>
 </div>
}
export function Map(){
 const [m,method]=useState(0),[cell,select]=useState(0)
 const stop=useCycle(3800,()=>{
  if(cell%3===2){
   method((m+1)%3)
   select((cell-2+(m===2?3:0))%9)
  }else select(cell+1)
 })
 const rows=d.runs.filter(s=>s.type==='clinical'&&s.method===methods[m])
 const cells=ks.flatMap(k=>rs.map(r=>{
 const subset=rows.filter(s=>s.K===k&&s.rho===r)
 const a=subset.map(s=>s.rank).sort((a,b)=>a-b)
 return {med:(a[2]+a[3])/2,subset,n:subset.filter(s=>s.noise_rank<s.rank).length}
 }))
 const c=cells[cell]
 return <>
 <div className="mapcontrols"><Tabs items={['PI','MDI','MDI-OOB']} value={m} change={i=>{stop();method(i)}}/></div>
 <div className="split heat"><div><table><thead><tr><th>Шум ↓ · Связь →</th>{rho.map(v=><th key={v}>{v}</th>)}</tr></thead>
 <tbody>{ks.map((k,i)=><tr key={k}><th>{kLabels[i]}</th>{rs.map((r,j)=>{
 const n=3*i+j,v=cells[n].med
 return <td key={j}><button aria-label={kLabels[i]+', связь '+rho[j]+', место '+fmt(v)} aria-pressed={cell===n} style={{'--heat':Math.round(3+4.5*v)+'%'}} onClick={()=>{stop();select(n)}}>{fmt(v)}</button></td>
 })}</tr>)}</tbody></table>
 <p>Место из 13 · медиана. Темнее — ниже в рейтинге.</p></div>
 <div className="instrument detail"><div className="caption">Пульс · {kLabels[Math.floor(cell/3)]} · связь {rho[cell%3]}</div>
 <p>Шум обошёл пульс</p><div className="big">{c.n} <small>из 6 раз</small></div>
 <div className="runs">{c.subset.map(s=><span key={s.seed} className={s.noise_rank<s.rank?'hit':''} title={'Место шума '+fmt(s.noise_rank)}>{fmt(s.rank)}</span>)}</div>
 <p>Место в каждом повторе. Оранжевый цвет означает, что шум выше.</p>
 <a onClick={stop} download="ranks.csv" href={'data:text/csv;charset=utf-8,%EF%BB%BF'+encodeURIComponent(Papa.unparse(rows))}>Скачать 9 сочетаний · CSV ↓</a></div>
 </div></>
}
export function Compare(){
 const count=d.pressure[0][2]
 return <div className="split finding">
  <div><div className="big">{count} <small>из 18</small></div>
  <h3>Столько раз MDI поставил случайные числа выше давления в покое.</h3>
  <p>При двух значениях шума такого не было ни разу.</p></div>
  <div className="instrument">
   <div className="caption">Непрерывный шум выше давления</div>
   {['MDI','MDI-OOB','PI'].map((m,i)=>{
    const n=d.pressure[i][2]
    return <div className="pressureRow" key={m}>
     <span>{m}</span><div aria-hidden="true">{Array.from({length:18},(_,j)=><i key={j} className={j<n?'above':''}/>)}</div><b>{n}/18</b>
    </div>
   })}
   <p>6 разбиений данных × 3 уровня связи пульса с копией</p>
  </div>
 </div>
}
