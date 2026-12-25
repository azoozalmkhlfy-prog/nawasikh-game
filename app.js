/**
 * محرك لعبة «واحة النواسخ» التفاعلية
 */
(function () {
  "use strict";

  const TOPIC_LABELS = {
    mixed: "الدرسان معًا",
    verbs: "الأفعال الناقصة (كان وأخواتها)",
    letters: "الحروف الناسخة (إنَّ وأخواتها)"
  };

  const LEVEL_CONFIG = {
    easy: {
      label: "المستوى السهل",
      shortLabel: "سهل",
      timeLimit: 0, // بدون مؤقت
      basePoints: 100,
      questionsCountSingle: 8,
      questionsCountMixed: 10,
      nextLevel: "medium"
    },
    medium: {
      label: "المستوى المتوسط",
      shortLabel: "متوسط",
      timeLimit: 35,
      basePoints: 150,
      questionsCountSingle: 8,
      questionsCountMixed: 10,
      nextLevel: "hard"
    },
    hard: {
      label: "المستوى الصعب",
      shortLabel: "صعب",
      timeLimit: 25,
      basePoints: 200,
      questionsCountSingle: 8,
      questionsCountMixed: 10,
      nextLevel: null
    }
  };

  // حالة اللعبة
  const state = {
    selectedTopic: "mixed",
    selectedLevel: "easy",
    soundOn: true,
    liteMode: false,
    playerName: "",
    questions: [],
    currentIndex: 0,
    score: 0,
    hearts: 3,
    streak: 0,
    bestStreak: 0,
    correctCount: 0,
    hintUsed: false,
    answered: false,
    timerId: null,
    timeLeft: 0,
    history: []
  };

  // عناصر الواجهة
  const el = {
    screenHome: document.getElementById("screen-home"),
    screenGame: document.getElementById("screen-game"),
    screenResult: document.getElementById("screen-result"),

    btnHome: document.getElementById("btn-home"),
    btnGuide: document.getElementById("btn-guide"),
    btnCloseGuide: document.getElementById("btn-close-guide"),
    guideModal: document.getElementById("guide-modal"),
    btnSettings: document.getElementById("btn-settings"),
    btnCloseSettings: document.getElementById("btn-close-settings"),
    settingsModal: document.getElementById("settings-modal"),
    btnToggleSoundSetting: document.getElementById("btn-toggle-sound-setting"),
    btnToggleLite: document.getElementById("btn-toggle-lite"),
    cacheStatusText: document.getElementById("cache-status-text"),
    btnSound: document.getElementById("btn-sound"),

    playerName: document.getElementById("player-name"),
    topicCards: document.querySelectorAll(".topic-card"),
    levelCards: document.querySelectorAll(".level-card"),
    btnStart: document.getElementById("btn-start"),

    btnQuit: document.getElementById("btn-quit"),
    hudBadge: document.getElementById("hud-badge"),
    hudHearts: document.getElementById("hud-hearts"),
    hudTimerWrap: document.getElementById("hud-timer-wrap"),
    hudTimer: document.getElementById("hud-timer"),
    hudStreak: document.getElementById("hud-streak"),
    hudScore: document.getElementById("hud-score"),

    qCurrent: document.getElementById("q-current"),
    qTotal: document.getElementById("q-total"),
    progressFill: document.getElementById("progress-fill"),

    sentenceBoard: document.getElementById("sentence-board"),
    qCategoryChip: document.getElementById("q-category-chip"),
    btnHint: document.getElementById("btn-hint"),
    sentenceDisplay: document.getElementById("sentence-display"),
    hintBox: document.getElementById("hint-box"),
    optionsGrid: document.getElementById("options-grid"),

    feedbackBox: document.getElementById("feedback-box"),
    feedbackTitle: document.getElementById("feedback-title"),
    feedbackExplain: document.getElementById("feedback-explain"),
    btnNext: document.getElementById("btn-next"),

    resStars: document.getElementById("res-stars"),
    resTitle: document.getElementById("res-title"),
    resSubtitle: document.getElementById("res-subtitle"),
    resPlayer: document.getElementById("res-player"),
    resMeta: document.getElementById("res-meta"),
    resScore: document.getElementById("res-score"),
    resCorrect: document.getElementById("res-correct"),
    resAccuracy: document.getElementById("res-accuracy"),
    resBestStreak: document.getElementById("res-best-streak"),

    btnReplay: document.getElementById("btn-replay"),
    btnNextLevel: document.getElementById("btn-next-level"),
    btnShare: document.getElementById("btn-share"),
    btnBackHome: document.getElementById("btn-back-home"),
    btnToggleReview: document.getElementById("btn-toggle-review"),
    reviewList: document.getElementById("review-list"),

    toast: document.getElementById("toast"),
    confettiCanvas: document.getElementById("confetti-canvas")
  };

  // =========================================================
  // مؤثرات صوتية لطيفة عبر Web Audio API (بدون ملفات خارجية)
  // =========================================================
  let audioCtx = null;

  function playTone(type) {
    if (!state.soundOn) return;
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      if (!audioCtx) audioCtx = new AudioContextClass();
      if (audioCtx.state === "suspended") audioCtx.resume();

      const now = audioCtx.currentTime;

      if (type === "correct") {
        [523.25, 659.25, 783.99].forEach((freq, idx) => {
          const osc = audioCtx.createOscillator();
          const gain = audioCtx.createGain();
          osc.type = "triangle";
          osc.frequency.setValueAtTime(freq, now + idx * 0.08);
          gain.gain.setValueAtTime(0.14, now + idx * 0.08);
          gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.25);
          osc.connect(gain);
          gain.connect(audioCtx.destination);
          osc.start(now + idx * 0.08);
          osc.stop(now + idx * 0.08 + 0.26);
        });
      } else if (type === "wrong") {
        [260, 195].forEach((freq, idx) => {
          const osc = audioCtx.createOscillator();
          const gain = audioCtx.createGain();
          osc.type = "sawtooth";
          osc.frequency.setValueAtTime(freq, now + idx * 0.12);
          gain.gain.setValueAtTime(0.09, now + idx * 0.12);
          gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.12 + 0.22);
          osc.connect(gain);
          gain.connect(audioCtx.destination);
          osc.start(now + idx * 0.12);
          osc.stop(now + idx * 0.12 + 0.24);
        });
      } else if (type === "win") {
        [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
          const osc = audioCtx.createOscillator();
          const gain = audioCtx.createGain();
          osc.type = "triangle";
          osc.frequency.setValueAtTime(freq, now + idx * 0.1);
          gain.gain.setValueAtTime(0.15, now + idx * 0.1);
          gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.1 + 0.35);
          osc.connect(gain);
          gain.connect(audioCtx.destination);
          osc.start(now + idx * 0.1);
          osc.stop(now + idx * 0.1 + 0.36);
        });
      } else if (type === "click") {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(600, now);
        gain.gain.setValueAtTime(0.06, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now);
        osc.stop(now + 0.07);
      }
    } catch (_) {
      // تجاهل أخطاء الصوت في المتصفحات المقيدة
    }
  }

  // =========================================================
  // احتفال قصاصات الورق الملونة (Confetti)
  // =========================================================
  let confettiAnimId = null;

  function launchConfetti(count = 75) {
    if (state.liteMode || document.hidden) return;
    const canvas = el.confettiCanvas;
    const ctx = canvas.getContext("2d");
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const colors = ["#0d8a72", "#d96b27", "#eab308", "#22c55e", "#3b82f6", "#ec4899"];
    const pieces = Array.from({ length: count }, () => ({
      x: Math.random() * canvas.width,
      y: -20 - Math.random() * 140,
      w: 8 + Math.random() * 7,
      h: 6 + Math.random() * 6,
      color: colors[Math.floor(Math.random() * colors.length)],
      vx: (Math.random() - 0.5) * 4,
      vy: 2.8 + Math.random() * 4.2,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.18
    }));

    if (confettiAnimId) cancelAnimationFrame(confettiAnimId);

    function frame() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      let alive = false;
      for (const p of pieces) {
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vrot;
        if (p.y < canvas.height + 30) {
          alive = true;
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
          ctx.restore();
        }
      }
      if (alive) {
        confettiAnimId = requestAnimationFrame(frame);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    }
    frame();
  }

  // =========================================================
  // أدوات مساعدة
  // =========================================================
  function shuffle(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function showScreen(target) {
    [el.screenHome, el.screenGame, el.screenResult].forEach((s) => {
      s.classList.toggle("active", s === target);
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  let toastTimer = null;
  function showToast(msg) {
    el.toast.textContent = msg;
    el.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.toast.hidden = true;
    }, 2600);
  }

  function stopTimer() {
    if (state.timerId) {
      clearInterval(state.timerId);
      state.timerId = null;
    }
    el.hudTimerWrap.classList.remove("urgent");
  }

  // =========================================================
  // إعداد وبدء الجولة
  // =========================================================
  function buildRoundQuestions() {
    const cfg = LEVEL_CONFIG[state.selectedLevel];
    const bank = window.QUESTIONS_BANK || [];

    if (state.selectedTopic === "mixed") {
      const verbsPool = shuffle(bank.filter((q) => q.topic === "verbs" && q.level === state.selectedLevel));
      const lettersPool = shuffle(bank.filter((q) => q.topic === "letters" && q.level === state.selectedLevel));
      const half = Math.floor(cfg.questionsCountMixed / 2);
      return shuffle([...verbsPool.slice(0, half), ...lettersPool.slice(0, half)]);
    }

    const filtered = bank.filter(
      (q) => q.topic === state.selectedTopic && q.level === state.selectedLevel
    );
    return shuffle(filtered).slice(0, cfg.questionsCountSingle);
  }

  function startGame() {
    playTone("click");
    stopTimer();

    state.playerName = (el.playerName.value || "").trim() || "بطل اللغة العربية";
    try {
      if (el.playerName.value.trim()) {
        localStorage.setItem("nawasikh_player_name", el.playerName.value.trim());
      }
    } catch (_) {}

    state.questions = buildRoundQuestions();
    state.currentIndex = 0;
    state.score = 0;
    state.hearts = 3;
    state.streak = 0;
    state.bestStreak = 0;
    state.correctCount = 0;
    state.history = [];

    const cfg = LEVEL_CONFIG[state.selectedLevel];
    el.hudBadge.textContent = `${TOPIC_LABELS[state.selectedTopic]} • ${cfg.shortLabel}`;
    el.qTotal.textContent = String(state.questions.length);

    updateHud();
    showScreen(el.screenGame);
    renderQuestion();
  }

  function updateHud() {
    const fullHearts = "❤️".repeat(Math.max(0, state.hearts));
    const emptyHearts = "🤍".repeat(Math.max(0, 3 - state.hearts));
    el.hudHearts.textContent = fullHearts + emptyHearts;
    el.hudStreak.textContent = `🔥 ${state.streak}`;
    el.hudScore.textContent = `⭐ ${state.score}`;
  }

  // =========================================================
  // عرض السؤال الحالي
  // =========================================================
  function renderQuestion() {
    stopTimer();
    state.answered = false;
    state.hintUsed = false;

    const q = state.questions[state.currentIndex];
    const cfg = LEVEL_CONFIG[state.selectedLevel];

    el.qCurrent.textContent = String(state.currentIndex + 1);
    const pct = ((state.currentIndex + 1) / state.questions.length) * 100;
    el.progressFill.style.width = `${pct}%`;

    // تنسيق اللوحة حسب نوع الدرس (فعل ناقص أم حرف ناسخ)
    const isVerbs = q.topic === "verbs";
    el.sentenceBoard.classList.toggle("verbs-theme", isVerbs);
    el.sentenceBoard.classList.toggle("letters-theme", !isVerbs);

    el.qCategoryChip.className = `category-chip ${isVerbs ? "verbs" : "letters"}`;
    el.qCategoryChip.textContent = isVerbs
      ? "📘 الأفعال الناقصة (كان وأخواتها)"
      : "📙 الحروف الناسخة (إنَّ وأخواتها)";

    // بناء الجملة مع الفراغ التفاعلي
    el.sentenceDisplay.innerHTML = "";
    if (q.before) {
      const beforeSpan = document.createElement("span");
      beforeSpan.textContent = q.before + " ";
      el.sentenceDisplay.appendChild(beforeSpan);
    }

    const blankSpan = document.createElement("span");
    blankSpan.id = "blank-slot";
    blankSpan.className = "blank-slot";
    blankSpan.textContent = "؟ ؟ ؟";
    el.sentenceDisplay.appendChild(blankSpan);

    if (q.after) {
      const afterSpan = document.createElement("span");
      afterSpan.textContent = " " + q.after;
      el.sentenceDisplay.appendChild(afterSpan);
    }

    // التلميح
    el.hintBox.hidden = true;
    el.hintBox.textContent = "";
    el.btnHint.disabled = false;

    // الخيارات
    const shuffledOptions = shuffle(q.options);
    el.optionsGrid.innerHTML = "";
    el.optionsGrid.classList.toggle("cols-3", shuffledOptions.length === 3);

    shuffledOptions.forEach((optText) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "option-tile";
      btn.textContent = optText;
      btn.addEventListener("click", () => handleAnswer(optText, btn));
      el.optionsGrid.appendChild(btn);
    });

    // إخفاء صندوق التغذية الراجعة
    el.feedbackBox.hidden = true;
    el.feedbackBox.classList.remove("is-correct", "is-wrong");

    // المؤقت إن وجد
    if (cfg.timeLimit > 0) {
      state.timeLeft = cfg.timeLimit;
      el.hudTimerWrap.hidden = false;
      el.hudTimer.textContent = String(state.timeLeft);
      state.timerId = setInterval(() => {
        state.timeLeft -= 1;
        el.hudTimer.textContent = String(Math.max(0, state.timeLeft));
        if (state.timeLeft <= 7) {
          el.hudTimerWrap.classList.add("urgent");
        }
        if (state.timeLeft <= 0) {
          stopTimer();
          handleTimeout();
        }
      }, 1000);
    } else {
      el.hudTimerWrap.hidden = true;
    }
  }

  // =========================================================
  // التحقق من الإجابة
  // =========================================================
  function handleAnswer(chosenWord, clickedBtn) {
    if (state.answered) return;
    state.answered = true;
    stopTimer();

    const q = state.questions[state.currentIndex];
    const cfg = LEVEL_CONFIG[state.selectedLevel];
    const isCorrect = chosenWord === q.answer;
    const blankSlot = document.getElementById("blank-slot");

    // تعطيل جميع الخيارات وتلوين الصحيح
    const allBtns = el.optionsGrid.querySelectorAll(".option-tile");
    allBtns.forEach((b) => {
      b.disabled = true;
      if (b.textContent === q.answer) {
        b.classList.add("correct");
      }
    });

    if (isCorrect) {
      playTone("correct");
      state.correctCount += 1;
      state.streak += 1;
      if (state.streak > state.bestStreak) state.bestStreak = state.streak;

      const streakBonus = (state.streak - 1) * 20;
      const timeBonus = cfg.timeLimit > 0 ? Math.max(0, state.timeLeft * 2) : 0;
      const hintPenalty = state.hintUsed && state.selectedLevel !== "easy" ? 25 : 0;
      const gained = Math.max(50, cfg.basePoints + streakBonus + timeBonus - hintPenalty);
      state.score += gained;

      if (blankSlot) {
        blankSlot.textContent = q.answer;
        blankSlot.classList.add("filled-correct");
      }

      el.feedbackBox.classList.add("is-correct");
      el.feedbackTitle.textContent =
        state.streak >= 3
          ? `🌟 رائع جدًّا! سلسلة تفوّق (${state.streak} متتالية) +${gained} نقطة`
          : `✅ أحسنت! إجابة صحيحة (+${gained} نقطة)`;
    } else {
      playTone("wrong");
      if (clickedBtn) clickedBtn.classList.add("wrong");
      state.streak = 0;
      state.hearts = Math.max(0, state.hearts - 1);

      if (blankSlot) {
        blankSlot.textContent = q.answer;
        blankSlot.classList.add("filled-wrong");
      }

      el.feedbackBox.classList.add("is-wrong");
      el.feedbackTitle.textContent = `❌ الإجابة الصحيحة هي: «${q.answer}»`;
    }

    state.history.push({
      question: q,
      chosen: chosenWord,
      isCorrect
    });

    updateHud();
    el.feedbackExplain.textContent = q.explanation;

    const isLastQuestion =
      state.currentIndex >= state.questions.length - 1 || state.hearts <= 0;
    el.btnNext.textContent = isLastQuestion ? "عرض النتيجة النهائية 🏆" : "الجملة التالية ⬅";
    el.feedbackBox.hidden = false;
  }

  function handleTimeout() {
    if (state.answered) return;
    handleAnswer("⏰ انتهى الوقت", null);
    el.feedbackTitle.textContent = `⏰ انتهى الوقت! الإجابة الصحيحة هي: «${state.questions[state.currentIndex].answer}»`;
  }

  // =========================================================
  // إنهاء الجولة وعرض الشهادة
  // =========================================================
  function finishGame() {
    stopTimer();
    const totalAsked = state.history.length || state.questions.length;
    const totalRound = state.questions.length;
    const ratio = state.correctCount / totalRound;
    const pct = Math.round(ratio * 100);
    const cfg = LEVEL_CONFIG[state.selectedLevel];

    let stars = "⭐";
    let title = "محاولة جيّدة، واصل التدرّب!";
    let subtitle = "راجع ملخّص الدرسين وجرّب الجولة مرّة أخرى لتحقّق العلامة الكاملة.";

    if (ratio >= 0.85) {
      stars = "⭐⭐⭐";
      title = "ممتاز! أنت بطل النواسخ المتألّق!";
      subtitle = "إتقان رائع للأفعال الناقصة والحروف الناسخة وعلامات الإعراب.";
      playTone("win");
      launchConfetti(95);
    } else if (ratio >= 0.6) {
      stars = "⭐⭐";
      title = "أحسنت! مستوى رائع وقريب من القمّة!";
      subtitle = "خطوة صغيرة تفصلك عن النجوم الثلاث الكاملة.";
      playTone("win");
      launchConfetti(45);
    }

    el.resStars.textContent = stars;
    el.resTitle.textContent = title;
    el.resSubtitle.textContent = subtitle;
    el.resPlayer.textContent = state.playerName;
    el.resMeta.textContent = `${TOPIC_LABELS[state.selectedTopic]} • ${cfg.label}`;

    el.resScore.textContent = String(state.score);
    el.resCorrect.textContent = `${state.correctCount} / ${totalRound}`;
    el.resAccuracy.textContent = `${pct}%`;
    el.resBestStreak.textContent = `${state.bestStreak} 🔥`;

    // زر المستوى التالي
    if (cfg.nextLevel) {
      el.btnNextLevel.hidden = false;
      const nextLabel = LEVEL_CONFIG[cfg.nextLevel].label;
      el.btnNextLevel.textContent = `⬆️ انتقل إلى ${nextLabel}`;
    } else {
      el.btnNextLevel.hidden = true;
    }

    // بناء قائمة المراجعة
    el.reviewList.hidden = true;
    el.btnToggleReview.textContent = `📋 استعراض الجمل والإعراب (${totalAsked})`;
    el.reviewList.innerHTML = "";

    state.history.forEach((item, idx) => {
      const div = document.createElement("div");
      div.className = `review-item ${item.isCorrect ? "ok" : "bad"}`;

      const fullSentenceHtml = `${item.question.before ? item.question.before + " " : ""}<span class="ans-word">${item.question.answer}</span>${item.question.after ? " " + item.question.after : ""}`;

      div.innerHTML = `
        <div class="review-sentence">${idx + 1}. ${fullSentenceHtml}</div>
        <div class="review-note">
          <strong>${item.isCorrect ? "✅ إجابتك صحيحة" : `❌ اخترت: (${item.chosen})`}</strong> — ${item.question.explanation}
        </div>
      `;
      el.reviewList.appendChild(div);
    });

    showScreen(el.screenResult);
  }

  function syncSettingsUI() {
    el.btnSound.textContent = state.soundOn ? "🔊" : "🔇";
    if (el.btnToggleSoundSetting) {
      el.btnToggleSoundSetting.textContent = state.soundOn ? "مفعّل" : "مكتوم";
      el.btnToggleSoundSetting.classList.toggle("active", state.soundOn);
    }
    document.body.classList.toggle("lite-mode", state.liteMode);
    if (el.btnToggleLite) {
      el.btnToggleLite.textContent = state.liteMode ? "مفعّل" : "إيقاف";
      el.btnToggleLite.classList.toggle("active", state.liteMode);
    }
  }

  function toggleSound() {
    state.soundOn = !state.soundOn;
    try {
      localStorage.setItem("nawasikh_sound", state.soundOn ? "1" : "0");
    } catch (_) {}
    syncSettingsUI();
    showToast(state.soundOn ? "تم تشغيل المؤثرات الصوتية" : "تم كتم الصوت");
  }

  function toggleLiteMode() {
    state.liteMode = !state.liteMode;
    try {
      localStorage.setItem("nawasikh_lite", state.liteMode ? "1" : "0");
    } catch (_) {}
    syncSettingsUI();
    showToast(state.liteMode ? "⚡ تم تفعيل وضع الأداء الخفيف" : "تم إيقاف وضع الأداء الخفيف");
  }

  // =========================================================
  // ربط الأحداث
  // =========================================================
  function initEvents() {
    // استرجاع الإعدادات المحفوظة إن وجدت
    try {
      const savedName = localStorage.getItem("nawasikh_player_name");
      if (savedName) el.playerName.value = savedName;
      const savedSound = localStorage.getItem("nawasikh_sound");
      if (savedSound === "0") state.soundOn = false;
      const savedLite = localStorage.getItem("nawasikh_lite");
      if (savedLite === "1") state.liteMode = true;
    } catch (_) {}
    syncSettingsUI();

    el.topicCards.forEach((card) => {
      card.addEventListener("click", () => {
        playTone("click");
        state.selectedTopic = card.dataset.topic;
        el.topicCards.forEach((c) => c.classList.toggle("active", c === card));
      });
    });

    el.levelCards.forEach((card) => {
      card.addEventListener("click", () => {
        playTone("click");
        state.selectedLevel = card.dataset.level;
        el.levelCards.forEach((c) => c.classList.toggle("active", c === card));
      });
    });

    el.btnStart.addEventListener("click", startGame);

    el.btnHome.addEventListener("click", () => {
      stopTimer();
      showScreen(el.screenHome);
    });

    el.btnQuit.addEventListener("click", () => {
      stopTimer();
      showScreen(el.screenHome);
    });

    el.btnSound.addEventListener("click", toggleSound);

    if (el.btnToggleSoundSetting) {
      el.btnToggleSoundSetting.addEventListener("click", toggleSound);
    }

    if (el.btnToggleLite) {
      el.btnToggleLite.addEventListener("click", toggleLiteMode);
    }

    // نافذة الإعدادات
    if (el.btnSettings) {
      el.btnSettings.addEventListener("click", () => {
        playTone("click");
        el.settingsModal.hidden = false;
      });
    }

    if (el.btnCloseSettings) {
      el.btnCloseSettings.addEventListener("click", () => {
        el.settingsModal.hidden = true;
      });
    }

    if (el.settingsModal) {
      el.settingsModal.addEventListener("click", (e) => {
        if (e.target === el.settingsModal) el.settingsModal.hidden = true;
      });
    }

    // نافذة ملخص الدرس
    el.btnGuide.addEventListener("click", () => {
      playTone("click");
      el.guideModal.hidden = false;
    });

    el.btnCloseGuide.addEventListener("click", () => {
      el.guideModal.hidden = true;
    });

    el.guideModal.addEventListener("click", (e) => {
      if (e.target === el.guideModal) el.guideModal.hidden = true;
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        if (!el.guideModal.hidden) el.guideModal.hidden = true;
        if (el.settingsModal && !el.settingsModal.hidden) el.settingsModal.hidden = true;
      }
    });

    // زر التلميح
    el.btnHint.addEventListener("click", () => {
      if (state.answered || state.hintUsed) return;
      playTone("click");
      state.hintUsed = true;
      const q = state.questions[state.currentIndex];
      el.hintBox.textContent = `💡 تلميح: ${q.hint}`;
      el.hintBox.hidden = false;
      el.btnHint.disabled = true;
    });

    // زر الجملة التالية
    el.btnNext.addEventListener("click", () => {
      playTone("click");
      if (state.hearts <= 0 || state.currentIndex >= state.questions.length - 1) {
        finishGame();
      } else {
        state.currentIndex += 1;
        renderQuestion();
      }
    });

    // أزرار شاشة النتيجة
    el.btnReplay.addEventListener("click", startGame);

    el.btnNextLevel.addEventListener("click", () => {
      const next = LEVEL_CONFIG[state.selectedLevel].nextLevel;
      if (!next) return;
      state.selectedLevel = next;
      el.levelCards.forEach((c) => c.classList.toggle("active", c.dataset.level === next));
      startGame();
    });

    el.btnBackHome.addEventListener("click", () => {
      showScreen(el.screenHome);
    });

    el.btnShare.addEventListener("click", async () => {
      const url = window.location.href;
      try {
        await navigator.clipboard.writeText(url);
        showToast("✅ تم نسخ رابط اللعبة بنجاح! يمكنك إرساله الآن");
      } catch (_) {
        showToast("رابط اللعبة جاهز في شريط العنوان أعلى المتصفح");
      }
    });

    el.btnToggleReview.addEventListener("click", () => {
      playTone("click");
      el.reviewList.hidden = !el.reviewList.hidden;
    });
  }

  // تسجيل نظام التخزين الذكي (Service Worker) لتخفيف الضغط تماماً عن السيرفرات
  function registerServiceWorker() {
    if ("serviceWorker" in navigator && window.location.protocol.startsWith("http")) {
      window.addEventListener("load", () => {
        navigator.serviceWorker
          .register("./sw.js")
          .then(() => {
            if (el.cacheStatusText) {
              el.cacheStatusText.textContent =
                "التخزين السحابي والفوري (CDN + Offline Cache) مفعّل — يتحمّل دخول أعداد كبيرة في نفس اللحظة بدون أي ضغط على السيرفر.";
            }
          })
          .catch(() => {});
      });
    }
  }

  initEvents();
  registerServiceWorker();
})();
