// What every scene file shares (scene.js, shop.js, day.js): the solids a model is built from,
// one answer's part of a model, and a few small helpers.
import {
  BoxGeometry,
  BufferGeometry,
  CylinderGeometry,
  EdgesGeometry,
  ExtrudeGeometry,
  Group,
  Line,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshLambertMaterial,
  Shape,
  SphereGeometry,
  Vector3,
} from 'three'

export const LIFT = 0.2 // how far the part in view rises
export const ISO = (Math.atan2(0.86, Math.SQRT2) * 180) / Math.PI // the camera's usual height over the floor, in degrees
export const radians = (degrees) => (degrees * Math.PI) / 180
export const lerp = (a, b, t) => a + (b - a) * t
/** Four places around the middle: right, near left, left, far (as the camera sees a model). */
export const diamond = (reach) => [[reach, 0], [0, reach], [-reach, 0], [0, -reach]]

/** Moves point `index` of a line that was made with p.line(). */
export const movePoint = (line, index, point) => {
  line.geometry.attributes.position.setXYZ(index, point.x, point.y, point.z)
  line.geometry.attributes.position.needsUpdate = true
}

/** Squash and stretch: a thing gets taller and thinner by `x` (or shorter and wider, below 0). */
export const bump = (object, x, base = 1) => object.scale.set(base * (1 - x * 0.5), base * (1 + x), base * (1 - x * 0.5))

/** Where an answer's label goes, so that it never covers its own object at any size: under
 *  the near edge of the stand for the two objects in front (`side` 1), over the top of the
 *  two behind (`side` -1). `reach` is the stand's radius, `height` the object's. */
export const labelFor = (f, x, y, z, reach, height) => {
  const front = x + z > 0
  f.side = front ? 1 : -1
  if (front) f.anchor.set(x + reach * 0.7, y, z + reach * 0.7)
  else f.anchor.set(x - 0.2, y + height, z - 0.2)
}

/** The pieces every scene is built from. Each solid casts and takes shadow and carries its
 *  own hairline edges; `y` is always the height of a piece's underside. */
export function pieces(m) {
  const solid = (geometry, x, y, z, material = m.solid, edges = m.edge) => {
    const mesh = new Mesh(geometry, material)
    mesh.position.set(x, y, z)
    mesh.castShadow = true
    mesh.receiveShadow = true
    if (edges) mesh.add(new LineSegments(new EdgesGeometry(geometry, 28), edges))
    return mesh
  }
  const box = (w, h, d, x, y, z, material, edges) => solid(new BoxGeometry(w, h, d), x, y + h / 2, z, material, edges)
  /** A flat slab with rounded corners, lying down. */
  const slab = (w, h, d, r, x, y, z, material, edges) => {
    const shape = new Shape()
    shape.moveTo(-w / 2 + r, -d / 2)
    shape.lineTo(w / 2 - r, -d / 2).absarc(w / 2 - r, -d / 2 + r, r, -Math.PI / 2, 0)
    shape.lineTo(w / 2, d / 2 - r).absarc(w / 2 - r, d / 2 - r, r, 0, Math.PI / 2)
    shape.lineTo(-w / 2 + r, d / 2).absarc(-w / 2 + r, d / 2 - r, r, Math.PI / 2, Math.PI)
    shape.lineTo(-w / 2, -d / 2 + r).absarc(-w / 2 + r, -d / 2 + r, r, Math.PI, Math.PI * 1.5)
    const geometry = new ExtrudeGeometry(shape, { depth: h, bevelEnabled: false, curveSegments: 10 })
    geometry.rotateX(-Math.PI / 2)
    return solid(geometry, x, y, z, material, edges)
  }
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
  return { solid, box, slab, drum, ball, pawn, line, ring }
}

/** One answer's part of the model: its own material, so it can turn coral and rise alone. */
export function part(palette) {
  const material = new MeshLambertMaterial({ color: palette.solid })
  const link = new LineBasicMaterial({ color: palette.link, transparent: true, opacity: palette.linkOpacity })
  const group = new Group()
  return { material, link, group, anchor: new Vector3(), side: 0, rise: LIFT }
}
