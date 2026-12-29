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
    };

    window.addEventListener("keydown", (e) => this.keys.add(e.code));
    window.addEventListener("keyup", (e) => this.keys.delete(e.code));

    canvas.addEventListener("pointermove", (e) => {
      const rect = canvas.getBoundingClientRect();
      this.pointer.x = ((e.clientX - rect.left) / rect.width) * canvas.width;
      this.pointer.y = ((e.clientY - rect.top) / rect.height) * canvas.height;
    });

    canvas.addEventListener("pointerdown", () => {
      this.pointer.isDown = true;
    });

    window.addEventListener("pointerup", () => {
      this.pointer.isDown = false;
    });
  }

  /**
   * @param {string} code
   * @returns {boolean}
   */
  isKeyDown(code) {
    return this.keys.has(code);
  }
}
