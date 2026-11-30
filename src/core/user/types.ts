export type UserRole = "VISITOR" | "ADMIN";

export interface SessionUser {
  id: number;
  name: string;
  email: string;
  phone?: string | null;
  default_institution?: string | null;
  role: UserRole;
}

export interface UserProfile {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  default_institution: string | null;
  role: UserRole;
  created_at: string;
}
