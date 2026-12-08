import { FC, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from 'react-oidc-context';
import { Alert, Box, Button, Chip, Stack, TextField, Typography } from '@mui/material';
import {
  createRecruit,
  DataTable,
  DataTableColumn,
  EmptyState,
  EntityAvatar,
  Faction,
  fetchFullPage,
  fetchRaces,
  fetchRealm,
  LoadingState,
  MoneyDisplay,
  Race,
  Recruit,
  recruitCost,
  RmuDialog,
  StrategicGame,
  useApiNotify,
  WARBAND_LEVELS,
} from '@labcabrera-rmu/rmu-react-shared-lib';
import { useQuery } from '@tanstack/react-query';
import CharacterViewStatsChart from '../../../characters/view/stats/LazyStatsChart';
import { resolveOptions } from '../../../services/game-rules';
import RecruitFlaws from './RecruitFlaws';
import RecruitStats from './RecruitStats';

interface Choice {
  race: Race;
  level: number;
  cost: number;
}

/**
 * Buys a recruit for a warband (workspace spec 116): the races of the realm of the campaign with their cost per level,
 * what the gold of the faction does not pay is disabled, and once bought the dialog shows the stats the server rolled,
 * also as a chart, before it closes.
 */
const RecruitDialog: FC<{
  open: boolean;
  faction: Faction;
  game: StrategicGame;
  onRecruited: (recruit: Recruit) => void;
  onCreateCharacter: (recruit: Recruit) => void;
  onClose: () => void;
}> = ({ open, faction, game, onRecruited, onCreateCharacter, onClose }) => {
  const { t } = useTranslation();
  const auth = useAuth();
  const notify = useApiNotify();
  const [search, setSearch] = useState('');
  const [choice, setChoice] = useState<Choice | null>(null);
  const [recruit, setRecruit] = useState<Recruit | null>(null);
  const [busy, setBusy] = useState(false);
  const gold = faction.management.availableGold;

  const racesQuery = useQuery({
    queryKey: ['warband-races', game.realmId],
    queryFn: () =>
      fetchFullPage((rsql, page, size) => fetchRaces(rsql, page, size, auth), `realmId==${game.realmId}`).then(
        (data) => data.content
      ),
    enabled: open,
    gcTime: 0,
  });

  // Workspace spec 117: with a flaw chance and no table in the realm no flaw ever comes up. Only a notice: a failure
  // reading the realm shows nothing
  const realmQuery = useQuery({
    queryKey: ['warband-realm', game.realmId],
    queryFn: () => fetchRealm(game.realmId, auth),
    enabled: open && resolveOptions(game.options).warbandFlawChance > 0,
    gcTime: 0,
    retry: false,
  });
  const flawTableMissing = !!realmQuery.data && !realmQuery.data.warbandFlawTable?.length;

  useEffect(() => {
    if (racesQuery.error) notify.error(racesQuery.error);
  }, [racesQuery.error]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (open) {
      setSearch('');
      setChoice(null);
      setRecruit(null);
    }
  }, [open]);

  // Only the races with warband costs can be recruited
  const races = useMemo(() => {
    const text = search.trim().toLocaleLowerCase();
    return racesQuery.data
      ?.filter((race) => !!race.warbandCosts)
      .map((race) => ({ race, name: t(race.name) }))
      .filter(({ name }) => !text || name.toLocaleLowerCase().includes(text))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [racesQuery.data, search, t]);

  const onConfirm = () => {
    if (!choice) return;
    setBusy(true);
    createRecruit(faction.id, choice.race.id, choice.level, auth)
      .then((created) => {
        setRecruit(created);
        onRecruited(created);
      })
      .catch(notify.error)
      .finally(() => setBusy(false));
  };

  const columns: DataTableColumn<{ race: Race; name: string }>[] = [
    {
      key: 'race',
      header: t('race'),
      render: ({ race, name }) => (
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
          <EntityAvatar imageUrl={race.imageUrl} kind="race" name={name} size={32} />
          <Typography variant="body2" sx={{ fontWeight: 600 }}>
            {name}
          </Typography>
        </Stack>
      ),
    },
    ...WARBAND_LEVELS.map((level): DataTableColumn<{ race: Race; name: string }> => ({
      key: `level-${level}`,
      header: t('recruit-level', { level }),
      align: 'center',
      render: ({ race }) => {
        const cost = recruitCost(race.warbandCosts, level);
        if (cost === null) return null;
        const selected = choice?.race.id === race.id && choice.level === level;
        return (
          <Chip
            size="small"
            color={selected ? 'primary' : 'default'}
            variant={selected ? 'filled' : 'outlined'}
            disabled={cost > gold}
            label={<MoneyDisplay gold={cost} />}
            onClick={() => setChoice({ race, level, cost })}
          />
        );
      },
    })),
  ];

  return (
    <RmuDialog
      open={open}
      title={t('recruit')}
      subtitle={faction.name}
      maxWidth="md"
      fullScreen={false}
      onDismiss={onClose}
      buttons={
        recruit ? (
          <>
            <Button onClick={onClose}>{t('close')}</Button>
            <Button variant="contained" onClick={() => onCreateCharacter(recruit)}>
              {t('recruit-create-character')}
            </Button>
          </>
        ) : (
          <>
            <Button onClick={onClose}>{t('cancel')}</Button>
            <Button variant="contained" disabled={!choice || busy} onClick={onConfirm}>
              {t('recruit')}
            </Button>
          </>
        )
      }
    >
      {recruit ? (
        <Stack spacing={2}>
          <Alert severity="success">{t('recruit-bought', { race: t(recruit.raceName), level: recruit.level })}</Alert>
          <Box
            sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 2, alignItems: 'center' }}
          >
            <RecruitStats recruit={recruit} />
            {/* The chart fills its parent: it needs a fixed height */}
            <Box sx={{ height: 300, minWidth: 0 }}>
              <CharacterViewStatsChart stats={recruit.statistics} />
            </Box>
          </Box>
          <RecruitFlaws recruit={recruit} game={game} />
          <Typography variant="body2" color="text.secondary">
            {t('recruit-bought-help')}
          </Typography>
        </Stack>
      ) : (
        <Stack spacing={2}>
          {flawTableMissing && <Alert severity="warning">{t('recruit-no-flaw-table')}</Alert>}
          <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
            <TextField
              size="small"
              label={t('search')}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              sx={{ flex: 1 }}
            />
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
              <Typography variant="body2" color="text.secondary">
                {t('warband-gold')}
              </Typography>
              <MoneyDisplay gold={gold} />
            </Stack>
          </Stack>
          {!races ? (
            <LoadingState />
          ) : races.length === 0 ? (
            <EmptyState title={t(search ? 'no-results' : 'recruit-no-races')} />
          ) : (
            <Box sx={{ maxHeight: '50vh', overflow: 'auto' }}>
              <DataTable rows={races} getKey={({ race }) => race.id} columns={columns} />
            </Box>
          )}
          {choice && (
            <Typography variant="body2">
              {t('recruit-choice', { race: t(choice.race.name), level: choice.level, gold: choice.cost })}
            </Typography>
          )}
        </Stack>
      )}
    </RmuDialog>
  );
};

export default RecruitDialog;
