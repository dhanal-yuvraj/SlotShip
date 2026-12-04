import Link from "next/link";
import { Pin } from "lucide-react";
import type { TeamCardData } from "@/lib/queries";
import { TEAM_TYPE_LABELS } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { Avatar } from "@/components/ui/Avatar";
import { Countdown } from "@/components/ui/Countdown";
import { VerifiedMark } from "@/components/ui/Pills";
import { SlotChip } from "./SlotChip";
import { ShareCardButton } from "./ShareCardButton";

export function teamWhere(team: Pick<TeamCardData, "locationMode" | "city" | "college">) {
  if (team.locationMode === "ONLINE") return "Online";
  if (team.locationMode === "SAME_COLLEGE") return team.college ? `${team.college} only` : "Same college";
  return team.city ?? "Same city";
}

/** Tactile fill meter: one square per slot — ink = filled, vermilion outline = open. */
export function SlotMeter({ slots }: { slots: Array<{ status: "OPEN" | "FILLED" }> }) {
  return (
    <span className="flex items-center gap-[3px]" aria-hidden>
      {slots.map((s, i) => (
        <span
          key={i}
          className={cn("h-2.5 w-2.5 rounded-[1px]", s.status === "FILLED" ? "bg-ink" : "border-[1.5px] border-signal")}
        />
      ))}
    </span>
  );
}

export function TeamCard({ team }: { team: TeamCardData }) {
  const open = team.slots.filter((s) => s.status === "OPEN").length;
  const deadline = team.deadline ?? team.lobby?.eventDate ?? null;

  return (
    <article className={cn("card-interactive flex flex-col p-4", team.isFeatured && "border-ink")}>
      <div className="flex items-start justify-between gap-3">
        <p className="meta flex min-w-0 flex-wrap items-center gap-x-1.5">
          {team.isFeatured ? (
            <span className="inline-flex items-center gap-0.5 text-signal">
              <Pin size={11} strokeWidth={2.5} /> Pinned ·
            </span>
          ) : null}
          <span>{team.type === "HACKATHON" ? "Hackathon" : "Side project"}</span>
          {team.lobby ? (
            <>
              <span aria-hidden>·</span>
              <Link href={`/lobbies/${team.lobby.slug}`} className="truncate hover:text-ink">
                {team.lobby.name}
              </Link>
            </>
          ) : null}
        </p>
        <SlotMeter slots={team.slots} />
      </div>

      <h3 className="mt-2 text-lg leading-tight">
        <Link href={`/teams/${team.id}`} className="hover:underline hover:decoration-2 hover:underline-offset-4">
          {team.name}
        </Link>
      </h3>
      <p className="mt-1 line-clamp-2 text-sm text-muted">{team.description}</p>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {team.slots.map((slot) => (
          <SlotChip
            key={slot.id}
            slot={slot}
            team={{ id: team.id, name: team.name, leaderId: team.leaderId, status: team.status }}
          />
        ))}
      </div>

      <dl className="mt-4 grid grid-cols-3 gap-2 border-t border-line pt-3 font-mono text-[11px]">
        <div className="min-w-0">
          <dt className="meta">Slots</dt>
          <dd className={cn("mt-0.5 tabular-nums", open ? "text-signal" : "text-go")}>
            {open} open / {team.slots.length}
          </dd>
        </div>
        <div className="min-w-0">
          <dt className="meta">Deadline</dt>
          <dd className="mt-0.5">{deadline ? <Countdown target={deadline} /> : <span className="text-muted">Rolling</span>}</dd>
        </div>
        <div className="min-w-0">
          <dt className="meta">Where</dt>
          <dd className="mt-0.5 truncate">{teamWhere(team)}</dd>
        </div>
      </dl>

      {team.techStack.length ? (
        <div className="mt-3 flex flex-wrap gap-1">
          {team.techStack.slice(0, 5).map((t) => (
            <span key={t} className="tag">
              {t}
            </span>
          ))}
        </div>
      ) : null}

      <div className="mt-auto flex items-center justify-between gap-2 pt-4">
        <Link href={`/u/${team.leader.username}`} className="flex min-w-0 items-center gap-2 text-sm hover:underline">
          <Avatar name={team.leader.name} image={team.leader.image} size={22} />
          <span className="truncate">{team.leader.name ?? team.leader.username}</span>
          {team.leader.isVerified ? <VerifiedMark size={13} /> : null}
          <span className="meta hidden sm:inline">Lead</span>
        </Link>
        <ShareCardButton teamId={team.id} teamName={team.name} openSlots={open} />
      </div>
      <span className="sr-only">{TEAM_TYPE_LABELS[team.type]}</span>
    </article>
  );
}
