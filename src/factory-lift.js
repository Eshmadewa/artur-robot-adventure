export class FactoryLift {
  constructor({ x, bottom, top, width, speed }) {
    this.x = x;
    this.y = bottom;
    this.top = top;
    this.width = width;
    this.speed = speed;
    this.status = 'locked';
  }

  arm(progress) {
    if (!progress.activated || this.status !== 'locked') return false;
    this.status = 'ready';
    return true;
  }

  board(x, feet, grounded) {
    if (this.status !== 'ready' || !grounded || Math.abs(x - this.x) > this.width / 2 - 20 || Math.abs(feet - this.y) > 14) return false;
    this.status = 'rising';
    return true;
  }

  step(delta) {
    if (this.status !== 'rising') return;
    this.y = Math.max(this.top, this.y - this.speed * delta / 1000);
    if (this.y === this.top) this.status = 'arrived';
  }
}
