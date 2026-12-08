import { FC } from 'react';
import { useTranslation } from 'react-i18next';
import { Chip, Stack, Typography } from '@mui/material';
import { Recruit, useTraitName } from '@labcabrera-rmu/rmu-react-shared-lib';
import { toRoman } from '../../../services/roman-number-service';

/** The random flaws of a recruit (workspace spec 117). */
const RecruitFlaws: FC<{ recruit: Recruit }> = ({ recruit }) => {
  const { t } = useTranslation();
  const traitName = useTraitName();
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
        return (
          <Chip key={flaw.traitId} size="small" color="warning" variant="outlined" label={`${name}${specialization}`} />
        );
      })}
    </Stack>
  );
};

export default RecruitFlaws;
