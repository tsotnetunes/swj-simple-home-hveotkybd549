// How things move in the second set of models (scene.js): curved paths, dots that are born,
// travel at their own pace and are taken in at the far end, springs for weight, and rings
// that spread where something lands. Nothing here makes a new object per frame.
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  InstancedMesh,
  Line,
  LineBasicMaterial,
  Matrix4,
  MeshBasicMaterial,
  Quaternion,
  SphereGeometry,
  Vector3,
} from 'three'

export const clamp01 = (t) => (t < 0 ? 0 : t > 1 ? 1 : t)
/** How far `p` is through the part of a move that runs from `a` to `b` (both 0 to 1). */
export const stage = (p, a, b) => clamp01((p - a) / (b - a))
/** Slow, fast, slow. */
export const inOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
/** Fast, then slow. */
export const easeOut = (t) => 1 - Math.pow(1 - t, 3)
/** Fast, a little too far, and back. */
export const outBack = (t, s = 1.3) => 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2)
/** Slow to start, then fast, a little too far, and back: how a thing with weight arrives. */
export const settle = (t, s = 1.3) => outBack(t * t * (3 - 2 * t), s)
/** The same numbers every time, from a seed: each dot keeps its own pace from frame to frame. */
export const rng = (seed) => () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return seed / 4294967296
}
/** A slow wander between -1 and 1 that does not repeat for a long while. */
export const drift = (t, k = 0) => Math.sin(t * 0.83 + k * 12.9) * 0.5 + Math.sin(t * 1.37 + k * 4.1) * 0.3 + Math.sin(t * 2.31 + k * 7.7) * 0.2

/** A weight on a spring: `kick` it and it swings back to rest. */
export class Spring {
  constructor(stiffness = 150, damping = 12) {
    this.x = 0
    this.v = 0
    this.to = 0
    this.k = stiffness
    this.c = damping
  }
  kick(speed) {
    this.v += speed
  }
  step(dt) {
    const steps = dt > 0.02 ? 3 : 1
    const h = Math.min(dt, 0.05) / steps
    for (let i = 0; i < steps; i += 1) {
      this.v += (-this.k * (this.x - this.to) - this.c * this.v) * h
      this.x += this.v * h
    }
    return this.x
  }
  rest(value = this.to) {
    this.to = value
    this.x = value
    this.v = 0
  }
}

const STEPS = 7 // points drawn for each straight piece and each rounded corner

/**
 * A smooth path that a line is drawn on and dots travel. Its control points may move every
 * frame; call `build()` after moving them.
 *   two points      an arc from one to the other, bent by `bend` at its middle
 *   more points     the corners in between are rounded off by `round`
 */
