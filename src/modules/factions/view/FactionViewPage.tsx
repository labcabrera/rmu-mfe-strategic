/* eslint-disable react-hooks/exhaustive-deps */
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from 'react-oidc-context';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { Box, Chip, Stack, Typography } from '@mui/material';
import {
  Bento,
  canManageStrategic,
  canWriteStrategic,
  CollectionMode,
  CollectionModeSwitch,
  deleteFaction,
  DetailPage,
  downloadBlob,
  DownloadButton,
  exportFaction,
  Faction,
  fetchCharacters,
  fetchFaction,
  fetchFullPage,
  fetchStrategicGame,
  ImageSelectorDialog,
  importCharacter,
  ImportDialog,
  ImportRequest,
  ImportResult,
  LoadingState,
  MoneyDisplay,
  Panel,
  span,
  StatPill,
  updateFaction,
  useApiNotify,
  useCollectionMode,
  useEntity,
} from '@labcabrera-rmu/rmu-react-shared-lib';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { resolveOptions } from '../../services/game-rules';
import { DEFAULT_FACTION_IMAGE_PATH } from '../../services/image-service';
import CreateOrImportButton from '../../shared/CreateOrImportButton';
import { isGameMaster } from '../../shared/permissions';
import FactionViewArmory from './FactionViewArmory';
import FactionViewCharactersTable from './FactionViewCharacterTable';
import FactionViewCharacters from './FactionViewCharacters';
import FactionViewNpcs from './FactionViewNpcs';
import FactionViewPlayers from './FactionViewPlayers';
import FactionViewRecruits from './recruits/FactionViewRecruits';

const CHARACTER_VIEW_MODES: CollectionMode[] = ['cards', 'table'];

/**
 * Faction view, with the layout of the character view (spec 017): a header with the image, the campaign and the
 * key numbers (gold, characters and levels), the description, and the characters as cards or a table.
 */
