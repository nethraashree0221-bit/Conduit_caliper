import { InputHandler } from "./InputHandler.js";
import { AssetLoader } from "./AssetLoader.js";
import { Caliper } from "../entities/Caliper.js";
import { Conduit } from "../entities/Conduit.js";
import { IndustrialEnvironment } from "../environment/IndustrialEnvironment.js";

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
    this.environment = new IndustrialEnvironment(this.width, this.height);

    this.lastTime = 0;
    this.isRunning = false;
    this.score = 0;
    this.currentLevel = null;

    this.caliper = new Caliper(this.width / 2, this.height / 2);
    this.conduits = [];
    this.spawnTimer = 0;
    this.spawnInterval = 3.2;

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
    this.conduits = [Conduit.createRandom(160, 160), Conduit.createRandom(460, 160)];
    this.spawnTimer = 0;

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
    this.environment.update(dt);
    this.caliper.update(dt, this.input, this.width, this.height);

    const conveyorSpeed = this.environment.conveyorSpeed;
    this.spawnTimer += dt;
    if (this.spawnTimer >= this.spawnInterval) {
      this.spawnTimer = 0;
      this.conduits.push(Conduit.createRandom(-90, 160));
    }

    for (const conduit of this.conduits) {
      conduit.update(dt, conveyorSpeed);
    }
    this.conduits = this.conduits.filter((c) => c.x - c.diameter / 2 <= this.width + 40);
    this.caliper.evaluateMeasurement(this.conduits);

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

    this.environment.render(ctx);

    for (const conduit of this.conduits) {
      conduit.render(ctx);
    }
    this.caliper.render(ctx);
  }
}
