import { extraCurriculum } from './curriculum-extra.js';
// «Понятно!» · Оригинальные задания для демонстрационного курса.
// Числовой ответ хранится строкой: десятичная запятая и точка равноправны.
// Для match порядок фиксируют левые карточки; answer — JSON-массив правых.
// parallelQuestions[i] отрабатывает тот же приём, что questions[i].
/* Original V1 subject previews are replaced by the multilingual catalogue.
const baseSubjects = [
  { id: "math", title: "Математика", icon: "∑", available: true, status: "Доступно", description: "7 класс · семь коротких тем" },
  { id: "russian", title: "Русский язык", icon: "Аа", available: false, status: "В планах", description: "Следующий курс: части речи и пунктуация" },
  { id: "english", title: "Английский язык", icon: "Aa", available: false, status: "В планах", description: "Следующий курс: слова и грамматика" }
];
*/
const C = (id, prompt, options, answer, explanation, hint) => ({ id, type: "choice", prompt, options, answer, explanation, hint });
const I = (id, prompt, answer, explanation, hint, aliases = []) => ({ id, type: "input", prompt, answer, explanation, hint, aliases });
const M = (id, prompt, entries, explanation, hint) => {
  const pairs = entries.map(([left, right]) => ({ left, right }));
  return { id, type: "match", prompt, pairs, answer: JSON.stringify(pairs.map(p => p.right)), explanation, hint };
};
const data = [
  {
    id: "fractions", title: "Дроби без путаницы", icon: "🍕", color: "#E86C48",
    description: "Делим пиццу на равные кусочки и складываем дроби с разными знаменателями.",
    explanation: "Знаменатель говорит, на сколько равных частей разделили целое. Числитель — сколько таких частей взяли.\n1. Чтобы сложить 1/2 и 1/3, нарежь обе доли на одинаковые кусочки. Общий знаменатель — 6.\n2. Половина равна 3/6, а треть — 2/6. Мы умножили верх и низ каждой дроби на одно и то же число, поэтому её величина не изменилась.\n3. Теперь части одинаковые: 3/6 + 2/6 = 5/6. Складываем числители, а знаменатель оставляем.",
    simplerExplanation: "Представь пиццу из 6 одинаковых кусочков. Половина — 3 кусочка, треть — ещё 2. Всего 5 кусочков из 6. Так получается 5/6.",
    alternateExample: "1/2 + 1/4: представь четыре одинаковых дольки. Половина — две дольки. Две плюс одна — три, значит ответ 3/4.",
    questions: [
      C("fr1", "Какой из этих знаменателей подойдёт и для 1/2, и для 1/3?", ["5", "6", "3", "2"], "6", "6 делится и на 2, и на 3. Поэтому обе доли можно выразить в шестых.", "Ищи число, которое делится на оба знаменателя."),
      I("fr2", "Заполни пропуск: 2/3 = __/12.", "8", "Знаменатель 3 увеличили в 4 раза. Числитель тоже: 2 × 4 = 8.", "Во сколько раз 12 больше 3?"),
      M("fr3", "Сопоставь равные дроби.", [["1/2", "3/6"], ["2/3", "4/6"], ["1/3", "2/6"]], "Умножай или дели числитель и знаменатель на одно и то же число.", "Все правые карточки записаны в шестых."),
      I("fr4", "Ты прочитал 1/4 книги утром и ещё 1/3 вечером. Какую часть книги ты прочитал? Ответ запиши дробью.", "7/12", "1/4 = 3/12, а 1/3 = 4/12. Всего 3/12 + 4/12 = 7/12.", "Найди общий знаменатель для 4 и 3.")
    ],
    parallelQuestions: [
      C("frp1", "Какой знаменатель подойдёт и для 1/4, и для 1/6?", ["10", "12", "6"], "12", "12 делится и на 4, и на 6.", "Проверь делимость."),
      I("frp2", "Заполни: 3/4 = __/12.", "9", "Верх и низ умножили на 3: 3 × 3 = 9.", "12 : 4 = 3."),
      M("frp3", "Найди равные доли.", [["1/4", "2/8"], ["1/2", "4/8"], ["3/4", "6/8"]], "Приведи дроби к знаменателю 8.", "1/4 — это две восьмых."),
      I("frp4", "В кувшин налили 1/2 литра и ещё 1/5 литра. Сколько литров получилось? Ответ запиши дробью.", "7/10", "1/2 = 5/10; 1/5 = 2/10; сумма равна 7/10.", "Считай десятыми.")
    ]
  },
  {
    id: "equations", title: "Уравнение как весы", icon: "⚖️", color: "#7066D9",
    description: "Сохраняем равновесие двух частей и находим неизвестное.",
    explanation: "Равенство похоже на весы. Если сделать одно и то же с обеими частями, равновесие сохранится.\n1. В уравнении 3x + 5 = 20 сначала вычитаем 5 слева и справа: 3x = 15.\n2. Делим обе части на 3: x = 5.\n3. Проверяем: 3 × 5 + 5 = 20. Значит, число найдено верно.",
    simplerExplanation: "Три одинаковые коробки и ещё 5 карандашей — это 20 карандашей. Убери 5: в трёх коробках 15. Подели поровну: в каждой по 5.",
    alternateExample: "2y − 4 = 10. Прибавь 4 к обеим частям: 2y = 14. Раздели на 2: y = 7.",
    questions: [
      C("eq1", "С какого шага удобно начать решение 4x + 7 = 31?", ["Вычесть 7 из обеих частей", "Вычесть 7 только слева", "Разделить только 31 на 4"], "Вычесть 7 из обеих частей", "Так слева исчезнет +7, и останется 4x = 24.", "Нужно убрать +7, не нарушив равенство."),
      I("eq2", "Реши: 5x = 35. Чему равен x?", "7", "Раздели обе части на 5: 35 : 5 = 7.", "x взяли пять раз."),
      M("eq3", "Найди корень каждого уравнения.", [["x − 2 = 3", "5"], ["2x = 8", "4"], ["x + 6 = 9", "3"]], "Первое: 3 + 2 = 5; второе: 8 : 2 = 4; третье: 9 − 6 = 3.", "Подставь предложенное число вместо x."),
      I("eq4", "За 3 одинаковые тетради и ручку за 8 монет заплатили 29 монет. Сколько стоит одна тетрадь?", "7", "Уравнение: 3x + 8 = 29. Тетради вместе стоят 21, одна — 7.", "Сначала узнай цену всех тетрадей без ручки.")
    ],
    parallelQuestions: [
      C("eqp1", "Как первым шагом убрать −6 из 2x − 6 = 12?", ["Прибавить 6 к обеим частям", "Вычесть 6 из обеих частей", "Прибавить 6 только справа"], "Прибавить 6 к обеим частям", "−6 + 6 = 0. Справа тоже прибавляем 6.", "Какое действие обратное вычитанию?"),
      I("eqp2", "Реши: 6x = 48.", "8", "48 : 6 = 8.", "Подели обе части на 6."),
      M("eqp3", "Сопоставь уравнение с его решением.", [["x + 1 = 9", "8"], ["x − 4 = 2", "6"], ["3x = 12", "4"]], "Ответы получаются обратным действием.", "Проверь подстановкой."),
      I("eqp4", "Две одинаковые книги и закладка за 4 монеты стоят 22 монеты. Цена одной книги?", "9", "22 − 4 = 18; 18 : 2 = 9.", "Убери цену закладки.")
    ]
  },
  {
    id: "percentages", title: "Проценты вокруг нас", icon: "🏷️", color: "#089A89",
    description: "Находим часть от числа и не путаем скидку с новой ценой.",
    explanation: "Процент означает сотую часть: 1% = 1/100.\n1. Узнаем 15% от 200. Сначала 1%: 200 : 100 = 2.\n2. Значит, 15% — это 2 × 15 = 30.\n3. Если это скидка, вычитаем 30 из исходной цены: 200 − 30 = 170. Размер скидки и цена после скидки — разные ответы.",
    simplerExplanation: "Разложи 200 монет в 100 одинаковых кучек. В кучке 2 монеты. Пятнадцать кучек — 30 монет, то есть 15%.",
    alternateExample: "25% — это четверть. Четверть от 80 равна 20. После скидки 25% вещь за 80 монет стоит 60.",
    questions: [
      C("pc1", "Чему равен 1% от 500?", ["5", "50", "0,5", "100"], "5", "1% — одна сотая: 500 : 100 = 5.", "Раздели число на 100."),
      I("pc2", "Найди 30% от 90.", "27", "10% от 90 — это 9. Три раза по 9 — 27.", "Сначала найди 10%."),
      M("pc3", "Сопоставь процент и долю.", [["25%", "1/4"], ["50%", "1/2"], ["75%", "3/4"]], "25, 50 и 75 сотых сокращаются до 1/4, 1/2 и 3/4.", "50% — ровно половина."),
      I("pc4", "Рюкзак стоил 240 монет. Скидка составила 25%. Сколько монет нужно заплатить?", "180", "Скидка — четверть от 240, то есть 60. Заплатить нужно 240 − 60 = 180.", "Нужна новая цена, а не сама скидка.")
    ],
    parallelQuestions: [
      C("pcp1", "1% от 700 — это…", ["70", "7", "0,7"], "7", "700 : 100 = 7.", "Один процент — сотая часть."),
      I("pcp2", "Вычисли 20% от 150.", "30", "10% — это 15; 20% — это 30.", "Найди пятую часть числа."),
      M("pcp3", "Соедини понятия.", [["10%", "десятая часть"], ["20%", "пятая часть"], ["100%", "целое"]], "10/100 = 1/10, 20/100 = 1/5, 100/100 = 1.", "Процент — часть от ста."),
      I("pcp4", "Книга стоит 120 монет. Какой станет цена после скидки 10%?", "108", "10% от 120 — 12; 120 − 12 = 108.", "Отними скидку от цены.")
    ]
  },
  {
    id: "proportions", title: "Пропорции в рецепте", icon: "🥣", color: "#C37726",
    description: "Увеличиваем порции и расстояния, сохраняя отношение.",
    explanation: "Если расход на одну порцию постоянен, то при увеличении числа порций все ингредиенты увеличиваются во столько же раз.\n1. Для трёх порций нужно 240 г муки. Найдём расход на одну порцию: 240 : 3 = 80 г.\n2. Для пяти порций нужно 80 × 5 = 400 г.\n3. Проверим отношения: 240/3 = 400/5 = 80. Это прямая пропорциональность.",
    simplerExplanation: "Сначала выясни, сколько нужно на одну штуку. Потом умножь это число на количество штук.",
    alternateExample: "Четыре одинаковых билета стоят 60 монет. Один стоит 15, шесть — 90. Здесь цена за билет не меняется.",
    questions: [
      C("pr1", "Для двух пирогов нужно 6 яблок. Как найти число яблок для одного такого пирога?", ["6 : 2", "6 × 2", "6 + 2"], "6 : 2", "Распределяем 6 яблок между двумя пирогами поровну.", "Приведи количество к одной штуке."),
      I("pr2", "Три одинаковые пачки весят 450 г. Сколько граммов весят пять пачек?", "750", "Одна пачка весит 450 : 3 = 150 г. Пять — 750 г.", "Сначала найди массу одной пачки."),
      M("pr3", "За 1 час велосипедист проезжает 12 км. Сопоставь время и путь при той же скорости.", [["2 ч", "24 км"], ["3 ч", "36 км"], ["5 ч", "60 км"]], "Путь равен скорости, умноженной на время.", "Умножай число часов на 12."),
      I("pr4", "На плане 2 см соответствуют 10 м. Сколько метров соответствуют 7 см?", "35", "1 см — это 10 : 2 = 5 м. Для 7 см получаем 7 × 5 = 35 м.", "Коэффициент один и тот же.")
    ],
    parallelQuestions: [
      C("prp1", "Пять одинаковых карандашей стоят 20 монет. Цена одного?", ["20 : 5", "20 × 5", "20 − 5"], "20 : 5", "Делим общую цену на количество.", "Найди стоимость одной штуки."),
      I("prp2", "Из 300 г теста получается 6 одинаковых булочек. Сколько граммов нужно для 9 булочек?", "450", "На одну — 50 г; 50 × 9 = 450 г.", "300 : 6."),
      M("prp3", "Поезд проходит 30 км за час. Соедини время и путь.", [["2 ч", "60 км"], ["4 ч", "120 км"], ["6 ч", "180 км"]], "Умножай количество часов на 30.", "Скорость постоянна."),
      I("prp4", "На карте 3 см обозначают 12 км. Сколько километров обозначают 5 см?", "20", "1 см соответствует 4 км; 5 × 4 = 20.", "Сначала 12 : 3.")
    ]
  },
  {
    id: "angles", title: "Углы в треугольнике", icon: "📐", color: "#3A88BF",
    description: "Ищем недостающий угол и проверяем, получится ли треугольник.",
    explanation: "Сумма трёх внутренних углов любого треугольника на плоскости равна 180°.\n1. Если известны 45° и 65°, сложи их: 45 + 65 = 110°.\n2. Вычти из 180°: 180 − 110 = 70°. Это третий угол.\n3. Проверка: 45 + 65 + 70 = 180. Все три угла положительны.",
    simplerExplanation: "У треугольника есть «бюджет» 180 градусов. Два угла уже потратили часть, третий получает ровно остаток.",
    alternateExample: "В равнобедренном треугольнике угол между равными сторонами равен 40°. На два равных угла у основания осталось 140°, значит каждый по 70°.",
    questions: [
      C("an1", "Какой набор может быть углами треугольника?", ["40°, 60°, 80°", "30°, 50°, 80°", "90°, 60°, 40°"], "40°, 60°, 80°", "Только 40 + 60 + 80 = 180.", "Сложи три числа."),
      I("an2", "Два угла равны 35° и 75°. Сколько градусов в третьем?", "70", "35 + 75 = 110; 180 − 110 = 70.", "Вычти сумму известных углов из 180."),
      M("an3", "Соедини величину и вид угла.", [["45°", "острый"], ["90°", "прямой"], ["115°", "тупой"]], "Острый угол меньше 90°, прямой равен 90°, тупой находится между 90° и 180°.", "Сравни каждый угол с 90°."),
      I("an4", "В равнобедренном треугольнике угол между равными сторонами равен 50°. Сколько градусов в каждом угле у основания?", "65", "На два равных угла остаётся 180 − 50 = 130°. Каждый равен 65°.", "Остаток делится поровну.")
    ],
    parallelQuestions: [
      C("anp1", "Какие углы могут образовать треугольник?", ["60°, 60°, 60°", "70°, 70°, 70°", "30°, 30°, 30°"], "60°, 60°, 60°", "Три раза по 60° дают 180°.", "Проверь сумму."),
      I("anp2", "Два угла треугольника равны 55° и 60°. Третий угол в градусах?", "65", "180 − (55 + 60) = 65.", "Сложи известные углы."),
      M("anp3", "Укажи вид каждого угла.", [["25°", "острый"], ["90°", "прямой"], ["140°", "тупой"]], "Ориентир для сравнения — прямой угол, 90°.", "25 меньше 90."),
      I("anp4", "Угол между равными сторонами равен 80°. Сколько градусов в одном угле у основания?", "50", "(180 − 80) : 2 = 50.", "На два равных угла остаётся 100°.")
    ]
  },
  {
    id: "powers", title: "Степень без ловушек", icon: "🚀", color: "#A557A1",
    description: "Читаем показатель степени и видим разницу между −3² и (−3)².",
    explanation: "В записи 2³ основание 2, показатель 3. Это три множителя, равных двум: 2 × 2 × 2 = 8.\n1. Выпиши основание столько раз, сколько показывает показатель.\n2. Для отрицательного основания скобки важны: (−3)² = (−3) × (−3) = 9.\n3. Без скобок сначала возводим в степень: −3² = −(3²) = −9.",
    simplerExplanation: "Степень — короткая запись умножения одинаковых чисел. 4² — это не 4 × 2, а 4 × 4.",
    alternateExample: "(−2)³ = (−2) × (−2) × (−2) = −8. У отрицательного основания нечётный показатель сохраняет минус.",
    questions: [
      C("pw1", "Как раскрыть 5³?", ["5 × 5 × 5", "5 × 3", "3 × 3 × 3 × 3 × 3"], "5 × 5 × 5", "Основание 5 надо взять множителем три раза.", "Показатель — количество множителей."),
      I("pw2", "Вычисли 2⁵.", "32", "2 × 2 × 2 × 2 × 2 = 32.", "2⁴ = 16, умножь ещё на 2."),
      M("pw3", "Найди значения степеней.", [["3²", "9"], ["2³", "8"], ["4²", "16"]], "3 × 3 = 9; 2 × 2 × 2 = 8; 4 × 4 = 16.", "Запиши одинаковые множители."),
      I("pw4", "Вычисли −4². Перед четвёркой нет скобок.", "-16", "Сначала возводим 4 в квадрат, затем ставим минус: −(4 × 4) = −16.", "Минус не входит в основание.", ["−16"])
    ],
    parallelQuestions: [
      C("pwp1", "Что означает 3⁴?", ["3 × 3 × 3 × 3", "4 × 4 × 4", "3 × 4"], "3 × 3 × 3 × 3", "Четыре множителя по 3.", "Основание — 3."),
      I("pwp2", "Вычисли 5².", "25", "5 × 5 = 25.", "Квадрат — это произведение числа на себя."),
      M("pwp3", "Соедини степень и значение.", [["2⁴", "16"], ["3³", "27"], ["5²", "25"]], "2 × 2 × 2 × 2 = 16; 3 × 3 × 3 = 27; 5 × 5 = 25.", "Не умножай основание на показатель."),
      I("pwp4", "Вычисли (−4)².", "16", "Скобки включают минус в основание: (−4) × (−4) = 16.", "Произведение двух отрицательных чисел положительно.")
    ]
  },
  {
    id: "expressions", title: "Собираем подобные", icon: "🧩", color: "#508E54",
    description: "Раскрываем скобки и складываем только однотипные слагаемые.",
    explanation: "Подобные слагаемые имеют одинаковую буквенную часть: 2a и 5a, но не 2a и 5b.\n1. В выражении 3(a + 2) + 2a распределяем 3 на оба слагаемых: 3a + 6 + 2a.\n2. Складываем коэффициенты у a: 3a + 2a = 5a. Число 6 остаётся отдельно.\n3. Результат — 5a + 6. При a = 2 исходное и полученное выражения дают 16.",
    simplerExplanation: "Три яблока и два яблока — пять яблок. Так же 3a + 2a = 5a. Отдельное число к «яблокам a» не добавляем.",
    alternateExample: "2(x + 4) − x = 2x + 8 − x = x + 8. У слагаемого x невидимый коэффициент 1.",
    questions: [
      C("al1", "Какая пара слагаемых подобна?", ["7x и −2x", "3x и 3y", "5x и 5x²"], "7x и −2x", "У обеих частей буквенная часть x с одинаковой степенью.", "Сравни буквы и их показатели."),
      I("al2", "Заполни: 8a − 3a = __a.", "5", "8 − 3 = 5; буквенная часть a остаётся.", "Вычти коэффициенты."),
      M("al3", "Сопоставь выражение и упрощённую запись.", [["2(x + 3)", "2x + 6"], ["4a + a", "5a"], ["6y − 2y", "4y"]], "Множитель перед скобками умножает каждое слагаемое. Подобные собираются сложением коэффициентов.", "У одинокой буквы коэффициент 1."),
      I("al4", "Найди значение 2(x + 3) + x при x = 4.", "18", "2(4 + 3) + 4 = 2 × 7 + 4 = 18. Можно сначала упростить до 3x + 6.", "Подставь 4 вместо каждой буквы x.")
    ],
    parallelQuestions: [
      C("alp1", "Какие слагаемые можно объединить?", ["2b и 9b", "2b и 9c", "2b² и 9b"], "2b и 9b", "Буквенная часть b совпадает.", "Нужны одинаковые буквы и степени."),
      I("alp2", "5m + 4m = __m.", "9", "Складываем коэффициенты: 5 + 4 = 9.", "Оба слагаемых содержат m."),
      M("alp3", "Выбери равные выражения.", [["3(a + 2)", "3a + 6"], ["9x − x", "8x"], ["2p + p", "3p"]], "3(a + 2) раскрывается умножением; в оставшихся двух складывай коэффициенты.", "Вычесть x — значит вычесть один x."),
      I("alp4", "Найди значение 3(y + 1) − y при y = 5.", "13", "3 × (5 + 1) − 5 = 18 − 5 = 13.", "Сначала вычисли выражение в скобках.")
    ]
  }
];

