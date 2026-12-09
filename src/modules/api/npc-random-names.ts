import { AuthContextProps } from 'react-oidc-context';
import { apiNpcNamesUrl as apiNpcNames, callApi } from '@labcabrera-rmu/rmu-react-shared-lib';

/** The race whose name is asked for: its name (`Easterling`, not translated) and its archetype (`human`). */
export interface NameRace {
  name?: string;
  archetype?: string;
}

export interface NameQuery {
  race?: NameRace;
  gender?: string;
  /** A name culture (`slavic`) or a tag of several (`tolkien`); none for the race's defaults. */
  tag?: string;
}

/** A name culture that a race can ask for (workspace spec 120). */
export interface NameCulture {
  culture: string;
  tags: string[];
  source: 'invented' | 'historical' | 'tolkien';
  default: boolean;
  count: number;
}

/** The query string of rmu-api-npc-names: only the values that are set, encoded. */
export const namesQueryString = ({ race, gender, tag }: NameQuery): string => {
  const params = new URLSearchParams();
  if (race?.name) params.set('race', race.name);
  if (race?.archetype) params.set('archetype', race.archetype);
  params.set('gender', gender || 'male');
  if (tag) params.set('tag', tag);
  return params.toString();
};

export async function fetchRandomName(query: NameQuery, auth: AuthContextProps): Promise<string> {
  const response = await callApi(auth, `${apiNpcNames}/random-names?${namesQueryString(query)}`, { method: 'GET' });
  return response.name;
}

export async function fetchNameCultures(query: Omit<NameQuery, 'tag'>, auth: AuthContextProps): Promise<NameCulture[]> {
  return callApi(auth, `${apiNpcNames}/random-names/cultures?${namesQueryString(query)}`, { method: 'GET' });
}
