import Link from "next/link";

import { AdminNav } from "@/components/admin/admin-nav";
import { requireAdmin } from "@/lib/auth";

import { logoutAction } from "../actions";

export default async function AdminSpaceLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return (
    <div className="min-h-dvh">
      <a href="#contenu" className="skip-link">
        Aller au contenu
      </a>
      <header className="border-b border-line bg-paper">
        <div className="mx-auto flex max-w-[1240px] flex-wrap items-center gap-x-8 gap-y-2 px-5 py-3 md:px-8">
          <Link href="/admin" className="font-wordmark text-[22px] tracking-[0.075em]">
            MAISON KHAYT
          </Link>
          <div className="order-3 w-full md:order-none md:w-auto md:flex-1">
            <AdminNav />
          </div>
          <div className="ml-auto flex items-center gap-5 text-[15px]">
            <Link href="/" className="link hidden py-2 sm:block">
              Voir le site
            </Link>
            <form action={logoutAction}>
              <button type="submit" className="link py-2">
                Se déconnecter
              </button>
            </form>
          </div>
        </div>
      </header>
      <main id="contenu" tabIndex={-1} className="mx-auto max-w-[1240px] px-5 pb-20 pt-8 outline-none md:px-8 md:pt-12">
        {children}
      </main>
    </div>
  );
}
