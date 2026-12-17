export interface Spec<T> {
  parse(raw: string | undefined, key: string): T;
  description?: string;
}

interface Common<T> { default?: T; optional?: boolean; description?: string }

export class EnvError extends Error {
  issues: string[];
  constructor(issues: string[]) {
    super(`Invalid environment configuration:\n  - ${issues.join("\n  - ")}`);
    this.name = "EnvError";
    this.issues = issues;
  }
}

function base<T>(opts: Common<T> | undefined, convert: (raw: string, key: string) => T): Spec<T> {
  return {
    description: opts?.description,
    parse(raw, key) {
      if (raw === undefined || raw === "") {
        if (opts?.default !== undefined) return opts.default;
        if (opts?.optional) return undefined as T;
        throw new Error(`${key} is required`);
      }
      return convert(raw, key);
    },
  };
}

export function str(opts?: Common<string> & { minLength?: number; pattern?: RegExp }): Spec<string> {
  return base(opts, (raw, key) => {
    if (opts?.minLength && raw.length < opts.minLength) throw new Error(`${key} must be at least ${opts.minLength} characters`);
    if (opts?.pattern && !opts.pattern.test(raw)) throw new Error(`${key} does not match ${opts.pattern}`);
    return raw;
  });
}

export function num(opts?: Common<number> & { min?: number; max?: number; integer?: boolean }): Spec<number> {
  return base(opts, (raw, key) => {
    const n = Number(raw);
    if (!Number.isFinite(n)) throw new Error(`${key} must be a number, got "${raw}"`);
    if (opts?.integer && !Number.isInteger(n)) throw new Error(`${key} must be an integer`);
    if (opts?.min !== undefined && n < opts.min) throw new Error(`${key} must be >= ${opts.min}`);
    if (opts?.max !== undefined && n > opts.max) throw new Error(`${key} must be <= ${opts.max}`);
    return n;
  });
}

export function port(opts?: Common<number>): Spec<number> {
  return num({ ...opts, min: 1, max: 65535, integer: true });
}

const TRUE = new Set(["true", "1", "yes", "on"]);
const FALSE = new Set(["false", "0", "no", "off"]);

export function bool(opts?: Common<boolean>): Spec<boolean> {
  return base(opts, (raw, key) => {
    const v = raw.toLowerCase();
    if (TRUE.has(v)) return true;
    if (FALSE.has(v)) return false;
    throw new Error(`${key} must be a boolean (true/false/1/0/yes/no/on/off)`);
  });
}

export function url(opts?: Common<string> & { protocols?: string[] }): Spec<string> {
  return base(opts, (raw, key) => {
    let u: URL;
    try { u = new URL(raw); } catch { throw new Error(`${key} must be a valid URL`); }
    const protocols = opts?.protocols ?? ["http:", "https:"];
    if (!protocols.includes(u.protocol)) throw new Error(`${key} must use ${protocols.join(" or ")}`);
    return raw;
  });
}

export function oneOf<const V extends readonly string[]>(values: V, opts?: Common<V[number]>): Spec<V[number]> {
  return base(opts, (raw, key) => {
    if (!values.includes(raw)) throw new Error(`${key} must be one of: ${values.join(", ")}`);
    return raw as V[number];
  });
}

export function json<T = unknown>(opts?: Common<T>): Spec<T> {
  return base(opts, (raw, key) => {
    try { return JSON.parse(raw) as T; } catch { throw new Error(`${key} must be valid JSON`); }
  });
}

export type Schema = Record<string, Spec<unknown>>;
export type Infer<S extends Schema> = { readonly [K in keyof S]: S[K] extends Spec<infer T> ? T : never };

/** Validate `env` against `schema`; throws EnvError listing every problem. */
export function parseEnv<S extends Schema>(schema: S, env: Record<string, string | undefined> = process.env): Infer<S> {
  const out: Record<string, unknown> = {};
  const issues: string[] = [];
  for (const key of Object.keys(schema)) {
    try {
      out[key] = schema[key].parse(env[key]?.trim(), key);
    } catch (e) {
      issues.push((e as Error).message);
    }
  }
  if (issues.length) throw new EnvError(issues);
  return Object.freeze(out) as Infer<S>;
}

/** Render a `.env.example` file from a schema. */
export function toExample(schema: Schema): string {
  return Object.entries(schema)
    .map(([k, s]) => (s.description ? `# ${s.description}\n` : "") + `${k}=`)
    .join("\n") + "\n";
}
