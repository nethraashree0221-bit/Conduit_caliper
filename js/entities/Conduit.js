export class Conduit {
  /**
   * @param {number} x
   * @param {number} y
   * @param {number} diameter
   */
  constructor(x, y, diameter) {
    this.x = x;
    this.y = y;
    this.diameter = diameter;
  }

  /**
   * @param {number} dt
   */
  update(dt) {
    // Conduit animation or movement logic goes here.
    void dt;
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   */
  render(ctx) {
    ctx.save();
    const radius = this.diameter / 2;

    ctx.fillStyle = "#3b82f6";
    ctx.strokeStyle = "#93c5fd";
    ctx.lineWidth = 3;

    ctx.beginPath();
    ctx.arc(this.x, this.y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }
}
