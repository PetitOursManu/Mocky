import { describe, expect, it } from 'vitest'
import { OFFICE_PICTURE_MAX_BYTES, OFFICE_TEXT_MAX, OfficeDocError, fontStack, officeKindOf, readDocx, readPptx } from './officeDoc'
import { makeZipBytes, type ZipInput } from './zip'
import { openZip } from './zipRead'

/** A 1 × 1 PNG: enough bytes to be a picture, and to be recognised in a data: URL. */
const PNG = Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='), (c) => c.charCodeAt(0))

const zipOf = (files: Record<string, string | Uint8Array>) =>
  openZip(makeZipBytes(Object.entries(files).map(([name, content]): ZipInput => ({ name, content }))))

const rels = (...items: [id: string, type: string, target: string, external?: boolean][]) =>
  `<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${items
    .map(([id, type, target, external]) => `<Relationship Id="${id}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/${type}" Target="${target}"${external ? ' TargetMode="External"' : ''}/>`)
    .join('')}</Relationships>`

/** Everything the frame the page goes into relies on: nothing runs, nothing is fetched. */
function expectInert(html: string) {
  expect(html.startsWith('<!doctype html>')).toBe(true)
  expect(html).toContain('<meta charset="utf-8">')
  expect(html).toContain("default-src 'none'")
  expect(html).not.toMatch(/<script|<link|<style|<iframe|<object|<embed|javascript:/i)
  // Text is escaped, so every "<…>" left is a tag this module wrote: none carries a handler or an address to follow.
  for (const [tag] of html.matchAll(/<[a-zA-Z][^>]*>/g)) expect(tag).not.toMatch(/\s(on[a-z]+|href|action|srcset|formaction)\s*=/i)
  for (const m of html.matchAll(/\ssrc="([^"]*)"/g)) expect(m[1]).toMatch(/^data:image\//)
  for (const m of html.matchAll(/url\(([^)]*)\)/g)) expect(m[1]).toMatch(/^'data:image\//)
  expect(html).not.toMatch(/https?:\/\//)
}

/** The px an EMU length becomes, as the styles print it. */
const emu = (v: number) => `${Math.round((v / 9525) * 100) / 100}px`

// ---------------------------------------------------------------------------
// A deck of two slides, written the way PowerPoint writes one.
// ---------------------------------------------------------------------------

const P_NS = 'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"'

const THEME = `<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:themeElements>
  <a:clrScheme name="t"><a:dk1><a:srgbClr val="112233"/></a:dk1><a:lt1><a:sysClr val="window" lastClr="FAFAFA"/></a:lt1><a:dk2><a:srgbClr val="333333"/></a:dk2><a:lt2><a:srgbClr val="EEEEEE"/></a:lt2>
  <a:accent1><a:srgbClr val="FF6600"/></a:accent1><a:accent2><a:srgbClr val="0066FF"/></a:accent2></a:clrScheme>
  <a:fontScheme name="t"><a:majorFont><a:latin typeface="Playfair Display"/></a:majorFont><a:minorFont><a:latin typeface="Inter"/></a:minorFont></a:fontScheme>
</a:themeElements></a:theme>`

const MASTER = `<p:sldMaster ${P_NS}><p:cSld><p:bg><p:bgPr><a:solidFill><a:schemeClr val="bg1"/></a:solidFill></p:bgPr></p:bg><p:spTree>
  <p:sp><p:nvSpPr><p:cNvPr id="2" name="Title"/><p:cNvSpPr/><p:nvPr><p:ph type="title"/></p:nvPr></p:nvSpPr>
    <p:spPr><a:xfrm><a:off x="100000" y="100000"/><a:ext cx="5000000" cy="900000"/></a:xfrm></p:spPr>
    <p:txBody><a:bodyPr anchor="ctr"/><a:lstStyle/><a:p><a:r><a:t>Master title prompt</a:t></a:r></a:p></p:txBody></p:sp>
  <p:sp><p:nvSpPr><p:cNvPr id="3" name="Body"/><p:cNvSpPr/><p:nvPr><p:ph type="body" idx="1"/></p:nvPr></p:nvSpPr>
    <p:spPr><a:xfrm><a:off x="100000" y="1200000"/><a:ext cx="5000000" cy="3000000"/></a:xfrm></p:spPr>
    <p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:r><a:t>Master body prompt</a:t></a:r></a:p></p:txBody></p:sp>
  <p:pic><p:nvPicPr><p:cNvPr id="4" name="Logo"/><p:cNvPicPr/><p:nvPr/></p:nvPicPr><p:blipFill><a:blip r:embed="rId3"/></p:blipFill>
    <p:spPr><a:xfrm><a:off x="11000000" y="6000000"/><a:ext cx="952500" cy="476250"/></a:xfrm></p:spPr></p:pic>
</p:spTree></p:cSld>
<p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2"/>
<p:txStyles>
  <p:titleStyle><a:lvl1pPr algn="ctr"><a:defRPr sz="4400" b="1"><a:solidFill><a:schemeClr val="tx1"/></a:solidFill><a:latin typeface="+mj-lt"/></a:defRPr></a:lvl1pPr></p:titleStyle>
  <p:bodyStyle><a:lvl1pPr marL="342900" indent="-342900"><a:buChar char="&#8226;"/><a:defRPr sz="2800"/></a:lvl1pPr><a:lvl2pPr marL="742950" indent="-285750"><a:buChar char="&#8211;"/><a:defRPr sz="2400"/></a:lvl2pPr></p:bodyStyle>
  <p:otherStyle><a:lvl1pPr><a:defRPr sz="1800"/></a:lvl1pPr></p:otherStyle>
</p:txStyles></p:sldMaster>`

const LAYOUT = `<p:sldLayout ${P_NS}><p:cSld><p:spTree>
  <p:sp><p:nvSpPr><p:cNvPr id="2" name="Title"/><p:cNvSpPr/><p:nvPr><p:ph type="title"/></p:nvPr></p:nvSpPr>
    <p:spPr><a:xfrm><a:off x="952500" y="476250"/><a:ext cx="9525000" cy="952500"/></a:xfrm></p:spPr>
    <p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:r><a:t>Click to add a title</a:t></a:r></a:p></p:txBody></p:sp>
  <p:sp><p:nvSpPr><p:cNvPr id="3" name="Content"/><p:cNvSpPr/><p:nvPr><p:ph idx="1"/></p:nvPr></p:nvSpPr>
    <p:spPr><a:xfrm><a:off x="952500" y="1905000"/><a:ext cx="4762500" cy="2857500"/></a:xfrm></p:spPr>
    <p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:r><a:t>Click to add text</a:t></a:r></a:p></p:txBody></p:sp>
  <p:sp><p:nvSpPr><p:cNvPr id="9" name="Band"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr>
    <p:spPr><a:xfrm><a:off x="0" y="6667500"/><a:ext cx="12192000" cy="190500"/></a:xfrm><a:prstGeom prst="rect"/><a:solidFill><a:schemeClr val="accent2"/></a:solidFill></p:spPr></p:sp>
</p:spTree></p:cSld></p:sldLayout>`

const SLIDE1 = `<p:sld ${P_NS}><p:cSld><p:spTree>
  <p:sp><p:nvSpPr><p:cNvPr id="2" name="Title 1"/><p:cNvSpPr/><p:nvPr><p:ph type="title"/></p:nvPr></p:nvSpPr><p:spPr/>
    <p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:r><a:rPr lang="fr-FR"/><a:t>Bilan &lt;2026&gt; &amp; suite</a:t></a:r></a:p></p:txBody></p:sp>
  <p:sp><p:nvSpPr><p:cNvPr id="3" name="Content 2"/><p:cNvSpPr/><p:nvPr><p:ph idx="1"/></p:nvPr></p:nvSpPr><p:spPr/>
    <p:txBody><a:bodyPr/><a:lstStyle/>
      <a:p><a:r><a:t>Premier point</a:t></a:r></a:p>
      <a:p><a:pPr lvl="1"/><a:r><a:rPr i="1"><a:solidFill><a:srgbClr val="AA0000"/></a:solidFill></a:rPr><a:t>Sous-point</a:t></a:r></a:p>
      <a:p><a:pPr><a:buNone/></a:pPr><a:r><a:t>Sans puce</a:t></a:r></a:p>
      <a:p><a:pPr><a:buAutoNum type="arabicPeriod"/></a:pPr><a:r><a:t>Un</a:t></a:r></a:p>
      <a:p><a:pPr><a:buAutoNum type="arabicPeriod"/></a:pPr><a:r><a:t>Deux</a:t></a:r></a:p>
    </p:txBody></p:sp>
  <p:sp><p:nvSpPr><p:cNvPr id="4" name="Card"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr>
    <p:spPr><a:xfrm rot="5400000"><a:off x="6667500" y="1905000"/><a:ext cx="1905000" cy="952500"/></a:xfrm><a:prstGeom prst="roundRect"><a:avLst/></a:prstGeom>
      <a:solidFill><a:schemeClr val="accent1"/></a:solidFill><a:ln w="19050"><a:solidFill><a:srgbClr val="000000"><a:alpha val="50000"/></a:srgbClr></a:solidFill></a:ln></p:spPr>
    <p:style><a:lnRef idx="2"><a:schemeClr val="accent1"/></a:lnRef><a:fillRef idx="1"><a:schemeClr val="accent1"/></a:fillRef><a:effectRef idx="0"><a:schemeClr val="accent1"/></a:effectRef><a:fontRef idx="minor"><a:schemeClr val="lt1"/></a:fontRef></p:style>
    <p:txBody><a:bodyPr anchor="ctr"/><a:lstStyle/><a:p><a:pPr algn="ctr"/><a:r><a:rPr sz="2000" b="1"><a:latin typeface="Evil'; background:url(https://x.test/a.png); '"/></a:rPr><a:t>&lt;script&gt;alert(1)&lt;/script&gt;</a:t></a:r></a:p></p:txBody></p:sp>
  <p:sp><p:nvSpPr><p:cNvPr id="5" name="Styled"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr>
    <p:spPr><a:xfrm><a:off x="6667500" y="3810000"/><a:ext cx="952500" cy="952500"/></a:xfrm><a:prstGeom prst="ellipse"/></p:spPr>
    <p:style><a:lnRef idx="0"><a:schemeClr val="accent1"/></a:lnRef><a:fillRef idx="1"><a:schemeClr val="accent2"><a:alpha val="50000"/></a:schemeClr></a:fillRef><a:fontRef idx="minor"><a:schemeClr val="lt1"/></a:fontRef></p:style></p:sp>
  <p:pic><p:nvPicPr><p:cNvPr id="6" name="Photo"/><p:cNvPicPr/><p:nvPr/></p:nvPicPr><p:blipFill><a:blip r:embed="rId2"/><a:srcRect l="25000" r="25000"/></p:blipFill>
    <p:spPr><a:xfrm><a:off x="9525000" y="1905000"/><a:ext cx="1905000" cy="1905000"/></a:xfrm><a:prstGeom prst="rect"/></p:spPr></p:pic>
  <p:pic><p:nvPicPr><p:cNvPr id="7" name="Metafile"/><p:cNvPicPr/><p:nvPr/></p:nvPicPr><p:blipFill><a:blip r:embed="rId3"/></p:blipFill>
    <p:spPr><a:xfrm><a:off x="9525000" y="4286250"/><a:ext cx="952500" cy="476250"/></a:xfrm></p:spPr></p:pic>
  <p:pic><p:nvPicPr><p:cNvPr id="8" name="Linked"/><p:cNvPicPr/><p:nvPr/></p:nvPicPr><p:blipFill><a:blip r:link="rId4"/></p:blipFill>
    <p:spPr><a:xfrm><a:off x="10668000" y="4286250"/><a:ext cx="476250" cy="476250"/></a:xfrm></p:spPr></p:pic>
  <p:grpSp><p:nvGrpSpPr><p:cNvPr id="10" name="Group"/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>
    <p:grpSpPr><a:xfrm><a:off x="952500" y="5238750"/><a:ext cx="1905000" cy="952500"/><a:chOff x="0" y="0"/><a:chExt cx="3810000" cy="1905000"/></a:xfrm></p:grpSpPr>
    <p:sp><p:nvSpPr><p:cNvPr id="11" name="In group"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr>
      <p:spPr><a:xfrm><a:off x="1905000" y="952500"/><a:ext cx="1905000" cy="952500"/></a:xfrm><a:prstGeom prst="rect"/><a:solidFill><a:srgbClr val="00AA00"/></a:solidFill></p:spPr></p:sp>
  </p:grpSp>
  <p:sp><p:nvSpPr><p:cNvPr id="12" name="Broken"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x="oops"/></a:xfrm><a:solidFill><a:srgbClr val="ZZZZZZ"/></a:solidFill></p:spPr></p:sp>
  <p:cxnSp><p:nvCxnSpPr><p:cNvPr id="13" name="Line"/><p:cNvCxnSpPr/><p:nvPr/></p:nvCxnSpPr>
    <p:spPr><a:xfrm><a:off x="952500" y="4953000"/><a:ext cx="2857500" cy="0"/></a:xfrm><a:prstGeom prst="line"/><a:ln w="28575"><a:solidFill><a:srgbClr val="123456"/></a:solidFill></a:ln></p:spPr></p:cxnSp>
  <p:graphicFrame><p:nvGraphicFramePr><p:cNvPr id="14" name="Table"/><p:cNvGraphicFramePr/><p:nvPr/></p:nvGraphicFramePr>
    <p:xfrm><a:off x="3810000" y="5238750"/><a:ext cx="3810000" cy="762000"/></p:xfrm>
    <a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/table"><a:tbl><a:tblPr firstRow="1" bandRow="1"><a:tableStyleId>{5C22544A-7EE6-4342-B048-85BDC9FD1C3A}</a:tableStyleId></a:tblPr>
      <a:tblGrid><a:gridCol w="1905000"/><a:gridCol w="1905000"/></a:tblGrid>
      <a:tr h="381000"><a:tc><a:txBody><a:bodyPr/><a:lstStyle/><a:p><a:r><a:t>Mois</a:t></a:r></a:p></a:txBody><a:tcPr/></a:tc><a:tc><a:txBody><a:bodyPr/><a:lstStyle/><a:p><a:r><a:t>Ventes</a:t></a:r></a:p></a:txBody><a:tcPr/></a:tc></a:tr>
      <a:tr h="381000"><a:tc><a:txBody><a:bodyPr/><a:lstStyle/><a:p><a:r><a:t>Mai</a:t></a:r></a:p></a:txBody><a:tcPr/></a:tc><a:tc><a:txBody><a:bodyPr/><a:lstStyle/><a:p><a:r><a:t>42</a:t></a:r></a:p></a:txBody><a:tcPr><a:solidFill><a:srgbClr val="FFEE00"/></a:solidFill></a:tcPr></a:tc></a:tr>
    </a:tbl></a:graphicData></a:graphic></p:graphicFrame>
  <p:sp><p:nvSpPr><p:cNvPr id="15" name="Number"/><p:cNvSpPr/><p:nvPr><p:ph type="sldNum" idx="12"/></p:nvPr></p:nvSpPr>
    <p:spPr><a:xfrm><a:off x="11430000" y="6381750"/><a:ext cx="476250" cy="285750"/></a:xfrm></p:spPr>
    <p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:fld id="{1}" type="slidenum"><a:t>‹N°›</a:t></a:fld></a:p></p:txBody></p:sp>
</p:spTree></p:cSld></p:sld>`

const SLIDE2 = `<p:sld ${P_NS}><p:cSld><p:bg><p:bgPr><a:gradFill><a:gsLst><a:gs pos="0"><a:srgbClr val="001122"/></a:gs><a:gs pos="100000"><a:srgbClr val="334455"/></a:gs></a:gsLst><a:lin ang="5400000"/></a:gradFill></p:bgPr></p:bg><p:spTree>
  <p:sp><p:nvSpPr><p:cNvPr id="2" name="TextBox"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr>
    <p:spPr><a:xfrm><a:off x="952500" y="952500"/><a:ext cx="4762500" cy="952500"/></a:xfrm><a:prstGeom prst="rect"/><a:noFill/></p:spPr>
    <p:txBody><a:bodyPr wrap="none"/><a:lstStyle/><a:p><a:r><a:rPr u="sng"><a:solidFill><a:srgbClr val="FFFFFF"/></a:solidFill></a:rPr><a:t>Merci</a:t></a:r><a:br/><a:r><a:t>et à bientôt</a:t></a:r></a:p></p:txBody></p:sp>
</p:spTree></p:cSld></p:sld>`

const deck = (extra: Record<string, string | Uint8Array> = {}) =>
  zipOf({
    '[Content_Types].xml': '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"/>',
    '_rels/.rels': rels(['rId1', 'officeDocument', 'ppt/presentation.xml']),
    'ppt/presentation.xml': `<p:presentation ${P_NS}><p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst>
      <p:sldIdLst><p:sldId id="256" r:id="rId2"/><p:sldId id="257" r:id="rId3"/></p:sldIdLst><p:sldSz cx="12192000" cy="6858000"/>
      <p:defaultTextStyle><a:lvl1pPr><a:defRPr sz="1800"><a:solidFill><a:schemeClr val="tx1"/></a:solidFill></a:defRPr></a:lvl1pPr></p:defaultTextStyle></p:presentation>`,
    'ppt/_rels/presentation.xml.rels': rels(['rId1', 'slideMaster', 'slideMasters/slideMaster1.xml'], ['rId2', 'slide', 'slides/slide1.xml'], ['rId3', 'slide', 'slides/slide2.xml']),
    'ppt/theme/theme1.xml': THEME,
    'ppt/slideMasters/slideMaster1.xml': MASTER,
    'ppt/slideMasters/_rels/slideMaster1.xml.rels': rels(['rId1', 'slideLayout', '../slideLayouts/slideLayout1.xml'], ['rId2', 'theme', '../theme/theme1.xml'], ['rId3', 'image', '../media/logo.png']),
    'ppt/slideLayouts/slideLayout1.xml': LAYOUT,
    'ppt/slideLayouts/_rels/slideLayout1.xml.rels': rels(['rId1', 'slideMaster', '../slideMasters/slideMaster1.xml']),
    'ppt/slides/slide1.xml': SLIDE1,
    'ppt/slides/_rels/slide1.xml.rels': rels(['rId1', 'slideLayout', '../slideLayouts/slideLayout1.xml'], ['rId2', 'image', '../media/photo.png'], ['rId3', 'image', '../media/drawing.emf'], ['rId4', 'image', 'https://x.test/linked.png', true]),
    'ppt/slides/slide2.xml': SLIDE2,
    'ppt/slides/_rels/slide2.xml.rels': rels(['rId1', 'slideLayout', '../slideLayouts/slideLayout1.xml']),
    'ppt/media/logo.png': PNG,
    'ppt/media/photo.png': PNG,
    'ppt/media/drawing.emf': new Uint8Array([1, 0, 0, 0, 108, 0, 0, 0]),
    ...extra,
  })

describe('officeKindOf', () => {
  it('names the format by its main part, whatever the file was called', () => {
    expect(officeKindOf(deck())).toBe('pptx')
    expect(officeKindOf(zipOf({ 'word/document.xml': '<w:document/>' }))).toBe('docx')
    expect(officeKindOf(zipOf({ 'index.html': '<h1>A site</h1>', 'xl/workbook.xml': '<workbook/>' }))).toBeNull()
  })
})

describe('readPptx', () => {
  it('reads the size, counts every slide, and converts the ones it was asked for', async () => {
    const all = await readPptx(deck())
    expect(all).toMatchObject({ kind: 'pptx', pages: 2, pageWidth: 1280, pageHeight: 720 })
    expect(all.rendered.map((p) => [p.width, p.height])).toEqual([[1280, 720], [1280, 720]])

    const one = await readPptx(deck(), { maxPages: 1 })
    expect(one.pages).toBe(2)
    expect(one.rendered).toHaveLength(1)
    // The words of a slide that was not drawn are still the file's words.
    expect(one.text).toContain('Merci')
  })

  it('makes pages that run nothing and fetch nothing', async () => {
    const { rendered } = await readPptx(deck())
    for (const page of rendered) expectInert(page.html)
    // The hostile run is text; the hostile typeface is cut to a name.
    expect(rendered[0].html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;')
    expect(rendered[0].html).toContain("font-family:'Evil backgroundurlhttpsx.testa.png',Arial,Helvetica,sans-serif")
    // A picture the file only links to is not a picture of the file.
    expect(rendered[0].html).not.toContain('linked.png')
  })

  it('puts a placeholder where its layout says, in the type its master says', async () => {
    const html = (await readPptx(deck())).rendered[0].html
    const title = html.slice(html.indexOf('Bilan') - 900, html.indexOf('Bilan'))
    // The LAYOUT's box, not the master's: the nearest one that states a position.
    expect(title).toContain(`left:${emu(952500)};top:${emu(476250)};width:${emu(9525000)};height:${emu(952500)}`)
    // The master's anchor, since neither the slide nor the layout names one.
    expect(title).toContain('justify-content:center')
    // 44 pt, bold, centred, in the theme's ink and its heading face.
    expect(title).toContain('text-align:center')
    expect(title).toContain(`font-size:${Math.round(((44 * 96) / 72) * 100) / 100}px;font-weight:700`)
    expect(title).toContain('color:#112233')
    expect(title).toContain("font-family:'Playfair Display',Georgia,'Times New Roman',serif")
    expect(html).toContain('Bilan &lt;2026&gt; &amp; suite')
    // What the layout and the master SAY in their own placeholders is a prompt, never drawn.
    expect(html).not.toContain('Click to add')
    expect(html).not.toContain('Master title prompt')
  })

  it('bullets and numbers the lines of a body the way the chain of styles says', async () => {
    const html = (await readPptx(deck())).rendered[0].html
    const line = (text: string) => html.slice(html.lastIndexOf('<div style="margin:0', html.indexOf(`>${text}<`)), html.indexOf(`>${text}<`) + text.length + 10)
    expect(line('Premier point')).toMatch(/>•<\/span>/)
    expect(line('Premier point')).toContain(`padding-left:${emu(342900)};text-indent:${emu(-342900)}`)
    expect(line('Premier point')).toContain(`font-size:${Math.round(((28 * 96) / 72) * 100) / 100}px`)
    // Second level: the master's own dash, its own indent and size, the run's own colour and slant.
    expect(line('Sous-point')).toMatch(/>–<\/span>/)
    expect(line('Sous-point')).toContain(`padding-left:${emu(742950)}`)
    expect(line('Sous-point')).toContain('font-size:32px;font-weight:400;font-style:italic;text-decoration:none;color:#aa0000')
    expect(line('Sans puce')).not.toContain('display:inline-block')
    expect(line('Un')).toMatch(/>1\.<\/span>/)
    expect(line('Deux')).toMatch(/>2\.<\/span>/)
  })

  it('resolves theme colours, style references, outlines and geometry', async () => {
    const html = (await readPptx(deck())).rendered[0].html
    const card = html.slice(html.lastIndexOf('<div style="position:absolute', html.indexOf('alert(1)') - 600), html.indexOf('alert(1)'))
    expect(card).toContain('background:#ff6600')
    expect(card).toContain('border:2px solid rgba(0,0,0,0.5)')
    expect(card).toContain(`border-radius:${Math.round(0.16667 * 100 * 100) / 100}px`)
    expect(card).toContain('transform:rotate(90deg)')
    // No colour of its own: the shape's style reference says white on a filled shape.
    expect(card).toContain('color:#fafafa')
    // A shape with no fill of its own takes its style's, modifiers included; index 0 means no outline.
    expect(html).toContain(`left:${emu(6667500)};top:${emu(3810000)};width:100px;height:100px;box-sizing:border-box;background:rgba(0,102,255,0.5);border-radius:50%`)
  })

  it('draws pictures from the archive, crops a plain crop, and keeps the place of one it cannot draw', async () => {
    const html = (await readPptx(deck())).rendered[0].html
    expect(html).toContain('src="data:image/png;base64,iVBOR')
    // A quarter cut off each side: the picture is laid out twice as wide and shifted by half a box.
    expect(html).toContain('position:absolute;left:-100px;top:0px;width:400px;height:200px;max-width:none')
    // The metafile and the linked picture: a grey box each, at their size.
    expect(html).toContain(`left:${emu(9525000)};top:${emu(4286250)};width:100px;height:50px;box-sizing:border-box;overflow:hidden;background:#d9d9d9`)
    expect(html).toContain(`left:${emu(10668000)};top:${emu(4286250)};width:50px;height:50px;box-sizing:border-box;overflow:hidden;background:#d9d9d9`)
  })

  it('maps what a group holds through the group, and survives a shape it cannot read', async () => {
    const html = (await readPptx(deck())).rendered[0].html
    // Child space is twice the group's box: (1905000, 952500) lands at half that, past the group's corner.
    expect(html).toContain(`left:${emu(952500 + 952500)};top:${emu(5238750 + 476250)};width:100px;height:50px;box-sizing:border-box;background:#00aa00`)
    // The connector after the broken shape is there.
    expect(html).toContain('width:300px;height:3px;background:#123456')
  })

  it('draws the master and the layout under the slide, and inherits the background', async () => {
    const [first, second] = (await readPptx(deck())).rendered.map((p) => p.html)
    // lt1 through the master's colour map.
    expect(first).toContain('overflow:hidden;background:#fafafa')
    // The logo (master) and the band (layout) come before the slide's own title.
    const logo = first.indexOf(`left:${emu(11000000)}`)
    const band = first.indexOf(`top:${emu(6667500)}`)
    expect(logo).toBeGreaterThan(0)
    expect(band).toBeGreaterThan(logo)
    expect(first.indexOf('Bilan')).toBeGreaterThan(band)
    expect(first.slice(band, band + 200)).toContain('background:#0066ff')
    // The slide's own gradient wins on the second, top to bottom.
    expect(second).toContain('background:linear-gradient(180deg,#001122 0%,#334455 100%)')
    expect(second).toContain('white-space:pre')
    expect(second).toContain('text-decoration:underline;color:#ffffff')
    expect(second).toMatch(/Merci<\/span><br><span/)
  })

  it('turns a table into a table, in the look nearly every deck uses', async () => {
    const { rendered, text } = await readPptx(deck())
    const html = rendered[0].html
    const table = html.slice(html.indexOf('<table'), html.indexOf('</table>'))
    expect(table).toContain(`left:${emu(3810000)};top:${emu(5238750)};width:400px`)
    expect(table.match(/<tr/g)).toHaveLength(2)
    expect(table.match(/<td/g)).toHaveLength(4)
    // The header row: the first accent, white bold words.
    expect(table).toMatch(/background:#ff6600[^>]*>.*font-weight:700[^>]*color:#fafafa[^>]*>Mois/s)
    // A cell's own fill beats the style's band.
    expect(table).toMatch(/background:#ffee00[^>]*>.*>42</s)
    expect(text).toContain('Mois | Ventes\nMai | 42')
  })

  it('gives back the words in reading order, without the furniture', async () => {
    const { text } = await readPptx(deck())
    expect(text.startsWith('Bilan <2026> & suite\nPremier point\nSous-point\nSans puce\nUn\nDeux\n<script>alert(1)</script>')).toBe(true)
    // A blank line between slides; a line break inside a paragraph is a space.
    expect(text.endsWith('\n\nMerci et à bientôt')).toBe(true)
    // The slide number is drawn (as this slide's), not transcribed.
    expect(text).not.toContain('N°')
    const numberAt = (await readPptx(deck())).rendered[0].html.indexOf(`left:${emu(11430000)}`)
    expect((await readPptx(deck())).rendered[0].html.slice(numberAt, numberAt + 900)).toMatch(/>1<\/span>/)
  })

  // What the composer warns about, with the advice to attach a PDF instead.
  it('counts what it could not draw as the file does: a chart, a special shape, a picture a browser cannot show', async () => {
    const base = (await readPptx(deck())).missed
    expect(base).toBeGreaterThanOrEqual(1) // slide 1 holds a metafile
    const busy = `<p:sld ${P_NS}><p:cSld><p:spTree>
      <p:graphicFrame><p:nvGraphicFramePr><p:cNvPr id="2" name="Chart"/><p:cNvGraphicFramePr/><p:nvPr/></p:nvGraphicFramePr>
        <p:xfrm><a:off x="0" y="0"/><a:ext cx="4762500" cy="3810000"/></p:xfrm>
        <a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/chart"/></a:graphic></p:graphicFrame>
      <p:sp><p:nvSpPr><p:cNvPr id="3" name="Chevron"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr>
        <p:spPr><a:xfrm><a:off x="5715000" y="0"/><a:ext cx="952500" cy="952500"/></a:xfrm><a:prstGeom prst="chevron"/><a:solidFill><a:srgbClr val="F59E0B"/></a:solidFill></p:spPr></p:sp>
      <p:sp><p:nvSpPr><p:cNvPr id="4" name="Box"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr>
        <p:spPr><a:xfrm><a:off x="7620000" y="0"/><a:ext cx="952500" cy="952500"/></a:xfrm><a:prstGeom prst="roundRect"/><a:solidFill><a:srgbClr val="10B981"/></a:solidFill></p:spPr></p:sp>
      <p:sp><p:nvSpPr><p:cNvPr id="5" name="Star, empty"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr>
        <p:spPr><a:xfrm><a:off x="0" y="4762500"/><a:ext cx="952500" cy="952500"/></a:xfrm><a:prstGeom prst="star5"/><a:noFill/></p:spPr></p:sp>
    </p:spTree></p:cSld></p:sld>`
    // The chart and the chevron; a rounded box is drawn as it is, and a star with no paint draws nothing to miss.
    expect((await readPptx(deck({ 'ppt/slides/slide2.xml': busy }))).missed).toBe(base + 2)
  })

  it('bounds the words and the pictures', async () => {
    const long = SLIDE2.replace('Merci', 'mot '.repeat(8000))
    const big = new Uint8Array(OFFICE_PICTURE_MAX_BYTES + 1)
    big.set(PNG)
    const reading = await readPptx(deck({ 'ppt/slides/slide2.xml': long, 'ppt/media/photo.png': big }))
    expect(reading.text.length).toBeLessThanOrEqual(OFFICE_TEXT_MAX)
    // Over the bound, the photograph is a grey box; the logo is still a picture.
    expect(reading.rendered[0].html.match(/src="data:image/g)).toHaveLength(1)
  })

  it('falls back on the files themselves when the slide list leads nowhere, and on white when a slide is unreadable', async () => {
    const reading = await readPptx(deck({ 'ppt/_rels/presentation.xml.rels': rels(), 'ppt/slides/slide1.xml': 'not xml at all' }))
    expect(reading.pages).toBe(2)
    expect(reading.rendered[0].html).toContain('background:#ffffff')
    expect(reading.rendered[0].html).not.toContain('<span')
    expect(reading.rendered[1].html).toContain('Merci')
  })

  it('refuses what is not a deck, and says when a deck cannot be read', async () => {
    await expect(readPptx(zipOf({ 'word/document.xml': '<w:document/>' }))).rejects.toMatchObject({ reason: 'not-office' })
    await expect(readPptx(zipOf({ 'ppt/presentation.xml': 'garbage' }))).rejects.toMatchObject({ reason: 'unreadable' })
    await expect(readPptx(zipOf({ 'ppt/presentation.xml': `<p:presentation ${P_NS}/>` }))).rejects.toBeInstanceOf(OfficeDocError)
  })
})

// ---------------------------------------------------------------------------
// A document, written the way Word writes one.
// ---------------------------------------------------------------------------

const W_NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"'

const STYLES = `<w:styles ${W_NS}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:asciiTheme="minorHAnsi"/><w:sz w:val="22"/></w:rPr></w:rPrDefault>
  <w:pPrDefault><w:pPr><w:spacing w:after="160" w:line="259" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>
  <w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style>
  <w:style w:type="paragraph" w:styleId="Titre1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:pPr><w:spacing w:before="240" w:after="0"/><w:outlineLvl w:val="0"/></w:pPr>
    <w:rPr><w:rFonts w:asciiTheme="majorHAnsi"/><w:color w:val="2F5496" w:themeColor="accent1"/><w:sz w:val="32"/></w:rPr></w:style>
  <w:style w:type="paragraph" w:styleId="Titre"><w:name w:val="Title"/><w:basedOn w:val="Normal"/><w:rPr><w:sz w:val="56"/></w:rPr></w:style>
  <w:style w:type="paragraph" w:styleId="Citation"><w:name w:val="Quote"/><w:basedOn w:val="Normal"/><w:pPr><w:jc w:val="center"/><w:ind w:left="720" w:right="720"/></w:pPr><w:rPr><w:i/><w:color w:val="404040"/></w:rPr></w:style>
  <w:style w:type="character" w:styleId="Lienhypertexte"><w:name w:val="Hyperlink"/><w:rPr><w:color w:val="0563C1"/><w:u w:val="single"/></w:rPr></w:style>
  <w:style w:type="paragraph" w:styleId="Listepuces"><w:name w:val="List Bullet"/><w:basedOn w:val="Normal"/><w:pPr><w:contextualSpacing/></w:pPr></w:style>
  <w:style w:type="table" w:styleId="Grilledutableau"><w:name w:val="Table Grid"/><w:pPr><w:spacing w:after="0" w:line="240" w:lineRule="auto"/></w:pPr><w:tblPr><w:tblBorders><w:top w:val="single" w:sz="4" w:color="auto"/><w:insideH w:val="single" w:sz="4" w:color="auto"/></w:tblBorders></w:tblPr></w:style>
</w:styles>`

const NUMBERING = `<w:numbering ${W_NS}>
  <w:abstractNum w:abstractNumId="0"><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:lvlText w:val="&#61623;"/><w:pPr><w:ind w:left="720" w:hanging="360"/></w:pPr><w:rPr><w:rFonts w:ascii="Symbol" w:hAnsi="Symbol"/></w:rPr></w:lvl>
    <w:lvl w:ilvl="1"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:lvlText w:val="o"/><w:pPr><w:ind w:left="1440" w:hanging="360"/></w:pPr><w:rPr><w:rFonts w:ascii="Courier New"/></w:rPr></w:lvl></w:abstractNum>
  <w:abstractNum w:abstractNumId="1"><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="decimal"/><w:lvlText w:val="%1."/><w:pPr><w:ind w:left="720" w:hanging="360"/></w:pPr></w:lvl>
    <w:lvl w:ilvl="1"><w:start w:val="1"/><w:numFmt w:val="lowerLetter"/><w:lvlText w:val="%1.%2)"/><w:pPr><w:ind w:left="1440" w:hanging="360"/></w:pPr></w:lvl></w:abstractNum>
  <w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num><w:num w:numId="2"><w:abstractNumId w:val="1"/></w:num>
  <w:num w:numId="3"><w:abstractNumId w:val="1"/><w:lvlOverride w:ilvl="0"><w:startOverride w:val="7"/></w:lvlOverride></w:num>
</w:numbering>`

const para = (text: string, pPr = '', rPr = '') => `<w:p>${pPr ? `<w:pPr>${pPr}</w:pPr>` : ''}<w:r>${rPr ? `<w:rPr>${rPr}</w:rPr>` : ''}<w:t xml:space="preserve">${text}</w:t></w:r></w:p>`
const item = (text: string, numId: number, ilvl = 0) => para(text, `<w:numPr><w:ilvl w:val="${ilvl}"/><w:numId w:val="${numId}"/></w:numPr>`)
const cell = (inner: string, tcPr = '') => `<w:tc><w:tcPr>${tcPr}</w:tcPr>${inner}</w:tc>`

const DOCUMENT = `<w:document ${W_NS}><w:body>
  ${para('Rapport annuel', '<w:pStyle w:val="Titre"/>')}
  ${para('1 &lt; Contexte &amp; enjeux', '<w:pStyle w:val="Titre1"/>')}
  <w:p><w:pPr><w:jc w:val="both"/><w:ind w:firstLine="708"/></w:pPr>
    <w:r><w:t xml:space="preserve">Un texte </w:t></w:r><w:r><w:rPr><w:b/><w:color w:val="C00000"/></w:rPr><w:t>important</w:t></w:r>
    <w:r><w:rPr><w:i/><w:highlight w:val="yellow"/><w:sz w:val="28"/></w:rPr><w:t xml:space="preserve"> et surligné</w:t></w:r>
    <w:r><w:rPr><w:vanish/></w:rPr><w:t>caché</w:t></w:r>
    <w:hyperlink r:id="rId9"><w:r><w:rPr><w:rStyle w:val="Lienhypertexte"/></w:rPr><w:t>le site</w:t></w:r></w:hyperlink>
    <w:r><w:instrText> PAGE </w:instrText></w:r><w:del><w:r><w:delText>supprimé</w:delText><w:t>supprimé</w:t></w:r></w:del>
  </w:p>
  ${para('Une citation', '<w:pStyle w:val="Citation"/>')}
  ${item('Pommes', 1)}${item('Golden', 1, 1)}
  ${item('Premier', 2)}${item('Deuxième', 2)}${item('Détail', 2, 1)}${item('Troisième', 2)}
  ${item('Septième', 3)}
  ${para('Serré un', '<w:pStyle w:val="Listepuces"/>')}${para('Serré deux', '<w:pStyle w:val="Listepuces"/>')}${para('Serré trois', '<w:pStyle w:val="Listepuces"/>')}
  <w:tbl><w:tblPr><w:tblStyle w:val="Grilledutableau"/><w:tblW w:w="0" w:type="auto"/></w:tblPr><w:tblGrid><w:gridCol w:w="3000"/><w:gridCol w:w="3000"/><w:gridCol w:w="3000"/></w:tblGrid>
    <w:tr>${cell(para('Produit'), '<w:gridSpan w:val="2"/><w:shd w:val="clear" w:fill="D9E2F3"/>')}${cell(para('Total'), '<w:vMerge w:val="restart"/>')}</w:tr>
    <w:tr>${cell(para('A'))}${cell(para('B'))}${cell('<w:p/>', '<w:vMerge/>')}</w:tr>
  </w:tbl>
  <w:p><w:r><w:drawing><wp:inline><wp:extent cx="1905000" cy="952500"/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:blipFill><a:blip r:embed="rId5"/></pic:blipFill></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>
  <w:p><w:r><w:br w:type="page"/></w:r></w:p>
  ${para('&lt;img src=x onerror=alert(1)&gt;', '', '<w:rFonts w:ascii="Courier New\\&quot;;x:url(https://x.test)"/>')}
  <w:p/>
  <w:sectPr><w:pgSz w:w="12240" w:h="15840"/><w:pgMar w:top="720" w:right="1080" w:bottom="720" w:left="1080"/></w:sectPr>
</w:body></w:document>`

const docx = (extra: Record<string, string | Uint8Array> = {}, omit: string[] = []) => {
  const files: Record<string, string | Uint8Array> = {
    '[Content_Types].xml': '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"/>',
    '_rels/.rels': rels(['rId1', 'officeDocument', 'word/document.xml']),
    'word/document.xml': DOCUMENT,
    'word/_rels/document.xml.rels': rels(['rId1', 'styles', 'styles.xml'], ['rId2', 'numbering', 'numbering.xml'], ['rId3', 'theme', 'theme/theme1.xml'], ['rId5', 'image', 'media/image1.png'], ['rId9', 'hyperlink', 'https://x.test/site', true]),
    'word/styles.xml': STYLES,
    'word/numbering.xml': NUMBERING,
    'word/theme/theme1.xml': THEME,
    'word/media/image1.png': PNG,
    ...extra,
  }
  for (const name of omit) delete files[name]
  return zipOf(files)
}

describe('readDocx', () => {
  it('reads the paper and flows the document as one page', async () => {
    const reading = await readDocx(docx())
    expect(reading).toMatchObject({ kind: 'docx', pages: 1, pageWidth: 816, pageHeight: 1056 })
    expect(reading.rendered).toHaveLength(1)
    expect(reading.rendered[0]).toMatchObject({ width: 816, height: 0 })
    // US Letter with its own margins: 0.5 in above and below, 0.75 in each side.
    expect(reading.rendered[0].html).toContain('width:816px;min-height:1056px;padding:48px 72px 48px 72px')
  })

  it('makes a page that runs nothing and fetches nothing', async () => {
    const html = (await readDocx(docx())).rendered[0].html
    expectInert(html)
    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;')
    expect(html).toContain("font-family:'Courier Newxurlhttpsx.test','Courier New',monospace")
    // A link keeps its look and loses its address.
    expect(html).not.toContain('href')
    expect(html).toMatch(/text-decoration:underline;color:#0563c1[^>]*>le site</)
  })

  it('reads headings off their style, with the style\'s own size and colour', async () => {
    const html = (await readDocx(docx())).rendered[0].html
    // "Title" and "heading 1" by NAME: the ids are a French Word's.
    expect(html).toMatch(/<h1 style="[^"]*font-size:37\.33px[^"]*">Rapport annuel<\/h1>/)
    const h = /<h1 style="([^"]*)">1 &lt; Contexte &amp; enjeux<\/h1>/.exec(html)?.[1] ?? ''
    expect(h).toContain('font-size:21.33px')
    expect(h).toContain('color:#2f5496')
    // Its own spacing over the document's default; the theme's heading face.
    expect(h).toContain('margin:16px 0px 0px 0px')
    expect(h).toContain("font-family:'Playfair Display',Georgia,'Times New Roman',serif")
  })

  it('sets runs and paragraphs the way the chain of styles says', async () => {
    const html = (await readDocx(docx())).rendered[0].html
    const p = html.slice(html.lastIndexOf('<div style="', html.indexOf('Un texte ')), html.indexOf('le site') + 20)
    // Document defaults: 11 pt in the theme's body face, 8 pt after, 1.08 lines.
    expect(p).toContain('margin:0px 0px 10.67px 0px')
    expect(p).toContain('text-indent:47.2px')
    expect(p).toContain('text-align:justify')
    expect(p).toContain("font-size:14.67px;font-weight:400;font-style:normal;text-decoration:none;color:#000000;font-family:'Inter',Arial,Helvetica,sans-serif")
    // A run like its paragraph is bare text; one that differs says how.
    expect(p).toMatch(/">Un texte <span style="font-size:14\.67px;font-weight:700;[^"]*color:#c00000[^"]*">important<\/span>/)
    expect(p).toMatch(/font-size:18\.67px;font-weight:400;font-style:italic;[^"]*background:#ffff00">\s?et surligné/)
    // Hidden text, a field's code and a tracked deletion are not the document.
    expect(html).not.toContain('caché')
    expect(html).not.toContain('PAGE')
    expect(html).not.toContain('supprimé')
    // A paragraph style's own alignment, indents and slant.
    expect(html).toMatch(/margin:0px 48px 10\.67px 48px;text-indent:0px;text-align:center;[^"]*font-style:italic;[^"]*color:#404040[^"]*">Une citation/)
  })

  it('labels lists and keeps their counters running', async () => {
    const { rendered, text } = await readDocx(docx())
    const html = rendered[0].html
    const before = (t: string) => html.slice(html.lastIndexOf('<div style="', html.indexOf(`</span>${t}<`)), html.indexOf(`</span>${t}<`))
    // Symbol's private-use bullet and Courier's "o": glyphs a browser has.
    expect(before('Pommes')).toMatch(/>•$/)
    expect(before('Pommes')).toContain('margin:0px 0px 10.67px 48px;text-indent:-24px')
    expect(before('Golden')).toMatch(/>◦$/)
    expect(before('Golden')).toContain('margin:0px 0px 10.67px 96px')
    expect(before('Premier')).toMatch(/>1\.$/)
    expect(before('Deuxième')).toMatch(/>2\.$/)
    expect(before('Détail')).toMatch(/>2\.a\)$/)
    // The sub-level did not reset its parent.
    expect(before('Troisième')).toMatch(/>3\.$/)
    // A list made from the same definition, told to start at seven.
    expect(before('Septième')).toMatch(/>7\.$/)
    expect(text).toContain('• Pommes\n◦ Golden\n1. Premier\n2. Deuxième\n2.a) Détail\n3. Troisième\n7. Septième')
  })

  it('turns a table into a table: spans, merges, shading and the rules its style declares', async () => {
    const { rendered, text } = await readDocx(docx())
    const html = rendered[0].html
    const table = html.slice(html.indexOf('<table'), html.indexOf('</table>'))
    expect(table).toContain('width:600px')
    expect(table.match(/<tr/g)).toHaveLength(2)
    // The continuation of the vertical merge is not a cell.
    expect(table.match(/<td/g)).toHaveLength(4)
    expect(table).toMatch(/<td colspan="2" style="[^"]*width:400px[^"]*background:#d9e2f3[^"]*border:1px solid #000000[^"]*">/)
    expect(table).toMatch(/<td rowspan="2" style="[^"]*width:200px/)
    // The table's style sets the paragraphs in its cells: no eight points after each, single lines.
    expect(table).toMatch(/<div style="margin:0px 0px 0px 0px;[^"]*line-height:1\.2;[^"]*">Produit/)
    expect(text).toContain('Produit | Total\nA | B')
  })

  it('keeps paragraphs of one style together when the style asks for it', async () => {
    const html = (await readDocx(docx())).rendered[0].html
    const margin = (t: string) => /margin:([^;]*);/.exec(html.slice(html.lastIndexOf('<div style="', html.indexOf(`>${t}<`))))?.[1]
    // No gap inside the run; the document's own gap where it meets another style.
    expect(margin('Serré un')).toBe('0px 0px 0px 0px')
    expect(margin('Serré deux')).toBe('0px 0px 0px 0px')
    expect(margin('Serré trois')).toBe('0px 0px 10.67px 0px')
  })

  it('draws pictures at their size and shows a page break', async () => {
    const html = (await readDocx(docx())).rendered[0].html
    expect(html).toMatch(/<img alt="" src="data:image\/png;base64,[^"]+" style="width:200px;height:100px;max-width:100%;vertical-align:bottom">/)
    // The gap runs the width of the sheet, through the margins.
    expect(html).toContain('display:block;height:32px;margin:24px -72px 24px -72px;background:#e5e5e5')
    // An empty paragraph still takes its line.
    expect(html).toMatch(/<div style="[^"]*"><br><\/div>/)
  })

  it('still reads a document with no styles and no numbering', async () => {
    const bare = `<w:document ${W_NS}><w:body>${para('Chapitre', '<w:pStyle w:val="Heading2"/>')}${item('Seul', 4)}${para('Fin')}</w:body></w:document>`
    const reading = await readDocx(docx({ 'word/document.xml': bare }, ['word/styles.xml', 'word/numbering.xml', 'word/theme/theme1.xml', 'word/_rels/document.xml.rels']))
    // A4 and an inch of margin, which is what a file that says nothing means.
    expect(reading).toMatchObject({ pageWidth: 794, pageHeight: 1123 })
    const html = reading.rendered[0].html
    expect(html).toContain('padding:96px 96px 96px 96px')
    expect(html).toMatch(/<h2 style="[^"]*font-size:21\.33px;font-weight:700[^"]*">Chapitre<\/h2>/)
    expect(html).toMatch(/>•<\/span>Seul</)
    expect(reading.text).toBe('Chapitre\n• Seul\nFin')
  })

  it('refuses what is not a document, and says when one cannot be read', async () => {
    await expect(readDocx(deck())).rejects.toMatchObject({ reason: 'not-office' })
    await expect(readDocx(zipOf({ 'word/document.xml': '<w:document><w:nothing/></w:document>' }))).rejects.toMatchObject({ reason: 'unreadable' })
    await expect(readDocx(zipOf({ 'word/document.xml': '' }))).rejects.toBeInstanceOf(OfficeDocError)
  })
})

describe('fontStack', () => {
  it('keeps the declared face first and follows it with a generic of its class', () => {
    expect(fontStack('Calibri')).toBe("'Calibri',Arial,Helvetica,sans-serif")
    expect(fontStack('Times New Roman')).toBe("'Times New Roman',Georgia,'Times New Roman',serif")
    expect(fontStack('Noto Sans')).toBe("'Noto Sans',Arial,Helvetica,sans-serif")
    expect(fontStack('JetBrains Mono')).toBe("'JetBrains Mono','Courier New',monospace")
    expect(fontStack('Noto Sans JP 日本語')).toBe("'Noto Sans JP 日本語',Arial,Helvetica,sans-serif")
  })

  it('lets nothing of a hostile name into a style', () => {
    expect(fontStack(`x';} body{background:url("https://x.test")}`)).toBe("'x bodybackgroundurlhttpsx.test',Arial,Helvetica,sans-serif")
    expect(fontStack('')).toBe('Arial,Helvetica,sans-serif')
    expect(fontStack(undefined)).toBe('Arial,Helvetica,sans-serif')
  })
})
