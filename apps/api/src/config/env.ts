import { z } from 'zod';

// The environment, validated once at start (docs/backend/conventions.md §8). An invalid value is
// named with its rule, never shown: a variable may hold a secret.

const VARIABLE_RULES = {
  NODE_ENV: 'must be development, test, or production',
  PORT: 'must be a port number from 1 to 65535',
  HOST: 'must be a host name or an IP address, such as 127.0.0.1',
  DATABASE_URL: 'must be a postgres:// or postgresql:// URL',
} as const;

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3400),
  // The local server listens on this machine's loopback only, unless told otherwise.
  HOST: z
    .string()
    .regex(/^[\w.:-]+$/)
    .default('127.0.0.1'),
  DATABASE_URL: z.string().regex(/^postgres(?:ql)?:\/\/\S+$/),
});

export type Env = z.infer<typeof envSchema>;

const isVariable = (name: PropertyKey | undefined): name is keyof typeof VARIABLE_RULES =>
  typeof name === 'string' && name in VARIABLE_RULES;

/** The environment from `source`, or an error that names each invalid variable and its rule. */
export function loadEnv(source: Record<string, string | undefined> = process.env): Env {
  const result = envSchema.safeParse(source);
  if (result.success) return result.data;

  const names = new Set(result.error.issues.map((issue) => issue.path[0]).filter(isVariable));
  throw new Error(
    [
      'The environment is invalid:',
      ...[...names].map((name) => `  ${name} ${VARIABLE_RULES[name]}`),
      "Set each variable in apps/api/.env locally, or in the host's environment settings online (docs/development/setup.md).",
    ].join('\n'),
  );
}
