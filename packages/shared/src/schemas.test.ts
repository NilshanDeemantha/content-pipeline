import { describe, expect, it } from 'vitest';
import {
  actionBodySchema,
  assetKind,
  changePasswordSchema,
  createUserSchema,
  createItemSchema,
  editItemSchema,
  loginSchema,
  pagedQuerySchema,
} from './index';

describe('schemas', () => {
  it('editItemSchema rejects status', () => {
    expect(editItemSchema.safeParse({ expectedVersion: 1, status: 'published' }).success).toBe(
      false,
    );
  });
  it('editItemSchema rejects javascript: urls and accepts https', () => {
    expect(
      editItemSchema.safeParse({ expectedVersion: 1, assetUrls: ['javascript:alert(1)'] }).success,
    ).toBe(false);
    expect(
      editItemSchema.safeParse({ expectedVersion: 1, assetUrls: ['https://cdn.x/a.png'] }).success,
    ).toBe(true);
  });
  it('assetUrl accepts an uploaded file path but not other local paths', () => {
    const ok = (assetUrl: string) =>
      editItemSchema.safeParse({ expectedVersion: 1, assetUrls: [assetUrl] }).success;
    expect(ok('/api/v1/uploads/0f8e2c4a-1b2c-4d5e-8f90-123456789abc.mp4')).toBe(true);
    expect(ok('/api/v1/uploads/../../etc/passwd')).toBe(false);
    expect(ok('/api/v1/uploads/0f8e2c4a-1b2c-4d5e-8f90-123456789abc.svg')).toBe(false);
    expect(ok('/board')).toBe(false);
  });
  it('assetKind picks image or video from the extension', () => {
    expect(assetKind('https://cdn.x/a.PNG?w=2')).toBe('image');
    expect(assetKind('/api/v1/uploads/x.webm')).toBe('video');
    expect(assetKind('https://figma.com/file/abc')).toBe(null);
  });
  it("accepts the brief's single assetUrl as a one-file list", () => {
    const base = { title: 'Summer', assetUrl: 'https://cdn.x/a.png' };
    expect(createItemSchema.parse(base)).toEqual({
      title: 'Summer',
      description: '',
      assetUrls: ['https://cdn.x/a.png'],
    });
    expect(
      createItemSchema.safeParse({ ...base, assetUrls: ['https://cdn.x/b.png'] }).success,
    ).toBe(false);
    expect(createItemSchema.safeParse({ title: 'Summer' }).success).toBe(false);
    expect(editItemSchema.parse({ expectedVersion: 1, assetUrl: 'https://cdn.x/a.png' })).toEqual({
      expectedVersion: 1,
      assetUrls: ['https://cdn.x/a.png'],
    });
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
  it('pagedQuerySchema rejects pageSize 1000 and deleted, and applies defaults', () => {
    expect(pagedQuerySchema.safeParse({ status: 'published', pageSize: '1000' }).success).toBe(
      false,
    );
    expect(pagedQuerySchema.safeParse({ status: 'deleted' }).success).toBe(false);
    expect(pagedQuerySchema.parse({ status: 'in_review', authorId: '3' })).toMatchObject({
      status: 'in_review',
      authorId: 3,
    });
    expect(pagedQuerySchema.parse({ status: 'published' })).toEqual({
      status: 'published',
      page: 1,
      pageSize: 12,
    });
  });
});
