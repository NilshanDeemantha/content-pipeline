import type { Role } from '@upview/shared';

declare global {
  namespace Express {
    interface Request {
      id: string;
      /** Result of the validate() middleware. */
      valid?: unknown;
      user?: { id: number; role: Role; name: string; email: string; mustChangePassword: boolean };
    }
  }
}
export {};
