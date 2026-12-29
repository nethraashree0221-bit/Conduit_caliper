export class InputHandler {
  /**
   * @param {HTMLCanvasElement} canvas
   */
  constructor(canvas) {
    this.keys = new Set();
    this.pointer = {
      x: 0,
      y: 0,
      isDown: false,
      wheelDelta: 0,
    };

    window.addEventListener("keydown", (e) => {
      if (["Space", "Enter", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) {
        e.preventDefault();
      }
      this.keys.add(e.code);
    });
    window.addEventListener("keyup", (e) => this.keys.delete(e.code));

    canvas.addEventListener("pointermove", (e) => {
      const rect = canvas.getBoundingClientRect();
      this.pointer.x = ((e.clientX - rect.left) / rect.width) * canvas.width;
      this.pointer.y = ((e.clientY - rect.top) / rect.height) * canvas.height;
    });

    canvas.addEventListener("pointerdown", (e) => {
      const rect = canvas.getBoundingClientRect();
      this.pointer.x = ((e.clientX - rect.left) / rect.width) * canvas.width;
      this.pointer.y = ((e.clientY - rect.top) / rect.height) * canvas.height;
      this.pointer.isDown = true;
    });

    window.addEventListener("pointerup", () => {
      this.pointer.isDown = false;
    });

    canvas.addEventListener(
      "wheel",
      (e) => {
        e.preventDefault();
        this.pointer.wheelDelta += Math.sign(e.deltaY);
      },
      { passive: false }
    );
  }

  /**
   * Consume accumulated mouse wheel delta.
   * @returns {number}
   */
  consumeWheelDelta() {
    const delta = this.pointer.wheelDelta;
    this.pointer.wheelDelta = 0;
    return delta;
  }

  /**
   * @param {string} code
   * @returns {boolean}
   */
  isKeyDown(code) {
    return this.keys.has(code);
  }
}
