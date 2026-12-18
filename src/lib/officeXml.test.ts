import { describe, expect, it } from 'vitest'
import { XML_MAX_DEPTH, attr, child, children, decodeXml, descendants, firstDescendant, numAttr, parseXml, path } from './officeXml'

describe('parseXml', () => {
  it('reads elements, prefixes as written, attributes in both quotes and self-closing tags', () => {
    const root = parseXml(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
      <p:sld xmlns:p="urn:p" xmlns:a='urn:a'>
        <p:cSld><p:spTree><p:sp><a:off x="10" y='20'/><a:t>Hello</a:t></p:sp><p:sp/></p:spTree></p:cSld>
      </p:sld>`)
    expect(root?.name).toBe('p:sld')
    expect(attr(root, 'xmlns:a')).toBe('urn:a')
    const tree = path(root, 'p:cSld', 'p:spTree')
    expect(children(tree, 'p:sp')).toHaveLength(2)
    const off = firstDescendant(root, 'a:off')
    expect(numAttr(off, 'x')).toBe(10)
    expect(attr(off, 'y')).toBe('20')
    expect(numAttr(off, 'missing')).toBeUndefined()
    expect(child(children(tree, 'p:sp')[0], 'a:t')?.text).toBe('Hello')
    expect(descendants(root, 'p:sp').map((n) => n.children.length)).toEqual([2, 0])
  })

  it('decodes the five entities and numeric references, in text and in attributes', () => {
    const root = parseXml('<r v="a &amp; b &lt;c&gt; &quot;d&quot; &apos;e&apos;"><t>caf&#233; &#x1F600; &amp;amp; &unknown;</t></r>')
    expect(attr(root, 'v')).toBe('a & b <c> "d" \'e\'')
    // Decoded once: `&amp;amp;` is the text "&amp;", not "&".
    expect(child(root, 't')?.text).toBe('café 😀 &amp; &unknown;')
    expect(decodeXml('&#xD800; &#0; &#1114112;')).toBe('  ')
  })

  it('keeps CDATA as it is, and skips comments and processing instructions', () => {
    const root = parseXml('<r><!-- <t>no</t> --><t><![CDATA[<b>&amp;</b>]]></t><?mso-application progid="Word"?><u/></r>')
    expect(root?.children.map((c) => c.name)).toEqual(['t', 'u'])
    expect(child(root, 't')?.text).toBe('<b>&amp;</b>')
  })

  it('is not fooled by a ">" inside an attribute value', () => {
    const root = parseXml('<r><a fmla="if a > b" v="1"/><b/></r>')
    expect(attr(child(root, 'a'), 'fmla')).toBe('if a > b')
    expect(root?.children).toHaveLength(2)
  })

  it('never expands what a document type declares', () => {
    const bomb = `<?xml version="1.0"?>
      <!DOCTYPE lolz [ <!ENTITY lol "lol"> <!ENTITY lol2 "&lol;&lol;&lol;&lol;"> ]>
      <r><t>&lol2;</t></r>`
    const root = parseXml(bomb)
    expect(root?.name).toBe('r')
    expect(child(root, 't')?.text).toBe('&lol2;')
  })

  it('keeps what it had when a part is cut short or closed out of order', () => {
    const cut = parseXml('<r><a><t>one</t></a><b><t>two')
    expect(cut?.children.map((c) => c.name)).toEqual(['a', 'b'])
    expect(firstDescendant(child(cut, 'b'), 't')?.text).toBe('two')

    // `</x>` closes nothing; `</r>` closes through the unclosed <a>.
    const crossed = parseXml('<r><a><t>one</t></x></r><after/>')
    expect(crossed?.name).toBe('r')
    expect(descendants(crossed, 't')).toHaveLength(1)
  })

  it('answers null for no element at all, and for a tree nested past the bound', () => {
    expect(parseXml('')).toBeNull()
    expect(parseXml('just words')).toBeNull()
    expect(parseXml('<a>'.repeat(XML_MAX_DEPTH + 10))).toBeNull()
    expect(parseXml('<a>'.repeat(40) + '</a>'.repeat(40))?.name).toBe('a')
  })
})
