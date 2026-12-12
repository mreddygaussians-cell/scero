'use client'

import { PortalRouteWrapper } from '@/components/scero/admin/AdminShell'
import { OrgSuperAdminPortal } from '@/components/scero/admin/OrgSuperAdminPortal'

export default function OrgSuperAdminPage() {
  return (
    <PortalRouteWrapper
      requiredRole="org_superadmin"
      portalName="Org Admin"
      portalSubtitle="Client Super Admin Portal — configure Manager Groups, module permissions, access approvals, tasks & billing."
    >
      {({ auth, api, onLogout, onOpenOS }) => (
        <OrgSuperAdminPortal auth={auth} api={api} onLogout={onLogout} onOpenOS={onOpenOS} />
      )}
    </PortalRouteWrapper>
  )
}
