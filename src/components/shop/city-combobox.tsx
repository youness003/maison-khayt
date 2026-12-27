"use client";

import { useRef, useState } from "react";

import { CITIES, fold, OTHER_CITY } from "@/lib/cities";

import { ChevronIcon } from "../icons";

type Props = {
  id: string;
  value: string;
  onChange: (city: string) => void;
  "aria-invalid"?: true;
  "aria-describedby"?: string;
};

/** Liste de villes avec recherche, utilisable au clavier (motif ARIA « combobox »). */
export function CityCombobox({ id, value, onChange, ...aria }: Props) {
  const [open, setOpen] = useState(false);
  const [filtering, setFiltering] = useState(false);
  const [active, setActive] = useState(-1);
  const listRef = useRef<HTMLUListElement>(null);

  const needle = fold(value);
  const matches =
    filtering && needle ? CITIES.filter((city) => ` ${fold(city)}`.includes(` ${needle}`)) : [...CITIES];
  const options = [...matches, OTHER_CITY];

  const select = (city: string) => {
    onChange(city);
    setOpen(false);
    setFiltering(false);
    setActive(-1);
  };
  const move = (index: number) => {
    setActive(index);
    requestAnimationFrame(() =>
      listRef.current?.children[index]?.scrollIntoView({ block: "nearest" }),
    );
  };

  return (
    <div className="relative">
      <input
        {...aria}
        id={id}
        name="city"
        role="combobox"
        aria-expanded={open}
        aria-controls={`${id}-liste`}
        aria-autocomplete="list"
        aria-activedescendant={open && active >= 0 ? `${id}-option-${active}` : undefined}
        autoComplete="off"
        placeholder="Cherchez votre ville"
        className="field !pr-11 placeholder:text-[#766c60]"
        value={value}
        onChange={(event) => {
          onChange(event.target.value);
          setFiltering(true);
          setOpen(true);
          setActive(event.target.value.trim() ? 0 : -1);
        }}
        onClick={() => setOpen(true)}
        onBlur={() => {
          setOpen(false);
          // « casablanca » tapé en entier compte comme « Casablanca ».
          const exact = [...CITIES, OTHER_CITY].find((city) => fold(city) === needle);
          if (exact && exact !== value) onChange(exact);
        }}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            if (!open) setOpen(true);
            const step = event.key === "ArrowDown" ? 1 : -1;
            move((active + step + options.length + (active < 0 && step < 0 ? 1 : 0)) % options.length);
          } else if (event.key === "Enter" && open && options[active]) {
            event.preventDefault();
            select(options[active]);
          } else if (event.key === "Escape" && open) {
            event.stopPropagation();
            setOpen(false);
          }
        }}
      />
      <ChevronIcon className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2" />
      <ul
        ref={listRef}
        id={`${id}-liste`}
        role="listbox"
        aria-label="Villes"
        hidden={!open}
        className="absolute inset-x-0 top-full z-20 mt-1.5 max-h-64 overflow-y-auto overscroll-contain rounded-md border border-line bg-paper py-1.5 shadow-[0_12px_32px_rgb(60_45_30/0.14)]"
      >
        {options.map((city, index) => (
          <li
            key={city}
            id={`${id}-option-${index}`}
            role="option"
            aria-selected={index === active}
            className={`cursor-pointer px-4 py-2.5 text-[16px] ${index === active ? "bg-pill" : ""} ${city === OTHER_CITY ? "border-t border-line" : ""}`}
            onPointerDown={(event) => event.preventDefault()}
            onPointerMove={() => setActive(index)}
            onClick={() => select(city)}
          >
            {city}
          </li>
        ))}
      </ul>
    </div>
  );
}
