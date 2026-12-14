import study from './study.json'
import React, {useEffect, useMemo, useRef, useState} from 'react'
import {inspect} from './model.mjs'

const identifier = name=>/(^|[\s_-])(id|номер|идентификатор|index)($|[\s_-])/i.test(name)
const candidates = (cols,target)=>cols.flatMap((c,i)=>i!==target && c.usable ? [i] : [])
const suggest = (cols,target)=>candidates(cols,target).filter(i=>!identifier(cols[i].name)).slice(0,20)

const plural = new Intl.PluralRules('ru')
export function rowCount({rows}) {
  const unit={one:'строка',few:'строки',many:'строк'}[plural.select(rows.length)]
  return rows.length.toLocaleString('ru-RU')+' '+unit
}

export function initialConfig(data,title) {
  const fields = inspect(data)
  if (!fields.some(c=>c.usable)) throw Error('В таблице нет числовых столбцов с разными значениями.')
  const targets = fields.flatMap((c,i)=>c.binary ? [i] : [])
  const target = targets.length===1 && candidates(fields,targets[0]).length ? targets[0] : -1
  if (target<0 && !targets.length && candidates(fields,target).length<2)
    throw Error('Нужны два числовых столбца для связей или числовой столбец и цель с двумя классами.')
  return {data,title,target,features:suggest(fields,target),trees:36,K:16}
}

export function Sheet({title,close,children}) {
  const ref=useRef(null)
  useEffect(()=>{
    const dialog=ref.current
    dialog.showModal()
    return ()=>dialog.close()
  },[])
  return <dialog className="labSheet" aria-label={title} ref={ref}
    onCancel={event=>{event.preventDefault();event.stopPropagation();close()}}
    onClick={event=>{
      if(event.target!==ref.current)return
      const {top,left,right,bottom}=ref.current.getBoundingClientRect()
      if(event.clientX<left||event.clientX>right||event.clientY<top||event.clientY>bottom)close()
    }}>
    <div className="sheetHead"><h3>{title}</h3><button onClick={close} aria-label="Закрыть окно">×</button></div>
    {children}
  </dialog>
}

export function DataForm({initial,demo,apply,cancel}) {
  const [draft,setDraft]=useState(initial)
  const {data,title,features,target,trees,K}=draft
  const cols=useMemo(()=>inspect(data),[data])
  const choices=candidates(cols,target)
  const hasTarget=cols.some(c=>c.binary)
  const min=target<0 ? 2 : 1
  const badClass=target>=0 && Math.min(...Object.values(data.rows.reduce((acc,row)=>{
    const key=row[target];acc[key]=(acc[key]||0)+1;return acc
  },Object.create(null))))<10
  const issue=badClass?'Для прогноза нужно по 10 строк каждого класса. Можно выбрать «Только связи».'
    : features.length<min ? (min===2?'Для связей выберите два числовых столбца.':'Выберите хотя бы один показатель.') : ''
  function setTarget(value) {
    const selected=features.filter(i=>i!==value)
    setDraft({...draft,target:value,features:selected.length ? selected : suggest(cols,value)})
  }
  return <Sheet title={data!==demo?'Данные и настройки':'Настройки примера'} close={cancel}>
    <form onSubmit={event=>{event.preventDefault();if(!issue)apply(draft)}}>
      <div className="sourceTitle">{title} · {rowCount(data)}</div>
      <p className="sheetHint">Файл обрабатывается в браузере. Используйте обезличенные данные.</p>
      <label className="fieldTitle" htmlFor="goal">Что предсказываем?</label>
      <select id="goal" value={target} onChange={e=>setTarget(+e.target.value)}>
        <option value={-1}>Только связи между столбцами</option>
        {cols.map((c,i)=>c.binary&&<option key={i} value={i}>{c.name}</option>)}
      </select>
      {target<0&&<p className="sheetHint">{hasTarget?'Для рейтинга выберите цель в списке.':'Для рейтинга нужна цель с двумя классами без пропусков.'}</p>}
      <div className="fieldTitle">Какие показатели сравнить? <small>{features.length} / 20</small></div>
      <div className="featureList">
        {choices.map(i=><label key={i}>
          <input type="checkbox" checked={features.includes(i)} disabled={!features.includes(i)&&features.length>=20}
            onChange={e=>setDraft({...draft,features:e.target.checked?[...features,i].sort((a,b)=>a-b):features.filter(j=>j!==i)})}/>
          <span>{cols[i].name}</span>
        </label>)}
      </div>
      {choices.length>5&&<button type="button" className="labText" onClick={()=>setDraft({...draft,features:features.length?[]:choices.slice(0,20)})}>{features.length?'Снять все отметки':choices.length>20?'Выбрать первые 20':'Выбрать все'}</button>}
      <p className="sheetHint">Доступны числовые столбцы. Исключите номера записей и подсказки к ответу.</p>
      {target>=0&&<details>
        <summary>Настройки модели</summary>
        <div className="modelParams">
          <label>Деревьев в лесу<select value={trees} onChange={e=>setDraft({...draft,trees:+e.target.value})}>{[16,36,64].map(n=><option key={n}>{n}</option>)}</select></label>
          <label>Шум<select value={K} onChange={e=>setDraft({...draft,K:+e.target.value})}><option value="2">2 значения</option><option value="16">16 значений</option><option value="0">Непрерывный</option></select></label>
        </div>
      </details>}
      <details>
        <summary>Первые 5 строк</summary>
        <div className="dataPreview"><table><thead><tr>{data.names.map((name,i)=><th key={i}>{name}</th>)}</tr></thead>
        <tbody>{data.rows.slice(0,5).map((row,i)=><tr key={i}>{row.map((v,j)=><td key={j}>{v||'—'}</td>)}</tr>)}</tbody></table></div>
      </details>
      <details>
        <summary>Формат CSV и пример</summary>
        <p>До 2 МБ, 40–5 000 строк, до 60 столбцов с заголовками. Разделитель — запятая, точка с запятой или табуляция.</p>
        <p>В примере четыре показателя из 920 обследований <a href="https://doi.org/10.24432/C52P4X" target="_blank" rel="noreferrer">UCI Heart Disease</a>. Janosi, Steinbrunn, Pfisterer и Detrano (1989), <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>. Названия переведены, цель бинарная.</p>
        <a download="heart-example.csv" href={'data:text/csv;charset=utf-8,%EF%BB%BF'+encodeURIComponent(study.demo)}>Скачать пример CSV ↓</a>
      </details>
      {issue&&<p role="alert">{issue}</p>}
      <div className="sheetButtons"><button type="submit" className="primary" disabled={!!issue}>{target<0?'Показать связи':'Применить'} →</button><button type="button" onClick={cancel}>Отмена</button></div>
    </form>
  </Sheet>
}
