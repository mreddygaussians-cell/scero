'use client'

import { PortalRouteWrapper } from '@/components/scero/admin/AdminShell'
import { ManagerPortal } from '@/components/scero/admin/ManagerPortal'

export default function ManagerPortalPage() {
  return (
    <PortalRouteWrapper
      requiredRole="manager"
      portalName="Manager"
      portalSubtitle="Team Manager Portal — manage team members, grant group module access, assign tasks & request modules from Super Admin."
    >
      {({ auth, api, onLogout, onOpenOS }) => (
        <ManagerPortal auth={auth} api={api} onLogout={onLogout} onOpenOS={onOpenOS} />
      )}
    </PortalRouteWrapper>
  )
}
