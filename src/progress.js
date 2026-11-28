export class LevelProgress {
  constructor(ids) {
    this.ids = new Set(ids);
    this.collected = new Set();
    this.hearts = 3;
    this.activated = false;
    this.invulnerableUntil = -Infinity;
  }

  get count() { return this.collected.size; }

  collect(id) {
    if (!this.ids.has(id) || this.collected.has(id)) return false;
    this.collected.add(id);
    return true;
  }

  activateHelper() {
    if (this.activated || this.count !== this.ids.size) return false;
    this.activated = true;
    return true;
  }

  hurt(now) {
    if (now < this.invulnerableUntil) return 'ignored';
    this.invulnerableUntil = now + 2000;
    this.hearts--;
    if (this.hearts > 0) return 'hurt';
    this.hearts = 3;
    return 'rescue';
  }
}
