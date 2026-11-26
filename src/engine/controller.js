export class VizController {
  constructor() {
    this.running = false;
    this.paused = false;
    this.stepMode = false;
    this.abort = false;
    this.speed = 55;
    this._stepWaiters = [];
    this._pauseWaiters = [];
  }

  setSpeed(value) {
    this.speed = Number(value);
  }

  /** Delay between visualization frames. Higher speed → shorter delay. */
  delayMs() {
    const t = (101 - this.speed) / 100;
    return Math.max(4, Math.floor(4 + t * t * 280));
  }

  async wait(ms = this.delayMs()) {
    if (this.abort) throw new DOMException("Aborted", "AbortError");

    if (this.stepMode) {
      this.paused = true;
      await new Promise((resolve) => this._stepWaiters.push(resolve));
      if (this.abort) throw new DOMException("Aborted", "AbortError");
      return;
    }

    while (this.paused && !this.abort) {
      await new Promise((resolve) => this._pauseWaiters.push(resolve));
    }
    if (this.abort) throw new DOMException("Aborted", "AbortError");

    if (ms <= 0) return;
    await new Promise((resolve) => setTimeout(resolve, ms));
    if (this.abort) throw new DOMException("Aborted", "AbortError");
  }

  pause() {
    this.paused = true;
  }

  resume() {
    this.paused = false;
    this.stepMode = false;
    this._flush(this._pauseWaiters);
    this._flush(this._stepWaiters);
  }

  step() {
    this.stepMode = true;
    this.paused = false;
    this._flush(this._stepWaiters);
    this._flush(this._pauseWaiters);
  }

  start() {
    this.running = true;
    this.paused = false;
    this.stepMode = false;
    this.abort = false;
  }

  stop() {
    this.abort = true;
    this.running = false;
    this.paused = false;
    this.stepMode = false;
    this._flush(this._pauseWaiters);
    this._flush(this._stepWaiters);
  }

  finish() {
    this.running = false;
    this.paused = false;
    this.stepMode = false;
    this.abort = false;
  }

  _flush(list) {
    while (list.length) list.shift()();
  }
}
