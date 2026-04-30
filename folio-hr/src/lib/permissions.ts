import type { SessionUser, Role } from '@/types'

type Resource =
  | 'people:create'
  | 'people:edit_all'
  | 'people:view_hr_fields'
  | 'onboarding:manage'
  | 'attendance:view_team'
  | 'settings:access'
  | 'announcements:create'

const ROLE_PERMISSIONS: Record<Role, Resource[]> = {
  ADMIN: [
    'people:create',
    'people:edit_all',
    'people:view_hr_fields',
    'onboarding:manage',
    'attendance:view_team',
    'settings:access',
    'announcements:create',
  ],
  HR: [
    'people:create',
    'people:edit_all',
    'people:view_hr_fields',
    'onboarding:manage',
    'attendance:view_team',
    'settings:access',
    'announcements:create',
  ],
  MANAGER: [
    'onboarding:manage',
    'attendance:view_team',
  ],
  EMPLOYEE: [],
}

export function canAccess(user: SessionUser | null, resource: Resource): boolean {
  if (!user) return false
  return ROLE_PERMISSIONS[user.role]?.includes(resource) ?? false
}

export function requireRole(user: SessionUser | null, roles: Role[]): boolean {
  if (!user) return false
  return roles.includes(user.role)
}

export function isAdminOrHR(user: SessionUser | null): boolean {
  return requireRole(user, ['ADMIN', 'HR'])
}

export function isManager(user: SessionUser | null): boolean {
  return requireRole(user, ['ADMIN', 'HR', 'MANAGER'])
}
