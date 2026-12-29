const CONDUIT_TYPES = [
  { name: "Micro Tube", minWidth: 32, maxWidth: 54, fill: "#06b6d4", stroke: "#67e8f9" },
  { name: "Standard Pipe", minWidth: 58, maxWidth: 96, fill: "#3b82f6", stroke: "#93c5fd" },
  { name: "Flanged Coupling", minWidth: 98, maxWidth: 128, fill: "#8b5cf6", stroke: "#c4b5fd" },
  { name: "Heavy Valve", minWidth: 130, maxWidth: 158, fill: "#f59e0b", stroke: "#fde68a" },
];

export class Conduit {
  /**
   * @param {number} x
   * @param {number} y
   * @param {number} diameter
   * @param {{ name?: string, fill?: string, stroke?: string }} [style]
   */
  constructor(x, y, diameter, style = {}) {
    this.x = x;
    this.y = y;
    this.diameter = diameter;
    this.partName = style.name ?? "Standard Pipe";
    this.fill = style.fill ?? "#3b82f6";
    this.stroke = style.stroke ?? "#93c5fd";
    this.measured = false;
    this.inspectionResult = null; // "pass" | "fail" | null
  }

  /**
   * Generate a random conduit part with varying width.
   * @param {number} x
   * @param {number} y
   * @returns {Conduit}
   */
  static createRandom(x, y, fractional = false) {
    const type = CONDUIT_TYPES[Math.floor(Math.random() * CONDUIT_TYPES.length)];
    const raw = type.minWidth + Math.random() * (type.maxWidth - type.minWidth);
    const width = fractional ? Math.round(raw * 2) / 2 : Math.round(raw);
    return new Conduit(x, y, width, type);
  }

  /**
   * Generate a conduit part from a list of simple round widths.
   * @param {number} x
   * @param {number} y
   * @param {number[]} widths
   * @returns {Conduit}
   */
  static createSimple(x, y, widths) {
    const width = widths[Math.floor(Math.random() * widths.length)];
    return new Conduit(x, y, width, {
      name: "Training Pipe",
      fill: "#3b82f6",
      stroke: "#93c5fd",
    });
  }

  /**
   * @param {number} dt
   * @param {number} [conveyorSpeed=0]
   */
  update(dt, conveyorSpeed = 0) {
    this.x += conveyorSpeed * dt;
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   */
  render(ctx) {
    ctx.save();
    const radius = this.diameter / 2;

    // Outer conduit body
    ctx.fillStyle = this.fill;
    ctx.strokeStyle = this.stroke;
    ctx.lineWidth = 3;

    ctx.beginPath();
    ctx.arc(this.x, this.y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Inner bore ring
    ctx.beginPath();
    ctx.arc(this.x, this.y, Math.max(6, radius * 0.52), 0, Math.PI * 2);
    ctx.fillStyle = "#0f172a";
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.25)";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Part width label
    ctx.fillStyle = "#e2e8f0";
    ctx.font = "600 11px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(`${this.partName} (${this.diameter} mm)`, this.x, this.y + radius + 16);

    if (this.inspectionResult) {
      ctx.fillStyle = this.inspectionResult === "pass" ? "#22c55e" : "#ef4444";
      ctx.font = "700 11px system-ui, sans-serif";
      ctx.fillText(
        this.inspectionResult === "pass" ? "PASS" : "FAIL",
        this.x,
        this.y - radius - 10
      );
    }

    ctx.restore();
  }
}
