/**
 * photo-name.ts — the one naming rule, so the proposal and its check cannot disagree.
 *
 * The plan proposes `<album-slug>-<stem>`; the album is readable in the name, which is
 * what makes a flat folder list legible. Two cases the first pass did not have and a
 * second pass does:
 *
 *   - a file **already named** by this rule keeps its name: `bw-copy-of-mass-0002` in
 *     album `Bw` is not renamed to `bw-bw-copy-of-mass-0002`;
 *   - a stem that carries the slug **twice** (a first pass over a first pass) is
 *     reduced to one. `345-grid-345-grid-0028` is `345-grid-0028`.
 */

/** Lowercase, strips accents, and keeps only letters, digits and single dashes. */
export function slugOf(text: string, limit = 40): string {
  const slug = text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return limit > 0 ? slug.slice(0, limit) || "unnamed" : slug;
}

/** The stem with every copy of the album slug removed from its front. */
export function stripSlugPrefix(stem: string, albumSlug: string): string {
  let out = stem;
  const prefix = `${albumSlug}-`;
  while (out.toLowerCase().startsWith(prefix)) out = out.slice(prefix.length);
  return out || stem;
}

/** The proposed filename: album slug, then the stem, then the file's own extension. */
export function proposedName(album: string, stem: string, ext: string): string {
  const albumSlug = slugOf(album);
  return `${albumSlug}-${stripSlugPrefix(stem, albumSlug)}${ext.toLowerCase()}`;
}