export class Route {
  constructor(count, { round = 0.4, samples = 28 } = {}) {
    this.points = Array.from({ length: count }, () => new Vector3())
    this.bend = new Vector3()
    this.round = round
    this.n = count === 2 ? samples + 1 : (count - 1) * STEPS + (count - 2) * STEPS + 1
    this.xyz = new Float32Array(this.n * 3)
    this.run = new Float32Array(this.n) // length of the path up to each point
    this.total = 0
    this.geometry = null
    this.shown = 1
  }
  put(i, x, y, z) {
    this.xyz[i * 3] = x
    this.xyz[i * 3 + 1] = y
    this.xyz[i * 3 + 2] = z
  }
  build() {
    const p = this.points
    let n = 0
    if (p.length === 2) {
      // a quadratic curve through a middle point that is pushed off the straight line
      const cx = (p[0].x + p[1].x) / 2 + this.bend.x * 2
      const cy = (p[0].y + p[1].y) / 2 + this.bend.y * 2
      const cz = (p[0].z + p[1].z) / 2 + this.bend.z * 2
      for (; n < this.n; n += 1) {
        const t = n / (this.n - 1)
        const a = (1 - t) * (1 - t)
        const b = 2 * (1 - t) * t
        const c = t * t
        this.put(n, a * p[0].x + b * cx + c * p[1].x, a * p[0].y + b * cy + c * p[1].y, a * p[0].z + b * cz + c * p[1].z)
      }
    } else {
      // straight pieces, each corner cut short on both sides and joined by a curve
      let fx = p[0].x
      let fy = p[0].y
      let fz = p[0].z
      for (let i = 1; i < p.length; i += 1) {
        const last = i === p.length - 1
        const before = p[i].distanceTo(p[i - 1])
        const after = last ? 0 : p[i + 1].distanceTo(p[i])
        const cut = last ? 0 : Math.min(this.round, before * 0.45, after * 0.45)
        const k = before ? 1 - cut / before : 1
        // where this straight piece ends: short of the corner
        const tx = p[i - 1].x + (p[i].x - p[i - 1].x) * k
        const ty = p[i - 1].y + (p[i].y - p[i - 1].y) * k
        const tz = p[i - 1].z + (p[i].z - p[i - 1].z) * k
        for (let s = i === 1 ? 0 : 1; s <= STEPS; s += 1) {
          const t = s / STEPS
          this.put(n, fx + (tx - fx) * t, fy + (ty - fy) * t, fz + (tz - fz) * t)
          n += 1
        }
        if (last) break
        // round the corner: from the cut on this side to the cut on the next
        const j = after ? cut / after : 0
        const gx = p[i].x + (p[i + 1].x - p[i].x) * j
        const gy = p[i].y + (p[i + 1].y - p[i].y) * j
        const gz = p[i].z + (p[i + 1].z - p[i].z) * j
        for (let s = 1; s <= STEPS; s += 1) {
          const t = s / STEPS
          const a = (1 - t) * (1 - t)
          const b = 2 * (1 - t) * t
          const c = t * t
          this.put(n, a * tx + b * p[i].x + c * gx, a * ty + b * p[i].y + c * gy, a * tz + b * p[i].z + c * gz)
          n += 1
        }
        fx = gx
        fy = gy
        fz = gz
      }
    }
    this.run[0] = 0
    for (let i = 1; i < this.n; i += 1) {
      const dx = this.xyz[i * 3] - this.xyz[i * 3 - 3]
      const dy = this.xyz[i * 3 + 1] - this.xyz[i * 3 - 2]
      const dz = this.xyz[i * 3 + 2] - this.xyz[i * 3 - 1]
      this.run[i] = this.run[i - 1] + Math.sqrt(dx * dx + dy * dy + dz * dz)
    }
    this.total = this.run[this.n - 1]
    if (this.geometry) this.geometry.attributes.position.needsUpdate = true
    return this
  }
  /** The point `u` of the way along (0 to 1, by length), written into `out`. */
  at(u, out) {
    const want = clamp01(u) * this.total
    let i = 1
    while (i < this.n - 1 && this.run[i] < want) i += 1
    const span = this.run[i] - this.run[i - 1]
    const t = span > 1e-9 ? (want - this.run[i - 1]) / span : 0
    const a = (i - 1) * 3
    const b = i * 3
    return out.set(this.xyz[a] + (this.xyz[b] - this.xyz[a]) * t, this.xyz[a + 1] + (this.xyz[b + 1] - this.xyz[a + 1]) * t, this.xyz[a + 2] + (this.xyz[b + 2] - this.xyz[a + 2]) * t)
  }
  /** A line that follows this path. `draw(0.5)` shows the first half of it. */
  line(material) {
    this.geometry = new BufferGeometry()
    this.geometry.setAttribute('position', new BufferAttribute(this.xyz, 3))
    const line = new Line(this.geometry, material)
    line.frustumCulled = false
    return line
  }
  draw(part) {
    this.shown = clamp01(part)
    if (this.geometry) this.geometry.setDrawRange(0, this.shown <= 0 ? 0 : Math.max(2, Math.round(this.shown * (this.n - 1)) + 1))
  }
}

const UP = new Vector3(0, 1, 0)
const TAILS = 2
const TAIL = 0.045 // how far behind the head each piece of the tail is, in life

/** How strong a dot is, from how much it belongs to the thing in view (`loud`, 0 to 1): 0 is
 *  a bead, 1 the full dot. Between the two it changes size and colour, never kind. */
const strength = (loud) => stage(loud, 0.4, 0.6)

/**
 * Every moving dot of one model. The dots of the thing in view are coral, with a short tail
 * and a soft glow. The dots of everything else are beads: small, round, pale, one plain
 * colour, exactly on their line, all at an even size. A dot is one ball at every moment,
 * whatever its strength: a dark ball inside a red glow, longer than it is wide and
 * wandering off its line, is what an insect looks like.
 * A stream of dots runs along a Route: a dot is born at the start, picks up speed, slows
 * down, and is taken in at the end. It never jumps back; the next one is born instead.
 */
