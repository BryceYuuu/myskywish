/** A bounded set of flights. Rendering and motion preferences belong to the caller. */
export interface LanternFlowSlot {
  /** Stable rendering key; a new wish replaces this flight only while invisible. */
  readonly key: number;
  id: string;
  variant: number;
  age: number;
  duration: number;
  generation: number;
}

export interface LanternFlowState {
  readonly slots: LanternFlowSlot[];
  readonly total: number;
  readonly capacity: number;
  /** A fixed-size FIFO ring containing only wishes outside the displayed slots. */
  readonly waiting: string[];
  cursor: number;
}

export interface LanternFlightSample {
  x: number;
  y: number;
  opacity: number;
  scale: number;
  tilt: number;
}

const TAU = Math.PI * 2;
const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));
const smooth = (value: number) => { const t = clamp(value, 0, 1); return t * t * (3 - 2 * t); };

function hashId(id: string): number {
  let hash = 2166136261;
  for (let i = 0; i < id.length; i++) hash = Math.imul(hash ^ id.charCodeAt(i), 16777619);
  return hash >>> 0;
}

function mix(value: number): number {
  let hash = value >>> 0;
  hash = Math.imul(hash ^ (hash >>> 16), 0x7feb352d);
  hash = Math.imul(hash ^ (hash >>> 15), 0x846ca68b);
  return (hash ^ (hash >>> 16)) >>> 0;
}

const unit = (seed: number, salt: number) => mix(seed ^ salt) / 0x100000000;
const flightSeed = (slot: LanternFlowSlot) => mix(slot.variant ^ Math.imul(slot.generation + 1, 0x9e3779b9));

type Entry = { id: string; hash: number };
type IdTrie = { entry?: Entry; children: Map<number, IdTrie> };

/** Four byte-radix passes avoid sorting the entire catalogue on every input change. */
function orderedIds(ids: readonly string[]): Entry[] {
  let ordered = Array.from(new Set(ids.filter(id => id.length > 0)), id => ({ id, hash: hashId(id) }));
  let scratch = new Array<Entry>(ordered.length);
  for (let shift = 0; shift < 32; shift += 8) {
    const offsets = new Uint32Array(256);
    for (const entry of ordered) offsets[(entry.hash >>> shift) & 255]++;
    let offset = 0;
    for (let i = 0; i < 256; i++) { const size = offsets[i]; offsets[i] = offset; offset += size; }
    for (const entry of ordered) scratch[offsets[(entry.hash >>> shift) & 255]++] = entry;
    [ordered, scratch] = [scratch, ordered];
  }
  // Hash collisions must not make reversing the API's input change the queue.
  // Only collisions need a trie; its alphabet is bounded to UTF-16 code units.
  for (let start = 0; start < ordered.length;) {
    let end = start + 1;
    while (end < ordered.length && ordered[end].hash === ordered[start].hash) end++;
    if (end - start > 1) {
      const root: IdTrie = { children: new Map() };
      for (let i = start; i < end; i++) {
        const entry = ordered[i];
        let node = root;
        for (let c = 0; c < entry.id.length; c++) {
          const code = entry.id.charCodeAt(c);
          let child = node.children.get(code);
          if (!child) { child = { children: new Map() }; node.children.set(code, child); }
          node = child;
        }
        node.entry = entry;
      }
      const stack = [root];
      let write = start;
      while (stack.length) {
        const node = stack.pop()!;
        if (node.entry) ordered[write++] = node.entry;
        for (const code of Array.from(node.children.keys()).sort((a, b) => b - a)) stack.push(node.children.get(code)!);
      }
    }
    start = end;
  }
  return ordered;
}

function initialPhase(slot: LanternFlowSlot, count: number, fadingDepartures: boolean): number {
  const departing = fadingDepartures && count >= 6 ? Math.max(1, Math.floor(count * .16)) : 0;
  const visible = count - departing;
  if (slot.key >= visible) return .88 + .06 * (slot.key - visible + 1) / departing;
  return .14 + .55 * (slot.key + .25 + .5 * unit(flightSeed(slot), 0x85ebca6b)) / visible;
}

