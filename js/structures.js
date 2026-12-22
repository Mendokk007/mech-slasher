/* O(1) Constant-Time Object Pool via Intrusive Free-List Index Stack */
export class ObjectPool {
  constructor(capacity, factory) {
    this.capacity = capacity;
    this.items = Array.from({ length: capacity }, (_, idx) => {
      const obj = factory(idx);
      obj._poolIdx = idx;
      obj.active = false;
      return obj;
    });
    this.freeStack = new Int16Array(capacity);
    this.freeTop = capacity;
    for (let i = 0; i < capacity; i++) {
      this.freeStack[i] = capacity - 1 - i;
    }
  }

  acquire() {
    if (this.freeTop === 0) return null;
    const idx = this.freeStack[--this.freeTop];
    const obj = this.items[idx];
    obj.active = true;
    return obj;
  }

  release(obj) {
    if (!obj || !obj.active) return;
    obj.active = false;
    this.freeStack[this.freeTop++] = obj._poolIdx;
  }

  forEachActive(fn) {
    for (let i = 0; i < this.capacity; i++) {
      if (this.items[i].active) fn(this.items[i], i);
    }
  }

  clear() {
    this.freeTop = this.capacity;
    for (let i = 0; i < this.capacity; i++) {
      this.items[i].active = false;
      this.freeStack[i] = this.capacity - 1 - i;
    }
  }
}

/* Zero-Allocation Circular Buffer using TypedArrays for Missile Contrails */
export class TrailRingBuffer {
  constructor(capacity) {
    this.capacity = capacity;
    this.xs = new Float32Array(capacity);
    this.ys = new Float32Array(capacity);
    this.head = 0;
    this.size = 0;
  }

  push(x, y) {
    this.xs[this.head] = x;
    this.ys[this.head] = y;
    this.head = (this.head + 1) % this.capacity;
    if (this.size < this.capacity) this.size++;
  }

  clear() {
    this.head = 0;
    this.size = 0;
  }

  forEachOrdered(fn) {
    const start = (this.head - this.size + this.capacity) % this.capacity;
    for (let i = 0; i < this.size; i++) {
      const idx = (start + i) % this.capacity;
      fn(this.xs[idx], this.ys[idx], i);
    }
  }

  /* Closure-free ordered accessors (i = 0 is oldest point) for hot render loops */
  xAt(i) { return this.xs[(this.head - this.size + i + this.capacity) % this.capacity]; }
  yAt(i) { return this.ys[(this.head - this.size + i + this.capacity) % this.capacity]; }
}

/* Zero-Overflow 2D Uniform Spatial Grid using Intrusive Int16Array Linked Lists */
export class SpatialGrid2D {
  constructor(cols = 8, rows = 6, maxEntities = 128) {
    this.cols = cols;
    this.rows = rows;
    this.cellCount = cols * rows;
    this.cellHead = new Int16Array(this.cellCount);
    this.nextNode = new Int16Array(maxEntities);
    this.entities = new Array(maxEntities);
    this.clear();
  }

  clear() {
    this.cellHead.fill(-1);
  }

  insert(normX, normY, entity) {
    const idx = entity._poolIdx;
    const u = Math.max(0, Math.min(0.9999, (normX + 1) * 0.5));
    const v = Math.max(0, Math.min(0.9999, (normY + 1) * 0.5));
    const c = (u * this.cols) | 0;
    const r = (v * this.rows) | 0;
    const cell = r * this.cols + c;

    this.entities[idx] = entity;
    this.nextNode[idx] = this.cellHead[cell];
    this.cellHead[cell] = idx;
  }

  queryBox(normX, normY, halfW, halfH, fn) {
    const u0 = Math.max(0, Math.min(0.9999, ((normX - halfW) + 1) * 0.5));
    const u1 = Math.max(0, Math.min(0.9999, ((normX + halfW) + 1) * 0.5));
    const v0 = Math.max(0, Math.min(0.9999, ((normY - halfH) + 1) * 0.5));
    const v1 = Math.max(0, Math.min(0.9999, ((normY + halfH) + 1) * 0.5));

    const c0 = (u0 * this.cols) | 0;
    const c1 = (u1 * this.cols) | 0;
    const r0 = (v0 * this.rows) | 0;
    const r1 = (v1 * this.rows) | 0;

    for (let r = r0; r <= r1; r++) {
      const rowOffset = r * this.cols;
      for (let c = c0; c <= c1; c++) {
        let idx = this.cellHead[rowOffset + c];
        while (idx !== -1) {
          const next = this.nextNode[idx];
          fn(this.entities[idx]);
          idx = next;
        }
      }
    }
  }
}

/* Closure-free box query: appends hits into a caller-owned preallocated array, returns hit count.
   Added as a zero-allocation companion to SpatialGrid2D.queryBox (kept for compatibility). */
SpatialGrid2D.prototype.queryBoxInto = function (normX, normY, halfW, halfH, out) {
  const u0 = Math.max(0, Math.min(0.9999, ((normX - halfW) + 1) * 0.5));
  const u1 = Math.max(0, Math.min(0.9999, ((normX + halfW) + 1) * 0.5));
  const v0 = Math.max(0, Math.min(0.9999, ((normY - halfH) + 1) * 0.5));
  const v1 = Math.max(0, Math.min(0.9999, ((normY + halfH) + 1) * 0.5));
  const c0 = (u0 * this.cols) | 0;
  const c1 = (u1 * this.cols) | 0;
  const r0 = (v0 * this.rows) | 0;
  const r1 = (v1 * this.rows) | 0;
  let n = 0;
  for (let r = r0; r <= r1; r++) {
    const rowOffset = r * this.cols;
    for (let c = c0; c <= c1; c++) {
      let idx = this.cellHead[rowOffset + c];
      while (idx !== -1) {
        out[n++] = this.entities[idx];
        idx = this.nextNode[idx];
      }
    }
  }
  return n;
};

/* Lightweight Zero-Dependency Pub/Sub Event Bus */
export class EventBus {
  constructor() {
    this.listeners = new Map();
  }

  on(event, fn) {
    if (!this.listeners.has(event)) this.listeners.set(event, []);
    this.listeners.get(event).push(fn);
  }

  emit(event, payload) {
    const list = this.listeners.get(event);
    if (!list) return;
    for (let i = 0; i < list.length; i++) {
      list[i](payload);
    }
  }
}