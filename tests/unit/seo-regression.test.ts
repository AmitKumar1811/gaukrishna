import { readFileSync } from 'fs'
import path from 'path'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { NextRequest } from 'next/server'
import { SITE_URL, toPlainText } from '@/lib/product-seo'
import { GET as getSitemap } from '@/app/sitemap.xml/route'
import { POST as postChat } from '@/app/api/chat/route'

const ROOT = process.cwd()

describe('SEO & Technical Integrity Regression Suite', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('robots.txt allows public crawling, blocks private routes, and points to canonical sitemap', () => {
    const robots = readFileSync(path.join(ROOT, 'public/robots.txt'), 'utf-8')
    expect(robots).toContain('User-agent: *')
    expect(robots).toContain('Allow: /')
    expect(robots).not.toMatch(/^Disallow:\s*\/\s*$/m)
    expect(robots).toContain('Disallow: /api/')
    expect(robots).toContain('Disallow: /checkout')
    expect(robots).toContain('Disallow: /cart')
    expect(robots).toContain('Disallow: /profile/')
    expect(robots).toContain('Disallow: /login')
    expect(robots).toContain('Disallow: /order-success')
    expect(robots).toContain('Sitemap: https://www.gaukrishna.in/sitemap.xml')
  })

  it('canonical SITE_URL never points to localhost or staging', () => {
    expect(SITE_URL).toMatch(/^https:\/\/(www\.)?gaukrishna\.in$/)
    expect(SITE_URL).not.toContain('localhost')
    expect(SITE_URL).not.toContain('127.0.0.1')
    expect(SITE_URL).not.toContain('vercel.app')
  })

  it('toPlainText strips HTML tags and entities cleanly for meta descriptions', () => {
    const input = '<p>Pure&nbsp;<strong>A2 Bilona Ghee</strong> &amp; &quot;Kesar&quot; Chyawanprash</p>'
    expect(toPlainText(input)).toBe('Pure A2 Bilona Ghee & "Kesar" Chyawanprash')
    expect(toPlainText(null)).toBe('')
  })

  it('sitemap.xml includes indexable pages, products, active categories, and blogs while excluding private routes', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input)
      if (url.includes('/products?limit=1000')) {
        return new Response(
          JSON.stringify({
            data: [
              {
                _id: 'prod-1',
                slug: 'shree-ram-rasoi-desi-cow-bilona-ghee',
                categoryId: 'cat-1',
                category: 'Ghee',
                updatedAt: '2026-01-15T00:00:00.000Z',
              },
            ],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      }
      if (url.includes('/categories')) {
        return new Response(
          JSON.stringify([
            { _id: 'cat-1', name: 'Ghee', slug: 'ghee' },
            { _id: 'cat-empty', name: 'Empty Category', slug: 'empty-category' },
          ]),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      }
      if (url.includes('/blogs?limit=500')) {
        return new Response(
          JSON.stringify({
            data: [{ _id: 'blog-1', slug: 'a2-ghee-benefits', updatedAt: '2026-01-10T00:00:00.000Z' }],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      }
      return new Response(null, { status: 404 })
    })

    const res = await getSitemap()
    expect(res.status).toBe(200)
    expect(res.headers.get('content-type')).toContain('application/xml')

    const xml = await res.text()
    expect(xml).toContain('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">')
    expect(xml).toContain(`<loc>${SITE_URL}/</loc>`)
    expect(xml).toContain(`<loc>${SITE_URL}/products</loc>`)
    expect(xml).toContain(`<loc>${SITE_URL}/products/shree-ram-rasoi-desi-cow-bilona-ghee</loc>`)
    expect(xml).toContain(`<loc>${SITE_URL}/products?category=ghee</loc>`)
    expect(xml).not.toContain('empty-category')
    expect(xml).toContain(`<loc>${SITE_URL}/blogs/a2-ghee-benefits</loc>`)

    // Private routes must never appear in sitemap
    for (const privatePath of ['/cart', '/checkout', '/login', '/profile', '/order-success']) {
      expect(xml).not.toContain(`<loc>${SITE_URL}${privatePath}</loc>`)
    }
  })

  it('chat API enforces input length validation and responds cleanly to greetings', async () => {
    const longReq = new NextRequest('https://www.gaukrishna.in/api/chat', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-forwarded-for': '10.0.0.1' },
      body: JSON.stringify({ message: 'a'.repeat(501) }),
    })
    const longRes = await postChat(longReq)
    expect(longRes.status).toBe(400)

    const okReq = new NextRequest('https://www.gaukrishna.in/api/chat', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-forwarded-for': '10.0.0.2' },
      body: JSON.stringify({ message: 'namaste' }),
    })
    const okRes = await postChat(okReq)
    expect(okRes.status).toBe(200)
    const data = await okRes.json()
    expect(data.reply).toContain('Gau Krishna')
  })
})
