import { crop, SHEETS, type View } from "@/lib/garments";
import { designUnit } from "@/lib/design-unit";

/** Écart des voisins selon leur distance à la pièce survolée. */
const SPREAD = [0, 50, 24, 9, 0];
const DRAG_THRESHOLD = 6;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

const loaded = new Map<View, Promise<void>>();

/** Une promesse par planche, tenue quand l’image est chargée et décodée. */
export function loadSheet(view: View) {
  let promise = loaded.get(view);
  if (!promise) {
    const image = new Image();
    image.src = SHEETS[view];
    promise = image.decode().catch(() => {
      // Autorise un nouvel essai si le réseau a coupé.
      loaded.delete(view);
    });
    loaded.set(view, promise);
  }
  return promise;
}

type Piece = {
  root: HTMLElement;
  drop: HTMLElement;
  sway: HTMLElement;
  shadow: HTMLElement;
  side: HTMLElement;
  front: HTMLElement;
  angle: number;
  speed: number;
  offset: number;
  x: number;
  y: number;
};

export type Origin = { x: number; y: number; height: number };

type Elements = {
  hero: HTMLElement;
  stage: HTMLElement;
  pieces: HTMLElement[];
  curves: SVGPathElement[];
  thumb: HTMLElement;
};

/**
 * Moteur du rail. La position de défilement de la page est la seule source de
 * vérité : la molette, le glisser, l’élan et les flèches déplacent la page, et la
 * boucle ci-dessous fait suivre la tringle. Aucun état React n’est touché ici.
 */
export class RailEngine {
  private readonly abort = new AbortController();
  private readonly pieces: Piece[];
  private readonly reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  private readonly timers: number[] = [];
  private readonly observers: { disconnect(): void }[] = [];

  private u = 1;
  private width = 0;
  private params = { top: 270, sag: 74, gap: 121, scale: 0.455, start: 113 };
  /** Course de la tringle, et course de défilement correspondante, en pixels. */
  private maxScroll = 0;
  private range = 0;
  private heroTop = 0;

  private current = 0;
  private velocity = 0;
  private hovered = -1;
  private frame = 0;
  private last = 0;
  private onScreen = true;

  private drag: { id: number; startX: number; startTarget: number; lastX: number; lastT: number; speed: number } | null =
    null;
  private dragging = false;
  private suppressClick = false;

  constructor(
    private readonly el: Elements,
    private readonly onHover: (index: number) => void,
  ) {
    this.pieces = el.pieces.map((root) => ({
      root,
      drop: root.querySelector<HTMLElement>(".drop")!,
      sway: root.querySelector<HTMLElement>(".sway")!,
      shadow: root.querySelector<HTMLElement>(".floor-shadow")!,
      side: root.querySelector<HTMLElement>('.face[data-view="side"]')!,
      front: root.querySelector<HTMLElement>('.face[data-view="front"]')!,
      angle: 0,
      speed: 0,
      offset: 0,
      x: 0,
      y: 0,
    }));
    this.layout();
    this.current = this.target();
    this.place();
    this.listen();
    this.resume();
  }

  destroy() {
    this.abort.abort();
    this.pause();
    this.timers.forEach((id) => window.clearTimeout(id));
    this.observers.forEach((observer) => observer.disconnect());
  }

  /* ---------- Mise en page ---------- */

  private layout() {
    const { stage, hero } = this.el;
    const width = stage.clientWidth;
    const height = stage.clientHeight;
    if (width === 0 || height === 0) return;
    const css = getComputedStyle(stage);
    const read = (name: string) => parseFloat(css.getPropertyValue(name));
    this.params = {
      top: read("--rail-top"),
      sag: read("--rail-sag"),
      gap: read("--gap"),
      scale: read("--gs"),
      start: read("--start"),
    };
    this.width = width;
    this.u = designUnit(height);
    const { start, gap } = this.params;
    this.maxScroll = Math.max(0, (2 * start + (this.pieces.length - 1) * gap) * this.u - width);
    this.range = Math.max(0, hero.offsetHeight - height);
    this.heroTop = hero.getBoundingClientRect().top + window.scrollY;

    const y0 = this.railY(0);
    const yc = 2 * this.railY(width / 2) - y0;
    [4, 0, -1.3].forEach((dy, i) => {
      const d = dy * this.u;
      this.el.curves[i]?.setAttribute("d", `M0 ${y0 + d} Q${width / 2} ${yc + d} ${width} ${y0 + d}`);
    });
  }

  private railY(x: number) {
    const t = (x - this.width / 2) / (this.width / 2);
    return (this.params.top + this.params.sag * (1 - t * t)) * this.u;
  }

