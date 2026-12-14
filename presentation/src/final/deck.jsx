import React,{useState,useEffect} from 'react'
import {createRoot} from 'react-dom/client'
import qr from 'qrcode-generator'
import {Hook,Record,Design,Map,Compare} from './Visuals'
import Lab from './Lab'
import d from './study.json'
import '../index.css'
import './theme.css'
const repo='https://github.com/MilkaDVP/urfu-hackathon'
const src=repo+'/tree/feature/interactive-research-presentation/presentation'
const uci='https://archive.ics.uci.edu/dataset/45/heart+disease'
const code=qr(0,'M')
code.addData('https://milkadvp.github.io/urfu-hackathon/#lab');code.make()
const qrUrl=code.createDataURL(7,28)
const fmt=(n,d=1)=>n.toLocaleString('ru-RU',{maximumFractionDigits:d})
const labels=['2 значения','16 значений','Непрерывный']
function Bars({names,values,format=fmt}){
 return <div className="bars">{values.map((v,i)=><div key={i}><span>{names[i]}</span><div><i style={{width:100*v/Math.max(...values)+'%'}}/><b>{format(v)}</b></div></div>)}</div>
}
function Table({rows}){
 return <table><thead><tr>{rows[0].map((v,j)=><th key={j}>{v}</th>)}</tr></thead><tbody>{rows.slice(1).map((row,i)=><tr key={i}>{row.map((v,j)=><td key={j}>{v}</td>)}</tr>)}</tbody></table>
}
function Steps({rows}){return <div className="steps">{rows.map(([t,s],i)=><div key={i}><b>0{i+1}</b><h3>{t}</h3><p>{s}</p></div>)}</div>}

