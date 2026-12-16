/**
 * How LONG a film a model writes is, and how much scroll it is given.
 *
 * In a module of its own, with no import: the page's preamble (lib/muse.ts) and
 * the placement instruction read the scroll travel, and neither may pull in the
 * model call that lib/video/filmBrief.ts makes.
 */

/** Where a film goes. An opening is scrolled through at the top of the page. */
export type FilmPlace = 'opening' | 'section'

/**
 * The window a film's length is held to, and the length a film has when nobody
 * chose one — which depends on WHERE it goes (the user, 2026-12-16: "la
 * longueur peut varier selon la position de la vidéo. Si c'est un film en héro
 * alors il doit être plus court"). An opening stands between the visitor and
 * the page: every second of it is scroll they must spend before the first
 * section, so it is short. A film in a section is watched where it is, and has
 * the room for the dive. Twelve seconds whatever the place is what every film
 * was until then.
 */
export const FILM_SECONDS = { min: 4, max: 20, opening: 7, section: 12 } as const

/** The length a film has by default in a place. */
export function defaultFilmSeconds(place: FilmPlace | undefined): number {
  return (place ?? 'opening') === 'opening' ? FILM_SECONDS.opening : FILM_SECONDS.section
}

/**
 * How much scroll a film of that length is scrubbed over, in viewport heights —
 * `<ScrollSequence height>`. It was 300 for every film, so shortening a hero's
 * film alone changed nothing a visitor feels: the same three screens of
 * scrolling stood before the page, with less happening in them. Thirty
 * viewport-heights a second, held between a screen and a half (under it a film
 * flashes past one flick of the wheel) and the three screens it always was.
 */
export function scrollTravelFor(seconds: number | null | undefined): number {
  const s = Number(seconds)
  if (!Number.isFinite(s) || s <= 0) return 300
  return Math.round(Math.max(150, Math.min(300, s * 30)) / 10) * 10
}