  /** Position voulue de la tringle, lue dans le défilement de la page. */
  private target() {
    if (this.range === 0) return 0;
    return clamp((window.scrollY - this.heroTop) / this.range, 0, 1) * this.maxScroll;
  }

  /** Seule façon de déplacer la tringle : faire défiler la page. */
  private scrollRailTo(target: number) {
    if (this.maxScroll === 0) return;
    const progress = clamp(target, 0, this.maxScroll) / this.maxScroll;
    window.scrollTo({ top: this.heroTop + progress * this.range, behavior: "instant" });
  }

  /* ---------- Boucle ---------- */

  private resume() {
    if (this.frame || !this.onScreen || document.hidden) return;
    this.last = performance.now();
    this.frame = requestAnimationFrame(this.tick);
  }

  private pause() {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
  }

  private readonly tick = (now: number) => {
    const dt = clamp((now - this.last) / 16.667, 0.01, 3);
    this.last = now;
    const still = this.reduced.matches;
    const target = this.target();
    const before = this.current;
    this.current = still ? target : before + (target - before) * (1 - (1 - 0.085) ** dt);
    this.velocity = (this.current - before) / dt;

    const lean = clamp(-this.velocity * 0.22, -7, 7);
    const ease = still ? 1 : 1 - (1 - 0.16) ** dt;
    const spread = (this.params.scale / 0.48) * this.u;
    this.pieces.forEach((piece, i) => {
      if (still) {
        piece.angle = 0;
      } else {
        piece.speed += (lean - piece.angle) * 0.05 * dt;
        piece.speed *= 0.88 ** dt;
        piece.angle += piece.speed * dt;
      }
      const d = i - this.hovered;
      const room = this.hovered < 0 ? 0 : Math.sign(d) * SPREAD[Math.min(Math.abs(d), 4)] * spread;
      piece.offset += (room - piece.offset) * ease;
    });
    this.place();
    this.frame = requestAnimationFrame(this.tick);
  };

  private place() {
    const { start, gap } = this.params;
    this.pieces.forEach((piece, i) => {
      piece.x = (start + i * gap) * this.u - this.current + piece.offset;
      piece.y = this.railY(piece.x) - 3 * this.u;
      piece.root.style.transform = `translate3d(${piece.x.toFixed(2)}px, ${piece.y.toFixed(2)}px, 0)`;
      piece.sway.style.transform = `rotate(${piece.angle.toFixed(3)}deg)`;
    });
    const progress = this.maxScroll === 0 ? 0 : this.current / this.maxScroll;
    this.el.thumb.style.left = `${(progress * 42).toFixed(2)}%`;
  }

  /* ---------- Gestes ---------- */

