'use client'

import { PortalRouteWrapper } from '@/components/scero/admin/AdminShell'
import { ProductAdminPortal } from '@/components/scero/admin/ProductAdminPortal'

export default function SceroHQPage() {
  return (
    <PortalRouteWrapper
      requiredRole="platform_admin"
      portalName="HQ"
      portalSubtitle="Product-side Control Plane — provision client organizations, allot Super Admins, manage purchased modules & SaaS billing."
    >
      {({ auth, api, onLogout }) => (
        <ProductAdminPortal auth={auth} api={api} onLogout={onLogout} />
      )}
    </PortalRouteWrapper>
  )
}
