import { SessionUser, UserRoleName, ROLE_HIERARCHY } from "@/types/rbac";

export function hasRole(user: SessionUser | null, requiredRole: UserRoleName | UserRoleName[]): boolean {
  if (!user) return false;
  if (user.role === "SUPER_ADMIN") return true;

  if (Array.isArray(requiredRole)) {
    return requiredRole.includes(user.role);
  }
  return user.role === requiredRole;
}

export function hasPermission(user: SessionUser | null, permission: string): boolean {
  if (!user) return false;
  if (user.role === "SUPER_ADMIN" || user.permissions.includes("*")) return true;
  return user.permissions.includes(permission);
}

export function isRoleAtLeast(user: SessionUser | null, minimumRole: UserRoleName): boolean {
  if (!user) return false;
  const userRank = ROLE_HIERARCHY[user.role] ?? 0;
  const targetRank = ROLE_HIERARCHY[minimumRole] ?? 0;
  return userRank >= targetRank;
}

export function canAccessStudentData(user: SessionUser | null, targetStudentId: string): boolean {
  if (!user) return false;
  if (["SUPER_ADMIN", "SCHOOL_PRINCIPAL"].includes(user.role)) return true;
  if (user.role === "STUDENT" && user.profileId === targetStudentId) return true;
  // Teachers and Parents are verified with relational checks in the query handler
  return false;
}
