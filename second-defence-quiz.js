(() => {
  "use strict";

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const storageKey = "second-defence-quiz-progress-v1";

  const firstStage = $("#stage-one");
  const secondStage = $("#stage-two");

  let stage = 1;
  let locked = false;
  let submitted = false;

  const reduceMotion = () =>
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function saveProgress() {
    try {
      const answers = {};

      $$("#second-line-quiz input[type=radio]").forEach(input => {
        if (input.checked) answers[input.name] = input.value;
      });

      const blanks = $$(".blank-input").map(input => input.value);

      sessionStorage.setItem(storageKey, JSON.stringify({
        answers,
        blanks,
        stage,
        submitted
      }));
    } catch (_) {
      // The quiz still works if browser storage is unavailable.
    }
  }

  function updateProgress() {
    const answeredRadioQuestions =
      $$("#second-line-quiz .question-card[data-tf]")
        .filter(card => $("input[type=radio]:checked", card))
        .length;

    const answeredBlanks =
      $$(".blank-input").filter(input => input.value.trim()).length;

    const total = answeredRadioQuestions + answeredBlanks;

    $("#progress-label").textContent = total + " / 13 answers";
    $("#quest-progress").value = total;
    $("#stage-label").textContent =
      stage === 1 ? "STAGE 1 OF 2" : "STAGE 2 OF 2";

    saveProgress();
  }

  function changeStage(nextStage) {
    if (locked || nextStage === stage) return;

    if (nextStage === 2) {
      const answered =
        $$("#stage-one input[type=radio]:checked").length;

      if (answered !== 4) {
        $("#stage-one-message").textContent =
          "Choose TRUE or FALSE for all four scenes before continuing.";
        $("#stage-one-message").className = "feedback incorrect";
        return;
      }
    }

    const oldPanel = stage === 1 ? firstStage : secondStage;
    const newPanel = nextStage === 1 ? firstStage : secondStage;

    function revealNextStage() {
      oldPanel.hidden = true;
      oldPanel.classList.remove("stage-leave");

      newPanel.hidden = false;
      newPanel.classList.remove("stage-enter");

      stage = nextStage;
      updateProgress();

      if (!reduceMotion()) {
        void newPanel.offsetWidth;
        newPanel.classList.add("stage-enter");
      }

      window.scrollTo({
        top: 0,
        behavior: reduceMotion() ? "auto" : "smooth"
      });

      const heading = nextStage === 1
        ? $("#stage-one-title")
        : $("#stage-two-title");

      heading.focus({ preventScroll: true });
      locked = false;
    }

    if (reduceMotion()) {
      revealNextStage();
    } else {
      locked = true;
      oldPanel.classList.add("stage-leave");
      window.setTimeout(revealNextStage, 240);
    }
  }

  function normalizeAnswer(value) {
    return value
      .trim()
      .toLocaleLowerCase()
      .replace(/[’‘]/g, "'")
      .replace(/[.,!?;:]/g, "")
      .replace(/\s+/g, " ");
  }

  function checkQuiz() {
    let score = 0;
    let total = 0;
    let unanswered = 0;

    // Stage 1: four picture-based True or False questions.
    $$("#second-line-quiz .question-card[data-tf]").forEach(card => {
      total++;

      const selected = $('input[type="radio"]:checked', card);
      const feedback = $(".feedback", card);

      if (!selected) {
        unanswered++;
        feedback.className = "feedback incorrect";
        feedback.textContent = "Choose TRUE or FALSE.";
        return;
      }

      if (selected.value === card.dataset.tf) {
        score++;
        feedback.className = "feedback correct";
        feedback.textContent = "CORRECT! " + card.dataset.exp;
      } else {
        feedback.className = "feedback incorrect";
        feedback.textContent = "TRY AGAIN. " + card.dataset.exp;
      }
    });

    // Stage 2: fill-in-the-blank questions.
    for (let questionNumber = 1; questionNumber <= 4; questionNumber++) {
      const feedback = $("#fib-fb-" + questionNumber);
      const card = feedback.closest(".question-card");
      const inputs = $$(".blank-input", card);
      let allCorrect = true;
      const missed = [];

      inputs.forEach((input, index) => {
        total++;

        const acceptedAnswers = input.dataset.answers
          .split(",")
          .map(normalizeAnswer);

        const answer = normalizeAnswer(input.value);

        if (!answer) unanswered++;

        if (acceptedAnswers.includes(answer)) {
          score++;
          input.classList.add("answer-correct");
          input.classList.remove("answer-incorrect");
        } else {
          allCorrect = false;
          input.classList.add("answer-incorrect");
          input.classList.remove("answer-correct");

          const label = String.fromCharCode(97 + index);
          missed.push("(" + label + ") " + acceptedAnswers.join(" / "));
        }
      });

      feedback.className =
        "feedback " + (allCorrect ? "correct" : "incorrect");

      feedback.textContent = allCorrect
        ? "STAGE CLEARED! All biological terms are correct."
        : "Review these terms: " + missed.join(", ");
    }

    submitted = true;

    const banner = $("#score-banner");
    banner.style.display = "block";
    banner.textContent =
      "QUEST SCORE: " + score + " / " + total + " marks" +
      (unanswered
        ? "\n" + unanswered + " answer(s) still blank."
        : "") +
      "\nUse the essay marking guides below to check your written answers.";

    $("#quiz-finish").hidden = false;
    saveProgress();

    banner.scrollIntoView({
      behavior: reduceMotion() ? "auto" : "smooth",
      block: "center"
    });
  }

  function resetQuiz() {
    if (locked) return;

    $$("#second-line-quiz input[type=radio]").forEach(input => {
      input.checked = false;
    });

    $$(".blank-input").forEach(input => {
      input.value = "";
      input.classList.remove("answer-correct", "answer-incorrect");
    });

    $$(".feedback").forEach(feedback => {
      feedback.className = "feedback";
      feedback.textContent = "";
    });

    $$(".model-answer").forEach(answer => {
      answer.hidden = true;
    });

    $("#score-banner").style.display = "none";
    $("#score-banner").textContent = "";
    $("#quiz-finish").hidden = true;

    $("#stage-one-message").textContent = "";
    $("#stage-one-message").className = "feedback";

    submitted = false;

    try {
      sessionStorage.removeItem(storageKey);
    } catch (_) {}

    if (stage === 2) {
      changeStage(1);
    }

    updateProgress();
  }

  // Stage navigation and quiz buttons.
  $("#go-stage-two").addEventListener("click", () => {
    changeStage(2);
  });

  $("#back-stage-one").addEventListener("click", () => {
    changeStage(1);
  });

  $("#check-quiz").addEventListener("click", checkQuiz);
  $("#reset-quiz").addEventListener("click", resetQuiz);
  $("#reset-quiz-two").addEventListener("click", resetQuiz);

  // Update progress as students answer.
  $$(".blank-input").forEach(input => {
    input.addEventListener("input", updateProgress);
  });

  $$("#second-line-quiz input[type=radio]").forEach(input => {
    input.addEventListener("change", updateProgress);
  });

  // Connect each Quest Scroll button to its marking guide.
  $$(".scroll-btn").forEach(button => {
    const oldOnclick = button.getAttribute("onclick") || "";
    const match = oldOnclick.match(/toggleModelAnswer\('([^']+)'\)/);

    if (match) {
      button.dataset.answer = match[1];
    }

    button.removeAttribute("onclick");

    button.addEventListener("click", () => {
      const answer = document.getElementById(button.dataset.answer);
      if (!answer) return;

      answer.hidden = !answer.hidden;
      button.setAttribute(
        "aria-expanded",
        String(!answer.hidden)
      );
    });
  });

  // Restore saved answers and stage after a refresh.
  try {
    const saved = JSON.parse(
      sessionStorage.getItem(storageKey) || "null"
    );

    if (saved) {
      for (const [name, value] of Object.entries(saved.answers || {})) {
        const radio = $(
          'input[name="' + CSS.escape(name) +
          '"][value="' + CSS.escape(value) + '"]'
        );

        if (radio) radio.checked = true;
      }

      $$(".blank-input").forEach((input, index) => {
        input.value = saved.blanks?.[index] || "";
      });

      submitted = Boolean(saved.submitted);

      if (saved.stage === 2) {
        firstStage.hidden = true;
        secondStage.hidden = false;
        stage = 2;
      }
    }
  } catch (_) {
    // Start with a fresh quiz if saved progress cannot be read.
  }

  updateProgress();

  if (submitted) {
    checkQuiz();
  }
})();