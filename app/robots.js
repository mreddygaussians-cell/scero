export const dynamic = 'force-static'

const SITE = process.env.NEXT_PUBLIC_BASE_URL || 'https://scero.app'

export default function robots() {
  return {
    rules: [
      { userAgent: '*', allow: '/', disallow: ['/api/'] },
    ],
    sitemap: `${SITE}/sitemap.xml`,
    host: SITE,
  }
}
