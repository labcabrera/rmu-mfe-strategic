import { Dispatch, FC, SetStateAction, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Box, Chip, List, ListItemButton, Stack, Tooltip, Typography } from '@mui/material';
import {
  AddButton,
  Character,
  CharacterTrait,
  EmptyState,
  LoadingState,
  Panel,
  StrategicGame,
  TraitTypeChip,
  useTraitName,
} from '@labcabrera-rmu/rmu-react-shared-lib';
import { toRoman } from '../../../services/roman-number-service';
import MissingReferenceChip from '../../../shared/chips/MissingReferenceChip';
import AddTraitDialog from './AddTraitDialog';
import CharacterViewTraitDialog from './CharacterViewTraitDialog';
import { useTraitSpecializationLabel } from './use-trait-specialization-label';

/** Traits of the character: name and tier, specialization, type, source and the development points paid. */
const CharacterViewTraits: FC<{
  character: Character;
  setCharacter: Dispatch<SetStateAction<Character | undefined>>;
  strategicGame?: StrategicGame;
}> = ({ character, setCharacter, strategicGame }) => {
  const { t } = useTranslation();
  const traitName = useTraitName();
  const [openAddTraitDialog, setOpenAddTraitDialog] = useState(false);
  const [openTraitDialog, setOpenTraitDialog] = useState(false);
  const [characterTrait, setCharacterTrait] = useState<CharacterTrait>();
  const specializationLabel = useTraitSpecializationLabel(character?.traits ?? []);

  if (!character) return <LoadingState />;

  const linkedTalentName = (traitId: string) => {
    const talent = character.traits.find((owned) => owned.traitId === traitId);
    return traitName(traitId, talent?.traitName);
  };

  const handleTraitView = (trait: CharacterTrait) => {
    setCharacterTrait(trait);
    setOpenTraitDialog(true);
  };

  return (
    <>
      <Panel title={t('traits')} extra={<AddButton onClick={() => setOpenAddTraitDialog(true)} />}>
        {character.traits.length === 0 ? (
          <EmptyState dense title={t('character-no-traits')} />
        ) : (
          <List dense disablePadding>
            {character.traits.map((trait, index) => (
              <ListItemButton
                key={`${trait.traitId}-${trait.specialization ?? ''}-${trait.source ?? ''}-${index}`}
                onClick={() => handleTraitView(trait)}
                divider={index < character.traits.length - 1}
                sx={{ gap: 1, flexWrap: { xs: 'wrap', sm: 'nowrap' }, px: 1 }}
              >
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap>
                    {traitName(trait.traitId, trait.traitName)} {toRoman(trait.tier)}
                  </Typography>
                  {trait.specialization && (
                    <Typography variant="caption" color="text.secondary" noWrap component="div">
                      {specializationLabel(trait.specialization)}
                    </Typography>
                  )}
                  {trait.linkedTo && (
                    <Typography variant="caption" color="text.secondary" noWrap component="div">
                      {t('trait-linked-to', { talent: linkedTalentName(trait.linkedTo.traitId) })}
                    </Typography>
                  )}
                </Box>
                <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', flex: 'none' }}>
                  {trait.source === 'race' && (
                    <Chip label={t('trait-source-race')} size="small" color="primary" variant="outlined" />
                  )}
                  {trait.source === 'recruit' && (
                    <Tooltip title={t('trait-source-recruit-help')}>
                      <Chip label={t('trait-source-recruit')} size="small" color="primary" variant="outlined" />
                    </Tooltip>
                  )}
                  {trait.missingReference && <MissingReferenceChip />}
                  {/* Spec 077: a flaw waiting for the game master, a restricted trait */}
                  {trait.pendingApproval && (
                    <Tooltip title={t('trait-pending-approval-help')}>
                      <Chip label={t('trait-pending-approval')} size="small" color="warning" />
                    </Tooltip>
                  )}
                  {trait.restricted && (
                    <Tooltip title={trait.restricted.note || t('trait-restricted-help')}>
                      <Chip label={t('trait-restricted')} size="small" variant="outlined" />
                    </Tooltip>
                  )}
                  <TraitTypeChip isTalent={trait.isTalent} />
                  {trait.source !== 'race' && <TraitPaidChip trait={trait} />}
                </Stack>
              </ListItemButton>
            ))}
          </List>
        )}
      </Panel>
      <AddTraitDialog
        character={character}
        setCharacter={setCharacter}
        strategicGame={strategicGame}
        open={openAddTraitDialog}
        onClose={() => setOpenAddTraitDialog(false)}
      />
      {characterTrait && (
        <CharacterViewTraitDialog
          character={character}
          setCharacter={setCharacter}
          characterTrait={characterTrait}
          strategicGame={strategicGame}
          open={openTraitDialog}
          onClose={() => setOpenTraitDialog(false)}
        />
      )}
    </>
  );
};

/** Development points the trait cost (returned ones for flaws), with the pools in a tooltip when they are known. */
const TraitPaidChip: FC<{ trait: CharacterTrait }> = ({ trait }) => {
  const { t } = useTranslation();
  const cost = trait.cost || 0;
  const label = cost < 0 ? t('trait-dp-returned', { dp: -cost }) : t('trait-dp-paid', { dp: cost });
  const paid = trait.paidWith;
  const breakdown = paid
    ? (['normal', 'bonus', 'flaw'] as const)
        .filter((pool) => paid[pool] !== 0)
        .map((pool) => `${t(`trait-pool-${pool}`)}: ${Math.abs(paid[pool])}`)
        .join(' · ')
    : '';
  const chip = <Chip size="small" variant="outlined" label={label} />;
  return breakdown ? <Tooltip title={breakdown}>{chip}</Tooltip> : chip;
};

export default CharacterViewTraits;
