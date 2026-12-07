/**
 * Every area dictionary, merged.
 *
 * Adding an area means adding a file next to this one and one line here. Nothing
 * else in the app changes — components only ever call `t('area.key')`.
 */
import { app } from './app'
import { auth } from './auth'
import { canvas } from './canvas'
import { project } from './project'
import { muse } from './muse'
import { library } from './library'
import { design } from './design'
import { settings } from './settings'
import { sprixy } from './sprixy'
import { preview } from './preview'
import { audit } from './audit'
import { video } from './video'
import { notes } from './notes'
import { migration } from './migration'
import { dashboard } from './dashboard'
import { composer } from './composer'
import { chime } from './chime'
import { docExport } from './docExport'
import { mcp } from './mcp'
import { plan } from './plan'
import { spend } from './spend'
import { frames } from './frames'
import { versions } from './versions'
import { review } from './review'
import { flows } from './flows'
import { campaign } from './campaign'
import { publication } from './publication'
import { fonts } from './fonts'
import { brand } from './brand'
import { workspace } from './workspace'
import { templates } from './templates'
import { translate } from './translate'
import { fill } from './fill'
import { lock } from './lock'
import { rules } from './rules'
import { blocks } from './blocks'
import { responsive } from './responsive'
import { analysis } from './analysis'
import { decision } from './decision'
import { visuals } from './visuals'
import { directions } from './directions'
import { credits } from './credits'
import { libre } from './libre'
import { send } from './send'

const AREAS = [app, auth, canvas, project, muse, library, design, settings, preview, audit, video, notes, migration, dashboard, composer, chime, docExport, mcp, plan, spend, frames, versions, review, flows, campaign, publication, fonts, brand, workspace, templates, translate, fill, lock, rules, blocks, responsive, analysis, decision, visuals, credits, directions, libre, send, sprixy]

export const partsFr: Record<string, string> = Object.assign({}, ...AREAS.map((a) => a.fr))
export const partsEn: Record<string, string> = Object.assign({}, ...AREAS.map((a) => a.en))

/** Exposed for the parity test, which checks each area separately. */
export const AREA_DICTS = { app, auth, canvas, project, muse, library, design, settings, preview, audit, video, notes, migration, dashboard, composer, chime, docExport, mcp, plan, spend, frames, versions, review, flows, campaign, publication, fonts, brand, workspace, translate, fill, lock, rules, blocks, responsive, analysis, decision, visuals, credits, directions, libre, send, sprixy }
