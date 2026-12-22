import { TWIN_STEPS } from './content-keys.js'
import { listOf } from './copy.js'
import { has, t } from './site.jsx'
import { Swap } from './Swap.jsx'

/** The words of a model that explains itself in steps, read from the page's copy under
 *  `prefix` (model on the homepage; twin, ask or work on a digital twin page): one sentence
 *  per step, and the words each step writes on the model itself. A model with no steps has
 *  none. */
export function stepsOf(prefix) {
  if (!has(`${prefix}.step_1`)) return { texts: [], words: [] }
  return {
    texts: TWIN_STEPS.map((n) => t(`${prefix}.step_${n}`)),
    words: TWIN_STEPS.map((n) => (has(`${prefix}.step_${n}.words`) ? listOf(t(`${prefix}.step_${n}.words`)) : [])),
  }
}

/** The sentence for the step in sight, with its place among the steps. It sits right under
 *  its model. Each sentence is on the page at once (Swap), so a longer one never moves what
 *  is under it. */
export function StepText({ texts, view, className }) {
  if (!texts.length) return null
  return (
    <Swap keys={texts.map((_, i) => String(i))} current={String(view)} className={className} moved>
      {(i) => (
        <p>
          <span className="step-count">
            {Number(i) + 1}/{texts.length}
          </span>
          {texts[Number(i)]}
        </p>
      )}
    </Swap>
  )
}
