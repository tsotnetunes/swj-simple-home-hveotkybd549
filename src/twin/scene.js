// The digital twin, drawn as a small white model: three.js, an isometric camera, matte white
// solids with hairline edges, soft shadows, and one coral part for the answer in view.
// Three scenes share the same pieces:
//   stack   three plates: your tools, the records, the business in miniature
//   graph   one core with four things you can ask it about
//   mirror  the business and its twin, side by side through a pane of glass
// A second set shows one twin three ways, with the same four things in every model
// (leads, students, tickets, cash) so a pick carries from one model to the next:
//   layers   the stack again, with its layers named and a trace from tool to record to thing
//   answers  the top layer asked a question: the four things around the core
//   handoff  the four things and their twins, with the work going back through the glass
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
  OctahedronGeometry,
  OrthographicCamera,
  PCFSoftShadowMap,
  PlaneGeometry,
  Scene,
  ShadowMaterial,
  SphereGeometry,
  TorusGeometry,
  Vector3,
  WebGLRenderer,
} from 'three'
import { Flow, Ripples, Route, Spring, drift, easeOut, inOut, outBack, rng, settle, stage } from './motion.js'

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
const ISO = (Math.atan2(0.86, Math.SQRT2) * 180) / Math.PI // the camera's usual height over the floor, in degrees
const radians = (degrees) => (degrees * Math.PI) / 180

const QUIET = 0x8e909c // the small dots of the things that are not in view: a mid grey, on white in both themes
const STILL_AT = 7.3 // the moment a still frame shows (reduced motion, pictures)
const NARROW = 400 // a model under this many pixels wide is a small one: it shows fewer words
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
  return { focus, center: new Vector3(0, 1.95, 0), radius: 5 }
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
    radius: 4.55,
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
  return { focus, center: new Vector3(0, 1.0, 0), radius: 5.6 }
}

// ---------- the second set: one twin, three views ----------

const diamond = (reach) => [[reach, 0], [0, reach], [-reach, 0], [0, -reach]]

/** The four things every model of the second set shows, each as [how to build it, its height]. */
const things = (p) => [
  // leads: people on their way in
  [(g, mat) => [-0.42, 0, 0.42].forEach((dx, i) => g.add(p.ball(0.2, dx, 0.07, i === 1 ? -0.16 : 0.12, mat))), 0.5],
  // students
  [(g, mat, edge) => [[-0.3, -0.12], [0.3, -0.12], [0, 0.28]].forEach(([dx, dz]) => g.add(p.pawn(dx, 0.07, dz, mat, edge))), 0.75],
  // tickets: a small pile of cards
  [(g, mat, edge) => [0, 1, 2].forEach((i) => {
    const card = p.box(0.86, 0.08, 0.58, 0, 0.07 + i * 0.13, 0, mat, edge)
    card.rotation.y = (i - 1) * 0.32
    g.add(card)
  }), 0.5],
  // cash: a stack of coins
  [(g, mat, edge) => [0, 1, 2, 3].forEach((i) => g.add(p.drum(0.36, 0.1, i === 3 ? 0.08 : 0, 0.07 + i * 0.125, 0, mat, edge))), 0.62],
]

/** Moves point `index` of a line that was made with p.line(). */
const movePoint = (line, index, point) => {
  line.geometry.attributes.position.setXYZ(index, point.x, point.y, point.z)
  line.geometry.attributes.position.needsUpdate = true
}

/** Squash and stretch: a thing gets taller and thinner by `x` (or shorter and wider, below 0). */
const bump = (object, x, base = 1) => object.scale.set(base * (1 - x * 0.5), base * (1 + x), base * (1 - x * 0.5))

/** The stack. Each click on it explains one more thing about the twin:
 *    0  everything becomes an object: the three layers sit tight as one block, and quiet dots
 *       come over its edge and settle into each thing
 *    1  where each thing comes from: the block opens, bottom layer first, into an exploded
 *       view. The layers are named, each thing's tool is named, and a trace draws itself
 *       from tool to records to thing; dots leave the tool, light the records they pass and
 *       land on the thing
 *    2  everything is linked: seen from above, the things are joined by arcs, each named,
 *       and dots go round the way the links read */
