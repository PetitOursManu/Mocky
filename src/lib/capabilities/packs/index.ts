import type { Capability } from '../types'
import { pack as uiLayout } from './ui-layout'
import { pack as uiStacks } from './ui-stacks'
import { pack as uiFeedback } from './ui-feedback'
import { pack as uiGestures } from './ui-gestures'
import { pack as cursor } from './cursor'
import { pack as scrollFx } from './scroll-fx'
import { pack as carousel } from './carousel'
import { pack as gallery3d } from './gallery3d'
import { pack as curtains } from './curtains'

/**
 * The packs that came from motion.dev's examples (2026-12): one file each, so
 * a pack's card, triggers and source live together and the registry only lists
 * them. Each is its own capability because each is selected on its own words —
 * one pack holding all of them would print every card into every prompt that
 * asked for a single toast.
 */
export const MOTION_EXAMPLE_PACKS: Capability[] = [uiLayout, uiStacks, uiFeedback, uiGestures, cursor, scrollFx, carousel, gallery3d, curtains]
