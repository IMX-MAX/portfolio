/**
 * Apple-style Fluid Physics Engine
 * Implements WWDC "Designing Fluid Interfaces":
 * - Damping ratio & response springs (interruptible, velocity-preserving)
 * - Exponential-decay momentum projection
 * - Progressive rubber-banding at boundaries
 * - Rolling pointer velocity tracking
 */

const REDUCED_MOTION_QUERY = window.matchMedia("(prefers-reduced-motion: reduce)");

export function prefersReducedMotion() {
  return REDUCED_MOTION_QUERY.matches;
}

/**
 * Apple's exponential-decay momentum projection.
 * decelerationRate ~ 0.998 for smooth glide, 0.99 for snappier snap.
 */
export function project(velocityPxPerSec, decelerationRate = 0.998) {
  return ((velocityPxPerSec / 1000) * decelerationRate) / (1 - decelerationRate);
}

/**
 * Apple's progressive rubber-banding formula for soft boundaries.
 */
export function rubberband(overshoot, dimension, constant = 0.55) {
  const safeDim = Math.max(dimension, 1);
  return (overshoot * safeDim * constant) / (safeDim + constant * Math.abs(overshoot));
}

export class VelocityTracker {
  constructor(windowMs = 100) {
    this.windowMs = windowMs;
    this.samples = [];
  }

  reset() {
    this.samples.length = 0;
  }

  add(x, y, t = performance.now()) {
    this.samples.push({ x, y, t });
    const cutoff = t - this.windowMs;
    while (this.samples.length > 2 && this.samples[0].t < cutoff) {
      this.samples.shift();
    }
  }

  getVelocity() {
    if (this.samples.length < 2) return { vx: 0, vy: 0 };
    const now = performance.now();
    const last = this.samples[this.samples.length - 1];
    // If finger paused > 70ms before release, velocity decays to zero
    if (now - last.t > 70) return { vx: 0, vy: 0 };

    const first = this.samples[0];
    const dt = (last.t - first.t) / 1000;
    if (dt <= 0.001) return { vx: 0, vy: 0 };

    return {
      vx: (last.x - first.x) / dt,
      vy: (last.y - first.y) / dt
    };
  }
}

export class Spring {
  constructor({
    value = 0,
    target = value,
    velocity = 0,
    damping = 1.0,
    response = 0.36,
    precision = 0.001
  } = {}) {
    this.value = value;
    this.target = target;
    this.velocity = velocity;
    this.damping = damping;
    this.response = response;
    this.precision = precision;
  }

  snap(value) {
    this.value = value;
    this.target = value;
    this.velocity = 0;
  }

  setTarget(target, opts = {}) {
    this.target = target;
    if (opts.damping !== undefined) this.damping = opts.damping;
    if (opts.response !== undefined) this.response = opts.response;
    if (opts.velocity !== undefined) this.velocity = opts.velocity;

    if (prefersReducedMotion()) {
      this.value = target;
      this.velocity = 0;
    }
  }

  step(dt) {
    if (prefersReducedMotion()) {
      this.value = this.target;
      this.velocity = 0;
      return false;
    }

    const clampedDt = Math.min(dt, 0.05);
    const omega = (2 * Math.PI) / Math.max(this.response, 0.05);
    const stiffness = omega * omega;
    const dampingCoeff = 2 * this.damping * omega;

    // Sub-step for numerical stability at any refresh rate
    const subSteps = Math.max(1, Math.ceil(clampedDt / 0.004));
    const h = clampedDt / subSteps;

    for (let i = 0; i < subSteps; i++) {
      const displacement = this.value - this.target;
      const accel = -stiffness * displacement - dampingCoeff * this.velocity;
      this.velocity += accel * h;
      this.value += this.velocity * h;
    }

    const settled =
      Math.abs(this.value - this.target) < this.precision &&
      Math.abs(this.velocity) < this.precision * 10;

    if (settled) {
      this.value = this.target;
      this.velocity = 0;
      return false;
    }
    return true;
  }
}

/**
 * Shared display-synced animation loop (requestAnimationFrame)
 */
export class SpringRunner {
  constructor() {
    this.tasks = new Set();
    this.rafId = null;
    this.lastTime = 0;
    this._tick = this._tick.bind(this);
  }

  add(task) {
    this.tasks.add(task);
    if (!this.rafId) {
      this.lastTime = performance.now();
      this.rafId = requestAnimationFrame(this._tick);
    }
  }

  remove(task) {
    this.tasks.delete(task);
  }

  _tick(now) {
    const dt = Math.min((now - this.lastTime) / 1000, 0.05);
    this.lastTime = now;

    for (const task of Array.from(this.tasks)) {
      const keepAlive = task(dt, now);
      if (!keepAlive) {
        this.tasks.delete(task);
      }
    }

    if (this.tasks.size > 0) {
      this.rafId = requestAnimationFrame(this._tick);
    } else {
      this.rafId = null;
    }
  }
}

export const runner = new SpringRunner();