function buildLayers(world, m, palette, p, kit) {
  const SIZE = 6.4
  const THICK = 0.26
  const SHUT = 0.42 // from one plate up to the next while the block is closed
  const OPENED = 2.75 // and once it is open
  const half = SIZE / 2
  const top = THICK // the top of a plate, measured inside its own layer
  // each layer is a group, so a whole layer can rise
  const layers = [0, 1, 2].map((i) => {
    const layer = new Group()
    layer.position.y = i * SHUT
    const plate = p.box(SIZE, THICK, SIZE, 0, 0, 0)
    // every plate drops its shadow on the floor, so the things on top leave no stray
    // shadow of their own out there; only the top plate takes shadow, or the layers
    // under it would sit in the dark
    plate.receiveShadow = i === 2
    layer.add(plate)
    world.add(layer)
    return layer
  })
  const posts = [[half, half], [-half, half], [half, -half], [-half, -half]].map(([x, z]) => {
    const post = p.line([[x, THICK, z], [x, 2 * SHUT, z]], m.link)
    world.add(post)
    return post
  })

  const spots = diamond(2.15)
  const focus = spots.map(() => part(palette))

  // your tools: one block for each thing, on the two edges the camera can see
  const EDGE = 2.24
  const SOURCES = [[EDGE, 0], [0, EDGE], [-EDGE, EDGE], [EDGE, -EDGE]]
  const BLOCK = 0.95
  const TALL = [0.5, 0.62, 0.42, 0.56]
  const tools = new Group()
  layers[0].add(tools)
  const blocks = SOURCES.map(([x, z], i) => {
    const block = new Mesh(new BoxGeometry(BLOCK, TALL[i], BLOCK).translate(0, TALL[i] / 2, 0), focus[i].material)
    block.add(new LineSegments(new EdgesGeometry(block.geometry, 28), m.edge))
    block.position.set(x, top, z)
    tools.add(block)
    return block
  })

  // the records: a field of dots, a few of them lit for the thing in view
  const DOTS = 9
  const SPREAD = 0.62
  const dots = new InstancedMesh(new CylinderGeometry(0.13, 0.13, 0.05, 24), m.plain, DOTS * DOTS)
  const at = new Matrix4()
  const dotOwner = []
  const dotAt = []
  for (let i = 0; i < DOTS; i += 1) {
    for (let j = 0; j < DOTS; j += 1) {
      const x = (i - 4) * SPREAD
      const z = (j - 4) * SPREAD
      at.makeTranslation(x, top + 0.025, z)
      dots.setMatrixAt(i * DOTS + j, at)
      dotAt.push([x, z])
      // a dot belongs to the trace that passes nearest, if it is on one of the two near edges
      dotOwner.push(
        SOURCES.findIndex(([tx, tz]) => {
          const alongX = tx === EDGE
          const onEdge = alongX ? i >= 7 : j >= 7
          return onEdge && Math.abs(alongX ? z - tz : x - tx) < SPREAD * 1.2
        }),
      )
    }
  }
  layers[1].add(dots)

  // the business in miniature, on the top plate: the twin's core and the four things
  layers[2].add(p.drum(0.62, 0.42, 0, top, 0))
  layers[2].add(p.solid(new IcosahedronGeometry(0.42, 0), 0, top + 0.42 + 0.44, 0, m.facet))
  const hub = new Vector3()
  const kinds = things(p)
  const callouts = []
  const landed = focus.map(() => new kit.Spring(170, 11)) // a thing takes a dot in
  const sent = focus.map(() => new kit.Spring(190, 13)) // a tool lets one go
  const read = focus.map(() => new kit.Spring(120, 12)) // its records as the dot goes by
  const stand = new Vector3()
  let surface = 0
  let amounts = [1, 0, 0, 0]
  let open = 0
  let fold = 0
  let shut = 1
  let traced = 0
  const ripple = (i, size = 0.82) => kit.ripples.ring(stand.set(spots[i][0], surface, spots[i][1]), { size })
  spots.forEach(([x, z], i) => {
    const f = focus[i]
    f.group.position.set(x, top, z)
    f.group.add(p.drum(0.8, 0.07, 0, 0, 0))
    f.body = new Group()
    kinds[i][0](f.body, f.material, m.edge)
    f.group.add(f.body)
    layers[2].add(f.group)
    layers[2].add(p.line([[x * 0.3, top + 0.012, z * 0.3], [x * 0.63, top + 0.012, z * 0.63]], f.link))
    Object.assign(f, { spot: new Vector3(x, 0, z), hub, reach: 0.8, height: kinds[i][1] })

    // the trace: tool block, out to the near edge, up past the records, in to the thing
    const [tx, tz] = SOURCES[i]
    const alongX = tx === EDGE // this trace climbs the +x face; the others climb the +z face
    const low = top + 0.012
    const out = half + 0.012
    const start = alongX ? [tx + BLOCK / 2, low, tz] : [tx, low, tz + BLOCK / 2]
    const foot = alongX ? [out, low, tz] : [tx, low, out]
    const head = alongX ? [out, 0, tz] : [tx, 0, out]
    // it reaches the thing's stand at the point of the stand nearest to it
    const dx = (alongX ? half : tx) - x
    const dz = (alongX ? tz : half) - z
    const far = Math.hypot(dx, dz)
    const end = [x + (dx / far) * 0.8, 0, z + (dz / far) * 0.8]
    f.rest = [start, foot, head, end]
    f.route = new kit.Route(4, { round: 0.42 })
    f.trace = f.route.line(f.link)
    world.add(f.trace)
    // while the block is closed: the last stretch only, from the edge of the block in to the thing
    f.landing = new kit.Route(2)
    // view 1 names the tool, right over its block, in the room the open block leaves (the
    // two blocks at the far ends a little higher, so two long names never meet)
    // (on a small model only the tool of the thing in view is named: `narrow`)
    callouts.push({ view: 1, narrow: i, at: new Vector3(tx, top + TALL[i] + (i < 2 ? 0.4 : 0.95), tz) })

    const loud = () => amounts[i]
    // open: tool, records, thing
    kit.flow.stream(f.route, {
      count: 2,
      period: 3.3 + i * 0.37,
      travel: 0.66,
      seed: 11 + i,
      pass: 0.52,
      loud,
      on: () => traced > 0.98 && fold < 0.02,
      show: () => (fold < 0.02 ? 1 : 0),
      onLeave: (k, l) => sent[i].kick(-1.3 - l * 1.2),
      onPass: (k, l) => read[i].kick(1.6 + l * 2.2),
      onArrive: (k, l) => {
        landed[i].kick(0.9 + l * 1.6)
        if (l > 0.5) ripple(i)
      },
    })
    // closed: pieces come over the edge and settle into the thing
    kit.flow.stream(f.landing, {
      count: 2,
      period: 4.6 + i * 0.53,
      travel: 0.5,
      size: 0.07,
      seed: 31 + i,
      wander: 0.16,
      loud,
      on: () => shut >= 1,
      show: () => (shut >= 1 ? 1 : 0),
      onArrive: (k, l) => {
        landed[i].kick(0.6 + l * 1.3)
        if (l > 0.5) ripple(i, 0.7)
      },
    })
  })

  // view 2: each thing joined to the next one round by an arc. A join has its own line, so
  // the two joins of the thing in view can stand out; dots run along it the way the link
  // reads (a lead becomes a student), and its name sits just outside it
  const joins = spots.map(([x, z], i) => {
    const next = (i + 1) % spots.length
    const [nx, nz] = spots[next]
    const len = Math.hypot(nx - x, nz - z)
    const ux = (nx - x) / len
    const uz = (nz - z) / len
    const mx = (x + nx) / 2
    const mz = (z + nz) / 2
    const far = Math.hypot(mx, mz)
    const route = new kit.Route(2)
    route.bend.set((mx / far) * 0.2, 0, (mz / far) * 0.2) // bowed a little, away from the core
    const material = new LineBasicMaterial({ color: palette.accent, transparent: true, opacity: 0 })
    world.add(route.line(material))
    const away = 1 + 0.82 / far
    const beside = new Vector3(mx * away, 0, mz * away)
    callouts.push({ view: 2, at: beside })
    const join = { route, material, beside, mine: 0, ends: [[x + ux * 0.86, z + uz * 0.86], [nx - ux * 0.86, nz - uz * 0.86]] }
    kit.flow.stream(route, {
      count: 2,
      period: 3.1 + i * 0.29,
      travel: 0.62,
      seed: 51 + i,
      wander: 0.05,
      loud: () => 0.35 + 0.65 * join.mine,
      on: () => fold > 0.98,
      show: () => (fold > 0.9 ? 1 : 0),
      onArrive: () => {
        landed[next].kick(0.7 + join.mine * 1.4)
        if (join.mine > 0.5) ripple(next)
      },
    })
    return join
  })

  const notes = [2, 1, 0].map(() => new Vector3(-half, 0, half))
  // what must stay in the frame: the corners of the bottom plate and of the top one, and
  // the top of each thing and of the core
  const corners = [[half, half], [-half, half], [half, -half], [-half, -half]]
  const reach = [...corners.map(([x, z]) => new Vector3(x, 0, z)), ...corners.map(([x, z]) => new Vector3(x, 0, z)), ...spots.map(([x, z]) => new Vector3(x, 0, z)), new Vector3()]
  const dotColor = new Color()
  const pale = new Color()
  const white = new Color(0xffffff)
  const built = {
    focus,
    callouts,
    center: new Vector3(0, 1.95, 0),
    views: [
      { az: 45, el: ISO, half: [4.95, 3.55], shift: [0, -0.85] },
      { az: 45, el: ISO, half: [6.6, 5.2], shift: [-0.45, 0.8] },
      { az: 0, el: 58, half: [4.15, 3.8], shift: [0, -0.5] },
    ],
    // the three layers, named at their left corners, top to bottom
    notes,
    notesShown: 0,
    reach,
    lift: 0, // how much brighter every trace is (view 1 shows them all)
    pose(w) {
      shut = w[0]
      open = w[1]
      fold = w[2]
      // the block opens from the bottom: the lower gap first, the upper one a beat later,
      // each a little too far and back
      const y1 = lerp(SHUT, OPENED, kit.settle(kit.stage(open, 0, 0.68), 0.85))
      const y2 = y1 + lerp(SHUT, OPENED, kit.settle(kit.stage(open, 0.1, 0.82), 0.85))
      // seen from above, the two lower layers fold flat into the top plate, and the posts
      // and traces fold away with them: only the business and its links are left
      const folded = kit.inOut(kit.stage(fold, 0, 0.7))
      const flat = Math.max(0.001, 1 - folded)
      layers[0].position.y = y2 * folded
      layers[1].position.y = lerp(y1, y2, folded)
      layers[0].scale.y = flat
      layers[1].scale.y = flat
      layers[0].visible = folded < 0.98
      layers[1].visible = folded < 0.98
      layers[2].position.y = y2
      // while the block is closed there is no room between the plates: what stands on the
      // lower two comes up as the block opens
      tools.scale.y = Math.max(0.001, kit.settle(kit.stage(open, 0.3, 0.85), 1.5))
      tools.visible = open > 0.3
      dots.visible = open > 0.02
      surface = y2 + top + 0.012
      for (const post of posts) {
        const at = post.geometry.attributes.position
        movePoint(post, 0, { x: at.getX(0), y: THICK + (y2 - THICK) * folded, z: at.getZ(0) })
        movePoint(post, 1, { x: at.getX(1), y: y2, z: at.getZ(1) })
      }
      // the traces draw themselves from the tool up, once the block has opened
      traced = kit.inOut(kit.stage(open, 0.55, 0.98))
      for (const f of focus) {
        const [start, foot, head, end] = f.rest
        const path = f.route.points
        path[0].set(start[0], start[1], start[2])
        path[1].set(foot[0], foot[1], foot[2])
        path[2].set(head[0], surface, head[2])
        path[3].set(end[0], surface, end[2])
        f.route.build().draw(folded > 0.02 ? 0 : traced)
        f.landing.points[0].copy(path[2])
        f.landing.points[1].copy(path[3])
        f.landing.bend.set(0, 0.16, 0)
        f.landing.build()
        f.spot.y = y2 + top
      }
      const joined = kit.inOut(kit.stage(fold, 0.5, 0.97))
      for (const join of joins) {
        join.route.points[0].set(join.ends[0][0], surface + 0.002, join.ends[0][1])
        join.route.points[1].set(join.ends[1][0], surface + 0.002, join.ends[1][1])
        join.route.build().draw(joined)
        join.beside.y = surface
      }
      hub.set(0, y2 + top, 0)
      for (let n = 4; n < 8; n += 1) reach[n].y = y2 + top
      focus.forEach((f, n) => {
        reach[8 + n].y = y2 + top + f.height + 0.32
      })
      reach[12].y = y2 + top + 1.3
      notes[0].y = y2 + THICK / 2
      notes[1].y = y1 + THICK / 2
      notes[2].y = THICK / 2
      built.notesShown = kit.stage(open, 0.72, 1) // the layers are named once the block is open
      built.lift = open
    },
    update({ dt, still, amount }) {
      amounts = amount
      focus.forEach((f, i) => {
        // each thing gives a little when a dot lands on it; each tool when one leaves
        bump(f.body, still ? 0 : landed[i].step(dt) * 0.11)
        blocks[i].scale.y = 1 + (still ? 0 : sent[i].step(dt) * 0.09)
        if (!still) read[i].step(dt)
      })
      joins.forEach((join, i) => {
        // the two joins that touch the thing in view are the strong ones
        join.mine = Math.max(amount[i], amount[(i + 1) % joins.length])
        join.material.opacity = kit.stage(fold, 0.4, 0.6) * lerp(0.34, 1, join.mine)
      })
    },
    paint(amount, colors, tone) {
      for (let n = 0; n < dotOwner.length; n += 1) {
        const owner = dotOwner[n]
        dotColor.set(colors.dot)
        let grow = 1
        if (owner >= 0) {
          // the records of the thing in view are coral; any thing's records flash as a dot goes by
          const flash = Math.max(0, read[owner].x) * 0.5
          dotColor.lerp(tone, amount[owner])
          dotColor.lerp(pale.set(colors.accent).lerp(white, 0.45), Math.min(0.9, flash * (0.35 + 0.65 * amount[owner])))
          grow = 1 + Math.min(0.5, flash * 0.45)
        }
        dots.setColorAt(n, dotColor)
        at.makeScale(grow, 1, grow).setPosition(dotAt[n][0], top + 0.025, dotAt[n][1])
        dots.setMatrixAt(n, at)
      }
      dots.instanceColor.needsUpdate = true
      dots.instanceMatrix.needsUpdate = true
    },
  }
  return built
}

