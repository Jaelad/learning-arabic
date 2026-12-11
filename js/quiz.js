/**
 * Generates an interactive randomized quiz from { key: value } pairs
 * and wires a toggle button into the worksheet toolbar.
 */
(function () {
  function shuffle(array) {
    const copy = array.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function injectStyles() {
    if (document.getElementById("table-quiz-styles")) return;
    const style = document.createElement("style");
    style.id = "table-quiz-styles";
    style.textContent = `
      .quiz-root {
        display: none;
        max-width: 720px;
        margin: 0 auto;
        direction: ltr;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        color: #0f172a;
      }

      body.quiz-active main.sheet {
        display: none;
      }

      body.quiz-active .quiz-root {
        display: block;
      }

      .quiz-card-shell {
        background: #ffffff;
        border: 1px solid #cbd5e1;
        border-radius: 12px;
        padding: 24px 28px;
      }

      .quiz-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        flex-wrap: wrap;
        gap: 12px;
        border-bottom: 2px solid #0f766e;
        padding-bottom: 14px;
        margin-bottom: 18px;
      }

      .quiz-title {
        margin: 0;
        font-size: 1.25rem;
      }

      .quiz-title .ar-topic {
        font-family: "Geeza Pro", "Amiri", "Noto Naskh Arabic", "Scheherazade New", serif;
        direction: rtl;
        unicode-bidi: isolate;
        font-size: 1.45rem;
        margin-left: 8px;
        color: #0f766e;
      }

      .quiz-stats {
        display: flex;
        align-items: center;
        gap: 10px;
        font-size: 0.92rem;
        font-weight: 600;
      }

      .quiz-badge {
        background: #f0fdfa;
        border: 1px solid #99f6e4;
        color: #0f766e;
        padding: 5px 11px;
        border-radius: 8px;
      }

      .quiz-actions {
        display: flex;
        gap: 8px;
        margin-bottom: 18px;
      }

      .quiz-btn {
        font-family: inherit;
        background: #0f766e;
        color: #ffffff;
        border: none;
        padding: 8px 14px;
        border-radius: 8px;
        font-size: 0.9rem;
        font-weight: 600;
        cursor: pointer;
      }

      .quiz-btn.secondary {
        background: #ffffff;
        color: #0f766e;
        border: 1px solid #cbd5e1;
      }

      .quiz-list {
        display: grid;
        gap: 14px;
      }

      .quiz-item {
        border: 1px solid #cbd5e1;
        border-radius: 10px;
        padding: 14px 16px;
        background: #f8fafc;
      }

      .quiz-prompt {
        display: flex;
        align-items: baseline;
        gap: 8px;
        margin-bottom: 10px;
        font-size: 1.02rem;
        font-weight: 600;
      }

      .quiz-num {
        color: #64748b;
        font-size: 0.88rem;
      }

      .quiz-choices {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 8px;
        direction: rtl;
      }

      @media (max-width: 600px) {
        .quiz-choices {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
      }

      .quiz-choice {
        font-family: "Geeza Pro", "Amiri", "Noto Naskh Arabic", "Scheherazade New", serif;
        font-size: 1.45rem;
        padding: 10px 8px;
        border: 1px solid #94a3b8;
        border-radius: 8px;
        background: #ffffff;
        color: #0f172a;
        cursor: pointer;
        transition: border-color 0.12s ease, background 0.12s ease;
      }

      .quiz-choice:hover:not(:disabled) {
        border-color: #0f766e;
        background: #f0fdfa;
      }

      .quiz-choice:disabled {
        cursor: default;
      }

      .quiz-choice.correct {
        background: #dcfce7;
        border-color: #16a34a;
        color: #14532d;
        font-weight: 700;
      }

      .quiz-choice.wrong {
        background: #fee2e2;
        border-color: #dc2626;
        color: #7f1d1d;
      }

      .quiz-summary {
        display: none;
        margin-top: 18px;
        padding: 14px 16px;
        border-radius: 10px;
        background: #f0fdfa;
        border: 1px solid #99f6e4;
        color: #0f766e;
        font-weight: 600;
        justify-content: space-between;
        align-items: center;
        gap: 12px;
      }

      .quiz-summary.visible {
        display: flex;
      }

      @media print {
        body.quiz-active .quiz-card-shell {
          border: none;
          padding: 0;
        }
        .quiz-actions,
        .quiz-summary button {
          display: none;
        }
      }
    `;
    document.head.appendChild(style);
  }

  function normalizePairs(pairs) {
    const raw = Array.isArray(pairs) ? pairs : Object.entries(pairs);
    return raw.filter(([k, v]) => String(k).trim() && String(v).trim());
  }

  function buildChoices(correctValue, uniqueValues) {
    const distractors = shuffle(uniqueValues.filter((v) => v !== correctValue)).slice(0, 3);
    return shuffle([correctValue, ...distractors]);
  }

  window.initTableQuiz = function initTableQuiz(pairs) {
    let entries = normalizePairs(pairs || {});
    let uniqueValues = Array.from(new Set(entries.map(([, v]) => v)));

    injectStyles();

    const root = document.createElement("section");
    root.className = "quiz-root";
    root.setAttribute("aria-label", "Quiz");
    document.body.appendChild(root);

    let toggleBtn = null;
    const toolbar = document.querySelector(".toolbar");
    if (toolbar) {
      const rightActions = document.createElement("div");
      rightActions.style.display = "flex";
      rightActions.style.gap = "8px";

      const printBtn = toolbar.querySelector("button");
      toggleBtn = document.createElement("button");
      toggleBtn.type = "button";
      toggleBtn.textContent = "Quiz Mode";
      toggleBtn.style.background = "#ffffff";
      toggleBtn.style.color = "#0f766e";
      toggleBtn.style.border = "1px solid #0f766e";

      if (printBtn) {
        toolbar.insertBefore(rightActions, printBtn);
        rightActions.appendChild(toggleBtn);
        rightActions.appendChild(printBtn);
      } else {
        toolbar.appendChild(toggleBtn);
      }
    }

    function renderQuiz() {
      if (entries.length === 0) return;
      const topicText = (document.querySelector("main.sheet h1")?.textContent || "").trim();
      const questions = shuffle(entries);
      let score = 0;
      let answered = 0;

      root.innerHTML = "";
      const shell = document.createElement("div");
      shell.className = "quiz-card-shell";

      const header = document.createElement("div");
      header.className = "quiz-header";

      const title = document.createElement("h2");
      title.className = "quiz-title";
      title.appendChild(document.createTextNode("Quiz"));
      if (topicText) {
        const span = document.createElement("span");
        span.className = "ar-topic";
        span.textContent = topicText;
        title.appendChild(span);
      }

      const stats = document.createElement("div");
      stats.className = "quiz-stats";
      const scoreBadge = document.createElement("span");
      scoreBadge.className = "quiz-badge";
      const progressBadge = document.createElement("span");
      progressBadge.className = "quiz-badge";
      stats.append(scoreBadge, progressBadge);
      header.append(title, stats);

      const actions = document.createElement("div");
      actions.className = "quiz-actions";

      const reshuffleBtn = document.createElement("button");
      reshuffleBtn.type = "button";
      reshuffleBtn.className = "quiz-btn";
      reshuffleBtn.textContent = "New Random Quiz";
      reshuffleBtn.addEventListener("click", renderQuiz);

      const backBtn = document.createElement("button");
      backBtn.type = "button";
      backBtn.className = "quiz-btn secondary";
      backBtn.textContent = "Show Table";
      backBtn.addEventListener("click", () => setQuizActive(false));

      actions.append(reshuffleBtn, backBtn);

      const list = document.createElement("div");
      list.className = "quiz-list";

      const summary = document.createElement("div");
      summary.className = "quiz-summary";
      const summaryText = document.createElement("span");
      const retryBtn = document.createElement("button");
      retryBtn.type = "button";
      retryBtn.className = "quiz-btn";
      retryBtn.textContent = "Try Again";
      retryBtn.addEventListener("click", renderQuiz);
      summary.append(summaryText, retryBtn);

      function updateStats() {
        scoreBadge.textContent = `Score: ${score} / ${questions.length}`;
        progressBadge.textContent = `Answered: ${answered} / ${questions.length}`;
        if (answered === questions.length) {
          summaryText.textContent = `Completed! Final score: ${score} / ${questions.length}`;
          summary.classList.add("visible");
        }
      }

      questions.forEach(([doer, correctValue], idx) => {
        const item = document.createElement("div");
        item.className = "quiz-item";

        const prompt = document.createElement("div");
        prompt.className = "quiz-prompt";
        const num = document.createElement("span");
        num.className = "quiz-num";
        num.textContent = `#${idx + 1}`;
        const label = document.createElement("span");
        label.textContent = doer;
        prompt.append(num, label);

        const choicesWrap = document.createElement("div");
        choicesWrap.className = "quiz-choices";

        const choices = buildChoices(correctValue, uniqueValues);
        const choiceButtons = choices.map((choice) => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "quiz-choice";
          btn.textContent = choice;
          btn.addEventListener("click", () => {
            answered += 1;
            const isRight = choice === correctValue;
            if (isRight) {
              score += 1;
              btn.classList.add("correct");
            } else {
              btn.classList.add("wrong");
            }

            choiceButtons.forEach((otherBtn) => {
              otherBtn.disabled = true;
              if (otherBtn.textContent === correctValue) {
                otherBtn.classList.add("correct");
              }
            });

            updateStats();
          });
          return btn;
        });

        choiceButtons.forEach((b) => choicesWrap.appendChild(b));
        item.append(prompt, choicesWrap);
        list.appendChild(item);
      });

      updateStats();
      shell.append(header, actions, list, summary);
      root.appendChild(shell);
    }

    function setQuizActive(active) {
      document.body.classList.toggle("quiz-active", active);
      if (active) {
        renderQuiz();
      }
      if (toggleBtn) {
        toggleBtn.textContent = active ? "Table Mode" : "Quiz Mode";
      }
    }

    if (toggleBtn) {
      toggleBtn.addEventListener("click", () => {
        const isActive = document.body.classList.contains("quiz-active");
        setQuizActive(!isActive);
      });
    }

    return {
      setPairs(newPairs) {
        entries = normalizePairs(newPairs || {});
        uniqueValues = Array.from(new Set(entries.map(([, v]) => v)));
        if (document.body.classList.contains("quiz-active")) {
          renderQuiz();
        }
      }
    };
  };
})();
