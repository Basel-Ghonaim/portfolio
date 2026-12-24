import { z } from 'zod';

// The environment, validated once at start. An invalid value is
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

// What only the dashboard needs. The public page works without any of these, so a malformed one is
// reported and then counts as not set.
const OPTIONAL_VARIABLES = {
  GITHUB_CLIENT_ID: {
    pattern: /^[\w.-]+$/,
    rule: "must be the GitHub OAuth App's client ID",
  },
  // It also signs the sessions, so a short one is refused.
  GITHUB_CLIENT_SECRET: {
    pattern: /^\S{20,}$/,
    rule: "must be the GitHub OAuth App's client secret, 20 characters or more",
  },
  OWNER_GITHUB_ID: {
    pattern: /^[1-9]\d{0,14}$/,
    rule: "must be the owner's numeric GitHub account id",
  },
  CLOUDINARY_URL: {
    pattern: /^cloudinary:\/\/[\w-]+:[\w-]+@[\w-]+$/,
    rule: 'must look like cloudinary://<key>:<secret>@<cloud>',
  },
} as const;

type OptionalVariable = keyof typeof OPTIONAL_VARIABLES;

export type Env = z.infer<typeof envSchema> & Partial<Record<OptionalVariable, string>>;

const isOptionalVariable = (name: string): name is OptionalVariable => name in OPTIONAL_VARIABLES;

/** The optional variables of `source` that are set and well formed. An empty one is not set. */
function optionalVariables(source: Record<string, string | undefined>) {
  const found: Partial<Record<OptionalVariable, string>> = {};
  for (const name of Object.keys(OPTIONAL_VARIABLES).filter(isOptionalVariable)) {
    const { pattern, rule } = OPTIONAL_VARIABLES[name];
    const value = source[name]?.trim() ?? '';
    if (value === '') continue;
    if (pattern.test(value)) found[name] = value;
    else process.stderr.write(`${name} ${rule}. Until it is fixed, it counts as not set.\n`);
  }
  return found;
}

const isVariable = (name: PropertyKey | undefined): name is keyof typeof VARIABLE_RULES =>
  typeof name === 'string' && name in VARIABLE_RULES;

/**
 * The environment from `source`, or an error that names each invalid variable and its rule. A
 * malformed optional variable is only reported.
 */
export function loadEnv(source: Record<string, string | undefined> = process.env): Env {
  const result = envSchema.safeParse(source);
  if (result.success) return { ...result.data, ...optionalVariables(source) };

  const names = new Set(result.error.issues.map((issue) => issue.path[0]).filter(isVariable));
  throw new Error(
    [
      'The environment is invalid:',
      ...[...names].map((name) => `  ${name} ${VARIABLE_RULES[name]}`),
      "Set each variable in apps/api/.env locally, or in the host's environment settings online (docs/development/setup.md).",
    ].join('\n'),
  );
}
