import { Game } from "./engine/Game.js";
import { LEVELS } from "./levels/levels.js";
import { loadProgress } from "./utils/storage.js";

/**
 * Render the level selection cards.
 * @param {HTMLElement} container
 * @param {(level: typeof LEVELS[number]) => void} onSelect
 */
function renderLevelCards(container, onSelect) {
  container.innerHTML = "";
  const progress = loadProgress();

  for (const level of LEVELS) {
    const isUnlocked = level.unlocked || progress.unlockedIds.includes(level.id);
    const bestScore = progress.bestScores[level.id] ?? 0;

    const card = document.createElement("div");
    card.className = `level-card ${isUnlocked ? "unlocked" : "locked"}`;
    card.setAttribute("role", "button");
    card.setAttribute("aria-disabled", String(!isUnlocked));

    const difficultyClass = `difficulty-${level.difficulty.toLowerCase()}`;
    const statusText = isUnlocked ? "Unlocked" : "Locked";
    const actionText = isUnlocked ? "Play Level" : "Locked";

    card.innerHTML = `
      <div class="level-card-top">
        <span class="difficulty-badge ${difficultyClass}">${level.difficulty}</span>
        <span class="status-badge">${statusText}</span>
      </div>
      <h2>${level.title}</h2>
      <p>${level.description}</p>
      <div class="status-badge">Best Score: ${bestScore}</div>
      <div class="level-action">${actionText}</div>
    `;

    if (isUnlocked) {
      card.addEventListener("click", () => onSelect(level));
    }

    container.appendChild(card);
  }
}

const TUTORIAL_STEPS = [
  {
    title: "1. Positioning the Caliper",
    text: "Use W A S D or the Arrow Keys to move the caliper across the inspection bay and align it with the blue conduit.",
  },
  {
    title: "2. Adjusting Jaw Width",
    text: "Press Q or [ to close the caliper jaws, and E or ] to open them. Watch the live Measurement readout in the top-right HUD.",
  },
  {
    title: "3. Objective & Tolerances",
    text: "Match the caliper jaw gap to the conduit's outer diameter within tolerance to complete the inspection and earn points.",
  },
];

