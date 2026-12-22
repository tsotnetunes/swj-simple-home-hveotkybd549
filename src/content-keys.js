// The repeated parts of the page. Their words are in content/home.md under these names, and
// a version in content/versions/ may replace any of them. scripts/check.mjs uses the same
// lists to prove every word the page asks for exists.
export const ANSWERS = [1, 2, 3, 4]
export const STEPS = ['step_1', 'step_2', 'step_3']
/** The questions of a page: faq.question_1, _2 and so on, as many as its words hold. */
export const faqOf = (copy) => {
  const numbers = []
  for (let n = 1; `faq.question_${n}` in copy; n += 1) numbers.push(n)
  return numbers
}

export const repeatedKeys = () => [
  ...ANSWERS.flatMap((a) => [`answer.${a}.label`, `answer.${a}.heading`, `answer.${a}.body`]),
  ...STEPS.flatMap((s) => [`how.${s}.heading`, `how.${s}.when`, `how.${s}.body`]),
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
export const TWIN_SCENES = ['stack', 'graph', 'mirror', 'layers', 'answers', 'handoff', 'day']
export const HOME_SCENES = ['shop']
export const TWIN_LAYOUTS = ['split', 'center', 'reverse']
export const TWIN_BASE_KEYS = ['twin.scene', 'twin.layout', 'twin.eyebrow', 'twin.picture', 'twin.label', 'twin.heading', 'twin.definition']
export const TWIN_PART_KEYS = TWIN_PARTS.flatMap((n) => [`twin.part_${n}.heading`, `twin.part_${n}.body`])
// A model of the second set explains itself in three steps: a click on it goes to the
// next. Each step has a sentence (`twin.step_1`, `ask.step_2`, ...) and may write a few
// words on the model itself (`twin.step_2.words`): how many, the scene decides.
export const TWIN_STEPS = [1, 2, 3]
export const TWIN_STEP_WORDS = {
  layers: { 2: 4, 3: 4 }, // the tool each thing starts at; the name of each join
  answers: { 2: 4, 3: 1 }, // what is read from each thing; what the answer card is
  handoff: { 2: 4, 3: 1 }, // the job in hand for each thing; what the gate is
  shop: { 2: 4, 3: 2 }, // what the AI has just done for each job; the work waiting, and sent
}
const stepKeys = (prefix, scene) => [
  ...TWIN_STEPS.map((n) => `${prefix}.step_${n}`),
  ...Object.keys(TWIN_STEP_WORDS[scene]).map((n) => `${prefix}.step_${n}.words`),
]
export const TWIN_JOB_KEYS = [
  'twin.layers',
  'twin.turn',
  ...stepKeys('twin', 'layers'),
  'jobs.pick',
  ...TWIN_JOBS.flatMap((job) => [
    `${job}.scene`,
    `${job}.title`,
    `${job}.picture`,
    ...ANSWERS.flatMap((n) => [`${job}.${n}.heading`, `${job}.${n}.body`]),
  ]),
  ...stepKeys('ask', 'answers'),
  ...stepKeys('work', 'handoff'),
  'work.sides', // the names of the two plates: your tools, the twin
]
// A twin page may go on (Twin 4 does): what a twin does that a chatbot does not, one real
// day, what is inside, and the limits it works within. All of these, or none.
export const WORKS = [1, 2, 3, 4]
export const DAY_JOBS = [1, 2, 3, 4, 5, 6, 7, 8]
export const HOLDS = [1, 2, 3, 4]
export const LIMITS = [1, 2, 3]
export const RULES = [1, 2, 3, 4]
export const HONEST = [1, 2, 3]
export const TWIN_MORE_KEYS = [
  ...['heading', 'sub', 'proof_label'].map((name) => `works.${name}`),
  ...WORKS.flatMap((n) => ['chat', 'heading', 'body', 'proof'].map((name) => `works.${n}.${name}`)),
  ...['heading', 'sub', 'scene', 'turn', 'quarters', 'words', 'total', 'early', 'picture', 'play', 'pause', 'week'].map((name) => `day.${name}`),
  ...DAY_JOBS.flatMap((n) => [`day.${n}.time`, `day.${n}.job`]),
  ...['heading', 'sub', 'reads.title', 'reads.items', 'holds.title', 'gives.title', 'gives.items', 'loop'].map((name) => `inside.${name}`),
  ...HOLDS.flatMap((n) => [`inside.holds.${n}.name`, `inside.holds.${n}.body`]),
  ...['heading', 'sub', 'grow', 'rules', 'honest', 'quote', 'quote_by'].map((name) => `limits.${name}`),
  ...LIMITS.flatMap((n) => [`limits.${n}.title`, `limits.${n}.items`]),
  ...RULES.map((n) => `limits.rule_${n}`),
  ...HONEST.map((n) => `limits.honest_${n}`),
]
export const TWIN_KEYS = [...TWIN_BASE_KEYS, ...TWIN_PART_KEYS, ...TWIN_JOB_KEYS, ...TWIN_MORE_KEYS]

// The homepage for any small business (content/homepage/, at /h/<slug>/, and / on the live
// site) has a model, a line of apps for each answer, the apps, four examples to try, what AI
// does and what stays with the owner, and the way on to the digital twin page.
export const TAPS = [1, 2, 3, 4]
export const KEEPS = [1, 2, 3, 4, 5]
export const HOMEPAGE_KEYS = [
  'model.scene',
  'model.names', // the two who stand on the model: the AI, the owner
  'model.turn',
  'model.picture',
  ...stepKeys('model', 'shop'),
  ...ANSWERS.map((n) => `answer.${n}.apps`),
  'answer.apps_label',
  'apps.heading',
  'apps.list',
  'apps.more',
  ...['heading', 'sub', 'label', 'came', 'wrote', 'change', 'next', 'finish', 'again', 'end'].map((name) => `taps.${name}`),
  ...TAPS.flatMap((n) => ['time', 'who', 'app', 'in', 'draft', 'draft_2', 'ok', 'done'].map((name) => `taps.${n}.${name}`)),
  'keep.heading',
  'keep.note',
  ...['ai', 'you'].flatMap((who) => [`keep.${who}.title`, ...KEEPS.map((n) => `keep.${who}.${n}`)]),
  'next.heading',
  'next.body',
  'next.link',
]

// Keys a version may add that the control does not have: two more results, the line about
// tools, a line under the title of the proof or of the steps, a fourth step, and questions
// after the third.
export const VERSION_ONLY = ['proof.more', 'proof.sub', 'hero.tools', 'how.sub', 'how.step_4.heading', 'how.step_4.when', 'how.step_4.body']
export const isMoreFaq = (key) => /^faq\.(question|answer)_\d+$/.test(key)

// The four answers share one row on a phone: this many letters in total, at most. On the
// homepage each word stands under its drawing, so there is room for longer ones.
export const ANSWER_LETTERS = 24
export const HOMEPAGE_LETTERS = 36
