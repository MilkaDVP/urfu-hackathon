import {useEffect,useRef,useState} from 'react'
import {useStageScale} from './lib/hooks'
import {TOTAL,useSyncedDeck} from './lib/sync'
import {SLIDES_META} from './data/content'
import {screens} from './Research'
import logo from '../logo/Лого УрФУ_сокращенное_белый.svg'
import './show.css'

function fullScreen(){
 if(document.fullscreenElement) document.exitFullscreen().catch(()=>{})
 else document.documentElement.requestFullscreen?.().catch(()=>{})
}
export default function Deck(){
 const {index,go,replay,doReplay}=useSyncedDeck()
 const scale=useStageScale()
 const [full,setFull]=useState(false)
 const touch=useRef<[number,number] | null>(null)
 useEffect(()=>{
   function fs(){setFull(!!document.fullscreenElement)}
   function keys(e:KeyboardEvent){
     if(e.metaKey||e.ctrlKey||e.altKey||document.querySelector('dialog[open]'))return
     const key=e.key.toLowerCase()
     if(key==='arrowright'||key==='pagedown'||(key===' '&&!(e.target as HTMLElement)?.closest('button,a'))){go(index+1);e.preventDefault()}
     if(key==='arrowleft'||key==='pageup'){go(index-1);e.preventDefault()}
     if(key==='home')go(0)
     if(key==='end')go(TOTAL-1)
     if(key==='f'||key==='а')fullScreen()
     if(key==='r'||key==='к')doReplay()
   }
   document.addEventListener('fullscreenchange',fs)
   window.addEventListener('keydown',keys)
   return ()=>{document.removeEventListener('fullscreenchange',fs);window.removeEventListener('keydown',keys)}
 },[index,go,doReplay])
 const Current=screens[index]
 return <div className={'viewport show'+(full?' fullscreen':'')}>
  <div className="stage" style={{transform:'scale('+scale+') translate(-50%,-50%)'}}>
    <header className="brand"><img src={logo} alt="УрФУ"/><span>Trust the Rank<span className="coral">?</span></span></header>
    <div className="chapter">{SLIDES_META[index].section}</div>
    <article key={index+'-'+replay} data-n={index+1} className={'page p'+(index+1)}
      onTouchStart={e=>{touch.current=e.touches.length===1?[e.touches[0].clientX,e.touches[0].clientY]:null}}
      onTouchEnd={e=>{if(!touch.current)return
        const dx=e.changedTouches[0].clientX-touch.current[0],dy=e.changedTouches[0].clientY-touch.current[1]
        touch.current=null
        if(Math.abs(dx)>55&&Math.abs(dx)>1.5*Math.abs(dy))go(index+(dx<0?1:-1))
      }}
      onClick={e=>{if(!(e.target as HTMLElement).closest('button,a,dialog,summary')&&!window.getSelection()?.toString())go(index+(e.clientX<innerWidth*.22?-1:1))}}>
      <Current/>
    </article>
    <nav className="dock" aria-label="Управление показом">
      <button onClick={()=>go(index-1)} disabled={!index} aria-label="Назад">←</button>
      <span>{String(index+1).padStart(2,'0')} / {TOTAL}</span>
      <div className="ticks">{SLIDES_META.map((s,i)=><button key={i} title={s.short} aria-label={s.short} aria-current={index===i?'step':undefined} onClick={()=>go(i)}/>)}</div>
      <button onClick={()=>go(index+1)} disabled={index===TOTAL-1} aria-label="Дальше">→</button>
      <a target="_blank" rel="noopener" href="#/presenter">Речь</a>
      <button onClick={doReplay} title="Сначала на этом слайде (R)">↻</button>
      <button onClick={fullScreen} title="Полный экран (F)" aria-label="Полный экран">⛶</button>
    </nav>
  </div>
 </div>
}
