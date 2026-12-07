import { z } from 'zod';

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  DATABASE_URL: z.string().min(1).default('./data/app.db'),
  WEB_ORIGIN: z
    .string()
    .default('http://localhost:3000')
    .refine(
      (v) => URL.canParse(v) && new URL(v).origin === v,
      'must be an origin like http://localhost:3000',
    ),
  UPLOAD_DIR: z.string().min(1).default('./data/uploads'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
});

export type Config = z.infer<typeof schema>;

/** Reads settings from env vars (12-factor) and refuses to start if any is invalid. */
export function loadConfig(env: NodeJS.ProcessEnv): Config {
  const r = schema.safeParse(env);
  if (!r.success) {
    const keys = r.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
    throw new Error(`Invalid configuration: ${keys}`);
  }
  return r.data;
}
