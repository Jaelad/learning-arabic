/**
 * Loads verb conjugations from ../repo/verbs.json, populates the verb selector
 * combo box and 5x3 Sarf table, and syncs the active verb with initTableQuiz().
 */
(function () {
  const DOER_KEYS = [
    "He", "They two (male)", "They (male)",
    "She", "They two (female)", "They (female)",
    "You (male)", "You two (male)", "You all (male)",
    "You (female)", "You two (female)", "You all (female)",
    "I", "We"
  ];

  const ROW_HEADERS = [
    "غَائِب",
    "غَائِبَة",
    "مُخَاطَب",
    "مُخَاطَبَة",
    "مُتَكَلِّم"
  ];

  function injectStyles() {
    if (document.getElementById("sarf-table-styles")) return;
    const style = document.createElement("style");
    style.id = "sarf-table-styles";
    style.textContent = `
      .verb-bar {
        max-width: 720px;
        margin: 0 auto 14px auto;
        display: flex;
        justify-content: space-between;
        align-items: center;
        flex-wrap: wrap;
        gap: 10px;
        direction: ltr;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      }

      .verb-picker {
        display: flex;
        align-items: center;
        gap: 10px;
      }

      .verb-picker label {
        font-size: 0.92rem;
        font-weight: 600;
        color: #334155;
      }

      .verb-select {
        font-family: "Geeza Pro", "Amiri", "Noto Naskh Arabic", -apple-system, sans-serif;
        font-size: 1.05rem;
        padding: 6px 12px;
        border: 1px solid #94a3b8;
        border-radius: 8px;
        background: #ffffff;
        color: #0f172a;
        cursor: pointer;
      }

      .verb-select:focus {
        outline: 2px solid #0f766e;
        outline-offset: 1px;
      }

      .verb-meaning {
        font-size: 0.9rem;
        color: #475569;
        background: #f0fdfa;
        border: 1px solid #99f6e4;
        padding: 5px 12px;
        border-radius: 8px;
      }

      .repo-error {
        max-width: 720px;
        margin: 0 auto 16px auto;
        padding: 12px 16px;
        border-radius: 8px;
        background: #fef2f2;
        border: 1px solid #fecaca;
        color: #991b1b;
        direction: ltr;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        font-size: 0.9rem;
      }

      @media print {
        .verb-bar,
        .repo-error {
          display: none;
        }
      }
    `;
    document.head.appendChild(style);
  }

  function renderTableBody(tbody, forms) {
    tbody.innerHTML = "";
    const rowOffsets = [0, 3, 6, 9, 12];

    ROW_HEADERS.forEach((headerText, rowIdx) => {
      const tr = document.createElement("tr");
      const th = document.createElement("th");
      th.textContent = headerText;
      tr.appendChild(th);

      const start = rowOffsets[rowIdx];
      if (rowIdx < 4) {
        for (let i = 0; i < 3; i++) {
          const td = document.createElement("td");
          td.textContent = forms[start + i] || "";
          tr.appendChild(td);
        }
      } else {
        const tdSg = document.createElement("td");
        tdSg.textContent = forms[12] || "";
        const tdDual = document.createElement("td");
        const tdPl = document.createElement("td");
        tdPl.textContent = forms[13] || "";
        tr.append(tdSg, tdDual, tdPl);
      }

      tbody.appendChild(tr);
    });
  }

  function buildPairs(forms) {
    const pairs = {};
    DOER_KEYS.forEach((key, idx) => {
      if (forms[idx]) {
        pairs[key] = forms[idx];
      }
    });
    return pairs;
  }

  function updateSiblingNavLinks(selectedVerb) {
    document.querySelectorAll(".toolbar .nav-links a[href]").forEach((link) => {
      const href = link.getAttribute("href");
      if (!href || href.startsWith("../") || href === "index.html") return;
      const base = href.split("?")[0];
      link.setAttribute("href", `${base}?verb=${encodeURIComponent(selectedVerb)}`);
    });
  }

  window.initSarfPage = async function initSarfPage(config) {
    const { tenseKey, tenseTitle, repoUrl = "../repo/verbs.json" } = config;
    injectStyles();

    const sheet = document.querySelector("main.sheet");
    const heading = sheet?.querySelector("h1");
    const tbody = sheet?.querySelector("tbody");
    if (!sheet || !heading || !tbody) return;

    const verbBar = document.createElement("div");
    verbBar.className = "verb-bar";

    const picker = document.createElement("div");
    picker.className = "verb-picker";

    const label = document.createElement("label");
    label.setAttribute("for", "verb-select");
    label.textContent = "Verb:";

    const select = document.createElement("select");
    select.id = "verb-select";
    select.className = "verb-select";

    picker.append(label, select);

    const meaningBadge = document.createElement("span");
    meaningBadge.className = "verb-meaning";

    verbBar.append(picker, meaningBadge);
    sheet.parentNode.insertBefore(verbBar, sheet);

    const quiz = typeof window.initTableQuiz === "function" ? window.initTableQuiz({}) : null;

    let verbs;
    try {
      const res = await fetch(repoUrl);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      verbs = await res.json();
    } catch (err) {
      const errBox = document.createElement("div");
      errBox.className = "repo-error";
      errBox.textContent =
        window.location.protocol === "file:"
          ? "Could not load repo/verbs.json directly over file:// due to browser security rules. Start a local server (e.g. python3 -m http.server) in the Arabic folder."
          : `Could not load ${repoUrl}: ${err.message}`;
      sheet.parentNode.insertBefore(errBox, sheet);
      return;
    }

    if (!Array.isArray(verbs) || verbs.length === 0) return;

    verbs.forEach((entry, idx) => {
      const opt = document.createElement("option");
      opt.value = entry.verb;
      opt.textContent = entry.meaning ? `${entry.verb} — ${entry.meaning}` : entry.verb;
      if (idx === 0) opt.selected = true;
      select.appendChild(opt);
    });

    const params = new URLSearchParams(window.location.search);
    const requestedVerb = params.get("verb");
    if (requestedVerb && verbs.some((v) => v.verb === requestedVerb)) {
      select.value = requestedVerb;
    }

    function applyVerb(verbName) {
      const entry = verbs.find((v) => v.verb === verbName) || verbs[0];
      const forms = entry?.tenses?.[tenseKey] || [];
      const baseForm = forms[0] || entry.verb;

      heading.textContent = `${tenseTitle} — ${baseForm}`;
      document.title = `${tenseTitle} — ${baseForm}`;
      meaningBadge.textContent = entry.meaning ? `Meaning: ${entry.meaning}` : `Root: ${entry.verb}`;

      renderTableBody(tbody, forms);
      updateSiblingNavLinks(entry.verb);

      if (quiz) {
        quiz.setPairs(buildPairs(forms));
      }
    }

    select.addEventListener("change", () => {
      applyVerb(select.value);
    });

    applyVerb(select.value);
  };
})();
