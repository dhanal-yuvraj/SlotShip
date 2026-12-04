export type ActionResult<T = null> = { ok: true; data: T } | { ok: false; error: string };

export function ok(): ActionResult<null>;
export function ok<T>(data: T): ActionResult<T>;
export function ok<T>(data?: T) {
  return { ok: true as const, data: (data ?? null) as T };
}

export function fail(error: string): { ok: false; error: string } {
  return { ok: false, error };
}

export function zodMessage(error: { issues: Array<{ message: string; path: PropertyKey[] }> }) {
  const first = error.issues[0];
  if (!first) return "Invalid input.";
  const field = first.path.filter((p) => typeof p === "string").join(".");
  return field ? `${field}: ${first.message}` : first.message;
}
