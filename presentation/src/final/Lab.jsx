import React, {useEffect, useMemo, useRef, useState} from 'react'
import {associations, parse} from './model.mjs'
import AnalysisWorker from './analysis.worker.js?worker&inline'
import {DataForm, Sheet, initialConfig, rowCount} from './LabSettings'
import {RankView, RelationView, CopyView} from './Relations'
import study from './study.json'
import urfu from '../logo.png'
import './lab.css'

const demo = parse(study.demo)
const defaults = {data:demo, title:'UCI Heart Disease', target:4, features:[0,1,2,3], trees:36, K:16}
const screens = {
  rank:  {tab:'Рейтинг', title:<>Что важнее для <em>прогноза?</em></>},
  links: {tab:'Связи',   title:<>Какие признаки <em>связаны?</em></>},
  copy:  {tab:'Копия',   title:<>Что меняет <em>копия?</em></>}
}

// Keep at most one result per model view. A new file or settings invalidate both.
function useAnalysis(config, screen, column) {
  const [results, setResults] = useState({})
  const focus = screen === 'copy' ? column : null
  const saved = results[screen]
  const current = saved?.config === config && saved?.focus === focus
  const needModel = screen !== 'links' && config.target >= 0
  useEffect(()=>{
    if (!needModel || current) return
    let worker, alive = true
    function complete(message) {
      if (!alive) return
      alive = false
      worker?.terminate()
      setResults(old=>({...old,[screen]:{config,focus,...message}}))
    }
    function failed() {
      complete({error:'Браузер не смог запустить расчёт. Попробуйте открыть сайт в другой вкладке.'})
    }
    try {
      worker = new AnalysisWorker()
      worker.onmessage = event=>complete(event.data)
      worker.onerror = failed
      worker.postMessage({cfg:config, column:focus})
    } catch { failed() }
    return ()=>{alive=false; worker?.terminate()}
  },[config,screen,focus,current,needModel])
  return current ? saved : {busy:needModel}
}

export default function Lab({close,dark,theme}) {
  const [cfg,configure] = useState(defaults)
  const [screen,navigate] = useState('rank')
  const [method,chooseMethod] = useState('mdi')
  const [column,chooseColumn] = useState(2)
  const [form,setForm] = useState(null)
  const [details,expand] = useState(false)
  const [error,warn] = useState('')
  const ref = useRef(null), fileInput = useRef(null)
  const {data,features,target} = cfg
  const pairs = useMemo(()=>screen==='links' ? associations(data,features) : [], [data,features,screen])
  const {value,busy,error:calcError} = useAnalysis(cfg,screen,column)

  useEffect(()=>{
    const dialog = ref.current
    dialog.showModal()
    dialog.focus({preventScroll:true})
    return ()=>dialog.close()
  },[])
  useEffect(()=>{ref.current.scrollTop=0},[screen,data])

  function changeScreen(next) {
    warn('')
    navigate(next)
  }
  function apply(next) {
    const sameTable = data === next.data
    const preferred = sameTable ? column : next.data===demo ? 2 : -1
    chooseColumn(next.features.includes(preferred) ? preferred : next.features[0])
    configure(next)
    if (!sameTable) chooseMethod('mdi')
    const startRanking = !sameTable || target<0 || (screen==='links' && next.features.length<2)
    changeScreen(next.target<0 ? 'links' : startRanking ? 'rank' : screen)
    setForm(null)
  }
  async function load(file) {
    if (!file) return
    warn('')
    try {
      if (file.size>2000000) throw Error('Выберите CSV до 2 МБ.')
      const input = parse(await file.text())
      setForm(initialConfig(input,file.name))
    } catch(e) { warn(e.message) }
  }
  const settings = ()=>{warn('');setForm(cfg)}
  const problem = calcError || (screen==='links'
    ? !pairs.length && 'Для сравнения выберите хотя бы два числовых столбца.'
    : target<0 && 'Для обучения нужна цель с двумя классами. Без неё можно посмотреть связи в таблице.')
  const context = {cfg,method,chooseMethod,column,chooseColumn,changeNoise:K=>{if(K!==cfg.K)configure({...cfg,K})}}
  const view = problem ? {summary:problem,chart:<button className="primary" onClick={settings}>Выбрать столбцы</button>}
    : screen==='links' ? RelationView(pairs,data===demo)
    : screen==='copy' ? CopyView(value,context)
    : RankView(value,context)
  return <dialog className="analyzer" ref={ref} aria-label="Анализатор признаков" onCancel={e=>{
    if(e.target===ref.current){e.preventDefault();close()}
  }}>
    <header className="labHead">
      <div className="labMark"><img src={urfu} alt="УрФУ" className="urfu"/><span>TRUST THE RANK<em>?</em></span></div>
      <div className="labModes" role="group" aria-label="Режим анализа">
        {Object.entries(screens).map(([id,s])=>
          <button key={id} aria-pressed={screen===id} onClick={()=>changeScreen(id)}>{s.tab}</button>)}
      </div>
      <div className="labTools">
        <button type="button" className="themeSwitch" aria-label="Сменить тему" title="Сменить тему" onClick={()=>theme(!dark)}>{dark?'☀':'◐'}</button>
        <button onClick={close}>← К слайдам</button>
      </div>
    </header>
    <div className="labStage" key={screen}>
      <div className="labLeft">
        <div className="labStory">
          <div className="kicker"><span>{data===demo?'Пример · ':''}{cfg.title} · {rowCount(data)}</span></div>
          <h2>{screens[screen].title}</h2>
          <p aria-live="polite">{busy ? 'Считаем на вашем устройстве…' : view.summary}</p>
        </div>
        <div className="labActions">
          <div>
            <input ref={fileInput} hidden type="file" accept=".csv,.tsv,text/csv" aria-label="Файл CSV" onChange={e=>{load(e.target.files[0]);e.target.value=''}}/>
            <button className="primary" title="Обезличенный CSV до 2 МБ. Файл остаётся в браузере." onClick={()=>fileInput.current.click()}>Загрузить CSV ↑</button>
            <button onClick={settings}>Настройки</button>
          </div>
          {error && <p role="alert">{error}</p>}
          {data!==demo && <button className="labText" onClick={()=>apply(defaults)}>Вернуть пример UCI</button>}
        </div>
      </div>
      <div className="labRight" aria-busy={!!busy}>
        <div className={'instrument labChart '+screen+(problem?' empty':'')}>{view.chart}</div>
        {!problem && <div className="labAux">
          <button className="labText" disabled={!!busy} onClick={()=>expand(true)}>Как это читать?</button>
          {view.file && <a download={view.file[0]} href={view.file[1]}>Скачать CSV ↓</a>}
        </div>}
      </div>
    </div>
    {form && <DataForm initial={form} demo={demo} apply={apply} cancel={()=>setForm(null)}/>}
    {details && <Sheet title={screens[screen].tab} close={()=>expand(false)}>{view.details}</Sheet>}
  </dialog>
}
