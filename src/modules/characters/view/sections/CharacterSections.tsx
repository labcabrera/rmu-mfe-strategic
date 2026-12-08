import { Dispatch, SetStateAction, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Box, Chip, Stack } from '@mui/material';
import {
  AttackCard,
  Character,
  ChipRow,
  formatBonus,
  Panel,
  ResistanceList,
  StatBlock,
  StrategicGame,
  useSpecializationLabel,
  useTraitName,
} from '@labcabrera-rmu/rmu-react-shared-lib';
import CharacterViewMovement from '../CharacterViewMovement';
import CharacterEquipmentButtons from '../items/CharacterEquipmentButtons';
import CharacterEquipmentPanel from '../items/CharacterEquipmentPanel';
import CharacterViewStats from '../stats/CharacterViewStats';
import CharacterViewTraits from '../traits/CharacterViewTraits';
import { useTraitSpecializationLabel } from '../traits/use-trait-specialization-label';
import CharacterViewExperience from '../xp/CharacterViewXp';
import {
  Bento,
  DefensePanel,
  formatFumble,
  formatMeleeRange,
  LoadPanel,
  Row,
  span,
  useAttackView,
} from './CharacterPanels';

export const characterSectionIds = [
  'overview',
  'attributes',
  'skills',
  'combat',
  'health',
  'equipment',
  'magic',
  'progression',
] as const;
export type CharacterSectionId = (typeof characterSectionIds)[number];

type SectionProps = {
  character: Character;
  setCharacter: Dispatch<SetStateAction<Character | undefined>>;
  strategicGame?: StrategicGame;
};

const TOP_SKILLS = 6;

/** Dashboard of the whole sheet: every card links to the section with the full data. */
export const CharacterOverview = ({
  character,
  strategicGame,
  go,
}: Omit<SectionProps, 'setCharacter'> & { go: (id: CharacterSectionId) => void }) => {
  const { t } = useTranslation();
  // Spec 050: specializations are catalog keys shown by their name
  const specializationLabel = useSpecializationLabel();
  const traitName = useTraitName();
  const traitSpecializationLabel = useTraitSpecializationLabel(character.traits);
  const attackView = useAttackView();
  const seeAll = (id: CharacterSectionId) => ({ label: t('see-all'), onClick: () => go(id) });
  const topSkills = [...character.skills].sort((a, b) => b.totalBonus - a.totalBonus).slice(0, TOP_SKILLS);
  return (
    <Bento>
      <Box sx={span(12, 8)}>
        <Panel title={t('statistics')} action={seeAll('attributes')}>
          <StatBlock statistics={character.statistics} />
        </Panel>
      </Box>
      <Box sx={span(6, 4)}>
        <Panel title={t('resistances')} action={seeAll('attributes')}>
          <ResistanceList resistances={character.resistances} />
        </Panel>
      </Box>
      <Box sx={span(6, 4, 3)}>
        <Panel title={t('defense')} action={seeAll('combat')}>
          <DefensePanel character={character} />
        </Panel>
      </Box>
      <Box sx={span(12, 8, 9)}>
        <Panel title={t('attacks')} action={seeAll('combat')}>
          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 1.5 }}>
            {character.attacks.map((attack) => (
              <AttackCard
                key={`${attack.attackName}-${attack.type}`}
                attack={attackView(attack)}
                meleeRangeLabel={formatMeleeRange(attack, strategicGame)}
                fumbleLabel={formatFumble(attack)}
                dense
              />
            ))}
          </Box>
        </Panel>
      </Box>
      <Box sx={span(6, 6)}>
        <Panel title={t('top-skills')} action={seeAll('skills')}>
          {topSkills.map((skill) => (
            <Row
              key={skill.id}
              label={
                skill.specialization
                  ? `${t(skill.skillId)} (${specializationLabel(skill.specialization)})`
                  : t(skill.skillId)
              }
              value={formatBonus(skill.totalBonus)}
            />
          ))}
        </Panel>
      </Box>
      <Box sx={span(6, 3)}>
        <Panel title={t('equipment')} action={seeAll('equipment')}>
          <LoadPanel character={character} />
        </Panel>
      </Box>
      <Box sx={span(12, 3)}>
        <Panel title={t('traits')} action={seeAll('attributes')}>
          <ChipRow>
            {character.traits.map((trait) => (
              <Chip
                key={`${trait.traitId}-${trait.specialization ?? ''}`}
                label={
                  trait.specialization
                    ? `${traitName(trait.traitId, trait.traitName)} (${traitSpecializationLabel(trait.specialization)})`
                    : traitName(trait.traitId, trait.traitName)
                }
                color={trait.isTalent ? 'primary' : 'default'}
                variant={trait.isTalent ? 'outlined' : 'filled'}
              />
            ))}
          </ChipRow>
        </Panel>
      </Box>
    </Bento>
  );
};

/** Stats (with their level up), resistances and traits. */
export const CharacterAttributes = ({ character, setCharacter, strategicGame }: SectionProps) => {
  const { t } = useTranslation();
  return (
    <Bento>
      <Box sx={span(12, 8)}>
        <Panel title={t('statistics')}>
          <CharacterViewStats character={character} setCharacter={setCharacter} strategicGame={strategicGame} />
        </Panel>
      </Box>
      <Box sx={span(12, 4)}>
        <Panel title={t('resistances')}>
          <ResistanceList resistances={character.resistances} />
        </Panel>
      </Box>
      <Box sx={span(12, 12)}>
        <CharacterViewTraits character={character} setCharacter={setCharacter} strategicGame={strategicGame} />
      </Box>
    </Bento>
  );
};

/** Attacks, defense, and movement with its pace table. */
export const CharacterCombat = ({ character, strategicGame }: Omit<SectionProps, 'setCharacter'>) => {
  const { t } = useTranslation();
  const attackView = useAttackView();
  return (
    <Bento>
      <Box sx={span(12, 8, 9)}>
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 2 }}>
          {character.attacks.map((attack) => (
            <AttackCard
              key={`${attack.attackName}-${attack.type}`}
              attack={attackView(attack)}
              meleeRangeLabel={formatMeleeRange(attack, strategicGame)}
              fumbleLabel={formatFumble(attack)}
            />
          ))}
        </Box>
      </Box>
      <Box sx={span(12, 4, 3)}>
        <Panel title={t('defense')}>
          <DefensePanel character={character} />
        </Panel>
      </Box>
      {strategicGame && (
        <Box sx={span(12, 12)}>
          <Panel title={t('movement')}>
            <CharacterViewMovement character={character} strategicGame={strategicGame} />
          </Panel>
        </Box>
      )}
    </Bento>
  );
};

/** Equipment slots, carried and stored items, and gold. A treasure awarded from the buttons reloads the items. */
export const CharacterEquipment = ({ character, setCharacter, strategicGame }: SectionProps) => {
  const [refreshKey, setRefreshKey] = useState(0);
  return (
    <Stack spacing={2}>
      <CharacterEquipmentButtons
        character={character}
        strategicGame={strategicGame}
        onChanged={() => setRefreshKey((key) => key + 1)}
      />
      <CharacterEquipmentPanel
        character={character}
        setCharacter={setCharacter}
        strategicGame={strategicGame}
        refreshKey={refreshKey}
      />
    </Stack>
  );
};

/** Experience and level. */
export const CharacterProgression = ({ character, setCharacter, strategicGame }: SectionProps) => (
  <Stack spacing={2}>
    {strategicGame && (
      <CharacterViewExperience character={character} strategicGame={strategicGame} setCharacter={setCharacter} />
    )}
  </Stack>
);