export class Flow {
  constructor(world, { accent, bead }, capacity = 40) {
    const ball = new SphereGeometry(1, 20, 14)
    this.balls = new InstancedMesh(ball, new MeshBasicMaterial({ color: 0xffffff }), capacity * (2 + TAILS))
    this.glow = new InstancedMesh(ball, new MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.17, depthWrite: false }), capacity)
    for (const mesh of [this.balls, this.glow]) {
      mesh.frustumCulled = false
      mesh.count = 0
      world.add(mesh)
    }
    this.accent = new Color(accent)
    this.bead = new Color(bead)
    this.tint = new Color()
    this.balls.setColorAt(0, this.accent) // makes the list of colours
    this.streams = []
    this.matrix = new Matrix4()
    this.turn = new Quaternion()
    this.size = new Vector3()
    this.here = new Vector3()
    this.next = new Vector3()
    this.aim = new Vector3()
    this.side = new Vector3()
    this.time = 0
    /** The furthest any full-size dot has gone between two frames, as a part of its path: a check that no dot jumps. */
    this.leap = 0
  }
  setColors(accent, bead) {
    this.accent.set(accent)
    this.bead.set(bead)
    this.glow.material.color.set(accent)
  }
  /**
   * Dots along `route`. `count` of them share a round of `period` seconds, each spending
   * `travel` of it on the way. `loud()` says how much they belong to the thing in view (0 to
   * 1), `on()` whether new ones may be born, `show()` how much of them to draw (0 to 1).
   * `back` runs the route from its end. `onLeave`, `onPass` (at the middle) and `onArrive`
   * are told which dot, and how loud it is.
   */
  stream(route, { count = 2, period = 3, travel = 0.6, size = 0.085, seed = 1, wander = 0.07, back = false, from = 0, to = 1, pass = 0.5, loud, on, show, onLeave, onPass, onArrive } = {}) {
    const random = rng(seed * 7919 + 13)
    // the dots of one stream keep the same pace and an even distance, so two never bunch up
    const pace = 0.86 + random() * 0.32
    const start = random()
    const dots = Array.from({ length: count }, (_, k) => ({
      phase: (start + (k + random() * 0.16) / count) % 1,
      pace,
      big: 0.82 + random() * 0.36,
      key: random() * 100,
      was: -1,
      alive: false,
      life: -1,
      spot: new Vector3(),
    }))
    // how much of the stream is drawn: it follows `show()` quickly, so dots shrink away and are not cut off
    const made = { shown: 0, route, dots, period, travel, size, wander, back, from, to, pass, loud, on, show, onLeave, onPass, onArrive }
    this.streams.push(made)
    return made
  }
  begin(time) {
    this.time = time
    this.balls.count = 0
    this.glow.count = 0
  }
  /** Adds one ball to the frame, its matrix already in `this.matrix`. */
  add(color) {
    if (this.balls.count >= this.balls.instanceMatrix.count) return
    this.balls.setMatrixAt(this.balls.count, this.matrix)
    this.balls.setColorAt(this.balls.count, color)
    this.balls.count += 1
  }
  /** One plain dot at a point (for something that moves in its own way). */
  dot(point, size, loud = 1, stretch = 0, along = null) {
    const strong = strength(loud)
    this.turn.identity()
    if (along && stretch > 0.01) this.turn.setFromUnitVectors(UP, along)
    const r = size * (0.62 * (1 - strong) + loud * strong)
    this.matrix.compose(point, this.turn, this.size.set(r, r * (1 + stretch), r))
    this.add(this.tint.copy(this.bead).lerp(this.accent, strong))
    if (strong > 0.02 && this.glow.count < this.glow.instanceMatrix.count) {
      const halo = size * loud * strong * 2.5
      this.matrix.compose(point, this.turn, this.size.set(halo, halo * (1 + stretch * 0.6), halo))
      this.glow.setMatrixAt(this.glow.count, this.matrix)
      this.glow.count += 1
    }
  }
  /** One dot of a journey along `route`, `life` of the way through it (0 to 1). */
  ride(route, life, { size = 0.085, loud = 1, key = 0, wander = 0.07, back = false, from = 0, to = 1 } = {}) {
    if (life <= 0 || life >= 1) return
    // its pace: gathers speed, runs, slows; and its size: grows out of the start, sinks into the end
    const place = (l) => {
      const eased = l * 0.3 + inOut(l) * 0.7
      const u = from + (to - from) * eased
      return back ? 1 - u : u
    }
    const grown = (l) => outBack(stage(l, 0, 0.16)) * (1 - Math.pow(stage(l, 0.86, 1), 2))
    route.at(place(life), this.here)
    route.at(place(Math.min(1, life + 0.02)), this.next)
    this.aim.copy(this.next).sub(this.here)
    const speed = this.aim.length() / (0.02 * Math.max(route.total * Math.abs(to - from), 1e-6))
    if (speed > 1e-6) this.aim.normalize()
    else this.aim.copy(UP)
    // a small wander off the line, none at either end, and none for a bead
    const strong = strength(loud)
    this.side.crossVectors(this.aim, UP)
    if (this.side.lengthSq() < 1e-6) this.side.set(1, 0, 0)
    this.side.normalize()
    const off = Math.sin(Math.PI * life) * wander * strong
    this.here.addScaledVector(this.side, drift(this.time * 0.9, key) * off)
    this.here.y += drift(this.time * 0.7, key + 31) * off * 0.5
    const stretch = Math.min(0.9, speed * 0.38) * strong
    this.dot(this.here, size * grown(life), loud, stretch, this.aim)
    if (strong <= 0.02) return
    for (let n = 1; n <= TAILS; n += 1) {
      const behind = life - TAIL * n
      if (behind <= 0) break
      route.at(place(behind), this.next)
      this.next.addScaledVector(this.side, drift(this.time * 0.9, key) * Math.sin(Math.PI * behind) * wander * strong)
      const small = size * loud * strong * grown(behind) * (n === 1 ? 0.66 : 0.4)
      this.matrix.compose(this.next, this.turn.identity(), this.size.set(small, small, small))
      this.add(this.accent)
    }
  }
  /** Every stream moves on to `time`; `still` draws them where they stand, with no events. */
  update(time, still, dt = 0) {
    for (const s of this.streams) {
      const want = s.show ? s.show() : 1
      s.shown = still ? want : s.shown + (want - s.shown) * (1 - Math.exp(-dt * 14))
      const show = s.shown
      const on = s.on ? s.on() : true
      const loud = s.loud ? clamp01(s.loud()) : 1
      s.dots.forEach((dot, k) => {
        const round = (time * dot.pace) / s.period + dot.phase
        const now = round - Math.floor(round)
        if (still) dot.alive = on
        else if (dot.was >= 0) {
          if (now < dot.was) {
            // a new round: a dot is born, if dots may be born now
            dot.alive = on
            if (on) s.onLeave?.(k, loud)
          }
          if (dot.alive && dot.was < s.travel * s.pass && now >= s.travel * s.pass) s.onPass?.(k, loud)
          if (dot.alive && dot.was < s.travel && now >= s.travel) s.onArrive?.(k, loud)
        }
        dot.was = now
        if (!dot.alive || show <= 0.01 || now >= s.travel) {
          dot.life = -1
          return
        }
        const life = now / s.travel
        // (beads are all one size; the dots of the thing in view each have their own)
        const own = 1 + (dot.big - 1) * strength(loud)
        this.ride(s.route, life, { size: s.size * own * show, loud, key: dot.key, wander: s.wander, back: s.back, from: s.from, to: s.to })
        // (while it is full size, how far did it go since the last frame?)
        if (show > 0.99 && dot.life > 0.2 && life < 0.8 && life > dot.life) this.leap = Math.max(this.leap, this.here.distanceTo(dot.spot) / (s.route.total || 1))
        dot.life = life
        dot.spot.copy(this.here)
      })
    }
  }
  end() {
    this.balls.instanceMatrix.needsUpdate = true
    this.balls.instanceColor.needsUpdate = true
    this.glow.instanceMatrix.needsUpdate = true
  }
}

