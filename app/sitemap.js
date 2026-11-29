export const dynamic = 'force-static'

const SITE = process.env.NEXT_PUBLIC_BASE_URL || 'https://scero.app'

export default function sitemap() {
  const now = new Date()
  const routes = ['', '#platform', '#modules', '#frameworks', '#security']
  return routes.map((r) => ({
    url: `${SITE}/${r}`,
    lastModified: now,
    changeFrequency: 'weekly',
    priority: r === '' ? 1 : 0.7,
  }))
}
