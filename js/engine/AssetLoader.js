export class AssetLoader {
  constructor() {
    this.images = new Map();
    this.audio = new Map();
  }

  /**
   * Preload all registered assets.
   * @returns {Promise<void>}
   */
  async loadAll() {
    // Register and preload images/audio here as assets are added.
    return Promise.resolve();
  }

  /**
   * @param {string} key
   * @param {string} src
   * @returns {Promise<HTMLImageElement>}
   */
  loadImage(key, src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        this.images.set(key, img);
        resolve(img);
      };
      img.onerror = (err) => reject(err);
      img.src = src;
    });
  }
}
