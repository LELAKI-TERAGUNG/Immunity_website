(() => {
  // Logo reveal, page transitions and click sounds. No external libraries.
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const main = document.querySelector("main");
  const soundButton = document.querySelector(".sound-toggle");
  let soundOn = true;
  let navigating = false;
  try {
    soundOn = localStorage.getItem("immunity-sound") !== "off";
  } catch (_) {}
  const clickAudio = new Audio("assets/click.wav");
  clickAudio.preload = "auto";
  clickAudio.volume = 0.5;
  function playClick() {
    if (!soundOn) return;
    clickAudio.currentTime = 0;
    clickAudio.play().catch(() => {}); // browsers may suppress audio
  }
  function updateSound() {
    if (!soundButton) return;
    soundButton.textContent = soundOn ? "Sound: on" : "Sound: off";
    soundButton.setAttribute("aria-pressed", String(soundOn));
  }
  updateSound();
  if (!motion.matches) {
    document.querySelector(".brand")?.classList.add("is-animated");
    main?.classList.add("page-enter");
  }
  // A single handler covers all existing and future clickable controls.
  document.addEventListener("click", (event) => {
    const control = event.target.closest(
      'a[href], button:not([disabled]), input[type="checkbox"]:not([disabled])',
    );
    if (!control || event.defaultPrevented) return;
    if (control === soundButton) {
      soundOn = !soundOn;
      try {
        localStorage.setItem("immunity-sound", soundOn ? "on" : "off");
      } catch (_) {}
      updateSound();
      playClick();
      return;
    }
    playClick();
    if (
      control.tagName !== "A" ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      control.hasAttribute("download") ||
      (control.target && control.target !== "_self")
    )
      return;
    const href = control.getAttribute("href");
    // Only animate our local HTML page links; anchors and external links stay native.
    if (!/^(?:\.\/)?[\w-]+\.html(?:[?#].*)?$/.test(href)) return;
    event.preventDefault();
    if (navigating) return;
    navigating = true;
    if (!motion.matches) {
      main?.classList.remove("page-enter");
      main?.classList.add("page-leave");
    }
    // Keep the page alive long enough for the click sound and exit animation.
    window.setTimeout(
      () => {
        window.location.href = control.href;
      },
      motion.matches ? 120 : 260,
    );
  });
  window.addEventListener("pageshow", () => {
    navigating = false;
    main?.classList.remove("page-leave");
  });
})();

// =================================
// FIRST LINE OF DEFENCE ANIMATION
// =================================

(() => {
  // Find the animation scene

  const scene = document.getElementById("defence-scene");

  // Do not run on other website pages

  if (!scene) return;

  // Select the SVG elements

  const virus = document.getElementById("defence-virus");

  const intact = document.getElementById("wall-intact");

  const cracked = document.getElementById("wall-cracked");

  const breached = document.getElementById("wall-breached");

  const status = document.getElementById("defence-status");

  const replay = document.getElementById("replay-defence");

  // Store the current animation

  let animationFrame;

  let previousState = "";

  // ============================
  // FIRST DEFENCE MUSIC
  // ============================

  const music = document.getElementById("defence-music");

  let defenceRunning = false;

  music.volume = 0.25;

  // Follow the website's sound setting

  function syncDefenceMusic() {
    const soundButton = document.querySelector(".sound-toggle");

    const soundEnabled = soundButton?.getAttribute("aria-pressed") !== "false";

    if (defenceRunning && soundEnabled) {
      music.play().catch(() => {});
    } else {
      music.pause();
    }
  }

  // Start the music

  function startDefenceMusic() {
    defenceRunning = true;

    music.currentTime = 0;

    syncDefenceMusic();
  }

  // Stop the music

  function stopDefenceMusic() {
    defenceRunning = false;

    music.pause();

    music.currentTime = 0;
  }

  // Respond to the existing sound button

  document.addEventListener("click", (event) => {
    if (event.target.closest(".sound-toggle")) {
      syncDefenceMusic();
    }
  });

  // Stop when leaving the page

  window.addEventListener("pagehide", stopDefenceMusic);

  // Change the barrier condition

  function showBarrier(state) {
    intact.setAttribute(
      "visibility",
      state === "intact" ? "visible" : "hidden",
    );

    cracked.setAttribute(
      "visibility",
      state === "cracked" ? "visible" : "hidden",
    );

    breached.setAttribute(
      "visibility",
      state === "breached" ? "visible" : "hidden",
    );
  }

  // Update the explanation

  function updateStatus(message) {
    if (previousState !== message) {
      status.textContent = message;

      previousState = message;
    }
  }

  // Start the animation

  function playDefence() {
    cancelAnimationFrame(animationFrame);

    stopDefenceMusic();

    virus.setAttribute("x", 24);

    virus.setAttribute("x", 24);

    showBarrier("intact");

    updateStatus("The pathogen approaches the intact barrier.");

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    if (reducedMotion) {
      virus.setAttribute("x", 360);

      showBarrier("breached");

      updateStatus("The pathogen has entered through the damaged barrier.");

      return;
    }

    startDefenceMusic();

    let startTime = null;

    function animate(currentTime) {
      if (startTime === null) {
        startTime = currentTime;
      }

      const elapsed = currentTime - startTime;

      let position;

      // STAGE 1
      // Virus approaches the intact barrier

      if (elapsed < 1800) {
        position = 24 + (196 * elapsed) / 1800;

        showBarrier("intact");

        updateStatus("The pathogen approaches the intact barrier.");
      }

      // STAGE 2
      // A cut damages the protective barrier
      else if (elapsed < 2400) {
        position = 220;

        showBarrier("cracked");

        updateStatus("A cut damages the protective barrier.");
      }

      // STAGE 3
      // Virus enters through the opening
      else if (elapsed < 4300) {
        position = 220 + (140 * (elapsed - 2400)) / 1900;

        showBarrier("breached");

        updateStatus("The pathogen passes through the damaged barrier.");
      }

      // STAGE 4
      // Animation stops
      else {
        virus.setAttribute("x", 360);

        showBarrier("breached");

        updateStatus("The pathogen has entered through the damaged barrier.");

        stopDefenceMusic();

        return;
      }

      // Update the virus position

      virus.setAttribute("x", position);

      // Continue to the next frame

      animationFrame = requestAnimationFrame(animate);
    }

    animationFrame = requestAnimationFrame(animate);
  }

  // Replay when the button is clicked

  replay.addEventListener("click", playDefence);

  // Automatically play when the page opens

  playDefence();
})();

// =================================
// FIRST DEFENCE LEARNING CHECKLIST
// =================================

(() => {
  const checklist = document.getElementById("first-defence-checklist");

  // Only run on the lesson page

  if (!checklist) return;

  // Select all checkboxes

  const checkboxes = checklist.querySelectorAll('input[type="checkbox"]');

  // Select the progress elements

  const progressBar = document.getElementById("lesson-progress-bar");

  const progressCount = document.getElementById("progress-count");

  // Select the hidden button and locked message

  const nextDefence = document.getElementById("next-defence");

  const lockMessage = document.getElementById("lesson-lock-message");

  // Count the total number of checkboxes

  const total = checkboxes.length;

  progressBar.max = total;

  // Update learning progress

  function updateProgress() {
    const checked = Array.from(checkboxes).filter((box) => box.checked).length;

    // Update the progress bar

    progressBar.value = checked;

    // Update the progress text

    progressCount.textContent = `${checked} / ${total}`;

    // Check whether all boxes are checked

    const completed = checked === total;

    // Reveal or hide the next defence button

    nextDefence.hidden = !completed;

    lockMessage.hidden = completed;
  }

  // Listen for changes to each checkbox

  checkboxes.forEach((box) => {
    box.addEventListener("change", updateProgress);
  });

  // Set the initial progress

  updateProgress();

  window.addEventListener("pageshow", updateProgress);

  // =================================
  // REPLAY EDUCATIONAL VIDEO
  // =================================

  const video = document.getElementById("first-defence-video");

  const replayButton = document.getElementById("replay-lesson");

  replayButton.addEventListener("click", () => {
    video.currentTime = 0;

    video.play().catch((error) => {
      console.warn("Video could not be played:", error);
    });
  });
})();

// =================================
// SECOND DEFENCE LEARNING CHECKLIST
// =================================

(() => {
  // Find the second defence checklist

  const checklist = document.getElementById("second-defence-checklist");

  // Only run on the second defence lesson page

  if (!checklist) return;

  // Select all checkboxes

  const checkboxes = checklist.querySelectorAll('input[type="checkbox"]');

  // Select progress bar

  const progressBar = document.getElementById("second-progress-bar");

  // Select progress counter

  const progressCount = document.getElementById("second-progress-count");

  // Select hidden quiz button

  const nextDefence = document.getElementById("second-next-defence");

  // Select locked message

  const lockMessage = document.getElementById("second-lock-message");

  // Count all checkboxes

  const total = checkboxes.length;

  progressBar.max = total;

  // =================================
  // UPDATE LEARNING PROGRESS
  // =================================

  function updateProgress() {
    const checked = Array.from(checkboxes).filter((box) => box.checked).length;

    // Update progress bar

    progressBar.value = checked;

    // Update progress counter

    progressCount.textContent = `${checked} / ${total}`;

    // Check whether all boxes are completed

    const completed = total > 0 && checked === total;

    // Show or hide quiz button

    nextDefence.hidden = !completed;

    // Show or hide locked message

    lockMessage.hidden = completed;
  }

  // Detect checkbox changes

  checkboxes.forEach((box) => {
    box.addEventListener("change", updateProgress);
  });

  // Set initial progress

  updateProgress();

  // Update when returning to the page

  window.addEventListener("pageshow", updateProgress);

  // =================================
  // REPLAY SECOND DEFENCE VIDEO
  // =================================

  const video = document.getElementById("second-defence-video");

  const replayButton = document.getElementById("replay-second-lesson");

  replayButton.addEventListener("click", async () => {
    try {
      video.currentTime = 0;

      await video.play();
    } catch (error) {
      console.warn("Video could not be played:", error);
    }
  });
})();