/** Rings that spread and fade where something lands: flat on a plate, or upright on the glass. */
export class Ripples {
  constructor(world, color, count = 8) {
    const points = []
    for (let i = 0; i <= 48; i += 1) points.push(new Vector3(Math.cos((i / 48) * Math.PI * 2), 0, Math.sin((i / 48) * Math.PI * 2)))
    const circle = new BufferGeometry().setFromPoints(points)
    this.rings = Array.from({ length: count }, () => {
      const line = new Line(circle, new LineBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false }))
      line.visible = false
      line.frustumCulled = false
      world.add(line)
      return { line, age: 1, life: 1, size: 1, strength: 1 }
    })
    this.turn = 0
  }
  ring(point, { size = 0.8, upright = false, life = 0.95, strength = 0.8 } = {}) {
    const ring = this.rings[this.turn]
    this.turn = (this.turn + 1) % this.rings.length
    ring.line.position.copy(point)
    ring.line.rotation.set(0, 0, upright ? Math.PI / 2 : 0)
    Object.assign(ring, { age: 0, life, size, strength })
    ring.line.visible = true
  }
  update(dt) {
    for (const ring of this.rings) {
      if (!ring.line.visible) continue
      ring.age += dt
      const p = ring.age / ring.life
      if (p >= 1) {
        ring.line.visible = false
        continue
      }
      ring.line.scale.setScalar(ring.size * (0.5 + 1.05 * easeOut(p)))
      ring.line.material.opacity = ring.strength * Math.pow(1 - p, 1.6)
    }
  }
  clear() {
    for (const ring of this.rings) ring.line.visible = false
  }
}
