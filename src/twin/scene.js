// The digital twin, drawn as a small white model: three.js, an isometric camera, matte white
// solids with hairline edges, soft shadows, and one coral part for the answer in view.
// Three scenes share the same pieces:
//   stack   three plates: your tools, the records, the business in miniature
//   graph   one core with four things you can ask it about
//   mirror  the business and its twin, side by side through a pane of glass
// The page loads this file only on a twin page (TwinStage.jsx imports it on demand).
import {
  BoxGeometry,
  BufferGeometry,
  Color,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  EdgesGeometry,
  Float32BufferAttribute,
  Group,
  HemisphereLight,
  IcosahedronGeometry,
  InstancedMesh,
  Line,
  LineBasicMaterial,
  LineSegments,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  OrthographicCamera,
  PCFSoftShadowMap,
  PlaneGeometry,
  Scene,
  ShadowMaterial,
  SphereGeometry,
  Vector3,
  WebGLRenderer,
} from 'three'

/** Colours and light for each theme. The solids stay white in both: in dark mode they are
 *  white objects in a dark room, lit a little lower. */
const PALETTES = {
  light: {
    solid: 0xffffff,
    edge: 0x23242a,
    edgeOpacity: 0.36,
    link: 0x23242a,
    linkOpacity: 0.26,
    dot: 0x2a2b31,
    accent: 0xff5a48,
    accentEdge: 0xb4321f,
    shadow: 0.13,
    grid: [0.12, 0.12, 0.15],
    gridOpacity: 0.2,
    sky: 0xffffff,
    floor: 0xdfe1ea,
    hemi: 1.55,
    sun: 2.75,
    ghost: 0.1,
    ghostEdge: 0.62,
    pane: 0.14,
  },
  dark: {
    solid: 0xe9eaf0,
    edge: 0x101114,
    edgeOpacity: 0.42,
    link: 0x8b8e9b,
    linkOpacity: 0.75,
    dot: 0x1b1c21,
    accent: 0xff5a48,
    accentEdge: 0xffb3a9,
    shadow: 0.55,
    grid: [1, 1, 1],
    gridOpacity: 0.1,
    sky: 0xffffff,
    floor: 0x5c606e,
    hemi: 1.15,
    sun: 2.5,
    ghost: 0.07,
    ghostEdge: 1,
    pane: 0.07,
  },
}

const LIFT = 0.2 // how far the part in view rises
const SWAY = 0.11 // the model turns this far each way, in radians
const VIEW = new Vector3(1, 0.86, 1).normalize() // where the camera stands

const lerp = (a, b, t) => a + (b - a) * t
/** Where an answer's label goes, so that it never covers its own object at any size: under
 *  the near edge of the stand for the two objects in front (`side` 1), over the top of the
 *  two behind (`side` -1). `reach` is the stand's radius, `height` the object's. */
const labelFor = (f, x, y, z, reach, height) => {
  const front = x + z > 0
  f.side = front ? 1 : -1
  if (front) f.anchor.set(x + reach * 0.7, y, z + reach * 0.7)
  else f.anchor.set(x - 0.2, y + height, z - 0.2)
}

/** The pieces every scene is built from. Each solid casts and takes shadow and carries its
 *  own hairline edges; `y` is always the height of a piece's underside. */
function pieces(m) {
  const solid = (geometry, x, y, z, material = m.solid, edges = m.edge) => {
    const mesh = new Mesh(geometry, material)
    mesh.position.set(x, y, z)
    mesh.castShadow = true
    mesh.receiveShadow = true
    if (edges) mesh.add(new LineSegments(new EdgesGeometry(geometry, 28), edges))
    return mesh
  }
  const box = (w, h, d, x, y, z, material, edges) => solid(new BoxGeometry(w, h, d), x, y + h / 2, z, material, edges)
  const drum = (r, h, x, y, z, material, edges) => solid(new CylinderGeometry(r, r, h, 56), x, y + h / 2, z, material, edges)
  const ball = (r, x, y, z, material) => solid(new SphereGeometry(r, 40, 28), x, y + r, z, material, null)
  /** A person, as a game piece: a tapered body and a round head. */
  const pawn = (x, y, z, material, edges) => {
    const group = new Group()
    group.add(solid(new CylinderGeometry(0.09, 0.2, 0.46, 32), 0, 0.23, 0, material, edges))
    group.add(ball(0.15, 0, 0.44, 0, material))
    group.position.set(x, y, z)
    return group
  }
  const line = (points, material) => new Line(new BufferGeometry().setFromPoints(points.map((p) => new Vector3(...p))), material)
  const ring = (r, y, material, steps = 96) =>
    line(
      Array.from({ length: steps + 1 }, (_, i) => [Math.cos((i / steps) * Math.PI * 2) * r, y, Math.sin((i / steps) * Math.PI * 2) * r]),
      material,
    )
  return { solid, box, drum, ball, pawn, line, ring }
}

