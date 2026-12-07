import { FC } from 'react';
import { useTranslation } from 'react-i18next';
import { Box, Typography } from '@mui/material';
import { Recruit, STATS } from '@labcabrera-rmu/rmu-react-shared-lib';
import { safeStatBonus } from '../../../services/stat-service';

const bonusColor = (value: number): string => {
  if (value > 0) return 'success.main';
  if (value < 0) return 'error.main';
  return 'text.secondary';
};

const signed = (value: number) => (value > 0 ? `+${value}` : `${value}`);

/** The ten rolled stats of a recruit: temporary / potential and the bonus of the temporary. */
const RecruitStats: FC<{ recruit: Recruit }> = ({ recruit }) => {
  const { t } = useTranslation();
  return (
    <Box
      sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))', columnGap: 2, rowGap: 0.25 }}
    >
      {STATS.map((key) => {
        const stat = recruit.statistics[key];
        const bonus = safeStatBonus(stat.temporary);
        return (
          <Box key={key} sx={{ display: 'flex', alignItems: 'baseline', gap: 1 }}>
            <Typography variant="body2" color="text.secondary" noWrap sx={{ flex: 1, minWidth: 0 }}>
              {t(key)}
            </Typography>
            <Typography variant="body2" sx={{ fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
              {`${stat.temporary} / ${stat.potential}`}
            </Typography>
            <Typography
              variant="body2"
              sx={{ color: bonusColor(bonus), minWidth: 28, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}
            >
              {signed(bonus)}
            </Typography>
          </Box>
        );
      })}
    </Box>
  );
};

export default RecruitStats;
