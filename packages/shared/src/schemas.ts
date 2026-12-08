import { z } from 'zod';
import { ACTIONS, ACTIVE_STATUSES } from './enums';
import { MAX_ASSETS, UPLOADED_ASSET } from './assets';

const email = z.string().trim().toLowerCase().pipe(z.email().max(254));

const title = z.string().trim().min(3).max(120);
const description = z.string().trim().max(2000);
const assetUrl = z
  .string()
  .trim()
  .max(2048)
  .refine(
    (v) => /^https?:\/\/\S+$/i.test(v) || UPLOADED_ASSET.test(v),
    'Must be an http(s) URL or an uploaded file',
  );
const assetUrls = z
  .array(assetUrl)
  .min(1, 'Add at least one file')
  .max(MAX_ASSETS, `Up to ${MAX_ASSETS} files`);

export const loginSchema = z
  .object({ email, password: z.string().min(1).max(128), remember: z.boolean().default(false) })
  .strict();

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1).max(128),
    newPassword: z.string().min(8).max(128),
    confirmPassword: z.string().max(128),
  })
  .strict()
  .refine((v) => v.newPassword === v.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  })
  .refine((v) => v.newPassword !== v.currentPassword, {
    path: ['newPassword'],
    message: 'New password must differ from the current one',
  });

export const createUserSchema = z
  .object({
    name: z.string().trim().min(1).max(80),
    email,
    role: z.enum(['creator', 'reviewer']),
  })
  .strict();

// The brief's single `assetUrl` is accepted too and becomes a one-file list; send one or the other.
const oneOrList = <T extends { assetUrl?: string; assetUrls?: string[] }>(v: T) =>
  !(v.assetUrl !== undefined && v.assetUrls !== undefined);
const toList = <T extends { assetUrl?: string; assetUrls?: string[] }>({
  assetUrl,
  ...rest
}: T): Omit<T, 'assetUrl'> => ({
  ...rest,
  ...(assetUrl !== undefined && { assetUrls: [assetUrl] }),
});
const bothSent = { path: ['assetUrls'], message: 'Send assetUrl or assetUrls, not both' };

export const createItemSchema = z
  .object({
    title,
    description: description.default(''),
    assetUrl: assetUrl.optional(),
    assetUrls: assetUrls.optional(),
  })
  .strict()
  .refine(oneOrList, bothSent)
  .refine((v) => v.assetUrl !== undefined || v.assetUrls !== undefined, {
    path: ['assetUrls'],
    message: 'Add at least one file',
  })
  .transform((v) => toList(v) as { title: string; description: string; assetUrls: string[] });

export const editItemSchema = z
  .object({
    expectedVersion: z.number().int().min(1),
    title: title.optional(),
    description: description.optional(),
    assetUrl: assetUrl.optional(),
    assetUrls: assetUrls.optional(),
  })
  .strict()
  .refine(oneOrList, bothSent)
  .refine(
    (v) =>
      v.title !== undefined ||
      v.description !== undefined ||
      v.assetUrl !== undefined ||
      v.assetUrls !== undefined,
    {
      message: 'At least one field is required',
    },
  )
  .transform(toList);

const base = { expectedVersion: z.number().int().min(1) };
const reviewerId = z.number().int().min(1);

export const actionBodySchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('submit'), ...base, reviewerId }).strict(),
  z
    .object({
      action: z.literal('approve'),
      ...base,
      comment: z.string().trim().max(1000).optional(),
    })
    .strict(),
  z
    .object({
      action: z.literal('request_changes'),
      ...base,
      comment: z.string().trim().min(1).max(1000),
    })
    .strict(),
  z.object({ action: z.literal('resubmit'), ...base }).strict(),
  z.object({ action: z.literal('withdraw'), ...base }).strict(),
  z.object({ action: z.literal('change_reviewer'), ...base, reviewerId }).strict(),
  z.object({ action: z.literal('publish'), ...base }).strict(),
  z.object({ action: z.literal('delete'), ...base }).strict(),
]);
export type ActionBody = z.infer<typeof actionBodySchema>;
// Compile-time guard: every action in ACTIONS has a body schema.
export const _actionsCovered: readonly ActionBody['action'][] = ACTIONS;

export const batchActionSchema = z
  .object({
    action: z.literal('approve'),
    items: z
      .array(
        z
          .object({ id: z.number().int().min(1), expectedVersion: z.number().int().min(1) })
          .strict(),
      )
      .min(1)
      .max(50)
      .refine((items) => new Set(items.map((i) => i.id)).size === items.length, {
        message: 'Each campaign can appear only once',
      }),
    comment: z.string().trim().max(1000).optional(),
  })
  .strict();

export const activeQuerySchema = z.object({ scope: z.literal('active') }).strict();

/** One page of one status, optionally one author's: the brief's server-side filter. */
export const pagedQuerySchema = z
  .object({
    status: z.enum([...ACTIVE_STATUSES, 'published']),
    authorId: z.coerce.number().int().min(1).optional(),
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce.number().int().min(1).max(50).default(12),
    q: z.string().trim().min(1).max(100).optional(),
  })
  .strict();

export type BatchAction = z.infer<typeof batchActionSchema>;
export type CreateItemInput = z.infer<typeof createItemSchema>;
export type EditItemInput = z.infer<typeof editItemSchema>;
export type CreateUserInput = z.infer<typeof createUserSchema>;
