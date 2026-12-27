import type { CSSProperties } from "react";

import { crop, SHEETS, VIEW_LABELS, type View } from "@/lib/garments";

type FaceProps = {
  garment: number;
  view: View;
  className?: string;
  /** Texte lu par les lecteurs d’écran. Sans lui, l’image est décorative. */
  label?: string;
  /** Vue rapide : face visible ou non (fondu en CSS). */
  shown?: boolean;
};

/**
 * Un vêtement recadré dans sa planche, accroché par le crochet au centre haut du
 * parent. L’échelle vient de la variable CSS --s (longueur pour un pixel de planche).
 */
export function Face({ garment, view, className = "", label, shown }: FaceProps) {
  const { y, height, hookX } = crop(garment, view);
  const style = {
    "--x": hookX,
    "--y": y,
    "--h": height,
    backgroundImage: `url("${SHEETS[view]}")`,
  } as CSSProperties;
  return (
    <div
      className={`face ${className}`}
      style={style}
      data-view={view}
      data-shown={shown}
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
    />
  );
}

export function garmentLabel(name: string, view: View) {
  return `${name}, vue ${VIEW_LABELS[view]}`;
}

/** Vignette : la vue de face, entière et centrée dans un cadre fixe. */
export function Thumb({
  garment,
  name,
  width = 76,
  height = 96,
  view = "front",
}: {
  garment: number;
  name?: string;
  width?: number;
  height?: number;
  view?: View;
}) {
  const h = crop(garment, view).height;
  const s = Math.min((width - 4) / 340, (height - 8) / h);
  return (
    <div
      className="relative shrink-0 overflow-hidden bg-tag"
      style={{ width, height }}
    >
      <div
        className="absolute left-1/2"
        style={{ top: (height - h * s) / 2, "--s": `${s}px` } as CSSProperties}
      >
        <Face garment={garment} view={view} label={name && garmentLabel(name, view)} />
      </div>
    </div>
  );
}
