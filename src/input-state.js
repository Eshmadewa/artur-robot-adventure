export class InputState {
  held = { left: new Set(), right: new Set(), jump: new Set() };
  jumpAt = -Infinity;

  get axis() {
    return Number(this.held.right.size > 0) - Number(this.held.left.size > 0);
  }

  press(action, source, time) {
    if (!this.held[action].has(source) && action === 'jump') this.jumpAt = time;
    this.held[action].add(source);
  }

  release(action, source) {
    this.held[action].delete(source);
  }

  takeJump(time, canJump) {
    if (!canJump || time - this.jumpAt > 160) return false;
    this.jumpAt = -Infinity;
    return true;
  }

  clear() {
    Object.values(this.held).forEach(held => held.clear());
    this.jumpAt = -Infinity;
  }
}
