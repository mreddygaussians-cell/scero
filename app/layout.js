import './globals.css'
import { Providers } from './providers'

const SITE = process.env.NEXT_PUBLIC_BASE_URL || 'https://scero.app'

export const metadata = {
  metadataBase: new URL(SITE),
  title: {
    default: 'scero — The Unified Compliance & Operations OS',
    template: '%s · scero',
  },
  description: 'scero is the enterprise Compliance & Operations OS: automated HR governance, identity & access (IAM), third-party risk (VRM), endpoint hardening and continuous evidence — cross-walked across SOC 2 Type II, ISO 27001:2022 and NIST CSF 2.0 in real time.',
  keywords: ['compliance OS', 'SOC 2', 'ISO 27001', 'NIST CSF', 'GRC platform', 'vendor risk management', 'IAM', 'continuous compliance', 'audit automation', 'security governance', 'scero'],
  authors: [{ name: 'Scero' }],
  creator: 'Scero',
  applicationName: 'scero',
  category: 'technology',
  icons: { icon: '/scero-mark.svg', shortcut: '/scero-mark.svg', apple: '/scero-logo.png' },
  openGraph: {
    type: 'website',
    url: SITE,
    siteName: 'scero',
    title: 'scero — The Unified Compliance & Operations OS',
    description: 'Run compliance as one operating system. 17 unified modules, cross-walked across SOC 2, ISO 27001 and NIST CSF, with continuous evidence and a read-only auditor console.',
    images: [{ url: '/scero-logo.png', width: 512, height: 512, alt: 'scero' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'scero — The Unified Compliance & Operations OS',
    description: 'Run compliance as one operating system — SOC 2, ISO 27001 & NIST CSF, unified.',
    images: ['/scero-logo.png'],
  },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, 'max-image-preview': 'large' } },
  alternates: { canonical: SITE },
}

export const viewport = {
  themeColor: '#ffffff',
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'SoftwareApplication',
            name: 'scero',
            applicationCategory: 'BusinessApplication',
            operatingSystem: 'Web',
            description: 'The Unified Compliance & Operations OS — HR governance, IAM, VRM, endpoint hardening and continuous evidence across SOC 2, ISO 27001 and NIST CSF.',
            offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
            aggregateRating: { '@type': 'AggregateRating', ratingValue: '4.9', ratingCount: '128' },
          }) }}
        />
        <script dangerouslySetInnerHTML={{__html:'window.addEventListener("error",function(e){if(e.error instanceof DOMException&&e.error.name==="DataCloneError"&&e.message&&e.message.includes("PerformanceServerTiming")){e.stopImmediatePropagation();e.preventDefault()}},true);'}} />
      </head>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}