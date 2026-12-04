import assert from "node:assert/strict";
import test from "node:test";
import { validateProductionAuthUrl } from "../lib/auth-config";
import { appUrl, normalizeTags, normalizeUrl, slugify } from "../lib/utils";

test("slugify normalizes unicode and bounds slug length", () => {
  assert.equal(slugify("Café & Code"), "cafe-code");
  assert.equal(slugify("A".repeat(60)).length, 48);
});

test("normalizeUrl accepts only http and https URLs", () => {
  assert.equal(normalizeUrl("example.com"), "https://example.com/");
  assert.equal(normalizeUrl("http://example.com/path"), "http://example.com/path");
  assert.equal(normalizeUrl("javascript:alert(1)"), null);
});

test("normalizeTags canonicalizes, de-duplicates and respects the limit", () => {
  assert.deepEqual(normalizeTags([" react ", "ReactJS", "typescript", ""]), ["React", "TypeScript"]);
  assert.deepEqual(normalizeTags("React, Vue, Svelte", 2), ["React", "Vue"]);
});

test("appUrl requires a valid HTTPS origin in production", () => {
  const previousNodeEnv = process.env.NODE_ENV;
  const previousAppUrl = process.env.NEXT_PUBLIC_APP_URL;

  try {
    Reflect.set(process.env, "NODE_ENV", "production");
    delete process.env.NEXT_PUBLIC_APP_URL;
    assert.throws(() => appUrl(), /NEXT_PUBLIC_APP_URL must be configured/);

    process.env.NEXT_PUBLIC_APP_URL = "http://slotship.example";
    assert.throws(() => appUrl(), /must use HTTPS in production/);

    process.env.NEXT_PUBLIC_APP_URL = "https://slotship.example/";
    assert.equal(appUrl(), "https://slotship.example");
  } finally {
    if (previousNodeEnv === undefined) Reflect.deleteProperty(process.env, "NODE_ENV");
    else Reflect.set(process.env, "NODE_ENV", previousNodeEnv);
    if (previousAppUrl === undefined) delete process.env.NEXT_PUBLIC_APP_URL;
    else process.env.NEXT_PUBLIC_APP_URL = previousAppUrl;
  }
});

test("production auth URL validation is deferred until runtime", () => {
  assert.doesNotThrow(() =>
    validateProductionAuthUrl({
      NODE_ENV: "production",
      NEXT_PHASE: "phase-production-build",
      NEXTAUTH_URL: "http://localhost:3000",
    }),
  );
  assert.throws(
    () => validateProductionAuthUrl({ NODE_ENV: "production", NEXTAUTH_URL: "http://localhost:3000" }),
    /must use HTTPS/,
  );
  assert.throws(() => validateProductionAuthUrl({ NODE_ENV: "production" }), /must be configured/);
});
