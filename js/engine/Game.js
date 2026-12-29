import { InputHandler } from "./InputHandler.js";
import { AssetLoader } from "./AssetLoader.js";
import { Caliper } from "../entities/Caliper.js";
import { Conduit } from "../entities/Conduit.js";
import { IndustrialEnvironment } from "../environment/IndustrialEnvironment.js";
import { LEVELS } from "../levels/levels.js";
import { loadProgress, saveProgress } from "../utils/storage.js";
import { SoundManager } from "./SoundManager.js";

export class Game {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {(result: { status: "victory" | "gameover" | "level-complete", score: number, accuracy: number, mistakes: number, nextLevel: object | null }) => void} [onGameEnd]
   */
  constructor(canvas, onGameEnd = null) {
    this.canvas = canvas;
    this.onGameEnd = onGameEnd;
    this.ctx = canvas.getContext("2d");
    this.width = canvas.width;
    this.height = canvas.height;

    this.input = new InputHandler(canvas);
    this.assets = new AssetLoader();
    this.sound = new SoundManager();
    this.environment = new IndustrialEnvironment(this.width, this.height);
    this.particles = [];

    this.lastTime = 0;
    this.isRunning = false;
    this.score = 0;
    this.health = 100;
    this.totalAttempts = 0;
    this.correctAttempts = 0;
    this.mistakes = 0;
    this.levelCompleted = false;
    this.currentLevel = null;

    this.caliper = new Caliper(this.width / 2, this.height / 2);
    this.conduits = [];
    this.obstacles = [];
    this.spawnTimer = 0;
    this.spawnInterval = 3.2;
    this.feedback = null;
    this.measureCooldown = 0;
    this.obstacleCooldown = 0;
    this.surgeTimer = 0;
    this.surgeActive = false;
    this.fogOffset = 0;

    this.scoreEl = document.getElementById("score");
    this.healthEl = document.getElementById("health");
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
    this.health = 100;
    this.totalAttempts = 0;
    this.correctAttempts = 0;
    this.mistakes = 0;
    this.levelCompleted = false;
    this.particles = [];
    this.feedback = null;
    this.environment.conveyorSpeed = level.conveyorSpeed ?? 75;
    this.spawnInterval = level.spawnInterval ?? 3.2;
    this.caliper = new Caliper(this.width / 2, this.height / 2);
    this.conduits = [this.spawnConduit(160), this.spawnConduit(460)];
    this.obstacles = level.hasObstacles
      ? [
          { x: 280, y: 270, width: 70, height: 22, vx: 130 },
          { x: 620, y: 340, width: 80, height: 22, vx: -150 },
        ]
      : [];
    this.spawnTimer = 0;
    this.obstacleCooldown = 0;
    this.surgeTimer = 0;
    this.surgeActive = false;
    this.fogOffset = 0;

    if (this.levelNameEl) {
      this.levelNameEl.textContent = level.title;
    }

    await this.assets.loadAll();
    this.sound.startMusic();
    if (!this.isRunning) {
      this.isRunning = true;
      this.lastTime = performance.now();
      requestAnimationFrame((t) => this.loop(t));
    }
  }

