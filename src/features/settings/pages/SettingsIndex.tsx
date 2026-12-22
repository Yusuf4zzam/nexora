import { Navigate } from 'react-router-dom'
import { can } from '@/domain/permissions'
import { useRole } from '@/hooks/use-permission'

/** `/settings` lands on the first section the user is allowed to see. */
export function SettingsIndex() {
  const role = useRole()
  return <Navigate to={can(role, 'settings.general') ? '/settings/general' : '/settings/profile'} replace />
}
