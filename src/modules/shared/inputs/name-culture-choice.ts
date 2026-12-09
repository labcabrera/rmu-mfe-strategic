import type { NameCulture } from '../../api/npc-random-names';

/** The tag that asks for every culture of Tolkien of the race's family. */
export const TOLKIEN_TAG = 'tolkien';

const storageKey = (raceName: string) => `rmu.random-name.culture.${raceName}`;

/** The name culture last chosen for a race, kept in the browser; none for the race's defaults. */
export const readCultureChoice = (raceName: string | undefined): string | undefined => {
  if (!raceName) return undefined;
  try {
    return localStorage.getItem(storageKey(raceName)) ?? undefined;
  } catch {
    return undefined;
  }
};

export const writeCultureChoice = (raceName: string | undefined, tag: string | undefined): void => {
  if (!raceName) return;
  try {
    if (tag) localStorage.setItem(storageKey(raceName), tag);
    else localStorage.removeItem(storageKey(raceName));
  } catch {
    // localStorage may be unavailable (private mode, blocked storage): the choice lasts while the form is open
  }
};

/** The choices of the menu: Tolkien when the family has a culture of Tolkien, then every culture. */
export const cultureChoices = (cultures: NameCulture[]): string[] => [
  ...(cultures.some((culture) => culture.tags.includes(TOLKIEN_TAG)) ? [TOLKIEN_TAG] : []),
  ...cultures.map((culture) => culture.culture),
];

/** A chosen tag that the race still offers, or none (its defaults) when the race changed and does not have it. */
export const validCultureChoice = (tag: string | undefined, cultures: NameCulture[]): string | undefined =>
  tag && cultureChoices(cultures).includes(tag) ? tag : undefined;
