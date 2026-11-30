export type UserRoleName =
  | "SUPER_ADMIN"
  | "SCHOOL_PRINCIPAL"
  | "TEACHER"
  | "ADMIN_STAFF"
  | "STUDENT"
  | "PARENT";

export interface SessionUser {
  id: string; // string representation of BigInt
  uuid: string;
  schoolId: string;
  email: string;
  fullName: string;
  avatarUrl?: string | null;
  role: UserRoleName;
  permissions: string[];
  profileId?: string; // studentProfileId or teacherProfileId or parentProfileId
}

export interface PermissionDefinition {
  name: string;
  group: string;
  description: string;
}

export const ROLE_HIERARCHY: Record<UserRoleName, number> = {
  SUPER_ADMIN: 100,
  SCHOOL_PRINCIPAL: 80,
  TEACHER: 50,
  ADMIN_STAFF: 50,
  STUDENT: 20,
  PARENT: 20,
};

export const DEFAULT_ROLE_PERMISSIONS: Record<UserRoleName, string[]> = {
  SUPER_ADMIN: ["*"],
  SCHOOL_PRINCIPAL: [
    "dashboard:view",
    "academics:view_all",
    "facilities:view_all",
    "achievements:view_all",
    "ai_assistant:use",
    "ml_insights:view",
    "knowledge_base:view",
    "reports:generate",
    "audit_logs:view",
  ],
  TEACHER: [
    "dashboard:view",
    "academics:manage_assigned",
    "academics:view_assigned",
    "classes:view_assigned",
    "achievements:view_all",
    "facilities:view_all",
    "facilities:report",
    "ai_assistant:use",
    "knowledge_base:view",
    "reports:generate_class",
  ],
  ADMIN_STAFF: [
    "dashboard:view",
    "facilities:manage",
    "facilities:view_all",
    "facilities:report",
    "students:view_all",
    "teachers:view_all",
    "ai_assistant:use",
    "knowledge_base:manage",
    "reports:generate_ops",
  ],
  STUDENT: [
    "dashboard:view_self",
    "academics:view_self",
    "achievements:view_all",
    "facilities:report",
    "ai_assistant:use_student",
    "knowledge_base:view_public",
  ],
  PARENT: [
    "dashboard:view_children",
    "academics:view_children",
    "achievements:view_all",
    "facilities:report",
    "ai_assistant:use_parent",
    "knowledge_base:view_public",
  ],
};
