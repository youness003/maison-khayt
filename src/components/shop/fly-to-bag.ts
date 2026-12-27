import { designUnit } from "@/lib/design-unit";

export const prefersReducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Le sac visible à l’écran (l’accueil et les autres pages ont chacun le leur). */
function findBag() {
  return [...document.querySelectorAll<HTMLElement>("[data-bag]")].find(
    (el) => el.getClientRects().length > 0,
  );
}

/** Copie l’image affichée à sa place exacte, au-dessus de tout. */
function cloneFace(face: HTMLElement) {
  const rect = face.getBoundingClientRect();
  const computed = getComputedStyle(face);
  const clone = document.createElement("div");
  clone.setAttribute("aria-hidden", "true");
  Object.assign(clone.style, {
    position: "fixed",
    left: `${rect.left}px`,
    top: `${rect.top}px`,
    width: `${rect.width}px`,
    height: `${rect.height}px`,
    zIndex: "90",
    pointerEvents: "none",
    transformOrigin: "50% 42%",
    backgroundImage: computed.backgroundImage,
    backgroundSize: computed.backgroundSize,
    backgroundPosition: computed.backgroundPosition,
    backgroundRepeat: "no-repeat",
    willChange: "transform",
  });
  document.body.append(clone);
  return { clone, rect };
}

/** Prépare le vol ; la fonction renvoyée le lance et se termine à l’atterrissage. */
export function prepareFlight(face: HTMLElement) {
  if (prefersReducedMotion()) return async () => {};
  const { clone, rect } = cloneFace(face);
  return async () => {
    const icon = findBag()?.querySelector("svg");
    try {
      if (!icon) return;
      const bag = icon.getBoundingClientRect();
      const u = designUnit();
      const dx = bag.left + bag.width / 2 - (rect.left + rect.width / 2);
      const dy = bag.top + bag.height / 2 - (rect.top + rect.height * 0.42);
      const end = Math.max(0.04, (bag.height * 1.6) / rect.height);
      await clone.animate(
        [
          { transform: "translate(0, 0) scale(1)", opacity: 1 },
          {
            offset: 0.45,
            transform: `translate(${dx * 0.45}px, ${dy * 0.45 - 90 * u}px) scale(${(1 + end) * 0.42})`,
            opacity: 1,
          },
          { transform: `translate(${dx}px, ${dy}px) scale(${end})`, opacity: 0.35 },
        ],
        { duration: 820, easing: "cubic-bezier(.55,.05,.35,1)", fill: "forwards" },
      ).finished;
    } finally {
      clone.remove();
    }
  };
}

export function bounceBag() {
  if (prefersReducedMotion()) return;
  const bag = findBag();
  bag?.querySelector("svg")?.animate(
    [
      { transform: "none" },
      { transform: "scale(1.22) rotate(-6deg)", offset: 0.35 },
      { transform: "scale(.94)", offset: 0.7 },
      { transform: "none" },
    ],
    { duration: 520, easing: "ease-out" },
  );
  // Le badge n’existe qu’après le premier ajout : on attend le rendu.
  requestAnimationFrame(() =>
    bag?.querySelector("[data-badge]")?.animate(
      [{ transform: "scale(1)" }, { transform: "scale(1.45)" }, { transform: "scale(1)" }],
      { duration: 500, easing: "cubic-bezier(.3,1.6,.5,1)" },
    ),
  );
}