function resetFlight(slot: LanternFlowSlot, id: string): void {
  slot.id = id;
  slot.variant = hashId(id);
  slot.duration = 45 + 35 * unit(flightSeed(slot), 0xc2b2ae35);
  slot.age = 0;
}

function rotateSlot(state: LanternFlowState, slot: LanternFlowSlot): void {
  let nextId = slot.id;
  if (state.waiting.length) {
    nextId = state.waiting[state.cursor];
    state.waiting[state.cursor] = slot.id;
    state.cursor = (state.cursor + 1) % state.waiting.length;
  }
  slot.generation++;
  resetFlight(slot, nextId);
}

/**
 * Input work is linear in the catalogue and its ID text; each frame is O(capacity).
 * Slots/slot objects retain their identities. Do not mutate their queue or timing fields.
 */
export function createLanternFlow(ids: readonly string[], capacity: number): LanternFlowState {
  const ordered = orderedIds(ids);
  const limit = Number.isNaN(capacity) ? 0 : clamp(Math.trunc(capacity), 0, 36);
  const count = Math.min(ordered.length, limit);
  const slots = ordered.slice(0, count).map(({ id }, key) => {
    const slot: LanternFlowSlot = { key, id, variant: 0, age: 0, duration: 0, generation: 0 };
    resetFlight(slot, id);
    slot.age = slot.duration * initialPhase(slot, count, true);
    return slot;
  });
  return { slots, total: ordered.length, capacity: count, waiting: ordered.slice(count).map(entry => entry.id), cursor: 0 };
}

/**
 * Returns true when at least one slot starts a new flight (even for a one-wish pool).
 * A flight first reaches an invisible top frame. Only a subsequent advance recycles it
 * at the invisible bottom, so a late frame never swaps readable content mid-flight.
 * Large deltas finish at most one flight per slot; they do not skip unseen wishes.
 */
export function advanceLanternFlow(state: LanternFlowState, deltaSeconds: number): boolean {
  if (!Number.isFinite(deltaSeconds) || deltaSeconds <= 0) return false;
  let replaced = false;
  for (const slot of state.slots) {
    if (slot.age >= slot.duration) { rotateSlot(state, slot); replaced = true; }
    else slot.age = Math.min(slot.duration, slot.age + deltaSeconds);
  }
  return replaced;
}

/** Explicit still-mode navigation: replace a batch without needing an animation clock. */
export function nextLanternFlow(state: LanternFlowState): void {
  if (!state.slots.length || !state.waiting.length) return;
  for (const slot of state.slots) {
    rotateSlot(state, slot);
    slot.age = slot.duration * initialPhase(slot, state.slots.length, false);
  }
}

/** Normalized coordinates: y=1 is the bottom and y=0 is the fully faded top. */
export function sampleLanternFlight(slot: LanternFlowSlot): LanternFlightSample {
  const phase = clamp(slot.age / slot.duration, 0, 1);
  const seed = flightSeed(slot);
  const age = phase * slot.duration;
  const offset = TAU * unit(seed, 0x27d4eb2f);
  const drift = .035 * Math.sin(age * TAU / (21 + 13 * unit(seed, 0x165667b1)) + offset)
    + .018 * Math.sin(age * TAU / (37 + 16 * unit(seed, 0xd3a2646c)) + offset * .63);
  // The derivative of this small perturbation is < .114, so ascent never reverses.
  const travel = phase + .012 * Math.sin(TAU * phase + offset) * Math.sin(Math.PI * phase);
  // Golden-ratio horizontal lanes prevent adjacent lanterns from clumping in one column
  // while keeping baseX + max drift (0.053) cleanly inside [0.06, 0.94].
  const lane = ((slot.key * 0.61803398875 + slot.generation * 0.38196601125) % 1 + 1) % 1;
  const jitter = (unit(seed, 0xfd7046c5) - .5) * .04;
  return {
    x: clamp(.14 + .72 * lane + jitter + drift, .06, .94),
    y: clamp(1 - travel, 0, 1),
    opacity: smooth(phase / .12) * (1 - smooth((phase - .72) / .28)),
    scale: 1.06 - .36 * smooth(phase),
    tilt: 3.8 * Math.sin(age * TAU / (12 + 9 * unit(seed, 0xb55a4f09)) + offset),
  };
}
