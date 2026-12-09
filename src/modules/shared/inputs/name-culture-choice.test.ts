import { describe, expect, it } from 'vitest';
import { NameCulture, namesQueryString } from '../../api/npc-random-names';
import { cultureChoices, validCultureChoice } from './name-culture-choice';

const culture = (id: string, tags: string[] = [id], isDefault = false): NameCulture => ({
  culture: id,
  tags,
  source: 'historical',
  default: isDefault,
  count: 10,
});

describe('random names (workspace spec 120)', () => {
  it('sends the race name, its archetype, the sex and the tag, encoded', () => {
    expect(namesQueryString({ race: { name: 'Black Numenorean', archetype: 'high-human' }, gender: 'female', tag: 'tolkien' })).toBe(
      'race=Black+Numenorean&archetype=high-human&gender=female&tag=tolkien'
    );
    expect(namesQueryString({})).toBe('gender=male');
  });

  it('offers Tolkien only when a culture of the family has it', () => {
    expect(cultureChoices([culture('easterling', ['easterling', 'tolkien'], true), culture('slavic')])).toEqual([
      'tolkien',
      'easterling',
      'slavic',
    ]);
    expect(cultureChoices([culture('orkish')])).toEqual(['orkish']);
  });

  it('forgets a choice that the race does not offer', () => {
    const cultures = [culture('slavic'), culture('greek')];
    expect(validCultureChoice('greek', cultures)).toBe('greek');
    expect(validCultureChoice('quenya', cultures)).toBeUndefined();
    expect(validCultureChoice(undefined, cultures)).toBeUndefined();
  });
});