const legacyLabels = {
 "fractions": [
  "Fractions, one slice at a time|Kasrlar: bo‘laklardan butunga",
  "Add fractions by making the pieces the same size.|Bo‘laklarni bir xil kattalikka keltirib, kasrlarni qo‘shishni o‘rgan.",
  "1. The denominator tells you how many equal parts make a whole; the numerator tells you how many you have.\n2. To add 1/2 and 1/3, cut each half into three pieces and each third into two: 1/2 = 3/6, 1/3 = 2/6.\n3. Now the pieces match: 3/6 + 2/6 = 5/6.|1. Maxraj butun nechta teng bo‘lakka bo‘linganini, surat esa nechta bo‘lak olinganini bildiradi.\n2. 1/2 va 1/3 ni qo‘shish uchun oltidan bir bo‘laklarga o‘tamiz: 1/2 = 3/6, 1/3 = 2/6.\n3. Endi bo‘laklar bir xil: 3/6 + 2/6 = 5/6.",
  "Cut a pizza into six slices. Half is three slices, a third is two: five slices altogether.|Pitsani olti teng bo‘lakka bo‘l. Yarmi uch bo‘lak, uchdan biri ikki bo‘lak: jami besh bo‘lak.",
  "1/2 + 1/4 = 2/4 + 1/4 = 3/4."
 ],
 "equations": [
  "Equations in balance|Tenglamada muvozanat",
  "Use inverse operations to uncover an unknown number.|Teskari amallar bilan noma’lum sonni top.",
  "1. Think of each side of an equation as one pan of a balance.\n2. In 3x + 5 = 20, subtract 5 from both sides: 3x = 15.\n3. Divide both sides by 3. Check x = 5: 3 × 5 + 5 = 20.|1. Tenglamaning ikki tomonini tarozi pallalari deb tasavvur qil.\n2. 3x + 5 = 20 tenglamasining ikkala tomonidan 5 ni ayir: 3x = 15.\n3. Ikkala tomonni 3 ga bo‘l. Tekshir: x = 5 bo‘lsa, 3 × 5 + 5 = 20.",
  "Undo the last operation first. Whatever you do on the left, do it on the right too.|Oxirgi amalni avval bekor qil. Chap tomonda qilgan amalingni o‘ng tomonda ham bajar.",
  "2x − 4 = 10 → 2x = 14 → x = 7."
 ],
 "percentages": [
  "Percentages in a shop|Do‘kondagi foizlar",
  "Work out discounts and prices without guessing.|Chegirma va yakuniy narxni hisobla.",
  "1. A percent is one hundredth: 1% = 1/100.\n2. To find 15% of 200, find 10% (20) and 5% (10). Together they make 30.\n3. A discount of 30 means you pay 200 − 30 = 170.|1. Bir foiz yuzdan birga teng: 1% = 1/100.\n2. 200 ning 15 foizi uchun 10 foizini (20) va 5 foizini (10) qo‘sh: 30.\n3. Chegirma 30 bo‘lsa, to‘lanadigan narx 200 − 30 = 170.",
  "Think of a hundred squares. If 25 are coloured, a quarter is coloured.|Yuzta katakning 25 tasi bo‘yalsa, kataklarning choragi bo‘yalgan bo‘ladi.",
  "20% of 80 is 16; with that discount you pay 64.|80 ning 20 foizi 16. Shuncha chegirma bilan 64 to‘laysan."
 ],
 "proportions": [
  "Scale up, scale down|Mutanosiblik",
  "Find the value for one item, then scale to any quantity.|Bitta buyumga to‘g‘ri kelgan qiymatdan kerakli miqdorni top.",
  "1. If four notebooks cost 28 coins, each notebook costs 28 ÷ 4 = 7.\n2. Six notebooks then cost 6 × 7 = 42.\n3. This works only if the unit price stays the same.|1. To‘rtta daftar 28 tanga bo‘lsa, bittasi 28 : 4 = 7 tanga.\n2. Demak, oltita daftar 6 × 7 = 42 tanga.\n3. Bu usulda bir donaning narxi o‘zgarmasligi kerak.",
  "First ask ‘how much for one?’ Then multiply by how many you need.|Avval «bittasiga qancha?» degan savolga javob top, so‘ng kerakli songa ko‘paytir.",
  "If 2 bottles hold 3 L, 6 such bottles hold 9 L.|2 ta idishga 3 litr sig‘sa, 6 ta shunday idishga 9 litr sig‘adi."
 ],
 "angles": [
  "A triangle's missing angle|Uchburchakning noma’lum burchagi",
  "Find unknown angles using the 180° angle sum.|Burchaklar yig‘indisi 180° ekanidan foydalan.",
  "1. The three interior angles of a triangle add to 180°.\n2. If two are 40° and 75°, add them: 115°.\n3. The third is 180° − 115° = 65°. Check: all three sum to 180°.|1. Uchburchak ichki burchaklarining yig‘indisi 180°.\n2. Ikkitasi 40° va 75° bo‘lsa, yig‘indisi 115°.\n3. Uchinchisi 180° − 115° = 65°. Hammasini qo‘shib tekshir.",
  "Start with 180 and take away the two angles you know.|180 dan ma’lum bo‘lgan ikkita burchakni ayir.",
  "In an isosceles triangle with a 40° vertex angle, each base angle is (180° − 40°) ÷ 2 = 70°.|Teng yonli uchburchakning uchidagi burchak 40° bo‘lsa, asosidagi har bir burchak (180° − 40°) : 2 = 70°."
 ],
 "powers": [
  "The power of a power|Daraja nimani bildiradi?",
  "Read an exponent as a count of equal factors.|Daraja ko‘rsatkichi orqali nechta bir xil ko‘paytuvchi borligini bil.",
  "1. In 2⁴ the base is 2 and the exponent is 4.\n2. Multiply four factors of 2: 2 × 2 × 2 × 2 = 16.\n3. Parentheses matter: (−3)² = 9 but −3² = −9.|1. 2⁴ yozuvida asos 2, daraja ko‘rsatkichi 4.\n2. To‘rtta 2 ni ko‘paytir: 2 × 2 × 2 × 2 = 16.\n3. Qavs muhim: (−3)² = 9, ammo −3² = −9.",
  "The small raised number counts factors. It is not itself a factor.|Tepadagi kichik son ko‘paytuvchilar sonini bildiradi. U ko‘paytuvchi emas.",
  "4³ = 4 × 4 × 4 = 64."
 ],
 "expressions": [
  "Tidying up expressions|Ifodalarni soddalashtirish",
  "Collect like terms and expand brackets.|O‘xshash hadlarni ixchamla va qavslarni och.",
  "1. Like terms have the same letters with the same powers: 2x and 5x.\n2. Add their coefficients: 2x + 5x = 7x.\n3. Distribute a factor to every term inside brackets: 3(x + 2) = 3x + 6.|1. O‘xshash hadlarning harfi ham, darajasi ham bir xil: 2x va 5x.\n2. Ularning koeffitsiyentlarini qo‘sh: 2x + 5x = 7x.\n3. Qavs oldidagi ko‘paytuvchini ichkaridagi har bir hadga ko‘paytir: 3(x + 2) = 3x + 6.",
  "Two bags of x apples and five more bags of x apples make seven bags of x apples.|Har bir xaltada x tadan olma bo‘lsa, ikki xalta bilan yana besh xalta jami yetti xalta bo‘ladi.",
  "4(a + 1) − a = 4a + 4 − a = 3a + 4."
 ]
};
const legacyQ = {
 "fractions": [
  [
   "Which is a common denominator for 1/2 and 1/3?|1/2 va 1/3 uchun qaysi maxraj umumiy bo‘la oladi?",
   "6 is divisible by both 2 and 3.|6 soni 2 ga ham, 3 ga ham bo‘linadi."
  ],
  [
   "Fill in the gap: 2/3 = __/12.|Bo‘sh joyni to‘ldir: 2/3 = __/12.",
   "3 × 4 = 12; 2 × 4 = 8."
  ],
  [
   "Match the equivalent fractions.|Teng kasrlarni juftla.",
   "Scale both numerator and denominator by the same number.|Surat va maxrajni bir xil songa ko‘paytir."
  ],
  [
   "You read 1/4 of a book in the morning and another 1/3 later. What fraction did you read altogether?|Ertalab kitobning 1/4 qismini, kechqurun yana 1/3 qismini o‘qiding. Jami qancha qismini o‘qiding?",
   "3/12 + 4/12 = 7/12."
  ],
  [
   "Which denominator works for both 1/4 and 1/6?|1/4 va 1/6 uchun qaysi maxraj mos?",
   "12 ÷ 4 = 3; 12 ÷ 6 = 2."
  ],
  [
   "Fill in: 3/4 = __/12.|To‘ldir: 3/4 = __/12.",
   "3/4 = (3 × 3)/(4 × 3) = 9/12."
  ],
  [
   "Match the equal portions.|Teng ulushlarni juftla.",
   "Rewrite both fractions in eighths.|Kasrlarni sakkizdan bir ulushlarda yoz."
  ],
  [
   "A jug contains 1/2 litre. You add 1/5 litre. How many litres are there? Give a fraction.|Ko‘zada 1/2 litr suv bor. Yana 1/5 litr qo‘shding. Jami necha litr? Kasr ko‘rinishida yoz.",
   "5/10 + 2/10 = 7/10."
  ]
 ],
 "equations": [
  [
   "How would you start solving 4x + 7 = 31?|4x + 7 = 31 tenglamasini yechishni nimadan boshlaysan?",
   "Subtracting 7 leaves 4x = 24.|7 ni ayirsang, 4x = 24 qoladi."
  ],
  [
   "Solve 5x = 35. What is x?|5x = 35 tenglamada x nechaga teng?",
   "35 ÷ 5 = 7."
  ],
  [
   "Match each equation with its solution.|Har bir tenglamani yechimi bilan juftla.",
   "3 + 2 = 5; 8 ÷ 2 = 4; 9 − 6 = 3."
  ],
  [
   "Three identical notebooks and an 8-coin pen cost 29 coins. How much is one notebook?|Uchta bir xil daftar va 8 tangalik ruchka jami 29 tanga. Bir daftar necha tanga?",
   "(29 − 8) ÷ 3 = 7."
  ],
  [
   "How can you cancel −6 in 2x − 6 = 12?|2x − 6 = 12 tenglamada −6 ni qanday yo‘qotish mumkin?",
   "Adding 6 to both sides gives 2x = 18.|Ikkala tomonga ham 6 qo‘shilsa, 2x = 18 bo‘ladi."
  ],
  [
   "Solve 6x = 48.|6x = 48 tenglamani yech.",
   "48 ÷ 6 = 8."
  ],
  [
   "Match each equation to its root.|Tenglamalarni ildizlari bilan juftla.",
   "9 − 1 = 8; 2 + 4 = 6; 12 ÷ 3 = 4."
  ],
  [
   "Two identical books and a 4-coin bookmark cost 22 coins. What is the price of one book?|Ikkita bir xil kitob va 4 tangalik xatcho‘p 22 tanga turadi. Bir kitobning narxi qancha?",
   "(22 − 4) ÷ 2 = 9."
  ]
 ],
 "percentages": [
  [
   "What is 1% of 500?|500 ning 1 foizi qancha?",
   "500 ÷ 100 = 5."
  ],
  [
   "Find 30% of 90.|90 ning 30 foizini top.",
   "90 × 30/100 = 27."
  ],
  [
   "Match each percentage to a fraction.|Har bir foizni mos kasr bilan juftla.",
   "25/100 = 1/4; 50/100 = 1/2; 75/100 = 3/4."
  ],
  [
   "A backpack costs 240 coins before a 25% discount. How many coins do you pay?|Ryukzak 240 tanga turardi. 25 foiz chegirma bilan necha tanga to‘laysan?",
   "240 − 240 ÷ 4 = 180."
  ],
  [
   "What is 1% of 700?|700 ning 1 foizi qancha?",
   "700 ÷ 100 = 7."
  ],
  [
   "Find 20% of 150.|150 ning 20 foizini top.",
   "150 ÷ 5 = 30."
  ],
  [
   "Match the percentages with their meanings.|Foizlarni ma’nolari bilan juftla.",
   "10/100 = 1/10; 20/100 = 1/5; 100/100 = 1."
  ],
  [
   "A book costs 120 coins. What is its price after a 10% discount?|Kitob 120 tanga turadi. 10 foiz chegirmadan so‘ng uning narxi qancha?",
   "120 − 12 = 108."
  ]
 ],
 "proportions": [
  [
   "Two pies need six apples. Which operation tells you the amount for one pie?|Ikkita pirogga oltita olma kerak. Bitta pirog uchun qaysi amalni bajarasan?",
   "Share 6 apples equally between 2 pies.|6 ta olmani 2 ta pirogga teng taqsimla."
  ],
  [
   "Three identical packets weigh 450 g. How many grams do five packets weigh?|Uchta bir xil qadoq 450 g keladi. Beshta qadoq necha gramm?",
   "450 ÷ 3 × 5 = 750."
  ],
  [
   "At 12 km per hour, match each time to its distance.|Tezlik soatiga 12 km. Har bir vaqtni masofa bilan juftla.",
   "Distance = speed × time.|Masofa = tezlik × vaqt."
  ],
  [
   "On a plan, 2 cm stands for 10 m. How many metres does 7 cm represent?|Rejada 2 sm aslida 10 metrni bildiradi. 7 sm necha metrga mos?",
   "10 ÷ 2 × 7 = 35."
  ],
  [
   "Five identical pencils cost 20 coins. How do you find the price of one?|Beshta bir xil qalam 20 tanga turadi. Bir qalam narxini qanday topasan?",
   "Divide the total by the number of pencils.|Jami narxni qalamlar soniga bo‘l."
  ],
  [
   "Six equal buns need 300 g of dough. How many grams do nine need?|Oltita bir xil bulochka uchun 300 g xamir ketadi. To‘qqiztasi uchun necha gramm kerak?",
   "300 ÷ 6 × 9 = 450."
  ],
  [
   "A train travels 30 km each hour. Match each time to its distance.|Poyezd har soatda 30 km yuradi. Vaqt va masofani juftla.",
   "Distance = 30 × hours.|Masofa = 30 × soatlar soni."
  ],
  [
   "On a map, 3 cm means 12 km. How many kilometres does 5 cm mean?|Xaritada 3 sm aslida 12 km. 5 sm necha kilometrga to‘g‘ri keladi?",
   "12 ÷ 3 × 5 = 20."
  ]
 ],
 "angles": [
  [
   "Which three angles can form a triangle?|Qaysi uchta burchak uchburchak hosil qilishi mumkin?",
   "40 + 60 + 80 = 180."
  ],
  [
   "Two angles of a triangle are 35° and 75°. Give the third angle in degrees.|Uchburchakning ikkita burchagi 35° va 75°. Uchinchi burchak necha gradus?",
   "180 − (35 + 75) = 70."
  ],
  [
   "Match each angle to its type.|Burchaklarni turlari bilan juftla.",
   "Acute < 90°; right = 90°; obtuse > 90° but < 180°.|O‘tkir < 90°; to‘g‘ri = 90°; o‘tmas > 90°, lekin < 180°."
  ],
  [
   "An isosceles triangle has a 50° angle between its equal sides. Give one base angle in degrees.|Teng yonli uchburchakning teng tomonlari orasidagi burchak 50°. Asosidagi bitta burchak necha gradus?",
   "(180 − 50) ÷ 2 = 65."
  ],
  [
   "Which angles can be the three angles of a triangle?|Qaysi burchaklar bitta uchburchakka tegishli bo‘lishi mumkin?",
   "60 + 60 + 60 = 180."
  ],
  [
   "Two interior angles are 55° and 60°. Give the third in degrees.|Uchburchakning ikki ichki burchagi 55° va 60°. Uchinchisi necha gradus?",
   "180 − (55 + 60) = 65."
  ],
  [
   "Name the type of each angle.|Har bir burchakning turini ko‘rsat.",
   "Compare each angle with 90°.|Har bir burchakni 90° bilan solishtir."
  ],
  [
   "An isosceles triangle has an 80° vertex angle between its equal sides. Give one base angle in degrees.|Teng yonli uchburchakning teng tomonlari orasidagi burchak 80°. Asosidagi bitta burchak necha gradus?",
   "(180 − 80) ÷ 2 = 50."
  ]
 ],
 "powers": [
  [
   "How do you expand 5³?|5³ qanday ko‘paytma shaklida yoziladi?",
   "Use three factors of 5.|Uchta 5 ni ko‘paytir."
  ],
  [
   "Evaluate 2⁵.|2⁵ qiymatini top.",
   "2 × 2 × 2 × 2 × 2 = 32."
  ],
  [
   "Match each power to its value.|Darajalarni qiymatlari bilan juftla.",
   "3² = 9; 2³ = 8; 4² = 16."
  ],
  [
   "Evaluate −4². There are no brackets around −4.|−4² qiymatini top. −4 qavsga olinmagan.",
   "−(4 × 4) = −16."
  ],
  [
   "What does 3⁴ mean?|3⁴ nimani bildiradi?",
   "Use four factors of 3.|To‘rtta 3 ni ko‘paytir."
  ],
  [
   "Evaluate 5².|5² qiymatini top.",
   "5 × 5 = 25."
  ],
  [
   "Match each power to its value.|Har bir darajani qiymati bilan juftla.",
   "2⁴ = 16; 3³ = 27; 5² = 25."
  ],
  [
   "Evaluate (−4)².|(−4)² qiymatini top.",
   "(−4) × (−4) = 16."
  ]
 ],
 "expressions": [
  [
   "Which pair contains like terms?|Qaysi juftlikdagi hadlar o‘xshash?",
   "Both terms contain x to the first power.|Ikkala hadda ham x birinchi darajada."
  ],
  [
   "Fill in: 8a − 3a = __a.|To‘ldir: 8a − 3a = __a.",
   "8 − 3 = 5."
  ],
  [
   "Match each expression to its simplified form.|Ifodalarni soddalashtirilgan shakllari bilan juftla.",
   "Multiply each term inside a bracket. Collect terms only when their letters and powers match.|Qavs ichidagi har bir hadni ko‘paytir. Faqat harfi va darajasi mos hadlarni qo‘sh."
  ],
  [
   "Evaluate 2(x + 3) + x when x = 4.|x = 4 bo‘lsa, 2(x + 3) + x ifodaning qiymati qancha?",
   "2 × (4 + 3) + 4 = 18."
  ],
  [
   "Which terms can be collected?|Qaysi hadlarni ixchamlash mumkin?",
   "Both have the same letter b to the same power.|Ikkalasida ham b harfi bir xil darajada."
  ],
  [
   "Fill in: 5m + 4m = __m.|To‘ldir: 5m + 4m = __m.",
   "5 + 4 = 9."
  ],
  [
   "Match the equivalent expressions.|Teng ifodalarni juftla.",
   "3(a + 2) = 3a + 6; 9x − x = 8x; 2p + p = 3p."
  ],
  [
   "Evaluate 3(y + 1) − y when y = 5.|y = 5 bo‘lsa, 3(y + 1) − y ifodaning qiymati qancha?",
   "3 × (5 + 1) − 5 = 13."
  ]
 ]
};
const units = [
 {
  "id": "signed-integers",
  "g": 6,
  "icon": "🌡️",
  "co": "#3277B5",
  "name": "Целые числа и температура|Integers on a thermometer|Butun sonlar va harorat",
  "desc": "Считай перепады выше и ниже нуля.|Follow changes above and below zero.|Noldan yuqori va pastdagi o‘zgarishlarni hisobla.",
  "steps": "1. Представь числовую прямую: положительные числа справа от нуля, отрицательные слева.\n2. Прибавить число со знаком плюс значит сдвинуться вправо; вычесть положительное число — влево.\n3. При −3 °C потепление на 5° даёт −3 + 5 = 2 °C.|1. Picture a number line: positive numbers are to the right of zero and negative ones are to its left.\n2. Adding a positive number moves right; subtracting a positive number moves left.\n3. Starting at −3°C and warming by 5° gives −3 + 5 = 2°C.|1. Sonlar o‘qida musbat sonlar noldan o‘ngda, manfiy sonlar chapda.\n2. Musbat sonni qo‘shsak o‘ngga, ayirsak chapga yuramiz.\n3. Harorat −3°C dan 5° ga ko‘tarilsa, −3 + 5 = 2°C bo‘ladi.",
  "hint": "Отметь начальную температуру, затем двигайся в нужную сторону.|Mark the starting temperature first, then move in the direction of change.|Avval boshlang‘ich haroratni belgilab, o‘zgarishga mos tomonga yur.",
  "ex": "−2 + 7 − 3 = 2 °C.",
  "q": [
   "Было −{a} °C. Стало на {b}° теплее. Какая температура теперь?|It was −{a}°C and warmed by {b}°. What is the temperature now?|Harorat −{a}°C edi va {b}° ga ko‘tarildi. Hozir necha gradus?",
   "Укажи результат: {b} − {c}.|Calculate {b} − {c}.|Hisobla: {b} − {c}.",
   "Утром было −{a} °C. Днём потеплело на {b}°, вечером похолодало на {c}°. Сколько градусов стало?|It was −{a}°C in the morning. It warmed by {b}°, then cooled by {c}°. What was the final temperature?|Ertalab harorat −{a}°C edi. Kunduzi {b}° ko‘tarildi, kechqurun {c}° pasaydi. Yakuniy harorat qancha?"
  ],
  "v": [
   {
    "a": 4,
    "b": 9,
    "c": 12,
    "ans": [
     5,
     -3,
     -7
    ],
    "trace": [
     "−4 + 9 = 5",
     "9 − 12 = −3",
     "−4 + 9 − 12 = −7"
    ]
   },
   {
    "a": 6,
    "b": 8,
    "c": 11,
    "ans": [
     2,
     -3,
     -9
    ],
    "trace": [
     "−6 + 8 = 2",
     "8 − 11 = −3",
     "−6 + 8 − 11 = −9"
    ]
   }
  ]
 },
 {
  "id": "decimals",
  "g": 5,
  "icon": "🧃",
  "co": "#CB7D39",
  "name": "Десятичные дроби|Working with decimals|O‘nli kasrlar",
  "desc": "Складывай и вычитай десятые и сотые.|Add and subtract tenths and hundredths.|O‘ndan va yuzdan bir ulushlarni qo‘sh va ayir.",
  "steps": "1. В числе 1,25 цифра 2 означает две десятые, а 5 — пять сотых.\n2. При сложении ставь запятые друг под другом: 1,2 = 1,20.\n3. Тогда 1,20 + 0,35 = 1,55.|1. In 1.25, the 2 represents two tenths and the 5 represents five hundredths.\n2. Line up the decimal points before adding: 1.2 = 1.20.\n3. Then 1.20 + 0.35 = 1.55.|1. 1,25 sonida 2 raqami ikkita o‘ndan birni, 5 esa beshta yuzdan birni bildiradi.\n2. Qo‘shishdan oldin vergullarni bir ustunga yoz: 1,2 = 1,20.\n3. Demak, 1,20 + 0,35 = 1,55.",
  "hint": "Дополни более короткую дробь нулями справа.|Pad the shorter decimal with zeros on the right.|Qisqaroq o‘nli kasr oxiriga nollar yoz.",
  "ex": "2,05 + 0,4 = 2,05 + 0,40 = 2,45.|2.05 + 0.4 = 2.05 + 0.40 = 2.45.|2,05 + 0,4 = 2,05 + 0,40 = 2,45.",
  "q": [
   "Сколько получится: {a} + {b}?|What is {a} + {b}?|{a} + {b} nechaga teng?",
   "Вычисли {c} − {a}.|Calculate {c} − {a}.|Hisobla: {c} − {a}.",
   "В кувшин налили {a} л, затем ещё {b} л. Сколько литров не хватает до {c} л?|A jug gets {a} L of water, then {b} L more. How many more litres would bring it to {c} L?|Ko‘zaga {a} l, keyin yana {b} l suv quyildi. {c} l bo‘lishi uchun yana necha litr kerak?"
  ],
  "v": [
   {
    "a": 1.4,
    "b": 0.35,
    "c": 3,
    "ans": [
     1.75,
     1.6,
     1.25
    ],
    "trace": [
     "1.40 + 0.35 = 1.75",
     "3.0 − 1.4 = 1.6",
     "3 − 1.75 = 1.25"
    ]
   },
   {
    "a": 2.15,
    "b": 0.4,
    "c": 4,
    "ans": [
     2.55,
     1.85,
     1.45
    ],
    "trace": [
     "2.15 + 0.40 = 2.55",
     "4.00 − 2.15 = 1.85",
     "4 − 2.55 = 1.45"
    ]
   }
  ]
 },
 {
  "id": "rectangles",
  "g": 5,
  "icon": "🟩",
  "co": "#36885E",
  "name": "Площадь или периметр?|Area or perimeter?|Yuzmi yoki perimetr?",
  "desc": "Отличай длину ограды от площади участка.|Tell fence length and garden area apart.|Panjara uzunligi bilan yer maydonini farqla.",
  "steps": "1. У прямоугольника противоположные стороны равны.\n2. Для ограды складываем стороны: P = 2(a + b).\n3. Для покрытия считаем клетки внутри: S = a × b. Периметр измеряется в метрах, площадь — в м².|1. Opposite sides of a rectangle are equal.\n2. For a fence, add the side lengths: P = 2(a + b).\n3. For floor space, count the squares inside: A = a × b. Perimeter uses metres, area uses m².|1. To‘g‘ri to‘rtburchakning qarama-qarshi tomonlari teng.\n2. Panjara uzunligi uchun tomonlarni qo‘shamiz: P = 2(a + b).\n3. Yuza uchun ichkaridagi kataklarni sanaymiz: S = a × b. Perimetr metrda, yuza m² da o‘lchanadi.",
  "hint": "По краю — периметр, внутри — площадь.|Around the edge means perimeter; the space inside means area.|Chetlari bo‘ylab — perimetr, ichki qismi — yuza.",
  "ex": "3 м × 4 м: P = 14 м, S = 12 м².|3 m × 4 m: P = 14 m, A = 12 m².|3 m × 4 m: P = 14 m, S = 12 m².",
  "q": [
   "Стороны участка {a} и {b} м. Какова площадь в м²?|A plot measures {a} m by {b} m. What is its area in m²?|Maydon tomonlari {a} va {b} m. Yuzasi necha m²?",
   "Найди периметр прямоугольника {a} × {b} м.|Find the perimeter in metres of a {a} by {b} m rectangle.|Tomonlari {a} va {b} m bo‘lgan to‘g‘ri to‘rtburchak perimetri necha metr?",
   "Другой участок имеет площадь {c} м² и ширину {b} м. Какова длина в метрах?|Another garden has area {c} m² and width {b} m. How long is it, in metres?|Boshqa maydon yuzasi {c} m², eni {b} m. Uzunligi necha metr?"
  ],
  "v": [
   {
    "a": 6,
    "b": 4,
    "c": 32,
    "ans": [
     24,
     20,
     8
    ],
    "trace": [
     "6 × 4 = 24",
     "2 × (6 + 4) = 20",
     "32 ÷ 4 = 8"
    ]
   },
   {
    "a": 7,
    "b": 3,
    "c": 27,
    "ans": [
     21,
     20,
     9
    ],
    "trace": [
     "7 × 3 = 21",
     "2 × (7 + 3) = 20",
     "27 ÷ 3 = 9"
    ]
   }
  ]
 },
 {
  "id": "mean",
  "g": 6,
  "icon": "📊",
  "co": "#5478B8",
  "name": "Среднее арифметическое|Finding the mean|O‘rta arifmetik",
  "desc": "Узнай, сколько пришлось бы на каждого поровну.|Find the equal share of a group of values.|Qiymatlar teng taqsimlansa, har biriga qancha tushishini top.",
  "steps": "1. Чтобы найти среднее, сложи все значения.\n2. Раздели сумму на количество значений, включая нули.\n3. Для 0, 3 и 9 среднее равно 12 : 3 = 4. Это не обязательно одно из исходных чисел.|1. Add all the values to find their total.\n2. Divide by the number of values, counting zeros too.\n3. For 0, 3 and 9 the mean is 12 ÷ 3 = 4. It need not be one of the original values.|1. O‘rta arifmetik uchun barcha qiymatlarni qo‘sh.\n2. Yig‘indini qiymatlar soniga bo‘l; nol ham hisobga olinadi.\n3. 0, 3 va 9 ning o‘rtachasi 12 : 3 = 4. Javob berilgan sonlar orasida bo‘lishi shart emas.",
  "hint": "Сумма = среднее × количество.|Total = mean × count.|Yig‘indi = o‘rtacha × qiymatlar soni.",
  "ex": "(2 + 6 + 7) ÷ 3 = 5.",
  "q": [
   "Найди среднее чисел {a}, {b}, {c}.|Find the mean of {a}, {b} and {c}.|{a}, {b} va {c} sonlarining o‘rta arifmetigini top.",
   "За 4 дня прочитано в среднем {d} страниц в день. Сколько страниц всего?|Over four days the average is {d} pages a day. How many pages in total?|4 kunda har kuni o‘rtacha {d} bet o‘qilgan. Jami necha bet?",
   "Среднее трёх чисел равно {d}. Первые два: {a} и {b}. Найди третье.|The mean of three numbers is {d}. Two of them are {a} and {b}. Find the third.|Uch sonning o‘rtachasi {d}. Dastlabki ikkitasi {a} va {b}. Uchinchisini top."
  ],
  "v": [
   {
    "a": 4,
    "b": 7,
    "c": 10,
    "d": 8,
    "ans": [
     7,
     32,
     13
    ],
    "trace": [
     "(4 + 7 + 10) ÷ 3 = 7",
     "4 × 8 = 32",
     "3 × 8 − 4 − 7 = 13"
    ]
   },
   {
    "a": 2,
    "b": 6,
    "c": 7,
    "d": 5,
    "ans": [
     5,
     20,
     7
    ],
    "trace": [
     "(2 + 6 + 7) ÷ 3 = 5",
     "4 × 5 = 20",
     "3 × 5 − 2 − 6 = 7"
    ]
   }
  ]
 },
 {
  "id": "coordinates",
  "g": 6,
  "icon": "📍",
  "co": "#488D9E",
  "name": "Точка на координатной плоскости|A point on the grid|Koordinata tekisligidagi nuqta",
  "desc": "Найди точку и передвинь её по клеткам.|Locate points and move them around a grid.|Nuqtani top va kataklar bo‘ylab siljit.",
  "steps": "1. В паре (x; y) первое число задаёт сдвиг вправо или влево, второе — вверх или вниз.\n2. Для (−2; 3) начни в нуле, иди на 2 клетки влево и 3 вверх.\n3. При горизонтальном движении y остаётся прежним; при вертикальном не меняется x.|1. In (x, y), the first number moves you horizontally and the second vertically.\n2. To reach (−2, 3), start at zero, go two squares left and three up.\n3. A horizontal shift leaves y unchanged; a vertical shift leaves x unchanged.|1. (x; y) juftligida birinchi son gorizontal, ikkinchisi vertikal siljishni bildiradi.\n2. (−2; 3) ga borish uchun noldan ikki katak chapga, uch katak yuqoriga yur.\n3. Gorizontal siljishda y, vertikal siljishda x o‘zgarmaydi.",
  "hint": "Вправо и вверх — прибавь; влево и вниз — вычти.|Right and up add; left and down subtract.|O‘ngga va yuqoriga — qo‘sh; chapga va pastga — ayir.",
  "ex": "(−1; 2) + (3; 0) = (2; 2): сдвиг на три вправо.|(−1, 2) + (3, 0) = (2, 2): three squares to the right.|(−1; 2) + (3; 0) = (2; 2): uch katak o‘ngga.",
  "q": [
   "Чему равна координата x у точки ({a}; {b})?|What is the x-coordinate of ({a}, {b})?|({a}; {b}) nuqtaning x koordinatasi nechaga teng?",
   "От ({a}; {b}) пройди на {c} клеток вправо. Чему равен новый x?|Move {c} squares right from ({a}, {b}). What is the new x?|({a}; {b}) nuqtadan {c} katak o‘ngga yur. Yangi x qancha?",
   "От ({a}; {b}) пройди на {c} клеток влево и {d} вниз. Введи только новый y.|Starting at ({a}, {b}), move {c} squares left and {d} down. Enter just the new y.|({a}; {b}) dan {c} katak chapga, {d} katak pastga yur. Faqat yangi y ni yoz."
  ],
  "v": [
   {
    "a": -3,
    "b": 4,
    "c": 5,
    "d": 7,
    "ans": [
     -3,
     2,
     -3
    ],
    "trace": [
     "x = −3",
     "−3 + 5 = 2",
     "4 − 7 = −3"
    ]
   },
   {
    "a": 2,
    "b": -1,
    "c": 4,
    "d": 3,
    "ans": [
     2,
     6,
     -4
    ],
    "trace": [
     "x = 2",
     "2 + 4 = 6",
     "−1 − 3 = −4"
    ]
   }
  ]
 },
 {
  "id": "linear-functions",
  "g": 7,
  "icon": "📈",
  "co": "#557FD4",
  "name": "Линейная функция|A straight-line rule|Chiziqli funksiya",
  "desc": "Свяжи формулу, таблицу и стартовую плату.|Connect a formula, a table and a fixed fee.|Formula, jadval va boshlang‘ich to‘lov orasidagi bog‘lanishni top.",
  "steps": "1. В правиле y = kx + b число b — значение при x = 0.\n2. Увеличение x на 1 меняет y на k.\n3. Для y = 3x + 4 при x = 2 получаем y = 10.|1. In y = kx + b, b is the value when x = 0.\n2. Each extra unit of x changes y by k.\n3. In y = 3x + 4, setting x = 2 gives y = 10.|1. y = kx + b formulada x = 0 bo‘lganda y ning qiymati b ga teng.\n2. x bir birlik oshsa, y ning o‘zgarishi k ga teng.\n3. y = 3x + 4 da x = 2 bo‘lsa, y = 10.",
  "hint": "Сначала умножь на коэффициент, затем прибавь постоянную часть.|Multiply by the coefficient first, then add the constant.|Avval koeffitsiyentga ko‘paytir, keyin o‘zgarmas sonni qo‘sh.",
  "ex": "y = 2x + 5: x = 0 → y = 5; x = 3 → y = 11.",
  "q": [
   "Для y = {a}x + {b} найди y при x = 0.|For y = {a}x + {b}, find y when x = 0.|y = {a}x + {b} da x = 0 bo‘lsa, y ni top.",
   "В той же формуле чему равен y при x = {c}?|Using the same rule, find y when x = {c}.|Shu formulada x = {c} bo‘lganda y qancha?",
   "Прокат стоит {b} монет за оформление и {a} за час. За сколько часов выйдет {d} монет?|Bike hire costs {b} coins upfront plus {a} per hour. How many hours cost {d} coins altogether?|Ijara uchun avval {b} tanga va soatiga {a} tanga to‘lanadi. Jami {d} tanga necha soatga yetadi?"
  ],
  "v": [
   {
    "a": 3,
    "b": 4,
    "c": 5,
    "d": 25,
    "ans": [
     4,
     19,
     7
    ],
    "trace": [
     "3 × 0 + 4 = 4",
     "3 × 5 + 4 = 19",
     "(25 − 4) ÷ 3 = 7"
    ]
   },
   {
    "a": 2,
    "b": 5,
    "c": 4,
    "d": 17,
    "ans": [
     5,
     13,
     6
    ],
    "trace": [
     "2 × 0 + 5 = 5",
     "2 × 4 + 5 = 13",
     "(17 − 5) ÷ 2 = 6"
    ]
   }
  ]
 },
 {
  "id": "triangle-area",
  "g": 7,
  "icon": "📐",
  "co": "#527FB1",
  "name": "Площадь треугольника|Triangle area|Uchburchak yuzasi",
  "desc": "Выбери основание и перпендикулярную ему высоту.|Pair a base with its perpendicular height.|Asos va unga perpendikulyar balandlikni tanla.",
  "steps": "1. Высота — перпендикуляр от вершины к прямой, содержащей основание.\n2. Два одинаковых треугольника можно сложить в параллелограмм; его площадь равна a × h.\n3. Один треугольник занимает половину: S = a × h : 2.|1. The height runs perpendicular from the opposite vertex to the line of the base.\n2. Two copies of the triangle form a parallelogram of area base × height.\n3. One triangle occupies half: A = base × height ÷ 2.|1. Balandlik qarama-qarshi uchdan asos yotgan chiziqqa perpendikulyar tushiriladi.\n2. Ikkita teng uchburchakdan yuzi a × h bo‘lgan parallelogramm tuzish mumkin.\n3. Bitta uchburchak yarmi: S = a × h : 2.",
  "hint": "Удвоенная площадь равна произведению основания на высоту.|Twice the area equals base times height.|Ikki karra yuza asos va balandlik ko‘paytmasiga teng.",
  "ex": "a = 8, h = 3 → S = 8 × 3 ÷ 2 = 12.",
  "q": [
   "Основание {a} см, высота {b} см. Найди площадь треугольника в см².|Base {a} cm, height {b} cm: what is the area in cm²?|Asos {a} sm, balandlik {b} sm. Yuza necha sm²?",
   "Площадь {c} см², основание {a} см. Высота в сантиметрах?|Area {c} cm², base {a} cm. What is the height in centimetres?|Yuza {c} sm², asos {a} sm. Balandlik necha santimetr?",
   "Два одинаковых треугольных флажка имеют основание {a} см и высоту {b} см каждый. Сколько см² ткани нужно без припусков?|Two identical triangular flags each have base {a} cm and height {b} cm. Find the total fabric area in cm², ignoring seams.|Har bir uchburchak bayroqchaning asosi {a} sm, balandligi {b} sm. Ikkitasi uchun necha sm² mato kerak? Chokni hisoblama."
  ],
  "v": [
   {
    "a": 8,
    "b": 5,
    "c": 28,
    "ans": [
     20,
     7,
     40
    ],
    "trace": [
     "8 × 5 ÷ 2 = 20",
     "2 × 28 ÷ 8 = 7",
     "2 × 20 = 40"
    ]
   },
   {
    "a": 6,
    "b": 4,
    "c": 27,
    "ans": [
     12,
     9,
     24
    ],
    "trace": [
     "6 × 4 ÷ 2 = 12",
     "2 × 27 ÷ 6 = 9",
     "2 × 12 = 24"
    ]
   }
  ]
 },
 {
  "id": "inequalities",
  "g": 8,
  "icon": "⚖️",
  "co": "#A16FAF",
  "name": "Граница неравенства|Finding an inequality boundary|Tengsizlik chegarasi",
  "desc": "Отделяй границу от подходящих целых чисел.|Separate the boundary from the integer solutions.|Chegara va mos keluvchi butun sonlarni farqla.",
  "steps": "1. С обеих сторон неравенства можно вычесть одно и то же число.\n2. При делении на положительное число знак сохраняется, на отрицательное — переворачивается.\n3. Из 2x + 1 < 9 получаем x < 4. Граница 4 не входит, наибольшее целое решение — 3.|1. Subtracting the same number from both sides preserves an inequality.\n2. Dividing by a positive number keeps its sign; dividing by a negative reverses it.\n3. From 2x + 1 < 9 we get x < 4. The boundary 4 is excluded; the largest integer solution is 3.|1. Tengsizlikning ikkala tomonidan bir xil sonni ayirish mumkin.\n2. Musbat songa bo‘lganda belgi saqlanadi, manfiy songa bo‘lganda esa teskarilanadi.\n3. 2x + 1 < 9 dan x < 4 chiqadi. 4 kirmaydi, eng katta butun yechim 3.",
  "hint": "Строгий знак < или > не включает границу.|A strict < or > excludes the boundary.|Qat’iy < yoki > belgi chegarani o‘z ichiga olmaydi.",
  "ex": "−2x < −8 → x > 4.",
  "q": [
   "Если x < {a}, какое целое решение самое большое?|If x < {a}, what is the greatest integer solution?|x < {a} bo‘lsa, eng katta butun yechim qancha?",
   "Реши {b}x ≤ {c}. Чему равно наибольшее целое решение?|Solve {b}x ≤ {c}. Give the greatest integer solution.|{b}x ≤ {c} tengsizlikning eng katta butun yechimini yoz.",
   "Реши −{b}x < −{c}. Введи наименьшее целое решение.|Solve −{b}x < −{c}. Enter the smallest integer solution.|−{b}x < −{c} tengsizlikning eng kichik butun yechimini yoz."
  ],
  "v": [
   {
    "a": 5,
    "b": 3,
    "c": 18,
    "ans": [
     4,
     6,
     7
    ],
    "trace": [
     "x < 5 → …, 3, 4",
     "3x ≤ 18 → x ≤ 6",
     "−3x < −18 → x > 6 → 7"
    ]
   },
   {
    "a": 8,
    "b": 2,
    "c": 10,
    "ans": [
     7,
     5,
     6
    ],
    "trace": [
     "x < 8 → …, 6, 7",
     "2x ≤ 10 → x ≤ 5",
     "−2x < −10 → x > 5 → 6"
    ]
   }
  ]
 },
 {
  "id": "probability",
  "g": 7,
  "icon": "🎲",
  "co": "#9A71BD",
  "name": "Вероятность события|How likely is it?|Hodisa ehtimoli",
  "desc": "Сравнивай число подходящих исходов со всеми возможными.|Compare favourable outcomes with all possible outcomes.|Mos natijalar sonini barcha natijalar soni bilan solishtir.",
  "steps": "1. При случайном выборе одинаковых на ощупь фишек каждая фишка равновероятна.\n2. Вероятность = число подходящих фишек / общее число фишек.\n3. Две синие из пяти дают 2/5, или 40%. Вероятность лежит между 0 и 1 включительно.|1. When a counter is drawn blindly and all feel alike, each counter is equally likely.\n2. Probability = favourable counters / all counters.\n3. Two blue counters out of five give 2/5 or 40%. A probability is between 0 and 1 inclusive.|1. Bir xil shakldagi donalar qaramay tanlansa, har birining chiqish imkoni teng.\n2. Ehtimol = mos donalar soni / jami donalar soni.\n3. Beshtadan ikkitasi ko‘k bo‘lsa, ehtimol 2/5 yoki 40%. Ehtimol 0 va 1 oralig‘ida, chegaralar ham kiradi.",
  "hint": "Для процента умножь долю на 100.|Multiply a fraction by 100 to turn it into a percentage.|Ulushni foizga aylantirish uchun 100 ga ko‘paytir.",
  "ex": "1/4 = 25%.",
  "q": [
   "В мешке {a} красных и {b} синих фишек. Сколько всего равновероятных фишек можно вытянуть?|A bag contains {a} red and {b} blue counters. How many equally likely counters are there?|Xaltada {a} ta qizil va {b} ta ko‘k dona bor. Tanlash mumkin bo‘lgan donalar jami nechta?",
   "Из этих фишек вытягивают одну наугад. Какова вероятность красной в процентах? Введи число.|One counter is drawn at random. What is the percentage chance that it is red? Enter the number.|Bir dona tasodifiy olinadi. Qizil chiqish ehtimoli necha foiz? Faqat sonni yoz.",
   "Какова вероятность в процентах, что случайная фишка из того же мешка НЕ красная?|What is the percentage chance that a random counter from the same bag is NOT red?|Shu xaltadan tasodifiy olingan dona qizil BO‘LMASLIGI ehtimoli necha foiz?"
  ],
  "v": [
   {
    "a": 3,
    "b": 7,
    "ans": [
     10,
     30,
     70
    ],
    "trace": [
     "3 + 7 = 10",
     "3/10 × 100 = 30%",
     "7/10 × 100 = 70%"
    ]
   },
   {
    "a": 2,
    "b": 3,
    "ans": [
     5,
     40,
     60
    ],
    "trace": [
     "2 + 3 = 5",
     "2/5 × 100 = 40%",
     "3/5 × 100 = 60%"
    ]
   }
  ]
 },
 {
  "id": "square-roots",
  "g": 8,
  "icon": "🔲",
  "co": "#408981",
  "name": "Квадратный корень|Square roots|Kvadrat ildiz",
  "desc": "Найди сторону квадрата по его площади.|Find the side of a square from its area.|Kvadratning yuzasidan tomonini top.",
  "steps": "1. √a — неотрицательное число, квадрат которого равен a.\n2. Поскольку 7 × 7 = 49, имеем √49 = 7, а не −7.\n3. Корень даёт сторону квадрата по площади: 64 см² → 8 см.|1. √a is the non-negative number whose square equals a.\n2. Since 7 × 7 = 49, √49 is 7, not −7.\n3. A square root gives the side length from the area: 64 cm² → 8 cm.|1. √a — kvadrati a ga teng bo‘lgan manfiy bo‘lmagan son.\n2. 7 × 7 = 49, shu sababli √49 = 7, −7 emas.\n3. Kvadrat yuzasidan uning tomoni topiladi: 64 sm² → 8 sm.",
  "hint": "Проверь ответ: умножь его на себя.|Check by multiplying the answer by itself.|Javobni o‘ziga ko‘paytirib tekshir.",
  "ex": "√121 = 11; 11 × 11 = 121.",
  "q": [
   "Чему равен √{a}?|What is √{a}?|√{a} nechaga teng?",
   "Найди √{b} + √{a}.|Evaluate √{b} + √{a}.|√{b} + √{a} ni hisobla.",
   "Квадратная клумба имеет площадь {b} м². Какова длина ограды по периметру в метрах?|A square flower bed has area {b} m². What length of fence in metres goes around it?|Kvadrat gulzorning yuzasi {b} m². Uni o‘rash uchun necha metr panjara kerak?"
  ],
  "v": [
   {
    "a": 36,
    "b": 81,
    "ans": [
     6,
     15,
     36
    ],
    "trace": [
     "6 × 6 = 36",
     "9 + 6 = 15",
     "4 × 9 = 36"
    ]
   },
   {
    "a": 25,
    "b": 64,
    "ans": [
     5,
     13,
     32
    ],
    "trace": [
     "5 × 5 = 25",
     "8 + 5 = 13",
     "4 × 8 = 32"
    ]
   }
  ]
 },
 {
  "id": "pythagoras",
  "g": 8,
  "icon": "📏",
  "co": "#558CB4",
  "name": "Теорема Пифагора|Pythagoras and right triangles|Pifagor teoremasi",
  "desc": "Ищи недостающую сторону прямоугольного треугольника.|Find a missing side of a right triangle.|To‘g‘ri burchakli uchburchakning noma’lum tomonini top.",
  "steps": "1. Найди прямой угол. Сторона напротив него — гипотенуза c, две остальные — катеты a и b.\n2. Для прямоугольного треугольника a² + b² = c².\n3. При катетах 3 и 4 имеем c² = 9 + 16 = 25. Длина c = 5.|1. Locate the right angle. The opposite side is the hypotenuse c; the other sides are the legs a and b.\n2. For a right triangle a² + b² = c².\n3. With legs 3 and 4 we get c² = 9 + 16 = 25, so c = 5.|1. To‘g‘ri burchakni top. Uning qarshisidagi tomon gipotenuza c, qolgan ikkita tomon katetlar a va b.\n2. To‘g‘ri burchakli uchburchak uchun a² + b² = c².\n3. Katetlar 3 va 4 bo‘lsa, c² = 9 + 16 = 25, demak c = 5.",
  "hint": "Для гипотенузы квадраты складывай; для катета — вычитай.|Add the squares to find the hypotenuse squared; subtract to find a leg squared.|Gipotenuza kvadrati uchun kvadratlarni qo‘sh; katet kvadrati uchun ayir.",
  "ex": "6² + 8² = 36 + 64 = 100 = 10².",
  "q": [
   "Катеты равны {a} и {b}. Чему равен квадрат гипотенузы?|The legs are {a} and {b}. What is the square of the hypotenuse?|Katetlar {a} va {b}. Gipotenuzaning kvadrati qancha?",
   "Найди длину диагонали прямоугольника {a} × {b}.|Find the length of the diagonal of a {a} × {b} rectangle.|Tomonlari {a} va {b} bo‘lgan to‘g‘ri to‘rtburchak diagonali uzunligini top.",
   "Лестница длиной {c} м касается стены. Её низ стоит в {a} м от стены. Если стена и пол перпендикулярны, на какой высоте верх лестницы (м)?|A {c} m ladder leans against a vertical wall, its foot {a} m from the wall on level ground. How high in metres is its top?|Uzunligi {c} m narvon tik devorga suyalgan. Tagidan devorgacha tekis yer bo‘ylab {a} m. Uchi necha metr balandda?"
  ],
  "v": [
   {
    "a": 5,
    "b": 12,
    "c": 13,
    "ans": [
     169,
     13,
     12
    ],
    "trace": [
     "5² + 12² = 25 + 144 = 169",
     "√169 = 13",
     "√(13² − 5²) = √144 = 12"
    ]
   },
   {
    "a": 8,
    "b": 15,
    "c": 17,
    "ans": [
     289,
     17,
     15
    ],
    "trace": [
     "8² + 15² = 64 + 225 = 289",
     "√289 = 17",
     "√(17² − 8²) = √225 = 15"
    ]
   }
  ]
 },
 {
  "id": "arithmetic-sequences",
  "g": 9,
  "icon": "🪜",
  "co": "#757ACA",
  "name": "Арифметическая прогрессия|Arithmetic sequences|Arifmetik progressiya",
  "desc": "Предсказывай члены последовательности с постоянным шагом.|Predict the terms of a sequence with a constant step.|Ayirmasi o‘zgarmaydigan ketma-ketlik hadlarini top.",
  "steps": "1. В арифметической прогрессии разность соседних членов постоянна.\n2. Для 3, 7, 11, … разность d = 7 − 3 = 4.\n3. До n-го члена от первого ровно n − 1 шагов: aₙ = a₁ + (n − 1)d.|1. In an arithmetic sequence consecutive terms differ by a constant amount.\n2. For 3, 7, 11, … the common difference d = 7 − 3 = 4.\n3. The nth term is n − 1 steps from the first: aₙ = a₁ + (n − 1)d.|1. Arifmetik progressiyada ketma-ket hadlar ayirmasi o‘zgarmaydi.\n2. 3, 7, 11, … da ayirma d = 7 − 3 = 4.\n3. Birinchi haddan n-hadgacha n − 1 qadam bor: aₙ = a₁ + (n − 1)d.",
  "hint": "От первого до пятого члена четыре шага, не пять.|From the first term to the fifth there are four steps, not five.|Birinchi haddan beshinchisigacha besh emas, to‘rt qadam bor.",
  "ex": "2, 5, 8, … → a₆ = 2 + 5 × 3 = 17.",
  "q": [
   "В арифметической прогрессии {a}, {b}, {c}, … найди разность.|Find the common difference of the arithmetic sequence {a}, {b}, {c}, …|{a}, {b}, {c}, … arifmetik progressiyaning ayirmasini top.",
   "Какой член идёт сразу после {c} в этой прогрессии?|Which term comes immediately after {c} in this sequence?|Shu progressiyada {c} dan keyin qaysi had keladi?",
   "В первом ряду {a} мест. В каждом следующем на {d} больше. Сколько мест в 8-м ряду?|Row one has {a} seats. Each new row has {d} more than the last. How many are in row eight?|Birinchi qatorda {a} o‘rin bor. Har bir keyingi qatorda oldingisidan {d} ta ko‘p. Sakkizinchi qatorda nechta o‘rin bor?"
  ],
  "v": [
   {
    "a": 5,
    "b": 8,
    "c": 11,
    "d": 3,
    "ans": [
     3,
     14,
     26
    ],
    "trace": [
     "8 − 5 = 3",
     "11 + 3 = 14",
     "5 + 7 × 3 = 26"
    ]
   },
   {
    "a": 4,
    "b": 9,
    "c": 14,
    "d": 5,
    "ans": [
     5,
     19,
     39
    ],
    "trace": [
     "9 − 4 = 5",
     "14 + 5 = 19",
     "4 + 7 × 5 = 39"
    ]
   }
  ]
 },
 {
  "id": "scientific-notation",
  "g": 8,
  "icon": "🔭",
  "co": "#5976AC",
  "name": "Стандартный вид числа|Scientific notation|Sonning standart ko‘rinishi",
  "desc": "Записывай большие числа через степени десятки.|Write large numbers using powers of ten.|Katta sonlarni o‘nning darajasi orqali yoz.",
  "steps": "1. Положительное число в стандартном виде записывают как a × 10ⁿ, где 1 ≤ a < 10.\n2. Чтобы представить 35 000, передвинь запятую на четыре знака влево: 3,5.\n3. Компенсируй сдвиг: 35 000 = 3,5 × 10⁴.|1. Write a positive number as a × 10ⁿ with 1 ≤ a < 10.\n2. For 35,000, move the decimal point four places left to get 3.5.\n3. Compensate for the shift: 35,000 = 3.5 × 10⁴.|1. Musbat son a × 10ⁿ shaklida yoziladi, bunda 1 ≤ a < 10.\n2. 35 000 ni yozishda vergulni to‘rt xona chapga surib, 3,5 ni hosil qil.\n3. Siljishni qopla: 35 000 = 3,5 × 10⁴.",
  "hint": "Показатель — количество позиций, на которое сдвигается запятая.|The exponent counts how many places the decimal point moves.|Daraja ko‘rsatkichi vergul nechta xonaga siljishini bildiradi.",
  "ex": "720000 = 7,2 × 10⁵.|720000 = 7.2 × 10⁵.|720000 = 7,2 × 10⁵.",
  "q": [
   "{a} = {b} × 10ⁿ. Каков показатель n?|{a} = {b} × 10ⁿ. What is n?|{a} = {b} × 10ⁿ. n nechaga teng?",
   "Вычисли {c} × 10³. Введи число целиком.|Calculate {c} × 10³. Enter the full number.|{c} × 10³ ni hisobla. Sonni to‘liq yoz.",
   "В каждой пробе {c} × 10³ песчинок. Сколько песчинок в двух таких пробах? Введи число целиком.|Each sample holds {c} × 10³ grains of sand. How many grains are in two such samples? Enter the full number.|Har bir namunada {c} × 10³ ta qum donasi bor. Ikkita namunada jami nechta dona bor? Sonni to‘liq yoz."
  ],
  "v": [
   {
    "a": 45000,
    "b": 4.5,
    "c": 2.4,
    "ans": [
     4,
     2400,
     4800
    ],
    "trace": [
     "4.5 × 10 × 10 × 10 × 10 = 45000",
     "2.4 × 1000 = 2400",
     "2 × 2400 = 4800"
    ]
   },
   {
    "a": 720000,
    "b": 7.2,
    "c": 3.6,
    "ans": [
     5,
     3600,
     7200
    ],
    "trace": [
     "7.2 × 100000 = 720000",
     "3.6 × 1000 = 3600",
     "2 × 3600 = 7200"
    ]
   }
  ]
 }
];

