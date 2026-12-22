// The homepage's model: a small shop, the four jobs that fill its owner's week, the AI over
// the roof and the owner by the door. A click on it goes to the next step of the story:
//   0  work piles up: sheets of paper keep landing on the four things, and the number on
//      each thing's label goes up, like the unread count on a phone
//   1  AI does the repeat part: the sheets go up to it, one after another, and come back
//      done (each with a tick); the numbers go down to nothing
//   2  you give the OK: one finished piece of work comes down to the owner and waits; when
//      it is approved it goes out through its own app
// What moves here is paper, never a dot.
import {
  BoxGeometry,
  Color,
  CylinderGeometry,
  Euler,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  LineBasicMaterial,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  Quaternion,
  Vector3,
} from 'three'
import { ISO, bump, diamond, lerp, part, radians } from './parts.js'

const PAPER = [0.52, 0.38] // one sheet of paper: its width and its height
const MOST = 7 // the tallest pile

/** Every small sheet of paper of the model, drawn as a few batches: the sheet, a rim a
 *  little larger so white paper shows on a white floor, its lines, and the tick of a
 *  finished one. */
class Papers {
  constructor(world, accent, capacity = 64) {
    const [w, h] = PAPER
    const flat = (wide, deep, x, z, y = 0.014) => new BoxGeometry(wide, 0.008, deep).translate(x, y, z)
    const grey = new MeshBasicMaterial({ color: 0xa3a7b5 })
    const make = (geometry, material, shadow = false) => {
      const mesh = new InstancedMesh(geometry, material, capacity)
      mesh.frustumCulled = false
      mesh.castShadow = shadow
      mesh.count = 0
      world.add(mesh)
      return mesh
    }
    this.rim = new MeshBasicMaterial({ color: 0xb4b8c6 })
    this.accent = new MeshBasicMaterial({ color: accent })
    this.sheet = [
      make(new BoxGeometry(w + 0.028, 0.012, h + 0.028).translate(0, -0.004, 0), this.rim),
      make(new BoxGeometry(w, 0.022, h), new MeshLambertMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.55 }), true),
      make(flat(w * 0.7, 0.034, 0, 0.01), grey),
      make(flat(w * 0.7, 0.034, 0, 0.1), grey),
    ]
    this.raw = [make(flat(w * 0.42, 0.05, -w * 0.14, -0.1), grey)]
    // a finished sheet: its first line in coral, and a tick
    const tick = (length, x, z, turn) => {
      const bar = new BoxGeometry(length, 0.012, 0.05)
      bar.rotateY(turn)
      return bar.translate(x, 0.018, z)
    }
    this.done = [
      make(flat(w * 0.42, 0.05, -w * 0.14, -0.1), this.accent),
      make(tick(0.1, w * 0.235, -0.088, -0.8), this.accent),
      make(tick(0.18, w * 0.325, -0.115, 0.9), this.accent),
    ]
    this.all = [...this.sheet, ...this.raw, ...this.done]
    this.matrix = new Matrix4()
    this.size = new Vector3()
  }
  begin() {
    for (const mesh of this.all) mesh.count = 0
  }
  put(point, turn, size, done) {
    if (size <= 0.01) return
    this.matrix.compose(point, turn, this.size.set(size, size, size))
    for (const mesh of [...this.sheet, ...(done ? this.done : this.raw)]) {
      if (mesh.count >= mesh.instanceMatrix.count) continue
      mesh.setMatrixAt(mesh.count, this.matrix)
      mesh.count += 1
    }
  }
  end() {
    for (const mesh of this.all) mesh.instanceMatrix.needsUpdate = true
  }
}

/** The four jobs as things anyone knows: an envelope, a calendar, an invoice with coins and
 *  a megaphone. Each stands up and faces the camera. `f.material` is the thing itself, which
 *  turns coral when it is picked; `f.strong` a darker part of it; `f.detail` what is printed
 *  on it. Each entry builds one and returns its height. */
