export class IndustrialEnvironment {
  /**
   * @param {number} width
   * @param {number} height
   */
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.conveyorSpeed = 75;
    this.beltOffset = 0;
    this.showGrid = true;

    this.conveyor = {
      x: 0,
      y: 110,
      width: width,
      height: 100,
    };

    this.stations = [
      {
        id: "ST-01",
        label: "PRIMARY CALIPER BAY",
        x: width / 2 - 110,
        y: 80,
        width: 220,
        height: 160,
        active: true,
      },
      {
        id: "ST-02",
        label: "TOLERANCE CHECK",
        x: 70,
        y: 90,
        width: 150,
        height: 140,
        active: false,
      },
      {
        id: "ST-03",
        label: "OUTFLOW GATE",
        x: width - 220,
        y: 90,
        width: 150,
        height: 140,
        active: false,
      },
    ];
  }

  /**
   * @param {number} dt
   */
  update(dt) {
    this.beltOffset = (this.beltOffset + this.conveyorSpeed * dt) % 40;
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   */
  render(ctx) {
    this.drawFloorGrid(ctx);
    this.drawConveyor(ctx);
    for (const station of this.stations) {
      this.drawMeasurementStation(ctx, station);
    }
  }

  drawFloorGrid(ctx) {
    ctx.save();
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(0, 0, this.width, this.height);

    if (!this.showGrid) {
      ctx.restore();
      return;
    }

    ctx.strokeStyle = "rgba(56, 189, 248, 0.05)";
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

  drawConveyor(ctx) {
    const { x, y, width, height } = this.conveyor;
    ctx.save();

    // Belt base
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(x, y, width, height);

    // Top and bottom metallic rails
    ctx.fillStyle = "#475569";
    ctx.fillRect(x, y - 6, width, 6);
    ctx.fillRect(x, y + height, width, 6);

    // Animated tread chevrons
    ctx.strokeStyle = "rgba(148, 163, 184, 0.25)";
    ctx.lineWidth = 2;
    for (let tx = -40 + this.beltOffset; tx < width + 40; tx += 40) {
      ctx.beginPath();
      ctx.moveTo(tx, y + 10);
      ctx.lineTo(tx + 16, y + height / 2);
      ctx.lineTo(tx, y + height - 10);
      ctx.stroke();
    }

    // Conveyor rollers
    ctx.fillStyle = "#64748b";
    for (let rx = 20; rx < width; rx += 60) {
      ctx.beginPath();
      ctx.arc(rx, y - 3, 2.5, 0, Math.PI * 2);
      ctx.arc(rx, y + height + 3, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  drawMeasurementStation(ctx, station) {
    ctx.save();
    const { x, y, width, height, label, id, active } = station;

    // Station frame
    ctx.strokeStyle = active ? "#38bdf8" : "#475569";
    ctx.lineWidth = active ? 2 : 1.5;
    ctx.setLineDash(active ? [] : [6, 4]);
    ctx.strokeRect(x, y, width, height);
    ctx.setLineDash([]);

    // Corner brackets
    ctx.fillStyle = active ? "#f59e0b" : "#64748b";
    const b = 10;
    ctx.fillRect(x - 2, y - 2, b, 3);
    ctx.fillRect(x - 2, y - 2, 3, b);
    ctx.fillRect(x + width - b + 2, y - 2, b, 3);
    ctx.fillRect(x + width - 1, y - 2, 3, b);
    ctx.fillRect(x - 2, y + height - 1, b, 3);
    ctx.fillRect(x - 2, y + height - b + 2, 3, b);
    ctx.fillRect(x + width - b + 2, y + height - 1, b, 3);
    ctx.fillRect(x + width - 1, y + height - b + 2, 3, b);

    // Status indicator light
    ctx.beginPath();
    ctx.arc(x + 14, y - 12, 4, 0, Math.PI * 2);
    ctx.fillStyle = active ? "#22c55e" : "#64748b";
    ctx.fill();

    // Station label
    ctx.fillStyle = active ? "#e2e8f0" : "#94a3b8";
    ctx.font = "600 11px system-ui, sans-serif";
    ctx.fillText(`${id} // ${label}`, x + 24, y - 8);

    ctx.restore();
  }
}
