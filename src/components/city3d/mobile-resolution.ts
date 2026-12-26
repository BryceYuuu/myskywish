// Only the size of the drawing buffer changes. The same meshes, materials
// and animation clocks keep running on every rung.
export class MobileResolution {
  private ratio: number;
  private elapsed = 0;
  private frames = 0;
  private pressure = 0;
  private stable = 0;
  private settle = .8;
  private dragging = false;
  private recoveryTime = 2.4;
  private sinceRecovery = Infinity;

  constructor(private readonly ceiling: number) {
    this.ratio = ceiling;
  }

  gesture(active: boolean) {
    this.dragging = active;
    this.stable = 0;
  }

  // Called from the existing frame loop. Return a value only on a real change.
  sample(delta: number, running: boolean): number | undefined {
    if (!running || delta > .25) {
      // Modal pauses, background tabs and shader compilation gaps are not
      // evidence of sustained rendering pressure.
      this.elapsed = this.frames = this.pressure = this.stable = 0;
      this.settle = .45;
      if (!running) this.dragging = false;
      return;
    }
    if (delta <= 0 || this.ceiling <= .9) return;
    this.sinceRecovery += delta;
    if (this.settle > 0) {
      this.settle -= delta;
      return;
    }
    this.elapsed += Math.min(delta, .1);
    this.frames++;
    if (this.elapsed < .3) return;

    const seconds = this.elapsed;
    const fps = this.frames / seconds;
    this.elapsed = this.frames = 0;
    const slow = this.ratio > 1 ? fps < 29 : fps < 24;
    this.pressure = slow ? this.pressure + seconds : 0;
    this.stable = !this.dragging && fps >= 40 ? this.stable + seconds : 0;

    const slowDrag = this.dragging && this.ratio > 1 && fps < 40;
    if (this.ratio > .9 && (slowDrag || this.pressure >= .9)) {
      // If a recent promotion was too ambitious, wait longer before retrying.
      this.recoveryTime = this.sinceRecovery < 3 ? Math.min(12, this.recoveryTime * 2) : 2.4;
      this.ratio = this.ratio > 1 ? 1 : .9;
    } else if (this.ratio < this.ceiling && this.stable >= this.recoveryTime) {
      this.ratio = Math.min(this.ceiling, this.ratio < 1 ? 1 : this.ceiling);
      this.sinceRecovery = 0;
    } else return;
    this.pressure = this.stable = 0;
    this.settle = .6;
    return this.ratio;
  }
}
