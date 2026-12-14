import React,{useState,useEffect} from 'react'
import {createRoot} from 'react-dom/client'
import qr from 'qrcode-generator'
import {Hook,Record,Design,Map,Compare} from './Visuals'
import Lab from './Lab'
import urfu from '../logo.png'
import d from './study.json'
import '../index.css'
import './theme.css'
const repo='https://github.com/MilkaDVP/urfu-hackathon'
const src=repo+'/tree/feature/interactive-research-presentation/presentation'
const uci='https://archive.ics.uci.edu/dataset/45/heart+disease'
const labUrl='https://milkadvp.github.io/urfu-hackathon/#lab'
const links=[[labUrl,'Сайт · анализатор'],[repo,'GitHub · код проекта']].map(([href,label])=>{
 const code=qr(0,'M')
 code.addData(href)
 code.make()
 return {href,label,image:code.createDataURL(10,40)}
})
const fmt=(n,d=1)=>n.toLocaleString('ru-RU',{maximumFractionDigits:d})
function Bars({names,values,format=fmt}){
 return <div className="bars">{values.map((v,i)=><div key={i}><span>{names[i]}</span><div><i style={{width:100*v/Math.max(...values)+'%'}}/><b>{format(v)}</b></div></div>)}</div>
}
function Table({rows}){
 return <table><thead><tr>{rows[0].map((v,j)=><th key={j}>{v}</th>)}</tr></thead><tbody>{rows.slice(1).map((row,i)=><tr key={i}>{row.map((v,j)=><td key={j}>{v}</td>)}</tr>)}</tbody></table>
}
function Steps({rows}){return <div className="steps">{rows.map(([t,s],i)=><div key={i}><b>0{i+1}</b><h3>{t}</h3><p>{s}</p></div>)}</div>}

