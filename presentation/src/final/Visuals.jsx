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
export function Hook(){
 const [step,set]=useState(0),[auto,play]=useState(!matchMedia('(prefers-reduced-motion: reduce)').matches)
 const [rh,resize]=useState(innerHeight)
 useEffect(()=>{const on=()=>resize(innerHeight);window.addEventListener('resize',on);return()=>window.removeEventListener('resize',on)},[])
 useEffect(()=>{if(!auto||step===2)return;const t=setTimeout(()=>set(step+1),2350);return()=>clearTimeout(t)},[step,auto])
 const items=d.hook[step].map(({feature:key,rank,score:value})=>({key,label:names[key],rank,value,kind:key==='proxy'?'copy':key==='noise'?'noise':'orig'}))
 return <div className="instrument hook">
 <div className="caption">Рейтинг MDI · 1-й повтор<button onClick={()=>{set(0);play(true)}} aria-label="Повторить анимацию">↻</button></div>
 <Tabs items={kLabels} value={step} change={i=>{set(i);play(false)}}/>
 <RankingChart items={items} compact domain={[0,.3]} rowH={Math.min(35,Math.max(23,Math.floor((rh-322)/13)))} ariaLabel="Рейтинг признаков в первом повторе по MDI"/>
 <div className="hookrank">Шум <span>{items.find(i=>i.key==='noise').rank} из 13</span></div></div>
}
const short=['Возраст','Пол','Боль в груди','Давление','Холестерин','Сахар > 120','ЭКГ в покое','Макс. пульс','Стенокардия','Сдвиг ST','Наклон ST','Сосуды','Тест с таллием']
const tr={male:'Мужской',typical_angina:'Типичная',above_120:'Да',lv_hypertrophy:'Гипертрофия',no:'Нет',downsloping:'Вниз','0_vessels':'0',fixed_defect:'Фикс. дефект'}
export function Record(){
 const [full,show]=useState(false)
 return <div className="instrument patient">
 <div className="caption">Кливленд · запись 001</div>
 <div className="cells">{d.record.map((v,i)=>(full||[0,3,7,9].includes(i))&&<div key={i} className={i===7?'focus':''}><small>{short[i]}</small><b>{tr[v]||fmt(v)}</b></div>)}</div>
 <p>Метка 0 · заболевание не выявлено</p>
 <button onClick={()=>show(!full)}>{full?'Свернуть ↑':'Все 13 исходных признаков ↓'}</button></div>
}
const rng=makeRng(241)
const x=Array.from({length:130},()=>gaussian(rng)),z=x.map(()=>gaussian(rng))
export function Design(){
 const [k,setK]=useState(1),[r,setR]=useState(2)
 return <div className="split">
 <div><h3>Сколько значений у шума?</h3>
 <Tabs items={kLabels} value={k} change={setK}/>
 <div className="ticks">{Array.from({length:[2,16,65][k]},(_,i)=><i key={i}/>)}</div>
 <p>{['Один возможный порог','До 15 порогов','До 644 порогов на 645 строках'][k]}</p>
 <p>Больше порогов дают дереву больше шансов найти случайное совпадение.</p></div>
 <div className="instrument"><div className="caption">Связь пульса с копией · иллюстрация</div><Tabs items={rho} value={r} change={setR}/>
 <Scatter xs={x} ys={x.map((v,i)=>rs[r]*v+Math.sqrt(1-rs[r]**2)*z[i])} xDomain={[-3,3]} yDomain={[-3,3]} xLabel="Пульс, стандартная шкала" yLabel="Копия" ariaLabel="Иллюстрация корреляции" height={235} color="#f08b68"/></div>
 </div>
}
export function Map(){
 const [m,method]=useState(0),[t,type]=useState(0),[cell,select]=useState(2)
 const rows=d.runs.filter(s=>s.type===(t?'controlled':'clinical')&&s.method===methods[m])
 const cells=ks.flatMap(k=>rs.map(r=>{
 const subset=rows.filter(s=>s.K===k&&s.rho===r)
 const a=subset.map(s=>s.rank).sort((a,b)=>a-b)
 return {med:(a[2]+a[3])/2,subset,n:subset.filter(s=>s.noise_rank<s.rank).length}
 }))
 const c=cells[cell],name=t?'сигнал':'пульс'
 return <>
 <div className="mapcontrols"><Tabs items={['Метка UCI','Исход по формуле']} value={t} change={type}/><Tabs items={['PI','MDI','MDI-OOB']} value={m} change={method}/></div>
 <div className="split heat"><div><table><thead><tr><th>Шум ↓ · Связь →</th>{rho.map(v=><th key={v}>{v}</th>)}</tr></thead>
 <tbody>{ks.map((k,i)=><tr key={k}><th>{kLabels[i]}</th>{rs.map((r,j)=>{
 const n=3*i+j,v=cells[n].med
 return <td key={j}><button aria-label={kLabels[i]+', связь '+rho[j]+', место '+fmt(v)} aria-pressed={cell===n} style={{'--heat':Math.round(3+4.5*v)+'%'}} onClick={()=>select(n)}>{fmt(v)}</button></td>
 })}</tr>)}</tbody></table>
 <p>Место из {t?14:13} · медиана. Темнее — ниже в рейтинге.</p></div>
 <div className="instrument detail"><div className="caption">{name} · {kLabels[Math.floor(cell/3)]} · связь {rho[cell%3]}</div>
 <p>Шум обошёл {name}</p><div className="big">{c.n} <small>из 6 раз</small></div>
 <div className="runs">{c.subset.map(s=><span key={s.seed} className={s.noise_rank<s.rank?'hit':''} title={'Место шума '+fmt(s.noise_rank)}>{fmt(s.rank)}</span>)}</div>
 <p>Место в каждом повторе. Оранжевый цвет означает, что шум выше.</p>
 <a download="ranks.csv" href={'data:text/csv;charset=utf-8,%EF%BB%BF'+encodeURIComponent(Papa.unparse(rows))}>Скачать 9 сочетаний · CSV ↓</a></div>
 </div></>
}
export function Compare(){
 const [t,type]=useState(0)
 return <div className="split"><div><Tabs items={['Метка UCI','Исход по формуле']} value={t} change={type}/>
 <p>Как часто связь с копией влияла на место сильнее числа значений шума?</p>
 <p>{t?'Когда полезный сигнал задан формулой, все три метода согласны.':'На реальных данных единого ответа для трёх методов нет.'}</p></div>
 <div className="instrument compare"><div className="caption">Повторы · сильнее влияние связи</div>
 {['PI','MDI','MDI-OOB'].map((m,i)=><div key={m}><span>{m}</span><div className="dots">{Array.from({length:6},(_,j)=><i key={j} className={j<d.wins[t][i]?'on':''}/>)}</div><b>{d.wins[t][i]}/6</b></div>)}</div></div>
}