/** The top layer, asked a question. Each click on it explains one more thing:
 *    0  ask it, one round after another: the bubble sends the question, the core takes it
 *       in and turns faster, what it needs comes up from the thing in view, the answer
 *       flies to the card, and the card's lines are written
 *    1  it reads everything together: the four things lean in, every line turns coral and
 *       dots stream in to the core at their own pace; the core beats with each one, and
 *       each thing is named by what the twin reads from it
 *    2  it shows its work: seen from the side, the answer card comes forward, its figures
 *       rise one by one, and dots run from the thing in view through the core to the card */
function buildAnswers(world, m, palette, p, kit) {
  const THICK = 0.24
  const REACH = 3.05
  const DRAW = 0.5 // how far the things come in
  world.add(p.drum(4.1, THICK, 0, 0, 0))
  world.add(p.ring(1.5, THICK + 0.012, m.link))
  world.add(p.ring(REACH, THICK + 0.012, m.link))
  const CORE_Y = 3.25
  const core = p.solid(new IcosahedronGeometry(1.2, 0), 0, CORE_Y, 0, m.facet)
  world.add(core)
  world.add(p.drum(0.5, 0.16, 0, THICK, 0))
  const stem = p.line([[0, THICK + 0.16, 0], [0, CORE_Y - 1.2, 0]], m.link)
  world.add(stem)

  const hub = new Vector3(0, THICK, 0)
  const kinds = things(p)
  const callouts = []
  const beat = new kit.Spring(150, 9) // the core takes something in
  const hurry = new kit.Spring(26, 7) // and turns faster for a while
  const sending = new kit.Spring(170, 12) // the bubble lets the question go
  const taking = new kit.Spring(170, 11) // the card takes the answer
  const fed = new kit.Spring(170, 10) // the coral figure takes a dot
  let amounts = [1, 0, 0, 0]
  let first = 1
  let reading = 0
  let near = 0
  let thinking = false
  const focus = diamond(1).map(([dx, dz], i) => {
    const f = part(palette)
    f.group.position.set(dx * REACH, THICK, dz * REACH)
    f.group.add(p.drum(0.82, 0.07, 0, 0, 0))
    kinds[i][0](f.group, f.material, m.edge)
    world.add(f.group)
    // from the thing up to the core, in an arc; and on from the core to the answer card
    f.wire = new kit.Route(2)
    f.onward = new kit.Route(2)
    world.add(f.wire.line(f.link), f.onward.line(f.link))
    Object.assign(f, { spot: new Vector3(), hub, reach: 0.82, height: kinds[i][1], dir: [dx, dz] })
    callouts.push({ view: 1, at: f.spot, under: i }) // what the twin reads from this thing, under its label
    // what the core reads: always from the thing in view when it is asked (view 0), from
    // every thing in view 1, and quietly from the others when it shows its work
    kit.flow.stream(f.wire, {
      count: 2,
      period: 2.7 + i * 0.41,
      travel: 0.6,
      seed: 71 + i,
      wander: 0.09,
      loud: () => Math.max(amounts[i], reading * 0.75),
      on: () => (first > 0.98 ? thinking && amounts[i] > 0.5 : reading > 0.98 || near > 0.98),
      onArrive: (k, l) => {
        beat.kick(0.5 + l * 1.1)
        hurry.kick(0.25 * l)
      },
    })
    kit.flow.stream(f.onward, {
      count: 2,
      period: 2.9 + i * 0.3,
      travel: 0.55,
      seed: 81 + i,
      wander: 0.05,
      loud: () => amounts[i],
      on: () => near > 0.98 && amounts[i] > 0.5,
      show: () => (near > 0.9 ? 1 : 0),
      onArrive: (k, l) => l > 0.5 && fed.kick(2.4),
    })
    return f
  })

  // the answer: a small card beside the core. It holds a headline and two lines, written
  // from the left; when it comes forward it also shows the figures: three bars on a rule
  const card = new Group()
  const face = p.box(1.5, 1.0, 0.05, 0, 0, 0, m.paper)
  face.castShadow = false
  card.add(face)
  const LEFT = -0.55
  const ROWS = [[0.72, 0.86, 0.62], [0.5, 0.72, 1.1], [0.32, 0.6, 1.1]] // each row's height at rest, with the figures under it, and its width
  const rows = ROWS.map(([y, , wide], i) => {
    const row = new Mesh(new BoxGeometry(wide, 0.055, 0.02).translate(wide / 2, 0, 0), i === 0 ? m.accentFlat : m.ink)
    row.position.set(LEFT, y, 0.035)
    card.add(row)
    return row
  })
  const figures = new Group()
  const bars = [0.16, 0.26, 0.36].map((h, i) => {
    const bar = new Mesh(new BoxGeometry(0.2, h, 0.02).translate(0, h / 2, 0), i === 2 ? m.accentFlat : m.ink)
    bar.position.set(-0.38 + i * 0.38, 0.12, 0.035)
    figures.add(bar)
    return bar
  })
  const rule = new Mesh(new BoxGeometry(1.1, 0.02, 0.02), m.ink)
  rule.position.set(0, 0.1, 0.035)
  figures.add(rule)
  card.add(figures)
  card.rotation.y = Math.PI / 4
  world.add(card)
  const cardRest = new Vector3(1.85, 3.85, -1.85) // to the right of the core, as the camera sees it
  const cardNear = new Vector3(2.35, 1.95, -2.35) // forward and lower, large enough to read
  const cardAt = new Vector3()
  const edgeOfCard = new Vector3()
  const note = new Vector3()
  callouts.push({ view: 2, at: note }) // what the card is: the records behind the answer

  // the question: a speech bubble with a question mark, on the other side of the core
  const bubble = new Group()
  const sheet = p.box(1.3, 0.86, 0.05, 0, 0, 0, m.paper)
  sheet.castShadow = false
  bubble.add(sheet)
  const tail = p.box(0.24, 0.24, 0.03, 0.34, -0.12, -0.012, m.paper) // a corner showing under the sheet
  tail.rotation.z = Math.PI / 4
  tail.castShadow = false
  bubble.add(tail)
  const mark = new Group()
  const hook = new Mesh(new TorusGeometry(0.14, 0.036, 8, 28, Math.PI * 1.4), m.accentFlat)
  hook.rotation.z = -Math.PI * 0.4
  hook.position.set(0, 0.56, 0)
  const drop = new Mesh(new BoxGeometry(0.072, 0.14, 0.02), m.accentFlat)
  drop.position.set(0.035, 0.36, 0)
  const point = new Mesh(new CylinderGeometry(0.047, 0.047, 0.02, 20), m.accentFlat)
  point.rotation.x = Math.PI / 2
  point.position.set(0.035, 0.2, 0)
  mark.add(hook, drop, point)
  mark.position.set(-0.03, 0, 0.045)
  bubble.add(mark)
  bubble.rotation.y = Math.PI / 4
  const bubbleRest = new Vector3(-1.85, 3.75, 1.85) // to the left of the core, as the camera sees it
  world.add(bubble)

  // the way through: question into the core, answer out of it, each in an arc of its own
  const askLine = new LineBasicMaterial({ color: palette.accent, transparent: true, opacity: 0 })
  const tellLine = new LineBasicMaterial({ color: palette.accent, transparent: true, opacity: 0 })
  const ask = new kit.Route(2)
  const tell = new kit.Route(2)
  ask.bend.set(0, 0.22, 0)
  tell.bend.set(0, 0.22, 0)
  world.add(ask.line(askLine), tell.line(tellLine))

  // one round of asking, in parts of the whole: the question leaves, lands, the core
  // thinks, the answer leaves, lands, is written, and rests
  const ROUND = 5.8
  const ASK = [0.03, 0.3]
  const THINK = [0.24, 0.5]
  const TELL = [0.5, 0.76]
  const WRITE = [0.76, 0.93]
  let coreY = CORE_Y
  let spin = 0.4
  let was = 0
  let written = 1
  // what must stay in the frame: the rim of the platform, the top of the core, and the
  // upper corners of the bubble and of the card
  const rim = Array.from({ length: 8 }, (_, n) => new Vector3(Math.cos((n * Math.PI) / 4) * 4.1, 0, Math.sin((n * Math.PI) / 4) * 4.1))
  const coreTop = new Vector3()
  const bubbleTop = new Vector3()
  const cardTop = new Vector3()
  const built = {
    focus,
    callouts,
    reach: [...rim, coreTop, bubbleTop, cardTop],
    center: new Vector3(0, 1.8, 0),
    views: [
      { az: 45, el: ISO, half: [4.55, 3.7], shift: [0, -0.55] },
      { az: 45, el: ISO, half: [4.37, 3.55], shift: [0, -0.62] },
      { az: 45, el: 11, half: [5.05, 3.35], shift: [0.25, 0.12] },
    ],
    lift: 0,
    tint: 0, // how far every line goes toward coral (view 1: all of them are being read)
    pose(w) {
      first = w[0]
      reading = w[1]
      near = w[2]
      const lean = kit.inOut(reading)
      const forward = kit.inOut(kit.stage(near, 0, 0.8))
      const reach = REACH - DRAW * lean
      coreY = CORE_Y - 0.55 * lean
      movePoint(stem, 1, { x: 0, y: coreY - 1.2, z: 0 })
      cardAt.copy(cardRest).lerp(cardNear, forward)
      // the two lines make room for the figures as the card comes forward, the rule is
      // drawn, and the bars rise one after another, each a little too far and back
      rows.forEach((row, i) => {
        row.position.y = lerp(ROWS[i][0], ROWS[i][1], forward)
      })
      figures.visible = near > 0.3
      rule.scale.x = Math.max(0.001, kit.easeOut(kit.stage(near, 0.45, 0.7)))
      bars.forEach((bar, i) => {
        bar.scale.y = Math.max(0.001, kit.settle(kit.stage(near, 0.58 + i * 0.1, 0.86 + i * 0.07), 1.7))
      })
      const size = 1 + 0.75 * forward
      // over the card, clear of the labels below it (a label rises when its thing is picked)
      note.copy(cardAt).y += size + 0.34
      // the card's near edge, half way up: where the lines from the core arrive
      edgeOfCard.set(cardAt.x - 0.53 * size, cardAt.y + 0.5 * size, cardAt.z + 0.53 * size)
      for (const f of focus) {
        const [dx, dz] = f.dir
        f.group.position.x = dx * reach
        f.group.position.z = dz * reach
        f.spot.set(dx * reach, THICK, dz * reach)
        f.wire.points[0].set(dx * reach, THICK + f.height + 0.4, dz * reach)
        f.wire.points[1].set(dx * 0.9, coreY - 0.55, dz * 0.9)
        f.wire.bend.set(dx * 0.22, 0.2, dz * 0.22)
        f.wire.build()
        // on to the card's near edge, once the card has come forward
        f.onward.points[0].copy(f.wire.points[1])
        f.onward.points[1].copy(edgeOfCard)
        f.onward.bend.set(0, 0.1, 0)
        f.onward.build().draw(kit.inOut(kit.stage(near, 0.55, 1)))
      }
      built.lift = reading * 1.6
      built.tint = reading * 0.92
      // the question and the answer are the story of the first step; after it they stay,
      // quietly (and the lines from the things take over the way to the card)
      askLine.opacity = 0.9 * first + 0.28 * (reading + near)
      tellLine.opacity = 0.9 * first + 0.28 * reading
    },
    update({ time, still, dt, amount }) {
      amounts = amount
      const round = still ? 0.62 : (time / ROUND) % 1
      const asking = first > 0.98
      if (!still && asking) {
        const crossed = (mark) => was < mark && round >= mark
        if (crossed(ASK[0])) sending.kick(-2.6)
        if (crossed(ASK[1])) {
          beat.kick(2.4)
          hurry.kick(1.6)
        }
        if (crossed(TELL[1])) taking.kick(2.6)
      }
      thinking = round >= THINK[0] && round < THINK[1]
      was = round
      // the card keeps its answer until the next one lands: then its lines are wiped and
      // written again, from the left, one after another
      const goal = !asking || still || round < WRITE[0] ? 1 : round < WRITE[0] + 0.025 ? 0 : kit.stage(round, WRITE[0] + 0.025, WRITE[1])
      written = still ? 1 : lerp(written, goal, 1 - Math.exp(-dt * 22))
      rows.forEach((row, i) => {
        row.scale.x = Math.max(0.001, kit.easeOut(kit.stage(written, i * 0.24, i * 0.24 + 0.52)))
      })

      const bob = still ? 0 : kit.drift(time * 0.8, 3) * 0.085
      core.position.y = coreY + bob
      // the core turns faster while it has something to read, and beats when it arrives
      spin += still ? 0 : dt * (0.12 + 0.5 * reading + Math.max(0, hurry.step(dt)) * 0.9)
      core.rotation.y = spin
      core.rotation.z = still ? 0 : kit.drift(time * 0.5, 9) * 0.05
      core.scale.setScalar(1 + (still ? 0 : beat.step(dt) * 0.045))
      const forward = kit.inOut(kit.stage(near, 0, 0.8))
      card.position.copy(cardAt)
      card.position.y -= bob * 0.6 * (1 - near)
      card.scale.setScalar((1 + 0.75 * forward) * (1 + (still ? 0 : taking.step(dt) * 0.05)))
      bars[2].scale.x = 1 + (still ? 0 : fed.step(dt) * 0.12)
      bubble.position.copy(bubbleRest)
      bubble.position.y += still ? 0 : kit.drift(time * 0.7, 5) * 0.06
      bump(bubble, still ? 0 : sending.step(dt) * 0.06)

      // bubble's near edge to the core; the core to the card's near edge
      ask.points[0].set(bubble.position.x + 0.46, bubble.position.y + 0.43, bubble.position.z - 0.46)
      ask.points[1].set(-0.72, core.position.y + 0.25, 0.72)
      tell.points[0].set(0.72, core.position.y + 0.25, -0.72)
      tell.points[1].copy(edgeOfCard).setY(card.position.y + 0.5 * card.scale.x)
      ask.build()
      tell.build()
      coreTop.set(0, core.position.y + 1.25, 0)
      bubbleTop.set(bubble.position.x - 0.46, bubble.position.y + 0.9, bubble.position.z + 0.46)
      cardTop.set(card.position.x + 0.53 * card.scale.x, card.position.y + card.scale.x, card.position.z - 0.53 * card.scale.x)
      if (first > 0.5) {
        const show = kit.stage(first, 0.9, 1)
        if (still) {
          kit.flow.ride(ask, 0.5, { size: 0.1 })
          kit.flow.ride(tell, 0.5, { size: 0.1 })
        } else {
          kit.flow.ride(ask, kit.stage(round, ASK[0], ASK[1]), { size: 0.1 * show, key: 2, wander: 0.05 })
          kit.flow.ride(tell, kit.stage(round, TELL[0], TELL[1]), { size: 0.1 * show, key: 6, wander: 0.05 })
        }
      }
    },
  }
  return built
}

