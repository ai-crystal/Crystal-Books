/**
 * 主循环：固定步长更新 + 按需暂停 + 帧时统计。
 * 页面隐藏、失焦、打开阅读卡时都会自动降频，避免后台烧电。
 */
export class Loop {
  constructor({ update, render, targetFps = 60 }) {
    this.update = update;
    this.render = render;
    this.targetFps = targetFps;
    this.running = false;
    this.paused = false;
    this.idle = false;
    this._last = 0;
    this._acc = 0;
    this._raf = 0;
    this._frameMs = 16.7;
    this._frames = 0;
    this._slowSince = 0;
    this.onStats = null;
    this._tick = this._tick.bind(this);
  }

  start() {
    if (this.running) return;
    this.running = true;
    this._last = performance.now();
    this._raf = requestAnimationFrame(this._tick);
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this._raf);
  }

  setPaused(paused) {
    this.paused = paused;
    this._last = performance.now();
  }

  /** 静止一段时间后降频渲染（人不动时 30fps 足够） */
  setIdle(idle) {
    this.idle = idle;
  }

  _tick(now) {
    if (!this.running) return;
    this._raf = requestAnimationFrame(this._tick);
    const raw = now - this._last;
    this._last = now;
    if (raw > 400) return; // 切回标签页时跳过异常长帧

    const limit = this.paused ? 10 : this.idle ? 30 : this.targetFps;
    const minFrame = 1000 / limit;
    this._acc += raw;
    if (this._acc < minFrame) return;

    const dt = Math.min(this._acc / 1000, 0.05);
    this._acc = 0;
    this._frameMs = this._frameMs * 0.9 + raw * 0.1;
    this._frames++;

    this.update(dt);
    this.render(dt);

    if (this._frames % 30 === 0 && this.onStats) {
      this.onStats({ fps: 1000 / this._frameMs, frameMs: this._frameMs });
    }
  }

  get frameMs() {
    return this._frameMs;
  }
}