const topics=['Вопрос','Для кого','Аналоги','Данные','Три метода','Эксперимент','Карта рангов','Итог опыта','Демонстрация','Архитектура','Обратная связь','Команда','Разработка','Вывод']
function slides(open){
 return [
 ['Можно ли доверять рейтингу признаков?',<div className="split hero"><div><div className="signature"><img src={urfu} alt="УрФУ" className="urfu"/><div>УНЦ ИИ № 1<br/>LARP-DISRUPT PDLC</div></div>
 <h1>Можно ли доверять рейтингу, если <em>даже шум обгоняет реальные показатели?</em></h1>
 <p>Что произойдёт, если добавить случайные числа к данным обследований сердца?</p>
 </div><Hook/></div>,
 'Как вы думаете, что важнее для прогноза модели — давление пациента или столбец случайных чисел? Справа мы меняем только число возможных значений шума. Посмотрите, как он поднимается с тринадцатого места на восьмое. Дальше покажем, как часто он действительно обгонял давление.'],
 ['Кому нужна проверка рейтинга?',<div className="split audience"><div><h3>Аналитик биомедицинских данных</h3><p>Выбирает, какие показатели оставить для следующего анализа.</p><hr/><h3>Клиницист-исследователь</h3><p>Объясняет коллегам, почему методы по-разному оценили один показатель.</p></div><div className="quote"><div className="kicker">Пример решения</div>Если давление оказалось ниже шума, <em>можно ли убрать его из модели?</em></div></div>,
 'Давайте познакомимся. Мы команда LARP-DISRUPT PDLC. Представьте, что исследователи выбирают, какие показатели передавать модели для оценки риска. Если убрать полезное измерение, модель может пропустить больше случаев заболевания. Если оставить всё подряд, сложнее понять, на что она опирается. Поэтому мы помогаем проверить, насколько надёжен сам рейтинг.'],
 ['Что можно проверить без кода?',<Table rows={[['Инструмент','Что показывает','Как проверить шум'],[<a href="https://scikit-learn.org/stable/auto_examples/inspection/plot_permutation_importance.html">scikit-learn</a>,'MDI и перестановки','Написать скрипт'],[<a href="https://shap.readthedocs.io/en/latest/generated/shap.TreeExplainer.html">SHAP TreeExplainer</a>,'Вклад в отдельный прогноз','Добавить до обучения'],[<strong>Trust the Rank</strong>,'Три рейтинга рядом','Шум добавляется сам']]}/>,
 'В Python можно настроить весь эксперимент. SHAP полезен, когда разбирают конкретный прогноз. Мы решаем более узкую задачу. Пользователь загружает таблицу, а сервис сам добавляет случайный столбец и показывает, кого тот обошёл.'],
 ['920 записей из четырёх центров',<div className="split"><div><p><a href={uci}>UCI Heart Disease</a> · данные обследований сердца</p><Bars names={['Кливленд','Венгрия','Лонг-Бич, VA','Швейцария']} values={d.centers}/></div><Record/></div>,
 'Одна строка соответствует обследованию. Например, у первого пациента 63 года, давление 145, максимальный пульс 150. Цель равна единице, если код заболевания больше нуля. Нас интересует поведение модели, медицинских рекомендаций мы не даём.'],
 ['Как лес оценивает признаки?',<><p>Случайный лес объединяет прогнозы 36 деревьев. Первое место получает признак с самой высокой оценкой.</p><Steps rows={[['MDI','Как признак разделял примеры при обучении?'],['MDI-OOB','Помогает ли он на строках, которых дерево не видело?'],['PI','Насколько вырастет ошибка, если перемешать значения?']]}/></>,
 'Дерево задаёт вопросы, например выше ли пульс порога. Лес усредняет прогнозы деревьев. Мы сравниваем места, потому что шкалы трёх методов разные. На реальной метке базовый лес без дополнительных столбцов дал среднюю ROC AUC '+fmt(d.auc,3)+' по шести разбиениям. Это мера разделения классов.'],
 ['Три уровня шума × три уровня связи',<Design/>,
 'Число разных значений называют кардинальностью. Корреляция показывает, насколько синхронно меняются два столбца. Вместе это девять сочетаний. Каждое проверили шесть раз. В каждом повторе 645 строк идут на обучение, 275 на проверку. В рейтинге 11 исходных признаков, включая центр, плюс шум и копия.'],
 ['Как меняется место пульса?',<Map/>,
 'Посмотрим на верхнюю строку по PI. При двух значениях шума максимальный пульс опустился с шестого на одиннадцатое место, когда появилась почти точная копия. У модели появилась замена. В пяти повторах из шести по PI связь с копией сдвигала место пульса сильнее, чем число значений шума. У всех трёх методов общего победителя нет.'],
 ['Когда шум обгоняет давление?',<Compare/>,
 'Вернёмся к вопросу про давление. Пока случайный столбец содержал только два значения, по MDI он ни разу не обошёл давление. Когда мы дали ему множество разных значений, он оказался выше в четырнадцати сравнениях из восемнадцати. У дерева стало больше порогов для разделения данных, а значит, больше шансов найти случайное совпадение. На тех же моделях по PI таких случаев всего четыре. Меняется вывод аналитика, хотя измерения пациентов остаются прежними.'],
 ['Проверка своей таблицы',<div className="split"><div><h3>Загрузите CSV и выберите цель</h3><p>Сравните три рейтинга, найдите связанные признаки и проверьте, что изменит копия.</p><button className="primary" onClick={open}>Открыть анализатор ↗</button></div><div className="instrument previewRanks"><div className="caption">Быстрый пример · 920 строк · 1 разбиение</div><Table rows={[['Место','MDI','MDI-OOB','PI'],['Макс. пульс',<b>1</b>,<b>1</b>,2],['Сдвиг ST',2,2,<b>1</b>],['Возраст',3,3,3],['Давление',4,4,5],[<em>Шум</em>,5,5,4]]}/></div></div>,
 'Откроем пример и нажмём «Рассчитать важность». На четырёх числовых признаках по MDI лидирует пульс, по PI — сдвиг ST, показатель ЭКГ. Во вкладке «Корреляции» видны связи в самой таблице. Перейдём в «Опыт с копией». При сильной связи пульс по MDI-OOB опускается с первого места на третье, а по PI остаётся вторым. Здесь одно разбиение для быстрого ответа, а в исследовании шесть.'],
 ['Как работает анализатор?',<><Steps rows={[['Браузер','React и Papa Parse читают CSV локально.'],['Случайный лес','Обучается на 70 % строк. Остальные проверяют прогноз.'],['Отчёт','Сравниваем места, связи и влияние копии.']]}/><p>Два класса · до 5 000 строк · до 20 числовых признаков</p></>,
 'Лес работает с нелинейными связями и позволяет проверить каждое дерево отдельно. Модель учится по данным. Формулы рангов фиксированы. При сильной связи проверяем пару вместе. Для разработки использовали Codex для интерфейса и автотестов. Файлы пользователей не передаются агентам. Полный эксперимент Александра выполнен отдельно в Python.'],
 ['Что изменилось после обратной связи?',<div className="split"><div><h3>Внутренний разбор</h3><p>«Почему 303, если записей 920?»</p><p>Показали вклад каждого центра.</p><hr/><p>«Что значит 11-е место?»</p><p>На карте видны метод и все повторы.</p></div><div className="instrument"><div className="caption">Цель внешнего теста</div><div className="big">4 из 5</div><p>За три минуты без подсказки найти, когда шум обходит показатель, и объяснить результат.</p></div></div>,
 'Эти вопросы возникли во время подготовки защиты. Проверку с представителями целевой аудитории мы пока планируем. Сравним работу по таблице и по карте, будем менять порядок заданий. Измерим время, правильность ответа и удобство. Четыре из пяти — наша цель.'],
 ['LARP-DISRUPT PDLC',<div className="team">{[['Дарья Челпанова','Тимлид и координация'],['Герберт Шмидт','Случайный лес, MDI и GitHub Pages'],['Александр Агафонцев','Данные четырёх центров и эксперименты'],['Валерия Толстикова','Карты рангов, графики и оформление'],['Ксения Чеботарёва','Сайт, проверка формул и тесты MVP'],['Дмитрий Ефимов','Ментор']].map(([n,r])=><div key={n}><h3>{n}</h3><p>{r}</p></div>)}</div>,
 'Дарья координирует команду. Герберт работал с моделью и публикацией, Александр подготовил данные и расчёты. Валерия отвечает за визуализацию, Ксения за интерактивную презентацию и проверку решения. Наш ментор — Дмитрий Ефимов.'],
 ['От ноутбука до сайта',<><Steps rows={[['5 декабря','Прототип на 303 записях Кливленда.'],['15 декабря','Все четыре центра. Загрузка CSV и автотесты.'],['До 19 декабря','Тест с пользователями и репетиция защиты.']]}/><p><a href={repo+'/issues/12'}>#12 · Тестирование</a>　<a href={repo+'/issues/15'}>#15 · Защита</a>　<a href={src}>Код и тесты ↗</a></p></>,
 'В GitHub есть история изменений и задачи. В документации связали сценарии с тестами. Перед финалом приоритет у проверки понятности с пятью представителями аудитории и устранения ошибок, которые они найдут.'],
 ['Можно ли исключить давление?',<div className="end"><div><h3>Одного рейтинга недостаточно.</h3><p>Сравните модели с давлением и без него на новых данных. Проверьте, сколько случаев заболевания пропускает каждая.</p><p><a href={repo+'/tree/main/notebooks/heart-disease/results'}>Результаты исследования ↗</a></p></div>
 <div className="qrLinks">{links.map(({href,label,image})=><a key={href} href={href} onClick={href===labUrl?e=>{e.preventDefault();open()}:undefined}><img src={image} alt={'QR-код · '+label}/><span>{label} ↗</span></a>)}</div></div>,
 'Четырнадцать из восемнадцати — это сравнения рейтингов. По ним нельзя судить о числе ошибочных диагнозов. Практическая польза нашей работы в том, что аналитик видит повод перепроверить решение до исключения показателя. Следующий шаг — обучить модели с давлением и без него и на независимых данных сравнить пропуски заболеваний и ложные тревоги. Такую проверку мы пока не проводили. По левому QR-коду можно проверить свою таблицу, по правому — открыть код и расчёты на GitHub.']
 ]
}
const num=n=>String(n).padStart(2,'0')
function Timer(){
 const [start,reset]=useState(Date.now),[sec,tick]=useState(0)
 useEffect(()=>{const t=setInterval(()=>tick(Math.floor((Date.now()-start)/1000)),250);return()=>clearInterval(t)},[start])
 return <button onClick={()=>reset(Date.now())} title="Сбросить таймер">{num(Math.floor(sec/60))}:{num(sec%60)} ↻</button>
}
function App(){
 const [index,go]=useState(0),[lab,setLab]=useState(false),[notes,toggle]=useState(false),[dark,theme]=useState(false),[menu,list]=useState(false),[timer,start]=useState(false)
 const all=slides(()=>{location.hash='lab'})
 const jump=i=>{list(false);location.hash=String(Math.max(0,Math.min(i,all.length-1))+1)}
 const [present,setPresent]=useState(false)
 const [fallback,setFallback]=useState(false)
 const touch=React.useRef(null)
 const full=async()=>{
  if(present){
   if(document.fullscreenElement)await document.exitFullscreen().catch(()=>{})
   setPresent(false);setFallback(false)
   return
  }
  toggle(false);list(false);setPresent(true)
  window.scrollTo({top:0,behavior:'instant'})
  try{
   await document.documentElement.requestFullscreen()
  }catch{setFallback(true)}
 }
 useEffect(()=>{
  const sync=()=>{setPresent(Boolean(document.fullscreenElement));setFallback(false)}
  document.addEventListener('fullscreenchange',sync)
  return ()=>document.removeEventListener('fullscreenchange',sync)
 },[])
 function turn(e){
  if(!present||e.target.closest('button,a,input,select,dialog,summary')||window.getSelection()?.toString())return
  jump(index+(e.clientX<innerWidth*.33?-1:1))
 }
 function swipe(e){
  if(!present||!touch.current)return
  const dx=e.changedTouches[0].clientX-touch.current.clientX
  const dy=e.changedTouches[0].clientY-touch.current.clientY
  touch.current=null
  if(Math.abs(dx)>60&&Math.abs(dx)>Math.abs(dy)*1.5)jump(index+(dx<0?1:-1))
 }
 useEffect(()=>{
  const change=()=>{const h=location.hash.slice(1);setLab(h==='lab');if(h!=='lab')go(Math.max(0,Math.min((parseInt(h)||1)-1,all.length-1)));list(false);toggle(false);window.scrollTo({top:0,behavior:'instant'})}
  change();window.addEventListener('hashchange',change);return()=>window.removeEventListener('hashchange',change)
 },[])
 useEffect(()=>{
  const key=e=>{
   if(lab||e.target.tagName==='SELECT'||e.metaKey||e.ctrlKey||e.altKey)return
   if(e.key===' '&&present&&!e.target.closest('button,a')){e.preventDefault();jump(index+1)}
   if(['ArrowRight','PageDown'].includes(e.key)){e.preventDefault();jump(index+1)}
   if(['ArrowLeft','PageUp'].includes(e.key)){e.preventDefault();jump(index-1)}
   if(['n','т'].includes(e.key)){toggle(x=>!x);list(false)}
   if(['m','ь'].includes(e.key))list(x=>!x)
   if(['r','к'].includes(e.key))start(x=>!x)
   if(['f','а'].includes(e.key.toLowerCase())&&!e.repeat)full()
   if(e.key==='Escape'){if(present&&!menu&&!notes)full();toggle(false);list(false)}
  }
  window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key)
 })
 const [title,content,speech]=all[index]
 return <main className={(dark?'night ':'')+(present?'present':'')}>
 <nav><a href="#1">TRUST THE RANK<em>?</em></a>
 <div className="track">{topics.map((topic,i)=><button key={i} title={topic} aria-label={topic} aria-current={i===index?'step':undefined} onClick={()=>jump(i)}>{num(i+1)}</button>)}</div>
 <div className="tools">
 <button onClick={()=>list(!menu)} aria-expanded={menu}>Меню</button>
 <button onClick={()=>toggle(!notes)} aria-pressed={notes}>Речь</button>
 <button title="Сменить тему" aria-label="Сменить тему" onClick={()=>theme(!dark)}>{dark?'☀':'◐'}</button>
 <button className="primary" onClick={full} title="Полноэкранный показ · F">На весь экран ⛶</button></div></nav>
 {fallback&&<button className="exitShow" onClick={full} aria-label="Выйти из показа">×</button>}
 <article onClick={turn} onTouchStart={e=>{touch.current=e.touches.length===1?e.touches[0]:null}} onTouchEnd={swipe} key={index} data-n={index+1}>{index>0&&<><div className="chapter"><div className="kicker">{num(index+1)}　/　{topics[index]}</div>{[11,13].includes(index)&&<img className="urfu" src={urfu} alt="УрФУ"/>}</div><h1>{title}</h1></>}{content}</article>
 <footer><span>{num(index+1)} / {all.length}</span>
 <div className="progress">{topics.map((t,i)=><button aria-label={'Перейти · '+t} key={i} className={i<=index?'past':''} onClick={()=>jump(i)}/>)}</div>
 {timer&&<Timer/>}
 <button className="rehearse" onClick={()=>start(!timer)}>{timer?'Стоп':'Репетиция'}</button>

 <button aria-label="Назад" disabled={!index} onClick={()=>jump(index-1)}>←</button>
 <button aria-label="Далее" disabled={index===all.length-1} onClick={()=>jump(index+1)}>→</button></footer>
 {notes&&<aside><div className="caption">Речь · {num(index+1)}<button onClick={()=>toggle(false)}>×</button></div>{speech}</aside>}
 {menu&&<div className="overlay" onClick={()=>list(false)}><div className="contents"><div className="caption">Содержание<button>×</button></div>{all.map(([v],i)=><button key={i} onClick={()=>jump(i)}><b>{num(i+1)}</b>{v}</button>)}</div></div>}
 {lab&&<Lab dark={dark} theme={theme} close={()=>jump(index)}/>}</main>
}
createRoot(document.getElementById('root')).render(<App/>)
