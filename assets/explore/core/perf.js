/**
 * 自适应画质：按滑窗帧时间在 high/mid/low 之间升降档。
 * 只在“明显卡”或“明显有余量”时动一次，避免来回抖动。
 */
import { QUALITY } from '../config.js';

export class Perf {
  constructor({ renderer, onChange, forced = null }) {
    this.renderer = renderer;
    this.onChange = onChange;
    this.mode = forced || 'mid';
    this.forced = forced;
    this._samples = [];
    this._cooldown = 0;
    this._lastSwitch = 0;
    this.stable = Boolean(forced);
  }

  get tier() {
    return QUALITY[this.mode];
  }

  apply(mode, { silent = false } = {}) {
    if (!QUALITY[mode]) return;
    if (this.forced && !silent) return;
    this.mode = mode;
    const dpr = Math.min(window.devicePixelRatio || 1, QUALITY[mode].pixelRatio);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    if (!silent && this.onChange) this.onChange(this.mode, QUALITY[mode]);
  }

  sample(frameMs, now) {
    if (this.forced) return;
    this._samples.push(frameMs);
    if (this._samples.length > 90) this._samples.shift();
    if (this._samples.length < 90) return;
    if (now - this._lastSwitch < 6000) return;

    const avg = this._samples.reduce((a, b) => a + b, 0) / this._samples.length;
    const order = ['low', 'mid', 'high'];
    const idx = order.indexOf(this.mode);
    if (avg > 26 && idx > 0) {
      this._switch(order[idx - 1], now);
    } else if (avg < 13 && idx < order.length - 1 && !this.stable) {
      this._switch(order[idx + 1], now);
      this.stable = true; // 只升一次，防止在边界来回跳
    }
  }

  _switch(mode, now) {
    this._lastSwitch = now;
    this._samples.length = 0;
    this.apply(mode);
  }
}
