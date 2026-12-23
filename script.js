/* Следы обуви между уровнями.
   Берём скрытый маршрут #trailPath и расставляем по нему
   отпечатки подошвы: левый / правый по очереди,
   повёрнутые по направлению дорожки. */
(function () {
  var svg = document.querySelector(".path-svg");
  var path = document.getElementById("trailPath");
  if (!svg || !path || !path.getTotalLength) return;

  var NS = "http://www.w3.org/2000/svg";
  var total = path.getTotalLength();
  var spacing = 44;                 // шаг между отпечатками
  var steps = Math.floor(total / spacing);
  var layer = document.createElementNS(NS, "g");
  layer.setAttribute("class", "footprints");

  // Цвета задаём прямо атрибутами — отпечаток чуть темнее снега
  var SOLE = "#bcd3eb";
  var SOLE_LINE = "#a3bedd";
  var TREAD = "#eef5fc";

  function shape(tag, attrs) {
    var el = document.createElementNS(NS, tag);
    for (var k in attrs) el.setAttribute(k, attrs[k]);
    return el;
  }

  // Один отпечаток обуви: передняя часть подошвы с протектором + каблук,
  // нарисован «носком» вверх
  function shoePrint(mirror) {
    var g = document.createElementNS(NS, "g");
    g.setAttribute("transform", "scale(" + mirror + " 1)");

    // Подошва: круглый носок, сужение к середине
    g.appendChild(shape("path", {
      d: "M-6 -9 Q-6.5 -15.5 0 -15.5 Q6.5 -15.5 6 -9 L5.2 3.5 Q4.8 8 0 8 Q-4.8 8 -5.2 3.5 Z",
      fill: SOLE, stroke: SOLE_LINE, "stroke-width": 0.9
    }));
    // Каблук (отдельно, с просветом)
    g.appendChild(shape("rect", {
      x: -5, y: 10.5, width: 10, height: 7, rx: 3,
      fill: SOLE, stroke: SOLE_LINE, "stroke-width": 0.9
    }));
    // Протектор поперёк подошвы
    g.appendChild(shape("path", {
      d: "M-4.2 -9.5 H4.2 M-4.4 -3 H4.4 M-3.9 3.2 H3.9 M-3 14 H3",
      fill: "none", stroke: TREAD, "stroke-width": 1.8, "stroke-linecap": "round"
    }));
    return g;
  }

  for (var i = 0; i <= steps; i++) {
    var len = Math.min(i * spacing + spacing / 2, total);
    var p = path.getPointAtLength(len);
    var p2 = path.getPointAtLength(Math.min(len + 4, total));
    var p1 = path.getPointAtLength(Math.max(len - 4, 0));

    var dx = p2.x - p1.x;
    var dy = p2.y - p1.y;
    var angle = Math.atan2(dy, dx);                 // направление по дорожке
    var side = i % 2 === 0 ? -1 : 1;                 // левая / правая нога
    var offset = 11;                                 // шаг вбок от линии пути
    var x = p.x - Math.sin(angle) * offset * side;
    var y = p.y + Math.cos(angle) * offset * side;
    var deg = (angle * 180) / Math.PI + 90;          // носок смотрит по ходу

    var holder = document.createElementNS(NS, "g");
    holder.setAttribute(
      "transform",
      "translate(" + x.toFixed(1) + " " + y.toFixed(1) + ") rotate(" + deg.toFixed(1) + ")"
    );
    holder.setAttribute("opacity", "0.95");
    holder.appendChild(shoePrint(side));
    layer.appendChild(holder);
  }

  svg.appendChild(layer);
  path.style.display = "none";
})();

/* ---------- Цепочка уровней: следующий открыт после предыдущего ----------
   Уровень доступен, если он пройден, первый, либо пройден предыдущий.
   Текущим считается первый доступный непройденный уровень. */
