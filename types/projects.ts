export type ProjectRole = "owner" | "admin" | "editor" | "viewer";
export type OrganizationRole = "owner" | "admin" | "member";

export interface Project {
  _id: string;
  name: string;
  description?: string;
  repoUrl?: string;
  ownerId?: string;
  orgId?: string;
  createdAt: number;
  updatedAt: number;
  role?: ProjectRole;
}

export interface ProjectMember {
  memberId: string;
  userId: string;
  role: ProjectRole;
  email?: string | null;
  name?: string | null;
  createdAt: number;
}

export interface Organization {
  _id: string;
  name: string;
  ownerId: string;
  createdAt: number;
  updatedAt: number;
  role?: OrganizationRole;
}

export interface OrganizationMember {
  memberId: string;
  userId: string;
  role: OrganizationRole;
  email?: string | null;
  name?: string | null;
  createdAt: number;
}