  private listen() {
    const { stage, hero } = this.el;
    const { signal } = this.abort;

    const resize = new ResizeObserver(() => {
      this.layout();
      this.place();
    });
    resize.observe(stage);
    resize.observe(hero);
    const visible = new IntersectionObserver(([entry]) => {
      this.onScreen = entry.isIntersecting;
      if (this.onScreen) this.resume();
      else this.pause();
    });
    visible.observe(stage);
    this.observers.push(resize, visible);

    document.addEventListener(
      "visibilitychange",
      () => (document.hidden ? this.pause() : this.resume()),
      { signal },
    );

    // La molette verticale reste native. Un geste surtout horizontal fait défiler la page.
    stage.addEventListener(
      "wheel",
      (event) => {
        if (event.ctrlKey || Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
        event.preventDefault();
        const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? this.width : 1;
        this.scrollRailTo(this.target() + event.deltaX * unit * 0.9);
      },
      { passive: false, signal },
    );

    stage.addEventListener("pointerdown", (event) => this.startDrag(event), { signal });
    stage.addEventListener("pointermove", (event) => this.moveDrag(event), { signal });
    stage.addEventListener("pointerup", () => this.endDrag(true), { signal });
    stage.addEventListener("pointercancel", () => this.endDrag(false), { signal });
    stage.addEventListener("dragstart", (event) => event.preventDefault(), { signal });
    stage.addEventListener(
      "click",
      (event) => {
        if (!this.suppressClick) return;
        this.suppressClick = false;
        event.preventDefault();
        event.stopPropagation();
      },
      { capture: true, signal },
    );

    window.addEventListener(
      "keydown",
      (event) => {
        if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
        if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
        if (!this.onScreen || stage.inert) return;
        const focused = document.activeElement;
        if (focused?.closest("input, textarea, select, [role=dialog]")) return;
        event.preventDefault();
        const step = this.params.gap * this.u;
        this.scrollRailTo(this.target() + (event.key === "ArrowRight" ? step : -step));
      },
      { signal },
    );
  }

  private startDrag(event: PointerEvent) {
    this.suppressClick = false;
    if (event.button !== 0 || !(event.target as Element).closest("[data-rail-surface]")) return;
    this.drag = {
      id: event.pointerId,
      startX: event.clientX,
      startTarget: this.target(),
      lastX: event.clientX,
      lastT: event.timeStamp,
      speed: 0,
    };
  }

  private moveDrag(event: PointerEvent) {
    const drag = this.drag;
    if (!drag || event.pointerId !== drag.id) return;
    const dx = event.clientX - drag.startX;
    if (!this.dragging) {
      if (Math.abs(dx) <= DRAG_THRESHOLD) return;
      this.dragging = true;
      this.setHover(-1);
      this.el.stage.setPointerCapture(event.pointerId);
      this.el.stage.dataset.dragging = "";
    }
    const elapsed = event.timeStamp - drag.lastT;
    if (elapsed > 0) {
      drag.speed = drag.speed * 0.4 + ((event.clientX - drag.lastX) / elapsed) * 0.6;
      drag.lastX = event.clientX;
      drag.lastT = event.timeStamp;
    }
    this.scrollRailTo(drag.startTarget - dx * 1.15);
  }

  private endDrag(fling: boolean) {
    const drag = this.drag;
    this.drag = null;
    if (!drag || !this.dragging) return;
    this.dragging = false;
    delete this.el.stage.dataset.dragging;
    this.suppressClick = fling;
    // Un doigt resté immobile avant de se lever ne lance pas la tringle.
    const idle = performance.now() - drag.lastT > 80;
    if (fling && !idle) this.scrollRailTo(this.target() - drag.speed * 260);
  }

  /* ---------- Commandes du composant ---------- */

  get isDragging() {
    return this.dragging;
  }

  get hoveredIndex() {
    return this.hovered;
  }

  setHover(index: number) {
    if (index === this.hovered || (index >= 0 && this.dragging)) return;
    this.pieces[this.hovered]?.root.classList.remove("hov");
    this.hovered = index;
    this.pieces[index]?.root.classList.add("hov");
    this.onHover(index);
  }

  /** Amène une pièce au centre, pour la navigation au clavier. */
  reveal(index: number) {
    const { start, gap } = this.params;
    this.scrollRailTo((start + index * gap) * this.u - this.width / 2);
  }

  /** Position du crochet à l’écran et hauteur de la face visible. */
  originOf(index: number, garment: number): Origin {
    const { root, front } = this.pieces[index];
    const hook = root.getBoundingClientRect();
    if (index === this.hovered) {
      const rect = front.getBoundingClientRect();
      if (rect.width > 1) return { x: rect.left + rect.width / 2, y: rect.top, height: rect.height };
    }
    return { x: hook.left, y: hook.top, height: crop(garment, "side").height * this.params.scale * this.u };
  }

  setHidden(index: number, hidden: boolean) {
    const piece = this.pieces[index];
    if (!piece) return;
    // Le bouton reste en place : il doit pouvoir reprendre le focus pendant le vol de retour.
    piece.drop.style.visibility = piece.shadow.style.visibility = hidden ? "hidden" : "";
  }

  /** La pièce retrouve son crochet après l’ajout au panier. */
  rehang(index: number) {
    const piece = this.pieces[index];
    if (!piece) return;
    this.setHidden(index, false);
    if (this.reduced.matches) return;
    piece.drop.animate(
      [
        { transform: `translateY(${-24 * this.u}px)`, opacity: 0 },
        { transform: "none", opacity: 1 },
      ],
      { duration: 520, delay: 260, easing: "cubic-bezier(.2,.9,.3,1)", fill: "backwards" },
    );
    this.timers.push(window.setTimeout(() => (piece.speed += 1.4), 260));
  }

  /** Les vêtements tombent un à un sur leur crochet, chacun avec son ombre. */
  playIntro() {
    if (this.reduced.matches) return;
    this.pieces.forEach((piece, i) => {
      const timing = { duration: 620, delay: i * 70, easing: "cubic-bezier(.2,.9,.3,1)", fill: "backwards" } as const;
      piece.drop.animate(
        [
          { transform: `translateY(${-42 * this.u}px)`, opacity: 0, filter: "blur(6px)" },
          { transform: "none", opacity: 1, filter: "blur(0)" },
        ],
        timing,
      );
      piece.shadow.animate([{ opacity: 0 }, { opacity: 1 }], timing);
      this.timers.push(
        window.setTimeout(() => (piece.speed += i % 2 === 0 ? 1.6 : -1.6), i * 70 + 420),
      );
    });
  }
}
