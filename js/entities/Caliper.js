import { clamp, lerp } from "../utils/math.js";

export class Caliper {
  /**
   * @param {number} x
   * @param {number} y
   */
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.speed = 320;
    this.smoothing = 12;

    this.jawGap = 60;
    this.targetJawGap = 60;
    this.minJawGap = 10;
    this.maxJawGap = 200;
    this.jawSpeed = 140;
    this.measurementStatus = "idle"; // "idle" | "close" | "matched"
  }

  /**
   * @param {number} dt
   * @param {import("../engine/InputHandler.js").InputHandler} input
   * @param {number} boundsWidth
   * @param {number} boundsHeight
   */
  update(dt, input, boundsWidth, boundsHeight) {
    let dx = 0;
    let dy = 0;

    if (input.isKeyDown("ArrowLeft") || input.isKeyDown("KeyA")) dx -= 1;
    if (input.isKeyDown("ArrowRight") || input.isKeyDown("KeyD")) dx += 1;
    if (input.isKeyDown("ArrowUp") || input.isKeyDown("KeyW")) dy -= 1;
    if (input.isKeyDown("ArrowDown") || input.isKeyDown("KeyS")) dy += 1;

    // Normalize diagonal keyboard input
    if (dx !== 0 && dy !== 0) {
      const inv = 1 / Math.SQRT2;
      dx *= inv;
      dy *= inv;
    }

    const blend = 1 - Math.exp(-this.smoothing * dt);

    if (input.pointer.isDown) {
      // Smoothly follow pointer when dragging
      this.x = lerp(this.x, clamp(input.pointer.x, 40, boundsWidth - 40), blend);
      this.y = lerp(this.y, clamp(input.pointer.y, 40, boundsHeight - 40), blend);
      this.vx = 0;
      this.vy = 0;
    } else {
      // Smooth keyboard velocity interpolation
      const targetVx = dx * this.speed;
      const targetVy = dy * this.speed;
      this.vx = lerp(this.vx, targetVx, blend);
      this.vy = lerp(this.vy, targetVy, blend);

      this.x = clamp(this.x + this.vx * dt, 40, boundsWidth - 40);
      this.y = clamp(this.y + this.vy * dt, 40, boundsHeight - 40);
    }

    // Keyboard jaw control
    if (input.isKeyDown("KeyQ") || input.isKeyDown("BracketLeft")) {
      this.targetJawGap = clamp(this.targetJawGap - this.jawSpeed * dt, this.minJawGap, this.maxJawGap);
    }
    if (input.isKeyDown("KeyE") || input.isKeyDown("BracketRight")) {
      this.targetJawGap = clamp(this.targetJawGap + this.jawSpeed * dt, this.minJawGap, this.maxJawGap);
    }

    // Mouse wheel jaw control
    const wheelDelta = input.consumeWheelDelta();
    if (wheelDelta !== 0) {
      this.targetJawGap = clamp(this.targetJawGap - wheelDelta * 10, this.minJawGap, this.maxJawGap);
    }

    this.jawGap = lerp(this.jawGap, this.targetJawGap, blend);
  }

  /**
   * Check alignment with nearby conduits.
   * @param {Array<{ x: number, y: number, diameter: number }>} conduits
   */
  evaluateMeasurement(conduits) {
    this.measurementStatus = "idle";
    for (const conduit of conduits) {
      const dist = Math.hypot(this.x - conduit.x, this.y - conduit.y);
      if (dist <= conduit.diameter / 2 + 24) {
        const diff = Math.abs(this.jawGap - conduit.diameter);
        if (diff <= 4) {
          this.measurementStatus = "matched";
          return;
        }
        if (diff <= 14) {
          this.measurementStatus = "close";
        }
      }
    }
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   */
  render(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);

    const halfGap = this.jawGap / 2;
    const beamHalfWidth = Math.max(halfGap + 45, 130);

    // Main graduated scale beam
    ctx.fillStyle = "#64748b";
    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = 1.5;
    ctx.fillRect(-beamHalfWidth, -12, beamHalfWidth * 2, 24);
    ctx.strokeRect(-beamHalfWidth, -12, beamHalfWidth * 2, 24);

    // Millimeter tick marks along the beam
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 1;
    for (let tx = -beamHalfWidth + 10; tx <= beamHalfWidth - 10; tx += 10) {
      const tickLen = tx % 50 === 0 ? 10 : 5;
      ctx.beginPath();
      ctx.moveTo(tx, -12);
      ctx.lineTo(tx, -12 + tickLen);
      ctx.stroke();
    }

    const accentColor =
      this.measurementStatus === "matched"
        ? "#22c55e"
        : this.measurementStatus === "close"
        ? "#f59e0b"
        : "#38bdf8";

    // Fixed left jaw
    ctx.fillStyle = "#cbd5e1";
    ctx.beginPath();
    ctx.moveTo(-halfGap, 12);
    ctx.lineTo(-halfGap, -64);
    ctx.lineTo(-halfGap - 16, -48);
    ctx.lineTo(-halfGap - 16, 12);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Sliding right jaw
    ctx.fillStyle = "#e2e8f0";
    ctx.beginPath();
    ctx.moveTo(halfGap, 12);
    ctx.lineTo(halfGap, -64);
    ctx.lineTo(halfGap + 16, -48);
    ctx.lineTo(halfGap + 16, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Digital readout housing on the carriage
    ctx.fillStyle = "#0f172a";
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 1.5;
    ctx.fillRect(-44, 16, 88, 24);
    ctx.strokeRect(-44, 16, 88, 24);

    // Live digital measurement text
    ctx.fillStyle = accentColor;
    ctx.font = "700 12px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(`${this.jawGap.toFixed(1)} mm`, 0, 28);

    ctx.restore();
  }
}
