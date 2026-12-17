# env-guard

[![CI](https://github.com/rahmatanik/env-guard/actions/workflows/ci.yml/badge.svg)](https://github.com/rahmatanik/env-guard/actions/workflows/ci.yml) ![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white) ![Node](https://img.shields.io/badge/node-%3E%3D22.6-339933?logo=node.js&logoColor=white) ![Zero deps](https://img.shields.io/badge/dependencies-0-brightgreen) ![License](https://img.shields.io/badge/license-MIT-blue)

Validate `process.env` once at startup with a typed schema. If anything is wrong, the app stops with
**every** problem listed — not just the first one.

```ts
import { parseEnv, port, bool, url, str, oneOf } from "env-guard";

export const env = parseEnv({
  PORT: port({ default: 3000 }),
  NODE_ENV: oneOf(["development", "production", "test"] as const),
  DATABASE_URL: url({ protocols: ["postgres:", "postgresql:"] }),
  STRIPE_SECRET: str({ pattern: /^sk_(test|live)_/ }),
  ENABLE_CRON: bool({ default: false }),
});

env.PORT;      // number
env.NODE_ENV;  // "development" | "production" | "test"
```

```
EnvError: Invalid environment configuration:
  - NODE_ENV must be one of: development, production, test
  - DATABASE_URL must use postgres: or postgresql:
```

## Validators

| Validator | Options |
|---|---|
| `str()` | `minLength`, `pattern` |
| `num()` | `min`, `max`, `integer` |
| `port()` | integer 1–65535 |
| `bool()` | accepts true/false/1/0/yes/no/on/off |
| `url()` | `protocols` (default http/https) |
| `oneOf([...])` | literal union type |
| `json<T>()` | parsed JSON |

All accept `default`, `optional` and `description`. `toExample(schema)` generates a `.env.example`.

## License

MIT © Rahmat Ullah
