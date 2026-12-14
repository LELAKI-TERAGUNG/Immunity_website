/* First Line of Defence: three-stage quiz, no external libraries. */
(() => {
  "use strict";
  if (!document.body.classList.contains("first-quiz-page")) return;
  const $ = (id) => document.getElementById(id);
  const motion = matchMedia("(prefers-reduced-motion: reduce)");

  // Questions 1–7 and their original answer statements are preserved.
  const mcq = {
    q1: [
      ["A", "To destroy pathogens that have entered the bloodstream."],
      ["B", "To prevent pathogens from entering the human body."],
      ["C", "To produce antibodies against specific pathogens."],
      ["D", "To destroy infected body cells."],
    ],
    q2: [
      ["A", "Hydrochloric acid"],
      ["B", "Haemoglobin"],
      ["C", "Lysozyme"],
      ["D", "Antibody"],
    ],
  };
  const functions = [
    ["A", "Traps dust particles and microorganisms."],
    ["B", "Kills bacteria by breaking down their cell walls."],
    [
      "C",
      "Acts as a physical barrier that prevents pathogens from entering the body.",
    ],
    [
      "D",
      "Moves mucus containing trapped microorganisms away from the respiratory tract.",
    ],
    ["E", "Creates an acidic condition that kills many microorganisms."],
    // Distractors: these do not match any of the five structures.
    ["F", "Produces antibodies that bind to specific antigens."],
    ["G", "Engulfs and digests pathogens by phagocytosis."],
  ];
  const terms = [
    ["q3", "Skin"],
    ["q4", "Mucus"],
    ["q5", "Cilia"],
    ["q6", "Lysozyme in tears and saliva"],
    ["q7", "Hydrochloric acid in the stomach"],
  ];
  const key = { q1: "B", q2: "C", q3: "C", q4: "A", q5: "D", q6: "B", q7: "E" };
  const answerText = new Map(functions);

  // Essay: one mark for each distinct idea. Each inner regular expression
  // is a synonym group; all groups in one point must match. This is a
  // heuristic, not semantic understanding: teacher review is recommended.

  // =========================================
  // QUESTION 8 — IMPROVED MARKING SCHEME
  // =========================================

  const rubric = [
    // P1 — Damaged skin

    {
      description: "P1: The skin's physical barrier is damaged.",

      patterns: [
        /\bskin\b/i,

        /\b(damag\w*|cut\w*|broken|break\w*|impair\w*|injur\w*|wound\w*|opening|disrupt\w*|breach\w*)\b/i,
      ],
    },

    // P2 — Entry of pathogens
    // Accepts both virus and viruses

    {
      description: "P2: Pathogens can enter the body through the wound.",

      patterns: [
        /\b(pathogens?|bacteria|bacterium|virus(?:es)?|microorganisms?|microbes?|germs?)\b/i,

        /\b(enter\w*|entry|penetrat\w*|invad\w*|invasion|gain\s+access|gain\s+entry)\b/i,
      ],
    },

    // P3 — Blood clotting mechanism

    {
      description: "P3: The blood clotting mechanism occurs.",

      patterns: [
        /\b(blood\s+clotting|clotting\s+of\s+(?:the\s+)?blood|coagulation|blood\s+clots?|clot\s+formation|formation\s+of\s+(?:a\s+)?clot|clots?\s+forms?|clots?\s+(?:is|are)\s+formed)\b/i,
      ],
    },

    // P4 — Function of blood clotting
    // Either function is accepted

    {
      description:
        "P4: A blood clot seals the wound OR prevents further entry of pathogens.",

      // Establish blood clotting context

      patterns: [/\b(clots?|clotting|scabs?|coagulation)\b/i],

      alternatives: [
        // OPTION A — Seals the wound

        [
          /\b(seal\w*|clos\w*|cover\w*|block\w*|plug\w*)\b/i,

          /\b(wounds?|cuts?|openings?|injur\w*|gaps?)\b/i,
        ],

        // OPTION B — Prevents pathogen entry

        [
          /\b(prevent\w*|stop\w*|block\w*|inhibit\w*|avoid\w*|keep\w*)\b/i,

          /\b(pathogens?|bacteria|bacterium|virus(?:es)?|microorganisms?|microbes?|germs?)\b/i,

          /\b(enter\w*|entry|penetrat\w*|invad\w*|invasion|gain\s+access|gain\s+entry)\b/i,
        ],
      ],
    },
  ];

  // Limit keyword matches to neighbouring sentences for each concept, so
  // unrelated words scattered through a long answer are less likely to score.

  // =========================================
  // CHECK ESSAY KEYWORDS
  // =========================================

  // =========================================
  // IMPROVED ESSAY KEYWORD CHECKING
  // =========================================

  function essayMarks(text) {
    // Ignore capitalisation and extra spaces

    const sentences = text
      .toLowerCase()
      .replace(/[’‘]/g, "'")
      .split(/[.!?;\n]+/)
      .map((sentence) => sentence.replace(/\s+/g, " ").trim())
      .filter(Boolean);

    // Read neighbouring sentences together

    const windows = sentences.flatMap((sentence, index) => [
      sentence,

      `${sentence} ${sentences[index + 1] || ""}`,
    ]);

    return rubric.map((point, index) => {
      // =================================
      // P4 — ACCEPT EITHER FUNCTION
      // =================================

      if (index === 3) {
        return sentences.some((sentence, i) => {
          // Include the previous sentence
          // to understand references such
          // as "it", "its" and "then".

          const context = `${sentences[i - 1] || ""} ${sentence}`;

          const hasClottingContext = point.patterns.every((pattern) =>
            pattern.test(context),
          );

          // Accept either sealing the wound
          // OR preventing pathogen entry.

          const hasCorrectFunction = point.alternatives.some((group) =>
            group.every((pattern) => pattern.test(sentence)),
          );

          return hasClottingContext && hasCorrectFunction;
        });
      }

      // =================================
      // P2 — ACTUAL PATHOGEN ENTRY
      // =================================

      if (index === 1) {
        return sentences.some((sentence) => {
          // Avoid confusing pathogen entry
          // with prevention of pathogen entry.

          const part = sentence.split(
            /\b(prevent\w*|stop\w*|block\w*|inhibit\w*|avoid\w*|keep\w*)\b/i,
          )[0];

          return point.patterns.every((pattern) => pattern.test(part));
        });
      }

      // =================================
      // P1 AND P3 — NORMAL MARKING
      // =================================

      return windows.some((part) =>
        point.patterns.every((pattern) => pattern.test(part)),
      );
    });
  }

  const mcqAnswers = new Map();
  const placements = new Map(); // slot ID -> one answer letter; no duplicates.
  const stages = [...document.querySelectorAll("[data-stage]")];
  const bank = $("answerBank");
  const panel = document.querySelector(".bank-panel");
  const essay = $("essayAnswer");
  const result = $("resultPanel");
  let stage = 0,
    unlocked = 0,
    selected = null,
    graded = false;

  function span(className, text) {
    const el = document.createElement("span");
    el.className = className;
    el.textContent = text;
    return el;
  }
  function answerContent(el, letter, text, grip = true) {
    el.append(span("choice-tag", letter), span("choice-text", text));
    if (grip) {
      const handle = span("drag-grip", "⠿");
      handle.setAttribute("aria-hidden", "true");
      handle.title = "Drag answer";
      el.append(handle);
    }
  }

  // Build MCQ radio buttons: a single selection per question.
  for (const [id, choices] of Object.entries(mcq)) {
    for (const [letter, text] of choices) {
      const option = document.createElement("label");
      option.className = "mcq-option";
      const radio = document.createElement("input");
      radio.type = "radio";
      radio.name = id;
      radio.value = letter;
      option.append(radio);
      answerContent(option, letter, text, false);
      radio.addEventListener("change", () => {
        mcqAnswers.set(id, letter);
        clearGrade();
        notify();
        render();
      });
      $(id + "Options").append(option);
    }
  }

  // Build all seven matching choices and five blanks once.
  for (const [letter, text] of functions) {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "answer-card";
    card.dataset.answerId = letter;
    answerContent(card, letter, text);
    bank.append(card);
  }
  terms.forEach(([id, text], i) => {
    const row = document.createElement("article");
    row.className = "question-card match-item";
    const term = document.createElement("div");
    term.className = "match-term";
    term.append(span("", String(i + 3)), document.createTextNode(text));
    const slot = document.createElement("button");
    slot.type = "button";
    slot.className = "drop-slot";
    slot.dataset.slot = id;
    slot.dataset.label = `Question ${i + 3}: ${text}`;
    row.append(term, slot);
    $("matchList").append(row);
  });
  const cards = [...bank.querySelectorAll(".answer-card")];
  const slots = [...document.querySelectorAll(".drop-slot")];
  function locationOf(letter) {
    for (const [id, answer] of placements) if (answer === letter) return id;
    return null;
  }
  function notify(message = "") {
    $("quizNotice").textContent = message;
  }
  function clearGrade() {
    graded = false;
    result.hidden = true;
  }
  function select(letter) {
    selected = selected === letter ? null : letter;
    notify();
    render();
  }
  function place(letter, slot) {
    if (!answerText.has(letter) || !slots.includes(slot)) return;
    const id = slot.dataset.slot,
      old = locationOf(letter);
    if (old !== id) {
      if (old) placements.delete(old);
      placements.set(id, letter); // displaced answer is automatically returned.
      clearGrade();
    }
    selected = null;
    notify();
    render();
  }
  function returnToBank(letter) {
    const id = locationOf(letter);
    if (id) {
      placements.delete(id);
      clearGrade();
    }
    selected = null;
    notify();
    render();
  }

  // Render selections and progress. No marking feedback until submission.
  function render() {
    for (const [id] of Object.entries(mcq)) {
      for (const radio of $(id + "Options").querySelectorAll("input")) {
        const label = radio.closest("label");
        radio.checked = mcqAnswers.get(id) === radio.value;
        label.classList.toggle("is-selected", radio.checked);
        label.classList.toggle(
          "correct",
          graded && radio.checked && radio.value === key[id],
        );
        label.classList.toggle(
          "incorrect",
          graded && radio.checked && radio.value !== key[id],
        );
      }
      const feedback = $(id + "Feedback");
      feedback.hidden = !graded;
      feedback.textContent = graded
        ? mcqAnswers.get(id) === key[id]
          ? "✓ Correct · 1/1"
          : `✗ Incorrect · 0/1 · Correct answer: ${key[id]}`
        : "";
    }
    for (const card of cards) {
      const letter = card.dataset.answerId;
      const used = Boolean(locationOf(letter));
      card.classList.toggle("used", used);
      card.classList.toggle("is-selected", selected === letter);
      card.setAttribute("aria-pressed", String(selected === letter));
      card.setAttribute(
        "aria-label",
        `${letter}. ${answerText.get(letter)}${used ? " (in use)" : ""}`,
      );
    }
    for (const slot of slots) {
      const id = slot.dataset.slot,
        letter = placements.get(id);
      slot.replaceChildren();
      slot.classList.toggle("filled", Boolean(letter));
      slot.classList.toggle(
        "is-selected",
        Boolean(letter && selected === letter),
      );
      slot.classList.toggle("correct", graded && letter === key[id]);
      slot.classList.toggle("incorrect", graded && letter !== key[id]);
      if (letter) {
        const content = span("placed-answer", "");
        answerContent(content, letter, answerText.get(letter));
        slot.append(content);
      } else slot.append(span("placeholder", "Drop answer here"));
      if (graded) {
        const mark = span("grade-mark", letter === key[id] ? "✓" : "✗");
        mark.setAttribute(
          "aria-label",
          letter === key[id] ? "Correct" : "Incorrect",
        );
        slot.append(mark);
      }
      slot.setAttribute(
        "aria-label",
        `${slot.dataset.label}: ${letter ? answerText.get(letter) : "empty"}${graded ? (letter === key[id] ? ", correct" : ", incorrect") : ""}`,
      );
      slot.setAttribute(
        "aria-pressed",
        String(Boolean(letter && selected === letter)),
      );
    }
    const wordCount = essay.value.trim().split(/\s+/).filter(Boolean).length;
    const count = mcqAnswers.size + placements.size + Number(wordCount > 0);
    $("bankCount").textContent = functions.length - placements.size;
    $("selectionText").textContent = selected
      ? `Selected: ${selected}`
      : "No answer selected";
    $("returnSelected").disabled = !selected || !locationOf(selected);
    $("wordCount").textContent =
      `${wordCount} ${wordCount === 1 ? "word" : "words"}`;
    $("progressText").textContent = `${count}/8 questions completed`;
    $("progressBar").style.width = `${(count / 8) * 100}%`;
    document
      .querySelector(".progress-track")
      .setAttribute("aria-valuenow", count);
  }

  // Stage navigation: require each stage to be completed before advancing.
  // Back navigation preserves every answer. No correctness feedback until final submit.
  function showStage(index, scroll = true) {
    if (index < 0 || index > unlocked) return;
    stage = index;
    selected = null;
    notify();
    stages.forEach((el, i) => {
      el.hidden = i !== index;
      el.classList.remove("stage-reveal");
    });
    const current = stages[index];
    // Animate opacity only, to preserve the matching bank's sticky positioning.
    void current.offsetWidth;
    current.classList.add("stage-reveal");
    $("stageText").textContent = `Stage ${index + 1} of 3`;
    result.hidden = !graded || index !== 2;
    render();
    if (scroll) {
      current.querySelector("h2").focus({ preventScroll: true });
      document.querySelector(".progress-row").scrollIntoView({
        block: "start",
        behavior: "instant",
      });
    }
  }
  document
    .querySelectorAll("[data-go]")
    .forEach((button) =>
      button.addEventListener("click", () =>
        showStage(Number(button.dataset.go)),
      ),
    );
  document.querySelectorAll("[data-next]").forEach((button) =>
    button.addEventListener("click", () => {
      const next = Number(button.dataset.next);
      if (next === 1 && mcqAnswers.size !== 2) {
        notify(
          "Choose an answer for both objective questions before continuing.",
        );
        document
          .querySelector(".mcq-card input:not(:checked)")
          ?.focus({ preventScroll: true });
        return;
      }
      if (next === 2 && placements.size !== 5) {
        notify("Fill all five matching spaces before continuing.");
        return;
      }
      unlocked = Math.max(unlocked, next);
      showStage(next);
    }),
  );
  essay.addEventListener("input", () => {
    clearGrade();
    notify();
    render();
  });

  // Click/tap and keyboard alternatives to dragging.
  bank.addEventListener("click", (event) => {
    const card = event.target.closest(".answer-card");
    if (card) select(card.dataset.answerId);
  });
  $("returnSelected").addEventListener("click", () => {
    if (selected) returnToBank(selected);
  });
  slots.forEach((slot) => {
    slot.addEventListener("click", () => {
      const letter = placements.get(slot.dataset.slot);
      if (selected && selected !== letter) place(selected, slot);
      else if (letter) select(letter);
      else notify("Select an answer from the answer bank first.");
    });
    slot.addEventListener("keydown", (event) => {
      if (event.key === "Delete" || event.key === "Backspace") {
        event.preventDefault();
        const letter = placements.get(slot.dataset.slot);
        if (letter) returnToBank(letter);
      }
    });
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && stage === 1) {
      selected = null;
      notify();
      render();
    }
  });

  // Pointer drag-and-drop supports mouse, touch and pen. On a touchscreen,
  // drag the grip (⠿) or use tap-to-select; swiping elsewhere scrolls normally.
  let drag = null,
    autoFrame = 0,
    suppressClickUntil = 0;
  function findTarget(x, y) {
    const el = document.elementFromPoint(x, y);
    return el?.closest(".drop-slot") || el?.closest(".bank-panel") || null;
  }
  function clearHighlight() {
    panel.classList.remove("drag-over");
    slots.forEach((el) => el.classList.remove("drag-over"));
  }
  function moveGhost() {
    if (!drag?.ghost) return;
    drag.ghost.style.transform = `translate(${drag.x + 12}px, ${drag.y + 12}px)`;
    clearHighlight();
    findTarget(drag.x, drag.y)?.classList.add("drag-over");
  }
  function autoScroll() {
    if (!drag?.ghost) return;
    const edge = 65;
    const speed =
      drag.y < edge
        ? -Math.ceil((edge - drag.y) / 4)
        : drag.y > innerHeight - edge
          ? Math.ceil((drag.y - innerHeight + edge) / 4)
          : 0;
    if (speed) {
      window.scrollBy({ top: speed, behavior: "instant" });
      moveGhost();
    }
    autoFrame = requestAnimationFrame(autoScroll);
  }
  document.addEventListener("pointerdown", (event) => {
    if (stage !== 1 || drag || event.button !== 0 || !event.isPrimary) return;
    const card = event.target.closest(".answer-card"),
      slot = event.target.closest(".drop-slot");
    const letter =
      card?.dataset.answerId || (slot && placements.get(slot.dataset.slot));
    if (
      !letter ||
      (event.pointerType === "touch" && !event.target.closest(".drag-grip"))
    )
      return;
    drag = {
      letter,
      source: card || slot,
      pointer: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      x: event.clientX,
      y: event.clientY,
      ghost: null,
    };
  });
  window.addEventListener(
    "pointermove",
    (event) => {
      if (!drag || event.pointerId !== drag.pointer) return;
      drag.x = event.clientX;
      drag.y = event.clientY;
      if (
        !drag.ghost &&
        Math.hypot(drag.x - drag.startX, drag.y - drag.startY) > 7
      ) {
        const ghost = document.createElement("div");
        ghost.className = "drag-ghost";
        ghost.setAttribute("aria-hidden", "true");
        answerContent(ghost, drag.letter, answerText.get(drag.letter), false);
        document.body.append(ghost);
        drag.ghost = ghost;
        drag.source.classList.add("dragging");
        try {
          drag.source.setPointerCapture(event.pointerId);
        } catch (_) {}
        autoFrame = requestAnimationFrame(autoScroll);
      }
      if (drag.ghost) {
        event.preventDefault();
        moveGhost();
      }
    },
    { passive: false },
  );
  function finishDrag(event, cancelled = false) {
    if (!drag || event.pointerId !== drag.pointer) return;
    const current = drag;
    drag = null;
    cancelAnimationFrame(autoFrame);
    clearHighlight();
    if (!current.ghost) return;
    suppressClickUntil = performance.now() + 300;
    current.ghost.remove();
    current.source.classList.remove("dragging");
    try {
      current.source.releasePointerCapture(event.pointerId);
    } catch (_) {}
    if (cancelled) return;
    const target = findTarget(event.clientX, event.clientY);
    if (target === panel) returnToBank(current.letter);
    else if (target) place(current.letter, target);
  }
  window.addEventListener("pointerup", (event) => finishDrag(event));
  window.addEventListener("pointercancel", (event) => finishDrag(event, true));
  window.addEventListener(
    "click",
    (event) => {
      if (performance.now() < suppressClickUntil && event.detail !== 0) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    },
    true,
  );

  // Final submission: 2 objective + 5 matching + 4 essay = 11 marks.
  $("submitBtn").addEventListener("click", () => {
    if (mcqAnswers.size !== 2) {
      showStage(0);
      notify("Please complete both objective questions.");
      return;
    }
    if (placements.size !== 5) {
      showStage(1);
      notify("Please complete all five matching questions.");
      return;
    }
    if (!essay.value.trim()) {
      notify("Write your short essay before submitting.");
      essay.focus();
      return;
    }
    graded = true;
    selected = null;
    const a = ["q1", "q2"].filter(
      (id) => mcqAnswers.get(id) === key[id],
    ).length;
    const b = terms.filter(([id]) => placements.get(id) === key[id]).length;
    const matches = essayMarks(essay.value);
    const c = matches.filter(Boolean).length,
      total = a + b + c;
    $("scoreText").textContent = `YOUR SCORE: ${total}/11`;
    $("scorePercent").textContent = `${Math.round((total / 11) * 100)}%`;
    $("performanceText").textContent =
      total >= 10
        ? "Excellent!"
        : total >= 8
          ? "Good Job!"
          : total >= 6
            ? "Keep Practising!"
            : "Don’t Give Up!";
    $("sectionScores").replaceChildren();
    [
      ["Easy · Section A", a, 2],
      ["Medium · Section B", b, 5],
      ["Hard · Section C", c, 4],
    ].forEach(([label, mark, max]) => {
      const card = document.createElement("div");
      card.className = "section-score";
      const value = document.createElement("strong");
      value.textContent = `${mark}/${max}`;
      card.append(span("", label), value);
      $("sectionScores").append(card);
    });
    $("rubricResults").replaceChildren();
    rubric.forEach((point, i) => {
      const row = document.createElement("div");
      row.className = `rubric-item${matches[i] ? " matched" : ""}`;
      const mark = document.createElement("strong");
      mark.textContent = matches[i] ? "✓ 1/1" : "✗ 0/1";
      row.append(mark, span("", point.description));
      $("rubricResults").append(row);
    });
    result.hidden = false;
    notify("Mission completed. Review your results below.");
    render();
    result.scrollIntoView({
      block: "start",
      behavior: motion.matches ? "instant" : "smooth",
    });
  });

  // Reset every stage, selection, clue and result.
  $("resetBtn").addEventListener("click", () => {
    mcqAnswers.clear();
    placements.clear();
    essay.value = "";
    selected = null;
    clearGrade();
    unlocked = 0;
    document.querySelectorAll("details").forEach((el) => {
      el.open = false;
    });
    $("scoreText").textContent = "YOUR SCORE: 0/11";
    $("scorePercent").textContent = "";
    $("performanceText").textContent = "";
    $("sectionScores").replaceChildren();
    $("rubricResults").replaceChildren();
    showStage(0);
    notify("Quiz reset. Ready for another attempt!");
  });

  const arrival = $("quizArrival");
  arrival.addEventListener("animationend", (event) => {
    if (event.target === arrival) arrival.remove();
  });
  setTimeout(() => arrival.remove(), 1800); // fallback; never leave an overlay behind.
  showStage(0, false);
})();
