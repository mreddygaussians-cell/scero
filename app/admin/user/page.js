'use client'

import { PortalRouteWrapper } from '@/components/scero/admin/AdminShell'
import { UserPortal } from '@/components/scero/admin/UserPortal'

export default function UserPortalPage() {
  return (
    <PortalRouteWrapper
      requiredRole="user"
      portalName="Workspace"
      portalSubtitle="Team Member Workspace — access granted Scero modules, complete tasks, submit compliance evidence & finish trainings."
    >
      {({ auth, api, onLogout, onOpenOS }) => (
        <UserPortal auth={auth} api={api} onLogout={onLogout} onOpenOS={onOpenOS} />
      )}
    </PortalRouteWrapper>
  )
}
