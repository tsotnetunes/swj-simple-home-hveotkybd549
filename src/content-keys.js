// The repeated parts of the page. Their words are in content/home.md under these names;
// scripts/check.mjs uses the same lists to prove every word the page asks for exists.
export const ANSWERS = ['leads', 'support', 'reports', 'admin']
export const STEPS = ['step_1', 'step_2', 'step_3']
export const FAQ = [1, 2, 3]

export const repeatedKeys = () => [
  ...ANSWERS.flatMap((a) => [`answer.${a}.label`, `answer.${a}.heading`, `answer.${a}.body`]),
  ...STEPS.flatMap((s) => [`how.${s}.heading`, `how.${s}.when`, `how.${s}.body`]),
  ...FAQ.flatMap((n) => [`faq.question_${n}`, `faq.answer_${n}`]),
]
