export const OTHER_CITY = "Autre";

export const CITIES = [
  "Agadir", "Aïn Harrouda", "Al Hoceïma", "Asilah", "Azemmour", "Azilal", "Azrou",
  "Béni Mellal", "Benguerir", "Benslimane", "Berkane", "Berrechid", "Bouskoura",
  "Bouznika", "Casablanca", "Chefchaouen", "Dakhla", "El Hajeb", "El Jadida",
  "El Kelaâ des Sraghna", "Errachidia", "Essaouira", "Fès", "Figuig", "Fnideq",
  "Fquih Ben Salah", "Guelmim", "Guercif", "Ifrane", "Imouzzer Kandar", "Inezgane",
  "Jerada", "Kénitra", "Khémisset", "Khénifra", "Khouribga", "Ksar El Kébir",
  "Laâyoune", "Larache", "Marrakech", "Martil", "M'diq", "Meknès", "Midelt",
  "Mohammédia", "Nador", "Ouarzazate", "Ouazzane", "Oued Zem", "Oujda", "Rabat",
  "Safi", "Salé", "Sefrou", "Settat", "Sidi Bennour", "Sidi Ifni", "Sidi Kacem",
  "Sidi Slimane", "Skhirat", "Tan-Tan", "Tanger", "Taourirt", "Taroudant", "Taza",
  "Témara", "Tétouan", "Tinghir", "Tiznit", "Youssoufia", "Zagora",
] as const;

/** Compare sans tenir compte des accents, de la casse ni de la ponctuation. */
export function fold(text: string) {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}
