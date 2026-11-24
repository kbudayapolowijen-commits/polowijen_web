export type UserRole = "VISITOR" | "ADMIN";

export interface SessionUser {
  id: number;
  name: string;
  email: string;
  phone?: string | null;
  role: UserRole;
}
