/** Même calcul que la variable CSS --u (voir globals.css), en pixels. */
export function designUnit(height = window.innerHeight) {
  return window.innerWidth <= 820
    ? Math.min(window.innerWidth / 390, height / 780)
    : Math.min(window.innerWidth / 1440, height / 900);
}
