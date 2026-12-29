import { Game } from "./engine/Game.js";
import { LEVELS } from "./levels/levels.js";

/**
 * Render the level selection cards.
 * @param {HTMLElement} container
 * @param {(level: typeof LEVELS[number]) => void} onSelect
 */
function renderLevelCards(container, onSelect) {
  container.innerHTML = "";

  for (const level of LEVELS) {
    const card = document.createElement("div");
    card.className = `level-card ${level.unlocked ? "unlocked" : "locked"}`;
    card.setAttribute("role", "button");
    card.setAttribute("aria-disabled", String(!level.unlocked));

    const difficultyClass = `difficulty-${level.difficulty.toLowerCase()}`;
    const statusText = level.unlocked ? "Unlocked" : "Locked";
    const actionText = level.unlocked ? "Play Level" : "Locked";

    card.innerHTML = `
      <div class="level-card-top">
        <span class="difficulty-badge ${difficultyClass}">${level.difficulty}</span>
        <span class="status-badge">${statusText}</span>
      </div>
      <h2>${level.title}</h2>
      <p>${level.description}</p>
      <div class="level-action">${actionText}</div>
    `;

    if (level.unlocked) {
      card.addEventListener("click", () => onSelect(level));
    }

    container.appendChild(card);
  }
}

window.addEventListener("DOMContentLoaded", () => {
  const canvas = document.getElementById("game-canvas");
  const mainMenuScreen = document.getElementById("main-menu-screen");
  const levelSelectScreen = document.getElementById("level-select-screen");
  const levelCardsContainer = document.getElementById("level-cards");
  const hud = document.getElementById("hud");

  const playBtn = document.getElementById("btn-play");
  const instructionsBtn = document.getElementById("btn-instructions");
  const settingsBtn = document.getElementById("btn-settings");
  const exitBtn = document.getElementById("btn-exit");
  const backToLevelsBtn = document.getElementById("back-to-levels");
  const backToMenuBtn = document.getElementById("back-to-menu");

  const instructionsModal = document.getElementById("instructions-modal");
  const settingsModal = document.getElementById("settings-modal");
  const exitModal = document.getElementById("exit-modal");

  if (!canvas || !mainMenuScreen || !levelSelectScreen || !levelCardsContainer || !hud) {
    console.error("Required DOM elements not found.");
    return;
  }

  const game = new Game(canvas);

  const showMainMenu = () => {
    game.stop();
    hud.classList.add("hidden");
    levelSelectScreen.classList.add("hidden");
    mainMenuScreen.classList.remove("hidden");
  };

  const showLevelSelect = () => {
    game.stop();
    hud.classList.add("hidden");
    mainMenuScreen.classList.add("hidden");
    levelSelectScreen.classList.remove("hidden");
  };

  const startSelectedLevel = (level) => {
    mainMenuScreen.classList.add("hidden");
    levelSelectScreen.classList.add("hidden");
    hud.classList.remove("hidden");
    game.startLevel(level);
  };

  renderLevelCards(levelCardsContainer, startSelectedLevel);

  playBtn?.addEventListener("click", showLevelSelect);
  instructionsBtn?.addEventListener("click", () => instructionsModal?.classList.remove("hidden"));
  settingsBtn?.addEventListener("click", () => settingsModal?.classList.remove("hidden"));
  exitBtn?.addEventListener("click", () => {
    window.close();
    exitModal?.classList.remove("hidden");
  });

  backToLevelsBtn?.addEventListener("click", showLevelSelect);
  backToMenuBtn?.addEventListener("click", showMainMenu);

  document.querySelectorAll("[data-close-modal]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetId = btn.getAttribute("data-close-modal");
      if (targetId) {
        document.getElementById(targetId)?.classList.add("hidden");
      }
    });
  });
});