// Locale language keys and arithmetic content are stable, so changing language never creates a second copy of progress.
const localeCode = lang => ['ru','en','uz'].includes(lang) ? lang : 'ru';
function pick(text, lang, langs=['ru','en','uz']) {
 const parts = text.split('|');
 return parts.length===1 ? parts[0] : (parts[langs.indexOf(lang)] ?? parts[0]);
}
const enUz=(s,l)=>pick(s,l,['en','uz']);
const formatNumber=(n,l)=>l==='en' ? String(n) : String(n).replace('.',',');
function templ(s,v,l){return pick(s,l).replace(/\{([a-z])\}/g,(_,k)=>formatNumber(v[k],l))}
function trace(s,l){return l==='en' ? s : s.replace(/(\d)\.(\d)/g,'$1,$2')}
const dict = {
 'Вычесть 7 из обеих частей':'Subtract 7 from both sides|Ikkala tomondan 7 ni ayirish',
 'Вычесть 7 только слева':'Subtract 7 from the left side only|Faqat chap tomondan 7 ni ayirish',
 'Разделить только 31 на 4':'Divide only 31 by 4|Faqat 31 ni 4 ga bo‘lish',
 'Прибавить 6 к обеим частям':'Add 6 to both sides|Ikkala tomonga 6 qo‘shish',
 'Вычесть 6 из обеих частей':'Subtract 6 from both sides|Ikkala tomondan 6 ni ayirish',
 'Прибавить 6 только справа':'Add 6 to the right side only|Faqat o‘ng tomonga 6 qo‘shish',
 'десятая часть':'one tenth|o‘ndan bir','пятая часть':'one fifth|beshdan bir','целое':'the whole|butun',
 'острый':'acute|o‘tkir','прямой':'right|to‘g‘ri','тупой':'obtuse|o‘tmas',
};
function mathTerm(s,l){
 if(dict[s]) return enUz(dict[s],l);
 let t=s.replaceAll(' и ',l==='en'?' and ':' va ').replace(/ км$/,' km').replace(/ ч$/,l==='en'?' h':' soat');
 if(l==='en') t=t.replace(/^(\d+),(\d+)$/,'$1.$2');
 return t;
}
const subjectName=l=>pick('Математика|Mathematics|Matematika',l);
function legacy(t,l) {
 const {id,icon,color}=t;
 if(l==='ru') {
   const {title,description,explanation,simplerExplanation,alternateExample,questions,parallelQuestions}=t;
   return [{id,title,description,icon,color,category:subjectName(l),subjectId:'math',grade:7,duration:'5–7 мин'},
           {id,title,explanation,simplerExplanation,alternateExample,questions,parallelQuestions}];
 }
 const [title,description,explanation,simplerExplanation,alternateExample]=legacyLabels[id].map(s=>enUz(s,l));
 function translate(q,index){
   const [prompt,feedback]=legacyQ[id][index].map(s=>enUz(s,l));
   const out={id:q.id,type:q.type,prompt,explanation:feedback,hint:simplerExplanation};
   if(q.type==='match'){
    out.pairs=q.pairs.map(({left,right})=>({left:mathTerm(left,l),right:mathTerm(right,l)}));
    out.answer=JSON.stringify(out.pairs.map(p=>p.right));
   }else{out.answer=mathTerm(q.answer,l);if(q.options)out.options=q.options.map(a=>mathTerm(a,l));if(q.aliases)out.aliases=q.aliases.map(a=>mathTerm(a,l));}
   return out;
 }
 return [{id,title,description,icon,color,category:subjectName(l),subjectId:'math',grade:7,duration:l==='en'?'5–7 min':'5–7 daq'},
   {id,title,explanation,simplerExplanation,alternateExample,questions:t.questions.map((q,i)=>translate(q,i)),parallelQuestions:t.parallelQuestions.map((q,i)=>translate(q,i+4))}];
}
function makeUnit(u,l) {
 const id=u.id,title=pick(u.name,l),hint=pick(u.hint,l);
 function assemble(v,parallel){
  return u.q.map((prompt,i)=>{
    const key=id+(parallel?'-p':'-q')+(i+1),num=v.ans[i],answer=formatNumber(num,l);
    const message=trace(v.trace[i],l);
    if(i===0){
     const delta=Number.isInteger(num)?1:0.1;
     const opts=[num-delta,num+delta,num+2*delta].map(n=>formatNumber(Number(n.toFixed(3)),l));opts.splice((id.length+(parallel?1:0))%4,0,answer);
     return C(key,templ(prompt,v,l),opts,answer,message,hint);
    }
    const a=String(num);const alt=[a,a.replace('.',','),a.replace('-','−')].filter(s=>s!==answer);
    return I(key,templ(prompt,v,l),answer,message,hint,[...new Set(alt)]);
  });
 }
 return [{id,title,description:pick(u.desc,l),icon:u.icon,color:u.co,category:subjectName(l),subjectId:'math',grade:u.g,duration:pick('5–7 мин|5–7 min|5–7 daq',l)},
  {id,title,explanation:pick(u.steps,l),simplerExplanation:hint,alternateExample:pick(u.ex,l),questions:assemble(u.v[0],false),parallelQuestions:assemble(u.v[1],true)}];
}
const catalogues=new Map();
export function getCurriculum(lang='ru'){
 const l=localeCode(lang);if(catalogues.has(l))return catalogues.get(l);
 const math=[...data.map(t=>legacy(t,l)),...units.map(u=>makeUnit(u,l))];
 const extra=extraCurriculum(l);
 const topics=[...math.map(t=>t[0]),...extra.topics];
 const lessons={...Object.fromEntries(math.map(t=>[t[0].id,t[1]])),...extra.lessons};
 const subjects=[{id:'math',title:subjectName(l),icon:'∑',available:true,status:pick('Доступно|Available|Mavjud',l),description:pick('20 тем · 5–9 классы|20 topics · grades 5–9|20 mavzu · 5–9-sinflar',l)},...extra.subjects.filter(s=>s.id!=='math')];
 const result={topics,lessons,subjects};catalogues.set(l,result);return result;
}
export const {topics,lessons,subjects}=getCurriculum('ru');
