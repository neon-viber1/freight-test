export type Role = 'Shipper' | 'Dispatcher'

export const ROLES: readonly Role[] = ['Shipper', 'Dispatcher']

export interface SessionUser {
  username: string
  displayName: string
  role: Role
}
