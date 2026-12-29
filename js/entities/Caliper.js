import { clamp } from "../utils/math.js";

export class Caliper {
  /**
   * @param {number} x
   * @param {number} y
   */
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.speed = 280;
    this.jawGap = 60;
    this.minJawGap = 10;
    this.maxJawGap = 200;
    this.jawSpeed = 120;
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

    this.x = clamp(this.x + dx * this.speed * dt, 40, boundsWidth - 40);
    this.y = clamp(this.y + dy * this.speed * dt, 40, boundsHeight - 40);

    if (input.isKeyDown("KeyQ") || input.isKeyDown("BracketLeft")) {
      this.jawGap = clamp(this.jawGap - this.jawSpeed * dt, this.minJawGap, this.maxJawGap);
    }
    if (input.isKeyDown("KeyE") || input.isKeyDown("BracketRight")) {
      this.jawGap = clamp(this.jawGap + this.jawSpeed * dt, this.minJawGap, this.maxJawGap);
    }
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
