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
    this.feedback = null;
    this.measureCooldown = 0;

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

    if (this.measureCooldown > 0) {
      this.measureCooldown = Math.max(0, this.measureCooldown - dt);
    }

    if (
      this.measureCooldown === 0 &&
      (this.input.isKeyDown("Space") || this.input.isKeyDown("Enter"))
    ) {
      this.confirmMeasurement();
      this.measureCooldown = 0.3;
    }

    if (this.feedback) {
      this.feedback.timer -= dt;
      this.feedback.y -= 24 * dt;
      if (this.feedback.timer <= 0) {
        this.feedback = null;
      }
    }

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

    if (this.feedback) {
      ctx.save();
      ctx.fillStyle = this.feedback.color;
      ctx.font = "700 15px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(this.feedback.text, this.feedback.x, this.feedback.y);
      ctx.restore();
    }
  }

  confirmMeasurement() {
    const tolerance = this.currentLevel?.tolerance ?? 5.0;
    for (const conduit of this.conduits) {
      if (conduit.measured) continue;
      const dist = Math.hypot(this.caliper.x - conduit.x, this.caliper.y - conduit.y);
      if (dist <= conduit.diameter / 2 + 28) {
        conduit.measured = true;
        const diff = Math.abs(this.caliper.jawGap - conduit.diameter);
        if (diff <= tolerance) {
          conduit.inspectionResult = "pass";
          const bonus = Math.round((tolerance - diff) * 10);
          const points = 100 + Math.max(0, bonus);
          this.score += points;
          this.feedback = {
            text: `PASS +${points} (±${diff.toFixed(1)} mm)`,
            x: conduit.x,
            y: conduit.y - conduit.diameter / 2 - 24,
            color: "#22c55e",
            timer: 1.2,
          };
        } else {
          conduit.inspectionResult = "fail";
          this.feedback = {
            text: `OUT OF TOLERANCE (±${diff.toFixed(1)} mm)`,
            x: conduit.x,
            y: conduit.y - conduit.diameter / 2 - 24,
            color: "#ef4444",
            timer: 1.2,
          };
        }
        return;
      }
    }
  }
}
