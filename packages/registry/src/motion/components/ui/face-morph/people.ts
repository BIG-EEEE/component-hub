/**
 * The two people shown in the About hero, in the order their portraits morph (first = the portrait
 * that is showing when the page opens). Names and roles supplied by the owner, 2026-10-31. The hero
 * caption shows `title` with a small "Co-founder" tag; `role` is the full sentence used for screen
 * readers and structured data.
 */
const people = [
  { name: "Emmanuel", title: "Lead full-stack developer" },
  { name: "Prince", title: "Lead full-stack marketing developer" },
] as const;

export const founders = people.map((p) => ({ ...p, role: `${p.title} and co-founder` }));
