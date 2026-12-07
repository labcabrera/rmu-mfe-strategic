import { FC } from 'react';
import { useTranslation } from 'react-i18next';
import { Box, Chip, Grid, Stack, Typography } from '@mui/material';
import {
  formatBonus,
  itemCategoryLabel,
  ItemConditionChip,
  ItemEnchantmentInfo,
  ItemFeatureChips,
  itemFeatureLines,
  ItemFeaturesView,
  itemInstanceLabels,
  ItemModifierChips,
  ItemThumb,
  itemTotalValue,
  itemTotalWeight,
  itemUnits,
  KeyValuePanel,
  KeyValueRow,
  MoneyDisplay,
  Panel,
  RmuDialog,
  StrategicItem,
  WeaponMode,
} from '@labcabrera-rmu/rmu-react-shared-lib';

const present = (value: number | null | undefined): value is number => value !== null && value !== undefined;

const Signed = ({ value }: { value: number }) => (
  <Box component="span" sx={{ color: value > 0 ? 'stat.positive' : value < 0 ? 'stat.negative' : undefined }}>
    {formatBonus(value)}
  </Box>
);

const weaponModeRows = (mode: WeaponMode, t: (key: string) => string): KeyValueRow[] => [
  { label: t('attack-types'), value: mode.attackTypes.map((type) => t(type)).join(', ') || '-' },
  { label: t('attack-table'), value: t(mode.attackTable) },
  { label: t('fumble-table'), value: t(mode.fumbleTable) },
  { label: t('size-adjustment'), value: <Signed value={mode.sizeAdjustment ?? 0} /> },
  ...(present(mode.obModifier) ? [{ label: t('ob-modifier'), value: <Signed value={mode.obModifier} /> }] : []),
  ...(mode.ranges ?? []).map((range) => ({
    label: `${range.from}' - ${range.to}'`,
    hint: t('ranges'),
    value: <Signed value={range.bonus} />,
  })),
];

/**
 * What an item of a character or an armory is: weight and value, what it does as a weapon, armor or shield, its
 * modifiers, its magic and the data of its catalog type. Read only: the operations stay in the menu of the item.
 */
