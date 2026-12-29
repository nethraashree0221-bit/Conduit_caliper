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
    this.totalAttempts = 0;
    this.correctAttempts = 0;
    this.mistakes = 0;
    this.currentLevel = null;

    this.caliper = new Caliper(this.width / 2, this.height / 2);
    this.conduits = [];
    this.spawnTimer = 0;
    this.spawnInterval = 3.2;
    this.feedback = null;
    this.measureCooldown = 0;

    this.scoreEl = document.getElementById("score");
    this.accuracyEl = document.getElementById("accuracy");
    this.mistakesEl = document.getElementById("mistakes");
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
    this.totalAttempts = 0;
    this.correctAttempts = 0;
    this.mistakes = 0;
    this.environment.conveyorSpeed = level.conveyorSpeed ?? 75;
    this.spawnInterval = level.spawnInterval ?? 3.2;
    this.caliper = new Caliper(this.width / 2, this.height / 2);
    this.conduits = [this.spawnConduit(160), this.spawnConduit(460)];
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
   * Spawn a conduit appropriate for the active level.
   * @param {number} x
   * @returns {Conduit}
   */
  spawnConduit(x) {
    if (this.currentLevel?.simpleWidths?.length) {
      return Conduit.createSimple(x, 160, this.currentLevel.simpleWidths);
    }
    return Conduit.createRandom(x, 160);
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
      this.conduits.push(this.spawnConduit(-90));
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

    if (this.measureCooldown === 0) {
      if (this.input.isKeyDown("Digit1") || this.input.isKeyDown("KeyZ")) {
        this.sortPart("pass");
        this.measureCooldown = 0.3;
      } else if (this.input.isKeyDown("Digit2") || this.input.isKeyDown("KeyX")) {
        this.sortPart("fail");
        this.measureCooldown = 0.3;
      }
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
    if (this.accuracyEl) {
      const accuracy =
        this.totalAttempts === 0
          ? 100
          : Math.round((this.correctAttempts / this.totalAttempts) * 100);
      this.accuracyEl.textContent = `${accuracy}%`;
    }
    if (this.mistakesEl) {
      this.mistakesEl.textContent = String(this.mistakes);
    }
  }

  /**
   * Render current frame.
   */
  render() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);

    this.environment.render(ctx);

    this.drawSortingBins(ctx);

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
        this.totalAttempts += 1;
        const diff = Math.abs(this.caliper.jawGap - conduit.diameter);
        if (diff <= tolerance) {
          conduit.inspectionResult = "pass";
          this.correctAttempts += 1;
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
          this.mistakes += 1;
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

  /**
   * Sort the nearest conduit into "pass" (Accept) or "fail" (Reject) bin.
   * @param {"pass" | "fail"} targetBin
   */
  sortPart(targetBin) {
    for (let i = 0; i < this.conduits.length; i++) {
      const conduit = this.conduits[i];
      const dist = Math.hypot(this.caliper.x - conduit.x, this.caliper.y - conduit.y);
      if (dist <= conduit.diameter / 2 + 36) {
        if (!conduit.measured) {
          this.feedback = {
            text: "MEASURE PART FIRST (SPACE)",
            x: conduit.x,
            y: conduit.y - conduit.diameter / 2 - 24,
            color: "#f59e0b",
            timer: 1.1,
          };
          return;
        }

        this.totalAttempts += 1;
        const isCorrect = conduit.inspectionResult === targetBin;
        if (isCorrect) {
          this.correctAttempts += 1;
          this.score += 50;
          this.feedback = {
            text: "SORTED CORRECTLY +50",
            x: conduit.x,
            y: conduit.y - conduit.diameter / 2 - 24,
            color: "#22c55e",
            timer: 1.1,
          };
        } else {
          this.mistakes += 1;
          this.feedback = {
            text: "WRONG BIN!",
            x: conduit.x,
            y: conduit.y - conduit.diameter / 2 - 24,
            color: "#ef4444",
            timer: 1.1,
          };
        }

        this.conduits.splice(i, 1);
        return;
      }
    }
  }

  drawSortingBins(ctx) {
    ctx.save();
    const binY = this.height - 64;
    const binW = 190;
    const binH = 44;

    // Accept Bin
    ctx.fillStyle = "rgba(34, 197, 94, 0.14)";
    ctx.strokeStyle = "#22c55e";
    ctx.lineWidth = 1.5;
    ctx.fillRect(24, binY, binW, binH);
    ctx.strokeRect(24, binY, binW, binH);
    ctx.fillStyle = "#4ade80";
    ctx.font = "700 12px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("[1 / Z] ACCEPT BIN", 24 + binW / 2, binY + 26);

    // Reject Bin
    const rejectX = this.width - 24 - binW;
    ctx.fillStyle = "rgba(239, 68, 68, 0.14)";
    ctx.strokeStyle = "#ef4444";
    ctx.fillRect(rejectX, binY, binW, binH);
    ctx.strokeRect(rejectX, binY, binW, binH);
    ctx.fillStyle = "#f87171";
    ctx.fillText("[2 / X] REJECT BIN", rejectX + binW / 2, binY + 26);

    ctx.restore();
  }
}
