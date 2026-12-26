"use client";

export function QuantityStepper({
  label,
  value,
  max,
  onChange,
}: {
  label: string;
  value: number;
  max: number;
  onChange: (value: number) => void;
}) {
  const button = "grid h-10 w-10 place-items-center text-[17px] disabled:text-[#a39c92]";
  return (
    <div role="group" aria-label={label} className="flex h-10 items-center rounded border border-[#dcd4c8]">
      <button
        type="button"
        className={button}
        aria-label="Retirer une pièce"
        disabled={value <= 1}
        onClick={() => onChange(value - 1)}
      >
        −
      </button>
      <span className="min-w-6 text-center text-[15px] tabular-nums" aria-live="polite">
        {value}
      </span>
      <button
        type="button"
        className={button}
        aria-label="Ajouter une pièce"
        disabled={value >= max}
        onClick={() => onChange(value + 1)}
      >
        +
      </button>
    </div>
  );
}