window.GiftGate = (function () {
  function readSolved() {
    var set = {};
    try {
      var raw = localStorage.getItem("gift-solved-levels");
      if (raw) JSON.parse(raw).forEach(function (n) { set[n] = true; });
      if (localStorage.getItem("gift-level1-solved") === "1") set[1] = true;
      var prog = localStorage.getItem("gift-level7-progress");
      if (prog && JSON.parse(prog).length >= 14) set[7] = true;
    } catch (e) { /* без сохранения */ }
    return set;
  }

  function isUnlocked(level, solved) {
    return !!solved[level] || level === 1 || !!solved[level - 1];
  }

  function apply(solved) {
    var currentLevel = null;
    for (var l = 1; l <= 7; l++) {
      if (!solved[l] && isUnlocked(l, solved)) { currentLevel = l; break; }
    }

    document.querySelectorAll("[data-level]").forEach(function (btn) {
      var level = Number(btn.dataset.level);
      var unlocked = isUnlocked(level, solved);
      btn.classList.toggle("locked", !unlocked);
      btn.disabled = !unlocked;
      btn.classList.toggle("done", !!solved[level]);
      btn.setAttribute(
        "aria-label",
        "Уровень " + level + (unlocked ? ", играть" : ", закрыт")
      );
      var wrap = btn.closest(".level-wrap");
      if (wrap) {
        wrap.classList.toggle("solved", !!solved[level]);
        wrap.classList.toggle("current", level === currentLevel);
      }
    });
  }

  return { readSolved: readSolved, apply: apply };
})();

/* ---------- Вопросы уровней ----------
   Новый уровень = одна строка в LEVELS + data-level на шаре карты. */