const ItemInfoDialog: FC<{
  item: StrategicItem;
  /** The equipment slot it is in, already translated. */
  slotLabel?: string;
  onClose: () => void;
}> = ({ item, slotLabel, onClose }) => {
  const { t } = useTranslation();
  const name = t(item.name, { defaultValue: item.name });
  const units = itemUnits(item);
  const { info, weapon, armor, shield } = item;
  const features = item.catalog?.features;
  const featureSource = { features, weapon };

  const general: KeyValueRow[] = [
    { label: t('category'), value: itemCategoryLabel(item.category, t) },
    ...(info?.rarity ? [{ label: t('rarity'), value: t(info.rarity) }] : []),
    ...(units > 1 ? [{ label: t('amount'), value: units }] : []),
    {
      label: t('weight'),
      value:
        units > 1 && present(info?.weight)
          ? `${itemTotalWeight(item)} ${t('lbs')} (${units} × ${info.weight})`
          : `${itemTotalWeight(item)} ${t('lbs')}`,
    },
    { label: t('value'), value: <MoneyDisplay gold={itemTotalValue(item)} /> },
    ...(present(item.acquiredPrice)
      ? [{ label: t('item-acquired-price'), value: <MoneyDisplay gold={item.acquiredPrice} /> }]
      : []),
    ...(present(info?.length) ? [{ label: t('length'), value: `${info.length}'` }] : []),
    ...(present(info?.strength) ? [{ label: t('strength'), value: info.strength }] : []),
    {
      label: t('status'),
      value: slotLabel ? `${t('equipped')} · ${slotLabel}` : t(item.carried ? 'carried-items' : 'stored-items'),
    },
  ];

  const panels: { key: string; title: string; rows: KeyValueRow[] }[] = [];
  if (weapon) {
    const [skill, specialization] = weapon.skillId.split('@');
    panels.push({
      key: 'weapon',
      title: t('weapon'),
      rows: [
        { label: t('skill'), value: t(skill) },
        ...(specialization ? [{ label: t('specialization'), value: t(specialization) }] : []),
        { label: t('fumble'), value: weapon.fumble },
        ...(weapon.tags?.length
          ? [
              {
                label: t('weapon-tags'),
                value: weapon.tags.map((tag) => t(`weapon-tag-${tag}`, { defaultValue: tag })).join(', '),
              },
            ]
          : []),
      ],
    });
    weapon.modes.forEach((mode, index) =>
      panels.push({ key: `mode-${index}`, title: `${t('weapon')} · ${t(mode.type)}`, rows: weaponModeRows(mode, t) })
    );
  }
  if (armor) {
    panels.push({
      key: 'armor',
      title: t('armor'),
      rows: [
        { label: t('at'), value: armor.at },
        { label: t('slot'), value: t(armor.slot) },
        { label: t('encumbrance'), value: armor.enc ? `${armor.enc}%` : '-' },
        { label: t('maneuver-penalty'), value: <Signed value={armor.maneuverPenalty} /> },
        { label: t('perception-penalty'), value: <Signed value={armor.perceptionPenalty} /> },
        { label: t('ranged-penalty'), value: <Signed value={armor.rangedPenalty} /> },
        { label: t('base-difficulty'), value: armor.baseDifficulty ? t(`difficulty-${armor.baseDifficulty}`) : '-' },
        ...(armor.class ? [{ label: t('armor-class'), value: t(`item-armor-class-${armor.class}`) }] : []),
        ...((armor.coverage?.length ?? 0) > 1
          ? [{ label: t('item-feature-full-suit'), value: armor.coverage!.map((slot) => t(slot)).join(', ') }]
          : []),
      ],
    });
  }
  if (shield) {
    panels.push({
      key: 'shield',
      title: t('shield'),
      rows: [
        { label: t('db'), value: <Signed value={shield.db} /> },
        { label: t('block-count'), value: shield.blockCount },
      ],
    });
  }

  return (
    <RmuDialog open maxWidth="md" title={name} onClose={onClose}>
      <Stack spacing={2}>
        <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
          <ItemThumb item={item} size={88} disabled={!!item.condition?.broken} />
          <Stack direction="row" useFlexGap sx={{ flexWrap: 'wrap', gap: 0.75, alignItems: 'center', minWidth: 0 }}>
            <ItemConditionChip condition={item.condition} />
            {itemInstanceLabels(item, t).map((label) => (
              <Chip key={label.key} size="small" variant="outlined" label={label.label} />
            ))}
            {item.material && (
              <Chip
                size="small"
                variant="outlined"
                color={item.material.magical ? 'secondary' : 'default'}
                label={t(`material-${item.material.id}`, item.material.id)}
              />
            )}
            {item.coating && (
              <Chip
                size="small"
                color="secondary"
                variant="outlined"
                label={t('item-coated', { name: t(item.coating.name, item.coating.name) })}
              />
            )}
            <ItemFeatureChips item={featureSource} />
          </Stack>
        </Stack>
        {item.description && (
          <Typography variant="body2" color="text.secondary" sx={{ whiteSpace: 'pre-line' }}>
            {t(item.description, { defaultValue: item.description })}
          </Typography>
        )}
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, md: 6 }}>
            <KeyValuePanel title={t('information')} rows={general} />
          </Grid>
          {panels.map((panel) => (
            <Grid key={panel.key} size={{ xs: 12, md: 6 }}>
              <KeyValuePanel title={panel.title} rows={panel.rows} />
            </Grid>
          ))}
          <Grid size={{ xs: 12, md: 6 }}>
            <Panel title={t('item-modifiers')}>
              {(item.modifiers?.length ?? 0) > 0 ? (
                <ItemModifierChips modifiers={item.modifiers} size="medium" />
              ) : (
                <Typography variant="body2" color="text.secondary">
                  {t('item-modifiers-none')}
                </Typography>
              )}
            </Panel>
          </Grid>
          {item.enchantment && (
            <Grid size={{ xs: 12, md: 6 }}>
              <ItemEnchantmentInfo item={item} />
            </Grid>
          )}
        </Grid>
        {itemFeatureLines(featureSource, t).length > 0 && <ItemFeaturesView features={features} />}
      </Stack>
    </RmuDialog>
  );
};

export default ItemInfoDialog;
