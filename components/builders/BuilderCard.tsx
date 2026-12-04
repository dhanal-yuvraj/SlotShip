import Link from "next/link";
import type { BuilderCardData } from "@/lib/queries";
import { COMMITMENT_SHORT, LOCATION_LABELS, ROLE_LABELS } from "@/lib/constants";
import { Avatar } from "@/components/ui/Avatar";
import { Countdown } from "@/components/ui/Countdown";
import { AvailabilityPill, VerifiedMark } from "@/components/ui/Pills";
import { InviteButton } from "./InviteProvider";

export function BuilderCard({ builder }: { builder: BuilderCardData }) {
  const roles = [builder.primaryRole, ...builder.secondaryRoles.filter((r) => r !== builder.primaryRole)].filter(
    (r): r is NonNullable<typeof r> => Boolean(r),
  );

  return (
    <article className="card-interactive flex flex-col p-4">
      <div className="flex items-start gap-3">
        <Avatar name={builder.name} image={builder.image} size={44} />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <Link href={`/u/${builder.username}`} className="truncate font-display text-base font-bold tracking-display hover:underline">
              {builder.name ?? builder.username}
            </Link>
            {builder.isVerified ? <VerifiedMark size={14} /> : null}
          </div>
          <p className="line-clamp-2 text-sm text-muted">{builder.headline ?? "No headline yet"}</p>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <AvailabilityPill status={builder.availabilityStatus} expiresAt={builder.availabilityExpiresAt} />
        {roles.map((r, i) => (
          <span key={r} className={i === 0 ? "pill border-ink bg-ink text-white" : "pill border-line text-ink"}>
            {ROLE_LABELS[r]}
          </span>
        ))}
      </div>

      {builder.skills.length ? (
        <div className="mt-3 flex flex-wrap gap-1">
          {builder.skills.slice(0, 6).map((s) => (
            <span key={s} className="tag">
              {s}
            </span>
          ))}
        </div>
      ) : null}

      <dl className="mt-4 grid grid-cols-3 gap-2 border-t border-line pt-3 font-mono text-[11px]">
        <div className="min-w-0">
          <dt className="meta">Mode</dt>
          <dd className="mt-0.5 truncate">{builder.commitmentMode ? COMMITMENT_SHORT[builder.commitmentMode] : "—"}</dd>
        </div>
        <div className="min-w-0">
          <dt className="meta">Where</dt>
          <dd className="mt-0.5 truncate">
            {builder.locationPreference === "ONLINE" ? "Online" : `${LOCATION_LABELS[builder.locationPreference]} · ${builder.city ?? ""}`}
          </dd>
        </div>
        <div className="min-w-0">
          <dt className="meta">Ship score</dt>
          <dd className="mt-0.5 tabular-nums">{builder.shipScore}</dd>
        </div>
      </dl>

      <div className="mt-auto flex items-center justify-between gap-2 pt-4">
        <p className="meta truncate normal-case tracking-normal">
          {builder.college ?? builder.city ?? ""}
          {builder.availabilityExpiresAt ? (
            <>
              {" · "}
              <Countdown target={builder.availabilityExpiresAt} suffix="" endedLabel="expired" className="text-[11px]" />
            </>
          ) : null}
        </p>
        <InviteButton
          builder={{ id: builder.id, name: builder.name ?? builder.username, primaryRole: builder.primaryRole }}
        />
      </div>
    </article>
  );
}