/** One answer's part of the model: its own material, so it can turn coral and rise alone. */
function part(palette) {
  const material = new MeshLambertMaterial({ color: palette.solid })
  const link = new LineBasicMaterial({ color: palette.link, transparent: true, opacity: palette.linkOpacity })
  const group = new Group()
  return { material, link, group, anchor: new Vector3(), side: 0, rise: LIFT }
}

// ---------- scene 1: the stack ----------

function buildStack(world, m, palette, p) {
  const SIZE = 6.4
  const THICK = 0.26
  const GAP = 1.6
  const levels = [0, GAP, GAP * 2]
  levels.forEach((y, i) => {
    const plate = p.box(SIZE, THICK, SIZE, 0, y, 0)
    // an upper plate would put the layers under it in the dark, and the objects on top
    // would drop their shadows through it: only the top plate and the floor take shadow
    plate.castShadow = i === 0
    plate.receiveShadow = i === 2
    world.add(plate)
  })

  // the tools you already use: a field of small blocks
  for (let i = 0; i < 5; i += 1) {
    for (let j = 0; j < 5; j += 1) {
      const block = p.box(0.52, 0.34 + ((i * 3 + j * 5) % 4) * 0.09, 0.52, (i - 2) * 1.12, levels[0] + THICK, (j - 2) * 1.12)
      block.castShadow = false
      block.receiveShadow = false
      world.add(block)
    }
  }
  // the records, kept in step: a field of dots
  const dots = new InstancedMesh(new CylinderGeometry(0.13, 0.13, 0.05, 24), m.dot, 81)
  const at = new Matrix4()
  let n = 0
  for (let i = 0; i < 9; i += 1) {
    for (let j = 0; j < 9; j += 1) {
      at.makeTranslation((i - 4) * 0.62, levels[1] + THICK + 0.025, (j - 4) * 0.62)
      dots.setMatrixAt(n, at)
      n += 1
    }
  }
  world.add(dots)
  // the corners line up, layer over layer
  const half = SIZE / 2
  for (const [x, z] of [[half, half], [-half, half], [half, -half], [-half, -half]]) {
    world.add(p.line([[x, levels[0] + THICK, z], [x, levels[2], z]], m.link))
  }

  // the business in miniature, on the top plate
  const top = levels[2] + THICK
  world.add(p.drum(0.62, 0.42, 0, top, 0))
  world.add(p.solid(new IcosahedronGeometry(0.42, 0), 0, top + 0.42 + 0.44, 0, m.facet))
  const REACH = 2.15
  const spots = [[REACH, 0], [0, REACH], [-REACH, 0], [0, -REACH]]
  const fill = [
    // leads: people on their way in
    (g, f) => [-0.42, 0, 0.42].forEach((dx, i) => g.add(p.ball(0.2, dx, 0.07, i === 1 ? -0.16 : 0.12, f.material))),
    // students
    (g, f) => [[-0.3, -0.12], [0.3, -0.12], [0, 0.28]].forEach(([dx, dz]) => g.add(p.pawn(dx, 0.07, dz, f.material, m.edge))),
    // tickets: a small pile of cards
    (g, f) => [0, 1, 2].forEach((i) => {
      const card = p.box(0.86, 0.08, 0.58, 0, 0.07 + i * 0.13, 0, f.material)
      card.rotation.y = (i - 1) * 0.32
      g.add(card)
    }),
    // cash: a stack of coins
    (g, f) => [0, 1, 2, 3].forEach((i) => g.add(p.drum(0.36, 0.1, i === 3 ? 0.08 : 0, 0.07 + i * 0.125, 0, f.material))),
  ]
  const focus = spots.map(([x, z], i) => {
    const f = part(palette)
    f.group.position.set(x, top, z)
    f.group.add(p.drum(0.8, 0.07, 0, 0, 0))
    fill[i](f.group, f)
    world.add(f.group)
    world.add(p.line([[x * 0.3, top + 0.012, z * 0.3], [x * 0.63, top + 0.012, z * 0.63]], f.link))
    labelFor(f, x, top, z, 0.8, [0.5, 0.75, 0.5, 0.62][i])
    return f
  })
  return { focus, center: new Vector3(0, 1.95, 0), radius: 4.75 }
}