(function () {
  var LEVELS = {
    1: {
      color: "red",
      question: "Когда был первый поцелуй?",
      options: ["25 апреля", "23 марта", "2 мая", "19 марта"],
      correctIndex: 0,
      successText: "Верно! Первый поцелуй был 25 апреля 🎉"
    },
    2: {
      color: "gold",
      question: "Кто лишний в родословной Иисуса?",
      options: ["Авраам", "Иосиф", "Исав", "Давид"],
      correctIndex: 2,
      successText: "Верно! Исав лишний — его нет в родословной Иисуса 🎉"
    },
    3: {
      color: "green",
      question: "Движение, которому ты научилась в этом году?",
      options: ["Fade away", "Разворот", "Фейк", "Стейк"],
      correctIndex: 0,
      successText: "Верно! В этом году ты научилась Fade away 🎉"
    },
    4: {
      color: "gold",
      question: "В кого верить?",
      options: ["В Иисуса", "Дед Мороза", "Санта Клауса", "Будду"],
      correctIndex: 0,
      successText: "Верно! Верить — в Иисуса 🎉"
    },
    5: {
      color: "red",
      question: "Бог:",
      options: [
        "Любит тебя",
        "Может сделать всё",
        "Добрый",
        "Справедливый",
        "Не оставляет грех без жертвы"
      ],
      correctIndexes: [0, 1, 2, 3, 4],
      hintText: "Здесь правильные все варианты — отмечай каждый ✨",
      successText: "Верно! Всё это правда — Бог такой 🎉"
    },
    6: {
      color: "green",
      question: "Отдыхать где?",
      options: ["В городе", "На острове", "В Самаре", "В Диснейленде"],
      correctIndex: 1,
      successText: "Верно! Отдыхать лучше на острове 🏝️"
    }
  };

  var overlay = document.getElementById("quizOverlay");
  var card = overlay.querySelector(".quiz-card");
  var feedback = document.getElementById("quizFeedback");
  var doneBtn = document.getElementById("quizDone");
  var optionsBox = document.getElementById("quizOptions");
  var kicker = document.getElementById("quizKicker");
  var questionEl = document.getElementById("quizQuestion");
  var bauble = document.getElementById("quizBauble");
  var baubleNum = document.getElementById("quizBaubleNum");
  var STORAGE_KEY = "gift-solved-levels";
  var currentLevel = null;
  var solvedLevels = loadSolved();

  function loadSolved() {
    var set = {};
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        JSON.parse(raw).forEach(function (n) { set[n] = true; });
      }
      // совместимость с первым уровнем (старый ключ)
      if (localStorage.getItem("gift-level1-solved") === "1") set[1] = true;
    } catch (e) { /* без сохранения */ }
    return set;
  }

  function saveSolved(level) {
    solvedLevels[level] = true;
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(Object.keys(solvedLevels).map(Number))
      );
      if (level === 1) localStorage.setItem("gift-level1-solved", "1");
    } catch (e) { /* без сохранения */ }
  }

  function levelButton(level) {
    return document.querySelector('[data-level="' + level + '"]');
  }

  function showSolved(data) {
    Array.prototype.forEach.call(optionsBox.children, function (opt) {
      opt.disabled = true;
      if (opt.dataset.correct === "true") opt.classList.add("correct");
    });
    feedback.textContent = data.successText || "Верно! 🎉";
    feedback.className = "quiz-feedback ok";
    doneBtn.classList.add("show");
  }

  function choose(btn, data) {
    if (solvedLevels[currentLevel] || btn.disabled) return;

    if (btn.dataset.correct === "true") {
      btn.classList.add("correct");
      btn.disabled = true;

      var totalCorrect = data.correctIndexes ? data.correctIndexes.length : 1;
      var found = optionsBox.querySelectorAll(".quiz-option.correct").length;

      if (found >= totalCorrect) {
        saveSolved(currentLevel);
        var mapBtn = levelButton(currentLevel);
        if (mapBtn) {
          mapBtn.classList.add("done");
          var wrap = mapBtn.closest(".level-wrap");
          if (wrap) wrap.classList.add("solved");
        }
        if (window.GiftGate) GiftGate.apply(solvedLevels);
        showSolved(data);
      } else {
        // несколько правильных ответов: отмечаем по одному
        feedback.textContent =
          "Да! Так и есть 💛 Осталось ещё: " + (totalCorrect - found);
        feedback.className = "quiz-feedback ok";
      }
    } else {
      btn.classList.add("wrong");
      btn.disabled = true;
      feedback.textContent = "Не то — попробуй ещё раз ❄";
      feedback.className = "quiz-feedback try";
      card.classList.remove("shake");
      void card.offsetWidth; // перезапуск анимации
      card.classList.add("shake");
    }
  }

  function buildOptions(data) {
    optionsBox.innerHTML = "";
    data.options.forEach(function (text, idx) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "quiz-option";
      var isCorrect = data.correctIndexes
        ? data.correctIndexes.indexOf(idx) !== -1
        : idx === data.correctIndex;
      if (isCorrect) btn.dataset.correct = "true";
      var num = document.createElement("span");
      num.className = "opt-num";
      num.textContent = idx + 1;
      var label = document.createElement("span");
      label.textContent = text;
      btn.appendChild(num);
      btn.appendChild(label);
      btn.addEventListener("click", function () { choose(btn, data); });
      optionsBox.appendChild(btn);
    });
  }

  function openQuiz(level) {
    var data = LEVELS[level];
    if (!data) return;
    currentLevel = level;

    bauble.className = "bauble quiz-bauble " + data.color;
    baubleNum.textContent = level;
    kicker.textContent = "Уровень " + level;
    questionEl.textContent = data.question;
    buildOptions(data);

    feedback.textContent = "";
    feedback.className = "quiz-feedback";
    doneBtn.classList.remove("show");
    if (solvedLevels[level]) {
      showSolved(data);
    } else if (data.hintText) {
      feedback.textContent = data.hintText;
      feedback.className = "quiz-feedback hint";
    }

    overlay.classList.add("open");
    overlay.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }

  function closeQuiz() {
    overlay.classList.remove("open");
    overlay.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  }

  document.querySelectorAll("[data-level]").forEach(function (btn) {
    var level = Number(btn.dataset.level);
    if (solvedLevels[level]) {
      btn.classList.add("done");
      var wrap = btn.closest(".level-wrap");
      if (wrap) wrap.classList.add("solved");
    }
    btn.addEventListener("click", function () {
      if (btn.classList.contains("locked")) return;
      openQuiz(level);
    });
  });
  if (window.GiftGate) GiftGate.apply(solvedLevels);

  overlay.querySelectorAll("[data-close]").forEach(function (el) {
    el.addEventListener("click", closeQuiz);
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && overlay.classList.contains("open")) closeQuiz();
  });
})();

