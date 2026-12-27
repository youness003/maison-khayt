import type { Metadata } from "next";

import { CheckoutForm } from "@/components/shop/checkout-form";

export const metadata: Metadata = {
  title: "Commande",
  robots: { index: false, follow: false },
};

export default function CheckoutPage() {
  return (
    <div className="mx-auto max-w-[1180px] px-5 pb-24 pt-10 md:px-12 md:pt-16">
      <h1 className="mb-10 text-[clamp(32px,4vw,48px)] font-semibold leading-[1.1] tracking-[-0.035em]">
        Passer commande
      </h1>
      <CheckoutForm />
    </div>
  );
}
