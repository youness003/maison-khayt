import type { SVGProps } from "react";

function Icon({ children, ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {children}
    </svg>
  );
}

type Props = SVGProps<SVGSVGElement>;

export const SearchIcon = (p: Props) => (
  <Icon strokeWidth={1.7} {...p}><circle cx="10.5" cy="10.5" r="7" /><path d="m15.7 15.7 5 5" /></Icon>
);
export const BagIcon = (p: Props) => (
  <Icon {...p}><path d="M5 8h14l1.2 13H3.8L5 8Z" /><path d="M8.5 10.5V6.8a3.5 3.5 0 0 1 7 0v3.7" /></Icon>
);
export const MenuIcon = (p: Props) => (
  <Icon {...p}><path d="M3 8h18M3 16h18" /></Icon>
);
export const CloseIcon = (p: Props) => (
  <Icon {...p}><path d="m6 6 12 12M18 6 6 18" /></Icon>
);
export const TrashIcon = (p: Props) => (
  <Icon {...p}><path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l.8 13h9.4l.8-13M10 11v5.5M14 11v5.5" /></Icon>
);
export const CheckIcon = (p: Props) => (
  <Icon {...p}><path d="m5 12.5 4.5 4.5L19 7.5" /></Icon>
);
export const ChevronIcon = (p: Props) => (
  <Icon {...p}><path d="m6 9 6 6 6-6" /></Icon>
);
export const ArrowIcon = (p: Props) => (
  <svg viewBox="0 0 15 10" fill="none" stroke="currentColor" strokeWidth={1.3} aria-hidden="true" {...p}>
    <path d="M0 5h13.5M9.7 1l4 4-4 4" />
  </svg>
);
