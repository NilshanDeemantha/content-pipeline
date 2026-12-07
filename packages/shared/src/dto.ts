import type { ActionName, ReasonCode, Role, Status, Verdict } from './enums';

export type AllowedAction = { action: ActionName | 'edit'; allowed: boolean; reason?: ReasonCode };

export type UserRef = { id: number; name: string };

export type UserDto = {
  id: number;
  name: string;
  email: string;
  role: Role;
  mustChangePassword: boolean;
  status: 'must_change_password' | 'active' | 'deactivated';
  createdAt: string;
};

export type AuditDto = {
  id: number;
  type: 'transition' | 'edit' | 'review' | 'assign';
  actor: UserRef;
  fromStatus: Status | null;
  toStatus: Status | null;
  comment: string | null;
  changes: Record<string, { from: string; to: string }> | null;
  /** Concurrency counter: moves on every write. */
  version: number;
  /** Content version the event belongs to (v1, v2...). */
  revision: number;
  createdAt: string;
};

export type ItemDto = {
  id: number;
  code: string;
  title: string;
  description: string;
  /** 1 to 3 files (uploaded paths or links). */
  assetUrls: string[];
  /** The first asset, used as the cover. */
  assetUrl: string;
  status: Status;
  /** Concurrency counter for expectedVersion: moves on every write. */
  version: number;
  /** Content version shown to people: moves only when changed content is submitted. */
  revision: number;
  author: UserRef;
  reviewer: UserRef | null;
  approvals: number;
  changeRequests: number;
  createdAt: string;
  updatedAt: string;
  allowedActions: AllowedAction[];
};

export type ItemDetailDto = ItemDto & {
  reviewers: { id: number; name: string; assigned: boolean; verdict: Verdict | null }[];
  missing: UserRef[];
  audit: AuditDto[];
};

export type Page<T> = {
  data: T[];
  page: { page: number; pageSize: number; total: number; totalPages: number };
};

export type ActiveList = { data: ItemDto[]; truncated: boolean };