/** The four things and their twins. Each click on it explains one more thing:
 *    0  it mirrors: something changes in a tool (the real thing gives a little), a dot
 *       crosses the glass, and its twin gives the same way a moment after
 *    1  it works: one agent for each thing, each at its own pace: it waits by the core,
 *       glides out to its thing, works there, and glides back; the job in hand is named
 *    2  you decide: a draft is made at the twin, glides to a gate on the glass and waits
 *       there; when it is approved the tick is drawn, the glass ripples, and the draft
 *       goes on into the real thing */
function buildHandoff(world, m, palette, p, kit) {
  const SIZE = 4.6
  const THICK = 0.26
  const APART = 2.85
  const SCALE = 0.74
  const half = SIZE / 2
  const real = new Group()
  const twin = new Group()
  real.position.x = -APART
  twin.position.x = APART
  world.add(real, twin)
  real.add(p.box(SIZE, THICK, SIZE, 0, 0, 0))
  twin.add(p.box(SIZE, THICK, SIZE, 0, 0, 0))
  // in the middle of the real plate, the business; in the middle of the twin, its core
  real.add(p.box(0.95, 0.6, 0.95, 0, THICK, 0))
  real.add(p.box(0.5, 0.32, 0.5, 0.1, THICK + 0.6, -0.1))
  twin.add(p.drum(0.44, 0.3, 0, THICK, 0))
  const gem = p.solid(new IcosahedronGeometry(0.3, 0), 0, THICK + 0.3 + 0.32, 0, m.facet)
  twin.add(gem)

  const hub = new Vector3(APART, THICK, 0)
  const kinds = things(p)
  const callouts = []
  const GATE_Y = 1.55 // where a line crosses the glass
  const changed = [0, 1, 2, 3].map(() => new kit.Spring(170, 11)) // a real thing changes
  const copied = [0, 1, 2, 3].map(() => new kit.Spring(170, 11)) // and its twin follows
  const at = new Vector3()
  let amounts = [1, 0, 0, 0]
  let mirroring = 1
  let working = 0
  let deciding = 0
  const focus = diamond(1.42).map(([x, z], i) => {
    const f = part(palette)
    // the twin's copy: frosted until it is the one at work
    f.material.transparent = true
    f.material.depthWrite = false
    f.ghost = true
    f.rest = 0xb4b7c4
    f.restOpacity = 0.46
    f.rise = 0.14
    f.solid = new Group()
    f.solid.position.set(x, THICK, z)
    f.solid.scale.setScalar(SCALE)
    f.solid.add(p.drum(0.8, 0.07, 0, 0, 0))
    f.thing = new Group()
    kinds[i][0](f.thing, m.solid, m.edge)
    f.solid.add(f.thing)
    real.add(f.solid)

    f.group.position.set(x, THICK, z)
    f.group.scale.setScalar(SCALE)
    f.group.add(p.drum(0.8, 0.07, 0, 0, 0))
    f.copy = new Group()
    kinds[i][0](f.copy, f.material, m.edge)
    f.copy.traverse((object) => {
      object.castShadow = false
    })
    f.group.add(f.copy)
    twin.add(f.group)

    // one line between the two, through the glass: what changes goes from the real thing
    // to its twin, and the work goes back the other way
    const height = kinds[i][1] * SCALE
    const lift = THICK + height + 0.12
    f.route = new kit.Route(3, { round: 1.1 })
    f.route.points[0].set(-APART + x, lift, z)
    f.route.points[1].set(0, GATE_Y, z)
    f.route.points[2].set(APART + x, lift, z)
    f.route.build()
    world.add(f.route.line(f.link))
    Object.assign(f, { spot: new Vector3(APART + x, THICK, z), hub, reach: 0.8 * SCALE, height, at: [x, z] })
    // view 1 names the job in hand, under the label of the thing in view
    callouts.push({ view: 1, only: i, under: i, at: f.spot })
    // view 2 says what the gate is, over the point where this thing's line meets the glass
    callouts.push({ view: 2, only: i, at: new Vector3(0, GATE_Y + 0.98, z) })
    // it mirrors: a change in the real thing (it gives, and a ring spreads), a dot through
    // the glass, then the same in its twin. All four do it, each at its own pace
    const ring = (px, strength) => kit.ripples.ring(at.set(px, THICK + 0.08, z), { size: 0.6, strength: 0.4 + amounts[i] * 0.4 + strength })
    kit.flow.stream(f.route, {
      count: 1,
      period: 2.3 + ((i * 5) % 4) * 0.33,
      travel: 0.56,
      size: 0.11,
      seed: 91 + i,
      wander: 0.05,
      loud: () => Math.max(amounts[i], 0.62),
      on: () => mirroring > 0.98,
      show: () => (mirroring > 0.9 ? 1 : 0),
      onLeave: () => {
        changed[i].kick(2 + amounts[i] * 1.4)
        ring(-APART + x, 0)
      },
      onPass: () => kit.ripples.ring(at.set(0.02, GATE_Y, z), { size: 0.3, upright: true, strength: 0.4 + amounts[i] * 0.4 }),
      onArrive: () => {
        copied[i].kick(2 + amounts[i] * 1.4)
        ring(APART + x, 0.05)
      },
    })
    return f
  })

  const pane = new Mesh(new PlaneGeometry(SIZE, 2.3), m.pane)
  pane.rotation.y = Math.PI / 2
  pane.position.set(0, 1.15, 0)
  pane.add(new LineSegments(new EdgesGeometry(pane.geometry), m.link))
  world.add(pane)

  // a small sheet of paper, standing up to face the camera: a headline and two lines
  const paperOf = (wide, tall) => {
    const group = new Group()
    const sheet = p.box(wide, tall, 0.03, 0, 0, 0, m.paper)
    sheet.castShadow = false
    const headline = new Mesh(new BoxGeometry(wide * 0.5, tall * 0.13, 0.012), m.accentFlat)
    headline.position.set(-wide * 0.17, tall * 0.72, 0.022)
    const body = new Mesh(new BoxGeometry(wide * 0.72, tall * 0.1, 0.012), m.ink)
    body.position.set(0, tall * 0.45, 0.022)
    const more = new Mesh(body.geometry, m.ink)
    more.position.set(0, tall * 0.24, 0.022)
    group.add(sheet, headline, body, more)
    world.add(group)
    return group
  }

  // view 1: the agents, one for each thing, each with a pace of its own; and the piece of
  // work each one leaves at its thing, a sheet that rises from it
  const pace = kit.rng(407)
  const agents = focus.map((f, i) => {
    const mesh = new Mesh(new OctahedronGeometry(0.26, 0), m.accentLit)
    mesh.castShadow = true
    world.add(mesh)
    const made = paperOf(0.5, 0.36)
    made.rotation.y = radians(34)
    return { mesh, made, life: 9, round: 2.9 + pace() * 1.1, phase: (i + pace() * 0.6) / 4, was: 0, done: new kit.Spring(160, 10), turn: pace() * 6 }
  })
  // view 2: the gate, a ring on the glass where the line in view crosses, with a tick in
  // it once the work is approved; and the draft that waits there
  const gate = new Group()
  const hoop = p.ring(0.5, 0, m.mark, 56)
  const tick = p.line([[0, 0, 0.24], [-0.19, 0, 0.06], [0.24, 0, -0.27]], m.mark)
  gate.add(hoop, p.ring(0.43, 0, m.mark, 56), tick)
  gate.rotation.z = Math.PI / 2 // the ring was drawn flat: stand it up in the plane of the glass
  world.add(gate)
  const draft = paperOf(0.72, 0.52)
  const approved = new kit.Spring(190, 9)

  // one round of a draft, in parts of the whole
  const ROUND = 5.4
  const OUT = [0.03, 0.34] // from the twin to the gate
  const OK = 0.58 // it is approved
  const ON = [0.62, 0.9] // from the gate to the real thing
  const TURN = 84 // the camera's turn in view 2, in degrees: it faces the glass
  let was = 0
  let inside = 0
  let lines = 1
  // what must stay in the frame: the twin's corners always; the real plate, the glass and
  // the two middles until the tools slide away
  const corners = [[half, half], [-half, half], [half, -half], [-half, -half]]
  const hold = [
    ...corners.map(([dx, dz]) => new Vector3(APART + dx, 0, dz)),
    ...corners.map(([dx, dz]) => new Vector3(-APART + dx, 0, dz)),
    new Vector3(0, 2.3, half),
    new Vector3(0, 2.3, -half),
    new Vector3(-APART, 1.5, 0),
    new Vector3(APART, 1.4, 0),
  ]
  const reach = hold.map((point) => point.clone())
  const safe = new Vector3()
  const built = {
    focus,
    callouts,
    reach,
    center: new Vector3(0, 0.95, 0),
    views: [
      { az: 45, el: ISO, half: [5.75, 3.3], shift: [0, -1.05], room: 3 }, // both plates, side by side
      { az: 34, el: ISO, half: [3.9, 2.6], shift: [2.36, -1.25], room: 1 }, // inside the twin: the twin alone
      { az: TURN, el: 20, half: [3.9, 2.5], shift: [0, -0.55], room: 2 }, // facing the glass: the twin in front, the tools behind it
    ],
    // the two plates, named under them: the real one under its left corner, the twin under
    // its near corner (the two corners that stay clear of the other plate in every view)
    notes: [new Vector3(-APART - half, 0, half), new Vector3(APART + half, 0, half)],
    notesShown: [1, 1],
    lift: 0,
    tint: 0,
    pose(w) {
      mirroring = w[0]
      // step two happens inside the twin: the tools and the glass draw back to nothing, and
      // the copies firm up
      inside = kit.inOut(kit.stage(w[1], 0, 0.72))
      working = kit.settle(kit.stage(w[1], 0.4, 1), 1.6)
      deciding = w[2]
      m.mark.opacity = kit.stage(deciding, 0.5, 0.9)
      built.hush = kit.stage(deciding, 0.3, 0.8) // at the gate, only the thing in view is named
      const there = Math.max(0.001, 1 - inside)
      real.scale.setScalar(there)
      pane.scale.setScalar(there)
      real.visible = pane.visible = there > 0.01
      built.notesShown[0] = 1 - kit.stage(w[1], 0, 0.3)
      for (const f of focus) f.restOpacity = lerp(0.46, 0.85, kit.stage(w[1], 0.3, 0.9))
      lines = 1 - kit.stage(w[1], 0, 0.3)
      // the frame holds what is there: the real plate about its middle, the glass about its own
      for (let n = 4; n < 8; n += 1) reach[n].copy(hold[n]).sub(safe.set(-APART, 0, 0)).multiplyScalar(there).add(safe)
      for (let n = 8; n < 10; n += 1) reach[n].set(0, 1.15 + 1.15 * there, hold[n].z * there)
      reach[10].set(-APART, 1.5 * there, 0)
      // (once they are almost nothing they hold the frame no longer)
      const held = kit.stage(there, 0, 0.15)
      for (let n = 4; n < 11; n += 1) reach[n].lerp(safe.set(APART, 0.4, 0), 1 - held)
    },
    update({ index, time, still, dt, amount }) {
      amounts = amount
      const [fx, z] = focus[index].at
      focus.forEach((f, i) => {
        bump(f.thing, still ? 0 : changed[i].step(dt) * 0.15)
        bump(f.copy, still ? 0 : copied[i].step(dt) * 0.15)
        // every line while the two sides mirror; none inside the twin; only the line of
        // the thing in view at the gate
        f.route.draw(lines * (1 - kit.stage(deciding, 0.15, 0.7) * (1 - amount[i])))
      })
      gem.rotation.y = still ? 0.4 : 0.4 + time * 0.25
      const turnBy = radians(TURN)

      // the agents: wait by the core, glide out, work, leave a piece of work, glide back
      agents.forEach((agent, i) => {
        const [x, az] = focus[i].at
        const round = still ? [0.58, 0.3, 0.9, 0.12][i] : (time / agent.round + agent.phase) % 1
        const out = round < 0.16 ? 0 : round < 0.44 ? kit.inOut(kit.stage(round, 0.16, 0.44)) : round < 0.72 ? 1 : 1 - kit.inOut(kit.stage(round, 0.72, 1))
        const moving = (round >= 0.16 && round < 0.44) || round >= 0.72
        const atWork = round >= 0.44 && round < 0.72
        if (!still && working > 0.9 && agent.was < 0.72 && round >= 0.72) {
          // its job at the thing is done
          agent.done.kick(2.2)
          agent.life = 0
          copied[i].kick(1.2 + amount[i] * 1.2)
          kit.ripples.ring(at.set(APART + x, THICK + 0.08, az), { size: 0.6, strength: 0.4 + amount[i] * 0.4 })
        }
        agent.was = round
        const far = lerp(0.34, 0.8, out)
        const circle = atWork && !still ? (round - 0.44) * 22 : 0 // a small turn about its place while it works
        const hover = still ? 0 : kit.drift(time * 1.3, i * 3 + 1) * 0.045
        agent.mesh.position.set(
          APART + x * far + (atWork ? Math.cos(circle) * 0.1 : 0),
          THICK + 0.7 + Math.sin(Math.PI * out) * 0.3 + hover,
          az * far + (atWork ? Math.sin(circle) * 0.1 : 0),
        )
        agent.turn += still ? 0 : dt * (moving ? 5.5 : 1.4)
        agent.mesh.rotation.y = agent.turn
        agent.mesh.rotation.z = moving && !still ? 0.32 : 0
        const size = working * lerp(0.85, 1.3, amount[i]) * (1 + (still ? 0 : agent.done.step(dt) * 0.12))
        agent.mesh.scale.setScalar(Math.max(0.001, size))
        agent.mesh.visible = working > 0.01
        // what it made: a sheet that rises from the thing and is gone
        agent.life += dt
        const age = still ? (i === index ? 0.32 : 2) : agent.life / 1.8
        const there = age < 1 ? kit.settle(kit.stage(age, 0, 0.2), 1.6) * (1 - Math.pow(kit.stage(age, 0.7, 1), 2)) : 0
        agent.made.visible = there > 0.01 && working > 0.5
        agent.made.position.set(APART + x, THICK + 0.85 + kit.easeOut(Math.min(1, age)) * 0.7, az)
        agent.made.scale.setScalar(Math.max(0.001, there * lerp(0.8, 1.15, amount[i])))
      })

      // the draft of the thing in view: made at the twin, out to the glass, held there,
      // approved, on into the real thing
      gate.position.set(0.02, GATE_Y, z)
      const shown = kit.stage(deciding, 0.55, 1)
      const round = still ? 0.6 : (time / ROUND) % 1
      if (!still && deciding > 0.98) {
        if (was < OK && round >= OK) {
          approved.kick(3)
          kit.ripples.ring(at.set(0.02, GATE_Y, z), { size: 0.75, upright: true })
        }
        if (was < ON[1] && round >= ON[1]) {
          changed[index].kick(3)
          kit.ripples.ring(at.set(-APART + fx, THICK + 0.08, z), { size: 0.62 })
          kit.ripples.ring(at.set(-APART + fx, THICK + 0.08, z), { size: 0.95, life: 1.3, strength: 0.5 })
        }
      }
      was = round
      const route = focus[index].route
      // the route runs real, glass, twin: the draft comes back along it
      const along = round < OUT[1] ? 1 - 0.5 * kit.inOut(kit.stage(round, OUT[0], OUT[1])) : round < ON[0] ? 0.5 : 0.5 - 0.5 * Math.pow(kit.stage(round, ON[0], ON[1]), 1.7)
      route.at(along, draft.position)
      const waiting = round >= OUT[1] && round < ON[0]
      draft.position.y += -0.1 + (waiting && !still ? kit.drift(time * 1.6, 4) * 0.04 : 0)
      draft.rotation.y = turnBy + (waiting && !still ? kit.drift(time * 1.1, 8) * 0.14 : 0)
      // it grows out of the twin and sinks into the real thing: it never jumps back
      const made = kit.outBack(kit.stage(round, 0, 0.1), 1.6) * (1 - Math.pow(kit.stage(round, ON[1] - 0.06, ON[1] + 0.02), 2))
      draft.scale.setScalar(Math.max(0.001, shown * made))
      draft.visible = deciding > 0.3
      // the gate breathes while the draft waits; the tick is drawn when it is approved
      const breath = waiting && round < OK && !still ? 1 + 0.08 * Math.sin((round - OUT[1]) * ROUND * 5.2) : 1
      hoop.scale.setScalar(breath)
      gate.scale.setScalar(Math.max(0.001, shown * (1 + (still ? 0 : approved.step(dt) * 0.1))))
      const ticked = still ? 1 : kit.outBack(kit.stage(round, OK, OK + 0.05), 2) * (1 - kit.stage(round, 0.95, 1))
      tick.scale.setScalar(Math.max(0.001, ticked))
      tick.visible = ticked > 0.01
    },
  }
  return built
}