// ---------- scene 2: the graph ----------

function buildGraph(world, m, palette, p) {
  const THICK = 0.24
  world.add(p.drum(4.1, THICK, 0, 0, 0))
  world.add(p.ring(1.5, THICK + 0.012, m.link))
  world.add(p.ring(3.05, THICK + 0.012, m.link))

  // the twin itself: one faceted core, held over the middle
  const coreAt = new Vector3(0, 3.25, 0)
  const core = p.solid(new IcosahedronGeometry(1.2, 0), coreAt.x, coreAt.y, coreAt.z, m.facet)
  world.add(core)
  world.add(p.drum(0.5, 0.16, 0, THICK, 0))
  world.add(p.line([[0, THICK + 0.16, 0], [0, coreAt.y - 1.2, 0]], m.link))

  const REACH = 3.05
  const spots = [[REACH, 0], [0, REACH], [-REACH, 0], [0, -REACH]]
  const fill = [
    // who is leaving: two stay, one steps away
    (g, f) => [[-0.34, -0.16], [-0.08, 0.2], [0.46, -0.06]].forEach(([dx, dz]) => g.add(p.pawn(dx, 0.07, dz, f.material, m.edge))),
    // what it cost: coins
    (g, f) => [0, 1, 2, 3].forEach((i) => g.add(p.drum(0.36, 0.1, i === 3 ? 0.08 : 0, 0.07 + i * 0.125, 0, f.material))),
    // who is waiting: a queue
    (g, f) => [-0.44, 0, 0.44].forEach((d) => g.add(p.ball(0.19, d, 0.07, -d, f.material))),
    // what is working: bars that climb
    (g, f) => [0.34, 0.62, 0.92].forEach((h, i) => g.add(p.box(0.26, h, 0.26, (i - 1) * 0.36, 0.07, (1 - i) * 0.36, f.material))),
  ]
  const focus = spots.map(([x, z], i) => {
    const f = part(palette)
    f.group.position.set(x, THICK, z)
    f.group.add(p.drum(0.82, 0.07, 0, 0, 0))
    fill[i](f.group, f)
    world.add(f.group)
    world.add(p.line([[x, THICK + 1.15, z], [coreAt.x + x * 0.3, coreAt.y - 0.55, coreAt.z + z * 0.3]], f.link))
    labelFor(f, x, THICK, z, 0.82, [0.75, 0.6, 0.52, 1.05][i])
    return f
  })

  // the answer: a small card beside the core
  const card = new Group()
  const face = p.box(1.5, 1.0, 0.05, 0, 0, 0, m.paper)
  face.castShadow = false
  card.add(face)
  ;[0.72, 0.5, 0.32].forEach((y, i) => {
    const row = new Mesh(new BoxGeometry(i === 0 ? 0.62 : 1.1, 0.06, 0.02), i === 0 ? m.accentFlat : m.ink)
    row.position.set(i === 0 ? -0.24 : 0, y, 0.035)
    card.add(row)
  })
  card.rotation.y = Math.PI / 4
  const CARD_Y = 3.85
  card.position.set(1.85, CARD_Y, -1.85) // to the right of the core, as the camera sees it
  world.add(card)
  return {
    focus,
    center: new Vector3(0, 1.8, 0),
    radius: 4.45,
    update({ time, still }) {
      const bob = still ? 0 : Math.sin(time * 0.9) * 0.07
      core.position.y = coreAt.y + bob
      card.position.y = CARD_Y - bob * 0.6
      core.rotation.y = still ? 0.4 : 0.4 + time * 0.12
    },
  }
}