  stop() {
    this.isRunning = false;
    this.sound.stopMusic();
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
    return Conduit.createRandom(x, 160, Boolean(this.currentLevel?.complexMeasurements));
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
    if (this.obstacleCooldown > 0) {
      this.obstacleCooldown = Math.max(0, this.obstacleCooldown - dt);
    }

    if (this.currentLevel?.hasVoltageSurges) {
      this.surgeTimer += dt;
      if (!this.surgeActive && this.surgeTimer >= 5.0) {
        this.surgeActive = true;
        this.surgeTimer = 0;
      } else if (this.surgeActive && this.surgeTimer >= 1.2) {
        this.surgeActive = false;
        this.surgeTimer = 0;
      }
    }

    if (this.currentLevel?.hasFog) {
      this.fogOffset = (this.fogOffset + 22 * dt) % this.width;
    }

    for (const obs of this.obstacles) {
      obs.x += obs.vx * dt;
      if (obs.x < 40 || obs.x + obs.width > this.width - 40) {
        obs.vx *= -1;
      }
      if (
        this.obstacleCooldown === 0 &&
        this.caliper.x > obs.x - 16 &&
        this.caliper.x < obs.x + obs.width + 16 &&
        this.caliper.y > obs.y - 16 &&
        this.caliper.y < obs.y + obs.height + 16
      ) {
        this.obstacleCooldown = 1.0;
        this.mistakes += 1;
        this.totalAttempts += 1;
        this.sound.playHazard();
        this.spawnParticles(this.caliper.x, this.caliper.y, "#ef4444");
        this.applyDamage(25);
        // Knockback collision response
        this.caliper.y = obs.y + obs.height + 28;
        this.feedback = {
          text: "HAZARD HIT!",
          x: this.caliper.x,
          y: this.caliper.y - 30,
          color: "#ef4444",
          timer: 1.0,
        };
      }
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

    for (const p of this.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);

    if (this.measurementEl) {
      this.measurementEl.textContent = `${this.caliper.jawGap.toFixed(1)} mm`;
    }
    if (this.scoreEl) {
      this.scoreEl.textContent = String(this.score);
    }
    if (this.healthEl) {
      this.healthEl.textContent = `${this.health}%`;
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
    this.drawObstacles(ctx);
    this.caliper.render(ctx);
    this.drawParticles(ctx);

    if (this.currentLevel?.hasFog) {
      this.drawFog(ctx);
    }
    if (this.surgeActive) {
      this.drawVoltageSurge(ctx);
    }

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
          this.sound.playPass();
          this.spawnParticles(conduit.x, conduit.y, "#22c55e");
          this.checkLevelProgression();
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
          this.sound.playFail();
          this.spawnParticles(conduit.x, conduit.y, "#ef4444");
          this.applyDamage(20);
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
          this.sound.playSort();
          this.spawnParticles(conduit.x, conduit.y, "#38bdf8");
          this.checkLevelProgression();
          this.feedback = {
            text: "SORTED CORRECTLY +50",
            x: conduit.x,
            y: conduit.y - conduit.diameter / 2 - 24,
            color: "#22c55e",
            timer: 1.1,
          };
        } else {
          this.mistakes += 1;
          this.sound.playFail();
          this.applyDamage(20);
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

  drawObstacles(ctx) {
    if (!this.obstacles.length) return;
    ctx.save();
    for (const obs of this.obstacles) {
      ctx.fillStyle = "#7f1d1d";
      ctx.strokeStyle = "#f59e0b";
      ctx.lineWidth = 2;
      ctx.fillRect(obs.x, obs.y, obs.width, obs.height);
      ctx.strokeRect(obs.x, obs.y, obs.width, obs.height);

      ctx.fillStyle = "#fef08a";
      ctx.font = "700 10px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("HAZARD", obs.x + obs.width / 2, obs.y + 15);
    }
    ctx.restore();
  }

  drawFog(ctx) {
    ctx.save();
    for (let i = 0; i < 3; i++) {
      const fx = ((this.fogOffset + i * 360) % (this.width + 260)) - 130;
      const fy = 120 + i * 110;
      const grad = ctx.createRadialGradient(fx, fy, 20, fx, fy, 170);
      grad.addColorStop(0, "rgba(148, 163, 184, 0.24)");
      grad.addColorStop(1, "rgba(148, 163, 184, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(fx, fy, 170, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawVoltageSurge(ctx) {
    ctx.save();
    ctx.fillStyle = "rgba(56, 189, 248, 0.14)";
    ctx.fillRect(0, 0, this.width, this.height);

    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 160);
    for (let x = 40; x <= this.width; x += 40) {
      const jitter = (Math.random() - 0.5) * 36;
      ctx.lineTo(x, 160 + jitter);
    }
    ctx.stroke();

    ctx.fillStyle = "#7dd3fc";
    ctx.font = "700 14px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("⚡ VOLTAGE SURGE!", this.width / 2, 64);
    ctx.restore();
  }

  applyDamage(amount) {
    this.health = Math.max(0, this.health - amount);
    if (this.health === 0) {
      this.stop();
      const accuracy =
        this.totalAttempts === 0
          ? 100
          : Math.round((this.correctAttempts / this.totalAttempts) * 100);
      this.onGameEnd?.({
        status: "gameover",
        score: this.score,
        accuracy,
        mistakes: this.mistakes,
        nextLevel: null,
      });
    }
  }

  checkLevelProgression() {
    if (!this.currentLevel) return;
    const progress = loadProgress();
    const prevBest = progress.bestScores[this.currentLevel.id] ?? 0;
    if (this.score > prevBest) {
      progress.bestScores[this.currentLevel.id] = this.score;
    }

    if (!this.levelCompleted && this.score >= 300) {
      this.levelCompleted = true;
      const idx = LEVELS.findIndex((l) => l.id === this.currentLevel.id);
      const nextLevel = idx !== -1 && idx + 1 < LEVELS.length ? LEVELS[idx + 1] : null;
      if (nextLevel && !progress.unlockedIds.includes(nextLevel.id)) {
        progress.unlockedIds.push(nextLevel.id);
      }
      this.sound.playLevelComplete();
      saveProgress(progress);
      this.stop();

      const accuracy =
        this.totalAttempts === 0
          ? 100
          : Math.round((this.correctAttempts / this.totalAttempts) * 100);

      this.onGameEnd?.({
        status: nextLevel ? "level-complete" : "victory",
        score: this.score,
        accuracy,
        mistakes: this.mistakes,
        nextLevel,
      });
      return;
    }

    saveProgress(progress);
  }

  spawnParticles(x, y, color) {
    for (let i = 0; i < 12; i++) {
      const angle = (Math.PI * 2 * i) / 12 + Math.random() * 0.3;
      const speed = 60 + Math.random() * 90;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0.45 + Math.random() * 0.25,
        color,
      });
    }
  }

  drawParticles(ctx) {
    ctx.save();
    for (const p of this.particles) {
      ctx.globalAlpha = Math.max(0, p.life * 1.5);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
