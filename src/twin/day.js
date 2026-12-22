// One day of a digital twin, as a clock face you look down on: midnight at the top, noon at
// the bottom, once round in 24 hours. The hand sweeps to the job in view; every job it has
// passed stands there as a finished sheet with a tick. Round the edge is a peg for each of
// the day's jobs, coral once it is done; the light and the shadows go round with the hand,
// as on a sundial. At nine the team logs in, and most of the pegs are already coral.
import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  LineSegments,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  Vector3,
} from 'three'
import { lerp, part } from './parts.js'

const DAY = 24
const NINE = 9
/** How dark it is at an hour: 1 in the night, 0 by day, and in between at dawn and dusk. */
const night = (hour) => {
  const h = ((hour % DAY) + DAY) % DAY
  const smooth = (t) => t * t * (3 - 2 * t)
  if (h < 5 || h > 21.5) return 1
  if (h < 8) return 1 - smooth((h - 5) / 3)
  if (h > 18.5) return smooth((h - 18.5) / 3)
  return 0
}
const angleOf = (hour) => (hour / DAY) * Math.PI * 2
const placeOf = (hour, r, y, into) => into.set(Math.sin(angleOf(hour)) * r, y, -Math.cos(angleOf(hour)) * r)

/**
 * @param {{ times: number[], total: number, early: number }} data
 *   `times` are the hours of the jobs with a name (6.5 is 6:30am), in order; `total` jobs run
 *   in a day, `early` of them before nine.
 */
