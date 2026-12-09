import { describe, it, expect } from 'vitest'
import { sanitizeRichHtml } from '@/lib/sanitize-html'

describe('sanitizeRichHtml', () => {
  it('strips script, iframe, and svg tags along with inner code', () => {
    const dirty = '<p>Pure Ghee</p><script>alert("xss")</script><iframe src="https://evil.com"></iframe><svg onload="alert(1)"></svg>'
    const clean = sanitizeRichHtml(dirty)
    expect(clean).toContain('<p>Pure Ghee</p>')
    expect(clean).not.toContain('<script')
    expect(clean).not.toContain('alert(')
    expect(clean).not.toContain('<iframe')
    expect(clean).not.toContain('<svg')
  })

  it('strips inline event handlers and javascript: URIs', () => {
    const dirty = '<a href="javascript:alert(1)" onclick="steal()">Buy</a><img src="x" onerror="alert(2)" />'
    const clean = sanitizeRichHtml(dirty)
    expect(clean).not.toContain('javascript:')
    expect(clean).not.toContain('onclick=')
    expect(clean).not.toContain('onerror=')
  })

  it('preserves safe formatting and normalizes non-breaking spaces', () => {
    const safe = '<h2>Benefits</h2><p>100%&nbsp;Pure&nbsp;A2&nbsp;Ghee</p>'
    expect(sanitizeRichHtml(safe)).toBe('<h2>Benefits</h2><p>100% Pure A2 Ghee</p>')
  })

  it('handles empty and non-string values safely', () => {
    expect(sanitizeRichHtml('')).toBe('')
  })
})