const BUILDERS = { stack: buildStack, graph: buildGraph, mirror: buildMirror, layers: buildLayers, answers: buildAnswers, handoff: buildHandoff }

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
 * @param {{ kind: 'stack'|'graph'|'mirror'|'layers'|'answers'|'handoff', theme: 'light'|'dark', focus: number, still?: boolean,
 *           onLayout?: (points: object[], notes: object[], words: object[]) => void }} options
 *   `still` draws single frames with no motion (reduced motion, screenshots);
 *   `onLayout` gets, in CSS pixels, where each answer's label belongs: `side` 1 hangs it
 *   under that point, -1 stands it over the point, 0 centres it on the point. `notes` are
 *   the points where a model's captions end (the names of the stack's layers), each with
 *   `shown` from 0 to 1. A label of the second set comes with `dx`, `dy` instead of `side`:
 *   the point is on the edge of its thing's stand, and the label lies that way from it.
 *   `words` are where the words a view adds belong, each with `shown` from 0 to 1.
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
    plain: new MeshLambertMaterial({ color: 0xffffff }), // takes its colour per piece
    accentLit: new MeshLambertMaterial({ color: palette.accent }),
    mark: new LineBasicMaterial({ color: palette.accent, transparent: true, opacity: 0 }), // drawn only in the view that needs it
    paper: new MeshBasicMaterial({ color: 0xffffff }),
    ink: new MeshBasicMaterial({ color: 0x2a2b31 }),
    accentFlat: new MeshBasicMaterial({ color: palette.accent }),
    edge: new LineBasicMaterial({ color: palette.edge, transparent: true, opacity: palette.edgeOpacity }),
    ghostEdge: new LineBasicMaterial({ color: palette.link, transparent: true, opacity: palette.ghostEdge }),
    link: new LineBasicMaterial({ color: palette.link, transparent: true, opacity: palette.linkOpacity }),
    pane: new MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: palette.pane, side: DoubleSide, depthWrite: false }),
  }
  // what the second set of models moves with (motion.js): dots, rings, springs, curves
  const kit = { flow: new Flow(world, { accent: palette.accent, quiet: QUIET }), ripples: new Ripples(world, palette.accent), Route, Spring, drift, easeOut, inOut, outBack, rng, settle, stage }
  const built = (BUILDERS[kind] || buildStack)(world, m, palette, pieces(m), kit)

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

  // A model has one view or several. A view is where the camera stands (`az` around the
  // model, `el` above the floor, in degrees), how much room the model needs in it (`half`
  // a width and a height) and where to centre (`shift`), plus whatever the model's own
  // `pose` does with it. `weight` holds how far into each view the model is: a click
  // moves it from one to the next, and everything in between is a blend.
  const views = built.views || [{ az: 45, el: ISO, half: built.half || [built.radius, built.radius], shift: built.shift || [0, 0] }]
  // A move from one view to the next takes MOVE seconds. `weight` goes there in a straight
  // line; each part of the model takes its own slice of the move and its own curve (the
  // camera slow-fast-slow, a model's shapes in sequence), so a move reads as a sequence
  // and not as one slide.
  const MOVE = 1.35
  let view = 0
  let moved = 1
  const weight = views.map((_, i) => (i === 0 ? 1 : 0))
  const left = weight.slice()
  const eased = weight.slice()
  const leftEased = weight.slice()
  // The camera goes first into a view that needs more room, and last into one that needs
  // less: the model is never larger than its frame on the way.
  let roomier = true
  const roomOf = (v) => v.room ?? v.half[0] * v.half[1] // (a view may say itself how much room what it shows needs)
  const blend = (pick) => {
    let sum = 0
    let all = 0
    for (let i = 0; i < views.length; i += 1) {
      sum += pick(views[i]) * eased[i]
      all += eased[i]
    }
    return sum / (all || 1)
  }
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 100)
  let pixelsPerUnit = 1
  const inFrame = new Vector3()
  const ROOM = 0.3 // the least room kept between the model and the edge of its frame
  let stoodBack = 1 // for tests: the most the camera has had to stand back to keep the model in
  const aim = () => {
    const az = radians(blend((v) => v.az))
    const el = radians(blend((v) => v.el))
    camera.position.set(Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az)).multiplyScalar(40).add(built.center)
    camera.lookAt(built.center)
    camera.updateMatrixWorld()
    const aspect = width / height
    let halfH = Math.max(blend((v) => v.half[1]), blend((v) => v.half[0]) / aspect)
    const sx = blend((v) => v.shift[0])
    const sy = blend((v) => v.shift[1])
    // The frame always holds the model. A model names the points that must stay in sight
    // (`reach`); where a move would carry one of them out (a part swings a little too far,
    // two moves overlap), the camera stands back just enough. At rest it changes nothing.
    if (built.reach) {
      let wider = 0
      for (const point of built.reach) {
        inFrame.copy(point).applyMatrix4(world.matrixWorld).applyMatrix4(camera.matrixWorldInverse)
        wider = Math.max(wider, (Math.abs(inFrame.x - sx) + ROOM) / (halfH * aspect), (Math.abs(inFrame.y - sy) + ROOM) / halfH)
      }
      // (it starts to stand back a little before it must, so the camera never jerks)
      const KNEE = 0.05
      if (wider > 1 - KNEE) wider = wider >= 1 + KNEE ? wider : 1 + (wider - 1 + KNEE) ** 2 / (4 * KNEE)
      else wider = 1
      halfH *= wider
      stoodBack = Math.max(stoodBack, wider)
    }
    Object.assign(camera, { left: -halfH * aspect + sx, right: halfH * aspect + sx, top: halfH + sy, bottom: -halfH + sy })
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    pixelsPerUnit = height / (2 * halfH)
  }

  let width = 1
  let height = 1

  // ---------- what changes: the part in view, the view, the theme, the size ----------
  let index = Math.max(0, Math.min(built.focus.length - 1, focus))
  const amount = built.focus.map((_, i) => (i === index ? 1 : 0))
  const white = new Color()
  const coral = new Color()
  const rest = new Color()
  const baseY = built.focus.map((f) => f.group.position.y)
  // the thing in view rises on a spring: up, a little too far, and settled
  const risen = built.focus.map((_, i) => {
    const spring = new Spring(210, 17)
    spring.rest(i === index ? 1 : 0)
    return spring
  })

  const paint = () => {
    white.set(palette.solid)
    coral.set(palette.accent)
    built.focus.forEach((f, i) => {
      const a = amount[i]
      f.material.color.copy(f.rest ? rest.set(f.rest) : white).lerp(coral, a)
      if (f.ghost) f.material.opacity = lerp(f.restOpacity ?? palette.ghost, 0.92, a)
      // a view can bring every line up (`lift`) and part of the way to coral (`tint`)
      f.link.color.set(palette.link).lerp(coral, Math.max(a, built.tint || 0))
      f.link.opacity = lerp(Math.min(1, palette.linkOpacity * (1 + (built.lift || 0))), 1, a)
      f.group.position.y = baseY[i] + f.rise * risen[i].x
    })
    built.paint?.(amount, palette, coral)
  }

  const anchor = new Vector3()
  const edge = new Vector3()
  const onScreenAt = (point, lift = 0, into = {}) => {
    anchor.copy(point)
    anchor.y += lift
    anchor.applyMatrix4(world.matrixWorld).project(camera)
    into.x = ((anchor.x + 1) / 2) * width
    into.y = ((1 - anchor.y) / 2) * height
    return into
  }
  /** Where a thing's label goes when the model can be seen from several sides: just
   *  outside the thing's stand, on the side away from the middle of its plate. The point
   *  returned is on the edge of the stand; `dx`, `dy` say which way the label lies. */
  const hubAt = {}
  const spotAt = {}
  const outside = (f, lift, into) => {
    const hub = onScreenAt(f.hub, 0, hubAt)
    const spot = onScreenAt(f.spot, lift, spotAt)
    const far = Math.hypot(spot.x - hub.x, spot.y - hub.y) || 1
    const dx = (spot.x - hub.x) / far
    const dy = (spot.y - hub.y) / far
    edge.copy(f.spot).sub(f.hub).setY(0).normalize().multiplyScalar(f.reach).add(f.spot)
    // a label that lies up the screen from its thing must clear the top of the thing
    edge.y += f.height * Math.max(0, -dy)
    onScreenAt(edge, lift, into)
    into.dx = dx
    into.dy = dy
    return into
  }
  // what `onLayout` is given: the same lists and objects every frame, filled in again
  const labelAt = built.focus.map(() => ({}))
  const noteAt = (built.notes || []).map(() => ({}))
  const wordAt = (built.callouts || []).map((c) => ({ under: c.under }))
  const layout = () => {
    if (!onLayout || !width) return
    world.updateMatrixWorld()
    built.focus.forEach((f, i) => {
      if (f.spot) outside(f, f.rise * risen[i].x, labelAt[i])
      else onScreenAt(f.anchor, f.rise * risen[i].x, labelAt[i]).side = f.side
      // a view about one thing alone (`hush`) keeps the label of that thing only
      labelAt[i].shown = 1 - (built.hush || 0) * (1 - amount[i])
    })
    ;(built.notes || []).forEach((point, i) => {
      const shown = built.notesShown ?? 1
      onScreenAt(point, 0, noteAt[i]).shown = Array.isArray(shown) ? shown[i] : shown
    })
    // the words a view adds to the model: shown as far as the model is in that view, and,
    // where a word belongs to one thing, as far as that thing is the one in view
    // (a word with `under` goes under that thing's label instead of at its own point)
    ;(built.callouts || []).forEach((c, i) => {
      const one = c.only ?? (width < NARROW ? c.narrow : undefined)
      // (they come last in a move to their view, and go first in a move away from it)
      onScreenAt(c.at, 0, wordAt[i]).shown = stage(weight[c.view], 0.74, 1) * (one === undefined ? 1 : amount[one])
    })
    onLayout(labelAt, noteAt, wordAt)
  }

  const fit = () => {
    const box = canvas.parentElement.getBoundingClientRect()
    width = Math.max(1, Math.round(box.width))
    height = Math.max(1, Math.round(box.height))
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.setSize(width, height, false)
    aim()
  }

  let time = 0
  let turn = 0 // where the pointer asks the model to turn, and to tip
  let tip = 0
  let turned = 0 // and where it has got to: it follows with some weight
  let tipped = 0
  const pressed = new Spring(230, 13) // a click on the model: it gives a little and comes back
  const draw = (dt) => {
    const ease = 1 - Math.exp(-dt * 9)
    let moving = false
    amount.forEach((a, i) => {
      const goal = i === index ? 1 : 0
      amount[i] = still || Math.abs(goal - a) < 0.002 ? goal : lerp(a, goal, ease)
      if (amount[i] !== goal) moving = true
    })
    moved = still ? 1 : Math.min(1, moved + dt / MOVE)
    const lead = inOut(roomier ? stage(moved, 0, 0.58) : stage(moved, 0.34, 1))
    for (let i = 0; i < weight.length; i += 1) {
      weight[i] = lerp(left[i], i === view ? 1 : 0, moved)
      eased[i] = lerp(leftEased[i], i === view ? 1 : 0, lead)
    }
    risen.forEach((spring, i) => {
      spring.to = i === index ? 1 : 0
      if (still) spring.rest()
      else spring.step(dt)
    })
    built.pose?.(weight, palette)
    // the model sways on two slow rhythms, so it never quite repeats, and leans after the
    // pointer with some weight
    const follow = 1 - Math.exp(-dt * 3.2)
    turned = still ? 0 : lerp(turned, turn, follow)
    tipped = still ? 0 : lerp(tipped, tip, follow)
    world.rotation.y = still ? 0 : (Math.sin(time * 0.29) * 0.72 + Math.sin(time * 0.47 + 1.3) * 0.28) * SWAY + turned
    world.rotation.x = tipped
    world.scale.setScalar(1 + (still ? 0 : pressed.step(dt) * 0.012))
    world.updateMatrixWorld()
    aim()
    paint()
    // the dots: a model places its own in `update`, then every stream moves on. In a still
    // frame they stand where a moment in the middle of things would find them.
    const clock = still ? STILL_AT : time
    kit.flow.begin(clock)
    built.update?.({ index, time: clock, still, ease, dt: still ? 0 : dt, amount })
    kit.flow.update(clock, still, dt)
    kit.flow.end()
    if (still) kit.ripples.clear()
    else kit.ripples.update(dt)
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
    tip = (((event.clientY - box.top) / box.height) * 2 - 1) * 0.03
  }
  const onLeave = () => {
    turn = 0
    tip = 0
  }
  const holder = canvas.parentElement // a button lies over the canvas, so the stage listens
  if (!still) {
    holder.addEventListener('pointermove', onPointer)
    holder.addEventListener('pointerleave', onLeave)
  }

  fit()
  draw(1)
  wake()

  return {
    /** Width over height of the room the model needs: a poster is taken at this shape. */
    aspect: views[0].half[0] / views[0].half[1],
    /** For tests: the furthest a full-size dot has gone in one frame, as a part of its path. */
    leap: () => {
      const most = kit.flow.leap
      kit.flow.leap = 0
      return most
    },
    /** For tests: the most the camera has had to stand back to keep the model in its frame (1 = never). */
    stoodBack: () => {
      const most = stoodBack
      stoodBack = 1
      return most
    },
    /** How many views the model has. */
    views: views.length,
    /** The words each view adds to the model: for every one, its view and its place in that
     *  view's list. `onLayout` gets their positions in this order. */
    callouts: (built.callouts || []).map((c, i, all) => ({ view: c.view, n: all.slice(0, i).filter((other) => other.view === c.view && other.only === undefined).length, only: c.only })),
    /** Move to view `i`: the camera and the model's pose glide there. */
    setView(i) {
      const next = ((i % views.length) + views.length) % views.length
      if (next === view) return
      for (let n = 0; n < weight.length; n += 1) {
        left[n] = weight[n]
        leftEased[n] = eased[n]
      }
      roomier = roomOf(views[next]) >= roomOf(views[view])
      view = next
      moved = 0
      pressed.kick(-2.4)
      redraw()
    },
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
      m.accentFlat.color.set(palette.accent)
      m.accentLit.color.set(palette.accent)
      m.mark.color.set(palette.accent)
      m.edge.color.set(palette.edge)
      m.edge.opacity = palette.edgeOpacity
      m.ghostEdge.color.set(palette.link)
      m.ghostEdge.opacity = palette.ghostEdge
      m.link.color.set(palette.link)
      m.link.opacity = palette.linkOpacity
      m.pane.opacity = palette.pane
      kit.flow.setColors(palette.accent, QUIET)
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
      holder.removeEventListener('pointermove', onPointer)
      holder.removeEventListener('pointerleave', onLeave)
      scene.traverse((object) => {
        object.geometry?.dispose()
        for (const material of [].concat(object.material || [])) material.dispose()
      })
      renderer.dispose()
    },
  }
}
