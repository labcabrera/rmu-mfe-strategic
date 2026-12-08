import { useTranslation } from 'react-i18next';
import { Box, LinearProgress, Stack, Typography } from '@mui/material';
import {
  Character,
  KeyValueList,
  KeyValueRow,
  OptionHelp,
  OptionsHelpButton,
  Panel,
  SectionLabel,
} from '@labcabrera-rmu/rmu-react-shared-lib';

export function StatsPanel({ character }: { character: Character }) {
  const { t } = useTranslation();
  const eq = character.equipment;
  const over = eq.weight > eq.weightAllowance;
  const loadPercent = eq.weightAllowance > 0 ? Math.min((eq.weight / eq.weightAllowance) * 100, 100) : 100;
  const overload = eq.weight - eq.weightAllowance;

  const getArmorType = (): string => {
    const armor = character.defense.armor;
    if (!armor) return '';
    if (armor.at) return `${armor.at}`;
    return `${armor.headAt} / ${armor.bodyAt} / ${armor.armsAt} / ${armor.legsAt}`;
  };

  // What every figure of the panel is and how it is worked out, with the value of this character. The rows the panel
  // only shows at times (overload, the dodge) are always explained.
  const paces = Object.fromEntries(['dash', 'sprint', 'run', 'jog', 'walk', 'creep'].map((pace) => [pace, t(pace)]));
  const help = (key: string, label: string, value?: string | number): OptionHelp => ({
    key,
    label,
    value,
    description: t(`equipment-help-${key}`, paces),
  });
  const helpOptions: OptionHelp[] = [
    help('encumbrance', t('encumbrance'), `${eq.weight} / ${eq.weightAllowance} ${t('lbs')}`),
    help('load-worn', t('load-worn'), eq.load ? `${formatWeight(eq.load.worn)} ${t('lbs')}` : undefined),
    help('load-carried', t('load-carried'), eq.load ? `${formatWeight(eq.load.carried)} ${t('lbs')}` : undefined),
    help('load-percent', t('load-percent'), eq.load ? `${formatWeight(eq.load.percent)} %` : undefined),
    help('overload', t('overload'), `${Math.max(0, overload).toFixed(2)} ${t('lbs')}`),
    help('encumbrance-penalty', t('encumbrance-penalty'), eq.encumbrancePenalty),
    help('dodge-encumbrance', t('dodge-encumbrance'), eq.dodgeEncumbrancePenalty ?? eq.encumbrancePenalty),
    help('armor-type', t('armor-type'), getArmorType() || undefined),
    help('armor-encumbrance', t('armor-encumbrance'), `${eq.armorEncumbrance ?? 0} %`),
    help('armor-base-penalty', t('armor-base-penalty'), eq.baseManeuverPenalty),
    help('maneuver-penalty', t('maneuver-penalty'), eq.maneuverPenalty),
    help('ranged-penalty', t('ranged-penalty'), eq.rangedPenalty),
    help('perception-penalty', t('perception-penalty'), eq.perceptionPenalty ?? 0),
    help('max-pace', t('max-pace'), t(character.movement.maxPace)),
    help(
      'movement-base-difficulty',
      t('movement-base-difficulty'),
      eq.movementBaseDifficulty ? t(`difficulty-${eq.movementBaseDifficulty}`) : undefined
    ),
  ];

  return (
    <Panel
      variant="outlined"
      title={t('equipment-stats')}
      extra={<OptionsHelpButton title={t('equipment-stats')} label={t('equipment-stats-help')} options={helpOptions} />}
    >
      <Box>
        <Stack direction="row" spacing={2} sx={{ justifyContent: 'space-between' }}>
          <Typography variant="body2">{t('encumbrance')}</Typography>
          <Typography variant="body2" sx={{ fontWeight: 600 }} color={over ? 'error.main' : 'text.primary'}>
            {`${eq.weight} / ${eq.weightAllowance} ${t('lbs')}`}
          </Typography>
        </Stack>
        <LinearProgress
          variant="determinate"
          value={loadPercent}
          color={over ? 'error' : 'primary'}
          sx={{ mt: 1, height: 8, borderRadius: (theme) => `${theme.radius.pill}px` }}
        />
      </Box>

      {/* The groups side by side while there is room: the panel sits under the inventory, across its width. */}
      <Box sx={{ display: 'grid', columnGap: 3, gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
        <StatGroup
          title={t('weight')}
          rows={[
            // Spec 077 (B1.5): the worn equipment counts too, worn armor scaled to the body it was made for
            ...(eq.load
              ? [
                  { label: t('load-worn'), value: `${formatWeight(eq.load.worn)} ${t('lbs')}` },
                  { label: t('load-carried'), value: `${formatWeight(eq.load.carried)} ${t('lbs')}` },
                  {
                    label: t('load-percent'),
                    value: `${formatWeight(eq.load.percent)} %`,
                    hint: t('load-percent-hint'),
                  },
                ]
              : []),
            ...(overload > 0
              ? [{ label: t('overload'), value: `${overload.toFixed(2)} ${t('lbs')}`, tone: 'danger' as const }]
              : []),
            { label: t('encumbrance-penalty'), value: eq.encumbrancePenalty, tone: 'penalty' },
            // Workspace spec 079, D2: Beast of Burden lowers the load penalty but not the one of the dodge
            ...(eq.dodgeEncumbrancePenalty !== undefined && eq.dodgeEncumbrancePenalty !== eq.encumbrancePenalty
              ? [
                  {
                    label: t('dodge-encumbrance'),
                    value: eq.dodgeEncumbrancePenalty,
                    tone: 'penalty' as const,
                    hint: t('dodge-encumbrance-hint'),
                  },
                ]
              : []),
          ]}
        />
        <StatGroup
          title={t('armor')}
          rows={[
            { label: t('armor-type'), value: getArmorType() },
            ...(eq.armorEncumbrance !== undefined
              ? [
                  {
                    label: t('armor-encumbrance'),
                    value: `${eq.armorEncumbrance} %`,
                    hint: t('armor-encumbrance-hint'),
                  },
                ]
              : []),
            { label: t('armor-base-penalty'), value: eq.baseManeuverPenalty, tone: 'penalty' },
            { label: t('maneuver-penalty'), value: eq.maneuverPenalty, tone: 'penalty' },
          ]}
        />
        <StatGroup
          title={t('penalties')}
          rows={[
            { label: t('ranged-penalty'), value: eq.rangedPenalty, tone: 'penalty' },
            { label: t('perception-penalty'), value: eq.perceptionPenalty ?? 0, tone: 'penalty' },
          ]}
        />
        <StatGroup
          title={t('movement')}
          rows={[
            { label: t('max-pace'), value: t(character.movement.maxPace) },
            ...(eq.movementBaseDifficulty
              ? [{ label: t('movement-base-difficulty'), value: t(`difficulty-${eq.movementBaseDifficulty}`) }]
              : []),
          ]}
        />
      </Box>
    </Panel>
  );
}

/** A group of the equipment stats: its title and the label / value rows (penalties red when negative). */
function StatGroup({ title, rows }: { title: string; rows: KeyValueRow[] }) {
  return (
    <Box sx={{ mt: 2 }}>
      <SectionLabel>{title}</SectionLabel>
      <KeyValueList dense rows={rows} />
    </Box>
  );
}

/** Weights and percents with at most two decimals. */
export const formatWeight = (value: number): string => `${Math.round(value * 100) / 100}`;
