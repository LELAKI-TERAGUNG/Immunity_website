(() => {
  "use strict";

  /* =================================
     ANSWER KEY & QUIZ STATE
  ================================= */
  const correctMatches = { 1: "C", 2: "D", 3: "A", 4: "B", 5: "E" };
  const categoryAnswers = {
    card1: "T", card2: "T", card3: "T",
    card4: "B", card5: "B", card6: "B"
  };

  const $ = id => document.getElementById(id);
  const all = selector => [...document.querySelectorAll(selector)];
  const storageKey = "immunity-third-defence-single-quiz-v1";
  const matchArea = $("matching-area");
  const svg = $("connection-lines");
  const leftPoints = all(".left-point");
  const rightPoints = all(".right-point");
  const cards = all(".drag-card");
  const moveButtons = all("[data-move]");
  const destinations = {
    pool: $("card-pool"),
    B: $("drop-B"),
    T: $("drop-T")
  };
  const trialOne = $("trial-one");
  const trialTwo = $("trial-two");

  let connections = {};
  let placements = {};
  let matchHistory = [];
  let selectedLeft = null;
  let selectedCard = null;
  let draggedCard = null;
  let stage = 1;
  let checked = false;
  let transitioning = false;
  let navigating = false;

  const reducedMotion = () =>
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Restore progress within this browser tab. If storage is disabled,
  // the quiz still works normally without requiring a page reload.
  function restoreProgress() {
    try {
      const saved = JSON.parse(sessionStorage.getItem(storageKey) || "null");
      if (!saved) return;

      const used = new Set();

      for (const [left, right] of Object.entries(saved.connections || {})) {
        if (
          Object.hasOwn(correctMatches, left) &&
          /^[A-E]$/.test(right) &&
          !used.has(right)
        ) {
          connections[left] = right;
          used.add(right);
        }
      }

      // Limit each guild to three cards, including after a refresh.
      const counts = { B: 0, T: 0 };

      for (const card of cards) {
        const category = saved.placements?.[card.id];

        if (
          (category === "B" || category === "T") &&
          counts[category] < 3
        ) {
          placements[card.id] = category;
          counts[category]++;
        }
      }

      if (Array.isArray(saved.matchHistory)) {
        matchHistory = saved.matchHistory.slice(-30);
      }

      stage =
        saved.stage === 2 && Object.keys(connections).length === 5
          ? 2
          : 1;

      checked = Boolean(
        saved.checked &&
        Object.keys(connections).length === 5 &&
        Object.keys(placements).length === 6
      );
    } catch (_) {}
  }

  function saveProgress() {
    try {
      sessionStorage.setItem(
        storageKey,
        JSON.stringify({
          connections,
          placements,
          matchHistory,
          stage,
          checked
        })
      );
    } catch (_) {}
  }

  function updateProgress() {
    const total =
      Object.keys(connections).length +
      Object.keys(placements).length;

    $("progress-count").textContent =
      total + " / 11 answers completed";

    $("quiz-progress").value = total;

    $("trial-progress-text").textContent =
      stage === 1 ? "Trial I of II" : "Trial II of II";

    saveProgress();
  }

  /* =================================
     TRIAL I — STRING MATCHING
  ================================= */
  const matchStatus = $("match-status");

  function drawConnections() {
    if (trialOne.hidden) return;

    svg.replaceChildren();

    const area = matchArea.getBoundingClientRect();

    if (!area.width || !area.height) return;

    svg.setAttribute(
      "viewBox",
      "0 0 " + area.width + " " + area.height
    );

    for (const [leftId, rightId] of Object.entries(connections)) {
      const left = leftPoints.find(
        point => point.dataset.id === leftId
      );

      const right = rightPoints.find(
        point => point.dataset.id === rightId
      );

      if (!left || !right) continue;

      const l = left.getBoundingClientRect();
      const r = right.getBoundingClientRect();

      const x1 = l.right - area.left;
      const y1 = l.top + l.height / 2 - area.top;
      const x2 = r.left - area.left;
      const y2 = r.top + r.height / 2 - area.top;
      const mid = (x1 + x2) / 2;

      const path = document.createElementNS(
        "http://www.w3.org/2000/svg",
        "path"
      );

      path.setAttribute(
        "d",
        `M ${x1} ${y1} C ${mid} ${y1}, ${mid} ${y2}, ${x2} ${y2}`
      );

      const type = !checked
        ? "neutral-line"
        : correctMatches[leftId] === rightId
          ? "correct-line"
          : "incorrect-line";

      path.setAttribute("class", "connection-line " + type);
      svg.appendChild(path);
    }
  }

  function updateMatchButtons() {
    for (const point of leftPoints) {
      const id = point.dataset.id;
      const answer = connections[id];
      const connected = Boolean(answer);
      const correct = answer === correctMatches[id];

      point.classList.toggle("selected", selectedLeft === id);
      point.classList.toggle("connected", connected);
      point.classList.toggle(
        "correct-match",
        checked && connected && correct
      );
      point.classList.toggle(
        "incorrect-match",
        checked && connected && !correct
      );

      point.dataset.match = answer ? "→ " + answer : "";
      point.setAttribute(
        "aria-pressed",
        String(selectedLeft === id)
      );
    }

    for (const point of rightPoints) {
      const id = point.dataset.id;
      const left = Object.keys(connections).find(
        key => connections[key] === id
      );
      const connected = Boolean(left);
      const correct = connected && correctMatches[left] === id;

      point.classList.toggle("connected", connected);
      point.classList.toggle(
        "correct-match",
        checked && connected && correct
      );
      point.classList.toggle(
        "incorrect-match",
        checked && connected && !correct
      );

      point.dataset.match = left ? "← " + left : "";
    }

    drawConnections();
  }

  function clearFeedback() {
    checked = false;
    $("result").hidden = true;
    $("result").textContent = "";
    $("finish-actions").hidden = true;

    cards.forEach(card => {
      card.classList.remove("correct", "incorrect");
    });
  }

  leftPoints.forEach(point => {
    point.addEventListener("click", () => {
      selectedLeft = point.dataset.id;
      updateMatchButtons();

      matchStatus.textContent =
        "Clue " + selectedLeft + " selected. Choose its answer.";
    });
  });

  rightPoints.forEach(point => {
    point.addEventListener("click", () => {
      if (!selectedLeft) {
        matchStatus.textContent =
          "Choose a clue on the left first.";
        return;
      }

      // A choice can only be paired with one clue. Undo restores the previous state.
      matchHistory.push({ ...connections });

      if (matchHistory.length > 30) {
        matchHistory.shift();
      }

      const right = point.dataset.id;

      for (const left of Object.keys(connections)) {
        if (connections[left] === right) {
          delete connections[left];
        }
      }

      connections[selectedLeft] = right;

      matchStatus.textContent =
        "Clue " + selectedLeft + " connected to answer " + right + ".";

      selectedLeft = null;

      clearFeedback();
      updateMatchButtons();
      updateProgress();
    });
  });

  $("undo-match").addEventListener("click", () => {
    if (!matchHistory.length) {
      matchStatus.textContent = "There are no connections to undo.";
      return;
    }

    connections = matchHistory.pop();
    selectedLeft = null;

    clearFeedback();
    updateMatchButtons();
    updateProgress();

    matchStatus.textContent = "Last connection undone.";
  });

  window.addEventListener("resize", drawConnections);

  if (document.fonts) {
    document.fonts.ready.then(drawConnections);
  }

  if ("ResizeObserver" in window) {
    new ResizeObserver(drawConnections).observe(matchArea);
  }

  /* =================================
     TRIAL II — LYMPHOCYTE SORTING
  ================================= */
  const sortStatus = $("sort-status");

  function selectCard(card) {
    selectedCard = card;

    cards.forEach(item => {
      const active = item === card;
      item.classList.toggle("card-picked", active);
      item.setAttribute("aria-pressed", String(active));
    });

    moveButtons.forEach(button => {
      button.disabled = !card;
    });

    sortStatus.textContent = card
      ? "Scroll selected. Choose its destination."
      : "Select a scroll to move it, or drag it directly.";
  }

  function updateCardCounts() {
    const countB =
      destinations.B.querySelectorAll(".drag-card").length;

    const countT =
      destinations.T.querySelectorAll(".drag-card").length;

    const countPool =
      destinations.pool.querySelectorAll(".drag-card").length;

    $("count-B").textContent = countB + " / 3 cards";
    $("count-T").textContent = countT + " / 3 cards";
    $("pool-count").textContent = countPool + " cards";

    destinations.B.classList.toggle("has-cards", countB > 0);
    destinations.T.classList.toggle("has-cards", countT > 0);

    updateProgress();
  }

  function moveCard(card, category) {
    if (
      !cards.includes(card) ||
      !Object.hasOwn(destinations, category)
    ) {
      return;
    }

    const zone = destinations[category];

    if (card.parentElement === zone) {
      selectCard(null);
      return;
    }

    if (
      category !== "pool" &&
      zone.querySelectorAll(".drag-card").length >= 3
    ) {
      sortStatus.textContent =
        "This guild already has three cards. Move one out first.";
      return;
    }

    zone.appendChild(card);

    if (category === "pool") {
      delete placements[card.id];
    } else {
      placements[card.id] = category;
    }

    clearFeedback();
    updateMatchButtons();
    selectCard(null);
    updateCardCounts();

    sortStatus.textContent =
      category === "pool"
        ? "Scroll returned."
        : "Scroll moved to the " + category + " lymphocyte guild.";
  }

  cards.forEach(card => {
    // Clicking a card allows touch and keyboard users to sort it.
    card.addEventListener("click", () => {
      selectCard(selectedCard === card ? null : card);
    });

    // Desktop drag-and-drop.
    card.addEventListener("dragstart", event => {
      draggedCard = card;

      event.dataTransfer.setData("text/plain", card.id);
      event.dataTransfer.effectAllowed = "move";

      card.classList.add("dragging");
      selectCard(null);
    });

    card.addEventListener("dragend", () => {
      card.classList.remove("dragging");

      Object.values(destinations).forEach(zone => {
        zone.classList.remove("drag-over");
      });

      draggedCard = null;
    });
  });

  moveButtons.forEach(button => {
    button.addEventListener("click", () => {
      if (selectedCard) {
        moveCard(selectedCard, button.dataset.move);
      }
    });
  });

  for (const [category, zone] of Object.entries(destinations)) {
    zone.addEventListener("dragover", event => {
      event.preventDefault();
      zone.classList.add("drag-over");
      event.dataTransfer.dropEffect = "move";
    });

    zone.addEventListener("dragleave", event => {
      if (!zone.contains(event.relatedTarget)) {
        zone.classList.remove("drag-over");
      }
    });

    zone.addEventListener("drop", event => {
      event.preventDefault();
      zone.classList.remove("drag-over");

      const id = event.dataTransfer.getData("text/plain");
      const card =
        cards.find(item => item.id === id) || draggedCard;

      moveCard(card, category);
    });

    // On tablets, students can also tap a card, then tap an empty area.
    zone.addEventListener("click", event => {
      if (
        selectedCard &&
        !event.target.closest(".drag-card")
      ) {
        moveCard(selectedCard, category);
      }
    });
  }

  /* =================================
     CINEMATIC TRIAL TRANSITIONS
  ================================= */
  function showStage(target, animate = true) {
    if (transitioning || (target === stage && animate)) {
      return;
    }

    const oldScreen = stage === 1 ? trialOne : trialTwo;
    const newScreen = target === 1 ? trialOne : trialTwo;

    const reveal = () => {
      oldScreen.classList.remove("trial-leave", "trial-enter");
      oldScreen.hidden = oldScreen !== newScreen;
      newScreen.hidden = false;

      stage = target;

      if (target === 1) {
        trialTwo.hidden = true;
      } else {
        trialOne.hidden = true;
      }

      if (animate && !reducedMotion()) {
        newScreen.classList.remove("trial-enter");

        // Start a fresh animation when this screen becomes visible again.
        void newScreen.offsetWidth;

        newScreen.classList.add("trial-enter");
      }

      updateProgress();
      updateMatchButtons();
      transitioning = false;

      if (animate) {
        window.scrollTo({ top: 0, behavior: "instant" });

        $(target === 1 ? "part-a-title" : "part-b-title")
          .focus({ preventScroll: true });
      }

      requestAnimationFrame(drawConnections);
    };

    if (animate && !reducedMotion()) {
      transitioning = true;
      oldScreen.classList.remove("trial-enter");
      oldScreen.classList.add("trial-leave");
      window.setTimeout(reveal, 260);
    } else {
      reveal();
    }
  }

  $("next-trial").addEventListener("click", () => {
    if (Object.keys(connections).length !== 5) {
      matchStatus.textContent =
        "Complete all five connections before moving to Trial II.";

      matchStatus.scrollIntoView({
        block: "nearest",
        behavior: "smooth"
      });

      return;
    }

    showStage(2);
  });

  $("back-trial").addEventListener("click", () => {
    showStage(1);
  });

  /* =================================
     CHECK BOTH TRIALS — 11 MARKS
  ================================= */
  function checkAnswers(scroll = true) {
    const result = $("result");

    if (Object.keys(connections).length !== 5) {
      sortStatus.textContent =
        "Complete all five connections in Trial I first.";
      return;
    }

    if (Object.keys(placements).length !== 6) {
      sortStatus.textContent =
        "Place all six scrolls before checking your answers.";
      return;
    }

    const marksA = Object.entries(correctMatches).filter(
      ([id, answer]) => connections[id] === answer
    ).length;

    let marksB = 0;

    cards.forEach(card => {
      const correct =
        placements[card.id] === categoryAnswers[card.id];

      card.classList.toggle("correct", correct);
      card.classList.toggle("incorrect", !correct);

      if (correct) {
        marksB++;
      }
    });

    const score = marksA + marksB;

    const message =
      score === 11
        ? "Excellent! Quest completed perfectly!"
        : score >= 8
          ? "Well done, adventurer!"
          : score >= 5
            ? "Good effort! Review your guild records."
            : "Keep training, adventurer. Try again!";

    checked = true;

    updateMatchButtons();
    selectCard(null);

    result.innerHTML = `
      <h2>${message}</h2>
      <p>Trial I: ${marksA}/5 &nbsp; · &nbsp; Trial II: ${marksB}/6</p>
      <strong>Your Score: ${score}/11</strong>
      <p>${Math.round(score / 11 * 100)}%</p>
      <small>Green = correct · Red = incorrect. Return to Trial I to review your matches.</small>
    `;

    result.hidden = false;
    $("finish-actions").hidden = false;

    saveProgress();

    if (scroll) {
      result.scrollIntoView({
        block: "center",
        behavior: reducedMotion() ? "instant" : "smooth"
      });
    }
  }

  $("submit-btn").addEventListener("click", () => {
    checkAnswers();
  });

  /* =================================
     RESET BOTH TRIALS
  ================================= */
  function resetQuest() {
    if (transitioning) return;

    connections = {};
    placements = {};
    matchHistory = [];
    selectedLeft = null;

    clearFeedback();
    selectCard(null);

    cards.forEach(card => {
      destinations.pool.appendChild(card);
      card.classList.remove("dragging");
    });

    matchStatus.textContent =
      "Select a clue on the left to begin.";

    updateMatchButtons();
    updateCardCounts();

    if (stage === 2) {
      showStage(1);
    } else {
      window.scrollTo({
        top: 0,
        behavior: reducedMotion() ? "instant" : "smooth"
      });
    }
  }

  $("reset-btn").addEventListener("click", resetQuest);
  $("reset-part-two").addEventListener("click", resetQuest);

  /* =================================
     MAIN WEBSITE: CLICK SOUND & LINKS
  ================================= */
  // Use the same sound preference as the main immunity website.
  // A short generated sound means no extra audio file is required.
  const soundButton = document.querySelector(".sound-toggle");
  let soundOn = true;
  let audioContext;

  try {
    soundOn = localStorage.getItem("immunity-sound") !== "off";
  } catch (_) {}

  function updateSound() {
    soundButton.textContent = soundOn ? "Sound: on" : "Sound: off";
    soundButton.setAttribute("aria-pressed", String(soundOn));
  }

  function playClick() {
    if (!soundOn) return;

    try {
      const Context =
        window.AudioContext || window.webkitAudioContext;

      if (!Context) return;

      audioContext ||= new Context();
      audioContext.resume().catch(() => {});

      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      const start = audioContext.currentTime;

      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(650, start);
      oscillator.frequency.exponentialRampToValueAtTime(
        340,
        start + 0.07
      );

      gain.gain.setValueAtTime(0.075, start);
      gain.gain.exponentialRampToValueAtTime(
        0.001,
        start + 0.09
      );

      oscillator.connect(gain);
      gain.connect(audioContext.destination);
      oscillator.start(start);
      oscillator.stop(start + 0.1);
    } catch (_) {}
  }

  document.addEventListener("click", event => {
    const control = event.target.closest(
      "button:not([disabled]), a[href]"
    );

    if (!control || event.defaultPrevented) return;

    if (control === soundButton) {
      soundOn = !soundOn;

      try {
        localStorage.setItem(
          "immunity-sound",
          soundOn ? "on" : "off"
        );
      } catch (_) {}

      updateSound();
    }

    playClick();

    // Only ordinary clicks on local HTML links get the outgoing effect.
    if (
      control.tagName !== "A" ||
      event.button !== 0 ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      event.altKey ||
      (control.target && control.target !== "_self")
    ) {
      return;
    }

    if (
      !/^(?:\.\/)?[\w-]+\.html(?:[?#].*)?$/.test(
        control.getAttribute("href")
      )
    ) {
      return;
    }

    event.preventDefault();

    if (navigating) return;
    navigating = true;

    if (!reducedMotion()) {
      document.querySelector("main").classList.add("site-leave");
    }

    window.setTimeout(() => {
      window.location.href = control.href;
    }, reducedMotion() ? 0 : 260);
  });

  window.addEventListener("pageshow", () => {
    navigating = false;
    document.querySelector("main").classList.remove("site-leave");
  });

  /* =================================
     INITIALISE
  ================================= */
  restoreProgress();

  for (const card of cards) {
    if (placements[card.id]) {
      destinations[placements[card.id]].appendChild(card);
    }
  }

  updateSound();
  showStage(stage, false);
  updateCardCounts();

  if (checked) {
    checkAnswers(false);
  }
})();