export default function FactionViewPage() {
  const navigate = useNavigate();
  const auth = useAuth();
  const { t } = useTranslation();
  const location = useLocation();
  const notify = useApiNotify();
  const { factionId } = useParams<{ factionId: string }>();
  const state = useEntity<Faction>(factionId, (id) => fetchFaction(id, auth), {
    initial: location.state?.faction,
    onError: notify.error,
  });
  const faction = state.entity;
  const [imageDialogOpen, setImageDialogOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [characterViewMode, setCharacterViewMode] = useCollectionMode(
    'strategic.faction-characters',
    CHARACTER_VIEW_MODES
  );

  const gameQuery = useQuery({
    queryKey: ['faction-game', faction?.gameId],
    queryFn: () => fetchStrategicGame(faction!.gameId, auth),
    enabled: !!faction,
    gcTime: 0,
    placeholderData: keepPreviousData,
  });
  const charactersQuery = useQuery({
    queryKey: ['faction-characters', faction?.id],
    queryFn: () =>
      fetchFullPage((rsql, page, size) => fetchCharacters(rsql, page, size, auth), `faction.id==${faction!.id}`).then(
        (data) => data.content
      ),
    enabled: !!faction,
    gcTime: 0,
    placeholderData: keepPreviousData,
  });
  const game = gameQuery.data;
  const characters = charactersQuery.data;

  useEffect(() => {
    if (gameQuery.error) notify.error(gameQuery.error);
  }, [gameQuery.error]);

  useEffect(() => {
    if (charactersQuery.error) notify.error(charactersQuery.error);
  }, [charactersQuery.error]);

  const onDelete = (entity: Faction) =>
    deleteFaction(entity.id, auth)
      .then(() => navigate(`/strategic/games/view/${entity.gameId}`, { replace: true }))
      .catch(notify.error);

  const onImageSelected = (entity: Faction, imageUrl: string) =>
    updateFaction(entity.id, { imageUrl }, auth)
      .then(() => state.setEntity({ ...entity, imageUrl }))
      .catch(notify.error);

  const onExport = (entity: Faction) =>
    exportFaction(entity.id, auth)
      .then(({ blob, fileName }) => downloadBlob(blob, fileName))
      .catch(notify.error);

  const previewImport = (entity: Faction, request: ImportRequest) =>
    importCharacter(entity.id, request.file, { ...request, dryRun: true }, auth);

  const runImport = (entity: Faction, request: ImportRequest) =>
    importCharacter(entity.id, request.file, { ...request, dryRun: false }, auth);

  const onImported = (result: ImportResult) => {
    setImportOpen(false);
    notify.success(t('import-completed'));
    navigate(`/strategic/characters/view/${result.characterIds[0]}`);
  };

  // Spec 072: every member reads it whole. Exporting, its name, image and NPCs are the masters'; creating or importing
  // characters, the armory and the market are also for its players.
  const gameMaster = canManageStrategic(faction) || isGameMaster(auth, game);
  const writer = gameMaster || canWriteStrategic(faction);

  // Workspace spec 116: in warband mode a character starts as a recruit, so there is nothing to add or import here
  const warband = resolveOptions(game?.options).warbandMode;

  const totalLevels = characters?.reduce((sum, c) => sum + (c.experience?.availableLevel ?? 0), 0);

  return (
    <DetailPage
      breadcrumbs={[
        { name: t('home'), link: '/' },
        { name: t('strategic-module'), link: '/strategic' },
        { name: t('factions'), link: '/strategic/factions' },
        { name: faction?.name ?? t('view') },
      ]}
      entity={state}
      actions={(entity) =>
        gameMaster ? [<DownloadButton key="export" tooltip="export" onClick={() => onExport(entity)} />] : []
      }
      onEdit={
        gameMaster
          ? (entity) =>
              navigate(`/strategic/factions/edit/${entity.id}`, { state: { faction: entity, strategicGame: game } })
          : undefined
      }
      onDelete={gameMaster ? onDelete : undefined}
      hero={(entity) => ({
        title: entity.name,
        overline: t('faction'),
        image: entity.imageUrl || DEFAULT_FACTION_IMAGE_PATH,
        onImageClick: gameMaster ? () => setImageDialogOpen(true) : undefined,
        imageActionLabel: t('change-image'),
        chips: game
          ? [
              <Chip
                key="game"
                label={game.name}
                variant="outlined"
                onClick={() => navigate(`/strategic/games/view/${game.id}`, { state: { strategicGame: game } })}
              />,
            ]
          : undefined,
        pills: [
          <StatPill key="gold" label={t('gold')} value={<MoneyDisplay gold={entity.management.availableGold} />} />,
          <StatPill key="characters" label={t('characters')} value={characters?.length ?? '—'} />,
          <StatPill key="levels" label={t('total-levels')} value={totalLevels ?? '—'} />,
          <StatPill
            key="npcs"
            label={t('npcs')}
            value={(entity.npcs ?? []).reduce((sum, npc) => sum + npc.count, 0)}
          />,
        ],
      })}
    >
      {(entity) => (
        <Bento>
          {entity.description && (
            <Box sx={span(12, 12)}>
              <Panel title={t('description')}>
                <Typography variant="body2" color="text.secondary" sx={{ whiteSpace: 'pre-line' }}>
                  {entity.description}
                </Typography>
              </Panel>
            </Box>
          )}
          <Box sx={span(12, 12)}>
            <Panel
              title={t('characters')}
              extra={
                <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                  {writer && game && !warband && (
                    <CreateOrImportButton
                      onCreate={() =>
                        navigate(`/strategic/characters/create?gameId=${entity.gameId}&factionId=${entity.id}`, {
                          state: { faction: entity },
                        })
                      }
                      onImport={() => setImportOpen(true)}
                    />
                  )}
                  <CollectionModeSwitch
                    modes={CHARACTER_VIEW_MODES}
                    value={characterViewMode}
                    onChange={setCharacterViewMode}
                  />
                </Stack>
              }
            >
              {!characters ? (
                <LoadingState />
              ) : characterViewMode === 'table' ? (
                <FactionViewCharactersTable characters={characters} />
              ) : (
                <FactionViewCharacters characters={characters} />
              )}
            </Panel>
          </Box>
          {writer && game && <FactionViewRecruits faction={entity} game={game} onGoldChanged={state.refresh} />}
          <FactionViewPlayers faction={entity} game={game} onChanged={state.setEntity} />
          <FactionViewNpcs faction={entity} game={game} canEdit={gameMaster} onChanged={state.setEntity} />
          <FactionViewArmory faction={entity} gameMaster={gameMaster} canWrite={writer} onGoldChanged={state.refresh} />
          <ImportDialog
            open={importOpen}
            title={t('import-character')}
            subtitle={entity.name}
            onPreview={(request) => previewImport(entity, request)}
            onImport={(request) => runImport(entity, request)}
            onImported={onImported}
            onClose={() => setImportOpen(false)}
          />
          <ImageSelectorDialog
            value={entity.imageUrl || DEFAULT_FACTION_IMAGE_PATH}
            open={imageDialogOpen}
            onClose={() => setImageDialogOpen(false)}
            onSelect={(image) => onImageSelected(entity, image)}
          />
        </Bento>
      )}
    </DetailPage>
  );
}
