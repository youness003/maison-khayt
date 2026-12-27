import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { LoginForm } from "@/components/admin/login-form";
import { isAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Connexion" };

export default async function LoginPage() {
  if (await isAdmin()) redirect("/admin");
  return (
    <main className="grid min-h-dvh place-items-center px-5 py-16">
      <div className="w-full max-w-[400px]">
        <p className="font-wordmark text-[26px] tracking-[0.075em]">MAISON KHAYT</p>
        <h1 className="mt-6 text-[30px] font-semibold tracking-[-0.03em]">Administration</h1>
        <LoginForm />
      </div>
    </main>
  );
}
