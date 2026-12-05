import { describe, expect, it } from 'vitest';
import {
  actionBodySchema,
  changePasswordSchema,
  createUserSchema,
  editItemSchema,
  loginSchema,
  publishedQuerySchema,
} from './index';

describe('schemas', () => {
  it('editItemSchema rejects status', () => {
    expect(editItemSchema.safeParse({ expectedVersion: 1, status: 'published' }).success).toBe(
      false,
    );
  });
  it('editItemSchema rejects javascript: urls and accepts https', () => {
    expect(
      editItemSchema.safeParse({ expectedVersion: 1, assetUrl: 'javascript:alert(1)' }).success,
    ).toBe(false);
    expect(
      editItemSchema.safeParse({ expectedVersion: 1, assetUrl: 'https://cdn.x/a.png' }).success,
    ).toBe(true);
  });
  it('editItemSchema needs at least one field', () => {
    expect(editItemSchema.safeParse({ expectedVersion: 1 }).success).toBe(false);
  });
  it('actionBodySchema requires comment for request_changes and reviewerId for submit', () => {
    expect(
      actionBodySchema.safeParse({ action: 'request_changes', expectedVersion: 1 }).success,
    ).toBe(false);
    expect(actionBodySchema.safeParse({ action: 'submit', expectedVersion: 1 }).success).toBe(
      false,
    );
    expect(
      actionBodySchema.safeParse({ action: 'submit', expectedVersion: 1, reviewerId: 4 }).success,
    ).toBe(true);
    expect(actionBodySchema.safeParse({ action: 'approve', expectedVersion: 1 }).success).toBe(
      true,
    );
    expect(actionBodySchema.safeParse({ action: 'nope', expectedVersion: 1 }).success).toBe(false);
  });
  it('createUserSchema rejects role lead', () => {
    expect(createUserSchema.safeParse({ name: 'A', email: 'a@b.co', role: 'lead' }).success).toBe(
      false,
    );
  });
  it('loginSchema lowercases and trims the email', () => {
    expect(loginSchema.parse({ email: ' Lead@Upview.Local ', password: 'x' }).email).toBe(
      'lead@upview.local',
    );
  });
  it('changePasswordSchema rejects same password and mismatched confirm', () => {
    const base = { currentPassword: 'old-password-1', newPassword: 'new-password-1' };
    expect(
      changePasswordSchema.safeParse({ ...base, confirmPassword: 'other-pass-12' }).success,
    ).toBe(false);
    expect(
      changePasswordSchema.safeParse({
        currentPassword: 'same-password',
        newPassword: 'same-password',
        confirmPassword: 'same-password',
      }).success,
    ).toBe(false);
    expect(
      changePasswordSchema.safeParse({ ...base, confirmPassword: base.newPassword }).success,
    ).toBe(true);
  });
  it('publishedQuerySchema rejects pageSize 1000 and applies defaults', () => {
    expect(publishedQuerySchema.safeParse({ status: 'published', pageSize: '1000' }).success).toBe(
      false,
    );
    expect(publishedQuerySchema.parse({ status: 'published' })).toEqual({
      status: 'published',
      page: 1,
      pageSize: 12,
    });
  });
});