window.addEventListener("DOMContentLoaded", () => {
  const canvas = document.getElementById("game-canvas");
  const mainMenuScreen = document.getElementById("main-menu-screen");
  const levelSelectScreen = document.getElementById("level-select-screen");
  const levelCardsContainer = document.getElementById("level-cards");
  const hud = document.getElementById("hud");

  const playBtn = document.getElementById("btn-play");
  const tutorialBtn = document.getElementById("btn-tutorial");
  const instructionsBtn = document.getElementById("btn-instructions");
  const settingsBtn = document.getElementById("btn-settings");
  const exitBtn = document.getElementById("btn-exit");
  const backToLevelsBtn = document.getElementById("back-to-levels");
  const backToMenuBtn = document.getElementById("back-to-menu");

  const instructionsModal = document.getElementById("instructions-modal");
  const settingsModal = document.getElementById("settings-modal");
  const exitModal = document.getElementById("exit-modal");
  const settingAudio = document.getElementById("setting-audio");
  const settingGrid = document.getElementById("setting-grid");

  const endScreen = document.getElementById("end-screen");
  const endPanel = endScreen?.querySelector(".end-panel");
  const endTag = document.getElementById("end-tag");
  const endTitle = document.getElementById("end-title");
  const endSubtitle = document.getElementById("end-subtitle");
  const endScore = document.getElementById("end-score");
  const endAccuracy = document.getElementById("end-accuracy");
  const endMistakes = document.getElementById("end-mistakes");
  const endNextBtn = document.getElementById("end-next-btn");
  const endRetryBtn = document.getElementById("end-retry-btn");
  const endLevelsBtn = document.getElementById("end-levels-btn");

  let activeLevel = LEVELS[0];
  let pendingNextLevel = null;

  const tutorialOverlay = document.getElementById("tutorial-overlay");
  const tutorialStepBadge = document.getElementById("tutorial-step-badge");
  const tutorialTitle = document.getElementById("tutorial-title");
  const tutorialText = document.getElementById("tutorial-text");
  const tutorialPrevBtn = document.getElementById("tutorial-prev");
  const tutorialNextBtn = document.getElementById("tutorial-next");
  const tutorialSkipBtn = document.getElementById("tutorial-skip");

  let tutorialIndex = 0;

  if (!canvas || !mainMenuScreen || !levelSelectScreen || !levelCardsContainer || !hud) {
    console.error("Required DOM elements not found.");
    return;
  }

  const showEndScreen = ({ status, score, accuracy, mistakes, nextLevel }) => {
    pendingNextLevel = nextLevel;
    endPanel?.classList.remove("victory", "gameover", "level-complete");
    endPanel?.classList.add(status);

    if (status === "victory") {
      if (endTag) endTag.textContent = "SYS // ALL LEVELS CLEARED";
      if (endTitle) endTitle.textContent = "Victory!";
      if (endSubtitle) endSubtitle.textContent = "All industrial conduit lines calibrated.";
      endNextBtn?.classList.add("hidden");
    } else if (status === "gameover") {
      if (endTag) endTag.textContent = "SYS // SYSTEM FAILURE";
      if (endTitle) endTitle.textContent = "Inspection Failed";
      if (endSubtitle) endSubtitle.textContent = "Health depleted. Recalibrate and retry.";
      endNextBtn?.classList.add("hidden");
    } else {
      if (endTag) endTag.textContent = "SYS // STAGE CLEARED";
      if (endTitle) endTitle.textContent = "Level Complete";
      if (endSubtitle) endSubtitle.textContent = "Progress saved. Ready for the next station.";
      endNextBtn?.classList.remove("hidden");
    }

    if (endScore) endScore.textContent = String(score);
    if (endAccuracy) endAccuracy.textContent = `${accuracy}%`;
    if (endMistakes) endMistakes.textContent = String(mistakes);

    endScreen?.classList.remove("hidden");
  };

  const game = new Game(canvas, showEndScreen);

  const renderTutorialStep = () => {
    const step = TUTORIAL_STEPS[tutorialIndex];
    if (tutorialStepBadge) {
      tutorialStepBadge.textContent = `Step ${tutorialIndex + 1} of ${TUTORIAL_STEPS.length}`;
    }
    if (tutorialTitle) tutorialTitle.textContent = step.title;
    if (tutorialText) tutorialText.textContent = step.text;
    if (tutorialPrevBtn) tutorialPrevBtn.disabled = tutorialIndex === 0;
    if (tutorialNextBtn) {
      tutorialNextBtn.textContent = tutorialIndex === TUTORIAL_STEPS.length - 1 ? "Finish" : "Next";
    }
  };

  const showMainMenu = () => {
    game.stop();
    endScreen?.classList.add("hidden");
    hud.classList.add("hidden");
    tutorialOverlay?.classList.add("hidden");
    levelSelectScreen.classList.add("hidden");
    mainMenuScreen.classList.remove("hidden");
  };

  const showLevelSelect = () => {
    game.stop();
    endScreen?.classList.add("hidden");
    renderLevelCards(levelCardsContainer, startSelectedLevel);
    hud.classList.add("hidden");
    tutorialOverlay?.classList.add("hidden");
    mainMenuScreen.classList.add("hidden");
    levelSelectScreen.classList.remove("hidden");
  };

  const startSelectedLevel = (level) => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    activeLevel = level;
    endScreen?.classList.add("hidden");
    mainMenuScreen.classList.add("hidden");
    levelSelectScreen.classList.add("hidden");
    tutorialOverlay?.classList.add("hidden");
    hud.classList.remove("hidden");
    game.startLevel(level);
  };

  const startTutorial = () => {
    tutorialIndex = 0;
    renderTutorialStep();
    mainMenuScreen.classList.add("hidden");
    levelSelectScreen.classList.add("hidden");
    hud.classList.remove("hidden");
    tutorialOverlay?.classList.remove("hidden");
    game.startLevel(LEVELS[0]);
  };

  renderLevelCards(levelCardsContainer, startSelectedLevel);

  playBtn?.addEventListener("click", showLevelSelect);
  tutorialBtn?.addEventListener("click", startTutorial);
  instructionsBtn?.addEventListener("click", () => instructionsModal?.classList.remove("hidden"));
  settingsBtn?.addEventListener("click", () => settingsModal?.classList.remove("hidden"));
  settingAudio?.addEventListener("change", () => {
    game.sound.setEnabled(settingAudio.checked);
  });
  settingGrid?.addEventListener("change", () => {
    game.environment.showGrid = settingGrid.checked;
  });
  exitBtn?.addEventListener("click", () => {
    window.close();
    exitModal?.classList.remove("hidden");
  });

  tutorialPrevBtn?.addEventListener("click", () => {
    if (tutorialIndex > 0) {
      tutorialIndex -= 1;
      renderTutorialStep();
    }
  });

  tutorialNextBtn?.addEventListener("click", () => {
    if (tutorialIndex < TUTORIAL_STEPS.length - 1) {
      tutorialIndex += 1;
      renderTutorialStep();
    } else {
      tutorialOverlay?.classList.add("hidden");
    }
  });

  tutorialSkipBtn?.addEventListener("click", () => {
    tutorialOverlay?.classList.add("hidden");
  });

  backToLevelsBtn?.addEventListener("click", showLevelSelect);
  backToMenuBtn?.addEventListener("click", showMainMenu);

  endNextBtn?.addEventListener("click", () => {
    if (pendingNextLevel) startSelectedLevel(pendingNextLevel);
  });
  endRetryBtn?.addEventListener("click", () => startSelectedLevel(activeLevel));
  endLevelsBtn?.addEventListener("click", () => {
    endScreen?.classList.add("hidden");
    showLevelSelect();
  });

  document.querySelectorAll("[data-close-modal]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetId = btn.getAttribute("data-close-modal");
      if (targetId) {
        document.getElementById(targetId)?.classList.add("hidden");
      }
    });
  });
});
