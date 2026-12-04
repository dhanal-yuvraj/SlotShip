import type { AvailabilityStatus, Prisma } from "@/generated/prisma/client";

export type EffectiveAvailability = AvailabilityStatus | "EXPIRED";

export function effectiveAvailability(
  status: AvailabilityStatus,
  expiresAt: Date | string | null | undefined,
  now: number = Date.now(),
): EffectiveAvailability {
  if (status === "BUSY") return "BUSY";
  if (!expiresAt || new Date(expiresAt).getTime() <= now) return "EXPIRED";
  return status;
}

/** Prisma filter for builders who are discoverable right now (not busy, not expired, account active). */
export function availableBuilderWhere(now: Date = new Date()): Prisma.UserWhereInput {
  return {
    status: "ACTIVE",
    availabilityStatus: { in: ["AVAILABLE_NOW", "OPEN_TO_OFFERS"] },
    availabilityExpiresAt: { gt: now },
  };
}
