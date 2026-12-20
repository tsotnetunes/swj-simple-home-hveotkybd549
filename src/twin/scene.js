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

/** The stack. Each click on it explains one more thing about the twin:
 *    0  everything becomes an object: the three layers sit tight as one block, and only the
 *       business in miniature on top is in sight
 *    1  where each thing comes from: the block opens into an exploded view. The layers are
 *       named, the tool each thing starts at is named, and a trace runs tool, records, thing
 *    2  everything is linked: seen from above, the things are joined. Each join is named, and
 *       a bead runs along it the way the link reads */
function buildLayers(world, m, palette, p) {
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
  const tools = new Group()
  layers[0].add(tools)
  const TALL = [0.5, 0.62, 0.42, 0.56]
  SOURCES.forEach(([x, z], i) => {
    const block = p.box(BLOCK, TALL[i], BLOCK, x, top, z, focus[i].material)
    block.castShadow = false
    block.receiveShadow = false
    tools.add(block)
  })

  // the records: a field of dots, a few of them lit for the thing in view
  const DOTS = 9
  const SPREAD = 0.62
  const dots = new InstancedMesh(new CylinderGeometry(0.13, 0.13, 0.05, 24), m.plain, DOTS * DOTS)
  const at = new Matrix4()
  const dotOwner = []
  for (let i = 0; i < DOTS; i += 1) {
    for (let j = 0; j < DOTS; j += 1) {
      const x = (i - 4) * SPREAD
      const z = (j - 4) * SPREAD
      at.makeTranslation(x, top + 0.025, z)
      dots.setMatrixAt(i * DOTS + j, at)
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
  spots.forEach(([x, z], i) => {
    const f = focus[i]
    f.group.position.set(x, top, z)
    f.group.add(p.drum(0.8, 0.07, 0, 0, 0))
    kinds[i][0](f.group, f.material, m.edge)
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
    f.path = f.rest.map((point) => new Vector3(...point))
    f.trace = p.line([start, foot, head, end], f.link)
    world.add(f.trace)
    // view 1 names the tool, right over its block, in the room the open block leaves (the
    // two blocks at the far ends a little higher, so two long names never meet)
    // (on a small model only the tool of the thing in view is named: `narrow`)
    callouts.push({ view: 1, narrow: i, at: new Vector3(tx, top + TALL[i] + (i < 2 ? 0.4 : 0.95), tz) })
  })

  // view 2: each thing joined to the next one round. A join has its own line, so the two
  // joins of the thing in view can stand out; a bead runs along it the way the link reads
  // (a lead becomes a student), and its name sits just outside it
  const joins = spots.map(([x, z], i) => {
    const [nx, nz] = spots[(i + 1) % spots.length]
    const len = Math.hypot(nx - x, nz - z)
    const ux = (nx - x) / len
    const uz = (nz - z) / len
    const from = new Vector3(x + ux * 0.86, top + 0.014, z + uz * 0.86)
    const to = new Vector3(nx - ux * 0.86, top + 0.014, nz - uz * 0.86)
    const material = new LineBasicMaterial({ color: palette.accent, transparent: true, opacity: 0 })
    layers[2].add(p.line([from.toArray(), to.toArray()], material))
    const bead = new Mesh(new SphereGeometry(0.075, 16, 12), m.accentFlat)
    bead.visible = false
    layers[2].add(bead)
    const mx = (x + nx) / 2
    const mz = (z + nz) / 2
    const away = 1 + 0.5 / Math.hypot(mx, mz)
    const beside = new Vector3(mx * away, 0, mz * away)
    callouts.push({ view: 2, at: beside })
    return { from, to, material, bead, beside }
  })

  const notes = [2, 1, 0].map(() => new Vector3(-half, 0, half))
  const dotColor = new Color()
  let open = 0
  let fold = 0
  const built = {
    focus,
    callouts,
    center: new Vector3(0, 1.95, 0),
    views: [
      { az: 45, el: ISO, half: [4.95, 3.3], shift: [0, -0.85] },
      { az: 45, el: ISO, half: [6.6, 5.05], shift: [-0.45, 0.8] },
      { az: 0, el: 58, half: [4.15, 3.8], shift: [0, -0.5] },
    ],
    // the three layers, named at their left corners, top to bottom
    notes,
    notesShown: 0,
    lift: 0, // how much brighter every trace is (view 1 shows them all)
    pose(w) {
      open = w[1]
      fold = w[2]
      const gap = lerp(SHUT, OPENED, open)
      // seen from above, the two lower layers fold flat into the top plate, and the posts
      // and traces fold away with them: only the business and its links are left
      const flat = Math.max(0.001, 1 - fold)
      layers[0].position.y = 2 * gap * fold
      layers[1].position.y = gap + gap * fold
      layers[0].scale.y = flat
      layers[1].scale.y = flat
      layers[0].visible = fold < 0.98
      layers[1].visible = fold < 0.98
      layers[2].position.y = 2 * gap
      // while the block is closed there is no room between the plates: what stands on the
      // lower two comes up as the block opens
      tools.scale.y = Math.max(0.001, open)
      tools.visible = open > 0.02
      dots.visible = open > 0.02
      const surface = 2 * gap + top + 0.012
      for (const post of posts) {
        const at = post.geometry.attributes.position
        movePoint(post, 0, { x: at.getX(0), y: THICK + (2 * gap - THICK) * fold, z: at.getZ(0) })
        movePoint(post, 1, { x: at.getX(1), y: 2 * gap, z: at.getZ(1) })
      }
      for (const f of focus) {
        const [start, foot, head, end] = f.rest
        f.path[2].set(head[0], surface, head[2])
        f.path[3].set(end[0], surface, end[2])
        f.path[0].set(start[0], lerp(start[1], surface, fold), start[2]).lerp(f.path[3], fold)
        f.path[1].set(foot[0], lerp(foot[1], surface, fold), foot[2]).lerp(f.path[3], fold)
        f.path[2].lerp(f.path[3], fold)
        f.path.forEach((point, n) => movePoint(f.trace, n, point))
        f.trace.visible = open > 0.02 && fold < 0.98
        f.spot.y = 2 * gap + top
      }
      for (const join of joins) join.beside.y = surface
      hub.set(0, 2 * gap + top, 0)
      notes.forEach((note, n) => {
        note.y = (2 - n) * gap + THICK / 2
      })
      built.notesShown = open // the layers are named when the block is open
      built.lift = open
    },
    // a bead runs up the trace of the thing in view, once there is a trace to run on
    ride: () => (open < 0.5 || fold > 0.5 ? null : undefined),
    update({ time, still, amount }) {
      joins.forEach((join, i) => {
        // the two joins that touch the thing in view are the strong ones
        const mine = Math.max(amount[i], amount[(i + 1) % joins.length])
        join.material.opacity = fold * lerp(0.38, 1, mine)
        join.bead.visible = fold > 0.5
        if (!join.bead.visible) return
        join.bead.position.copy(join.from).lerp(join.to, still ? 0.5 : (time * 0.34 + i * 0.25) % 1)
        join.bead.scale.setScalar(lerp(0.7, 1.15, mine))
      })
    },
    paint(amount, colors, coral) {
      for (let n = 0; n < dotOwner.length; n += 1) {
        dotColor.set(colors.dot)
        if (dotOwner[n] >= 0) dotColor.lerp(coral, amount[dotOwner[n]])
        dots.setColorAt(n, dotColor)
      }
      dots.instanceColor.needsUpdate = true
    },
  }
  return built
}

/** The top layer, asked a question. Each click on it explains one more thing:
 *    0  ask it: a question goes in on one side of the core and an answer comes out on the
 *       other, about the thing in view
 *    1  it reads everything together: the four things lean in, every line turns coral with
 *       a bead running in to the core, the core beats, and each thing is named by what the
 *       twin reads from it
 *    2  it shows its work: seen from the side, the answer card comes forward with the
 *       figures on it, and the lines run on from the core to the card */
function buildAnswers(world, m, palette, p) {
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
  const focus = diamond(1).map(([dx, dz], i) => {
    const f = part(palette)
    f.group.position.set(dx * REACH, THICK, dz * REACH)
    f.group.add(p.drum(0.82, 0.07, 0, 0, 0))
    kinds[i][0](f.group, f.material, m.edge)
    world.add(f.group)
    // thing, core, and on to the answer card when the card comes forward
    f.path = [new Vector3(), new Vector3(), new Vector3()]
    f.wire = p.line([[0, 0, 0], [0, 1, 0], [0, 2, 0]], f.link)
    world.add(f.wire)
    Object.assign(f, { spot: new Vector3(), hub, reach: 0.82, height: kinds[i][1], dir: [dx, dz] })
    callouts.push({ view: 1, at: f.spot, under: i }) // what the twin reads from this thing, under its label
    return f
  })

  // the answer: a small card beside the core. It holds a headline and two lines; when it
  // comes forward it also shows the figures: three bars and a rule under them
  const card = new Group()
  const face = p.box(1.5, 1.0, 0.05, 0, 0, 0, m.paper)
  face.castShadow = false
  card.add(face)
  const ROWS = [[0.72, 0.86], [0.5, 0.72], [0.32, 0.6]] // each row's height at rest, and with the figures under it
  const rows = ROWS.map(([y], i) => {
    const row = new Mesh(new BoxGeometry(i === 0 ? 0.62 : 1.1, 0.055, 0.02), i === 0 ? m.accentFlat : m.ink)
    row.position.set(i === 0 ? -0.24 : 0, y, 0.035)
    card.add(row)
    return row
  })
  const figures = new Group()
  ;[0.16, 0.26, 0.36].forEach((h, i) => {
    const bar = new Mesh(new BoxGeometry(0.2, h, 0.02), i === 2 ? m.accentFlat : m.ink)
    bar.position.set(-0.38 + i * 0.38, 0.12 + h / 2, 0.035)
    figures.add(bar)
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

  // the way through: question into the core, answer out of it. Each half has its own line
  // and one bead goes down both
  const askLine = new LineBasicMaterial({ color: palette.accent, transparent: true, opacity: 0 })
  const tellLine = new LineBasicMaterial({ color: palette.accent, transparent: true, opacity: 0 })
  const way = [new Vector3(), new Vector3(), new Vector3(), new Vector3()]
  const asking = p.line([[0, 0, 0], [0, 1, 0]], askLine)
  const telling = p.line([[0, 0, 0], [0, 1, 0]], tellLine)
  const flow = new Mesh(new SphereGeometry(0.085, 20, 14), m.accentFlat)
  world.add(asking, telling, flow)

  let coreY = CORE_Y
  let near = 0
  let reading = 0
  let first = 1
  let spin = 0.4
  const built = {
    focus,
    callouts,
    center: new Vector3(0, 1.8, 0),
    views: [
      { az: 45, el: ISO, half: [4.55, 3.7], shift: [0, -0.55] },
      { az: 45, el: ISO, half: [4.25, 3.45], shift: [0, -0.62] },
      { az: 45, el: 11, half: [5.05, 3.35], shift: [0.25, 0.12] },
    ],
    lift: 0,
    tint: 0, // how far every line goes toward coral (view 1: all of them are being read)
    allBeads: 0,
    pose(w) {
      first = w[0]
      reading = w[1]
      near = w[2]
      const reach = REACH - DRAW * reading
      coreY = CORE_Y - 0.55 * reading
      movePoint(stem, 1, { x: 0, y: coreY - 1.2, z: 0 })
      cardAt.copy(cardRest).lerp(cardNear, near)
      card.scale.setScalar(1 + 0.75 * near)
      // the two lines make room for the figures as the card comes forward
      rows.forEach((row, i) => {
        row.position.y = lerp(ROWS[i][0], ROWS[i][1], near)
      })
      figures.scale.setScalar(Math.max(0.001, near))
      // over the card, clear of the labels below it (a label rises when its thing is picked)
      note.copy(cardAt).y += card.scale.x + 0.34
      // the card's near edge, half way up: where the line from the core arrives
      const reachOfCard = 0.53 * card.scale.x
      edgeOfCard.set(cardAt.x - reachOfCard, cardAt.y + 0.5 * card.scale.x, cardAt.z + reachOfCard)
      for (const f of focus) {
        const [dx, dz] = f.dir
        f.group.position.x = dx * reach
        f.group.position.z = dz * reach
        f.spot.set(dx * reach, THICK, dz * reach)
        f.path[0].set(dx * reach, THICK + f.height + 0.4, dz * reach)
        f.path[1].set(dx * 0.9, coreY - 0.55, dz * 0.9)
        // on to the card's near edge, once the card has come forward
        f.path[2].copy(f.path[1]).lerp(edgeOfCard, near)
        f.path.forEach((point, n) => movePoint(f.wire, n, point))
      }
      built.lift = reading * 1.6
      built.tint = reading * 0.92
      built.allBeads = reading
      // the question and the answer are the story of the first step; after it they stay,
      // quietly (and the lines from the things take over the way to the card)
      askLine.opacity = 0.9 * first + 0.28 * (reading + near)
      tellLine.opacity = 0.9 * first + 0.28 * reading
    },
    update({ time, still, dt }) {
      const bob = still ? 0 : Math.sin(time * 0.9) * 0.07
      core.position.y = coreY + bob
      // the core turns faster and beats while it reads
      spin += still ? 0 : dt * (0.12 + 0.55 * reading)
      core.rotation.y = spin
      core.scale.setScalar(1 + (still ? 0 : 0.035 * reading * Math.sin(time * 5.2)))
      card.position.copy(cardAt)
      card.position.y -= bob * 0.6 * (1 - near)
      bubble.position.copy(bubbleRest)
      bubble.position.y += bob * 0.6
      // bubble's near edge, core, core, card's near edge
      way[0].set(bubble.position.x + 0.46, bubble.position.y + 0.43, bubble.position.z - 0.46)
      way[1].set(-0.72, core.position.y + 0.25, 0.72)
      way[2].set(0.72, core.position.y + 0.25, -0.72)
      way[3].copy(edgeOfCard).setY(card.position.y + 0.5 * card.scale.x)
      movePoint(asking, 0, way[0])
      movePoint(asking, 1, way[1])
      movePoint(telling, 0, way[2])
      movePoint(telling, 1, way[3])
      flow.visible = first > 0.5
      if (flow.visible) {
        const t = still ? 0.25 : (time * 0.3) % 1
        if (t < 0.5) flow.position.copy(way[0]).lerp(way[1], t * 2)
        else flow.position.copy(way[2]).lerp(way[3], t * 2 - 1)
      }
    },
  }
  return built
}

/** The four things and their twins. Each click on it explains one more thing:
 *    0  it mirrors: every thing in your tools has a twin, side by side through the glass
 *    1  it works: one agent for each thing goes between the core and its thing, the one at
 *       the thing in view is the largest, and its job is named
 *    2  you decide: a draft leaves the twin, stops at a gate on the glass until it is
 *       approved, then goes on to the real thing */
function buildHandoff(world, m, palette, p) {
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
  twin.add(p.solid(new IcosahedronGeometry(0.3, 0), 0, THICK + 0.3 + 0.32, 0, m.facet))

  const hub = new Vector3(APART, THICK, 0)
  const kinds = things(p)
  const callouts = []
  const GATE_Y = 1.55 // where a line crosses the glass
  const focus = diamond(1.42).map(([x, z], i) => {
    const f = part(palette)
    // the twin's copy: frosted until it is the one at work
    f.material.transparent = true
    f.material.depthWrite = false
    f.ghost = true
    f.rest = 0xb4b7c4
    f.restOpacity = 0.3
    f.rise = 0.14
    const solid = new Group()
    solid.position.set(x, THICK, z)
    solid.scale.setScalar(SCALE)
    solid.add(p.drum(0.8, 0.07, 0, 0, 0))
    kinds[i][0](solid, m.solid, m.edge)
    real.add(solid)

    f.group.position.set(x, THICK, z)
    f.group.scale.setScalar(SCALE)
    f.group.add(p.drum(0.8, 0.07, 0, 0, 0))
    const copy = new Group()
    kinds[i][0](copy, f.material, m.edge)
    copy.traverse((object) => {
      object.castShadow = false
    })
    f.group.add(copy)
    twin.add(f.group)

    // the work goes from the twin, through the glass, back to the real thing
    const height = kinds[i][1] * SCALE
    const lift = THICK + height + 0.12
    const points = [[APART + x, lift, z], [0, GATE_Y, z], [-APART + x, lift, z]]
    f.path = points.map((point) => new Vector3(...point))
    world.add(p.line(points, f.link))
    Object.assign(f, { spot: new Vector3(APART + x, THICK, z), hub, reach: 0.8 * SCALE, height, at: [x, z] })
    callouts.push({ view: 1, only: i, under: i, at: f.spot })
    // view 1 names the job in hand, under the label of the thing in view
    // view 2 says what the gate is, over the point where this thing's line meets the glass
    callouts.push({ view: 2, only: i, at: new Vector3(0, GATE_Y + 0.74, z) })
    return f
  })

  const pane = new Mesh(new PlaneGeometry(SIZE, 2.3), m.pane)
  pane.rotation.y = Math.PI / 2
  pane.position.set(0, 1.15, 0)
  pane.add(new LineSegments(new EdgesGeometry(pane.geometry), m.link))
  world.add(pane)

  // view 1: the agents, one for each thing. Each goes between the core and its thing
  const agents = focus.map(() => {
    const agent = new Mesh(new OctahedronGeometry(0.2, 0), m.accentLit)
    agent.castShadow = true
    world.add(agent)
    return agent
  })
  // view 2: the gate, a ring on the glass where the line in view crosses, with a tick in
  // it once the work is approved; and the draft that waits there, a small sheet
  const gate = new Group()
  gate.add(p.ring(0.34, 0, m.mark, 48))
  const tick = p.line([[0, 0, 0.16], [-0.13, 0, 0.04], [0.16, 0, -0.18]], m.mark)
  gate.add(tick)
  gate.rotation.z = Math.PI / 2 // the ring was drawn flat: stand it up in the plane of the glass
  world.add(gate)
  const draft = new Group()
  const sheet = p.box(0.64, 0.03, 0.44, 0, 0, 0, m.paper)
  sheet.castShadow = false
  const headline = new Mesh(new BoxGeometry(0.32, 0.012, 0.06), m.accentFlat)
  headline.position.set(-0.1, 0.037, -0.1)
  const body = new Mesh(new BoxGeometry(0.46, 0.012, 0.045), m.ink)
  body.position.set(-0.03, 0.037, 0.07)
  draft.add(sheet, headline, body)
  world.add(draft)

  const smooth = (t) => t * t * (3 - 2 * t)
  let working = 0
  let deciding = 0
  const built = {
    focus,
    callouts,
    center: new Vector3(0, 0.95, 0),
    views: [
      { az: 45, el: ISO, half: [5.75, 3.3], shift: [0, -1.05] },
      { az: 39, el: ISO, half: [5.6, 3.2], shift: [0.2, -1.05] },
      { az: 60, el: 27, half: [5.3, 3.0], shift: [0, -0.85] },
    ],
    // the two plates, named under them: the real one under its left corner, the twin under
    // its near corner (the two corners that stay clear of the other plate in every view)
    notes: [new Vector3(-APART - half, 0, half), new Vector3(APART + half, 0, half)],
    notesShown: 1,
    lift: 0,
    tint: 0,
    allBeads: 0,
    pose(w) {
      working = w[1]
      deciding = w[2]
      m.mark.opacity = deciding
      gate.scale.setScalar(Math.max(0.001, deciding))
      draft.scale.setScalar(Math.max(0.001, deciding))
      draft.visible = deciding > 0.02
    },
    // the draft takes the bead's place on the line when the work waits to be approved
    ride: () => (deciding > 0.5 ? null : undefined),
    update({ index, time, still, amount }) {
      const [, z] = focus[index].at
      gate.position.set(0.02, GATE_Y, z)
      const t = still ? 2.2 : time
      agents.forEach((agent, i) => {
        const [x, az] = focus[i].at
        const go = 0.5 - 0.5 * Math.cos(t * 1.5 + i * 1.7) // 0 beside the core, 1 at its thing
        const reach = lerp(0.36, 0.8, go)
        agent.position.set(APART + x * reach, THICK + 0.66 + Math.abs(Math.sin(t * 3 + i)) * 0.12, az * reach)
        agent.rotation.y = t * 1.2 + i
        agent.scale.setScalar(Math.max(0.001, working * lerp(0.9, 1.35, amount[i])))
      })
      // one round: out to the glass, wait there, be approved, go on to the real thing
      const round = still ? 0.6 : (time * 0.2) % 1
      const path = focus[index].path
      const u = round < 0.36 ? smooth(round / 0.36) * 0.5 : round < 0.72 ? 0.5 : 0.5 + smooth((round - 0.72) / 0.28) * 0.5
      if (u < 0.5) draft.position.copy(path[0]).lerp(path[1], u * 2)
      else draft.position.copy(path[1]).lerp(path[2], u * 2 - 1)
      draft.position.y += 0.08
      const waiting = round >= 0.36 && round < 0.56
      tick.visible = round >= 0.56
      gate.children[0].scale.setScalar(waiting && !still ? 1 + 0.14 * Math.sin((round - 0.36) * 60) : 1)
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

  // small coral beads that run along the traces: one for the thing in view, and in a view
  // that shows everything at work, one for each thing
  const beads = built.focus.map(() => {
    const bead = new Mesh(new SphereGeometry(0.085, 20, 14), m.accentFlat)
    bead.visible = false
    world.add(bead)
    return bead
  })
  const along = (bead, path, t) => {
    let total = 0
    for (let i = 1; i < path.length; i += 1) total += path[i].distanceTo(path[i - 1])
    let left = t * total
    for (let i = 1; i < path.length; i += 1) {
      const length = path[i].distanceTo(path[i - 1])
      if (left <= length || i === path.length - 1) return bead.position.copy(path[i - 1]).lerp(path[i], Math.min(1, left / (length || 1e-6)))
      left -= length
    }
    return bead.position
  }

  // A model has one view or several. A view is where the camera stands (`az` around the
  // model, `el` above the floor, in degrees), how much room the model needs in it (`half`
  // a width and a height) and where to centre (`shift`), plus whatever the model's own
  // `pose` does with it. `weight` holds how far into each view the model is: a click
  // moves it from one to the next, and everything in between is a blend.
  const views = built.views || [{ az: 45, el: ISO, half: built.half || [built.radius, built.radius], shift: built.shift || [0, 0] }]
  let view = 0
  const weight = views.map((_, i) => (i === 0 ? 1 : 0))
  const blend = (pick) => views.reduce((sum, v, i) => sum + pick(v) * weight[i], 0)
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 100)
  let pixelsPerUnit = 1
  const aim = () => {
    const az = radians(blend((v) => v.az))
    const el = radians(blend((v) => v.el))
    camera.position.set(Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az)).multiplyScalar(40).add(built.center)
    camera.lookAt(built.center)
    const aspect = width / height
    const halfH = Math.max(blend((v) => v.half[1]), blend((v) => v.half[0]) / aspect)
    const sx = blend((v) => v.shift[0])
    const sy = blend((v) => v.shift[1])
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
      f.group.position.y = baseY[i] + f.rise * a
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
      if (f.spot) outside(f, f.rise * amount[i], labelAt[i])
      else onScreenAt(f.anchor, f.rise * amount[i], labelAt[i]).side = f.side
    })
    ;(built.notes || []).forEach((point, i) => {
      onScreenAt(point, 0, noteAt[i]).shown = built.notesShown ?? 1
    })
    // the words a view adds to the model: shown as far as the model is in that view, and,
    // where a word belongs to one thing, as far as that thing is the one in view
    // (a word with `under` goes under that thing's label instead of at its own point)
    ;(built.callouts || []).forEach((c, i) => {
      const one = c.only ?? (width < NARROW ? c.narrow : undefined)
      onScreenAt(c.at, 0, wordAt[i]).shown = weight[c.view] * (one === undefined ? 1 : amount[one])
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
  let turn = 0 // where the pointer asks the model to turn
  const draw = (dt) => {
    const ease = 1 - Math.exp(-dt * 9)
    let moving = false
    amount.forEach((a, i) => {
      const goal = i === index ? 1 : 0
      amount[i] = still || Math.abs(goal - a) < 0.002 ? goal : lerp(a, goal, ease)
      if (amount[i] !== goal) moving = true
    })
    // a view changes a little slower than a pick, so the eye can follow the move
    const glide = 1 - Math.exp(-dt * 5.5)
    weight.forEach((w, i) => {
      const goal = i === view ? 1 : 0
      weight[i] = still || Math.abs(goal - w) < 0.0015 ? goal : lerp(w, goal, glide)
    })
    built.pose?.(weight, palette)
    aim()
    paint()
    world.rotation.y = still ? 0 : Math.sin(time * 0.32) * SWAY + turn
    built.update?.({ index, time, still, ease, dt, amount })
    beads.forEach((bead, i) => {
      const path = built.focus[i].path
      // a model may hide its beads for a while (`ride` gives null); otherwise the thing in
      // view has one, and a view that shows everything at work gives one to each thing
      bead.visible = !!path && (built.ride ? built.ride(i) !== null : true) && (amount[i] > 0.6 || (built.allBeads || 0) > 0.5)
      if (!bead.visible) return
      // each bead a little out of step with the others
      along(bead, path, still ? 0.5 : (time * 0.4 + i * 0.23) % 1)
    })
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
  const stage = canvas.parentElement // a button lies over the canvas, so the stage listens
  if (!still) {
    stage.addEventListener('pointermove', onPointer)
    stage.addEventListener('pointerleave', onLeave)
  }

  fit()
  draw(1)
  wake()

  return {
    /** Width over height of the room the model needs: a poster is taken at this shape. */
    aspect: views[0].half[0] / views[0].half[1],
    /** How many views the model has. */
    views: views.length,
    /** The words each view adds to the model: for every one, its view and its place in that
     *  view's list. `onLayout` gets their positions in this order. */
    callouts: (built.callouts || []).map((c, i, all) => ({ view: c.view, n: all.slice(0, i).filter((other) => other.view === c.view && other.only === undefined).length, only: c.only })),
    /** Move to view `i`: the camera and the model's pose glide there. */
    setView(i) {
      view = ((i % views.length) + views.length) % views.length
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
      stage.removeEventListener('pointermove', onPointer)
      stage.removeEventListener('pointerleave', onLeave)
      scene.traverse((object) => {
        object.geometry?.dispose()
        for (const material of [].concat(object.material || [])) material.dispose()
      })
      renderer.dispose()
    },
  }
}
