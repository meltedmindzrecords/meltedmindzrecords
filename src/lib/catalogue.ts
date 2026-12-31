/**
 * Campaign status line for a release (Direction C energy inside the
 * verbatim Rebellion structure). Catalogue codes/archive were removed
 * Dec 31, 2026 -- Rebellion has no catalogue surface, so MMR doesn't
 * either. Release data itself is untouched in Admin/Artist Tools.
 */
export function campaignStatus(upcoming: boolean, releaseDate: string): string {
  if (!upcoming) return "Available now";
  return releaseDate ? `Out ${releaseDate}` : "Coming soon";
}

