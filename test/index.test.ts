import { test } from "node:test";
import assert from "node:assert/strict";
import { parseEnv, str, num, port, bool, url, oneOf, json, EnvError, toExample } from "../src/index.ts";

const schema = {
  PORT: port({ default: 3000 }),
  DEBUG: bool({ default: false }),
  NODE_ENV: oneOf(["development", "production", "test"] as const),
  API_URL: url({ description: "Base URL of the CRM API" }),
  SECRET: str({ minLength: 8 }),
  RATE: num({ min: 0, max: 1, optional: true }),
  FLAGS: json<{ beta: boolean }>({ default: { beta: false } }),
};

test("parses and coerces valid env", () => {
  const env = parseEnv(schema, { NODE_ENV: "production", API_URL: "https://api.example.com", SECRET: "supersecret", DEBUG: "yes", FLAGS: '{"beta":true}' });
  assert.equal(env.PORT, 3000);
  assert.equal(env.DEBUG, true);
  assert.equal(env.NODE_ENV, "production");
  assert.equal(env.RATE, undefined);
  assert.deepEqual(env.FLAGS, { beta: true });
  assert.ok(Object.isFrozen(env));
});

test("collects every issue", () => {
  try {
    parseEnv(schema, { PORT: "99999", NODE_ENV: "staging", API_URL: "ftp://x", SECRET: "short", RATE: "2" });
    assert.fail("should throw");
  } catch (e) {
    assert.ok(e instanceof EnvError);
    assert.equal(e.issues.length, 5);
    assert.match(e.message, /NODE_ENV must be one of/);
  }
});

test("renders .env.example", () => {
  assert.match(toExample(schema), /# Base URL of the CRM API\nAPI_URL=/);
});
