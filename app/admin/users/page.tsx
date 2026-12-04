import Link from "next/link";
import type { Metadata } from "next";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/session";
import type { SearchParams } from "@/lib/queries";
import { ROLE_LABELS, isOneOf } from "@/lib/constants";
import { formatDate } from "@/lib/time";
import { Avatar } from "@/components/ui/Avatar";
import { AvailabilityPill, UserStatusPill, VerifiedMark } from "@/components/ui/Pills";
import { UserActions } from "@/components/admin/UserActions";

export const metadata: Metadata = { title: "Users" };

const STATUSES = ["ACTIVE", "SUSPENDED", "BANNED"] as const;
const ROLES = ["USER", "ADMIN"] as const;
const PAGE_SIZE = 50;

export default async function AdminUsersPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const admin = await requireAdmin();
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 64) : "";
  const status = isOneOf(STATUSES, sp.status) ? sp.status : undefined;
  const role = isOneOf(ROLES, sp.role) ? sp.role : undefined;
  const page = Math.max(1, Number(typeof sp.page === "string" ? sp.page : 1) || 1);

  const where: Prisma.UserWhereInput = {
    ...(status ? { status } : {}),
    ...(role ? { role } : {}),
    ...(q
      ? {
          OR: [
            { name: { contains: q, mode: "insensitive" as const } },
            { email: { contains: q, mode: "insensitive" as const } },
            { username: { contains: q, mode: "insensitive" as const } },
            { city: { contains: q, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };

  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: {
        id: true,
        name: true,
        email: true,
        username: true,
        image: true,
        role: true,
        status: true,
        city: true,
        primaryRole: true,
        availabilityStatus: true,
        availabilityExpiresAt: true,
        shipScore: true,
        isVerified: true,
        createdAt: true,
      },
    }),
    prisma.user.count({ where }),
  ]);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const qs = (p: number) => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (status) params.set("status", status);
    if (role) params.set("role", role);
    if (p > 1) params.set("page", String(p));
    const s = params.toString();
    return s ? `/admin/users?${s}` : "/admin/users";
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="meta">Moderation</p>
          <h1 className="text-3xl">Users</h1>
        </div>
        <p className="font-mono text-xs text-muted">{total} matching</p>
      </div>

      <form className="card grid gap-2 p-3 sm:grid-cols-[1fr_10rem_10rem_auto]" action="/admin/users">
        <input name="q" defaultValue={q} placeholder="Search name, email, username, city" className="input h-9 text-sm" />
        <select name="status" defaultValue={status ?? ""} className="input h-9 py-0 text-sm">
          <option value="">Any status</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select name="role" defaultValue={role ?? ""} className="input h-9 py-0 text-sm">
          <option value="">Any role</option>
          {ROLES.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
        <div className="flex gap-2">
          <button type="submit" className="btn-primary h-9">
            Filter
          </button>
          {q || status || role ? (
            <Link href="/admin/users" className="btn-ghost h-9">
              Reset
            </Link>
          ) : null}
        </div>
      </form>

      <div className="card overflow-x-auto">
        <table className="w-full min-w-[960px] text-sm">
          <thead>
            <tr className="border-b border-line text-left">
              {["User", "Email", "Role", "City", "Availability", "Ship", "Joined", "Status", ""].map((h) => (
                <th key={h} className="meta px-3 py-2.5 font-normal">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-b border-line last:border-0 hover:bg-canvas/60">
                <td className="px-3 py-2.5">
                  <div className="flex items-center gap-2">
                    <Avatar name={u.name} image={u.image} size={28} />
                    <div className="min-w-0">
                      <p className="flex items-center gap-1 font-medium">
                        <span className="truncate">{u.name ?? "—"}</span>
                        {u.isVerified ? <VerifiedMark size={13} /> : null}
                      </p>
                      <p className="font-mono text-[11px] text-muted">@{u.username}</p>
                    </div>
                  </div>
                </td>
                <td className="px-3 py-2.5 font-mono text-[12px]">{u.email ?? "—"}</td>
                <td className="px-3 py-2.5">
                  <span className={u.role === "ADMIN" ? "pill border-ink bg-ink text-white" : "pill border-line text-muted"}>
                    {u.role}
                  </span>
                  {u.primaryRole ? <p className="meta mt-1">{ROLE_LABELS[u.primaryRole]}</p> : null}
                </td>
                <td className="px-3 py-2.5">{u.city ?? "—"}</td>
                <td className="px-3 py-2.5">
                  <AvailabilityPill status={u.availabilityStatus} expiresAt={u.availabilityExpiresAt} />
                </td>
                <td className="px-3 py-2.5 font-mono tabular-nums">{u.shipScore}</td>
                <td className="px-3 py-2.5 font-mono text-[12px]">{formatDate(u.createdAt)}</td>
                <td className="px-3 py-2.5">
                  <UserStatusPill status={u.status} />
                </td>
                <td className="px-3 py-2.5 text-right">
                  <UserActions
                    isSelf={u.id === admin.id}
                    user={{ id: u.id, username: u.username, name: u.name, role: u.role, status: u.status, isVerified: u.isVerified }}
                  />
                </td>
              </tr>
            ))}
            {users.length === 0 ? (
              <tr>
                <td colSpan={9} className="px-3 py-10 text-center text-muted">
                  No users match.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      {pages > 1 ? (
        <div className="flex items-center justify-between font-mono text-xs">
          {page > 1 ? (
            <Link href={qs(page - 1)} className="btn-ghost btn-sm">
              ← Prev
            </Link>
          ) : (
            <span />
          )}
          <span className="text-muted">
            Page {page} / {pages}
          </span>
          {page < pages ? (
            <Link href={qs(page + 1)} className="btn-ghost btn-sm">
              Next →
            </Link>
          ) : (
            <span />
          )}
        </div>
      ) : null}
    </div>
  );
}