function props(p, m) {
  const flat = (geometry, material) => new Mesh(geometry, material)
  /** A bar on the face of a thing, from one point to another. */
  const bar = (x1, y1, x2, y2, thick, z, material) => {
    const length = Math.hypot(x2 - x1, y2 - y1)
    const geometry = new BoxGeometry(length + thick * 0.6, thick, 0.012)
    geometry.rotateZ(Math.atan2(y2 - y1, x2 - x1))
    return flat(geometry.translate((x1 + x2) / 2, (y1 + y2) / 2, z), material)
  }
  return [
    // messages: an envelope, with another behind it
    (g, f) => {
      const back = p.box(1.02, 0.68, 0.07, 0.12, 0.22, -0.2, f.material, m.edge)
      back.rotation.z = -0.1
      g.add(back)
      g.add(p.box(1.08, 0.72, 0.09, -0.04, 0.02, 0, f.material, m.edge))
      const z = 0.05
      g.add(bar(-0.55, 0.7, -0.04, 0.33, 0.04, z, f.detail), bar(0.47, 0.7, -0.04, 0.33, 0.04, z, f.detail))
      return 0.98
    },
    // bookings: a page of a calendar
    (g, f) => {
      g.add(p.box(1.0, 0.94, 0.09, 0, 0.02, 0, f.material, m.edge))
      g.add(p.box(1.0, 0.22, 0.12, 0, 0.74, 0, f.strong, m.edge))
      for (const x of [-0.27, 0.27]) {
        const ring = new Mesh(new CylinderGeometry(0.035, 0.035, 0.2, 14), m.solid)
        ring.position.set(x, 0.98, 0)
        ring.castShadow = true
        g.add(ring)
      }
      for (let row = 0; row < 3; row += 1) {
        for (let col = 0; col < 4; col += 1) {
          const booked = (row * 4 + col) % 5 === 1
          const day = flat(new BoxGeometry(0.13, 0.11, 0.012), booked ? f.mark : f.detail)
          day.position.set((col - 1.5) * 0.22, 0.58 - row * 0.19, 0.05)
          g.add(day)
        }
      }
      return 1.05
    },
    // invoices: a sheet with a total, and a pile of coins
    (g, f) => {
      g.add(p.box(0.76, 1.0, 0.06, -0.2, 0.02, 0, f.material, m.edge))
      const z = 0.036
      g.add(bar(-0.47, 0.86, -0.22, 0.86, 0.06, z, f.detail))
      for (const y of [0.68, 0.56, 0.44]) g.add(bar(-0.47, y, 0.07, y, 0.032, z, f.detail))
      g.add(bar(-0.12, 0.22, 0.07, 0.22, 0.08, z, f.mark))
      for (let i = 0; i < 4; i += 1) g.add(p.drum(0.2, 0.085, 0.47 + (i === 3 ? 0.04 : 0), i * 0.092, 0.12, f.material, m.edge))
      return 1.02
    },
    // marketing: a megaphone
    (g, f) => {
      const horn = new Group()
      const bell = p.solid(new CylinderGeometry(0.4, 0.12, 0.66, 40), 0, 0.33, 0, f.material, m.edge)
      const grip = p.solid(new CylinderGeometry(0.15, 0.15, 0.24, 32), 0, -0.1, 0, f.strong, m.edge)
      horn.add(bell, grip)
      horn.rotation.z = -radians(66)
      horn.position.set(-0.24, 0.55, 0)
      g.add(horn)
      const handle = p.box(0.1, 0.34, 0.1, -0.2, 0.1, 0, f.material, m.edge)
      handle.rotation.z = 0.25
      g.add(handle)
      // the sound it makes
      g.add(bar(0.62, 0.98, 0.76, 1.08, 0.045, 0, f.sound), bar(0.7, 0.76, 0.88, 0.78, 0.045, 0, f.sound), bar(0.64, 0.54, 0.79, 0.46, 0.045, 0, f.sound))
      return 1.05
    },
  ]
}

