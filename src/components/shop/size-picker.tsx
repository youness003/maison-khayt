"use client";

import type { CatalogueVariant } from "@/lib/catalogue";

export const firstAvailable = (variants: CatalogueVariant[]) =>
  variants.find((v) => v.stock > 0)?.id ?? null;

export function SizePicker({
  name,
  variants,
  value,
  onChange,
  legendClassName = "",
}: {
  name: string;
  variants: CatalogueVariant[];
  value: number | null;
  onChange: (variantId: number) => void;
  legendClassName?: string;
}) {
  return (
    <fieldset>
      <legend className={legendClassName}>Taille</legend>
      <div className="size-row flex flex-wrap gap-2.5">
        {variants.map((variant) => (
          <label key={variant.id} className="size-pill">
            <input
              type="radio"
              className="sr-only"
              name={name}
              value={variant.id}
              checked={value === variant.id}
              disabled={variant.stock === 0}
              onChange={() => onChange(variant.id)}
            />
            {variant.size}
            {variant.stock === 0 && <span className="sr-only"> (épuisée)</span>}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
