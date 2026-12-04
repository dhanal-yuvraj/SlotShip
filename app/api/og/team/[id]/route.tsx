import { ImageResponse } from "next/og";
import { prisma } from "@/lib/prisma";
import { ROLE_LABELS, TEAM_LOCATION_LABELS, TEAM_TYPE_LABELS } from "@/lib/constants";
import { appUrl } from "@/lib/utils";
import { countdown, formatDate } from "@/lib/time";

// Prisma needs the Node.js runtime. `next/og` is the bundled build of @vercel/og.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const C = {
  canvas: "#F6F5F0",
  surface: "#FFFFFF",
  line: "#E2E0D8",
  ink: "#141413",
  muted: "#63625C",
  signal: "#E84A27",
  go: "#15803D",
  goTint: "#DCFCE7",
};

type FontWeight = 400 | 700;
type LoadedFont = { name: string; data: ArrayBuffer; weight: FontWeight; style: "normal" };

/** Fetches a subset TTF from Google Fonts. Falls back to the default font if offline. */
async function loadGoogleFont(family: string, weight: FontWeight, text: string): Promise<LoadedFont | null> {
  try {
    const cssUrl = `https://fonts.googleapis.com/css2?family=${family.replace(/ /g, "+")}:wght@${weight}&text=${encodeURIComponent(text)}`;
    const css = await (await fetch(cssUrl, { signal: AbortSignal.timeout(2500) })).text();
    const src = css.match(/src: url\((.+?)\) format\('(opentype|truetype)'\)/)?.[1];
    if (!src) return null;
    const res = await fetch(src, { signal: AbortSignal.timeout(2500) });
    if (!res.ok) return null;
    return { name: family, data: await res.arrayBuffer(), weight, style: "normal" };
  } catch {
    return null;
  }
}

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const team = await prisma.team.findUnique({
    where: { id },
    select: {
      name: true,
      type: true,
      status: true,
      locationMode: true,
      city: true,
      college: true,
      deadline: true,
      techStack: true,
      lobby: { select: { name: true, eventDate: true } },
      slots: { orderBy: { position: "asc" }, select: { role: true, roleTitle: true, status: true } },
    },
  });

  const host = appUrl().replace(/^https?:\/\//, "");
  const name = team?.name ?? "Team not found";
  const slots = team?.slots ?? [];
  const open = slots.filter((s) => s.status === "OPEN");
  const eventLabel = team?.lobby?.name ?? (team ? TEAM_TYPE_LABELS[team.type] : "SlotShip");
  const deadline = team?.deadline ?? team?.lobby?.eventDate ?? null;
  const when = deadline ? `${countdown(deadline).label} left · ${formatDate(deadline)}` : null;
  const where = team
    ? team.locationMode === "ONLINE"
      ? "Online"
      : team.locationMode === "CITY"
        ? `${TEAM_LOCATION_LABELS.CITY}: ${team.city ?? ""}`
        : `${TEAM_LOCATION_LABELS.SAME_COLLEGE}: ${team.college ?? ""}`
    : "";

  const visibleSlots = slots.slice(0, 6);
  const allText = [
    name,
    eventLabel,
    when ?? "",
    where,
    host,
    "SLOTSHIP OPEN SLOTS FILLED ALL SLOTS FILLED TEAM IS FULL 0123456789·:/-",
    ...visibleSlots.map((s) => `${s.roleTitle} ${ROLE_LABELS[s.role]}`),
    (team?.techStack ?? []).join(" "),
  ].join(" ");

  const [display, mono] = await Promise.all([
    loadGoogleFont("Space Grotesk", 700, allText),
    loadGoogleFont("JetBrains Mono", 700, allText.toUpperCase() + allText),
  ]);
  const fonts = [display, mono].filter((f): f is LoadedFont => f !== null);
  const displayFamily = display ? "Space Grotesk" : "sans-serif";
  const monoFamily = mono ? "JetBrains Mono" : "monospace";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          background: C.canvas,
          padding: 40,
          fontFamily: displayFamily,
        }}
      >
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            background: C.surface,
            border: `2px solid ${C.ink}`,
            borderRadius: 6,
            boxShadow: `8px 8px 0 0 ${C.ink}`,
            padding: "40px 48px",
          }}
        >
          {/* Top meta row */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <div style={{ width: 22, height: 22, background: C.signal, borderRadius: 3 }} />
              <div style={{ fontFamily: monoFamily, fontSize: 22, color: C.ink, letterSpacing: 2 }}>SLOTSHIP</div>
            </div>
            <div style={{ fontFamily: monoFamily, fontSize: 20, color: C.muted, letterSpacing: 1 }}>
              {eventLabel.toUpperCase()}
            </div>
          </div>

          {/* Team name */}
          <div
            style={{
              marginTop: 28,
              fontSize: name.length > 26 ? 64 : 80,
              lineHeight: 1.02,
              letterSpacing: -2.4,
              color: C.ink,
              display: "flex",
            }}
          >
            {name}
          </div>
          <div style={{ marginTop: 14, display: "flex", gap: 24, fontFamily: monoFamily, fontSize: 20, color: C.muted }}>
            {where ? <span>{where.toUpperCase()}</span> : null}
            {when ? <span style={{ color: C.ink }}>{when.toUpperCase()}</span> : null}
          </div>

          {/* Slots */}
          <div style={{ marginTop: "auto", display: "flex", flexWrap: "wrap", gap: 12 }}>
            {visibleSlots.map((s, i) => {
              const isOpen = s.status === "OPEN";
              return (
                <div
                  key={i}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    padding: "10px 14px",
                    borderRadius: 4,
                    border: `2px solid ${isOpen ? C.signal : C.line}`,
                    background: isOpen ? C.signal : C.goTint,
                    color: isOpen ? "#FFFFFF" : C.go,
                    fontFamily: monoFamily,
                    fontSize: 22,
                  }}
                >
                  <span>{s.roleTitle.toUpperCase()}</span>
                  <span style={{ opacity: 0.75 }}>·</span>
                  <span>{isOpen ? "OPEN" : "FILLED"}</span>
                </div>
              );
            })}
          </div>

          {/* Footer */}
          <div
            style={{
              marginTop: 28,
              paddingTop: 20,
              borderTop: `2px solid ${C.line}`,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              fontFamily: monoFamily,
              fontSize: 22,
            }}
          >
            <span style={{ color: open.length ? C.signal : C.go }}>
              {team
                ? open.length
                  ? `${open.length} OPEN / ${slots.length} SLOTS`
                  : "ALL SLOTS FILLED"
                : "SLOTSHIP"}
            </span>
            <span style={{ color: C.muted }}>{host}</span>
          </div>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      fonts: fonts.length ? fonts : undefined,
      headers: { "Cache-Control": "public, max-age=0, s-maxage=300, stale-while-revalidate=600" },
    },
  );
}
