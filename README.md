# Cleveland — важность максимальной ЧСС в случайном лесе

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

## Ноутбук для доклада на экваторе

[Ноутбук команды](notebooks/heart-disease/heart_disease_importance_baseline.ipynb) использует 920 строк четырёх центров UCI. Условия и числа этого эксперимента приведены в самом ноутбуке. Подготовленные таблицы лежат рядом в datasets. Источник данных — [UCI Heart Disease, CC BY 4.0](https://doi.org/10.24432/C52P4X). Таблицы datasets/mice сохранены для справки. Рабочая импутация строится заново после разбиения.

Из корня репозитория в окружении Python 3.12:

```sh
cd notebooks/heart-disease
python -m pip install -r requirements.txt
jupyter nbconvert --to notebook --execute heart_disease_importance_baseline.ipynb --output /tmp/heart-disease-checked.ipynb --ExecutePreprocessor.timeout=900
```

[План выступления](notebooks/heart-disease/DEFENSE.md). Повторные запуски на проверенных версиях дали одинаковые числовые таблицы. Первоначально сохранённый вывод архива отличался. В репозитории сохранён заново выполненный ноутбук и версии окружения.
