import TrustCenterClient from './TrustCenterClient'

export function generateStaticParams() {
  return [{ slug: 'acme' }, { slug: 'scero' }]
}

export default function TrustCenterRoute() {
  return <TrustCenterClient />
}
