// The words every page shares: content/home.md (the control, and whatever a version does
// not replace) and content/proof.md (the results the proof section may name).
import homeText from '../content/home.md?raw'
import proofText from '../content/proof.md?raw'
import { readCopy } from './copy.js'

export const shared = { ...readCopy(homeText), ...readCopy(proofText, 'content/proof.md') }
/** The control: number 0, slug "home". */
export const HOME = { number: 0, slug: 'home', folder: '', copy: shared }
