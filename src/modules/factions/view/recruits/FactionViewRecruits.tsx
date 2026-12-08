import { FC, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from 'react-oidc-context';
import { useNavigate } from 'react-router-dom';
import CasinoIcon from '@mui/icons-material/Casino';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import { Box, Button, Chip, Paper, Stack, Typography } from '@mui/material';
import {
  ConfirmDialog,
  discardRecruit,
  EmptyState,
  Faction,
  fetchRecruits,
  LoadingState,
  MoneyDisplay,
  Panel,
  Recruit,
  rerollRecruit,
  span,
  StrategicGame,
  useApiNotify,
} from '@labcabrera-rmu/rmu-react-shared-lib';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { resolveOptions } from '../../../services/game-rules';
import RecruitDialog from './RecruitDialog';
import RecruitFlaws from './RecruitFlaws';
import RecruitStats from './RecruitStats';

/**
 * The recruits of a warband (workspace spec 116): the characters the faction bought with its gold and has not created
 * yet. From here its players and the masters recruit, roll the stats of a recruit again for gold, discard it without
 * getting the gold back, or start the creation of the character. Shown in warband mode, and while recruits are left.
 */
const FactionViewRecruits: FC<{ faction: Faction; game: StrategicGame; onGoldChanged: () => void }> = ({
  faction,
  game,
  onGoldChanged,
}) => {
  const { t } = useTranslation();
  const auth = useAuth();
  const navigate = useNavigate();
  const notify = useApiNotify();
  const queryClient = useQueryClient();
  const options = resolveOptions(game.options);
  const gold = faction.management.availableGold;
  const [dialogOpen, setDialogOpen] = useState(false);
  const [discarding, setDiscarding] = useState<Recruit | null>(null);
  const [busy, setBusy] = useState(false);

  const queryKey = ['faction-recruits', faction.id];
  const query = useQuery({ queryKey, queryFn: () => fetchRecruits(faction.id, auth), gcTime: 0 });
  const recruits = query.data;

  useEffect(() => {
    if (query.error) notify.error(query.error);
  }, [query.error]); // eslint-disable-line react-hooks/exhaustive-deps

  const changed = () => {
    void queryClient.invalidateQueries({ queryKey });
    onGoldChanged();
  };

  const run = (operation: Promise<unknown>) => {
    setBusy(true);
    operation
      .then(changed)
      .catch(notify.error)
      .finally(() => setBusy(false));
  };

  const createCharacter = (recruit: Recruit) =>
    navigate(`/strategic/characters/create?gameId=${faction.gameId}&factionId=${faction.id}&recruitId=${recruit.id}`, {
      state: { faction },
    });

  if (!options.warbandMode && !recruits?.length) return null;

  return (
    <Box sx={span(12, 12)}>
      <Panel
        title={t('recruits')}
        extra={
          <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
            <Typography variant="body2" color="text.secondary">
              {t('warband-gold')}
            </Typography>
            <MoneyDisplay gold={gold} />
            {options.warbandMode && (
              <Button
                size="small"
                variant="contained"
                startIcon={<PersonAddIcon />}
                onClick={() => setDialogOpen(true)}
              >
                {t('recruit')}
              </Button>
            )}
          </Stack>
        }
      >
        {!recruits ? (
          <LoadingState />
        ) : recruits.length === 0 ? (
          <EmptyState title={t('recruits-empty')} description={t('recruits-empty-help')} />
        ) : (
          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(380px, 1fr))', gap: 1.5 }}>
            {recruits.map((recruit) => (
              <Paper key={recruit.id} variant="outlined" sx={{ p: 1.5 }}>
                <Stack spacing={1.25}>
                  <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                    <Typography variant="subtitle1" sx={{ fontWeight: 600, flex: 1 }} noWrap>
                      {t(recruit.raceName)}
                    </Typography>
                    <Chip size="small" label={t('recruit-level', { level: recruit.level })} />
                    <MoneyDisplay gold={recruit.cost + recruit.rerollGold} color="text.secondary" />
                  </Stack>
                  <RecruitStats recruit={recruit} />
                  <RecruitFlaws recruit={recruit} game={game} />
                  <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
                    <Button size="small" variant="contained" onClick={() => createCharacter(recruit)}>
                      {t('recruit-create-character')}
                    </Button>
                    {options.warbandMode && (
                      <Button
                        size="small"
                        title={options.warbandFlawChance > 0 ? t('recruit-reroll-flaws-help') : undefined}
                        startIcon={<CasinoIcon />}
                        disabled={busy || gold < options.warbandRerollCost}
                        onClick={() => run(rerollRecruit(recruit.id, auth))}
                      >
                        {t('recruit-reroll', { gold: options.warbandRerollCost })}
                      </Button>
                    )}
                    <Box sx={{ flex: 1 }} />
                    <Button size="small" color="error" disabled={busy} onClick={() => setDiscarding(recruit)}>
                      {t('discard')}
                    </Button>
                  </Stack>
                </Stack>
              </Paper>
            ))}
          </Box>
        )}
      </Panel>
      <RecruitDialog
        open={dialogOpen}
        faction={faction}
        game={game}
        onRecruited={changed}
        onCreateCharacter={createCharacter}
        onClose={() => setDialogOpen(false)}
      />
      <ConfirmDialog
        open={!!discarding}
        destructive
        message={t('recruit-discard-confirm', {
          race: discarding ? t(discarding.raceName) : '',
          level: discarding?.level,
        })}
        confirmLabel={t('discard')}
        onConfirm={() => {
          if (discarding) run(discardRecruit(discarding.id, auth));
          setDiscarding(null);
        }}
        onClose={() => setDiscarding(null)}
      />
    </Box>
  );
};

export default FactionViewRecruits;
