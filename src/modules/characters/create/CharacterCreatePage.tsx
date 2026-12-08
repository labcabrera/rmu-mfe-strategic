/* eslint-disable react-hooks/exhaustive-deps */
import { useState, useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from 'react-oidc-context';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import OutboundIcon from '@mui/icons-material/Outbound';
import { Alert, Grid, IconButton, Badge, Box, Stack, Typography } from '@mui/material';
import {
  Character,
  createCharacter,
  CreateCharacterDto,
  Culture,
  EntityImage,
  ErrorState,
  Faction,
  fetchCultures,
  fetchFaction,
  fetchRecruits,
  fetchFullPage,
  fetchRaces,
  fetchSkills,
  fetchStrategicGame,
  FormPage,
  imageBaseUrl,
  LoadingState,
  NotFound,
  Profession,
  Race,
  RefreshButton,
  Section,
  Skill,
  STATS,
  StrategicGame,
  TechnicalInfo,
  useApiNotify,
  useEntity,
} from '@labcabrera-rmu/rmu-react-shared-lib';
import { useQuery } from '@tanstack/react-query';
import RecruitFlaws from '../../factions/view/recruits/RecruitFlaws';
import {
  CultureAssignmentRow,
  isCultureValid,
  toAssignments,
  validateCulture,
} from '../../services/culture-assignments';
import { resolveOptions, resolvePowerLevel } from '../../services/game-rules';
import { CreationStats, randomizePointBuyStats, randomizeStats } from '../../services/randomize-stats';
import { safeStatBonus } from '../../services/stat-service';
import StrategicGameRequired from '../../shared/StrategicGameRequired';
import CharacterViewStatsChart from '../view/stats/LazyStatsChart';
import CharacterCreateBoostOptionsDialog, {
  initialStatCreationBudget,
  StatCreationBudget,
} from './CharacterCreateBoostOptionsDialog';
import CharacterCreateCulture, { initialCultureRows } from './CharacterCreateCulture';
import CharacterCreateLore from './CharacterCreateLore';
import CharacterCreateMainForm, { withRace } from './CharacterCreateMainForm';
import CharacterCreatePointBuy, { pointBuySpent } from './CharacterCreatePointBuy';
import CharacterCreateProfessionalSkills from './CharacterCreateProfessionalSkills';
import CharacterCreateSkillCosts from './CharacterCreateSkillCosts';
import CharacterCreateSortCombat from './CharacterCreateSortCombat';
import CharacterCreateStats, { StatBonusFormData } from './CharacterCreateStats';

const defaultImage = `${imageBaseUrl}images/races/unknown.png`;
const NO_RACES: Race[] = [];

const CHARACTER_EMPTY_TEMPLATE = {
  name: '',
  gameId: '',
  factionId: '',
  info: {
    raceId: '',
    professionId: '',
    realmTypes: [] as string[],
    height: 7,
    weight: 120,
  },
  roleplay: {
    gender: 'male',
    age: 20,
  },
  level: 1,
  weaponDevelopment: ['melee', 'ranged', 'shield', 'unarmed'],
  statistics: {
    ag: {
      potential: 50,
      temporary: 50,
      racial: 0,
    },
    co: {
      potential: 50,
      temporary: 50,
      racial: 0,
    },
    em: {
      potential: 50,
      temporary: 50,
      racial: 0,
    },
    in: {
      potential: 50,
      temporary: 50,
      racial: 0,
    },
    me: {
      potential: 50,
      temporary: 50,
      racial: 0,
    },
    pr: {
      potential: 50,
      temporary: 50,
      racial: 0,
    },
    qu: {
      potential: 50,
      temporary: 50,
      racial: 0,
    },
    re: {
      potential: 50,
      temporary: 50,
      racial: 0,
    },
    sd: {
      potential: 50,
      temporary: 50,
      racial: 0,
    },
    st: {
      potential: 50,
      temporary: 50,
      racial: 0,
    },
  },
  movement: {
    strideCustomBonus: 1,
  },
  defense: {},
  endurance: {
    customBonus: 5,
  },
  power: {
    max: 0,
  },
  initiative: {
    customBonus: 1,
  },
  skills: [
    {
      skillId: 'body-development',
      ranks: 0,
    },
    {
      skillId: 'armor-maneuver',
      ranks: 0,
    },
    {
      skillId: 'perception',
      ranks: 0,
    },
    {
      skillId: 'jumping',
      ranks: 0,
    },
    {
      skillId: 'running',
      ranks: 0,
    },
    {
      skillId: 'leadership',
      ranks: 0,
    },
    {
      skillId: 'medicine',
      ranks: 0,
    },
  ],
  items: [],
  description: '',
  imageUrl: 'images/generic/races.png',
} as unknown as CreateCharacterDto;

/**
 * Character creation wizard. It needs the strategic game (`gameId` query param) and asks for it when
 * it is missing; `factionId` is optional.
 */
export default function CharacterCreatePage() {
  const auth = useAuth();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const notify = useApiNotify();

  const [searchParams, setSearchParams] = useSearchParams();
  const gameId = searchParams.get('gameId') || undefined;
  const factionId = searchParams.get('factionId') || undefined;
  // Workspace spec 116: the recruit of the warband this character is created from
  const recruitId = searchParams.get('recruitId') || undefined;
  const initialFaction: Faction | undefined = location.state?.faction;
  const gameState = useEntity<StrategicGame>(gameId, (id) => fetchStrategicGame(id, auth), { onError: notify.error });
  const factionState = useEntity<Faction>(factionId, (id) => fetchFaction(id, auth), {
    initial: initialFaction && initialFaction.id === factionId ? initialFaction : undefined,
    onError: notify.error,
  });
  const game = gameState.entity;
  const faction = factionState.entity;

  const [profession, setProfession] = useState<Profession>();
  const [selectedRace, setSelectedRace] = useState<Race>();

  const [formData, setFormData] = useState<CreateCharacterDto>(CHARACTER_EMPTY_TEMPLATE);
  const [boostDialogOpen, setBoostDialogOpen] = useState<boolean>(false);
  const [statBudget, setStatBudget] = useState<StatCreationBudget>({ boosts: 0, swaps: 0, gainRolls: 0 });
  const [skills, setSkills] = useState<Skill[]>([]);
  const [cultures, setCultures] = useState<Culture[]>([]);
  const [culture, setCulture] = useState<Culture>();
  const [cultureRows, setCultureRows] = useState<CultureAssignmentRow[]>([]);

  const powerLevel = resolvePowerLevel(game?.powerLevel);
  const warband = resolveOptions(game?.options).warbandMode;
  // The stats of a recruit were rolled by the server: neither a point budget nor new rolls here
  const pointBuy = !recruitId && !warband && resolveOptions(game?.options).statGeneration === 'point-buy';

  const recruitsQuery = useQuery({
    queryKey: ['faction-recruits', factionId],
    queryFn: () => fetchRecruits(factionId!, auth),
    enabled: !!recruitId && !!factionId,
    gcTime: 0,
  });
  const recruit = recruitId ? recruitsQuery.data?.find((each) => each.id === recruitId) : undefined;
  const recruitMissing = !!recruitId && (!factionId || (!!recruitsQuery.data && !recruit));

  const statBonusFormData = useMemo<StatBonusFormData>(() => {
    const bonuses: StatBonusFormData = {};
    STATS.forEach((key) => {
      const stat = formData.statistics[key];
      bonuses[key] = { potential: safeStatBonus(stat?.potential), temporary: safeStatBonus(stat?.temporary) };
    });
    return bonuses;
  }, [formData.statistics]);

  const cultureValidation = useMemo(
    () => validateCulture(culture, cultureRows, skills),
    [culture, cultureRows, skills]
  );

  const setStatistics = (statistics: CreationStats) => setFormData((prev) => ({ ...prev, statistics }));

  const onRandomStats = () => {
    setFormData((prev) => ({
      ...prev,
      statistics: pointBuy
        ? randomizePointBuyStats(prev.statistics, powerLevel.statRandomMin)
        : randomizeStats(prev.statistics, powerLevel.statRandomMin),
    }));
    // New rolls get the boosts and swaps of the power level again
    if (game) setStatBudget(initialStatCreationBudget(game));
  };

  const onCultureChange = (selected: Culture | undefined) => {
    setCulture(selected);
    setCultureRows(initialCultureRows(selected, skills));
  };

  const statsValid = STATS.every((key) => formData.statistics[key].temporary <= formData.statistics[key].potential);
  const pointBuyValid = !pointBuy || pointBuySpent(formData.statistics) <= powerLevel.statPoints;

  const isValid =
    !!formData.gameId &&
    !!formData.name &&
    !!formData.info?.raceId &&
    !!formData.info?.professionId &&
    (formData.info?.realmTypes?.length ?? 0) > 0 &&
    !!formData.info?.weight &&
    !!formData.level &&
    statsValid &&
    pointBuyValid &&
    (recruitId ? !!recruit : !warband) &&
    (!culture || isCultureValid(cultureValidation));

  const onCreate = () => {
    const request: CreateCharacterDto = culture
      ? { ...formData, culture: { cultureId: culture.id, assignments: toAssignments(culture, cultureRows, skills) } }
      : formData;
    const dto = request as unknown as Partial<Character>;
    createCharacter(dto, auth)
      .then((data) => navigate('/strategic/characters/view/' + data.id, { state: { character: data, game: game } }))
      .catch(notify.error);
  };

  const onCancel = () => navigate(factionId ? `/strategic/factions/view/${factionId}` : '/strategic/characters');

  const handleWeaponOrderChange = (newOrder: string[]) => {
    setFormData((prevState) => ({
      ...prevState,
      weaponDevelopment: newOrder,
    }));
  };

  const racesQuery = useQuery({
    queryKey: ['races', game?.realmId],
    queryFn: () =>
      fetchFullPage((rsql, page, size) => fetchRaces(rsql, page, size, auth), `realmId==${game!.realmId}`).then(
        (data) => data.content
      ),
    enabled: !!game,
    gcTime: 0,
  });
  const races = racesQuery.data ?? NO_RACES;

  useEffect(() => {
    if (racesQuery.error) notify.error(racesQuery.error);
  }, [racesQuery.error]);

  useEffect(() => {
    if (recruitsQuery.error) notify.error(recruitsQuery.error);
  }, [recruitsQuery.error]);

  // The race, the level and the stats of the recruit; the boosts and swaps of the power level are applied over them
  useEffect(() => {
    if (!recruit) return;
    const race = races.find((each) => each.id === recruit.raceId);
    if (!race) return;
    setSelectedRace(race);
    setFormData((prev) => {
      const statistics = { ...prev.statistics };
      STATS.forEach((key) => {
        statistics[key] = { ...statistics[key], ...recruit.statistics[key] };
      });
      return withRace({ ...prev, recruitId: recruit.id, level: recruit.level, statistics }, race);
    });
  }, [recruit, races]);

  useEffect(() => {
    if (game) setStatBudget(initialStatCreationBudget(game));
  }, [game]);

  useEffect(() => {
    fetchFullPage((rsql, page, size) => fetchCultures(rsql, page, size, auth), '')
      .then((data) => setCultures(data.content))
      .catch(notify.error);
    fetchSkills('', 0, 500, auth)
      .then((data) => setSkills(data.content))
      .catch(notify.error);
  }, []);

  useEffect(() => {
    if (gameId) setFormData((prevState) => ({ ...prevState, gameId }));
  }, [gameId]);

  useEffect(() => {
    if (faction) setFormData((prevState) => ({ ...prevState, factionId: faction.id }));
  }, [faction]);

  const breadcrumbs = [
    { name: t('home'), link: '/' },
    { name: t('strategic-module'), link: '/strategic' },
    { name: t('characters'), link: '/strategic/characters' },
    { name: t('create') },
  ];

  if (!gameId)
    return (
      <StrategicGameRequired
        breadcrumbs={breadcrumbs}
        message={t('select-campaign-to-continue')}
        onCancel={() => navigate('/strategic/characters')}
        onSelect={(id) =>
          setSearchParams((params) => {
            params.set('gameId', id);
            return params;
          })
        }
      />
    );

  if (!game) {
    let state = <LoadingState variant="detail" />;
    if (gameState.notFound) state = <NotFound />;
    else if (gameState.error) state = <ErrorState error={gameState.error} onRetry={gameState.refresh} />;
    return (
      <FormPage breadcrumbs={breadcrumbs} onSave={onCreate} onCancel={onCancel} saveDisabled>
        {state}
      </FormPage>
    );
  }

  return (
    <FormPage
      breadcrumbs={breadcrumbs}
      onSave={onCreate}
      onCancel={onCancel}
      saveDisabled={!isValid}
      dirty={!!formData.name}
      leftPanel={
        <>
          <EntityImage
            image={formData.imageUrl || defaultImage}
            onImageChange={(imageUrl) => setFormData({ ...formData, imageUrl })}
          />
          <Typography>{faction?.name}</Typography>
        </>
      }
    >
      <Grid container spacing={2}>
        {(recruitMissing || (warband && !recruitId)) && (
          <Grid size={12}>
            <Alert severity="warning">{t(recruitMissing ? 'recruit-missing' : 'recruit-required')}</Alert>
          </Grid>
        )}
        <Grid size={12}>
          <Section title={t('character')}>
            <CharacterCreateMainForm
              formData={formData}
              setFormData={setFormData}
              setProfession={setProfession}
              selectedRace={selectedRace}
              races={races}
              setSelectedRace={setSelectedRace}
              profession={profession}
              recruited={!!recruitId}
            />
          </Section>
        </Grid>
        <Grid size={12}>
          <Section
            title={t('statistics')}
            actions={
              <>
                {!recruitId && !warband && <RefreshButton onClick={onRandomStats} />}
                {!pointBuy && (
                  <Badge badgeContent={statBudget.boosts + statBudget.swaps + statBudget.gainRolls} color="success">
                    <IconButton
                      onClick={() => setBoostDialogOpen(true)}
                      color="primary"
                      aria-label={t('statistics-boosts')}
                    >
                      <OutboundIcon />
                    </IconButton>
                  </Badge>
                )}
              </>
            }
          >
            <Grid container spacing={1}>
              <Grid size={12}>
                <Typography variant="body2" color="text.secondary">
                  {pointBuy
                    ? t('stat-generation-point-buy-help', {
                        min: powerLevel.statRandomMin,
                        points: powerLevel.statPoints,
                      })
                    : t(recruitId ? 'recruit-stats-help' : 'stat-generation-roll-help', {
                        min: powerLevel.statRandomMin,
                      })}
                </Typography>
              </Grid>
              {pointBuy && (
                <Grid size={{ xs: 12, md: 6 }}>
                  <CharacterCreatePointBuy
                    statistics={formData.statistics}
                    statPoints={powerLevel.statPoints}
                    onChange={setStatistics}
                  />
                </Grid>
              )}
              <Grid size={{ xs: 12, md: 6 }}>
                <CharacterCreateStats formData={formData} statBonusFormData={statBonusFormData} />
              </Grid>
              <Grid size={{ xs: 12, md: 6 }} sx={{ display: 'flex', alignItems: 'stretch' }}>
                <Box sx={{ flex: 1 }}>
                  <CharacterViewStatsChart stats={formData.statistics} minHeight={320} />
                </Box>
              </Grid>
            </Grid>
          </Section>
        </Grid>
        {!!recruit?.flaws?.length && (
          <Grid size={12}>
            <Section title={t('recruit-flaws')}>
              <Stack spacing={1}>
                <Typography variant="body2" color="text.secondary">
                  {t('recruit-flaws-help')}
                </Typography>
                <RecruitFlaws recruit={recruit} game={game} />
              </Stack>
            </Section>
          </Grid>
        )}
        <Grid size={12}>
          <Section title={t('weapon-development-order')}>
            <CharacterCreateSortCombat items={formData.weaponDevelopment || []} onChange={handleWeaponOrderChange} />
          </Section>
        </Grid>
        <Grid size={12}>
          <Section title={t('culture')}>
            <CharacterCreateCulture
              realmId={game.realmId}
              cultures={cultures}
              culture={culture}
              onCultureChange={onCultureChange}
              rows={cultureRows}
              setRows={setCultureRows}
              skills={skills}
              validation={cultureValidation}
              onError={notify.error}
            />
          </Section>
        </Grid>
        <Grid size={12}>
          <Section title={t('lore')}>
            <CharacterCreateLore formData={formData} setFormData={setFormData} />
          </Section>
        </Grid>
        {profession && (
          <>
            <Grid size={12}>
              <Section title={t('skill-development-costs')}>
                <CharacterCreateSkillCosts profession={profession} />
              </Section>
            </Grid>
            <Grid size={12}>
              <Section title={t('professional-skills')}>
                <CharacterCreateProfessionalSkills profession={profession} />
              </Section>
            </Grid>
          </>
        )}
      </Grid>

      <CharacterCreateBoostOptionsDialog
        open={boostDialogOpen}
        onClose={() => setBoostDialogOpen(false)}
        strategicGame={game}
        statistics={formData.statistics}
        onChange={setStatistics}
        budget={statBudget}
        setBudget={setStatBudget}
      />
      <TechnicalInfo>
        <pre>{JSON.stringify(formData, null, 2)}</pre>
      </TechnicalInfo>
    </FormPage>
  );
}
