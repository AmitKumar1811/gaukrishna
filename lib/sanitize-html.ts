/**
 * Sanitizes rich CMS/backend HTML before rendering with `dangerouslySetInnerHTML`.
 * Strips executable tags, inline event handlers, and unsafe URL protocols while
 * preserving safe formatting markup and normalizing rich-text whitespace.
 */
export function sanitizeRichHtml(html: string): string {
  if (!html || typeof html !== 'string') return ''

  return (
    html
      // Remove dangerous element blocks and their inner contents
      .replace(/<(script|style|iframe|object|embed|applet|form|svg|math|noscript|template)[^>]*>[\s\S]*?<\/\1>/gi, '')
      // Remove standalone/self-closing dangerous tags
      .replace(/<\/?(script|style|iframe|object|embed|applet|form|input|button|select|textarea|meta|link|base|svg|math)[^>]*>/gi, '')
      // Remove HTML comments that could hide payloads
      .replace(/<!--[\s\S]*?-->/g, '')
      // Strip inline event handler attributes (onclick, onerror, onload, etc.)
      .replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
      // Neutralize javascript:, vbscript:, and data:text/html URIs in href/src/action/xlink:href
      .replace(
        /(\s(?:href|src|action|formaction|xlink:href)\s*=\s*)(?:"\s*(?:javascript|vbscript|data\s*:\s*text\/html)[^"]*"|'\s*(?:javascript|vbscript|data\s*:\s*text\/html)[^']*'|(?:\s*(?:javascript|vbscript|data\s*:\s*text\/html)[^\s>]*))/gi,
        '$1"#"',
      )
      // Normalize non-breaking spaces and aggressive word-break styles from CMS paste
      .replace(/(&nbsp;|&#160;|&#x0*a0;|\u00a0)+/gi, ' ')
      .replace(/word-break\s*:\s*[^;"']+;?/gi, '')
  )
}
