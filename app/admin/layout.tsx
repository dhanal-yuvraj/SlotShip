import type { Metadata } from "next";
import { requireAdmin } from "@/lib/session";
import { AdminNav } from "@/components/admin/AdminNav";

export const metadata: Metadata = { title: { default: "Admin", template: "%s · Admin · SlotShip" }, robots: { index: false } };
export const dynamic = "force-dynamic";

/** Server-side RBAC: every /admin route renders through this gate. Non-admins are redirected to "/". */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[13rem_1fr]">
        <aside className="lg:sticky lg:top-20 lg:h-fit lg:border-r lg:border-line lg:pr-4">
          <p className="meta mb-1">Admin</p>
          <p className="mb-4 hidden truncate text-sm lg:block">{admin.email}</p>
          <AdminNav />
        </aside>
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}
