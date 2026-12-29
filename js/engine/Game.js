import { InputHandler } from "./InputHandler.js";
import { AssetLoader } from "./AssetLoader.js";
import { Caliper } from "../entities/Caliper.js";
import { Conduit } from "../entities/Conduit.js";

export class Game {
  /**
   * @param {HTMLCanvasElement} canvas
   */
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.width = canvas.width;
    this.height = canvas.height;

    this.input = new InputHandler(canvas);
    this.assets = new AssetLoader();

    this.lastTime = 0;
    this.isRunning = false;
    this.score = 0;
    this.currentLevel = null;

    this.caliper = new Caliper(this.width / 2, this.height / 2);
    this.conduit = new Conduit(this.width / 2, 160, 120);

    this.scoreEl = document.getElementById("score");
    this.measurementEl = document.getElementById("measurement");
    this.levelNameEl = document.getElementById("level-name");
  }

  /**
   * Start a specific level.
   * @param {{ id: string, title: string, conduitDiameter?: number }} level
   */
  async startLevel(level) {
    this.currentLevel = level;
    this.score = 0;
    this.caliper = new Caliper(this.width / 2, this.height / 2);
    this.conduit = new Conduit(this.width / 2, 160, level.conduitDiameter ?? 120);

    if (this.levelNameEl) {
      this.levelNameEl.textContent = level.title;
    }

    await this.assets.loadAll();
    if (!this.isRunning) {
      this.isRunning = true;
      this.lastTime = performance.now();
      requestAnimationFrame((t) => this.loop(t));
    }
  }

  stop() {
    this.isRunning = false;
    this.ctx.clearRect(0, 0, this.width, this.height);
  }

  /**
   * Main game loop.
   * @param {number} timestamp
   */
  loop(timestamp) {
    if (!this.isRunning) return;

    const deltaTime = Math.min((timestamp - this.lastTime) / 1000, 0.1);
    this.lastTime = timestamp;

    this.update(deltaTime);
    this.render();

    requestAnimationFrame((t) => this.loop(t));
  }

  /**
   * Update game state.
   * @param {number} dt - Delta time in seconds
   */
  update(dt) {
    this.caliper.update(dt, this.input, this.width, this.height);
    this.conduit.update(dt);

    if (this.measurementEl) {
      this.measurementEl.textContent = `${this.caliper.jawGap.toFixed(1)} mm`;
    }
    if (this.scoreEl) {
      this.scoreEl.textContent = String(this.score);
    }
  }

  /**
   * Render current frame.
   */
  render() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);

    // Subtle background grid
    this.drawGrid(ctx);

    this.conduit.render(ctx);
    this.caliper.render(ctx);
  }

  drawGrid(ctx) {
    ctx.save();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.04)";
    ctx.lineWidth = 1;
    const step = 40;

    for (let x = 0; x <= this.width; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, this.height);
      ctx.stroke();
    }

    for (let y = 0; y <= this.height; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(this.width, y);
      ctx.stroke();
    }
    ctx.restore();
  }
}
