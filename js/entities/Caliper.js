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
   * @param {CanvasRenderingContext2D} ctx
   */
  render(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);

    const halfGap = this.jawGap / 2;

    // Caliper main beam
    ctx.fillStyle = "#94a3b8";
    ctx.fillRect(-halfGap - 20, -10, this.jawGap + 40, 20);

    // Left jaw
    ctx.fillStyle = "#cbd5e1";
    ctx.fillRect(-halfGap - 12, -50, 12, 60);

    // Right jaw
    ctx.fillRect(halfGap, -50, 12, 60);

    ctx.restore();
  }
}
