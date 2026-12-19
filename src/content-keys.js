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

// A digital twin page (content/twins/, at /t/<slug>/) also says what the twin is made of, in
// three parts, and names its 3D scene and its layout.
export const TWIN_PARTS = [1, 2, 3]
export const TWIN_SCENES = ['stack', 'graph', 'mirror']
export const TWIN_LAYOUTS = ['split', 'center', 'reverse']
export const TWIN_KEYS = [
  'twin.scene',
  'twin.layout',
  'twin.eyebrow',
  'twin.picture',
  'twin.label',
  'twin.heading',
  'twin.definition',
  ...TWIN_PARTS.flatMap((n) => [`twin.part_${n}.heading`, `twin.part_${n}.body`]),
]

// Keys a version may add that the control does not have.
export const VERSION_ONLY = ['proof.more', 'hero.tools']

// The four answers share one row on a phone: this many letters in total, at most.
export const ANSWER_LETTERS = 24
