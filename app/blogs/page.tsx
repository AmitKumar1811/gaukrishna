import { Footer } from '@/components/footer'
import type { Metadata } from 'next'
import Link from 'next/link'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
    title: 'Blog - Gau Krishna | Ayurveda, A2 Ghee & Cow Care Insights',
    description:
        'Read the latest updates, wellness tips, Bilona A2 ghee benefits, and Ayurvedic insights from Gau Krishna & Ram Rasoi.',
    keywords: [
        'Gau Krishna Blog',
        'Ram Rasoi Blog',
        'A2 Bilona Ghee Benefits',
        'Ayurvedic Wellness',
        'Chyawanprash Benefits',
        'Desi Cow Care',
    ],
    alternates: {
        canonical: '/blogs',
    },
    openGraph: {
        title: 'Blog - Gau Krishna | Ayurveda & A2 Ghee Insights',
        description:
            'Wellness tips, Bilona A2 ghee benefits, and Ayurvedic insights from Gau Krishna & Ram Rasoi.',
        type: 'website',
        images: [
            {
                url: '/images/a2-ghee.webp',
                alt: 'Gau Krishna Ayurvedic Blog',
            },
        ],
    },
    twitter: {
        card: 'summary_large_image',
        title: 'Blog - Gau Krishna',
        description:
            'Read the latest wellness tips, Bilona A2 ghee benefits, and Ayurvedic insights from Gau Krishna.',
        images: ['/images/a2-ghee.webp'],
    },
}

async function getBlogs() {
    try {
        const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'https://backend-gau.onrender.com/api/v1'
        const res = await fetch(`${baseUrl}/blogs?limit=50`, { cache: 'no-store' })
        if (!res.ok) {
            return []
        }
        const data = await res.json()
        return data?.data || []
    } catch (error) {
        console.error('Failed to fetch blogs:', error)
        return []
    }
}

function getPlainText(html: unknown) {
    if (typeof html !== 'string') return ''

    let text = html
    for (let pass = 0; pass < 2; pass += 1) {
        text = text
            .replace(/&nbsp;|&#160;|&#x0*a0;/gi, ' ')
            .replace(/&amp;/gi, '&')
            .replace(/&quot;/gi, '"')
            .replace(/&#39;|&apos;/gi, "'")
            .replace(/&lt;/gi, '<')
            .replace(/&gt;/gi, '>')
            .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
            .replace(/&#x([\da-f]+);/gi, (_, code) => String.fromCodePoint(Number.parseInt(code, 16)))
    }

    return text
        .replace(/<[^>]*>/g, ' ')
        .replace(/\u00a0/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
}

export default async function BlogsPage() {
    const blogs = await getBlogs()

    const blogListSchema = {
        '@context': 'https://schema.org',
        '@type': 'Blog',
        name: 'Gau Krishna Blog',
        description: 'Ayurvedic wellness, Bilona A2 Ghee, and Gau Seva articles from Gau Krishna.',
        blogPost: blogs.slice(0, 20).map((blog: any) => ({
            '@type': 'BlogPosting',
            headline: blog.title,
            url: `/blogs/${blog.slug || blog._id}`,
            ...(blog.image ? { image: blog.image } : {}),
            ...(blog.createdAt ? { datePublished: blog.createdAt } : {}),
            ...(blog.author ? { author: { '@type': 'Person', name: blog.author } } : {}),
        })),
    }

    return (
        <div className="min-h-screen flex flex-col bg-background">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(blogListSchema) }}
            />
            <main className="flex-1">
                <div className="mx-auto max-w-7xl px-4 py-16">
                    <h1 className="text-4xl font-bold font-serif text-[#1a5f48] mb-12 text-center">Our Blog</h1>

                    {blogs.length === 0 ? (
                        <div className="text-center text-gray-500 py-12">
                            <p>No blogs available at the moment. Please check back later!</p>
                        </div>
                    ) : (
                        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                            {blogs.map((blog: any) => {
                                const description = getPlainText(blog.content)
                                const excerpt = description.slice(0, 150)

                                return (
                                    <div key={blog._id || blog.id} className="border rounded-lg overflow-hidden shadow-sm hover:shadow-md transition-shadow bg-white flex flex-col">
                                        <Link href={`/blogs/${blog.slug || blog._id}`} className="h-48 bg-gray-200 relative block">
                                            {blog.image ? (
                                                <img
                                                    src={blog.image}
                                                    alt={blog.title ? `${blog.title} - Gau Krishna` : 'Gau Krishna Blog'}
                                                    loading="lazy"
                                                    decoding="async"
                                                    className="w-full h-full object-cover"
                                                />
                                            ) : (
                                                <div className="w-full h-full flex items-center justify-center text-gray-500 bg-[#f8faf7]">
                                                    No Image
                                                </div>
                                            )}
                                        </Link>
                                        <div className="p-6 flex flex-col flex-grow">
                                            <p className="text-sm text-gray-500 mb-2">
                                                {blog.createdAt ? new Date(blog.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : 'Recent'}
                                            </p>
                                            <Link href={`/blogs/${blog.slug || blog._id}`} className="hover:text-[#1a5f48] transition-colors">
                                                <h3 className="text-xl font-bold text-gray-900 mb-2">{blog.title}</h3>
                                            </Link>
                                            <p className="text-gray-600 mb-4 line-clamp-3 text-sm leading-relaxed break-words flex-grow">
                                                {excerpt}{description.length > excerpt.length ? '…' : ''}
                                            </p>
                                            <Link href={`/blogs/${blog.slug || blog._id}`} className="text-[#1a5f48] font-semibold hover:underline mt-auto inline-block">
                                                Read More &rarr;
                                            </Link>
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                    )}
                </div>
            </main>
            <Footer />
        </div>
    )
}