export function buildShop(world, m, palette, p, kit) {
  const SIZE = 7.1
  const THICK = 0.26
  const REACH = 2.58
  const half = SIZE / 2
  world.add(p.slab(SIZE, THICK, SIZE, 1.0, 0, 0, 0))

  // ---------- the shop, its front to the light ----------
  const shade = new MeshLambertMaterial({ color: 0xc9ccd8 }) // glass, a door, every second stripe
  const shop = new Group()
  shop.position.set(0, THICK, 0)
  const WIDE = 2.0
  const DEEP = 1.5
  const TALL = 1.12
  const FRONT = DEEP / 2
  shop.add(p.box(WIDE, TALL, DEEP, 0, 0, 0))
  shop.add(p.box(WIDE + 0.16, 0.09, DEEP + 0.16, 0, TALL, 0))
  // the sign over the front, with a name on it
  shop.add(p.box(1.36, 0.34, 0.08, 0, TALL + 0.09, FRONT - 0.02))
  const name = new Mesh(new BoxGeometry(0.78, 0.075, 0.012), m.ink)
  name.position.set(0, TALL + 0.27, FRONT + 0.028)
  shop.add(name)
  // a door and a window under the awning, a window in the side
  shop.add(p.box(0.4, 0.72, 0.03, -0.6, 0, FRONT, shade))
  shop.add(p.box(0.98, 0.46, 0.03, 0.34, 0.24, FRONT, shade))
  shop.add(p.box(0.03, 0.46, 0.8, WIDE / 2, 0.36, 0, shade))
  const STRIPES = 8
  for (let i = 0; i < STRIPES; i += 1) {
    const wide = (WIDE + 0.12) / STRIPES
    const stripe = p.box(wide, 0.035, 0.52, 0, 0, 0, i % 2 ? shade : m.solid)
    const hung = new Group()
    hung.add(stripe)
    hung.position.set((i - (STRIPES - 1) / 2) * wide, 0.9, FRONT + 0.24)
    hung.rotation.x = 0.5
    shop.add(hung)
  }
  world.add(shop)

  // ---------- the AI, over the roof; and you, by the door ----------
  const GEM_Y = THICK + TALL + 1.42
  const gem = p.solid(new IcosahedronGeometry(0.62, 0), 0, GEM_Y, 0, m.facet)
  world.add(gem)
  const you = new Group()
  const body = p.pawn(0, 0, 0, m.solid, m.edge)
  body.scale.setScalar(1.6)
  you.add(body)
  you.position.set(1.98, THICK, 1.98)
  world.add(you)

  // ---------- the four jobs ----------
  const hub = new Vector3(0, THICK, 0)
  const makers = props(p, m)
  const papers = new Papers(world, palette.accent)
  const pace = kit.rng(77)
  const callouts = []
  const toCamera = radians(45)
  const focus = diamond(REACH).map(([x, z], i) => {
    const f = part(palette)
    f.strong = new MeshLambertMaterial({ color: 0xc9ccd8 })
    f.detail = new MeshBasicMaterial({ color: 0x9da1b0 })
    f.mark = new MeshBasicMaterial({ color: 0x5d606e })
    f.sound = new MeshBasicMaterial({ color: 0x9da1b0 })
    f.group.position.set(x, THICK, z)
    f.group.add(p.drum(0.9, 0.07, 0, 0, 0))
    f.body = new Group()
    // the thing stands at the back of its stand, the pile of work lies before it
    f.body.position.set(-0.3, 0.07, -0.3)
    f.body.rotation.y = toCamera
    const height = makers[i](f.body, f)
    f.group.add(f.body)
    world.add(f.group)
    // the way up to the AI
    f.wire = new kit.Route(2)
    f.wireLine = f.wire.line(f.link)
    world.add(f.wireLine)
    Object.assign(f, { spot: new Vector3(x, THICK, z), hub, reach: 0.9, height, at: [x, z] })
    callouts.push({ view: 1, narrow: i, under: i, at: f.spot }) // what the AI has just done, under the label
    return f
  })

  // the work of each thing: how many sheets lie on its pile, the number on its label, and
  // the sheets on their way (in: they land; up: the AI takes them; back: they return, done)
  const LIFE = { in: 1.5, up: 1.05, back: 0.95 }
  const lanes = focus.map((f, i) => ({
    stack: [6, 4, 5, 3][i],
    count: [12, 5, 8, 4][i],
    next: 0.4 + i * 0.35,
    moving: [],
    turns: Array.from({ length: MOST + 1 }, () => (pace() - 0.5) * 0.7),
    landed: new kit.Spring(170, 11),
  }))
  const taken = new kit.Spring(150, 9) // the AI takes something in
  const hurry = new kit.Spring(26, 7) // and turns faster for a while
  const hop = new kit.Spring(190, 10) // you, when something happens

  // ---------- step three: the finished work, and the button that sends it ----------
  const card = new Group()
  const CARD = [1.9, 1.24]
  const sheet = p.box(CARD[0], CARD[1], 0.05, 0, 0, 0, m.paper)
  sheet.castShadow = false
  card.add(sheet)
  const row = (wide, thick, y, material) => {
    const line = new Mesh(new BoxGeometry(wide, thick, 0.014).translate(wide / 2, 0, 0), material)
    line.position.set(-CARD[0] / 2 + 0.2, y, 0.034)
    card.add(line)
  }
  row(0.66, 0.095, 0.99, m.accentFlat)
  row(1.5, 0.066, 0.76, m.ink)
  row(1.5, 0.066, 0.58, m.ink)
  row(0.62, 0.066, 0.4, m.ink)
  const button = new Group()
  const disc = new Mesh(new CylinderGeometry(0.25, 0.25, 0.05, 40).rotateX(Math.PI / 2), m.accentFlat)
  const okMark = new Group()
  const whiteFlat = new MeshBasicMaterial({ color: 0xffffff })
  const short = new Mesh(new BoxGeometry(0.13, 0.05, 0.02).rotateZ(-0.8), whiteFlat)
  short.position.set(-0.075, -0.03, 0.035)
  const long = new Mesh(new BoxGeometry(0.25, 0.05, 0.02).rotateZ(0.9), whiteFlat)
  long.position.set(0.045, 0.02, 0.035)
  okMark.add(short, long)
  button.add(disc, okMark)
  button.position.set(CARD[0] / 2 - 0.38, 0.33, 0.04)
  card.add(button)
  card.rotation.y = toCamera
  world.add(card)
  const wayLine = new LineBasicMaterial({ color: palette.accent, transparent: true, opacity: 0 })
  const down = new kit.Route(2) // from the AI to you
  const out = new kit.Route(2) // from you out through the app
  world.add(down.line(wayLine), out.line(wayLine))
  const HOLD = new Vector3(1.62, 1.72, 1.62) // where it waits: over your head, before the shop
  const pressed = new kit.Spring(230, 11)

  // one round of it, in parts of the whole
  const ROUND = 7.6
  const COME = [0.02, 0.17]
  const OK = 0.5
  const GO = [0.56, 0.73]
  let round = 0
  let waits = 0 // how much "waits for your OK" shows
  let sent = 0 // and "sent"
  const above = new Vector3()
  callouts.push({ view: 2, word: 0, at: above, when: () => waits })
  // "sent" goes under the label of the thing it went out through
  focus.forEach((f, i) => callouts.push({ view: 2, word: 1, only: i, under: i, at: f.spot, when: () => sent }))

  // ---------- how it moves ----------
  const lying = new Quaternion()
  const facing = new Quaternion().setFromEuler(new Euler(radians(90 - ISO), toCamera, 0, 'YXZ'))
  const euler = new Euler(0, 0, 0, 'YXZ')
  const turn = new Quaternion()
  const from = new Vector3()
  const to = new Vector3()
  const bend = new Vector3()
  const at = new Vector3()
  const layFlat = (angle) => lying.setFromEuler(euler.set(0, toCamera + angle, 0))
  const pileAt = (i, level, into) => {
    const [x, z] = focus[i].at
    return into.set(x + 0.41, focus[i].group.position.y + 0.09 + level * 0.042, z + 0.41)
  }
  const curve = (t) => {
    const a = (1 - t) * (1 - t)
    const b = 2 * (1 - t) * t
    const c = t * t
    return at.set(a * from.x + b * bend.x + c * to.x, a * from.y + b * bend.y + c * to.y, a * from.z + b * bend.z + c * to.z)
  }
  let gemY = GEM_Y
  /** One sheet on its way, `t` of the way through its journey. */
  const fly = (i, kind, t, angle) => {
    const [x, z] = focus[i].at
    if (kind === 'in') {
      // it drops in from outside, swinging as paper does, and lies down on the pile
      from.set(x * 1.35, 4.1, z * 1.35)
      pileAt(i, lanes[i].stack, to)
      bend.set(x * 1.3 + 0.2, 2.2, z * 1.3 + 0.2)
      curve(t * t * (3 - 2 * t) * 0.45 + t * 0.55)
      const swing = Math.sin(t * 9 + angle * 9) * (1 - t) * 0.34
      turn.copy(facing).slerp(layFlat(angle + swing), kit.stage(t, 0.45, 0.95))
      papers.put(at, turn, kit.outBack(kit.stage(t, 0, 0.18)), false)
      return
    }
    if (kind === 'up') {
      pileAt(i, lanes[i].stack, from)
      to.set(x * 0.1, gemY - 0.1, z * 0.1)
      bend.set(x * 0.95 + 0.2, gemY + 0.15, z * 0.95 + 0.2)
      curve(kit.inOut(t) * 0.6 + t * 0.4)
      turn.copy(layFlat(angle)).slerp(facing, kit.stage(t, 0, 0.35))
      papers.put(at, turn, 1.12 * (1 - Math.pow(kit.stage(t, 0.8, 1), 2)), false)
      return
    }
    from.set(x * 0.1, gemY - 0.1, z * 0.1)
    to.set(x - 0.02, focus[i].group.position.y + 0.72, z - 0.02)
    bend.set(x * 0.8 - 0.1, gemY + 0.5, z * 0.8 - 0.1)
    curve(kit.inOut(t) * 0.6 + t * 0.4)
    papers.put(at, facing, 1.12 * kit.outBack(kit.stage(t, 0, 0.2)) * (1 - Math.pow(kit.stage(t, 0.84, 1), 2)), true)
  }

  // what must stay in the frame
  const inset = half - 0.3
  const reach = [
    ...[[inset, inset], [-inset, inset], [inset, -inset], [-inset, -inset]].map(([x, z]) => new Vector3(x, 0, z)),
    new Vector3(0, GEM_Y + 0.75, 0),
  ]
  let chosen = 0 // the thing in view
  let piling = 1
  let helping = 0
  let asking = 0
  let was = 0
  let spin = 0.5
  const tint = new Color()
  const gemTop = new Vector3()
  const feet = new Vector3(1.98 + 0.34, THICK, 1.98 + 0.34)
  const built = {
    focus,
    callouts,
    reach,
    center: new Vector3(0, 1.15, 0),
    views: [
      { az: 45, el: ISO, half: [5.15, 4.15], shift: [0, -0.02] },
      { az: 45, el: ISO, half: [5.15, 4.15], shift: [0, -0.02] },
      { az: 45, el: 21, half: [4.35, 3.5], shift: [0, 0.36] },
    ],
    // the two who do the work, by name: the AI over its head, you under your feet
    notes: [gemTop, feet],
    notesShown: [1, 1],
    lift: 0,
    tint: 0,
    /** The number on each thing's label: what is waiting there; a tick once nothing is. */
    badge(i) {
      const lane = lanes[i]
      const waiting = asking > 0.5 ? (i === chosen && round < GO[1] ? 1 : 0) : lane.count
      return waiting > 0 ? String(waiting) : '✓'
    },
    pose(w) {
      piling = w[0]
      helping = w[1]
      asking = w[2]
      built.hush = kit.stage(asking, 0.3, 0.8) // at the end only the thing in view is named
      built.lift = helping * 1.2
      wayLine.opacity = 0.42 * kit.stage(asking, 0.5, 1)
    },
    update({ index, time, still, dt, amount }) {
      chosen = index
      if (still) settleFor(index)
      // ----- the sheets of each thing -----
      papers.begin()
      const mode = piling > 0.5 ? 0 : helping > 0.5 ? 1 : 2
      lanes.forEach((lane, i) => {
        if (!still) {
          lane.next -= dt
          if (lane.next <= 0) {
            if (mode === 0) {
              // (after the piles were cleared the work comes back quickly at first)
              lane.moving.push({ kind: 'in', t: 0, angle: lane.turns[Math.min(MOST, lane.stack)] })
              lane.next = (lane.stack < 3 ? 0.7 : 1.7) + pace() * 1.3 + i * 0.12
            } else if (lane.stack > 0) {
              lane.stack -= 1
              // the number goes down with the pile, and both reach nothing together
              lane.count = Math.round((lane.count * lane.stack) / (lane.stack + 1))
              lane.moving.push({ kind: 'up', t: 0, angle: lane.turns[lane.stack] })
              lane.next = 0.5 + pace() * 0.45
            } else if (mode === 1 && !lane.moving.length) {
              lane.moving.push({ kind: 'in', t: 0, angle: lane.turns[0] })
              lane.next = 2.6 + pace() * 2.4
            } else lane.next = 0.4
          }
          for (const one of lane.moving) one.t += dt / LIFE[one.kind]
          for (const one of lane.moving.filter((sheet) => sheet.t >= 1)) {
            if (one.kind === 'in') {
              lane.stack = Math.min(MOST, lane.stack + 1)
              lane.count = Math.min(99, lane.count + 1)
              lane.landed.kick(1.5)
              hop.kick(0.9)
              if (mode === 1) lane.next = Math.min(lane.next, 0.25)
            } else if (one.kind === 'up') {
              taken.kick(1.5)
              hurry.kick(0.5)
              lane.moving.push({ kind: 'back', t: 0, angle: 0 })
            } else {
              lane.landed.kick(1.9)
              const [x, z] = focus[i].at
              kit.ripples.ring(at.set(x, THICK + 0.09, z), { size: 0.9, strength: 0.35 + amount[i] * 0.45 })
            }
          }
          lane.moving = lane.moving.filter((sheet) => sheet.t < 1)
        }
        for (let n = 0; n < lane.stack; n += 1) papers.put(pileAt(i, n, at), layFlat(lane.turns[n]), 1, false)
        for (const one of lane.moving) fly(i, one.kind, Math.min(1, one.t), one.angle)
        bump(focus[i].body, still ? 0 : lane.landed.step(dt) * 0.12)
      })
      papers.end()

      // ----- the AI -----
      gemY = GEM_Y + 0.62 * kit.inOut(asking) + (still ? 0 : kit.drift(time * 0.8, 3) * 0.07)
      gem.position.y = gemY
      spin += still ? 0 : dt * (0.16 + 0.5 * helping + Math.max(0, hurry.step(dt)) * 0.9)
      gem.rotation.y = still ? 0.5 : spin
      gem.scale.setScalar(1 + (still ? 0 : taken.step(dt) * 0.05))
      gemTop.set(0, gemY + 1.24, 0)

      for (const f of focus) {
        const [x, z] = f.at
        f.wire.points[0].set(x * 0.96, THICK + 1.05, z * 0.96)
        f.wire.points[1].set(x * 0.2, gemY - 0.12, z * 0.2)
        f.wire.bend.set(x * 0.13, 0.16, z * 0.13)
        f.wire.build().draw(kit.inOut(kit.stage(helping, 0.35, 0.95)))
      }

      // ----- you, and what waits for you -----
      const lifted = still ? 0 : hop.step(dt)
      bump(you, lifted * 0.1)
      you.position.y = THICK + Math.max(0, lifted) * 0.1

      const show = kit.stage(asking, 0.55, 1)
      round = still ? 0.4 : asking > 0.98 ? (round + dt / ROUND) % 1 : asking > 0.5 ? 0 : round
      const chosenAt = focus[index].at
      down.points[0].set(0.3, gemY - 0.35, 0.3)
      down.points[1].copy(HOLD).y += CARD[1] * 0.9
      down.bend.set(0.16, 0.2, 0.16)
      down.build().draw(show)
      out.points[0].copy(HOLD).y += 0.3
      out.points[1].set(chosenAt[0], THICK + 0.8, chosenAt[1])
      out.bend.set(0.1, 0.5, 0.1)
      out.build().draw(show * kit.stage(round, OK, GO[0]) * (1 - kit.stage(round, 0.9, 1)))
      const come = kit.inOut(kit.stage(round, COME[0], COME[1]))
      const go = kit.inOut(kit.stage(round, GO[0], GO[1]))
      const waiting = round >= COME[1] && round < OK
      if (go > 0) out.at(go, card.position)
      else card.position.set(lerp(0.3, HOLD.x, come), lerp(gemY - 0.5, HOLD.y, come), lerp(0.3, HOLD.z, come))
      if (waiting && !still) card.position.y += kit.drift(time * 1.5, 4) * 0.035
      const size = show * lerp(0.16, 1, come) * lerp(1, 0.2, go) * (1 - kit.stage(round, GO[1] - 0.02, GO[1] + 0.02)) * kit.stage(round, 0, 0.03)
      card.scale.setScalar(Math.max(0.001, size))
      card.visible = size > 0.01
      if (!still && show >= 1) {
        const crossed = (mark) => was < mark && round >= mark
        if (crossed(COME[1])) hop.kick(1.4)
        if (crossed(OK)) {
          pressed.kick(-7)
          hop.kick(3.4)
        }
        if (crossed(GO[1])) {
          lanes[index].landed.kick(2.6)
          kit.ripples.ring(at.set(chosenAt[0], THICK + 0.09, chosenAt[1]), { size: 1.0 })
          kit.ripples.ring(at.set(chosenAt[0], THICK + 0.09, chosenAt[1]), { size: 1.45, life: 1.3, strength: 0.5 })
        }
      }
      was = round
      // the button asks to be pressed; pressed, it gives; and its tick is drawn
      const asks = waiting && !still ? 1 + 0.07 * Math.sin((round - COME[1]) * ROUND * 5) : 1
      button.scale.setScalar(asks * (1 + (still ? 0 : pressed.step(dt) * 0.09)))
      okMark.scale.setScalar(Math.max(0.001, still ? 1 : 0.62 + 0.38 * kit.outBack(kit.stage(round, OK, OK + 0.04), 2)))
      waits = still ? 1 : kit.stage(round, COME[1] - 0.03, COME[1]) * (1 - kit.stage(round, OK, OK + 0.02))
      sent = still ? 0 : kit.stage(round, GO[1], GO[1] + 0.02) * (1 - kit.stage(round, 0.965, 0.99))
      above.copy(HOLD)
      above.y += CARD[1] + 0.32
    },
    paint(amount, colors, tone) {
      const light = colors.dark ? 0xb9bdcb : 0xc9ccd8
      shade.color.set(light)
      focus.forEach((f, i) => {
        const a = amount[i]
        // (these faces stand up to meet the camera, so the light from above hardly reaches
        // them: they give off a little of their own)
        f.material.emissive.copy(f.material.color)
        f.material.emissiveIntensity = colors.dark ? 0.62 : 0.5
        f.strong.emissive.copy(f.strong.color)
        f.strong.emissiveIntensity = 0.3
        f.strong.color.set(light).lerp(tint.set(colors.accent).multiplyScalar(0.72), a)
        f.detail.color.set(0x9da1b0).lerp(tint.set(0xffffff), a)
        f.mark.color.set(0x5d606e).lerp(tint.set(0xffffff), a)
        f.sound.color.set(0x9da1b0).lerp(tone, a)
      })
      papers.accent.color.set(colors.accent)
    },
  }
  /** A still frame (reduced motion, a picture): each step as it looks in the middle of things. */
  function settleFor(index) {
    const step = piling > 0.5 ? 0 : helping > 0.5 ? 1 : 2
    lanes.forEach((lane, i) => {
      if (step === 0) {
        lane.stack = [6, 4, 5, 3][i]
        lane.count = [12, 5, 8, 4][i]
        lane.moving = [{ kind: 'in', t: [0.55, 0.3, 0.42, 0.66][i], angle: lane.turns[lane.stack] }]
      } else if (step === 1) {
        lane.stack = i === index ? 1 : 0
        lane.count = i === index ? 1 : 0
        lane.moving = i === index ? [{ kind: 'up', t: 0.5, angle: 0 }, { kind: 'back', t: 0.55, angle: 0 }] : [{ kind: 'back', t: [0.45, 0.6, 0.5, 0.4][i], angle: 0 }]
      } else {
        lane.stack = 0
        lane.count = 0
        lane.moving = []
      }
    })
  }
  return built
}
