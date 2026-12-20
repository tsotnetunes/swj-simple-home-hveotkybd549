// The repeated parts of the page. Their words are in content/home.md under these names, and
// a version in content/versions/ may replace any of them. scripts/check.mjs uses the same
// lists to prove every word the page asks for exists.
export const ANSWERS = [1, 2, 3, 4]
export const STEPS = ['step_1', 'step_2', 'step_3']
export const FAQ = [1, 2, 3]

export const repeatedKeys = () => [
  ...ANSWERS.flatMap((a) => [`answer.${a}.label`, `answer.${a}.heading`, `answer.${a}.body`]),
  ...STEPS.flatMap((s) => [`how.${s}.heading`, `how.${s}.when`, `how.${s}.body`]),
  ...FAQ.flatMap((n) => [`faq.question_${n}`, `faq.answer_${n}`]),
]

// What makes a version its own page: it must say all of these itself.
export const VERSION_MUST_SET = [
  'meta.name',
  'meta.buyer',
  'meta.product',
  'page.title',
  'page.description',
  'hero.heading',
  'hero.sub',
  'hero.question',
  ...ANSWERS.flatMap((a) => [`answer.${a}.label`, `answer.${a}.heading`, `answer.${a}.body`]),
  'proof.heading',
  'proof.lead',
  'book.body',
]

// A digital twin page (content/twins/, at /t/<slug>/) names its 3D scene and its layout, and
// has one section of its own under the first screen. That section is either what the twin
// is made of, in three parts, or what the twin does: two more models ("ask it", "let it
// work") that follow the answer picked above, each with a line per answer.
export const TWIN_PARTS = [1, 2, 3]
export const TWIN_JOBS = ['ask', 'work']
export const TWIN_SCENES = ['stack', 'graph', 'mirror', 'layers', 'answers', 'handoff']
export const TWIN_LAYOUTS = ['split', 'center', 'reverse']
export const TWIN_BASE_KEYS = ['twin.scene', 'twin.layout', 'twin.eyebrow', 'twin.picture', 'twin.label', 'twin.heading', 'twin.definition']
export const TWIN_PART_KEYS = TWIN_PARTS.flatMap((n) => [`twin.part_${n}.heading`, `twin.part_${n}.body`])
// How many views each scene has: a click on the model moves it to the next one. A page
// names them in order (`twin.views`, `ask.views`, `work.views`).
export const TWIN_VIEWS = { stack: 1, graph: 1, mirror: 1, layers: 3, answers: 3, handoff: 3 }
export const TWIN_JOB_KEYS = [
  'twin.layers',
  'twin.views',
  'twin.turn',
  'jobs.pick',
  ...TWIN_JOBS.flatMap((job) => [
    `${job}.scene`,
    `${job}.views`,
    `${job}.title`,
    `${job}.line`,
    `${job}.picture`,
    ...ANSWERS.flatMap((n) => [`${job}.${n}.heading`, `${job}.${n}.body`]),
  ]),
]
export const TWIN_KEYS = [...TWIN_BASE_KEYS, ...TWIN_PART_KEYS, ...TWIN_JOB_KEYS]

// Keys a version may add that the control does not have.
export const VERSION_ONLY = ['proof.more', 'hero.tools']

// The four answers share one row on a phone: this many letters in total, at most.
export const ANSWER_LETTERS = 24
