import { FC } from 'react';
import { useTranslation } from 'react-i18next';
import { Chip, Stack, Typography } from '@mui/material';
import { Recruit, recruitFlawCost, StrategicGame, useTraitName } from '@labcabrera-rmu/rmu-react-shared-lib';
import { resolveOptions } from '../../../services/game-rules';
import { toRoman } from '../../../services/roman-number-service';

/** The random flaws of a recruit (workspace spec 117) with the development points the campaign gives back for them. */
const RecruitFlaws: FC<{ recruit: Recruit; game: StrategicGame }> = ({ recruit, game }) => {
  const { t } = useTranslation();
  const traitName = useTraitName();
  const { warbandFlawPoints } = resolveOptions(game.options);
  if (!recruit.flaws?.length) return null;
  return (
    <Stack direction="row" sx={{ gap: 0.75, alignItems: 'center', flexWrap: 'wrap' }}>
      <Typography variant="body2" color="text.secondary">
        {t('flaws')}
      </Typography>
      {recruit.flaws.map((flaw) => {
        const name = [traitName(flaw.traitId, flaw.traitName), flaw.tier ? toRoman(flaw.tier) : '']
          .filter(Boolean)
          .join(' ');
        const specialization = flaw.specialization
          ? `: ${t(flaw.specialization, { defaultValue: flaw.specialization })}`
          : '';
        const points = -recruitFlawCost(flaw.cost, warbandFlawPoints);
        return (
          <Chip
            key={flaw.traitId}
            size="small"
            color="warning"
            variant="outlined"
            label={`${name}${specialization}${points > 0 ? ` (${t('trait-dp-returned', { dp: points })})` : ''}`}
          />
        );
      })}
    </Stack>
  );
};

export default RecruitFlaws;
