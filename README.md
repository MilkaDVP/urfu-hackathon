# УНЦ ИИ № 1 · защита 5 декабря

Основной результат команды — [ноутбук Cleveland](notebooks/heart-disease/cleveland_protocol.ipynb). Он показывает, как меняется ранг максимальной ЧСС на диагнозе UCI и на контроле с известным механизмом. В каждой серии 30 разбиений, 9 условий и 3 метода. Графики, таблицы и выбор условия работают офлайн с сохранёнными результатами.

## Для защиты

[Презентация с заметками докладчика](notebooks/heart-disease/Экватор%20хакатона%20—%20LARP-DISRUPT%20PDLC.pptx) · [Резервный PDF](notebooks/heart-disease/Экватор%20хакатона%20—%20LARP-DISRUPT%20PDLC.pdf) · [Речь, пояснение терминов и ответы жюри](notebooks/heart-disease/Текст%20выступления.txt) · [Доска задач команды](https://github.com/MilkaDVP/urfu-hackathon/issues/1).

## Запуск основного опыта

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

## Дополнительный опыт на четырёх центрах

[Ноутбук команды](notebooks/heart-disease/heart_disease_importance_baseline.ipynb) использует 920 строк четырёх центров UCI. Условия и числа этого эксперимента приведены в самом ноутбуке. Подготовленные таблицы лежат рядом в datasets. Источник данных — [UCI Heart Disease, CC BY 4.0](https://doi.org/10.24432/C52P4X). Таблицы datasets/mice сохранены для справки. Рабочая импутация строится заново после разбиения.

Из корня репозитория в окружении Python 3.12:

```sh
cd notebooks/heart-disease
python -m pip install -r requirements.txt
jupyter nbconvert --to notebook --execute heart_disease_importance_baseline.ipynb --output /tmp/heart-disease-checked.ipynb --ExecutePreprocessor.timeout=900
```

[План выступления](notebooks/heart-disease/DEFENSE.md). Повторные запуски на проверенных версиях дали одинаковые числовые таблицы. Первоначально сохранённый вывод архива отличался. В репозитории сохранён заново выполненный ноутбук и версии окружения.
