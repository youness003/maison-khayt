import type { ReactNode } from "react";

/** Gabarit des pages de texte : un titre, une introduction, des rubriques. */
export function ProsePage({
  title,
  intro,
  children,
}: {
  title: string;
  intro?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto max-w-[760px] px-5 pb-28 pt-10 md:pt-16">
      <h1 className="text-[clamp(32px,4vw,48px)] font-semibold leading-[1.1] tracking-[-0.035em]">{title}</h1>
      {intro && <p className="mt-6 text-[19px] leading-[1.6] text-[#4f473e]">{intro}</p>}
      <div className="mt-12 grid gap-10 text-[17px] leading-[1.65] text-[#4f473e] [&_a]:text-ink [&_h2]:mb-2.5 [&_h2]:text-[21px] [&_h2]:font-semibold [&_h2]:tracking-[-0.015em] [&_h2]:text-ink [&_p+p]:mt-3">
        {children}
      </div>
    </div>
  );
}
