# LARP-DISRUPT PDLC · Как кардинальность и корреляция меняют важность признаков

**LARP-DISRUPT PDLC · УНЦ ИИ № 1 · финальная защита 19 декабря 2026 года**

[Открыть показ](https://milkadvp.github.io/urfu-hackathon/#1) · [Режим докладчика](https://milkadvp.github.io/urfu-hackathon/#/presenter) · [Речь и ответы на вопросы](notebooks/heart-disease/Текст%20выступления.txt) · [История задач](https://github.com/MilkaDVP/urfu-hackathon/issues?q=is%3Aissue) · [История кода](https://github.com/MilkaDVP/urfu-hackathon/commits/feature/interactive-research-presentation/)

На 920 обследованиях из четырёх центров мы проверили, когда случайный столбец получает высокую оценку и когда копия скрывает вклад пульса. Аналитик может проверить оба эффекта перед тем, как исключать признак из модели. Семиминутный показ включает пример работы с ИИ на слайде 6, интерактивные графики и карту на слайдах 7–10, роли и этапы работы на слайде 11. На последнем слайде есть QR-код со ссылкой на код и результаты.

## Результаты и проверенные гипотезы

| Гипотеза | Результат на метке UCI | Где проверить |
|---|---|---|
| H1. Рост кардинальности увеличивает MDI шума | Средняя доля выросла с 1,10% до 5,03%. Непрерывный шум опередил давление в 14 из 18 сравнений, бинарный в 0 из 18. | [Ранги и оценки](notebooks/heart-disease/results/clinical_scores.csv) |
| H2. Корреляция с копией снижает PI пульса | При переходе от 0 к 0,95 индивидуальная оценка снизилась в 17 из 18 сравнений. При 0,95 отношение средних приростов ошибки Брайера для пары и одного пульса составило 3,98. | [Раздельное и совместное перемешивание](notebooks/heart-disease/results/clinical_design.csv) |
| H3. Ведущий фактор зависит от метода | Связь с копией сильнее меняла место пульса в 2/6 разбиений по MDI, 5/6 по PI и 3/6 по MDI-OOB. | [Парные сдвиги](notebooks/heart-disease/results/clinical_effects.csv) |

Восемнадцать сравнений образованы шестью разбиениями и тремя уровнями второго фактора. Они зависимы. Для H3 внутри каждого разбиения берём сдвиг ранга между крайними условиями, усредняем по второму фактору и сравниваем абсолютные значения. Равные величины считаем ничьей. На отдельном [контрольном исходе](notebooks/heart-disease/results/controlled_effects.csv) с заранее заданным сигналом связь преобладала во всех шести повторах у каждого метода. Выводы описывают поведение модели в этом эксперименте. По ним нельзя судить о причинном влиянии показателя на болезнь.

## Как повторить финальный эксперимент

Код финала находится в ветке `feature/interactive-research-presentation`. В чистой папке с Python 3.12 выполните следующие команды.

```sh
git clone --branch feature/interactive-research-presentation --single-branch https://github.com/MilkaDVP/urfu-hackathon.git
cd urfu-hackathon/notebooks/heart-disease
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements-final.txt
python verify_final.py --control
```

В Windows для активации используйте `.venv\\Scripts\\Activate.ps1`. Для быстрой проверки одного разбиения запустите `python verify_final.py --first`. Без флага программа повторяет шесть разбиений клинической серии, с флагом `--control` также выполняет контрольный эксперимент. Скрипт выполняет вычислительные ячейки [ноутбука команды](notebooks/heart-disease/heart_disease_importance_baseline.ipynb), проверяет ручной пример MDI-OOB и сравнивает новые значения с таблицами без перезаписи файлов. В полной серии ожидаются 2 106 совпавших строк оценок, 54 строки условий, 6 базовых проверок и 18 парных сдвигов. Числовые допуски заданы в [скрипте](notebooks/heart-disease/verify_final.py).

**Данные.** [UCI Heart Disease](https://doi.org/10.24432/C52P4X), Janosi, Steinbrunn, Pfisterer, Detrano, 1989, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). [Объединённая таблица до заполнения пропусков](notebooks/heart-disease/datasets/combined_before_imputation.csv) содержит 303 записи Кливленда, 294 из Венгрии, 200 из Лонг-Бич и 123 из Швейцарии. Метка заболевания равна 1 при num > 0. Для проверки оставляем 275 строк, разделяя по центру и ответу. Для обучения и расчёта параметров заполнения пропусков используем 645 строк. Оцениваем десять клинических полей, центр, независимый шум и синтетическую копию максимального пульса. Индикаторы каждой категории оцениваем совместно.

**Параметры.** Уровни шума 2, 16, непрерывный. Целевая корреляция 0, 0,50, 0,95. Начальные значения генератора 241, 307, 419, 523, 617 и 733. Для каждой комбинации обучаем случайный лес из 36 деревьев глубиной до 10. У PI шесть перестановок. Сравниваем места, у первого признака наибольшая оценка. Контрольная серия использует отдельно добавленный сигнал и 14 признаков. Результаты двух серий хранятся раздельно.

## Презентация и история проекта

Из каталога `presentation` последовательно выполните `npm ci`, `npm run validate`, `npm run build` в Node.js 22.12+ и откройте `dist/index.html`. Комбинации вычисляются из CSV при сборке и открытии слайдов. [Обработка данных](presentation/src/lib/evidence.ts) · [Графики](presentation/src/Research.tsx) · [Автоматическая проверка](presentation/scripts/validate-data.mjs) · [Сценарий](presentation/src/data/speech.json).

F включает полный экран. Стрелки переключают слайды. R повторяет показ текущего слайда. Сначала откройте «Речь» на экране докладчика, затем разверните слайды на проекторе. На слайдах 1, 3, 7 и 8 графики переключаются автоматически до первого ручного выбора.

В [протоколе № 2](https://github.com/MilkaDVP/urfu-hackathon/issues/2) и [серии № 10](https://github.com/MilkaDVP/urfu-hackathon/issues/10) зафиксирован ранний этап Cleveland. [Независимая проверка № 9](https://github.com/MilkaDVP/urfu-hackathon/issues/9) на 18 декабря остаётся открытой. Роли и вехи показаны на слайде 11. ИИ помогал готовить код, проверять данные и строить графики. Все результаты на слайдах можно пересчитать по указанным таблицам.

**Литература.** [Breiman, 2001, Random Forests](https://doi.org/10.1023/A:1010933404324) описывает метод. [Strobl и соавторы, 2007](https://doi.org/10.1186/1471-2105-8-25) разбирают смещение важности, [Strobl и соавторы, 2008](https://doi.org/10.1186/1471-2105-9-307) обсуждают зависимые признаки. Формулу MDI-OOB брали из [Li и соавторы, 2019, уравнение 14](https://proceedings.neurips.cc/paper/2019/hash/702cafa3bb4c9c86e4a3b6834b45aedd-Abstract.html).

---

## Архив промежуточной защиты 5 декабря

Результат промежуточного этапа — [ноутбук Cleveland](notebooks/heart-disease/cleveland_protocol.ipynb). Он показывает, как меняется ранг максимальной ЧСС на диагнозе UCI и на контроле с известным механизмом. В каждой серии 30 разбиений, 9 условий и 3 метода. Графики, таблицы и выбор условия работают офлайн с сохранёнными результатами.

### Для промежуточной защиты

[Презентация с заметками докладчика](notebooks/heart-disease/Экватор%20хакатона%20—%20LARP-DISRUPT%20PDLC.pptx) · [Резервный PDF](notebooks/heart-disease/Экватор%20хакатона%20—%20LARP-DISRUPT%20PDLC.pdf) · [Речь, пояснение терминов и ответы жюри](https://github.com/MilkaDVP/urfu-hackathon/blob/84200cc/notebooks/heart-disease/Текст%20выступления.txt) · [Доска задач команды](https://github.com/MilkaDVP/urfu-hackathon/issues/1).

### Запуск раннего опыта Cleveland

Из корня репозитория в активном окружении Python 3.12:

```sh
cd notebooks/heart-disease
python -m pip install -r requirements.txt
jupyter nbconvert --to notebook --execute cleveland_protocol.ipynb --output cleveland_checked.ipynb
```

В VS Code или Jupyter откройте тот же ноутбук, выберите ядро окружения и выполните все ячейки. Быстрая проверка заново обучает леса для первого разбиения каждой метки. Полный расчёт обновляет опубликованные таблицы:

```sh
python cleveland_study.py --jobs 2 --repeats 1 --out check
python cleveland_study.py --jobs 4
```

Для проверки первого повтора сравните `check/paired.csv` со строками repeat=0 в `results/cleveland/paired.csv`. В `scores.csv.gz` сохранены оценки, ранги всех 15 полей, AUC и фактические параметры. `effects.csv` содержит эффекты по каждому методу. `paired.csv` — основной контраст D. [Сценарий защиты](notebooks/heart-disease/DEFENSE.md).

## Предыдущий пилот Cleveland

Пилот команды LARP-DISRUPT PDLC сравнивает ранг thalach при 2 и 8 уровнях независимого шума. Целевая корреляция с синтетической копией равна нулю. Используем общий стратифицированный split 70/30, seed 42 и 200 деревьев. Целевая метка — num > 0. Пропуски заполняются модой по train. Пилот сохраняет числовую кодировку категорий UCI, что влияет на доступные разбиения деревьев. Один повтор показывает поведение конкретной модели. Для выводов запланированы повторные разбиения, полная сетка и два других метода.

## Запуск из корня проекта

Python 3.12. Создайте окружение, активируйте его (в Windows PowerShell используйте `.venv/Scripts/Activate.ps1`) и выполните:

```sh
python -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python baseline.py --seed 42 --out outputs/mdi.csv
jupyter lab cleveland.ipynb
```

В Jupyter запустите все ячейки с чистого ядра. В VS Code выберите ядро из .venv. Для проверки без интерфейса:

```sh
jupyter nbconvert --execute --to notebook cleveland.ipynb --output-dir outputs
python -c "from pathlib import Path as P; assert P('outputs/mdi.csv').read_bytes() == P('outputs/notebook.csv').read_bytes()"
```

В CSV одна строка на условие и признак. Колонки feature, mdi, rank дают имя, важность и ранг (средний при равенстве). Остальные колонки фиксируют seed, целевые K и r и фактические значения на train/test. Для проверки смотрите строки thalach. Полный эксперимент и критерий сравнения обсуждаются в бэклоге.

## Данные

Janosi, Steinbrunn, Pfisterer, Detrano (1989), Heart Disease, UCI, CC BY 4.0. [Карточка и лицензия](https://doi.org/10.24432/C52P4X). Загрузчик проверяет SHA-256 и кеширует processed.cleveland.data в data/. Ожидаются 303 строки, 13 входных полей и метка num. Знак вопроса означает пропуск. Для офлайн-запуска заранее поместите файл в кеш. Если сервер UCI недоступен, [копия файла](https://github.com/lanpa/tensorboardX/blob/master/examples/processed.cleveland.data) проходит ту же проверку контрольной суммы.

### Запуск полного ноутбука на четырёх центрах

[Ноутбук команды](notebooks/heart-disease/heart_disease_importance_baseline.ipynb) использует 920 строк четырёх центров UCI. Условия и числа этого эксперимента приведены в самом ноутбуке. Подготовленные таблицы лежат рядом в datasets. Источник данных — [UCI Heart Disease, CC BY 4.0](https://doi.org/10.24432/C52P4X). Таблицы datasets/mice сохранены для справки. Рабочая импутация строится заново после разбиения.

Из корня репозитория в окружении Python 3.12:

```sh
cd notebooks/heart-disease
python -m pip install -r requirements.txt
jupyter nbconvert --to notebook --execute heart_disease_importance_baseline.ipynb --output /tmp/heart-disease-checked.ipynb --ExecutePreprocessor.timeout=900
```

[План выступления](notebooks/heart-disease/DEFENSE.md). Повторные запуски на проверенных версиях дали одинаковые числовые таблицы. Первоначально сохранённый вывод архива отличался. В репозитории сохранён заново выполненный ноутбук и версии окружения.