const topics=['Вопрос','Для кого','Аналоги','Данные','Три метода','Эксперимент','Шум','Карта рангов','Проверка пары','Итог опыта','Демонстрация','Архитектура','Обратная связь','Команда','Разработка','Вывод']
function slides(open){
 return [
 ['Можно ли доверять рейтингу признаков?',<div className="split hero"><div><div className="kicker">УНЦ ИИ № 1 · LARP-DISRUPT PDLC</div>
 <h1>Можно ли доверять рейтингу, если <em>даже шум обгоняет реальные показатели?</em></h1>
 <p>Проверяем, как число значений и связь между столбцами меняют оценку их важности.</p>
 <div className="actions"><a className="primary" href="#2">Начать показ →</a><button onClick={open}>Анализ CSV</button></div></div><Hook/></div>,
 'Представьте, что в вашу таблицу добавили случайные числа. Почему они оказались выше настоящего измерения? Справа один и тот же набор обследований. Мы меняем число возможных значений случайного столбца. В этом примере он поднимается с тринадцатого места на восьмое. Разберёмся, что с этим делать.'],
 ['Кому нужна проверка рейтинга?',<div className="split audience"><div><h3>Аналитик биомедицинских данных</h3><p>Выбирает, какие показатели оставить для следующего анализа.</p><hr/><h3>Клиницист-исследователь</h3><p>Объясняет коллегам, почему методы по-разному оценили один показатель.</p></div><div className="quote"><div className="kicker">Пример решения</div>Пульс опустился в рейтинге. <em>Можно ли убрать его из модели?</em></div></div>,
 'Давайте познакомимся. Мы команда LARP-DISRUPT PDLC. Представим подготовку исследования. Аналитик предлагает убрать пульс из таблицы, потому что он оказался в конце рейтинга. Коллега замечает, что другой метод ставит его выше. Им нужна проверка до того, как они решат, какие данные оставить.'],
 ['Что можно проверить без кода?',<Table rows={[['Инструмент','Что показывает','Как проверить шум'],[<a href="https://scikit-learn.org/stable/auto_examples/inspection/plot_permutation_importance.html">scikit-learn</a>,'MDI и перестановки','Написать скрипт'],[<a href="https://shap.readthedocs.io/en/latest/generated/shap.TreeExplainer.html">SHAP TreeExplainer</a>,'Вклад в отдельный прогноз','Добавить до обучения'],[<strong>Trust the Rank</strong>,'Три рейтинга рядом','Шум добавляется сам']]}/>,
 'В Python можно настроить весь эксперимент. SHAP полезен, когда разбирают конкретный прогноз. Мы решаем более узкую задачу. Пользователь загружает таблицу, а сервис сам добавляет случайный столбец и показывает, кого тот обошёл.'],
 ['920 записей из четырёх центров',<div className="split"><div><p><a href={uci}>UCI Heart Disease</a> · данные обследований сердца</p><Bars names={['Кливленд','Венгрия','Лонг-Бич, VA','Швейцария']} values={d.centers}/></div><Record/></div>,
 'Одна строка соответствует обследованию. Например, у первого пациента 63 года, давление 145, максимальный пульс 150. Цель равна единице, если код заболевания больше нуля. Нас интересует поведение модели, медицинских рекомендаций мы не даём.'],
 ['Как лес оценивает признаки?',<><p>Случайный лес объединяет прогнозы 36 деревьев. Первое место получает признак с самой высокой оценкой.</p><Steps rows={[['MDI','Как признак разделял примеры при обучении?'],['MDI-OOB','Помогает ли он на строках, которых дерево не видело?'],['PI','Насколько вырастет ошибка, если перемешать значения?']]}/></>,
 'Дерево задаёт вопросы, например выше ли пульс порога. Лес усредняет прогнозы деревьев. Мы сравниваем места, потому что шкалы трёх методов разные. На реальной метке базовый лес без дополнительных столбцов дал среднюю ROC AUC '+fmt(d.auc,3)+' по шести разбиениям. Это мера разделения классов.'],
 ['Три уровня шума × три уровня связи',<Design/>,
 'Число разных значений называют кардинальностью. Корреляция показывает, насколько синхронно меняются два столбца. Вместе это девять сочетаний. Каждое проверили шесть раз. В каждом повторе 645 строк идут на обучение, 275 на проверку. В рейтинге 11 исходных признаков, включая центр, плюс шум и копия.'],
 ['Случайный столбец набирает вес',<div className="split"><div><div className="number">{fmt(d.noise[2]/d.noise[0],1)}×</div><p>Во столько раз выросла средняя доля шума по MDI.</p></div><div className="instrument"><div className="caption">Важность шума · MDI</div><Bars names={labels} values={d.noise} format={n=>fmt(n,2)+' %'}/></div></div>,
 'Мы усреднили оценки по шести разбиениям и трём уровням связи. Шум создавали независимо от ответа. Его доля выросла с одного до пяти процентов. Поэтому высокий MDI сам по себе ещё не доказывает полезность столбца.'],
 ['Как меняется место признака?',<Map/>,
 'Читайте верхнюю строку слева направо. По PI пульс опустился с шестого на одиннадцатое место, когда появилась почти точная копия. Модель может заменить один столбец другим. Половинки возникают при усреднении двух центральных мест. Нажмём на одиннадцатое место. В двух повторах из шести шум обошёл пульс. Можно сменить метод, выбрать искусственный исход или скачать таблицу.'],
 ['Если перемешать оба столбца?',<div className="split"><div><div className="number">{fmt(d.pair[2]/d.pair[0],1)}×</div><p>При связи 0,95 ошибка выросла вчетверо сильнее, чем при перемешивании одного пульса.</p></div><div className="instrument"><div className="caption">Рост ошибки Брайера · PI</div><Bars names={['Пульс','Копия','Пара']} values={d.pair} format={n=>fmt(n,4)}/></div></div>,
 'Ошибка Брайера измеряет расхождение вероятности прогноза с фактом. Для пары одинаково переставляем строки обоих столбцов. При этом ошибка растёт примерно в четыре раза сильнее, чем для одного пульса. Это среднее по 18 опытам.'],
 ['Что сильнее меняло место признака?',<Compare/>,
 'Сравнили абсолютные сдвиги места между крайними настройками, усредняя по второму фактору. В контрольном опыте мы сами задали полезный сигнал в формуле исхода. Там связь победила у всех методов. На реальной метке устойчивого общего победителя нет. Шести повторов мало для широких обобщений.'],
 ['Проверка своей таблицы',<div className="split"><div><h3>Загрузите CSV и выберите цель</h3><p>Сервис добавит шум, обучит лес и сравнит три рейтинга.</p><button className="primary" onClick={open}>Открыть анализатор ↗</button></div><div className="instrument previewRanks"><div className="caption">Быстрый пример · 920 строк · 1 разбиение</div><Table rows={[['Место','MDI','MDI-OOB','PI'],['Макс. пульс',<b>1</b>,<b>1</b>,2],['Сдвиг ST',2,2,<b>1</b>],['Возраст',3,3,3],['Давление',4,4,5],[<em>Шум</em>,5,5,4]]}/></div></div>,
 'Откроем пример и нажмём «Рассчитать важность». На четырёх числовых признаках по MDI лидирует пульс, по PI — сдвиг ST, показатель ЭКГ. Теперь выберем непрерывный шум и сравним результат. Можно скачать оценки. Здесь одно разбиение для быстрого ответа, а в исследовании шесть.'],
 ['Как работает анализатор?',<><Steps rows={[['Браузер','React и Papa Parse читают CSV локально.'],['Случайный лес','Обучается на 70 % строк. Остальные проверяют прогноз.'],['Отчёт','Код сравнивает места и проверяет самую связанную пару.']]}/><p>Два класса · до 5 000 строк · до 20 числовых признаков</p></>,
 'Лес работает с нелинейными связями и позволяет проверить каждое дерево отдельно. Модель учится по данным. Формулы рангов фиксированы. При сильной связи проверяем пару вместе. Для разработки использовали Codex для интерфейса и автотестов. Файлы пользователей не передаются агентам. Полный эксперимент Александра выполнен отдельно в Python.'],
 ['Что изменилось после обратной связи?',<div className="split"><div><h3>Внутренний разбор</h3><p>«Почему 303, если записей 920?»</p><p>Показали вклад каждого центра.</p><hr/><p>«Что значит 11-е место?»</p><p>На карте видны метод и все повторы.</p></div><div className="instrument"><div className="caption">Цель внешнего теста</div><div className="big">4 из 5</div><p>За три минуты без подсказки найти, когда шум обходит показатель, и объяснить результат.</p></div></div>,
 'Эти вопросы возникли во время подготовки защиты. Проверку с представителями целевой аудитории мы пока планируем. Сравним работу по таблице и по карте, будем менять порядок заданий. Измерим время, правильность ответа и удобство. Четыре из пяти — наша цель.'],
 ['LARP-DISRUPT PDLC',<div className="team">{[['Дарья Челпанова','Тимлид и координация'],['Герберт Шмидт','Случайный лес, MDI и GitHub Pages'],['Александр Агафонцев','Данные четырёх центров и эксперименты'],['Валерия Толстикова','Карты рангов, графики и оформление'],['Ксения Чеботарёва','Сайт, проверка формул и тесты MVP'],['Дмитрий Ефимов','Ментор']].map(([n,r])=><div key={n}><h3>{n}</h3><p>{r}</p></div>)}</div>,
 'Дарья координирует команду. Герберт работал с моделью и публикацией, Александр подготовил данные и расчёты. Валерия отвечает за визуализацию, Ксения за интерактивную презентацию и проверку решения. Наш ментор — Дмитрий Ефимов.'],
 ['От ноутбука до сайта',<><Steps rows={[['5 декабря','Прототип на 303 записях Кливленда.'],['15 декабря','Все четыре центра. Загрузка CSV и автотесты.'],['До 19 декабря','Тест с пользователями и репетиция защиты.']]}/><p><a href={repo+'/issues/12'}>#12 · Тестирование</a>　<a href={repo+'/issues/15'}>#15 · Защита</a>　<a href={src}>Код и тесты ↗</a></p></>,
 'В GitHub есть история изменений и задачи. В документации связали сценарии с тестами. Перед финалом приоритет у проверки понятности с пятью представителями аудитории и устранения ошибок, которые они найдут.'],
 ['Стоит ли удалять признак?',<div className="end"><div><h3>Сначала сравните методы и проверьте связанные столбцы.</h3><button className="primary" onClick={open}>Открыть анализатор</button><p><a href={repo}>GitHub</a>　<a href={repo+'/tree/main/notebooks/heart-disease/results'}>Результаты исследования</a></p></div><img src={qrUrl} alt="QR-код анализатора"/></div>,
 'Низкое место пульса могло означать, что у модели есть замена. Поэтому перед удалением признака проверьте шум и связанные столбцы, затем сравните качество модели с этим признаком и без него. По QR-коду можно попробовать сервис.']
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
 const full=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.().catch(()=>{})
 useEffect(()=>{
  const change=()=>{const h=location.hash.slice(1);setLab(h==='lab');if(h!=='lab')go(Math.max(0,Math.min((parseInt(h)||1)-1,all.length-1)));list(false);toggle(false);window.scrollTo({top:0,behavior:'instant'})}
  change();window.addEventListener('hashchange',change);return()=>window.removeEventListener('hashchange',change)
 },[])
 useEffect(()=>{
  const key=e=>{
   if(lab||e.target.tagName==='SELECT'||e.metaKey||e.ctrlKey||e.altKey)return
   if(['ArrowRight','PageDown'].includes(e.key))jump(index+1)
   if(['ArrowLeft','PageUp'].includes(e.key))jump(index-1)
   if(['n','т'].includes(e.key)){toggle(x=>!x);list(false)}
   if(['m','ь'].includes(e.key))list(x=>!x)
   if(['r','к'].includes(e.key))start(x=>!x)
   if(['f','а'].includes(e.key))full()
   if(e.key==='Escape'){toggle(false);list(false)}
  }
  window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key)
 })
 const [title,content,speech]=all[index]
 return <main className={dark?'night':''}>
 <nav><a href="#1">TRUST THE RANK<em>?</em></a>
 <div className="track">{topics.map((topic,i)=><button key={i} title={topic} aria-label={topic} aria-current={i===index?'step':undefined} onClick={()=>jump(i)}>{num(i+1)}</button>)}</div>
 <div className="tools">
 <button onClick={()=>list(!menu)} aria-expanded={menu}>Меню</button>
 <button onClick={()=>toggle(!notes)} aria-pressed={notes}>Речь</button>
 <button title="Сменить тему" aria-label="Сменить тему" onClick={()=>theme(!dark)}>{dark?'☀':'◐'}</button>
 <button className="primary" onClick={()=>location.hash='lab'}>Анализ CSV</button></div></nav>
 <article key={index} data-n={index+1}>{index>0&&<><div className="kicker">{num(index+1)}　/　{topics[index]}</div><h1>{title}</h1></>}{content}</article>
 <footer><span>{num(index+1)} / 16</span>
 <div className="progress">{topics.map((t,i)=><button aria-label={'Перейти · '+t} key={i} className={i<=index?'past':''} onClick={()=>jump(i)}/>)}</div>
 {timer&&<Timer/>}
 <button className="rehearse" onClick={()=>start(!timer)}>{timer?'Стоп':'Репетиция'}</button>
 <button className="screen" onClick={full} title="На весь экран">⛶</button>
 <button aria-label="Назад" disabled={!index} onClick={()=>jump(index-1)}>←</button>
 <button aria-label="Далее" disabled={index===all.length-1} onClick={()=>jump(index+1)}>→</button></footer>
 {notes&&<aside><div className="caption">Речь · {num(index+1)}<button onClick={()=>toggle(false)}>×</button></div>{speech}</aside>}
 {menu&&<div className="overlay" onClick={()=>list(false)}><div className="contents"><div className="caption">Содержание<button>×</button></div>{all.map(([v],i)=><button key={i} onClick={()=>jump(i)}><b>{num(i+1)}</b>{v}</button>)}</div></div>}
 {lab&&<Lab close={()=>jump(index)}/>}</main>
}
createRoot(document.getElementById('root')).render(<App/>)