// ---------- scene 3: the mirror ----------

function buildMirror(world, m, palette, p) {
  const SIZE = 4.5
  const THICK = 0.26
  const APART = 2.8
  const real = new Group()
  const twin = new Group()
  real.position.x = -APART
  twin.position.x = APART
  world.add(real, twin)
  real.add(p.box(SIZE, THICK, SIZE, 0, 0, 0))
  twin.add(p.box(SIZE, THICK, SIZE, 0, 0, 0))

  // the same four shapes on both plates: [make, x, z, height]
  const shapes = [
    [(mat, edge) => p.box(1.7, 0.95, 1.2, 0, 0, 0, mat, edge), -0.75, -0.85, 0.95],
    [(mat, edge) => p.box(0.72, 2.0, 0.72, 0, 0, 0, mat, edge), 1.15, -1.05, 2.0],
    [(mat, edge) => p.drum(0.55, 0.7, 0, 0, 0, mat, edge), 1.05, 0.95, 0.7],
    [(mat, edge) => p.box(1.35, 0.34, 0.6, 0, 0, 0, mat, edge), -0.85, 1.15, 0.34],
  ]
  const focus = shapes.map(([make, x, z, height]) => {
    const f = part(palette)
    f.material.transparent = true
    f.material.depthWrite = false
    f.ghost = true
    const solid = make(m.solid, m.edge)
    solid.position.x += x
    solid.position.z += z
    solid.position.y += THICK
    real.add(solid)
    const copy = make(f.material, m.ghostEdge)
    copy.castShadow = false
    f.group.position.set(x, THICK, z)
    f.group.add(copy)
    twin.add(f.group)
    // the work goes from the twin back to the real thing
    world.add(p.line([[APART + x, THICK + height + 0.02, z], [-APART + x, THICK + height + 0.02, z]], f.link))
    if (x + z < -1) {
      // the shape at the back: its label goes over it
      f.anchor.set(APART + x, THICK + height, z)
      f.side = -1
    } else f.anchor.set(APART + x * 1.72, THICK + 0.3, z * 1.72)
    f.rise = 0.12
    return f
  })

  // the pane of glass between them
  const pane = new Mesh(new PlaneGeometry(SIZE, 2.3), m.pane)
  pane.rotation.y = Math.PI / 2
  pane.position.set(0, 1.15, 0)
  pane.add(new LineSegments(new EdgesGeometry(pane.geometry), m.link))
  world.add(pane)
  return { focus, center: new Vector3(0, 1.0, 0), radius: 5.15 }
}

const BUILDERS = { stack: buildStack, graph: buildGraph, mirror: buildMirror }

/** A faint floor grid that fades out with distance, so the model stands in open space. */
function floorGrid(palette) {
  const positions = []
  const colors = []
  const REACH = 16
  const fade = (x, z) => Math.max(0, 1 - Math.hypot(x, z) / REACH) ** 2
  const push = (x1, z1, x2, z2) => {
    positions.push(x1, 0, z1, x2, 0, z2)
    colors.push(...palette.grid, fade(x1, z1), ...palette.grid, fade(x2, z2))
  }
  for (let a = -REACH; a <= REACH; a += 1.6) {
    for (let b = -REACH; b < REACH; b += 1.6) {
      push(a, b, a, b + 1.6)
      push(b, a, b + 1.6, a)
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 4))
  const material = new LineBasicMaterial({ vertexColors: true, transparent: true, opacity: palette.gridOpacity, depthWrite: false })
  return new LineSegments(geometry, material)
}

