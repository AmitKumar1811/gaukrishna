import { Footer } from '@/components/footer'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { cache } from 'react'

export const dynamic = 'force-dynamic'

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.gaukrishna.in').replace(/\/$/, '')

type Blog = {
    _id?: string
    title?: string
    slug?: string
    content?: string
    excerpt?: string
    metaDescription?: string
    image?: string
    author?: string
    createdAt?: string
    updatedAt?: string
}

function toPlainText(html?: string) {
    if (!html) return ''
    return html
        .replace(/<[^>]*>/g, ' ')
        .replace(/&nbsp;|&#160;/gi, ' ')
        .replace(/&amp;/gi, '&')
        .replace(/&quot;/gi, '"')
        .replace(/&#39;|&apos;/gi, "'")
        .replace(/\s+/g, ' ')
        .trim()
}

const getBlog = cache(async (slug: string): Promise<Blog | null> => {
    try {
        const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'https://backend-gau.onrender.com/api/v1'
        const res = await fetch(`${baseUrl}/blogs/${slug}`, { cache: 'no-store' })
        if (!res.ok) return null
        return res.json()
    } catch (error) {
        console.error('Failed to fetch blog:', error)
        return null
    }
})

async function getBlogs(): Promise<Blog[]> {
    try {
        const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'https://backend-gau.onrender.com/api/v1'
        const res = await fetch(`${baseUrl}/blogs?limit=12`, { cache: 'no-store' })
        if (!res.ok) return []
        const data = await res.json()
        return Array.isArray(data?.data) ? data.data : []
    } catch (error) {
        console.error('Failed to fetch related blogs:', error)
        return []
    }
}

function blogHref(blog: Blog) {
    return `/blogs/${blog.slug || blog._id}`
}

function normalizeRichHtml(html: string) {
    return html
        .replace(/(&nbsp;|&#160;|&#x0*a0;|\u00a0)+/gi, ' ')
        .replace(/word-break\s*:\s*[^;"']+;?/gi, '')
}

type BlogFaq = { question: string; answer: string }

function getContextualBlogExtras(slug: string): {
    summaryBox?: { heading: string; text: string }
    faqs: BlogFaq[]
    relatedProducts: { name: string; href: string; badge: string }[]
} {
    const s = slug.toLowerCase()
    if (s.includes('coconut-oil')) {
        return {
            faqs: [
                {
                    question: 'Is coconut oil good for the face?',
                    answer: 'Yes, pure wood-pressed virgin coconut oil deeply moisturizes dry skin, helps repair the natural skin barrier, and adds overnight glow when applied sparingly on damp skin. Acne-prone or very oily skin types should patch-test first.',
                },
                {
                    question: 'How should I apply virgin coconut oil on my face at night?',
                    answer: 'Warm 2–3 drops between clean palms and press gently onto damp cleansed face before sleep, focusing on dry cheeks and fine lines.',
                },
            ],
            relatedProducts: [
                { name: 'Ram Rasoi A2 Desi Cow Bilona Ghee', href: '/products/shree-ram-rasoi-desi-cow-bilona-ghee', badge: 'A2 Bilona' },
                { name: 'Ram Rasoi Chyawanprash (1 Kg)', href: '/products/shahi-desi-chyawanprash-1kg', badge: 'Immunity' },
            ],
        }
    }
    if (s.includes('lumpy-virus')) {
        return {
            summaryBox: {
                heading: 'लम्पी बीमारी (Lumpy Virus) में गाय को क्या खिलाना चाहिए? (संक्षिप्त गाइड)',
                text: 'लम्पी वायरस से पीड़ित गाय को हल्का व सुपाच्य हरा चारा, गुनगुना पानी, हल्दी + गुड़ + काली मिर्च व गिलोय का काढ़ा, तथा प्रतिरोधक क्षमता बढ़ाने वाला पौष्टिक आहार देना चाहिए। तेज़ बुखार या गंभीर घाव होने पर तुरंत पशु चिकित्सक से परामर्श लें।',
            },
            faqs: [
                {
                    question: 'लम्पी बीमारी में गाय को क्या खिलाना चाहिए?',
                    answer: 'लम्पी से प्रभावित गाय को नरम सुपाच्य चारा, दलिया, गुड़-हल्दी का पौष्टिक मिश्रण, गिलोय का काढ़ा और स्वच्छ गुनगुना पानी देना चाहिए ताकि शरीर में ऊर्जा और रोग प्रतिरोधक क्षमता बनी रहे।',
                },
                {
                    question: 'लम्पी वायरस में देसी गाय के घावों की देखभाल कैसे करें?',
                    answer: 'नीम की पत्तियों के गुनगुने पानी से घावों को हल्के हाथों से साफ करें, मक्खियों से बचाव रखें और पशु चिकित्सक द्वारा बताई दवा लगाएँ।',
                },
            ],
            relatedProducts: [
                { name: 'Desi Cow Bilona Ghee', href: '/products/shree-ram-rasoi-desi-cow-bilona-ghee', badge: 'Pure Desi Cow' },
                { name: 'Panchgavya Dhoop Cones', href: '/products/ayurvedic-guggal-and-loban-dhoop-cones', badge: 'Cow-Based' },
            ],
        }
    }
    if (s.includes('ghee')) {
        return {
            faqs: [
                {
                    question: 'What is the difference between A2 Bilona Ghee and regular ghee?',
                    answer: 'A2 Bilona Ghee is churned slowly from cultured curd (dahi) of native Gir/Sahiwal cows rather than industrial cream, retaining natural CLA, butyric acid, and fat-soluble vitamins.',
                },
                {
                    question: 'How much A2 Gir Cow Bilona Ghee should I consume daily?',
                    answer: '1 to 2 teaspoons daily with warm milk, dal, or rotis supports healthy digestion, joint lubrication, and sustained energy.',
                },
            ],
            relatedProducts: [
                { name: 'Shree Ram Rasoi Desi Cow Bilona Ghee', href: '/products/shree-ram-rasoi-desi-cow-bilona-ghee', badge: 'Popular' },
                { name: 'Pure Desi Cow Ghee - 5 Liter', href: '/products/organic-brahmi-ghee', badge: 'Family Pack' },
            ],
        }
    }
    if (s.includes('chyawanprash')) {
        return {
            faqs: [
                {
                    question: 'What are the key ingredients in Ram Rasoi Kesar Yukt Chyawanprash?',
                    answer: 'It combines fresh forest Amla, pure A2 Desi Cow Bilona Ghee, Kashmiri Kesar (Saffron), Ashwagandha, Shatavari, Giloy, Pippali, and 40+ traditional Ayurvedic herbs.',
                },
                {
                    question: 'What is the price of Ram Rasoi Chyawanprash 1kg?',
                    answer: 'Ram Rasoi Desi Chyawanprash 1kg starts at ₹1,000 and Kesar Yukt 1kg is ₹1,200 directly from Gau Krishna with free shipping on orders ₹500+.',
                },
            ],
            relatedProducts: [
                { name: 'Ram Rasoi Chyawanprash - 1kg', href: '/products/shahi-desi-chyawanprash-1kg', badge: '₹1,000' },
                { name: 'Ram Rasoi Kesar Yukt Chyawanprash - 1 Kg', href: '/products/gau-krishna-special-chyawanprash-with-saffron-kesar-yukt-1-kg', badge: 'Kesar Yukt' },
            ],
        }
    }
    return {
        faqs: [],
        relatedProducts: [
            { name: 'Ram Rasoi Chyawanprash (1kg)', href: '/products/shahi-desi-chyawanprash-1kg', badge: 'Best Seller' },
            { name: 'Desi Cow Bilona Ghee', href: '/products/shree-ram-rasoi-desi-cow-bilona-ghee', badge: 'A2 Bilona' },
        ],
    }
}

function formatDate(date?: string) {
    return date
        ? new Date(date).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
        : 'Recent'
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
    const { slug } = await params
    const blog = await getBlog(slug)
    const title = blog?.title ? `${blog.title} - Gau Krishna` : 'Blog - Gau Krishna'
    const plainContent = toPlainText(blog?.metaDescription || blog?.excerpt || blog?.content)
    const description = plainContent
        ? `${plainContent.slice(0, 157)}${plainContent.length > 157 ? '...' : ''}`
        : (blog?.title || 'Read the latest Ayurvedic & Gau Seva insights from Gau Krishna.')
    const ogImage = blog?.image || '/images/a2-ghee.webp'
    const canonicalSlug = blog?.slug || slug

    const canonicalUrl = `${SITE_URL}/blogs/${canonicalSlug}`

    return {
        title,
        description,
        alternates: {
            canonical: canonicalUrl,
        },
        openGraph: {
            title,
            description,
            type: 'article',
            ...(blog?.createdAt ? { publishedTime: blog.createdAt } : {}),
            ...(blog?.author ? { authors: [blog.author] } : {}),
            images: [
                {
                    url: ogImage,
                    alt: blog?.title || 'Gau Krishna Blog',
                },
            ],
        },
        twitter: {
            card: 'summary_large_image',
            title,
            description,
            images: [ogImage],
        },
    }
}

export default async function BlogDetailPage({ params }: { params: Promise<{ slug: string }> }) {
    const { slug } = await params
    const [blog, blogs] = await Promise.all([getBlog(slug), getBlogs()])
    if (!blog) notFound()

    const otherBlogs = blogs
        .filter((item) => (item.slug || item._id) !== (blog.slug || blog._id))
        .slice(0, 6)

    const plainSummary = toPlainText(blog.metaDescription || blog.excerpt || blog.content)
    const canonicalSlug = blog.slug || blog._id || slug
    const canonicalUrl = `${SITE_URL}/blogs/${canonicalSlug}`
    const imageUrl = blog.image || `${SITE_URL}/images/a2-ghee.webp`
    const extras = getContextualBlogExtras(String(canonicalSlug))

    const blogPostingSchema = {
        '@context': 'https://schema.org',
        '@type': 'BlogPosting',
        headline: blog.title || 'Gau Krishna Blog',
        description: plainSummary ? plainSummary.slice(0, 160) : (blog.title || ''),
        image: [imageUrl],
        mainEntityOfPage: {
            '@type': 'WebPage',
            '@id': canonicalUrl,
        },
        ...(blog.createdAt ? { datePublished: blog.createdAt } : {}),
        ...(blog.updatedAt || blog.createdAt ? { dateModified: blog.updatedAt || blog.createdAt } : {}),
        author: {
            '@type': 'Person',
            name: blog.author || 'Gau Krishna',
        },
        publisher: {
            '@type': 'Organization',
            name: 'Gau Krishna (Shree Ram Rasoi Enterprises)',
            logo: {
                '@type': 'ImageObject',
                url: `${SITE_URL}/logo1.png`,
            },
        },
    }

    const breadcrumbSchema = {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
            { '@type': 'ListItem', position: 2, name: 'Blog', item: `${SITE_URL}/blogs` },
            { '@type': 'ListItem', position: 3, name: blog.title || 'Article', item: canonicalUrl },
        ],
    }

    const faqSchema = extras.faqs.length > 0
        ? {
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            mainEntity: extras.faqs.map((faq) => ({
                '@type': 'Question',
                name: faq.question,
                acceptedAnswer: { '@type': 'Answer', text: faq.answer },
            })),
        }
        : null

    return (
        <div className="min-h-screen flex flex-col bg-background">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(blogPostingSchema) }}
            />
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
            />
            {faqSchema && (
                <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
                />
            )}
            <main className="flex-1">
                <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-16 lg:px-8">
                    <Link href="/blogs" className="mb-8 inline-flex text-sm font-semibold text-[#1a5f48] hover:underline">
                        &larr; Back to blogs
                    </Link>

                    <div className="grid min-w-0 gap-10 lg:grid-cols-[minmax(0,1fr)_320px] xl:gap-14">
                        <article className="min-w-0 overflow-hidden">
                            <p className="mb-3 text-sm text-gray-500">
                                {formatDate(blog.createdAt)}{blog.author ? ` · ${blog.author}` : ''}
                            </p>
                            <h1 className="mb-8 max-w-full break-words font-serif text-3xl font-bold leading-tight text-[#1a5f48] sm:text-4xl lg:text-5xl">
                                {blog.title}
                            </h1>
                            {blog.image && (
                                <img
                                    src={blog.image}
                                    alt={blog.title ? `${blog.title} - Gau Krishna` : 'Gau Krishna Blog'}
                                    loading="eager"
                                    decoding="async"
                                    className="mb-10 h-auto max-h-[560px] w-full rounded-2xl bg-gray-50 object-contain object-center shadow-sm"
                                />
                            )}
                            {extras.summaryBox && (
                                <div className="mb-8 rounded-2xl border border-[#1a5f48]/20 bg-[#f6f9f7] p-5">
                                    <h2 className="text-lg font-bold text-[#1a5f48] mb-2">{extras.summaryBox.heading}</h2>
                                    <p className="text-sm sm:text-base text-gray-700 leading-relaxed">{extras.summaryBox.text}</p>
                                </div>
                            )}
                            <div
                                className="prose prose-lg max-w-full overflow-hidden whitespace-normal break-normal [word-break:normal] [overflow-wrap:break-word] text-gray-700 leading-relaxed [&_*]:max-w-full [&_*]:whitespace-normal [&_*]:![word-break:normal] [&_*]:[overflow-wrap:break-word] [&_img]:h-auto"
                                dangerouslySetInnerHTML={{ __html: normalizeRichHtml(blog.content || '') }}
                            />

                            {extras.faqs.length > 0 && (
                                <section className="mt-10 rounded-2xl border border-gray-200 bg-white p-6">
                                    <h2 className="font-serif text-2xl font-bold text-[#1a5f48] mb-4">Frequently Asked Questions</h2>
                                    <div className="space-y-4">
                                        {extras.faqs.map((faq, idx) => (
                                            <div key={idx} className="border-b border-gray-100 pb-4 last:border-0 last:pb-0">
                                                <h3 className="font-semibold text-gray-900 mb-1.5">{faq.question}</h3>
                                                <p className="text-sm sm:text-base text-gray-600 leading-relaxed">{faq.answer}</p>
                                            </div>
                                        ))}
                                    </div>
                                </section>
                            )}

                            <section className="mt-10 rounded-2xl border border-[#1a5f48]/20 bg-[#f6f9f7] p-6">
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
                                    <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#1a5f48]">
                                        Shop Pure Gau Krishna Essentials
                                    </h2>
                                    <Link href="/products" className="text-sm font-semibold text-[#1a5f48] hover:underline">
                                        View all products &rarr;
                                    </Link>
                                </div>
                                <div className="grid sm:grid-cols-2 gap-3">
                                    {extras.relatedProducts.map((item) => (
                                        <Link
                                            key={item.href}
                                            href={item.href}
                                            className="flex items-center justify-between gap-3 rounded-xl bg-white border border-gray-200 p-4 hover:border-[#1a5f48] transition-colors"
                                        >
                                            <div>
                                                <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#dcf0e8] text-[#1a5f48] mb-1">
                                                    {item.badge}
                                                </span>
                                                <p className="font-semibold text-sm text-gray-900">{item.name}</p>
                                            </div>
                                            <span className="text-xs font-bold text-[#1a5f48] shrink-0">Shop &rarr;</span>
                                        </Link>
                                    ))}
                                </div>
                            </section>
                        </article>

                        {otherBlogs.length > 0 && (
                            <aside className="min-w-0 lg:order-none">
                                <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm lg:sticky lg:top-32">
                                    <div className="mb-5 flex items-center justify-between border-b border-gray-100 pb-4">
                                        <h2 className="font-serif text-2xl font-bold text-[#1a5f48]">Other Blogs</h2>
                                        <Link href="/blogs" className="text-xs font-semibold text-[#1a5f48] hover:underline">
                                            View all
                                        </Link>
                                    </div>
                                    <div className="space-y-5">
                                        {otherBlogs.slice(0, 5).map((item) => (
                                            <Link key={item._id || item.slug} href={blogHref(item)} className="group flex min-w-0 gap-3">
                                                <div className="h-20 w-24 shrink-0 overflow-hidden rounded-lg bg-gray-100">
                                                    {item.image ? (
                                                        <img src={item.image} alt={item.title ? `${item.title} - Gau Krishna` : 'Gau Krishna Blog'} loading="lazy" decoding="async" className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" />
                                                    ) : (
                                                        <div className="flex h-full items-center justify-center text-xs text-gray-400">No image</div>
                                                    )}
                                                </div>
                                                <div className="min-w-0">
                                                    <h3 className="line-clamp-2 break-words text-sm font-bold leading-snug text-gray-900 group-hover:text-[#1a5f48]">
                                                        {item.title}
                                                    </h3>
                                                    <p className="mt-2 text-xs text-gray-500">{formatDate(item.createdAt)}</p>
                                                </div>
                                            </Link>
                                        ))}
                                    </div>
                                </div>
                            </aside>
                        )}
                    </div>

                    {otherBlogs.length > 0 && (
                        <section className="mt-16 border-t border-gray-200 pt-10">
                            <div className="mb-7 flex items-end justify-between gap-4">
                                <div>
                                    <p className="mb-1 text-sm font-semibold uppercase tracking-wider text-[#1a5f48]">Keep reading</p>
                                    <h2 className="font-serif text-3xl font-bold text-gray-900">Related Posts</h2>
                                </div>
                                <Link href="/blogs" className="text-sm font-semibold text-[#1a5f48] hover:underline">All blogs &rarr;</Link>
                            </div>
                            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                                {otherBlogs.slice(0, 3).map((item) => (
                                    <Link key={item._id || item.slug} href={blogHref(item)} className="group overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition-shadow hover:shadow-md">
                                        <div className="h-48 overflow-hidden bg-gray-100">
                                            {item.image ? (
                                                <img src={item.image} alt={item.title ? `${item.title} - Gau Krishna` : 'Gau Krishna Blog'} loading="lazy" decoding="async" className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" />
                                            ) : (
                                                <div className="flex h-full items-center justify-center text-sm text-gray-400">No image</div>
                                            )}
                                        </div>
                                        <div className="p-5">
                                            <p className="mb-2 text-xs text-gray-500">{formatDate(item.createdAt)}</p>
                                            <h3 className="line-clamp-2 break-words text-lg font-bold leading-snug text-gray-900 group-hover:text-[#1a5f48]">{item.title}</h3>
                                        </div>
                                    </Link>
                                ))}
                            </div>
                        </section>
                    )}
                </div>
            </main>
            <Footer />
        </div>
    )
}
