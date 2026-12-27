import type { ReactNode } from "react";

/** Écran simple avec un cintre vide : page introuvable, erreur. */
export function MessagePage({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <div className="mx-auto grid max-w-[640px] justify-items-center px-5 pb-28 pt-12 text-center md:pt-20">
      <div className="w-[min(420px,80vw)]" aria-hidden="true">
        <div className="rod" />
        <svg
          viewBox="0 0 420 150"
          className="w-full"
          fill="none"
          stroke="#4a2a1c"
          strokeWidth="5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M210 0v34" stroke="#c2a877" strokeWidth="3" />
          <path d="M210 36 118 98c-7 5-4 15 5 15h174c9 0 12-10 5-15L210 36Z" />
        </svg>
      </div>
      <h1 className="text-[clamp(30px,4vw,44px)] font-semibold leading-[1.1] tracking-[-0.035em]">{title}</h1>
      <p className="mt-4 max-w-[46ch] text-[17px] leading-relaxed text-[#4f473e]">{text}</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">{children}</div>
    </div>
  );
}