/**
 * Draws one scene into a canvas.
 * @param {HTMLCanvasElement} canvas
 * @param {{ kind: 'stack'|'graph'|'mirror', theme: 'light'|'dark', focus: number, still?: boolean,
 *           onLayout?: (points: {x: number, y: number, side: number}[]) => void }} options
 *   `still` draws single frames with no motion (reduced motion, screenshots);
 *   `onLayout` gets, in CSS pixels, where each answer's label belongs: `side` 1 hangs it
 *   under that point, -1 stands it over the point, 0 centres it on the point.
 */
export function createTwinScene(canvas, { kind, theme, focus = 0, still = false, onLayout }) {
  let palette = PALETTES[theme] || PALETTES.light
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFSoftShadowMap
  renderer.setClearColor(0x000000, 0)

  const scene = new Scene()
  const world = new Group()
  scene.add(world)

  const m = {
    solid: new MeshLambertMaterial({ color: palette.solid }),
    facet: new MeshLambertMaterial({ color: palette.solid, flatShading: true }),
    dot: new MeshLambertMaterial({ color: palette.dot }),
    paper: new MeshBasicMaterial({ color: 0xffffff }),
    ink: new MeshBasicMaterial({ color: 0x2a2b31 }),
    accentFlat: new MeshBasicMaterial({ color: palette.accent }),
    edge: new LineBasicMaterial({ color: palette.edge, transparent: true, opacity: palette.edgeOpacity }),
    ghostEdge: new LineBasicMaterial({ color: palette.link, transparent: true, opacity: palette.ghostEdge }),
    link: new LineBasicMaterial({ color: palette.link, transparent: true, opacity: palette.linkOpacity }),
    pane: new MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: palette.pane, side: DoubleSide, depthWrite: false }),
  }
  const built = (BUILDERS[kind] || buildStack)(world, m, palette, pieces(m))

  const hemi = new HemisphereLight(palette.sky, palette.floor, palette.hemi)
  const sun = new DirectionalLight(0xffffff, palette.sun)
  sun.position.copy(built.center).add(new Vector3(-3.4, 14, 4.6))
  sun.target.position.copy(built.center)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.radius = 5
  sun.shadow.bias = -0.0004
  sun.shadow.normalBias = 0.03
  Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 1, far: 40 })
  scene.add(hemi, sun, sun.target)

  const floor = new Mesh(new PlaneGeometry(60, 60), new ShadowMaterial({ opacity: palette.shadow }))
  floor.rotation.x = -Math.PI / 2
  floor.position.y = -0.002
  floor.receiveShadow = true
  let grid = floorGrid(palette)
  grid.position.y = -0.001
  world.add(floor, grid)

  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 100)
  camera.position.copy(built.center).addScaledVector(VIEW, 40)
  camera.lookAt(built.center)

  // ---------- what changes: the part in view, the theme, the size ----------
  let index = Math.max(0, Math.min(built.focus.length - 1, focus))
  const amount = built.focus.map((_, i) => (i === index ? 1 : 0))
  const white = new Color()
  const coral = new Color()
  const baseY = built.focus.map((f) => f.group.position.y)

  const paint = () => {
    white.set(palette.solid)
    coral.set(palette.accent)
    built.focus.forEach((f, i) => {
      const a = amount[i]
      f.material.color.copy(white).lerp(coral, a)
      if (f.ghost) f.material.opacity = lerp(palette.ghost, 0.92, a)
      f.link.color.set(palette.link).lerp(coral, a)
      f.link.opacity = lerp(palette.linkOpacity, 1, a)
      f.group.position.y = baseY[i] + f.rise * a
    })
  }

  let width = 0
  let height = 0
  const anchor = new Vector3()
  const layout = () => {
    if (!onLayout || !width) return
    world.updateMatrixWorld()
    onLayout(
      built.focus.map((f, i) => {
        anchor.copy(f.anchor)
        anchor.y += f.rise * amount[i]
        anchor.applyMatrix4(world.matrixWorld).project(camera)
        return { x: ((anchor.x + 1) / 2) * width, y: ((1 - anchor.y) / 2) * height, side: f.side }
      }),
    )
  }

  const fit = () => {
    const box = canvas.parentElement.getBoundingClientRect()
    width = Math.max(1, Math.round(box.width))
    height = Math.max(1, Math.round(box.height))
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.setSize(width, height, false)
    const aspect = width / height
    const r = built.radius
    const halfH = aspect >= 1 ? r : r / aspect
    Object.assign(camera, { left: -halfH * aspect, right: halfH * aspect, top: halfH, bottom: -halfH })
    camera.updateProjectionMatrix()
  }

  let time = 0
  let turn = 0 // where the pointer asks the model to turn
  const draw = (dt) => {
    const ease = 1 - Math.exp(-dt * 9)
    let moving = false
    amount.forEach((a, i) => {
      const goal = i === index ? 1 : 0
      amount[i] = still || Math.abs(goal - a) < 0.002 ? goal : lerp(a, goal, ease)
      if (amount[i] !== goal) moving = true
    })
    paint()
    world.rotation.y = still ? 0 : Math.sin(time * 0.32) * SWAY + turn
    built.update?.({ index, time, still, ease })
    renderer.render(scene, camera)
    layout()
    return moving
  }

  // The loop runs only while the model is on screen and the tab is in front. Without
  // motion (reduced motion, or `still`) there is no loop: one frame per change.
  let frame = 0
  let last = 0
  let onScreen = true
  const tick = (now) => {
    frame = 0
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016)
    last = now
    time += dt
    draw(dt)
    wake()
  }
  const wake = () => {
    if (still) return
    if (!frame && onScreen && !document.hidden) frame = requestAnimationFrame(tick)
  }
  const sleep = () => {
    cancelAnimationFrame(frame)
    frame = 0
    last = 0
  }
  const redraw = () => (still ? draw(1) : wake())

  const sized = new ResizeObserver(() => {
    fit()
    if (still || !frame) draw(still ? 1 : 0)
  })
  sized.observe(canvas.parentElement)
  const seen = new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting
    if (onScreen) wake()
    else sleep()
  })
  seen.observe(canvas)
  const onVisibility = () => (document.hidden ? sleep() : wake())
  document.addEventListener('visibilitychange', onVisibility)
  const onPointer = (event) => {
    const box = canvas.getBoundingClientRect()
    turn = (((event.clientX - box.left) / box.width) * 2 - 1) * 0.1
  }
  const onLeave = () => {
    turn = 0
  }
  if (!still) {
    canvas.addEventListener('pointermove', onPointer)
    canvas.addEventListener('pointerleave', onLeave)
  }

  fit()
  draw(1)
  wake()

  return {
    /** Show the part for answer `i` (0 to 3). */
    setFocus(i) {
      index = Math.max(0, Math.min(built.focus.length - 1, i))
      redraw()
    },
    setTheme(name) {
      palette = PALETTES[name] || PALETTES.light
      m.solid.color.set(palette.solid)
      m.facet.color.set(palette.solid)
      m.dot.color.set(palette.dot)
      m.edge.color.set(palette.edge)
      m.edge.opacity = palette.edgeOpacity
      m.ghostEdge.color.set(palette.link)
      m.ghostEdge.opacity = palette.ghostEdge
      m.link.color.set(palette.link)
      m.link.opacity = palette.linkOpacity
      m.pane.opacity = palette.pane
      hemi.color.set(palette.sky)
      hemi.groundColor.set(palette.floor)
      hemi.intensity = palette.hemi
      sun.intensity = palette.sun
      floor.material.opacity = palette.shadow
      world.remove(grid)
      grid.geometry.dispose()
      grid.material.dispose()
      grid = floorGrid(palette)
      grid.position.y = -0.001
      world.add(grid)
      redraw()
    },
    /** One frame as a picture, for the poster the page shows before this file has loaded. */
    snapshot(type = 'image/webp', quality = 0.9) {
      draw(1)
      return canvas.toDataURL(type, quality)
    },
    dispose() {
      sleep()
      sized.disconnect()
      seen.disconnect()
      document.removeEventListener('visibilitychange', onVisibility)
      canvas.removeEventListener('pointermove', onPointer)
      canvas.removeEventListener('pointerleave', onLeave)
      scene.traverse((object) => {
        object.geometry?.dispose()
        for (const material of [].concat(object.material || [])) material.dispose()
      })
      renderer.dispose()
    },
  }
}