/* ---------- Уровень 7: отгадай слово «Артиллерийская» ----------
   14 вопросов с вводом ответа; первый верный ответ открывает
   соответствующую букву в слове. */
(function () {
  var WORD = "Артиллерийская";
  var QUESTIONS = [
    { q: "На ком начался народ Израиля?", a: ["авраам", "авраама"] },
    { q: "Важнейший праздник?", a: ["рождество"] },
    { q: "Ты моя кто (еда)?", a: ["тарталетка", "тарталеточка"] },
    { q: "Между нами?", a: ["искра"] },
    { q: "Между нами?", a: ["любовь"] },
    { q: "Я тебя?", a: ["люблю"] },
    { q: "Ты красивая?", a: ["естественно", "естесственно"] },
    { q: "Благодаря Иисусу нас ждёт:", a: ["рай"] },
    { q: "Кто знает … — тот может управлять миром?", a: ["история"] },
    { q: "Даннисимо это …?", a: ["йогурт"] },
    { q: "Привет на французском:", a: ["салют"] },
    { q: "Какая ткань тебе нужна:", a: ["костная"] },
    { q: "Как зовут твоего батю:", a: ["антон"] },
    { q: "Твоя улыбка:", a: ["яркая"] }
  ];

  var overlay = document.getElementById("puzzleOverlay");
  var card = overlay.querySelector(".puzzle-card");
  var slotsBox = document.getElementById("wordSlots");
  var listBox = document.getElementById("puzzleList");
  var progressEl = document.getElementById("puzzleProgress");
  var finalBox = document.getElementById("puzzleFinal");
  var mapBtn = document.querySelector('[data-level="7"]');
  var PROGRESS_KEY = "gift-level7-progress";
  var SOLVED_KEY = "gift-solved-levels";

  var solvedIdx = loadProgress();
  var items = []; // {wrap, input, btn, feedback, slot}

  function loadProgress() {
    var set = {};
    try {
      var raw = localStorage.getItem(PROGRESS_KEY);
      if (raw) JSON.parse(raw).forEach(function (n) { set[n] = true; });
    } catch (e) { /* без сохранения */ }
    return set;
  }

  function saveProgress() {
    try {
      localStorage.setItem(
        PROGRESS_KEY,
        JSON.stringify(Object.keys(solvedIdx).map(Number))
      );
    } catch (e) { /* без сохранения */ }
  }

  function saveLevel7Solved() {
    try {
      var arr = [];
      var raw = localStorage.getItem(SOLVED_KEY);
      if (raw) arr = JSON.parse(raw);
      if (arr.indexOf(7) === -1) arr.push(7);
      localStorage.setItem(SOLVED_KEY, JSON.stringify(arr));
    } catch (e) { /* без сохранения */ }
  }

  function normalize(str) {
    return (str || "")
      .trim()
      .toLowerCase()
      .replace(/ё/g, "е")
      .replace(/\s+/g, " ");
  }

  function solvedCount() {
    return Object.keys(solvedIdx).length;
  }

  function updateProgress() {
    progressEl.textContent =
      "Открыто букв: " + solvedCount() + " из " + WORD.length;
  }

  function finish() {
    finalBox.classList.add("show");
    saveLevel7Solved();
    if (mapBtn) {
      mapBtn.classList.add("done");
      var wrap = mapBtn.closest(".level-wrap");
      if (wrap) wrap.classList.add("solved");
    }
    if (window.GiftGate) GiftGate.apply(GiftGate.readSolved());
    if (card.scrollTo) card.scrollTo({ top: card.scrollHeight, behavior: "smooth" });
  }

  function markSolved(item, idx, silent) {
    item.wrap.classList.add("solved");
    item.input.disabled = true;
    item.btn.disabled = true;
    item.btn.textContent = "✓";
    item.slot.textContent = WORD[idx].toUpperCase();
    item.slot.classList.add("open");
    item.feedback.textContent = "Верно! Буква «" + WORD[idx].toUpperCase() + "» открыта 🎉";
    item.feedback.className = "pq-feedback ok";
    if (!silent) updateProgress();
  }

  function check(idx) {
    if (solvedIdx[idx]) return;
    var item = items[idx];
    var value = normalize(item.input.value);

    if (QUESTIONS[idx].a.indexOf(value) !== -1) {
      solvedIdx[idx] = true;
      saveProgress();
      markSolved(item, idx, false);
      if (solvedCount() === WORD.length) finish();
    } else {
      item.feedback.textContent = "Не то — попробуй ещё ❄";
      item.feedback.className = "pq-feedback try";
      item.wrap.classList.remove("shake");
      void item.wrap.offsetWidth; // перезапуск анимации
      item.wrap.classList.add("shake");
      item.input.select();
      item.input.focus();
    }
  }

  function build() {
    // Поля букв
    WORD.split("").forEach(function () {
      var slot = document.createElement("span");
      slot.className = "word-slot";
      slot.textContent = "?";
      slotsBox.appendChild(slot);
    });

    // Вопросы с полями ввода
    QUESTIONS.forEach(function (data, idx) {
      var wrap = document.createElement("div");
      wrap.className = "puzzle-q";

      var head = document.createElement("div");
      head.className = "pq-head";
      var num = document.createElement("span");
      num.className = "pq-num";
      num.textContent = idx + 1;
      var text = document.createElement("span");
      text.textContent = data.q;
      head.appendChild(num);
      head.appendChild(text);

      var row = document.createElement("div");
      row.className = "pq-row";
      var input = document.createElement("input");
      input.type = "text";
      input.className = "pq-input";
      input.placeholder = "Твой ответ";
      input.setAttribute("autocomplete", "off");
      input.setAttribute("aria-label", "Ответ на вопрос " + (idx + 1));
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "pq-check";
      btn.textContent = "→";
      btn.setAttribute("aria-label", "Проверить ответ " + (idx + 1));
      row.appendChild(input);
      row.appendChild(btn);

      var fb = document.createElement("p");
      fb.className = "pq-feedback";

      wrap.appendChild(head);
      wrap.appendChild(row);
      wrap.appendChild(fb);
      listBox.appendChild(wrap);

      items.push({
        wrap: wrap,
        input: input,
        btn: btn,
        feedback: fb,
        slot: slotsBox.children[idx]
      });

      btn.addEventListener("click", function () { check(idx); });
      input.addEventListener("keydown", function (e) {
        if (e.key === "Enter") {
          e.preventDefault();
          check(idx);
        }
      });
    });

    // Восстанавливаем ранее решённые вопросы
    Object.keys(solvedIdx).forEach(function (k) {
      var idx = Number(k);
      if (items[idx]) {
        items[idx].input.value =
          QUESTIONS[idx].a[0].charAt(0).toUpperCase() + QUESTIONS[idx].a[0].slice(1);
        markSolved(items[idx], idx, true);
      }
    });
    updateProgress();
    if (solvedCount() === WORD.length) finalBox.classList.add("show");
  }

  function openPuzzle() {
    overlay.classList.add("open");
    overlay.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }

  function closePuzzle() {
    overlay.classList.remove("open");
    overlay.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  }

  if (mapBtn) {
    mapBtn.addEventListener("click", function () {
      if (mapBtn.classList.contains("locked")) return;
      openPuzzle();
    });
  }
  overlay.querySelectorAll("[data-close-puzzle]").forEach(function (el) {
    el.addEventListener("click", closePuzzle);
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && overlay.classList.contains("open")) closePuzzle();
  });

  build();
  if (window.GiftGate) GiftGate.apply(GiftGate.readSolved());
})();