export function buildDay(world, m, palette, p, kit, data) {
  const { times, total, early } = data
  const THICK = 0.26
  const FACE = 4.1
  world.add(p.drum(FACE, THICK, 0, 0, 0))

  // ---------- the band of the 24 hours: dark in the night, light by day ----------
  const STEPS = 144
  const inner = 3.36
  const outer = 3.94
  const band = new BufferGeometry()
  const at = new Vector3()
  {
    const xyz = []
    const index = []
    for (let i = 0; i <= STEPS; i += 1) {
      const hour = (i / STEPS) * DAY
      placeOf(hour, inner, 0, at)
      xyz.push(at.x, 0, at.z)
      placeOf(hour, outer, 0, at)
      xyz.push(at.x, 0, at.z)
      if (i < STEPS) index.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3)
    }
    band.setAttribute('position', new BufferAttribute(new Float32Array(xyz), 3))
    band.setAttribute('color', new BufferAttribute(new Float32Array((STEPS + 1) * 6), 3))
    band.setIndex(index)
  }
  const bandMesh = new Mesh(band, new MeshBasicMaterial({ vertexColors: true, side: DoubleSide }))
  bandMesh.position.y = THICK + 0.012
  world.add(bandMesh)
  const paintBand = (dark) => {
    const deep = new Color(dark ? 0x31364f : 0x4a5070)
    const light = new Color(dark ? 0xdfe1ea : 0xeceef6)
    const dawn = new Color(palette.accent)
    const tone = new Color()
    const list = band.attributes.color
    for (let i = 0; i <= STEPS; i += 1) {
      const dim = night((i / STEPS) * DAY)
      tone.copy(light).lerp(deep, dim)
      tone.lerp(dawn, 0.4 * (1 - Math.abs(dim * 2 - 1))) // a little coral at dawn and at dusk
      list.setXYZ(i * 2, tone.r, tone.g, tone.b)
      list.setXYZ(i * 2 + 1, tone.r, tone.g, tone.b)
    }
    list.needsUpdate = true
  }
  // a tick for every hour, longer at the quarters
  const ticks = new BufferGeometry()
  {
    const xyz = []
    for (let hour = 0; hour < DAY; hour += 1) {
      placeOf(hour, inner - (hour % 6 ? 0.1 : 0.2), THICK + 0.014, at)
      xyz.push(at.x, at.y, at.z)
      placeOf(hour, inner, THICK + 0.014, at)
      xyz.push(at.x, at.y, at.z)
    }
    ticks.setAttribute('position', new BufferAttribute(new Float32Array(xyz), 3))
  }
  world.add(new LineSegments(ticks, m.link))

  // ---------- a peg for every job of the day ----------
  const hours = [
    ...Array.from({ length: early }, (_, i) => ((i + 0.6) / early) * NINE),
    ...Array.from({ length: total - early }, (_, i) => NINE + ((i + 0.7) / (total - early)) * (DAY - NINE)),
  ]
  // Each peg gives off some light in its own colour. In the night the light comes from behind,
  // and without this they turned their dark side to the camera: a ring of black specks.
  const skin = new MeshLambertMaterial({ color: 0xffffff })
  skin.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n\ttotalEmissiveRadiance += diffuseColor.rgb * 0.46;')
  }
  const pegs = new InstancedMesh(new BoxGeometry(0.1, 0.24, 0.1).translate(0, 0.12, 0), skin, hours.length)
  pegs.castShadow = true
  pegs.frustumCulled = false
  pegs.setColorAt(0, new Color())
  world.add(pegs)
  const matrix = new Matrix4()
  const size = new Vector3()

  // ---------- the twin in the middle, and the hand ----------
  world.add(p.drum(0.56, 0.3, 0, THICK, 0))
  const gem = p.solid(new IcosahedronGeometry(0.5, 0), 0, THICK + 0.3 + 0.62, 0, m.facet)
  world.add(gem)
  const hand = new Group()
  hand.position.y = THICK + 0.05
  const FROM = 0.6
  const TO = inner - 0.02
  hand.add(new Mesh(new BoxGeometry(0.055, 0.03, TO - FROM).translate(0, 0, -(FROM + TO) / 2), m.accentFlat))
  {
    // the light the hand leaves behind it, over the hours it has just passed
    const SPAN = 2.6 / DAY
    const PARTS = 20
    const xyz = []
    const tint = []
    const index = []
    const coral = new Color(palette.accent)
    for (let i = 0; i <= PARTS; i += 1) {
      const back = angleOf(-(i / PARTS) * SPAN * DAY)
      const alpha = 0.34 * (1 - i / PARTS) ** 1.6
      for (const r of [FROM, TO]) {
        xyz.push(Math.sin(back) * r, -0.02, -Math.cos(back) * r)
        tint.push(coral.r, coral.g, coral.b, alpha)
      }
      if (i < PARTS) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2)
    }
    const fan = new BufferGeometry()
    fan.setAttribute('position', new BufferAttribute(new Float32Array(xyz), 3))
    fan.setAttribute('color', new BufferAttribute(new Float32Array(tint), 4))
    fan.setIndex(index)
    hand.add(new Mesh(fan, new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: DoubleSide })))
  }
  world.add(hand)

  // ---------- the jobs with a name: each a sheet that stands up once it is done ----------
  const hub = new Vector3(0, THICK, 0)
  const focus = times.map((hour, i) => {
    const f = part(palette)
    const r = i % 2 ? 1.72 : 2.5 // neighbours on two circles, so two sheets never touch
    placeOf(hour, r, THICK, at)
    f.group.position.copy(at)
    f.group.add(p.drum(0.3, 0.05, 0, 0, 0))
    f.rise = 0.16
    f.sheet = new Group()
    f.sheet.add(p.box(0.56, 0.7, 0.05, 0, 0, 0, f.material, m.edge))
    f.ink = new MeshBasicMaterial({ color: 0xa3a7b5 })
    for (const [wide, y] of [[0.36, 0.36], [0.36, 0.24], [0.2, 0.12]]) {
      const line = new Mesh(new BoxGeometry(wide, 0.045, 0.012), f.ink)
      line.position.set((wide - 0.36) / 2, y, 0.031)
      f.sheet.add(line)
    }
    f.tick = new MeshBasicMaterial({ color: palette.accent })
    const bar = (length, x, y, turn) => {
      const piece = new Mesh(new BoxGeometry(length, 0.055, 0.014).rotateZ(turn), f.tick)
      piece.position.set(x, y, 0.032)
      f.sheet.add(piece)
    }
    bar(0.1, -0.135, 0.545, -0.8)
    bar(0.2, -0.035, 0.575, 0.9)
    f.sheet.rotation.x = -0.52 // it leans back to face the camera
    f.sheet.position.set(0, 0.05, 0.12)
    f.group.add(f.sheet)
    world.add(f.group)
    const near = placeOf(hour, 0.62, THICK + 0.014, new Vector3())
    world.add(p.line([near.toArray(), [at.x * 0.98, THICK + 0.014, at.z * 0.98]], f.link))
    Object.assign(f, { spot: new Vector3(at.x, THICK, at.z), hub, reach: 0.34, height: 0.62 })
    return f
  })
  const standing = times.map(() => 0) // how far each sheet has stood up
  const sprung = times.map(() => new kit.Spring(170, 11))

  // ---------- the team, who come in at nine ----------
  const team = new Group()
  placeOf(NINE, 4.86, 0, team.position)
  team.add(p.pawn(-0.3, 0, 0.06, m.solid, m.edge), p.pawn(0.3, 0, -0.06, m.solid, m.edge))
  team.scale.setScalar(1.25)
  world.add(team)
  const hello = new kit.Spring(170, 9)
  const doorstep = new Vector3(team.position.x, 0, team.position.z + 0.5)
  const over = new Vector3(team.position.x, 1.35, team.position.z)

  // ---------- the clock ----------
  let hour = times[0]
  let from = hour
  let goal = hour
  let moved = 1
  let last = 0
  let was = hour
  const callouts = [
    { view: 0, at: doorstep },
    { view: 0, at: over, when: () => kit.stage(hour % DAY, NINE, NINE + 0.25) * (1 - kit.stage(hour % DAY, 23.98, DAY)) },
  ]
  // the four quarters of the day, named round the edge
  const notes = [0, 6, 12, 18].map((quarter) => {
    const point = placeOf(quarter, FACE + 0.02, THICK / 2, new Vector3())
    const a = angleOf(quarter)
    return Object.assign(point, { dx: Math.sin(a), dy: -Math.cos(a) })
  })
  const reach = [
    ...Array.from({ length: 8 }, (_, i) => placeOf(i * 3, FACE, 0, new Vector3())),
    new Vector3(team.position.x + 0.5, 0, team.position.z + 0.4),
  ]
  const byDay = new Color() // a peg that waits: a shade darker than the white face by day
  const byNight = new Color() // and paler than the blue one in the night
  const waits = new Color()
  const done = new Color()
  const tone = new Color()
  let painted = null // the theme the band was last coloured for

  const built = {
    focus,
    callouts,
    notes,
    notesShown: 1,
    reach,
    turns: true, // a click on it goes to the next job
    hush: 1, // only the job in view is named
    center: new Vector3(0, 0.3, 0),
    views: [{ az: 0, el: 48, half: [5.35, 4.15], shift: [0, -0.16] }],
    update({ index, time, still, dt }) {
      if (index !== last) {
        // on to a later job, or back to an earlier one; from the last job on through
        // midnight to the first one of the next day
        from = hour >= DAY ? hour - DAY : hour
        goal = times[index]
        if (index === 0 && last === times.length - 1) goal += DAY
        last = index
        moved = 0
      }
      if (still) {
        hour = times[index]
        moved = 1
      } else if (moved < 1) {
        const far = Math.abs(goal - from)
        moved = Math.min(1, moved + dt / (0.75 + Math.min(1.35, far * 0.12)))
        hour = lerp(from, goal, kit.inOut(moved))
        if (moved >= 1 && hour >= DAY) hour -= DAY
      }
      const now = hour % DAY
      hand.rotation.y = -angleOf(hour)

      times.forEach((mark, i) => {
        const wants = still ? Number(i <= index) : kit.stage(now, mark - 0.35, mark - 0.02)
        standing[i] = still ? wants : lerp(standing[i], wants, 1 - Math.exp(-dt * 10))
        const up = kit.settle(standing[i], 1.4)
        // (it goes before it is a speck: nothing on the clock may look like a crumb)
        focus[i].sheet.visible = up > 0.2
        focus[i].sheet.scale.setScalar(Math.max(0.2, up))
        focus[i].sheet.rotation.x = -0.52 + (still ? 0 : sprung[i].step(dt) * 0.09)
      })
      if (!still && was < goal && hour >= goal - 0.02 && was < goal - 0.02) {
        sprung[index].kick(3)
        kit.ripples.ring(at.copy(focus[index].spot).setY(THICK + 0.06), { size: 0.55 })
      }
      if (!still && was < NINE && hour >= NINE) hello.kick(4)
      was = hour
      const jump = still ? 0 : hello.step(dt)
      team.position.y = Math.max(0, jump) * 0.12

      waits.copy(byDay).lerp(byNight, night(now))
      hours.forEach((mark, i) => {
        const on = kit.stage(now, mark - 0.12, mark)
        const flash = still ? 0 : Math.max(0, 1 - Math.abs(now - mark) * 2.4)
        size.set(1, lerp(0.55, 1, on) + flash * 0.7, 1)
        placeOf(mark, 3.02, THICK, at)
        matrix.makeRotationY(-angleOf(mark)).scale(size).setPosition(at)
        pegs.setMatrixAt(i, matrix)
        pegs.setColorAt(i, tone.copy(waits).lerp(done, on))
      })
      pegs.instanceMatrix.needsUpdate = true
      pegs.instanceColor.needsUpdate = true

      gem.rotation.y = still ? 0.4 : 0.4 + time * 0.25
      gem.position.y = THICK + 0.92 + (still ? 0 : kit.drift(time * 0.8, 3) * 0.05)
    },
    /** The light at this hour: it goes round with the hand, low and cool in the night. */
    light(sun, hemi, colors) {
      const dim = night(hour)
      const a = angleOf(hour)
      sun.position.set(Math.sin(a) * 5.5, lerp(12, 9, dim), 2.6 - Math.cos(a) * 3.2).add(built.center)
      sun.intensity = colors.sun * lerp(1, colors.dark ? 0.5 : 0.62, dim)
      hemi.intensity = colors.hemi * lerp(1, colors.dark ? 0.78 : 0.82, dim)
      hemi.color.set(colors.sky).lerp(tone.set(0xb9c4ff), dim * 0.75)
      sun.color.set(0xffffff).lerp(tone.set(0xc4ceff), dim * 0.7)
    },
    paint(amount, colors) {
      byDay.set(colors.dark ? 0xc6c9d6 : 0xbec2d2)
      byNight.set(colors.dark ? 0xdfe1ec : 0xdcdee8)
      done.set(colors.accent)
      focus.forEach((f, i) => {
        const a = amount[i]
        // (the sheets stand up to meet the camera, so they give off a little light of their own)
        f.material.emissive.copy(f.material.color)
        f.material.emissiveIntensity = 0.4
        f.ink.color.set(0xa3a7b5).lerp(tone.set(0xffffff), a)
        f.tick.color.set(colors.accent).lerp(tone.set(0xffffff), a)
      })
      if (painted !== colors) {
        painted = colors
        paintBand(colors.dark)
      }
    },
  }
  return built
}
