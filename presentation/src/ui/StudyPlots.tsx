import {useReducedMotion} from 'framer-motion'
import {C} from './ui'
import {BoxDots,YAxis} from './charts'
import {lin} from '../lib/stats'
import {group,fmt,share,levels,compare,methods,ladder} from '../lib/evidence'
import points from '../data/pulsePoints.json'

// Ksenia’s rank ladder, here with all 13 fields of the first four-centre model.
export function Ranking({k}:{k:number}){
 return <div className="ladder" role="list" aria-label="Рейтинг важности, метод MDI">
  {ladder(k).map(row=><div role="listitem" key={row.f} className={row.f} style={{transform:'translateY('+((row.rank-1)*44)+'px)'}}>
   <small>{row.rank}</small><span>{row.title}</span><div><i style={{width:row.v/.32*100+'%'}}/></div><b>{fmt(row.v*100,1)}%</b>
  </div>)}
 </div>
}

export function NoiseShare({k,pick}:{k:number,pick:(k:number)=>void}){
 const reduced=useReducedMotion()
 const y=lin(0,8,355,25)
 return <section className="sharePlot" onClick={e=>e.stopPropagation()}>
   <div className="over">Доля шума в оценке MDI, %</div>
   <svg viewBox="0 0 885 385" role="img" aria-label="Восемнадцать наблюдений при каждом числе значений шума">
     <YAxis x={50} x2={875} y={y} ticks={[0,2,4,6,8]} step={2} fs={24}/>
     {levels.map((label,i)=>{
       const vals=group(i).map(a=>100*a.m[0].score), cx=188+275*i
       return <g key={label} onClick={()=>pick(i)} style={{cursor:'pointer'}}>
        <rect x={cx-132} y="12" width="264" height="353" fill={C.noise} opacity={i===k?.09:0} rx={6}/>
        <BoxDots cx={cx} bw={102} r={5} spread={82} vals={vals} y={y} color={C.noise} dim={i===k?1:.74} instant={!!reduced}/>
       </g>
     })}
   </svg>
   <div className="shareLabels">{levels.map((v,i)=><button key={i} onClick={()=>pick(i)} aria-pressed={i===k}>
     <span>{v}</span><b>{fmt(share(i),2)}%</b></button>)}</div>
   <div className="subtle">Каждая точка показывает один опыт. Под графиком указаны средние по 18 опытам.</div>
 </section>
}

export function Scatter({r}:{r:number}){
 const x=lin(50,205,40,794),y=lin(-3,3,200,6)
 return <div className="cloud" onClick={e=>e.stopPropagation()}>
  <svg viewBox="0 0 812 252" role="img" aria-label="Пульс по горизонтали, значение копии по вертикали. 275 проверочных строк первого разбиения.">
   <YAxis x={39} x2={798} y={y} ticks={[-2,0,2]} step={2} fs={19}/>
   {[60,100,140,180].map(v=><text key={v} x={x(v)} y={232} fontSize={20} textAnchor="middle" fill={C.text2}>{v}</text>)}
   {points.map((a,i)=><circle key={i} cx={x(a[0])} cy={y(a[r+1])} r={4.6} fill={C.noise} opacity=".68" style={{transition:'cy .8s cubic-bezier(.22,1,.36,1)'}}/>)}
  </svg>
  <div className="cloudCaption"><span>Пульс по горизонтали, копия по вертикали</span><strong>r = {fmt(group(0,r)[0].obs,2)}</strong></div>
 </div>
}

// Contrast in the magnitude of the two rank shifts, by split. Dots sharing x are stacked.
export function Contrast({sim}:{sim:boolean}){
 const limit=5.5,x=(v:number)=>50+v/limit*49
 return <div className="contrastPlot" onClick={e=>e.stopPropagation()}>
   <div className="direction"><span>Сильнее шум</span><span>Сильнее связь</span></div>
   <div className="axis">{[-4,-2,0,2,4].map(t=><span style={{left:x(t)+'%'}} key={t}>{t>0?'+':''}{t}</span>)}</div>
   <div className="compare">{methods.map((method,i)=>{
    const g=compare(i,sim)
    const points=g.map(a=>Math.round((Math.abs(a.r)-Math.abs(a.k))*100)/100)
    return <div key={i}><b>{method}</b><div className="trackRow">
     {g.map((a,j)=>{
        const v=points[j], count=points.filter(t=>t===v).length,idx=points.slice(0,j).filter(t=>t===v).length
        return <i key={a.seed} className={a.winner} style={{left:x(v)+'%',top:'calc(50% + '+((idx-(count-1)/2)*28)+'px)'}}
         title={'Разбиение '+a.seed+'. Сдвиг от шума '+fmt(a.k,2)+', от связи '+fmt(a.r,2)}
         aria-label={a.winner==='corr'?'Связь':a.winner==='noise'?'Шум':'Поровну'}/>
     })}</div>
     <strong>{g.filter(a=>a.winner==='corr').length}/6</strong>
    </div>
   })}</div>
   <div className="subtle">Точки показывают разницу в силе сдвигов, в местах рейтинга. Справа указано, сколько раз связь влияла сильнее.</div>
 </div>
}
