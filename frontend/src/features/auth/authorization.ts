import { RoleKey } from "./roles";

export type AuthorizationSubject = {
  roles: Array<{ role: { key: string } }>;
};

export function hasRole(subject: AuthorizationSubject, role: RoleKey): boolean {
  return subject.roles.some(({ role: assignedRole }) => assignedRole.key === role);
}

export function hasAnyRole(subject: AuthorizationSubject, allowedRoles: readonly RoleKey[]): boolean {
  return allowedRoles.some((role) => hasRole(subject, role));
}
