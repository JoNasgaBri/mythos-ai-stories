import { useCallback, useEffect, useRef, useState } from 'react';
import { I18nProvider, pickLang } from './i18n';
import {
  getBondRankText,
  getCampInteractionText,
  getClashArchetypeText,
  getConditionText,
  getFactionHierarchyText,
  getFactionTreatyText,
  getFeatText,
  getLocalizedSupplyLabel,
  getOrgDivisionText,
  getOrgOutpostText,
  getRomanceText,
  getSubclassText,
} from './i18n/catalogLocalizers';
import { BaseBlueprintModal } from './components/BaseBlueprintModal';
import { CharacterInventoryModal } from './components/CharacterInventoryModal';
import { ChapterBanner } from './components/ChapterBanner';
import { ClashBattleArena } from './components/ClashBattleArena';
import { ClashLauncherModal } from './components/ClashBannerTrigger';
import { ClockWeatherPopover } from './components/ClockWeatherPopover';
import { DiceRollOverlay } from './components/DiceRollOverlay';
import { DocsPortal } from './components/docs/DocsPortal';
import { InteractiveTourOverlay } from './components/InteractiveTourOverlay';
import { LevelUpModal, type LevelUpChoicePayload } from './components/LevelUpModal';
import { MediaPackModal } from './components/MediaPackModal';
import { NewsRumorsModal } from './components/NewsRumorsModal';
import { OrganizationModal } from './components/OrganizationModal';
import { ProtagonistEditModal } from './components/ProtagonistEditModal';
import { PwaInstallBanner } from './components/PwaInstallBanner';
import { QrSyncModal } from './components/QrSyncModal';
import { RelationshipsModal } from './components/RelationshipsModal';
import { RespecModal, type RespecPayload } from './components/RespecModal';
import { RestCampModal, type RestChoicePayload } from './components/RestCampModal';
import { SanctuaryHome } from './components/SanctuaryHome';
import { SaveSlotsDrawer } from './components/SaveSlotsDrawer';
import { SettingsDrawer } from './components/SettingsDrawer';
import { StoryStage } from './components/StoryStage';
import { TimelineTreeModal } from './components/TimelineTreeModal';
import { ToastStack } from './components/ToastStack';
import { TopBar } from './components/TopBar';
import { WeatherAtmosphere } from './components/WeatherAtmosphere';
import { WorkbenchModal } from './components/WorkbenchModal';
import { WorldForge } from './components/WorldForge';
import { WorldMapModal } from './components/WorldMapModal';
import { AuroraBackground } from './components/AuroraBackground';
import type { ZenRailMode } from './components/ZenLeftRail';
import { createInstantDemoCampaign } from './data/presets';
import type { TourStep } from './data/tourSteps';
import { usePwaInstall } from './hooks/usePwaInstall';
import { ambientAudio } from './engine/ambientAudio';
import {
  appendTimelineNode,
  buildCleanTimelineSnapshot,
  createBranchedCampaign,
  ensureCampaignTimeline,
} from './engine/timelineSystem';
import {
  buildClashRollModifiers,
  convertChaseToCombat,
  extractClashChoreographyBeats,
  hydrateClashState,
  resolveClashRound,
  type ClashChoreographyBeat,
  type ClashRoundResolution,
  type ClashVfxKind,
} from './engine/clashSystem';
import {
  evaluateStorytellerTrigger,
  pickStorytellerCategory,
} from './engine/eventDirector';
import {
  advanceOrgOperations,
  computeOrgOperationXp,
  computeOrgTierFromRenown,
  createStarterOperationsForCampaign,
  createStarterRecruitsForCampaign,
  demoteOrgRank,
  estimateOperationSuccess,
  getEffectiveRankTitle,
  ORG_DIVISION_META,
  ORG_OUTPOST_SPECIALTY_META,
  ORG_RANK_META,
  processDailyOrgUpkeep,
  promoteOrgRank,
  resolveOperationDeterministically,
} from './engine/orgSystem';
import { matchSceneAsset, parseTagList } from './engine/mediaPackEngine';
import { consolidateAtlasLocations } from './engine/atlasFilter';
import {
  getBaseStationMeta,
  normalizeDefensePct,
  processStrongholdDailyTick,
  reinforceBasePerimeter,
} from './engine/strongholdEngine';
import {
  computeSellPrice,
  enrichItemDefaults,
} from './engine/itemSystem';
import {
  computeBondRank,
  inferEffectiveRomanceStatus,
  resolveCompanionPersonalArc,
  ROMANCE_STATUS_META,
} from './engine/bondSystem';
import { DND_CLASSES, DND_FEATS } from './data/dnd52Catalog';
import {
  detectOpposedNpc,
  evaluateOpposedContest,
  findPartyAdvantage,
  inferActionAttribute,
  isUnarmedContest,
  resolveDndDeathSave,
  resolveDndSavingThrow,
  resolveFateCheck,
} from './engine/diceEngine';
import {
  executeDnd52BonusAction,
  executeDnd52FreeMove,
  resolveDnd52ClashRound,
} from './engine/dnd52ClashResolver';
import {
  applyDnd2024LongRest,
  applyDnd2024ShortRest,
  applyDndDamageWithTempHp,
  applyDndTempHpGain,
  awardCompanionsXp,
  buildDnd5eSheetFromConfig,
  computeClassResourcesForLevel,
  computeMaxHpForRuleset,
  computeNpcCombatProfile,
  computeNpcArmorClass,
  computeNpcMaxHpForRuleset,
  ensureCompanionDndSheet,
  getDifficultyBalance,
  getThemedClassLabel,
  getThemedSkillLabel,
  getXpDeltaForRuleset,
  hydrateDnd5eSheetFromLegacy,
  isDndRuleset,
  recalculateNpcDerivedStats,
  rollDiceFormula,
} from './engine/dnd52Rules';
import {
  advanceClockByMinutes,
  advanceClockToNextMorning,
  ATTRIBUTE_META,
  DEFAULT_ATTRIBUTES,
  defaultBaseSuppliesForTheme,
  defaultCurrencyForTheme,
  defaultNpcAttributes,
  defaultStrongholdForTheme,
  defaultWorldClockForTheme,
  deriveRelationshipFromAffinity,
  EPIC_BOON_ATTRIBUTE_CAP,
  formatClockTime,
  getEffectiveAttributes,
  getProficiencyBonus,
  getSupplyMetaForTheme,
  inferItemStorage,
  isVehicleLikeItem,
  vehiclesMatchName,
  MAX_LEVEL,
  MAX_PARTY_SIZE,
  MAX_SHORT_RESTS_PER_DAY,
  NATURAL_ATTRIBUTE_CAP,
  STRONGHOLD_UPGRADE_CATALOG,
  SUPPLY_KEYS,
} from './engine/rpgSystem';
import {
  applyCodexChanges,
  applyStateChanges,
  fetchApiHealth,
  requestCampaignEpilogue,
  requestClashInit,
  requestCraftUpgrade,
  requestFictionalMapArt,
  requestJournalSummary,
  requestLivingWorldPulse,
  requestMapGeocode,
  requestNpcPortrait,
  requestOrgOperationReport,
  requestOrgOperations,
  requestOrgRecruits,
  requestPortraitIllustration,
  requestSceneIllustration,
  requestSceneSpeech,
  requestStoryStart,
  requestStoryTurn,
  requestWorldEvent,
  requestWorldRumors,
  shouldUseGemini,
  type ApiHealthStatus,
} from './services/storyApi';
import {
  createSaveSlotAsync,
  deleteCampaignAsync,
  deleteSaveSlotAsync,
  exportCampaignJson,
  loadCampaignsAsync,
  loadSaveSlotsAsync,
  loadSettings,
  loadTimelineSnapshotAsync,
  parseImportedCampaign,
  pruneTimelineSnapshotsAsync,
  saveCampaignAsync,
  saveSettings,
  saveTimelineSnapshotAsync,
} from './storage/campaignStore';
import type {
  ActionIntent,
  ActionRisk,
  AppSettings,
  AppView,
  AttributeId,
  BaseStationRole,
  Campaign,
  CampaignEpilogue,
  CampaignStatus,
  CampInteractionKind,
  ChapterTransitionEvent,
  ClashActionPayload,
  ClashAllyDirective,
  ClashArchetype,
  ClashEnemy,
  ClashZone,
  CraftRequest,
  CraftResponse,
  DiceRollResult,
  DifficultyId,
  FactionRecord,
  FactionTreaty,
  InventoryItem,
  ItemStorageLocation,
  JournalEntry,
  LocationRecord,
  MediaAsset,
  NpcRecord,
  OrganizationArchetype,
  OrganizationState,
  OrgDivisionId,
  OrgHierarchyConfig,
  OrgOperation,
  OrgOutpostSpecialty,
  OrgPolicies,
  OrgRecruitCandidate,
  PlayerState,
  RomanceStatus,
  SaveSlot,
  StateDelta,
  StoryEntry,
  SuggestedClashCue,
  SupplyType,
  TacticalAction,
  TimelineBranchPoint,
  TimelineNodeKind,
  ToastMessage,
  VehicleRecord,
  WorldClock,
  WorldConfig,
  WorldEventCategory,
  WorldEventChoice,
  WorldEventRecord,
  WorldRumorItem,
  WorldThemeId,
} from './types/game';

function toTacticalActions(
  raw: Array<{
    label: string;
    intent: ActionIntent;
    risk: ActionRisk;
    requiresRoll?: boolean;
    rollSkillHint?: string;
    attribute?: AttributeId;
    effectTag?: string;
    unlockHint?: string;
  }>,
): TacticalAction[] {
  return raw.map((a, idx) => ({
    id: `act_${Date.now()}_${idx}`,
    label: a.label,
    intent: a.intent,
    risk: a.risk,
    requiresRoll: a.requiresRoll,
    rollSkillHint: a.rollSkillHint,
    attribute: a.attribute,
    effectTag: a.effectTag,
    unlockHint: a.unlockHint,
  }));
}

function evaluateStatus(vigor: number, tension: number): CampaignStatus {
  if (vigor <= 0) return 'crisis_vigor';
  if (tension >= 100) return 'crisis_tension';
  return 'active';
}

export function App() {
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [activeCampaign, setActiveCampaign] = useState<Campaign | null>(null);
  const [saveSlots, setSaveSlots] = useState<SaveSlot[]>([]);
  const [view, setView] = useState<AppView>('home');
  const [docsReturnView, setDocsReturnView] = useState<'home' | 'forge' | 'stage'>('home');
  const [docsInitialArticleId, setDocsInitialArticleId] = useState<string | undefined>(undefined);
  const [previewTheme, setPreviewTheme] = useState<WorldThemeId>('fantasy');

  const [apiHealth, setApiHealth] = useState<ApiHealthStatus>({
    ok: false,
    hasServerKey: false,
    defaultModel: 'gemini-3.8-flash',
  });

  const [isBusy, setIsBusy] = useState(false);
  const [isSummarizing, setIsSummarizing] = useState(false);
  const [illustratingEntryId, setIllustratingEntryId] = useState<string | null>(null);
  const [isGeneratingPortrait, setIsGeneratingPortrait] = useState(false);
  const [generatingNpcPortraitId, setGeneratingNpcPortraitId] = useState<string | null>(null);
  const [speakingEntryId, setSpeakingEntryId] = useState<string | null>(null);
  const [loadingSpeechEntryId, setLoadingSpeechEntryId] = useState<string | null>(null);
  const [worldMapOpen, setWorldMapOpen] = useState(false);
  const [isSyncingMapGeo, setIsSyncingMapGeo] = useState(false);
  const [isGeneratingMapArt, setIsGeneratingMapArt] = useState(false);
  const [clockOpen, setClockOpen] = useState(false);
  const [restModalOpen, setRestModalOpen] = useState(false);
  const [charInventoryOpen, setCharInventoryOpen] = useState(false);
  const [charInventoryFocusId, setCharInventoryFocusId] = useState<string | null>(null);
  const openCharacterInventory = (characterId?: string) => {
    setCharInventoryFocusId(characterId ?? 'player');
    setCharInventoryOpen(true);
  };
  const [editProtagonistOpen, setEditProtagonistOpen] = useState(false);
  const [baseBlueprintOpen, setBaseBlueprintOpen] = useState(false);
  const [relationshipsOpen, setRelationshipsOpen] = useState(false);
  const [relationshipsFocusNpcId, setRelationshipsFocusNpcId] = useState<string | null>(null);
  const [organizationOpen, setOrganizationOpen] = useState(false);
  const [isLoadingOrgRecruits, setIsLoadingOrgRecruits] = useState(false);
  const [isLoadingOrgOps, setIsLoadingOrgOps] = useState(false);
  const [resolvingOrgOpId, setResolvingOrgOpId] = useState<string | null>(null);
  const [lastOrgReportBanner, setLastOrgReportBanner] = useState<{
    opTitle: string;
    grade: string;
    rollSummary: string;
    narrativeReport: string;
    squadQuote?: { speaker: string; text: string };
  } | null>(null);
  const [rumorsOpen, setRumorsOpen] = useState(false);
  const [isFetchingRumors, setIsFetchingRumors] = useState(false);
  const [workbenchOpen, setWorkbenchOpen] = useState(false);
  const [isCrafting, setIsCrafting] = useState(false);
  const [lastCraftResult, setLastCraftResult] = useState<CraftResponse | null>(null);
  const [focusEventNonce, setFocusEventNonce] = useState(0);
  const [isGeneratingEvent, setIsGeneratingEvent] = useState(false);
  const [queuedUseItem, setQueuedUseItem] = useState<InventoryItem | null>(null);
  const [queuedSayNpc, setQueuedSayNpc] = useState<NpcRecord | null>(null);
  const [undoStack, setUndoStack] = useState<Campaign[]>([]);
  const [lastTurnMeta, setLastTurnMeta] = useState<{
    preTurnSnapshot: Campaign;
    actionText: string;
    intent: ActionIntent;
    risk: ActionRisk;
    requiresRoll?: boolean;
    isDirection: boolean;
    forcedAttribute?: AttributeId;
    diceRoll?: DiceRollResult;
    clashAction?: ClashActionPayload;
    clashResolution?: ClashRoundResolution;
  } | null>(null);
  const [clashLauncherOpen, setClashLauncherOpen] = useState(false);
  const [isStartingClash, setIsStartingClash] = useState(false);
  const [suggestedClash, setSuggestedClash] = useState<SuggestedClashCue | null>(
    null,
  );
  const [arenaDiceRoll, setArenaDiceRoll] = useState<DiceRollResult | null>(null);
  const [arenaBeats, setArenaBeats] = useState<ClashChoreographyBeat[]>([]);
  const [arenaBattleNonce, setArenaBattleNonce] = useState(0);
  const [arenaBossArtUrl, setArenaBossArtUrl] = useState<string | null>(null);
  const [isGeneratingBossArt, setIsGeneratingBossArt] = useState(false);
  const [isFinishingClash, setIsFinishingClash] = useState(false);
  const [levelUpModalOpen, setLevelUpModalOpen] = useState(false);
  const [respecTarget, setRespecTarget] = useState<'player' | string | null>(null);
  const [lastArenaTurnSnapshot, setLastArenaTurnSnapshot] = useState<{
    campSnapshot: Campaign;
    payload: ClashActionPayload;
    vfx: ClashVfxKind;
  } | null>(null);
  const [activeDiceRoll, setActiveDiceRoll] = useState<DiceRollResult | null>(null);
  const [chapterBanner, setChapterBanner] = useState<ChapterTransitionEvent | null>(null);
  const [focusMode, setFocusMode] = useState(false);
  const [leftRailMode, setLeftRailMode] = useState<ZenRailMode>('compact');
  const [mobileLeftRailOpen, setMobileLeftRailOpen] = useState(false);
  const [mobileRightHudOpen, setMobileRightHudOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [savesOpen, setSavesOpen] = useState(false);
  const [timelineOpen, setTimelineOpen] = useState(false);
  const [mediaPackOpen, setMediaPackOpen] = useState(false);
  const [tourOpen, setTourOpen] = useState(false);
  const [iosInstallGuideOpen, setIosInstallGuideOpen] = useState(false);
  const pwa = usePwaInstall();
  const [qrSyncState, setQrSyncState] = useState<{
    open: boolean;
    mode: 'send' | 'receive';
    campaign: Campaign | null;
    receiveCode?: string;
  }>({
    open: false,
    mode: 'send',
    campaign: null,
  });
  const [settingsInitialTab, setSettingsInitialTab] = useState<
    'ai' | 'game' | 'reading'
  >('game');

  const [pulsePaused, setPulsePaused] = useState(false);
  const [pulseSecondsLeft, setPulseSecondsLeft] = useState(
    settings.livingWorldSeconds,
  );

  const [awaitingInspirationDecision, setAwaitingInspirationDecision] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [restoredDraft, setRestoredDraft] = useState<{
    id: number;
    text: string;
  } | null>(null);

  const activeCampaignRef = useRef<Campaign | null>(activeCampaign);
  activeCampaignRef.current = activeCampaign;
  const bannerTimerRef = useRef<number | null>(null);
  const speechAudioRef = useRef<HTMLAudioElement | null>(null);
  const diceDecisionRef = useRef<((decision: 'continue' | 'reroll') => void) | null>(null);
  const turnSeqRef = useRef(0);
  const isTurnInFlightRef = useRef(false);
  const turnAbortRef = useRef<AbortController | null>(null);
  const pulseSecondsRef = useRef(settings.livingWorldSeconds);
  pulseSecondsRef.current = pulseSecondsLeft;

  const tr = useCallback(
    (pt: string, en: string, fr: string) => pickLang(settings.language, pt, en, fr),
    [settings.language],
  );

  const cancelActiveTurnRequest = useCallback(() => {
    turnSeqRef.current += 1;
    if (diceDecisionRef.current) {
      diceDecisionRef.current('continue');
      diceDecisionRef.current = null;
      setAwaitingInspirationDecision(false);
    }
    if (turnAbortRef.current) {
      turnAbortRef.current.abort();
      turnAbortRef.current = null;
    }
    isTurnInFlightRef.current = false;
  }, []);

  const triggerChapterBanner = useCallback(
    (eyebrow: string, title: string, subtitle?: string) => {
      if (bannerTimerRef.current) {
        window.clearTimeout(bannerTimerRef.current);
      }
      setChapterBanner({
        id: `banner_${Date.now()}`,
        eyebrow,
        title,
        subtitle,
      });
      bannerTimerRef.current = window.setTimeout(() => {
        setChapterBanner(null);
      }, 2750);
    },
    [],
  );

  const pushToast = useCallback(
    (kind: ToastMessage['kind'], message: string) => {
      const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, kind, message }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    [],
  );

  useEffect(() => {
    void fetchApiHealth().then(setApiHealth);
    void loadCampaignsAsync().then(setCampaigns);

    // Auto-detect scanned QR sync link (?sync=CODIGO) or PWA shortcuts (?view=docs / ?action=receive-qr)
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const syncCode = params.get('sync')?.trim();
      const viewParam = params.get('view')?.trim();
      const actionParam = params.get('action')?.trim();
      let cleaned = false;

      if (syncCode && syncCode.length >= 4) {
        params.delete('sync');
        cleaned = true;
        setQrSyncState({
          open: true,
          mode: 'receive',
          campaign: null,
          receiveCode: syncCode.toUpperCase(),
        });
      } else if (viewParam === 'docs') {
        params.delete('view');
        cleaned = true;
        setView('docs');
      } else if (actionParam === 'receive-qr') {
        params.delete('action');
        cleaned = true;
        setQrSyncState({
          open: true,
          mode: 'receive',
          campaign: null,
        });
      }

      if (cleaned) {
        const nextUrl = `${window.location.pathname}${
          params.toString() ? `?${params.toString()}` : ''
        }${window.location.hash}`;
        window.history.replaceState({}, '', nextUrl);
      }
    }
  }, []);

  useEffect(() => {
    if (!activeCampaign) {
      setSaveSlots([]);
      return;
    }
    void loadSaveSlotsAsync(activeCampaign.id).then(setSaveSlots);
  }, [activeCampaign?.id]);

  const effectiveTheme: WorldThemeId =
    view === 'stage' && activeCampaign
      ? activeCampaign.world.primaryTheme
      : previewTheme;

  useEffect(() => {
    const root = document.documentElement;
    root.lang = settings.language;
    root.setAttribute('data-world-theme', effectiveTheme);
    root.setAttribute('data-color-mode', settings.colorMode);
    root.style.setProperty('--reader-font', settings.readerFont);
    root.style.setProperty('--reader-size', `${settings.readerFontSize}px`);
    document.title = pickLang(
      settings.language,
      'MYTHOS — Crônicas Vivas com IA',
      'MYTHOS — Living AI Chronicles',
      'MYTHOS — Chroniques Vivantes par IA',
    );
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) {
      metaDesc.setAttribute(
        'content',
        pickLang(
          settings.language,
          'MYTHOS — RPG narrativo vivo com IA, Atlas Híbrido, Guilda, Linhas Temporais E Se?, Sync QR Code e modo leitura offline.',
          'MYTHOS — Living AI tabletop RPG with Hybrid Atlas, Guilds, What If? Timelines, QR Sync & offline reader mode.',
          'MYTHOS — JDR narratif vivant par IA avec Atlas Hybride, Guildes, Lignes Temporelles, Sync QR et mode hors-ligne.',
        ),
      );
    }
  }, [
    effectiveTheme,
    settings.language,
    settings.colorMode,
    settings.readerFont,
    settings.readerFontSize,
  ]);

  const activeWeather =
    view === 'stage' && activeCampaign?.worldClock?.weatherType
      ? activeCampaign.worldClock.weatherType
      : 'cloudy';
  const activeTension =
    view === 'stage' && activeCampaign ? activeCampaign.player.tension : 15;

  useEffect(() => {
    if (settings.ambientSoundEnabled) {
      ambientAudio.start(effectiveTheme, settings.ambientVolume);
      ambientAudio.setTheme(effectiveTheme);
      ambientAudio.setWeather(activeWeather);
      ambientAudio.setTension(activeTension);
      ambientAudio.setVolume(settings.ambientVolume);
    } else {
      ambientAudio.stop();
    }
  }, [
    activeTension,
    activeWeather,
    effectiveTheme,
    settings.ambientSoundEnabled,
    settings.ambientVolume,
  ]);

  useEffect(() => {
    return () => {
      ambientAudio.stop();
      if (speechAudioRef.current) {
        speechAudioRef.current.pause();
        speechAudioRef.current = null;
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const stopSpeechPlayback = useCallback(() => {
    if (speechAudioRef.current) {
      speechAudioRef.current.pause();
      speechAudioRef.current.currentTime = 0;
      speechAudioRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setSpeakingEntryId(null);
  }, []);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      saveSettings(next);
      if (typeof patch.livingWorldSeconds === 'number') {
        setPulseSecondsLeft(patch.livingWorldSeconds);
      }
      return next;
    });
    if (patch.language && activeCampaignRef.current && activeCampaignRef.current.language !== patch.language) {
      const updated = { ...activeCampaignRef.current, language: patch.language };
      activeCampaignRef.current = updated;
      setActiveCampaign(updated);
      void saveCampaignAsync(updated).then(setCampaigns);
    }
  }, []);

  const persistActiveCampaign = useCallback((next: Campaign) => {
    activeCampaignRef.current = next;
    setActiveCampaign(next);
    void saveCampaignAsync(next).then(setCampaigns);
  }, []);

  const runJournalCompressionIfNeeded = useCallback(
    async (camp: Campaign, manual = false) => {
      if (isSummarizing) return;
      setIsSummarizing(true);
      try {
        const chapterRes = await requestJournalSummary(
          camp,
          'chapter',
          settings,
          apiHealth,
        );

        const nextEntryCount = camp.journalEntryCount + 1;
        const newEntry: JournalEntry = {
          id: `jour_${Date.now()}`,
          chapter: camp.currentChapter,
          title: chapterRes.title,
          summary: chapterRes.summary,
          turnRange: `T${Math.max(1, camp.turnCount - 4)}–T${camp.turnCount}`,
          createdAt: Date.now(),
        };

        let nextJournal = [...camp.player.journal, newEntry];
        let nextChapter = camp.currentChapter;
        let nextArcNumber = camp.arcNumber;
        let nextEraSummaries = [...camp.eraSummaries];

        // Layer 2: Every 10 chapter summaries, archive the Book/Arc permanently into eraSummaries
        if (nextEntryCount % 10 === 0) {
          const arcRes = await requestJournalSummary(
            { ...camp, player: { ...camp.player, journal: nextJournal } },
            'arc_compression',
            settings,
            apiHealth,
          );
          nextEraSummaries = [
            ...nextEraSummaries,
            {
              id: `arc_${Date.now()}`,
              chapter: camp.arcNumber,
              title: arcRes.title,
              summary: arcRes.summary,
              turnRange: `Arco ${camp.arcNumber}`,
              isArcCompression: true,
              createdAt: Date.now(),
            },
          ];
          nextJournal = [];
          nextArcNumber += 1;
          nextChapter += 1;
        }

        const latestCamp = activeCampaignRef.current;
        if (latestCamp && latestCamp.id === camp.id) {
          persistActiveCampaign({
            ...latestCamp,
            currentChapter: nextChapter,
            arcNumber: nextArcNumber,
            eraSummaries: nextEraSummaries,
            journalEntryCount: nextEntryCount,
            player: {
              ...latestCamp.player,
              journal: nextJournal,
            },
          });
          if (nextChapter > camp.currentChapter) {
            triggerChapterBanner(
              `${tr('Arco', 'Act', 'Acte')} ${nextArcNumber} · ${tr('Novo Livro', 'New Book', 'Nouveau Livre')}`,
              `${tr('Capítulo', 'Chapter', 'Chapitre')} ${nextChapter}`,
              chapterRes.title,
            );
          }
          pushToast(
            'journal',
            manual
              ? `${tr('Capítulo registrado:', 'Chapter recorded:', 'Chapitre enregistré :')} ${chapterRes.title}`
              : `${tr('Crônica atualizada:', 'Chronicle updated:', 'Chronique mise à jour :')} ${chapterRes.title}`,
          );
        }
      } catch (err) {
        if (manual) {
          pushToast(
            'error',
            err instanceof Error ? err.message : tr('Erro ao resumir crônica.', 'Failed to summarize chronicle.', 'Erreur lors du résumé de la chronique.'),
          );
        }
      } finally {
        setIsSummarizing(false);
      }
    },
    [
      apiHealth,
      isSummarizing,
      persistActiveCampaign,
      pushToast,
      settings,
      tr,
      triggerChapterBanner,
    ],
  );

  const handleGenerateEpilogue = useCallback(
    async (outcome: 'fallen' | 'victory', overrideCamp?: Campaign) => {
      const camp = overrideCamp ?? activeCampaignRef.current;
      if (!camp) return;

      setIsBusy(true);
      try {
        const res = await requestCampaignEpilogue(
          camp,
          outcome,
          settings,
          apiHealth,
        );

        const criticalHits = camp.entries.filter(
          (e) => e.diceRoll?.outcome === 'critical_success',
        ).length;
        const criticalFails = camp.entries.filter(
          (e) => e.diceRoll?.outcome === 'critical_failure',
        ).length;

        const epilogue: CampaignEpilogue = {
          title: res.title,
          outcome,
          summary: res.summary,
          finalWords: res.finalWords,
          stats: {
            turns: camp.turnCount,
            chapters: camp.currentChapter,
            npcsMet: camp.codex.npcs.length,
            locationsDiscovered: camp.codex.locations.length,
            questsCompleted: camp.player.quests.filter(
              (q) => q.status === 'completed',
            ).length,
            criticalHits,
            criticalFails,
          },
          createdAt: Date.now(),
        };

        persistActiveCampaign({
          ...camp,
          status: outcome === 'fallen' ? 'ended_fallen' : 'ended_victory',
          epilogue,
          actions: [],
          engineUsed: res.engineUsed,
        });

        pushToast(
          outcome === 'fallen' ? 'crisis' : 'save',
          `${tr('Epílogo gerado:', 'Epilogue generated:', 'Épilogue généré :')} ${res.title}`,
        );
      } catch (err) {
        pushToast(
          'error',
          err instanceof Error ? err.message : tr('Erro ao gerar epílogo.', 'Failed to generate epilogue.', 'Erreur lors de la génération de l’épilogue.'),
        );
      } finally {
        setIsBusy(false);
      }
    },
    [apiHealth, persistActiveCampaign, pushToast, settings, tr],
  );

  const handleIllustrateEntry = useCallback(
    async (entryId: string, campOverride?: Campaign) => {
      const camp = campOverride ?? activeCampaignRef.current;
      if (!camp || illustratingEntryId) return;
      const targetEntry = camp.entries.find((e) => e.id === entryId);
      if (!targetEntry) return;

      setIllustratingEntryId(entryId);
      try {
        const res = await requestSceneIllustration(
          camp,
          targetEntry,
          settings,
          apiHealth,
        );

        const latest = activeCampaignRef.current;
        const base = latest && latest.id === camp.id ? latest : camp;
        const updatedEntries = base.entries.map((e) =>
          e.id === entryId
            ? {
                ...e,
                imageUrl: res.dataUrl,
                imageCaption: res.caption,
                imageEngine: res.engineUsed,
              }
            : e,
        );

        let nextMediaAssets = base.mediaAssets;
        if (
          base.mediaPackAutoCacheAi !== false &&
          res.engineUsed === 'gemini' &&
          res.dataUrl &&
          !(base.mediaAssets ?? []).some((a) => a.url === res.dataUrl)
        ) {
          const subject = targetEntry.location || base.currentLocation;
          const tags = parseTagList([
            subject,
            targetEntry.mood || base.currentMood || '',
            targetEntry.sceneTitle || '',
          ]);
          const cachedAsset: MediaAsset = {
            id: `media_ai_${Date.now().toString(36)}`,
            role: 'situation',
            subject,
            tags: tags.length > 0 ? tags : ['cena'],
            caption: res.caption,
            url: res.dataUrl,
            source: 'ai_cached',
            createdAt: Date.now(),
          };
          nextMediaAssets = [cachedAsset, ...(base.mediaAssets ?? [])].slice(0, 120);
        }

        persistActiveCampaign({
          ...base,
          coverImageUrl: res.dataUrl,
          mediaAssets: nextMediaAssets,
          entries: updatedEntries,
        });
        pushToast('info', `${tr('Ilustração gerada:', 'Illustration generated:', 'Illustration générée :')} ${res.caption}`);
      } catch (err) {
        pushToast(
          'error',
          err instanceof Error ? err.message : tr('Falha ao ilustrar cena.', 'Failed to illustrate scene.', 'Échec de l’illustration de la scène.'),
        );
      } finally {
        setIllustratingEntryId(null);
      }
    },
    [apiHealth, illustratingEntryId, persistActiveCampaign, pushToast, settings, tr],
  );

  const handleGeneratePortrait = useCallback(async () => {
    const camp = activeCampaignRef.current;
    if (!camp || isGeneratingPortrait) return;

    setIsGeneratingPortrait(true);
    try {
      const equippedItems = camp.player.inventory
        .filter((i) => i.equipped)
        .map((i) => i.name);
      const res = await requestPortraitIllustration(
        camp.world,
        {
          name: camp.player.name,
          occupation: camp.player.occupation,
          traits: camp.player.traits,
          equippedItems,
        },
        settings,
        apiHealth,
      );
      const latest = activeCampaignRef.current;
      if (latest && latest.id === camp.id) {
        persistActiveCampaign({
          ...latest,
          player: {
            ...latest.player,
            portraitUrl: res.dataUrl,
            portraitEngine: res.engineUsed,
          },
        });
        pushToast('info', `${tr('Retrato atualizado:', 'Portrait updated:', 'Portrait mis à jour :')} ${camp.player.name}`);
      }
    } catch (err) {
      pushToast(
        'error',
        err instanceof Error ? err.message : tr('Falha ao gerar retrato.', 'Failed to generate portrait.', 'Échec de la génération du portrait.'),
      );
    } finally {
      setIsGeneratingPortrait(false);
    }
  }, [apiHealth, isGeneratingPortrait, persistActiveCampaign, pushToast, settings, tr]);

  const handleStartForgedCampaign = async (draft: Campaign) => {
    stopSpeechPlayback();
    setUndoStack([]);
    setLastTurnMeta(null);
    setIsBusy(true);
    setActiveCampaign(draft);
    setPreviewTheme(draft.world.primaryTheme);
    setView('stage');
    setPulseSecondsLeft(settings.livingWorldSeconds);
    setPulsePaused(false);
    triggerChapterBanner(
      tr('Prólogo · Crônica do Mundo', 'Prologue · World Chronicle', 'Prologue · Chronique du Monde'),
      draft.world.title,
      draft.world.era,
    );

    try {
      const response = await requestStoryStart(draft, settings, apiHealth);
      const { nextPlayer, deltas: playerDeltas } = applyStateChanges(
        draft.player,
        response.stateChanges,
        0,
        { ruleset: draft.ruleset, difficulty: draft.difficulty, lang: settings.language },
      );
      const { nextCodex, deltas: codexDeltas } = applyCodexChanges(
        draft.codex,
        response.location,
        0,
        response.stateChanges,
        draft.ruleset,
        settings.language,
      );
      const allDeltas = [...playerDeltas, ...codexDeltas];
      const nextActions = toTacticalActions(response.actions);

      const prologueText =
        response.worldPrologue?.trim() || draft.world.history || draft.world.premise;

      const prologueEntry: StoryEntry = {
        id: `entry_prologue_${Date.now()}`,
        role: 'prologue',
        turn: 0,
        chapter: 0,
        sceneTitle: `${tr('Prólogo', 'Prologue', 'Prologue')} · ${draft.world.title}`,
        location: draft.world.era,
        mood: draft.world.tone,
        text: prologueText,
        timestamp: Date.now() - 500,
      };

      const openingEntry: StoryEntry = {
        id: `entry_${Date.now()}`,
        role: 'narrator',
        turn: 0,
        chapter: 1,
        sceneTitle: response.sceneTitle,
        location: response.location,
        mood: response.mood,
        text: response.narration,
        beats: response.beats,
        deltas: allDeltas,
        timestamp: Date.now(),
      };

      const readyCampaign: Campaign = {
        ...draft,
        currentLocation: response.location,
        currentMood: response.mood,
        player: nextPlayer,
        codex: nextCodex,
        status: 'active',
        arcNumber: 1,
        eraSummaries: [],
        actions: nextActions,
        entries: [prologueEntry, openingEntry],
        interactionId: response.interactionId,
        engineUsed: response.engineUsed,
      };

      persistActiveCampaign(readyCampaign);

      for (const d of allDeltas.slice(0, 3)) {
        pushToast(d.kind, d.label);
      }

      if (settings.autoIllustrateScenes) {
        void handleIllustrateEntry(prologueEntry.id, readyCampaign);
      }
    } catch (err) {
      pushToast(
        'error',
        err instanceof Error ? err.message : tr('Erro ao iniciar a crônica.', 'Failed to start chronicle.', 'Erreur au démarrage de la chronique.'),
      );
    } finally {
      setIsBusy(false);
    }
  };

  const handlePlayInstantDemo = () => {
    stopSpeechPlayback();
    setUndoStack([]);
    setLastTurnMeta(null);
    const demo = ensureCampaignTimeline(
      createInstantDemoCampaign(settings.language),
      settings.language,
    );
    const originNode = demo.timeline?.nodes[0];
    if (originNode) {
      originNode.hasSnapshot = true;
      void saveTimelineSnapshotAsync(
        buildCleanTimelineSnapshot(demo, originNode.id),
      );
    }
    persistActiveCampaign(demo);
    setPreviewTheme(demo.world.primaryTheme);
    setPulseSecondsLeft(settings.livingWorldSeconds);
    setPulsePaused(false);
    setView('stage');
    triggerChapterBanner(
      tr('Prólogo · Crônica do Mundo', 'Prologue · World Chronicle', 'Prologue · Chronique du Monde'),
      demo.world.title,
      demo.world.era,
    );
    pushToast('save', `${tr('Crônica aberta:', 'Chronicle opened:', 'Chronique ouverte :')} ${demo.world.title}`);
  };

  const handleStartFreeformStory = (
    difficulty: DifficultyId,
    theme: WorldThemeId,
  ) => {
    const now = Date.now();
    const lang = settings.language;
    updateSettings({ difficulty });

    const openingText =
      lang === 'en'
        ? 'Welcome to MYTHOS Freeform Mode (No Limits). There is no pre-written lore locking you in.\n\nTell me in your own words: what world, genre mix, era, and character do you want to play today? You can start days before an outbreak, inside a fantasy guild, in a modern city, or anywhere else—and we will build your world, bonds, dungeons, and progression together. (Tip: you also have +6 free BG3 Attribute Points waiting in your Character Sheet!)'
        : lang === 'fr'
          ? 'Bienvenue en Mode Histoire Libre (Sans Limites). Aucun lore figé ne vous retient.\n\nDécrivez librement le monde, le mélange de genres, l’époque et le personnage que vous souhaitez incarner — nous construirons votre aventure, vos liens et votre progression ensemble.'
          : 'Bem-vindo ao Modo História Livre (Sem Limites). Não existe nenhum lore pré-fabricado te prendendo aqui.\n\nMe conte do seu jeito: qual mundo, mistura de gêneros, época e personagem você quer viver hoje? Você pode começar uma semana antes de um colapso, num reino de fantasia com dungeons, numa cidade moderna ou em qualquer ideia sua — a ficha BG3, habilidades, dinheiro, vínculos e escolhas vão evoluir com você desde a primeira mensagem. (Dica: você já começa com +6 pontos livres de atributo para distribuir na Ficha!)';

    const starterActions: TacticalAction[] =
      lang === 'en'
        ? [
            {
              id: `ff_1_${now}`,
              label: 'Modern city, 1 week before a mysterious outbreak — I want to prepare, gather money, and protect someone close.',
              intent: 'survival',
              risk: 'safe',
              requiresRoll: false,
              attribute: 'wis',
              effectTag: 'Pre-Apocalypse',
            },
            {
              id: `ff_2_${now}`,
              label: 'Dark fantasy realm full of dungeons, guilds, magic training, and rival adventurers.',
              intent: 'bold',
              risk: 'safe',
              requiresRoll: false,
              attribute: 'str',
              effectTag: 'Dungeon RPG',
            },
            {
              id: `ff_3_${now}`,
              label: 'Neo-noir cyberpunk metropolis where I climb from street runner to syndicate legend.',
              intent: 'stealth',
              risk: 'safe',
              requiresRoll: false,
              attribute: 'dex',
              effectTag: 'Cyberpunk',
            },
            {
              id: `ff_4_${now}`,
              label: 'Grounded drama, intrigue, relationships, and hidden secrets in a normal city.',
              intent: 'diplomatic',
              risk: 'safe',
              requiresRoll: false,
              attribute: 'cha',
              effectTag: 'Bonds & Mystery',
            },
          ]
        : lang === 'fr'
          ? [
              {
                id: `ff_1_${now}`,
                label: 'Ville moderne, 1 semaine avant une épidémie mystérieuse — préparer des vivres et protéger mes proches.',
                intent: 'survival',
                risk: 'safe',
                requiresRoll: false,
                attribute: 'wis',
                effectTag: 'Pré-Apocalypse',
              },
              {
                id: `ff_2_${now}`,
                label: 'Royaume de fantasy avec guildes, donjons inexplorés, entraînement et compagnons.',
                intent: 'bold',
                risk: 'safe',
                requiresRoll: false,
                attribute: 'str',
                effectTag: 'Donjon JDR',
              },
              {
                id: `ff_3_${now}`,
                label: 'Métropole cyberpunk néo-noire où je gravis les échelons de la rue aux syndicats.',
                intent: 'stealth',
                risk: 'safe',
                requiresRoll: false,
                attribute: 'dex',
                effectTag: 'Cyberpunk',
              },
              {
                id: `ff_4_${now}`,
                label: 'Mystère urbain axé sur les relations, les secrets et les dilemmes moraux.',
                intent: 'diplomatic',
                risk: 'safe',
                requiresRoll: false,
                attribute: 'cha',
                effectTag: 'Liens & Mystère',
              },
            ]
          : [
            {
              id: `ff_1_${now}`,
              label: 'Cidade moderna, 1 semana antes de um surto misterioso — quero me preparar, levantar dinheiro e proteger alguém próximo.',
              intent: 'survival',
              risk: 'safe',
              requiresRoll: false,
              attribute: 'wis',
              effectTag: 'Pré-Apocalipse',
            },
            {
              id: `ff_2_${now}`,
              label: 'Fantasia medieval com guildas, dungeons inexploradas, treino de habilidades e companheiros.',
              intent: 'bold',
              risk: 'safe',
              requiresRoll: false,
              attribute: 'str',
              effectTag: 'Dungeon RPG',
            },
            {
              id: `ff_3_${now}`,
              label: 'Metrópole cyberpunk onde começo do zero, faço contatos, hackeio corporações e subo na vida.',
              intent: 'stealth',
              risk: 'safe',
              requiresRoll: false,
              attribute: 'dex',
              effectTag: 'Cyberpunk',
            },
            {
              id: `ff_4_${now}`,
              label: 'Mistério urbano com foco em relacionamentos, escolhas morais, segredos e investigação livre.',
              intent: 'diplomatic',
              risk: 'safe',
              requiresRoll: false,
              attribute: 'cha',
              effectTag: 'Vínculos',
            },
          ];

    const freeformAttrs = { ...DEFAULT_ATTRIBUTES };
    const freeformDnd = buildDnd5eSheetFromConfig({
      classId: 'fighter',
      speciesId: 'human',
      backgroundId: 'wayfarer',
      level: 1,
      attributes: freeformAttrs,
    });
    const freeformMaxHp = computeMaxHpForRuleset('dnd5e_2024', {
      level: 1,
      attributes: freeformAttrs,
      inventory: [],
      dnd: freeformDnd,
    } as unknown as PlayerState);

    const freeformCampaign: Campaign = {
      id: `camp_free_${now}_${Math.random().toString(36).slice(2, 6)}`,
      createdAt: now,
      updatedAt: now,
      ruleset: 'dnd5e_2024',
      progressionMode: 'xp',
      freeformMode: true,
      world: {
        title: pickLang(lang, 'Nova História Livre', 'New Freeform Chronicle', 'Nouvelle Histoire Libre'),
        primaryTheme: theme,
        genres: [pickLang(lang, 'Livre', 'Freeform', 'Libre')],
        tone: pickLang(lang, 'Adaptativo', 'Adaptive', 'Adaptatif'),
        era: pickLang(lang, 'Definida na conversa', 'Defined in Session Zero', 'Définie en Session Zéro'),
        history: pickLang(
          lang,
          'Tela em branco moldada em colaboração com o jogador desde a primeira mensagem.',
          'Open canvas shaped collaboratively by the player from turn one.',
          'Toile vierge façonnée en collaboration avec le joueur dès le premier message.',
        ),
        worldLaws: '',
        premise: '',
        storyPace: 'endless',
        matureMode: true,
      },
      player: {
        name: pickLang(lang, 'Protagonista', 'Protagonist', 'Protagoniste'),
        age: 25,
        occupation: pickLang(lang, 'A definir na história', 'To be defined', 'À définir en jeu'),
        level: 1,
        xp: 0,
        xpToNextLevel: getXpDeltaForRuleset(1, 'dnd5e_2024'),
        attributePoints: 0,
        attributes: freeformAttrs,
        vigor: freeformMaxHp,
        maxVigor: freeformMaxHp,
        tension: 10,
        inspiration: 1,
        traits: [],
        skills: [],
        skillLevels: [],
        talents: [],
        dnd: freeformDnd,
        currency: defaultCurrencyForTheme(theme, lang),
        inventory: [],
        quests: [],
        journal: [],
      },
      codex: {
        npcs: [],
        locations: [],
        factions: [],
        canonFacts: [],
      },
      status: 'active',
      arcNumber: 1,
      eraSummaries: [],
      difficulty,
      language: lang,
      currentChapter: 1,
      currentLocation: pickLang(lang, 'Sessão Zero', 'Session Zero', 'Session Zéro'),
      currentMood: pickLang(lang, 'Horizonte Aberto', 'Open Horizon', 'Horizon Ouvert'),
      turnCount: 0,
      journalEntryCount: 0,
      entries: [
        {
          id: `entry_free_open_${now}`,
          role: 'narrator',
          turn: 0,
          chapter: 1,
          sceneTitle: pickLang(
            lang,
            'Sessão Zero · Sua História Sem Limites',
            'Session Zero · Craft Your Story',
            'Session Zéro · Votre Histoire Sans Limites',
          ),
          location: pickLang(lang, 'Início Livre', 'Open Canvas', 'Départ Libre'),
          mood: pickLang(lang, 'Colaborativo', 'Collaborative', 'Collaboratif'),
          text: openingText,
          timestamp: now,
        },
      ],
      actions: starterActions,
      worldClock: defaultWorldClockForTheme(theme, lang),
      stronghold: defaultStrongholdForTheme(
        theme,
        pickLang(lang, 'Refúgio Inicial', 'Initial Refuge', 'Refuge Initial'),
        lang,
      ),
      engineUsed: shouldUseGemini(settings, apiHealth) ? 'gemini' : 'demo',
    };

    const seededFreeform = ensureCampaignTimeline(freeformCampaign, lang);
    const originNode = seededFreeform.timeline?.nodes[0];
    if (originNode) {
      originNode.hasSnapshot = true;
      void saveTimelineSnapshotAsync(
        buildCleanTimelineSnapshot(seededFreeform, originNode.id),
      );
    }

    stopSpeechPlayback();
    setUndoStack([]);
    setLastTurnMeta(null);
    persistActiveCampaign(seededFreeform);
    setPreviewTheme(theme);
    setPulseSecondsLeft(settings.livingWorldSeconds);
    setPulsePaused(false);
    setView('stage');
    triggerChapterBanner(
      pickLang(lang, 'Sessão Zero · História Livre', 'Session Zero · Freeform Story', 'Session Zéro · Histoire Libre'),
      freeformCampaign.world.title,
      pickLang(lang, 'Escreva sua ideia ou escolha uma semente abaixo', 'Write your idea or pick a spark below', 'Écrivez votre idée ou choisissez un point de départ'),
    );
  };

  const handleOpenCampaign = (camp: Campaign) => {
    cancelActiveTurnRequest();
    stopSpeechPlayback();
    setIsBusy(false);
    setUndoStack([]);
    setLastTurnMeta(null);
    setSuggestedClash(null);
    activeCampaignRef.current = camp;
    setActiveCampaign(camp);
    setPreviewTheme(camp.world.primaryTheme);
    setPulseSecondsLeft(settings.livingWorldSeconds);
    setPulsePaused(false);
    setView('stage');
  };

  const handleQrCampaignReceived = (received: Campaign, openImmediately: boolean) => {
    void saveCampaignAsync(received).then((updated) => {
      setCampaigns(updated);
      if (openImmediately) {
        handleOpenCampaign(received);
        pushToast('save', `${tr('Crônica recebida e aberta:', 'Chronicle received and opened:', 'Chronique reçue et ouverte :')} ${received.world.title}`);
      } else {
        pushToast('save', `${tr('Crônica recebida e salva na estante:', 'Chronicle received and saved:', 'Chronique reçue et enregistrée :')} ${received.world.title}`);
      }
    });
  };

  const recordTimelineCheckpoint = useCallback(
    (
      camp: Campaign,
      opts: {
        kind?: TimelineNodeKind;
        title: string;
        choiceSummary?: string;
        deltas?: StateDelta[];
      },
    ): Campaign => {
      const { nextCampaign, node, keepSnapshotIds } = appendTimelineNode(camp, {
        ...opts,
        hasSnapshot: true,
        lang: settings.language,
      });
      const snapshotRecord = buildCleanTimelineSnapshot(nextCampaign, node.id);
      void saveTimelineSnapshotAsync(snapshotRecord).then(() =>
        pruneTimelineSnapshotsAsync(nextCampaign.id, keepSnapshotIds),
      );
      return nextCampaign;
    },
    [settings.language],
  );

  const handleBranchFromTimelineNode = async (params: {
    sourceCampaignId: string;
    node: TimelineBranchPoint;
    branchName: string;
    branchColor: string;
  }) => {
    const source =
      (activeCampaignRef.current?.id === params.sourceCampaignId
        ? activeCampaignRef.current
        : campaigns.find((c) => c.id === params.sourceCampaignId)) ??
      activeCampaignRef.current;
    if (!source) return;

    const snapRecord = params.node.hasSnapshot
      ? await loadTimelineSnapshotAsync(params.node.id)
      : null;

    const { branchedCampaign, rootNode, usedExactSnapshot } =
      createBranchedCampaign({
        sourceCampaign: source,
        targetNode: params.node,
        exactSnapshot: snapRecord?.snapshot ?? null,
        branchName: params.branchName,
        branchColor: params.branchColor,
        lang: settings.language,
      });

    await saveTimelineSnapshotAsync(
      buildCleanTimelineSnapshot(branchedCampaign, rootNode.id),
    );
    const updatedList = await saveCampaignAsync(branchedCampaign);
    setCampaigns(updatedList);
    handleOpenCampaign(branchedCampaign);
    triggerChapterBanner(
      tr('Nova Linha Temporal · E Se?', 'New Timeline Branch · What If?', 'Nouvelle Branche · Et Si ?'),
      branchedCampaign.timeline?.branchName || params.branchName,
      usedExactSnapshot
        ? tr(
            `Ramificação exata a partir do Turno ${params.node.turn}`,
            `Exact snapshot branch from Turn ${params.node.turn}`,
            `Branche exacte depuis le Tour ${params.node.turn}`,
          )
        : tr(
            `Ramificação retroativa a partir do Turno ${params.node.turn}`,
            `Retroactive branch from Turn ${params.node.turn}`,
            `Branche rétroactive depuis le Tour ${params.node.turn}`,
          ),
    );
    pushToast(
      'save',
      tr(
        `Linha temporal "${params.branchName}" criada! Original preservada.`,
        `Timeline branch "${params.branchName}" created! Original preserved.`,
        `Branche « ${params.branchName} » créée ! L’originale reste intacte.`,
      ),
    );
  };

  const handleCreateManualTimelineMark = (label: string) => {
    const current = activeCampaignRef.current;
    if (!current) return;
    const withMark = recordTimelineCheckpoint(current, {
      kind: 'manual_mark',
      title: label,
      choiceSummary: tr(
        `Marco manual salvo em ${current.currentLocation} (Turno ${current.turnCount})`,
        `Manual bookmark saved at ${current.currentLocation} (Turn ${current.turnCount})`,
        `Repère manuel enregistré à ${current.currentLocation} (Tour ${current.turnCount})`,
      ),
    });
    persistActiveCampaign(withMark);
    pushToast('save', `${tr('Marco salvo na Árvore:', 'Bookmark saved on Tree:', 'Repère enregistré sur l’Arbre :')} ${label}`);
  };

  const handleSwitchTimelineCampaign = (campaignId: string) => {
    const target = campaigns.find((c) => c.id === campaignId);
    if (!target) return;
    handleOpenCampaign(target);
    pushToast(
      'info',
      `${tr('Alternado para:', 'Switched to:', 'Basculé vers :')} ${target.timeline?.branchName || target.world.title}`,
    );
  };

  const handleStartInteractiveTour = useCallback(() => {
    setSettingsOpen(false);
    setSavesOpen(false);
    setTimelineOpen(false);
    setMobileLeftRailOpen(false);
    setMobileRightHudOpen(false);

    if (activeCampaignRef.current) {
      setFocusMode(false);
      setLeftRailMode('compact');
      setView('stage');
      window.setTimeout(() => setTourOpen(true), 180);
      return;
    }

    if (campaigns.length > 0) {
      handleOpenCampaign(campaigns[0]);
      setFocusMode(false);
      setLeftRailMode('compact');
      window.setTimeout(() => setTourOpen(true), 220);
      return;
    }

    // Create a clean demo campaign so first-time visitors can learn on the real live stage
    const demo = ensureCampaignTimeline(
      createInstantDemoCampaign(settings.language),
      settings.language,
    );
    const originNode = demo.timeline?.nodes[0];
    if (originNode) {
      originNode.hasSnapshot = true;
      void saveTimelineSnapshotAsync(
        buildCleanTimelineSnapshot(demo, originNode.id),
      );
    }
    stopSpeechPlayback();
    setUndoStack([]);
    setLastTurnMeta(null);
    persistActiveCampaign(demo);
    setPreviewTheme(demo.world.primaryTheme);
    setPulseSecondsLeft(settings.livingWorldSeconds);
    setPulsePaused(false);
    setFocusMode(false);
    setLeftRailMode('compact');
    setView('stage');
    window.setTimeout(() => setTourOpen(true), 240);
  }, [campaigns, settings.language, settings.difficulty, settings.livingWorldSeconds]);

  const handlePrepareTourStep = useCallback((step: TourStep) => {
    if (step.ensureMobileDrawer === 'close_all') {
      setMobileLeftRailOpen(false);
      setMobileRightHudOpen(false);
    } else if (step.ensureMobileDrawer === 'open_left') {
      setMobileRightHudOpen(false);
      setMobileLeftRailOpen(true);
    }
  }, []);

  const handleCloseTour = useCallback(
    (completed: boolean) => {
      setTourOpen(false);
      try {
        localStorage.setItem('mythos_tour_completed_v1', '1');
      } catch {
        // ignore
      }
      if (completed) {
        pushToast('save', tr('Tour concluído! Agora o mundo é todo seu.', 'Tour complete! Now the world is yours.', 'Visite terminée ! Le monde est à vous.'));
      }
    },
    [pushToast, tr],
  );

  const triggerWorldEvent = async (opts?: {
    campaignOverride?: Campaign;
    lastActionText?: string;
    suggestedCategory?: WorldEventCategory;
    triggerReason?: string;
    openImmediately?: boolean;
  }) => {
    const camp = opts?.campaignOverride ?? activeCampaignRef.current;
    if (!camp || isGeneratingEvent || camp.status !== 'active') return;
    setIsGeneratingEvent(true);
    try {
      const res = await requestWorldEvent(camp, settings, apiHealth, {
        lastActionText: opts?.lastActionText,
        suggestedCategory: opts?.suggestedCategory,
        triggerReason: opts?.triggerReason,
      });
      const latest = activeCampaignRef.current;
      if (!latest || latest.id !== camp.id) return;

      const clock = latest.worldClock;
      const eventRecord: WorldEventRecord = {
        id: `ev_${Date.now()}`,
        title: res.title,
        category: res.category,
        urgency: res.urgency,
        description: res.description,
        companionReaction: res.companionReaction,
        choices: res.choices.map((c, idx) => ({
          ...c,
          id: `evc_${Date.now()}_${idx}`,
        })),
        triggerTurn: latest.turnCount,
        dayTriggered: clock?.day ?? 1,
        timeTriggered: formatClockTime(clock?.hour ?? 8, clock?.minute ?? 30),
        triggerReason: opts?.triggerReason,
      };

      persistActiveCampaign({
        ...latest,
        activeWorldEvent: eventRecord,
        lastWorldEventTurn: latest.turnCount,
      });

      setFocusEventNonce((n) => n + 1);
      pushToast('crisis', `⚡ ${tr('Evento no Mundo:', 'World Event:', 'Événement Mondial :')} ${eventRecord.title}`);
    } catch (err) {
      if (opts?.openImmediately) {
        pushToast(
          'error',
          err instanceof Error ? err.message : tr('Falha ao gerar evento do mundo.', 'Failed to generate world event.', 'Échec de génération d’événement.'),
        );
      }
    } finally {
      setIsGeneratingEvent(false);
    }
  };

  const buildCompanionRollPlayer = (camp: Campaign, npc: NpcRecord): PlayerState => {
    const prof = computeNpcCombatProfile(npc, camp.ruleset, camp.difficulty);
    const dndSheet = ensureCompanionDndSheet(npc);
    return {
      ...camp.player,
      name: npc.name,
      level: prof.level,
      attributes: prof.effectiveAttrs,
      skills: npc.skills ?? [],
      skillLevels: [],
      inventory: npc.equippedItems ?? [],
      dnd: dndSheet,
    };
  };

  const executeStoryTurn = async (
    baseCamp: Campaign,
    actionText: string,
    intent: ActionIntent,
    risk: ActionRisk,
    requiresRoll: boolean | undefined,
    isDirection: boolean,
    forcedAttribute: AttributeId | undefined,
    options?: {
      precomputedDiceRoll?: DiceRollResult;
      pushToUndoStack?: boolean;
      extraPromptNote?: string;
      skipStoryteller?: boolean;
      forceReplace?: boolean;
      clashAction?: ClashActionPayload;
      precomputedClashResolution?: ClashRoundResolution;
      actorNpcId?: string;
    },
  ) => {
    // Synchronous mutex prevents double-fire / duplicate AI responses overwriting each other
    if (isTurnInFlightRef.current && !options?.forceReplace) {
      return;
    }
    if (turnAbortRef.current) {
      turnAbortRef.current.abort();
      turnAbortRef.current = null;
    }
    const mySeq = ++turnSeqRef.current;
    const abortController = new AbortController();
    turnAbortRef.current = abortController;
    isTurnInFlightRef.current = true;

    let workingCamp = baseCamp;
    const activeClashBefore = workingCamp.activeClash;
    const isRoundClash =
      activeClashBefore?.status === 'active' && !isDirection;

    const crisisMode =
      !isRoundClash && workingCamp.status === 'crisis_tension'
        ? 'breaking_point'
        : undefined;

    const cleanVisibleText = actionText
      .replace(/^\[DIREÇÃO DO AUTOR\]:\s*/i, '')
      .trim();

    const actorNpc =
      options?.actorNpcId && !isDirection
        ? workingCamp.codex.npcs.find(
            (n) => n.id === options.actorNpcId && n.inParty && n.status === 'alive',
          )
        : undefined;

    const runTurnDiceCheck = (campForRoll: Campaign, isInspReroll: boolean): DiceRollResult | undefined => {
      const baseAttr =
        forcedAttribute ??
        options?.clashAction?.attribute ??
        inferActionAttribute(actionText, intent);

      if (isRoundClash && activeClashBefore) {
        const clashHints = buildClashRollModifiers(
          campForRoll,
          activeClashBefore,
          options?.clashAction,
          baseAttr,
          settings.language,
        );
        const partyHelper = findPartyAdvantage(
          clashHints.attribute,
          campForRoll.codex.npcs,
        );
        const effectiveAttrs = getEffectiveAttributes(campForRoll.player);
        const resolvedRollMode =
          clashHints.grantAdvantage || partyHelper ? 'advantage' : 'normal';
        const resolvedSource =
          clashHints.advantageSource ?? partyHelper?.name;

        const forceClashRoll =
          options?.clashAction?.kind !== 'reposition' &&
          options?.clashAction?.kind !== 'guild_support';

        return resolveFateCheck(
          actionText,
          intent,
          risk === 'safe' ? 'medium' : risk,
          campForRoll.difficulty,
          campForRoll.player.skills,
          forceClashRoll ? true : requiresRoll,
          campForRoll.player.tension,
          {
            attributes: effectiveAttrs,
            skillLevels: campForRoll.player.skillLevels,
            forcedAttribute: clashHints.attribute,
            rollMode: resolvedRollMode,
            advantageSource: resolvedSource,
            opposedLabel: clashHints.opposedLabel,
            dcOverride: clashHints.dcOverride,
            rerolledWithInspiration: isInspReroll,
            weatherType: campForRoll.worldClock?.weatherType,
            lang: settings.language,
          },
        );
      }

      const rollPlayer = actorNpc
        ? buildCompanionRollPlayer(campForRoll, actorNpc)
        : campForRoll.player;
      const opposedNpc = detectOpposedNpc(actionText, campForRoll.codex.npcs);
      const opposed = opposedNpc
        ? evaluateOpposedContest(rollPlayer, opposedNpc, baseAttr, actionText, settings.language)
        : undefined;
      const partyHelper = findPartyAdvantage(
        baseAttr,
        campForRoll.codex.npcs,
        actorNpc?.id ?? opposedNpc?.id,
      );
      const heroCanHelp = Boolean(
        actorNpc && getEffectiveAttributes(campForRoll.player)[baseAttr] >= 14,
      );
      const helperName =
        partyHelper?.name ?? (heroCanHelp ? campForRoll.player.name : undefined);
      const effectiveAttrs = actorNpc
        ? rollPlayer.attributes
        : isUnarmedContest(actionText)
          ? rollPlayer.attributes
          : getEffectiveAttributes(rollPlayer);

      // BG3 rule: Advantage and Disadvantage cancel each other to Normal
      const resolvedRollMode =
        opposed?.disadvantage && helperName
          ? 'normal'
          : opposed?.disadvantage
            ? 'disadvantage'
            : helperName
              ? 'advantage'
              : 'normal';
      const resolvedSource =
        resolvedRollMode === 'disadvantage'
          ? opposed?.disadvantageSource
          : resolvedRollMode === 'advantage'
            ? helperName
            : undefined;

      const rolled = resolveFateCheck(
        actionText,
        intent,
        risk,
        campForRoll.difficulty,
        rollPlayer.skills,
        requiresRoll,
        campForRoll.player.tension,
        {
          ruleset: campForRoll.ruleset,
          player: rollPlayer,
          attributes: effectiveAttrs,
          skillLevels: rollPlayer.skillLevels,
          forcedAttribute: baseAttr,
          rollMode: resolvedRollMode,
          advantageSource: resolvedSource,
          opposedLabel: opposed?.opposedLabel,
          dcOverride: opposed?.opposedDc,
          rerolledWithInspiration: isInspReroll,
          weatherType: campForRoll.worldClock?.weatherType,
          lang: settings.language,
        },
      );
      if (rolled && actorNpc) {
        return {
          ...rolled,
          actorId: actorNpc.id,
          actorName: actorNpc.name,
        };
      }
      return rolled;
    };

    let diceRoll = options?.precomputedDiceRoll;
    if (!diceRoll && !isDirection) {
      diceRoll = runTurnDiceCheck(workingCamp, false);
    }

    const canOfferPause = Boolean(
      diceRoll &&
        !diceRoll.rerolledWithInspiration &&
        (workingCamp.player.inspiration ?? 0) > 0 &&
        (diceRoll.outcome === 'failure' ||
          diceRoll.outcome === 'critical_failure' ||
          diceRoll.outcome === 'partial'),
    );

    if (diceRoll && (settings.diceAnimations || canOfferPause)) {
      setActiveDiceRoll(diceRoll);
    }

    // Wait for player's explicit decision before proceeding if Heroic Inspiration is available on a miss/partial
    if (!options?.precomputedDiceRoll && canOfferPause) {
      setAwaitingInspirationDecision(true);
      const decision = await new Promise<'continue' | 'reroll'>((resolve) => {
        diceDecisionRef.current = resolve;
      });
      diceDecisionRef.current = null;
      setAwaitingInspirationDecision(false);

      if (mySeq !== turnSeqRef.current) {
        isTurnInFlightRef.current = false;
        return;
      }

      if (decision === 'reroll') {
        const spentInsp = Math.max(0, (workingCamp.player.inspiration ?? 1) - 1);
        workingCamp = {
          ...workingCamp,
          player: {
            ...workingCamp.player,
            inspiration: spentInsp,
          },
        };
        persistActiveCampaign(workingCamp);
        pushToast(
          'inspiration',
          tr(
            '1 Inspiração gasta · Rerrolando d20!',
            '1 Inspiration spent · Rerolling d20!',
            '1 Inspiration dépensée · Relance du d20 !',
          ),
        );
        diceRoll = runTurnDiceCheck(workingCamp, true);
        if (diceRoll) {
          setActiveDiceRoll(diceRoll);
        }
      }
    }

    const preTurnSnapshot = structuredClone(workingCamp);
    if (options?.pushToUndoStack !== false) {
      setUndoStack((prev) => [...prev.slice(-4), preTurnSnapshot]);
    }

    // Deterministic Tactical Clash resolution (AFTER preTurnSnapshot so Undo/Reroll stay pure!)
    const clashResolution: ClashRoundResolution | undefined =
      isRoundClash && activeClashBefore
        ? options?.precomputedClashResolution ??
          resolveClashRound({
            campaign: workingCamp,
            clash: activeClashBefore,
            actionText: cleanVisibleText || actionText,
            clashAction: options?.clashAction,
            diceRoll,
            lang: settings.language,
          })
        : undefined;

    setLastTurnMeta({
      preTurnSnapshot,
      actionText,
      intent,
      risk,
      requiresRoll,
      isDirection,
      forcedAttribute,
      diceRoll,
      clashAction: options?.clashAction,
      clashResolution,
    });

    const nextTurn = workingCamp.turnCount + 1;

    const playerEntry: StoryEntry = {
      id: `entry_p_${Date.now()}`,
      role: 'player',
      turn: nextTurn,
      day: workingCamp.worldClock?.day ?? 1,
      text: actorNpc
        ? `[${actorNpc.name}] ${cleanVisibleText || actionText}`
        : cleanVisibleText || actionText,
      diceRoll,
      isDirection,
      timestamp: Date.now(),
    };

    const optimisticCampaign: Campaign = {
      ...workingCamp,
      turnCount: nextTurn,
      entries: [...workingCamp.entries, playerEntry],
    };

    activeCampaignRef.current = optimisticCampaign;
    setActiveCampaign(optimisticCampaign);
    setIsBusy(true);
    setPulseSecondsLeft(settings.livingWorldSeconds);
    if (isRoundClash) {
      setSuggestedClash(null);
    }

    try {
      const actorPromptNote = actorNpc
        ? `[ATOR DO TESTE BG3: O companheiro ${actorNpc.name} assumiu a frente e executou esta ação/teste no lugar de ${workingCamp.player.name}. Narre ${actorNpc.name} executando a ação conforme o resultado do dado.]`
        : '';
      const combinedNote = [options?.extraPromptNote, actorPromptNote]
        .filter(Boolean)
        .join('\n');
      const aiActionInput = combinedNote
        ? `${actionText}\n\n${combinedNote}`
        : actionText;

      const response = await requestStoryTurn(
        optimisticCampaign,
        aiActionInput,
        diceRoll,
        settings,
        apiHealth,
        crisisMode,
        abortController.signal,
        clashResolution?.promptDigest,
      );

      // Discard stale/superseded response (e.g. after Inspiration Reroll, Undo, or campaign switch)
      if (mySeq !== turnSeqRef.current) {
        return;
      }

      const hasTrainingStation = Boolean(
        optimisticCampaign.stronghold?.upgrades.some((u) => u.id === 'training'),
      );

      const rawPendingSave =
        isDndRuleset(optimisticCampaign) &&
        !clashResolution &&
        response.stateChanges?.pendingSavingThrow &&
        response.stateChanges.pendingSavingThrow.ability &&
        typeof response.stateChanges.pendingSavingThrow.dc === 'number'
          ? {
              id: `save_${Date.now()}`,
              ability: response.stateChanges.pendingSavingThrow.ability,
              dc: Math.max(5, Math.min(30, Math.round(response.stateChanges.pendingSavingThrow.dc))),
              reason:
                String(response.stateChanges.pendingSavingThrow.reason || 'Perigo na Cena').trim(),
              failDamageDice: response.stateChanges.pendingSavingThrow.failDamageDice,
              halfOnSuccess: Boolean(response.stateChanges.pendingSavingThrow.halfOnSuccess),
              failCondition: response.stateChanges.pendingSavingThrow.failCondition,
              sourceTurn: nextTurn,
            }
          : null;

      // Single source of truth during Tactical Clash or Pending Saving Throw: zero out AI vigorDelta to prevent double damage!
      const mergedChanges = {
        ...response.stateChanges,
        vigorDelta: clashResolution
          ? clashResolution.playerVigorDelta
          : rawPendingSave
            ? 0
            : response.stateChanges?.vigorDelta,
        tensionDelta: clashResolution
          ? clashResolution.playerTensionDelta
          : response.stateChanges?.tensionDelta,
        xpGain: clashResolution
          ? Math.max(response.stateChanges?.xpGain ?? 0, clashResolution.xpBonus)
          : response.stateChanges?.xpGain,
        inspirationGain:
          (response.stateChanges?.inspirationGain ?? 0) +
          (diceRoll?.outcome === 'critical_success' ? 1 : 0),
      };

      const {
        nextPlayer,
        deltas: playerDeltas,
        worldIdentityPatch,
      } = applyStateChanges(
        optimisticCampaign.player,
        mergedChanges,
        nextTurn,
        {
          hasTrainingStation,
          ruleset: optimisticCampaign.ruleset,
          difficulty: optimisticCampaign.difficulty,
          lang: settings.language,
        },
      );
      const resolvedLocation =
        response.location || optimisticCampaign.currentLocation;
      const { nextCodex: rawNextCodex, deltas: codexDeltas } = applyCodexChanges(
        optimisticCampaign.codex,
        resolvedLocation,
        nextTurn,
        response.stateChanges,
        optimisticCampaign.ruleset,
        settings.language,
      );

      // Share earned turn/clash XP with active party companions (BG3/D&D 5.2 party leveling)
      const companionXpRes =
        typeof mergedChanges.xpGain === 'number' && mergedChanges.xpGain > 0
          ? awardCompanionsXp(rawNextCodex.npcs, mergedChanges.xpGain, {
              ruleset: optimisticCampaign.ruleset,
              difficulty: optimisticCampaign.difficulty,
              onlyInParty: true,
            })
          : null;
      const nextCodex = companionXpRes
        ? { ...rawNextCodex, npcs: companionXpRes.nextNpcs }
        : rawNextCodex;

      const extraDeltas: StateDelta[] = [
        ...(companionXpRes?.deltas ?? []),
      ];

      if (companionXpRes) {
        for (const u of companionXpRes.leveledUp) {
          pushToast(
            'level',
            `✨ ${u.name} ${tr('subiu para Nível', 'reached Level', 'passe Niveau')} ${u.newLevel}! (+${u.hpGain} ${tr('PV', 'HP', 'PV')}${u.asiGained > 0 ? ` · +${u.asiGained} ${tr('pts de Atributo', 'Ability pts', 'pts d’Attribut')}` : ''})`,
          );
        }
      }

      // Advance Living World Clock respecting the player's chosen advanceMode
      let nextClock =
        optimisticCampaign.worldClock ??
        defaultWorldClockForTheme(
          optimisticCampaign.world.primaryTheme,
          optimisticCampaign.language,
        );
      const prevClockDay = nextClock.day;
      const advanceMode = nextClock.advanceMode ?? 'ai_auto';
      const at = response.stateChanges?.advanceTime;
      const prevWeather = nextClock.weatherType;

      let minutesElapsed = 0;
      if (clashResolution) {
        minutesElapsed = 1; // 1 tactical minute per clash round (prevents day rollover / org upkeep mid-fight)
      } else if (advanceMode === 'fixed_step') {
        minutesElapsed = nextClock.fixedStepMinutes ?? 15;
      } else if (advanceMode === 'ai_auto') {
        if (typeof at?.minutes === 'number' && at.minutes >= 0) {
          minutesElapsed = Math.min(720, Math.round(at.minutes));
        } else if (typeof at?.periods === 'number' && at.periods > 0) {
          minutesElapsed = Math.min(720, Math.round(at.periods) * 180);
        } else {
          minutesElapsed = 10; // realistic short beat by default (no abrupt period jumps!)
        }
      }

      if (
        minutesElapsed > 0 ||
        at?.weather ||
        at?.weatherType ||
        at?.setCountdown ||
        typeof at?.countdownDelta === 'number'
      ) {
        nextClock = advanceClockByMinutes(nextClock, minutesElapsed, {
          weather: at?.weather,
          weatherType: at?.weatherType,
          countdownDelta: at?.countdownDelta,
          setCountdown: at?.setCountdown,
          lang: optimisticCampaign.language,
        });
        if (minutesElapsed >= 60 || at?.setCountdown) {
          extraDeltas.push({
            kind: 'time',
            label: `${tr('Dia', 'Day', 'Jour')} ${nextClock.day} · ${formatClockTime(nextClock.hour, nextClock.minute)}`,
            positive: true,
          });
        }
        if (nextClock.weatherType && nextClock.weatherType !== prevWeather) {
          extraDeltas.push({
            kind: 'time',
            label: `${tr('Clima:', 'Weather:', 'Météo :')} ${nextClock.weather}`,
            positive: true,
          });
        }
      }

      // Automatic Long/Short Rest detection from chat sleep/rest narration or AI flag
      const aiRestSignal = response.stateChanges?.restCompleted;
      const sleepIntentNegative =
        /\b(n[aã]o|sem|evitar|recusar|impedir|don't|won't|never|sans|ne pas)\b[^.!?\n]{0,20}\b(dormir|sleep)\b/i.test(
          cleanVisibleText,
        );
      const sleepIntentPositive =
        !sleepIntentNegative &&
        /\b(vou dormir|dormir agora|ir dormir|deitar para dormir|passar a noite|dormir com|descansar at[eé] amanh[aã]|dormir at[eé] amanh[aã]|sleep now|go to sleep|sleep with|rest until morning|pass the night|aller dormir|dormir maintenant|passer la nuit)\b/i.test(
          cleanVisibleText,
        );
      const autoLongRest =
        !clashResolution &&
        !isDirection &&
        (aiRestSignal === 'long' ||
          sleepIntentPositive ||
          (minutesElapsed >= 360 && nextClock.day > prevClockDay));
      const autoShortRest =
        !clashResolution &&
        !isDirection &&
        !autoLongRest &&
        aiRestSignal === 'short';

      if (autoLongRest) {
        if (nextClock.day <= prevClockDay) {
          nextClock = advanceClockToNextMorning(nextClock);
        } else {
          nextClock = { ...nextClock, shortRestsUsedToday: 0 };
        }
      }

      if (nextClock.day > prevClockDay && Array.isArray(nextClock.reminders)) {
        for (const rem of nextClock.reminders) {
          if (rem.day === nextClock.day && !rem.completed) {
            const remMsg = `📅 ${tr('Lembrete', 'Reminder', 'Rappel')} (${tr('Dia', 'Day', 'Jour')} ${nextClock.day}): ${rem.label}`;
            extraDeltas.push({
              kind: 'time',
              label: remMsg,
              positive: true,
            });
            pushToast('time', remMsg);
          }
        }
      }

      // Stronghold narrative upgrade
      let nextStronghold =
        optimisticCampaign.stronghold ??
        defaultStrongholdForTheme(
          optimisticCampaign.world.primaryTheme,
          resolvedLocation,
          optimisticCampaign.language,
        );
      if (response.stateChanges?.addBaseUpgrade?.name?.trim()) {
        const up = response.stateChanges.addBaseUpgrade;
        const alreadyExists = nextStronghold.upgrades.some(
          (u) => u.name.toLowerCase() === up.name.trim().toLowerCase(),
        );
        if (!alreadyExists) {
          nextStronghold = {
            ...nextStronghold,
            defense: Math.min(100, normalizeDefensePct(nextStronghold) + 10),
            upgrades: [
              ...nextStronghold.upgrades,
              {
                id: `up_ai_${Date.now()}`,
                name: up.name.trim(),
                description: up.description?.trim() || '',
                bonus: up.bonus?.trim() || tr('+10% Defesa', '+10% Defense', '+10 % Défense'),
                builtTurn: nextTurn,
              },
            ],
          };
          extraDeltas.push({
            kind: 'base',
            label: `${tr('Refúgio:', 'Base:', 'Refuge :')} +${up.name.trim()}`,
            positive: true,
          });
        }
      }
      if (!isDirection && (risk === 'high' || clashResolution)) {
        nextStronghold = {
          ...nextStronghold,
          defense: normalizeDefensePct(nextStronghold),
          threat: Math.min(100, Math.round(nextStronghold.threat ?? 15) + 3),
        };
      }

      // Base Strategic Supplies delta
      if (response.stateChanges?.supplyDeltas) {
        const baseSupplies = {
          ...(nextStronghold.supplies ??
            defaultBaseSuppliesForTheme(optimisticCampaign.world.primaryTheme)),
        };
        const supMeta = getSupplyMetaForTheme(optimisticCampaign.world.primaryTheme);
        let changed = false;
        for (const k of SUPPLY_KEYS) {
          const delta = response.stateChanges.supplyDeltas[k];
          if (typeof delta === 'number' && delta !== 0) {
            const rounded = Math.round(delta);
            baseSupplies[k] = Math.max(0, (baseSupplies[k] ?? 0) + rounded);
            changed = true;
            const supLabel =
              getLocalizedSupplyLabel(optimisticCampaign.world.primaryTheme, k, settings.language)?.label ??
              supMeta[k].label;
            extraDeltas.push({
              kind: 'base',
              label: `${rounded > 0 ? '+' : ''}${rounded} ${supLabel}`,
              positive: rounded > 0,
            });
          }
        }
        if (changed) {
          nextStronghold = { ...nextStronghold, supplies: baseSupplies };
        }
      }

      // Garage / Vehicle upsert
      if (response.stateChanges?.upsertVehicle?.name?.trim()) {
        const uv = response.stateChanges.upsertVehicle;
        const currentVehicles = [...(nextStronghold.vehicles ?? [])];
        const existingIdx = currentVehicles.findIndex((v) =>
          vehiclesMatchName(v.name, uv.name.trim()),
        );
        if (existingIdx >= 0) {
          const prevV = currentVehicles[existingIdx];
          currentVehicles[existingIdx] = {
            ...prevV,
            kind: uv.kind?.trim() || prevV.kind,
            fuel: Math.max(
              0,
              Math.min(100, prevV.fuel + Math.round(uv.fuelDelta ?? 0)),
            ),
            condition: Math.max(
              0,
              Math.min(100, prevV.condition + Math.round(uv.conditionDelta ?? 0)),
            ),
            note: uv.note?.trim() || prevV.note,
          };
        } else {
          currentVehicles.push({
            id: `veh_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            name: uv.name.trim(),
            kind: uv.kind?.trim() || tr('Veículo / Transporte', 'Vehicle / Transport', 'Véhicule / Transport'),
            fuel: Math.max(
              0,
              Math.min(100, 80 + Math.round(uv.fuelDelta ?? 0)),
            ),
            condition: Math.max(
              0,
              Math.min(100, 100 + Math.round(uv.conditionDelta ?? 0)),
            ),
            note: uv.note?.trim(),
          });
          extraDeltas.push({
            kind: 'base',
            label: `${tr('Garagem:', 'Garage:', 'Garage :')} ${uv.name.trim()}`,
            positive: true,
          });
        }
        nextStronghold = { ...nextStronghold, vehicles: currentVehicles };
      }

      // MYTHOS 9.0 — Organization progression, squad operation timers & daily upkeep
      let nextOrganization = optimisticCampaign.organization;
      let finalPlayer = nextPlayer;
      let finalCodex = nextCodex;
      const readyOrgOpTitles: string[] = [];
      let siegeSuggestedCue: { archetype: 'siege'; title: string; reason: string } | null = null;

      // Apply automatic Long / Short Rest recovery triggered via chat sleep or rest action
      if (autoLongRest) {
        const dndMode = isDndRuleset(optimisticCampaign);
        const hasMedbay = Boolean(
          nextStronghold.upgrades.some((u) => u.id === 'medbay'),
        );
        if (dndMode && finalPlayer.dnd) {
          const lr = applyDnd2024LongRest(
            finalPlayer,
            hasMedbay,
            optimisticCampaign.difficulty,
            finalCodex.npcs,
            settings.language,
          );
          finalPlayer = {
            ...lr.nextPlayer,
            tension: Math.max(0, finalPlayer.tension - 20),
          };
        } else {
          finalPlayer = {
            ...finalPlayer,
            vigor: finalPlayer.maxVigor,
            tension: Math.max(0, finalPlayer.tension - 20),
          };
        }

        finalCodex = {
          ...finalCodex,
          npcs: finalCodex.npcs.map((n) => ({
            ...n,
            sacrificeShieldUsed: false,
            ...(n.inParty && n.status === 'alive'
              ? { vigor: n.maxVigor ?? n.vigor, injuryNote: undefined }
              : {}),
          })),
        };

        if ((nextStronghold.lastDailyTickDay ?? 1) < nextClock.day) {
          const baseTick = processStrongholdDailyTick(
            nextStronghold,
            finalCodex.npcs,
            nextOrganization?.heat ?? 0,
            nextClock.day,
            optimisticCampaign.world.primaryTheme,
            settings.language,
          );
          nextStronghold = baseTick.nextStronghold;
          finalCodex = { ...finalCodex, npcs: baseTick.nextNpcs };
          if (baseTick.summary) {
            extraDeltas.push({
              kind: 'base',
              label: `${nextStronghold.name}: ${baseTick.summary}`,
              positive: !baseTick.triggerSiegeAlert,
            });
            pushToast('base', `${nextStronghold.name}: ${baseTick.summary}`);
          }
          if (baseTick.triggerSiegeAlert) {
            siegeSuggestedCue = {
              archetype: 'siege',
              title: tr(
                `Cerco a ${nextStronghold.name}`,
                `Siege of ${nextStronghold.name}`,
                `Siège de ${nextStronghold.name}`,
              ),
              reason: tr(
                `Ameaça em ${nextStronghold.threat ?? 80}% ultrapassou a Defesa (${nextStronghold.defense}%) do refúgio!`,
                `Threat at ${nextStronghold.threat ?? 80}% exceeded Base Defense (${nextStronghold.defense}%)!`,
                `La menace (${nextStronghold.threat ?? 80} %) a dépassé la Défense (${nextStronghold.defense} %) du refuge !`,
              ),
            };
            extraDeltas.push({
              kind: 'crisis',
              label: tr(
                `⚠ Cerco iminente em ${nextStronghold.name}!`,
                `⚠ Siege alert at ${nextStronghold.name}!`,
                `⚠ Alerte siège à ${nextStronghold.name} !`,
              ),
              positive: false,
            });
          }
        }

        const lrMsg = `🌙 ${tr('Descanso Longo automático', 'Automatic Long Rest', 'Repos Long automatique')} (${tr('Dia', 'Day', 'Jour')} ${nextClock.day} · ${formatClockTime(nextClock.hour, nextClock.minute)})`;
        extraDeltas.push({
          kind: 'time',
          label: lrMsg,
          positive: true,
        });
        pushToast('time', lrMsg);
      } else if (autoShortRest) {
        const dndMode = isDndRuleset(optimisticCampaign);
        if (dndMode && finalPlayer.dnd) {
          const hitDiceAvail = finalPlayer.dnd.hitDiceRemaining ?? 1;
          const spendDie =
            finalPlayer.vigor < finalPlayer.maxVigor && hitDiceAvail > 0 ? 1 : 0;
          const sr = applyDnd2024ShortRest(
            finalPlayer,
            spendDie,
            optimisticCampaign.difficulty,
            finalCodex.npcs,
            settings.language,
          );
          finalPlayer = {
            ...sr.nextPlayer,
            tension: Math.max(0, finalPlayer.tension - 8),
          };
        } else {
          finalPlayer = {
            ...finalPlayer,
            vigor: Math.min(
              finalPlayer.maxVigor,
              finalPlayer.vigor + Math.max(15, Math.round(finalPlayer.maxVigor * 0.3)),
            ),
            tension: Math.max(0, finalPlayer.tension - 8),
          };
        }
        nextClock = {
          ...nextClock,
          shortRestsUsedToday: (nextClock.shortRestsUsedToday ?? 0) + 1,
        };
        const srMsg = `☕ ${tr('Descanso Curto automático', 'Automatic Short Rest', 'Repos Court automatique')}`;
        extraDeltas.push({ kind: 'time', label: srMsg, positive: true });
        pushToast('time', srMsg);
      }

      if (nextOrganization) {
        const adv = advanceOrgOperations(
          nextOrganization,
          Math.max(0.25, minutesElapsed / 60),
          1,
        );
        nextOrganization = adv.nextOrg;
        readyOrgOpTitles.push(...adv.newlyReadyTitles);

        // Apply optional narrative org stateChanges from Gemini
        const sc = response.stateChanges;
        if (
          typeof sc?.orgMoraleDelta === 'number' ||
          typeof sc?.orgHeatDelta === 'number' ||
          typeof sc?.orgRenownGain === 'number'
        ) {
          const nextRenown = Math.max(
            0,
            nextOrganization.renown + Math.round(sc.orgRenownGain ?? 0),
          );
          const { tier } = computeOrgTierFromRenown(nextRenown);
          nextOrganization = {
            ...nextOrganization,
            renown: nextRenown,
            tier,
            morale: Math.max(
              0,
              Math.min(
                100,
                nextOrganization.morale + Math.round(sc.orgMoraleDelta ?? 0),
              ),
            ),
            heat: Math.max(
              0,
              Math.min(
                100,
                nextOrganization.heat + Math.round(sc.orgHeatDelta ?? 0),
              ),
            ),
          };
        }

        if (sc?.recruitNpcToOrg?.name?.trim()) {
          const targetLower = sc.recruitNpcToOrg.name.trim().toLowerCase();
          finalCodex = {
            ...finalCodex,
            npcs: finalCodex.npcs.map((n) =>
              n.name.toLowerCase() === targetLower
                ? {
                    ...n,
                    orgMember: true,
                    orgRank: sc.recruitNpcToOrg?.rank ?? n.orgRank ?? 'member',
                    orgDivision:
                      sc.recruitNpcToOrg?.division ?? n.orgDivision ?? 'reserve',
                    orgDuty: n.inParty ? ('in_party' as const) : ('available' as const),
                    dailyWage: sc.recruitNpcToOrg?.dailyWage ?? n.dailyWage ?? 0,
                  }
                : n,
            ),
          };
          extraDeltas.push({
            kind: 'faction',
            label: `${sc.recruitNpcToOrg.name.trim()} ${tr('entrou na organização', 'joined the organization', 'a rejoint l’organisation')}`,
            positive: true,
          });
        }

        // Daily Organization Upkeep when the world clock turns to a new day (never mid-clash!)
        if (!clashResolution && nextClock.day > (nextOrganization.lastUpkeepDay ?? 1)) {
          const baseSupplies =
            nextStronghold.supplies ??
            defaultBaseSuppliesForTheme(optimisticCampaign.world.primaryTheme);
          const upkeep = processDailyOrgUpkeep(
            nextOrganization,
            finalCodex.npcs,
            baseSupplies,
            finalPlayer.currency?.amount ?? 0,
            finalCodex.factions,
            nextClock.day,
            nextTurn,
            settings.language,
          );
          nextOrganization = upkeep.nextOrg;
          finalCodex = { ...finalCodex, npcs: upkeep.nextNpcs };
          nextStronghold = { ...nextStronghold, supplies: upkeep.nextSupplies };
          finalPlayer = {
            ...finalPlayer,
            currency: {
              ...finalPlayer.currency,
              amount: upkeep.nextCurrencyAmount,
            },
          };
          extraDeltas.push({
            kind: upkeep.shortageWarning ? 'crisis' : 'base',
            label: upkeep.shortageWarning
              ? `${tr('Organização:', 'Organization:', 'Organisation :')} ${upkeep.shortageWarning}`
              : `${tr('Balanço Dia', 'Day Summary', 'Bilan Jour')} ${nextClock.day} (${nextOrganization.name})`,
            positive: !upkeep.shortageWarning,
          });
        }

        for (const opTitle of readyOrgOpTitles) {
          extraDeltas.push({
            kind: 'quest',
            label: `${tr('Esquadrão retornou:', 'Squad returned:', 'Escouade rentrée :')} ${opTitle}`,
            positive: true,
          });
        }
      }

      // MYTHOS 11.0 — Apply deterministic Tactical Clash side-effects (ally vigor, affinity, supplies, org morale)
      if (clashResolution) {
        if (clashResolution.allyVigorUpdates.length > 0) {
          const updateMap = new Map(
            clashResolution.allyVigorUpdates.map((u) => [u.npcId, u]),
          );
          finalCodex = {
            ...finalCodex,
            npcs: finalCodex.npcs.map((n) => {
              const u = updateMap.get(n.id);
              if (!u) return n;
              const nextAff =
                clashResolution.affinityBonus > 0
                  ? Math.max(-100, Math.min(100, (n.affinity ?? 0) + clashResolution.affinityBonus))
                  : n.affinity;
              return {
                ...n,
                vigor: u.vigor,
                affinity: nextAff,
                relationship:
                  typeof nextAff === 'number'
                    ? deriveRelationshipFromAffinity(nextAff)
                    : n.relationship,
                injuryNote: u.downed
                  ? tr('Ferido no confronto recente', 'Injured in recent clash', 'Blessé dans l’affrontement récent')
                  : n.injuryNote,
              };
            }),
          };
        }

        if (
          clashResolution.supplyChanges.ammo ||
          clashResolution.supplyChanges.materials
        ) {
          const baseSupplies =
            nextStronghold.supplies ??
            defaultBaseSuppliesForTheme(optimisticCampaign.world.primaryTheme);
          nextStronghold = {
            ...nextStronghold,
            supplies: {
              ...baseSupplies,
              ammo: Math.max(
                0,
                baseSupplies.ammo + (clashResolution.supplyChanges.ammo ?? 0),
              ),
              materials: Math.max(
                0,
                baseSupplies.materials +
                  (clashResolution.supplyChanges.materials ?? 0),
              ),
            },
          };
        }

        if (nextOrganization && clashResolution.orgMoraleDelta !== 0) {
          nextOrganization = {
            ...nextOrganization,
            morale: Math.max(
              0,
              Math.min(
                100,
                nextOrganization.morale + clashResolution.orgMoraleDelta,
              ),
            ),
          };
        }

        extraDeltas.push(...clashResolution.deltas);
      }

      const nextStatus = evaluateStatus(finalPlayer.vigor, finalPlayer.tension);
      const nextActions = toTacticalActions(response.actions);
      const allDeltas: StateDelta[] = [
        ...playerDeltas,
        ...codexDeltas,
        ...extraDeltas,
      ];

      if (nextStatus === 'crisis_vigor') {
        allDeltas.push({
          kind: 'crisis',
          label: tr('Crise: Vigor Esgotado!', 'Crisis: HP Depleted!', 'Crise : Vigueur Épuisée !'),
          positive: false,
        });
      } else if (nextStatus === 'crisis_tension') {
        allDeltas.push({
          kind: 'crisis',
          label: tr('Ponto de Ruptura: Tensão 100%!', 'Breaking Point: Tension 100%!', 'Point de Rupture : Tension 100 % !'),
          positive: false,
        });
      }

      const activeSpeakers = (response.beats ?? [])
        .map((b) => b.speaker)
        .filter((s): s is string => Boolean(s?.trim()));
      const recentAssetIds = optimisticCampaign.entries
        .slice(-3)
        .map((e) => e.matchedAssetId)
        .filter((id): id is string => Boolean(id));
      const matchedScene = matchSceneAsset(optimisticCampaign.mediaAssets, {
        imageCue: response.imageCue,
        location: resolvedLocation,
        mood: response.mood,
        sceneTitle: response.sceneTitle,
        activeSpeakers,
        recentAssetIds,
      });

      const narratorEntry: StoryEntry = {
        id: `entry_n_${Date.now()}`,
        role: 'narrator',
        turn: nextTurn,
        day: nextClock.day,
        chapter: optimisticCampaign.currentChapter,
        sceneTitle: response.sceneTitle,
        location: resolvedLocation,
        mood: response.mood,
        text: response.narration,
        beats: response.beats,
        deltas: allDeltas,
        ...(matchedScene
          ? {
              imageUrl: matchedScene.asset.url,
              imageCaption: matchedScene.asset.caption || response.sceneTitle || matchedScene.asset.subject,
              imageEngine: 'media_pack' as const,
              matchedAssetId: matchedScene.asset.id,
            }
          : {}),
        ...(response.imageCue ? { imageCue: response.imageCue } : {}),
        timestamp: Date.now(),
      };

      const resolvedActiveClash = clashResolution
        ? clashResolution.endedOutcome === 'active'
          ? clashResolution.nextClash
          : null
        : optimisticCampaign.activeClash ?? null;

      const completedCampaign: Campaign = recordTimelineCheckpoint(
        {
          ...optimisticCampaign,
          world: worldIdentityPatch
            ? { ...optimisticCampaign.world, ...worldIdentityPatch }
            : optimisticCampaign.world,
          currentLocation: resolvedLocation,
          currentMood: response.mood || optimisticCampaign.currentMood,
          worldClock: nextClock,
          stronghold: nextStronghold,
          organization: nextOrganization,
          player: finalPlayer,
          codex: finalCodex,
          status: nextStatus,
          actions: nextActions,
          entries: [...optimisticCampaign.entries, narratorEntry],
          activeClash: resolvedActiveClash,
          pendingSavingThrow: rawPendingSave,
          interactionId: response.interactionId ?? optimisticCampaign.interactionId,
          engineUsed: response.engineUsed,
        },
        {
          title:
            clashResolution && clashResolution.endedOutcome !== 'active'
              ? `${
                  clashResolution.endedOutcome === 'victory'
                    ? tr('Vitória', 'Victory', 'Victoire')
                    : clashResolution.endedOutcome === 'escaped'
                      ? tr('Fuga', 'Escape', 'Fuite')
                      : tr('Revés', 'Defeat', 'Revers')
                }: ${clashResolution.nextClash.title}`
              : response.sceneTitle || `${tr('Turno', 'Turn', 'Tour')} ${nextTurn}`,
          choiceSummary: cleanVisibleText,
          deltas: allDeltas,
        },
      );

      persistActiveCampaign(completedCampaign);

      if (clashResolution && clashResolution.endedOutcome !== 'active') {
        triggerChapterBanner(
          clashResolution.endedOutcome === 'victory'
            ? tr('Confronto Vencido', 'Clash Won', 'Affrontement Remporté')
            : clashResolution.endedOutcome === 'escaped'
              ? tr('Fuga Bem-Sucedida', 'Clean Escape', 'Fuite Réussie')
              : tr('Confronto Encerrado', 'Clash Ended', 'Affrontement Terminé'),
          clashResolution.nextClash.title,
          clashResolution.xpBonus > 0
            ? `+${clashResolution.xpBonus} XP ${tr('conquistado', 'earned', 'gagné')}`
            : clashResolution.nextClash.stakes,
        );
      } else if (siegeSuggestedCue && !clashResolution) {
        setSuggestedClash(siegeSuggestedCue);
      } else if (
        !clashResolution &&
        completedCampaign.activeClash?.status !== 'active' &&
        response.suggestedClash
      ) {
        setSuggestedClash(response.suggestedClash);
      } else if (!clashResolution) {
        setSuggestedClash(null);
      }

      const newLocationDiscovered = codexDeltas.some(
        (d) => d.kind === 'location',
      );
      if (newLocationDiscovered) {
        triggerChapterBanner(
          tr('Novo Local Descoberto', 'New Location Discovered', 'Nouveau Lieu Découvert'),
          resolvedLocation,
          response.sceneTitle,
        );
        if (settings.autoIllustrateScenes && !narratorEntry.imageUrl) {
          void handleIllustrateEntry(narratorEntry.id, completedCampaign);
        }
      }

      for (const delta of allDeltas.slice(0, 3)) {
        pushToast(delta.kind, delta.label);
      }

      if (nextTurn > 0 && nextTurn % 5 === 0) {
        void runJournalCompressionIfNeeded(completedCampaign, false);
      }

      // Prompt LevelUpModal when D&D 5.2 level-up unlocks Subclass, ASI/Feat, or Epic Boon!
      if (
        finalPlayer.level > optimisticCampaign.player.level &&
        finalPlayer.dnd &&
        (finalPlayer.dnd.pendingSubclassChoice ||
          (finalPlayer.dnd.pendingAsiOrFeat ?? 0) > 0 ||
          finalPlayer.dnd.pendingEpicBoon)
      ) {
        setLevelUpModalOpen(true);
      }

      // AI Storyteller evaluation after non-direction turns (skip if a reactive Saving Throw is pending!)
      if (!isDirection && !options?.skipStoryteller && !rawPendingSave) {
        const dayChanged =
          (completedCampaign.worldClock?.day ?? 1) >
          (baseCamp.worldClock?.day ?? 1);
        const storytellerEval = evaluateStorytellerTrigger({
          campaign: completedCampaign,
          profile: settings.storytellerProfile ?? 'balanced',
          lastActionText: cleanVisibleText,
          dayChanged,
          lang: settings.language,
        });
        if (storytellerEval.shouldTrigger) {
          void triggerWorldEvent({
            campaignOverride: completedCampaign,
            lastActionText: cleanVisibleText,
            suggestedCategory: storytellerEval.suggestedCategory,
            triggerReason: storytellerEval.triggerReason,
          });
        }
      }
    } catch (err) {
      if (
        mySeq !== turnSeqRef.current ||
        (err instanceof DOMException && err.name === 'AbortError')
      ) {
        return;
      }
      activeCampaignRef.current = baseCamp;
      setActiveCampaign(baseCamp);
      setRestoredDraft({
        id: Date.now(),
        text: cleanVisibleText || actionText,
      });
      pushToast(
        'error',
        err instanceof Error
          ? `${err.message} (${tr('Mensagem restaurada na barra abaixo.', 'Draft restored below.', 'Message restauré ci-dessous.')})`
          : tr('Falha ao gerar resposta — sua mensagem foi restaurada na barra abaixo.', 'Failed to generate reply — your message was restored below.', 'Échec de génération — votre message a été restauré ci-dessous.'),
      );
    } finally {
      if (mySeq === turnSeqRef.current) {
        if (turnAbortRef.current === abortController) {
          turnAbortRef.current = null;
        }
        isTurnInFlightRef.current = false;
        setIsBusy(false);
      }
    }
  };

  const handleSendAction = async (
    actionText: string,
    intent: ActionIntent = 'bold',
    risk: ActionRisk = 'safe',
    requiresRoll?: boolean,
    isDirection = false,
    forcedAttribute?: AttributeId,
    actorNpcId?: string,
  ) => {
    const camp = activeCampaignRef.current;
    if (
      !camp ||
      isBusy ||
      isTurnInFlightRef.current ||
      camp.activeWorldEvent ||
      camp.pendingSavingThrow ||
      camp.activeClash?.status === 'active' ||
      camp.status === 'ended_fallen' ||
      camp.status === 'ended_victory'
    ) {
      return;
    }

    await executeStoryTurn(
      camp,
      actionText,
      intent,
      risk,
      requiresRoll,
      isDirection,
      forcedAttribute,
      actorNpcId ? { actorNpcId } : undefined,
    );
  };

  const handleOpenOrTriggerWorldEvent = () => {
    const camp = activeCampaignRef.current;
    if (!camp || camp.status !== 'active') return;
    if (camp.activeWorldEvent) {
      setFocusEventNonce((n) => n + 1);
      return;
    }
    const suggestedCategory = pickStorytellerCategory(camp);
    void triggerWorldEvent({
      suggestedCategory,
      triggerReason: 'evento invocado manualmente pelo jogador',
      openImmediately: true,
    });
  };

  const applyWorldEventResolution = (
    event: WorldEventRecord,
    summaryLabel: string,
    narrativeHook: string,
    meta: {
      intent: ActionIntent;
      risk: ActionRisk;
      requiresRoll: boolean;
      attribute?: AttributeId;
      choice?: WorldEventChoice;
      actorNpcId?: string;
    },
  ) => {
    const camp = activeCampaignRef.current;
    if (!camp || isBusy || isTurnInFlightRef.current || !camp.activeWorldEvent) {
      return;
    }

    const choice = meta.choice;
    const stronghold =
      camp.stronghold ??
      defaultStrongholdForTheme(
        camp.world.primaryTheme,
        camp.currentLocation,
        camp.language,
      );
    const nextSupplies = {
      ...(stronghold.supplies ?? defaultBaseSuppliesForTheme(camp.world.primaryTheme)),
    };
    if (choice?.supplyDeltas) {
      for (const k of SUPPLY_KEYS) {
        const d = choice.supplyDeltas[k];
        if (typeof d === 'number' && d !== 0) {
          nextSupplies[k] = Math.max(0, nextSupplies[k] + d);
        }
      }
    }

    const nextDefense = Math.max(
      0,
      Math.min(100, normalizeDefensePct(stronghold) + (choice?.defenseDelta ?? 0)),
    );
    const nextCurrencyAmount = Math.max(
      0,
      (camp.player.currency?.amount ?? 0) + (choice?.currencyDelta ?? 0),
    );
    const nextVigor = Math.max(
      1,
      Math.min(camp.player.maxVigor, camp.player.vigor + (choice?.vigorDelta ?? 0)),
    );
    const nextTension = Math.max(
      0,
      Math.min(100, camp.player.tension + (choice?.tensionDelta ?? 0)),
    );

    const nextNpcs = camp.codex.npcs.map((n) => {
      if (
        !choice?.affinityDelta ||
        (!choice.targetNpcName && !n.inParty)
      ) {
        return n;
      }
      const matchesTarget = choice.targetNpcName
        ? n.name.toLowerCase().includes(choice.targetNpcName.toLowerCase())
        : n.inParty && n.status === 'alive';
      if (!matchesTarget) return n;
      const nextAff = Math.max(-100, Math.min(100, (n.affinity ?? 0) + choice.affinityDelta));
      const nextRel =
        n.relationship === 'romance' || n.relationship === 'partner'
          ? n.relationship
          : deriveRelationshipFromAffinity(nextAff, n.relationship);
      return {
        ...n,
        affinity: nextAff,
        relationship: nextRel,
        bondMemories: [
          ...(n.bondMemories ?? []),
          {
            turn: camp.turnCount,
            text: `Evento "${event.title}": ${summaryLabel}`,
            approved: choice.affinityDelta > 0,
          },
        ].slice(-15),
      };
    });

    const eventSystemEntry: StoryEntry = {
      id: `entry_ev_${Date.now()}`,
      role: 'system',
      turn: camp.turnCount,
      text: `⚡ Evento do Mundo (${event.title}): ${summaryLabel}`,
      timestamp: Date.now(),
    };

    const updatedCamp: Campaign = {
      ...camp,
      interactionId: undefined,
      activeWorldEvent: null,
      lastWorldEventTurn: camp.turnCount,
      eventHistory: [
        ...(camp.eventHistory ?? []),
        {
          id: event.id,
          title: event.title,
          turn: camp.turnCount,
          day: camp.worldClock?.day ?? 1,
          chosenSummary: summaryLabel,
        },
      ].slice(-12),
      player: {
        ...camp.player,
        vigor: nextVigor,
        tension: nextTension,
        currency: {
          ...camp.player.currency,
          amount: nextCurrencyAmount,
        },
      },
      stronghold: {
        ...stronghold,
        defense: nextDefense,
        supplies: nextSupplies,
      },
      codex: {
        ...camp.codex,
        npcs: nextNpcs,
        canonFacts: [
          ...camp.codex.canonFacts,
          {
            id: `fact_ev_${Date.now()}`,
            text: `Evento "${event.title}" (Dia ${event.dayTriggered}): ${summaryLabel}.`,
            turn: camp.turnCount,
            pinned: false,
          },
        ],
      },
      entries: [...camp.entries, eventSystemEntry],
    };

    persistActiveCampaign(updatedCamp);

    void executeStoryTurn(
      updatedCamp,
      narrativeHook,
      meta.intent,
      meta.risk,
      meta.requiresRoll,
      false,
      meta.attribute,
      { skipStoryteller: true, actorNpcId: meta.actorNpcId },
    );
  };

  const handleResolveWorldEventChoice = (choice: WorldEventChoice, actorNpcId?: string) => {
    const event = activeCampaignRef.current?.activeWorldEvent;
    if (!event) return;
    applyWorldEventResolution(event, choice.label, choice.narrativeHook, {
      intent: choice.intent,
      risk: choice.risk,
      requiresRoll: choice.requiresRoll,
      attribute: choice.attribute,
      choice,
      actorNpcId,
    });
  };

  const handleUndoTurn = () => {
    if (isBusy || isTurnInFlightRef.current || undoStack.length === 0) return;
    cancelActiveTurnRequest();
    stopSpeechPlayback();
    const prevSnapshot = undoStack[undoStack.length - 1];
    setUndoStack((stack) => stack.slice(0, -1));
    setLastTurnMeta(null);
    setSuggestedClash(null);
    persistActiveCampaign(prevSnapshot);
    pushToast('info', tr('Turno desfeito — estado anterior restaurado.', 'Turn undone — previous state restored.', 'Tour annulé — état précédent restauré.'));
  };

  const handleRegenerateTurn = async () => {
    if (isBusy || isTurnInFlightRef.current || !lastTurnMeta) return;
    stopSpeechPlayback();
    await executeStoryTurn(
      lastTurnMeta.preTurnSnapshot,
      lastTurnMeta.actionText,
      lastTurnMeta.intent,
      lastTurnMeta.risk,
      lastTurnMeta.requiresRoll,
      lastTurnMeta.isDirection,
      lastTurnMeta.forcedAttribute,
      {
        precomputedDiceRoll: lastTurnMeta.diceRoll,
        pushToUndoStack: false,
        clashAction: lastTurnMeta.clashAction,
        precomputedClashResolution: lastTurnMeta.clashResolution,
        extraPromptNote:
          '[DIRETRIZ DE REGENERAÇÃO: Escreva uma versão alternativa fresca, criativa e diferente desta cena, mantendo fidelidade total ao estado atual.]',
      },
    );
  };

  const handleRerollLastTurnWithInspiration = async () => {
    if (!lastTurnMeta || !lastTurnMeta.diceRoll) return;
    const preCamp = lastTurnMeta.preTurnSnapshot;
    const currentInsp = preCamp.player.inspiration ?? 1;
    if (currentInsp <= 0) {
      pushToast('error', tr('Sem Pontos de Inspiração disponíveis.', 'No Heroic Inspiration available.', 'Aucune Inspiration disponible.'));
      return;
    }

    stopSpeechPlayback();
    setActiveDiceRoll(null);

    const spentCamp: Campaign = {
      ...structuredClone(preCamp),
      player: {
        ...structuredClone(preCamp.player),
        inspiration: Math.max(0, currentInsp - 1),
      },
    };

    const targetAttr =
      lastTurnMeta.diceRoll.attribute ??
      lastTurnMeta.forcedAttribute ??
      inferActionAttribute(lastTurnMeta.actionText, lastTurnMeta.intent);
    const isClashReroll = spentCamp.activeClash?.status === 'active';
    const clashHints =
      isClashReroll && spentCamp.activeClash
        ? buildClashRollModifiers(
            spentCamp,
            spentCamp.activeClash,
            lastTurnMeta.clashAction,
            targetAttr,
            settings.language,
          )
        : undefined;
    const opposedNpc = isClashReroll
      ? undefined
      : detectOpposedNpc(lastTurnMeta.actionText, spentCamp.codex.npcs);
    const opposed = opposedNpc
      ? evaluateOpposedContest(
          spentCamp.player,
          opposedNpc,
          targetAttr,
          lastTurnMeta.actionText,
          settings.language,
        )
      : undefined;
    const partyHelper = findPartyAdvantage(
      clashHints?.attribute ?? targetAttr,
      spentCamp.codex.npcs,
      opposedNpc?.id,
    );
    const effectiveAttrs = isUnarmedContest(lastTurnMeta.actionText)
      ? spentCamp.player.attributes
      : getEffectiveAttributes(spentCamp.player);

    const resolvedRollMode = clashHints
      ? clashHints.grantAdvantage || partyHelper
        ? 'advantage'
        : 'normal'
      : opposed?.disadvantage && partyHelper
        ? 'normal'
        : opposed?.disadvantage
          ? 'disadvantage'
          : partyHelper
            ? 'advantage'
            : 'normal';
    const resolvedSource = clashHints
      ? clashHints.advantageSource ?? partyHelper?.name
      : resolvedRollMode === 'disadvantage'
        ? opposed?.disadvantageSource
        : resolvedRollMode === 'advantage'
          ? partyHelper?.name
          : undefined;

    const newRoll = resolveFateCheck(
      lastTurnMeta.actionText,
      lastTurnMeta.intent,
      lastTurnMeta.risk,
      spentCamp.difficulty,
      spentCamp.player.skills,
      true,
      spentCamp.player.tension,
      {
        ruleset: spentCamp.ruleset,
        player: spentCamp.player,
        attributes: effectiveAttrs,
        skillLevels: spentCamp.player.skillLevels,
        forcedAttribute: clashHints?.attribute ?? targetAttr,
        rollMode: resolvedRollMode,
        advantageSource: resolvedSource,
        opposedLabel: clashHints?.opposedLabel ?? opposed?.opposedLabel,
        dcOverride: clashHints?.dcOverride ?? opposed?.opposedDc,
        rerolledWithInspiration: true,
        weatherType: spentCamp.worldClock?.weatherType,
        lang: settings.language,
      },
    );

    pushToast('inspiration', tr('1 Inspiração gasta · Rerrolando d20!', '1 Inspiration spent · Rerolling d20!', '1 Inspiration dépensée · Relance du d20 !'));

    await executeStoryTurn(
      spentCamp,
      lastTurnMeta.actionText,
      lastTurnMeta.intent,
      lastTurnMeta.risk,
      true,
      false,
      clashHints?.attribute ?? targetAttr,
      {
        precomputedDiceRoll: newRoll,
        pushToUndoStack: false,
        forceReplace: true,
        clashAction: lastTurnMeta.clashAction,
      },
    );
  };

  const handleResolveVigorCrisis = async (
    choice: 'survival_roll' | 'use_consumable' | 'accept_end',
    consumable?: InventoryItem,
  ) => {
    const camp = activeCampaignRef.current;
    if (!camp || isBusy) return;

    if (choice === 'accept_end') {
      await handleGenerateEpilogue('fallen', camp);
      return;
    }

    if (choice === 'use_consumable' && consumable) {
      const dndMode = isDndRuleset(camp);
      const healAmount = dndMode
        ? rollDiceFormula(consumable.dndStats?.healDice ?? '2d4+2').total +
          (camp.player.dnd?.featIds.includes('field_medic')
            ? getProficiencyBonus(camp.player.level)
            : 0)
        : 30;
      const { nextPlayer, deltas } = applyStateChanges(
        camp.player,
        {
          removeItems: [consumable.name],
          vigorDelta: healAmount,
        },
        camp.turnCount,
        { ruleset: camp.ruleset, difficulty: camp.difficulty, lang: settings.language },
      );

      const entry: StoryEntry = {
        id: `entry_crisis_item_${Date.now()}`,
        role: 'narrator',
        turn: camp.turnCount,
        chapter: camp.currentChapter,
        sceneTitle: tr('Fôlego Recuperado', 'Second Breath', 'Souffle Retrouvé'),
        location: camp.currentLocation,
        mood: camp.currentMood,
        text: tr(
          `No limiar da inconsciência, você recorre a **${consumable.name}** (+${healAmount} ${dndMode ? 'PV' : 'Vigor'}). A dor recua o suficiente para que seus joelhos não cedam — você ainda está na luta.`,
          `On the brink of blacking out, you grab **${consumable.name}** (+${healAmount} ${dndMode ? 'HP' : 'Vigor'}). The pain recedes just enough to keep you standing—you are still in the fight.`,
          `Au seuil de l’évanouissement, vous utilisez **${consumable.name}** (+${healAmount} ${dndMode ? 'PV' : 'Vigueur'}). La douleur recule juste assez pour vous maintenir debout.`,
        ),
        deltas,
        isCrisisResolution: true,
        timestamp: Date.now(),
      };

      persistActiveCampaign({
        ...camp,
        player: nextPlayer,
        status: evaluateStatus(nextPlayer.vigor, nextPlayer.tension),
        entries: [...camp.entries, entry],
      });
      pushToast('vigor', `${consumable.name} ${tr('usado', 'used', 'utilisé')} · +${healAmount} ${dndMode ? tr('PV', 'HP', 'PV') : 'Vigor'}`);
      return;
    }

    if (choice === 'survival_roll') {
      const roll = resolveFateCheck(
        tr('Lutar para sobreviver ao colapso', 'Fight to survive collapse', 'Lutter pour survivre à l’effondrement'),
        'survival',
        'high',
        camp.difficulty,
        camp.player.skills,
        true,
        camp.player.tension,
        {
          attributes: getEffectiveAttributes(camp.player),
          skillLevels: camp.player.skillLevels,
          forcedAttribute: 'con',
          lang: settings.language,
        },
      );

      if (settings.diceAnimations && roll) {
        setActiveDiceRoll(roll);
      }

      const playerRollEntry: StoryEntry = {
        id: `entry_p_surv_${Date.now()}`,
        role: 'player',
        turn: camp.turnCount + 1,
        text: tr('Teste de Sobrevivência à beira do colapso', 'Survival Check at the brink of collapse', 'Test de Survie au bord de l’effondrement'),
        diceRoll: roll,
        timestamp: Date.now(),
      };

      const survived =
        roll?.outcome === 'critical_success' ||
        roll?.outcome === 'success' ||
        roll?.outcome === 'partial';

      if (!survived) {
        const fallenEntry: StoryEntry = {
          id: `entry_fall_${Date.now()}`,
          role: 'narrator',
          turn: camp.turnCount + 1,
          chapter: camp.currentChapter,
          sceneTitle: tr('Último Suspiro', 'Final Breath', 'Dernier Soupir'),
          location: camp.currentLocation,
          mood: tr('Silêncio Final', 'Final Stillness', 'Silence Final'),
          text: tr(
            `O esforço final não basta. As forças abandonam ${camp.player.name} em ${camp.currentLocation}, e a escuridão fecha a cortina sobre esta jornada.`,
            `One final push isn’t enough. Strength leaves ${camp.player.name} in ${camp.currentLocation}, and darkness draws the curtain on this journey.`,
            `Ce dernier effort ne suffit pas. Les forces abandonnent ${camp.player.name} à ${camp.currentLocation}, et l’obscurité referme ce chapitre.`,
          ),
          isCrisisResolution: true,
          timestamp: Date.now(),
        };

        const updatedBeforeEpilogue: Campaign = {
          ...camp,
          turnCount: camp.turnCount + 1,
          entries: [...camp.entries, playerRollEntry, fallenEntry],
        };
        persistActiveCampaign(updatedBeforeEpilogue);
        await handleGenerateEpilogue('fallen', updatedBeforeEpilogue);
        return;
      }

      const nextTurn = camp.turnCount + 1;
      const scarTrait =
        camp.language === 'en'
          ? 'Marked by Death'
          : camp.language === 'fr'
            ? 'Marqué par la Mort'
            : 'Marcado pela Morte';

      const optimisticCamp: Campaign = {
        ...camp,
        turnCount: nextTurn,
        entries: [...camp.entries, playerRollEntry],
      };

      setActiveCampaign(optimisticCamp);
      setIsBusy(true);
      try {
        const res = await requestStoryTurn(
          optimisticCamp,
          'Sobreviver ao colapso e arrancar uma última saída',
          roll,
          settings,
          apiHealth,
          'survival_test',
        );

        const { nextPlayer, deltas: playerDeltas } = applyStateChanges(
          optimisticCamp.player,
          {
            ...res.stateChanges,
            vigorDelta: isDndRuleset(optimisticCamp)
              ? Math.max(2, Math.ceil(optimisticCamp.player.maxVigor * 0.25))
              : 25,
            addTraits: [...(res.stateChanges.addTraits ?? []), scarTrait],
          },
          nextTurn,
          { ruleset: optimisticCamp.ruleset, lang: settings.language },
        );
        const resolvedLoc = res.location || optimisticCamp.currentLocation;
        const { nextCodex, deltas: codexDeltas } = applyCodexChanges(
          optimisticCamp.codex,
          resolvedLoc,
          nextTurn,
          res.stateChanges,
          optimisticCamp.ruleset,
          settings.language,
        );

        const survivorEntry: StoryEntry = {
          id: `entry_surv_${Date.now()}`,
          role: 'narrator',
          turn: nextTurn,
          chapter: optimisticCamp.currentChapter,
          sceneTitle: res.sceneTitle,
          location: resolvedLoc,
          mood: res.mood,
          text: res.narration,
          beats: res.beats,
          deltas: [...playerDeltas, ...codexDeltas],
          isCrisisResolution: true,
          timestamp: Date.now(),
        };

        persistActiveCampaign({
          ...optimisticCamp,
          currentLocation: resolvedLoc,
          currentMood: res.mood || optimisticCamp.currentMood,
          player: nextPlayer,
          codex: nextCodex,
          status: evaluateStatus(nextPlayer.vigor, nextPlayer.tension),
          actions: toTacticalActions(res.actions),
          entries: [...optimisticCamp.entries, survivorEntry],
          interactionId: res.interactionId ?? optimisticCamp.interactionId,
          engineUsed: res.engineUsed,
        });
        pushToast('crisis', tr('Sobreviveu por um fio! (+25 Vigor)', 'Survived by a thread! (+25 HP)', 'Survivant in extremis ! (+25 Vigueur)'));
      } catch (err) {
        pushToast(
          'error',
          err instanceof Error ? err.message : tr('Erro no teste de sobrevivência.', 'Survival check error.', 'Erreur au test de survie.'),
        );
      } finally {
        setIsBusy(false);
      }
    }
  };

  // MYTHOS 12.0 — D&D 5.2 Reactive Saving Throw, Story Death Save, Level-Up & Legacy Migration
  const handleResolvePendingSavingThrow = () => {
    const camp = activeCampaignRef.current;
    const pending = camp?.pendingSavingThrow;
    if (!camp || !pending || isBusy) return;

    const saveRoll = resolveDndSavingThrow(
      camp.player,
      pending.ability,
      pending.dc,
      pending.reason,
      {
        difficulty: camp.difficulty,
        partyNpcs: camp.codex.npcs,
        lang: settings.language,
      },
    );
    if (settings.diceAnimations) {
      setActiveDiceRoll(saveRoll);
    }

    const passed = saveRoll.outcome === 'success' || saveRoll.outcome === 'critical_success';
    let nextPlayer: PlayerState = structuredClone(camp.player);
    let damageTaken = 0;
    let absorbed = 0;
    let concNote = '';

    if (pending.failDamageDice) {
      const rolled = rollDiceFormula(pending.failDamageDice);
      const rawDmg = passed
        ? pending.halfOnSuccess
          ? Math.floor(rolled.total / 2)
          : 0
        : rolled.total;
      if (rawDmg > 0) {
        const applied = applyDndDamageWithTempHp(
          nextPlayer.vigor,
          nextPlayer.dnd?.tempHp ?? 0,
          rawDmg,
        );
        nextPlayer.vigor = applied.nextHp;
        if (nextPlayer.dnd) nextPlayer.dnd.tempHp = applied.nextTempHp;
        damageTaken = rawDmg;
        absorbed = applied.absorbed;
        if (applied.hpLost > 0 && nextPlayer.dnd?.concentrationSpellId) {
          const concDc = Math.max(10, Math.floor(applied.hpLost / 2));
          const cRoll = resolveDndSavingThrow(
            nextPlayer,
            'con',
            concDc,
            tr('Concentração', 'Concentration', 'Concentration'),
            {
              rollMode: nextPlayer.dnd.featIds.includes('war_focus') ? 'advantage' : 'normal',
              difficulty: camp.difficulty,
              partyNpcs: camp.codex.npcs,
              lang: settings.language,
            },
          );
          if (cRoll.outcome !== 'success') {
            nextPlayer.dnd.concentrationSpellId = null;
            concNote = ` · ${tr('Concentração perdida', 'Concentration lost', 'Concentration perdue')} (CON ${cRoll.total} vs ${tr('CD', 'DC', 'DD')} ${concDc})`;
          }
        }
      }
    }

    if (!passed && pending.failCondition && nextPlayer.dnd) {
      if (!nextPlayer.dnd.conditions.includes(pending.failCondition)) {
        nextPlayer.dnd.conditions = [...nextPlayer.dnd.conditions, pending.failCondition];
      }
    }

    const attrShort = ATTRIBUTE_META[pending.ability].short[settings.language];
    const hpLabel = tr('PV', 'HP', 'PV');
    const dcLabel = tr('CD', 'DC', 'DD');
    const condText = pending.failCondition ? getConditionText(pending.failCondition, settings.language).label : '';
    const outcomeSummary = passed
      ? `${tr('PASSOU', 'PASSED', 'RÉUSSI')} (${saveRoll.total} vs ${dcLabel} ${pending.dc})${
          damageTaken > 0
            ? ` · ${tr('metade do dano', 'half damage', 'demi-dégâts')} (−${damageTaken} ${hpLabel})`
            : ` · ${tr('efeito evitado!', 'effect avoided!', 'effet évité !')}`
        }`
      : `${tr('FALHOU', 'FAILED', 'ÉCHOUÉ')} (${saveRoll.total} vs ${dcLabel} ${pending.dc})${
          damageTaken > 0
            ? ` · −${damageTaken} ${hpLabel}${absorbed > 0 ? ` (${absorbed} ${tr('absorvido', 'absorbed', 'absorbé')})` : ''}`
            : ''
        }${pending.failCondition ? ` · ${tr('Condição:', 'Condition:', 'État :')} ${condText}` : ''}`;

    const sysEntry: StoryEntry = {
      id: `entry_save_${Date.now()}`,
      role: 'system',
      turn: camp.turnCount,
      text: `${tr('Salvaguarda de', 'Saving Throw', 'Jet de Sauvegarde')} ${attrShort} (${pending.reason}): ${outcomeSummary}${concNote}`,
      diceRoll: saveRoll,
      timestamp: Date.now(),
    };

    const nextStatus = evaluateStatus(nextPlayer.vigor, nextPlayer.tension);
    persistActiveCampaign({
      ...camp,
      player: nextPlayer,
      pendingSavingThrow: null,
      status: nextStatus,
      entries: [...camp.entries, sysEntry],
    });
    pushToast(
      passed ? 'vigor' : 'crisis',
      `${tr('Salvaguarda', 'Saving Throw', 'Sauvegarde')} ${attrShort}: ${
        passed
          ? tr('Sucesso!', 'Success!', 'Succès !')
          : `${tr('Falhou', 'Failed', 'Échec')}${damageTaken > 0 ? ` (−${damageTaken} ${hpLabel})` : ''}`
      }`,
    );
  };

  const handleRollStoryDeathSave = async () => {
    const camp = activeCampaignRef.current;
    if (!camp || !camp.player.dnd || isBusy) return;

    const dsRoll = resolveDndDeathSave(false, settings.language);
    if (settings.diceAnimations) {
      setActiveDiceRoll(dsRoll);
    }

    const nextPlayer: PlayerState = structuredClone(camp.player);
    const dnd = nextPlayer.dnd!;
    let summary = '';
    let nextStatus: CampaignStatus = camp.status;

    if (dsRoll.outcome === 'critical_success') {
      nextPlayer.vigor = 1;
      dnd.deathSaves = { successes: 0, failures: 0, stabilized: false };
      dnd.conditions = dnd.conditions.filter((c) => c !== 'unconscious');
      nextStatus = 'active';
      summary = tr(
        `✨ 20 NATURAL no Teste Contra a Morte! ${nextPlayer.name} desperta imediatamente com 1 PV!`,
        `✨ NATURAL 20 on Death Save! ${nextPlayer.name} wakes up immediately with 1 HP!`,
        `✨ 20 NATUREL contre la Mort ! ${nextPlayer.name} revient à 1 PV !`,
      );
    } else if (dsRoll.outcome === 'critical_failure') {
      dnd.deathSaves.failures = Math.min(3, dnd.deathSaves.failures + 2);
      summary = tr(
        `💀 1 Natural no Teste Contra a Morte (+2 falhas → ${dnd.deathSaves.failures}/3).`,
        `💀 Natural 1 on Death Save (+2 failures → ${dnd.deathSaves.failures}/3).`,
        `💀 1 Naturel contre la Mort (+2 échecs → ${dnd.deathSaves.failures}/3).`,
      );
    } else if (dsRoll.outcome === 'success') {
      dnd.deathSaves.successes = Math.min(3, dnd.deathSaves.successes + 1);
      if (dnd.deathSaves.successes >= 3) {
        nextPlayer.vigor = 1;
        dnd.deathSaves = { successes: 0, failures: 0, stabilized: true };
        dnd.conditions = dnd.conditions.filter((c) => c !== 'unconscious');
        nextStatus = 'active';
        summary = tr(
          `💚 3/3 Sucessos no Teste Contra a Morte! ${nextPlayer.name} estabilizou e recobrou o fôlego (1 PV).`,
          `💚 3/3 Death Save Successes! ${nextPlayer.name} stabilized and regained 1 HP.`,
          `💚 3/3 Succès contre la Mort ! ${nextPlayer.name} se stabilise (1 PV).`,
        );
      } else {
        summary = tr(
          `Teste Contra a Morte: Sucesso (${dsRoll.roll} vs CD 10 · ${dnd.deathSaves.successes}/3 sucessos, ${dnd.deathSaves.failures}/3 falhas).`,
          `Death Save: Success (${dsRoll.roll} vs DC 10 · ${dnd.deathSaves.successes}/3 successes, ${dnd.deathSaves.failures}/3 failures).`,
          `Jet contre la Mort : Succès (${dsRoll.roll} vs DD 10 · ${dnd.deathSaves.successes}/3 succès, ${dnd.deathSaves.failures}/3 échecs).`,
        );
      }
    } else {
      dnd.deathSaves.failures = Math.min(3, dnd.deathSaves.failures + 1);
      summary = tr(
        `Teste Contra a Morte: Falha (${dsRoll.roll} vs CD 10 · ${dnd.deathSaves.successes}/3 sucessos, ${dnd.deathSaves.failures}/3 falhas).`,
        `Death Save: Failure (${dsRoll.roll} vs DC 10 · ${dnd.deathSaves.successes}/3 successes, ${dnd.deathSaves.failures}/3 failures).`,
        `Jet contre la Mort : Échec (${dsRoll.roll} vs DD 10 · ${dnd.deathSaves.successes}/3 succès, ${dnd.deathSaves.failures}/3 échecs).`,
      );
    }

    const sysEntry: StoryEntry = {
      id: `entry_ds_${Date.now()}`,
      role: 'system',
      turn: camp.turnCount,
      text: summary,
      diceRoll: dsRoll,
      timestamp: Date.now(),
    };

    const updatedCamp: Campaign = {
      ...camp,
      player: nextPlayer,
      status: nextStatus,
      entries: [...camp.entries, sysEntry],
    };
    persistActiveCampaign(updatedCamp);

    if (dnd.deathSaves.failures >= 3) {
      pushToast('crisis', tr('3 falhas no Teste Contra a Morte — a jornada chegou ao fim.', '3 Death Save failures — the journey ends here.', '3 échecs contre la Mort — l’aventure s’achève ici.'));
      await handleGenerateEpilogue('fallen', updatedCamp);
    } else {
      pushToast(nextStatus === 'active' ? 'vigor' : 'info', summary);
    }
  };

  const handleConfirmLevelUp = (payload: LevelUpChoicePayload) => {
    const camp = activeCampaignRef.current;
    if (!camp?.player.dnd) return;

    const nextPlayer: PlayerState = structuredClone(camp.player);
    const dnd = nextPlayer.dnd!;
    const notes: string[] = [];

    if (payload.subclassId && !dnd.subclassId) {
      dnd.subclassId = payload.subclassId;
      dnd.pendingSubclassChoice = false;
      const scText = getSubclassText(dnd.classId, payload.subclassId, settings.language);
      if (scText) notes.push(`${tr('Subclasse:', 'Subclass:', 'Sous-classe :')} ${scText.label}`);
    }

    if (payload.asiIncreases) {
      for (const [attr, pts] of Object.entries(payload.asiIncreases) as Array<[AttributeId, number]>) {
        if (!pts || pts <= 0) continue;
        nextPlayer.attributes[attr] = Math.min(
          NATURAL_ATTRIBUTE_CAP,
          (nextPlayer.attributes[attr] ?? 10) + pts,
        );
        notes.push(`+${pts} ${ATTRIBUTE_META[attr].short[settings.language]}`);
      }
      dnd.pendingAsiOrFeat = Math.max(0, (dnd.pendingAsiOrFeat ?? 0) - 1);
    }

    if (payload.featId) {
      if (!dnd.featIds.includes(payload.featId)) {
        dnd.featIds.push(payload.featId);
      }
      if (payload.featAbility) {
        nextPlayer.attributes[payload.featAbility] = Math.min(
          NATURAL_ATTRIBUTE_CAP,
          (nextPlayer.attributes[payload.featAbility] ?? 10) + 1,
        );
      }
      if (
        payload.featId === 'resilient' &&
        payload.featAbility &&
        !dnd.savingThrowProficiencies.includes(payload.featAbility)
      ) {
        dnd.savingThrowProficiencies.push(payload.featAbility);
        notes.push(`${tr('Salvaguarda', 'Saving Throw', 'Sauvegarde')} ${ATTRIBUTE_META[payload.featAbility].short[settings.language]}`);
      }
      dnd.pendingAsiOrFeat = Math.max(0, (dnd.pendingAsiOrFeat ?? 0) - 1);
      if (DND_FEATS[payload.featId]) {
        notes.push(`${tr('Talento:', 'Feat:', 'Don :')} ${getFeatText(payload.featId, settings.language).label}`);
      }
    }

    if (payload.epicBoonId) {
      if (!dnd.featIds.includes(payload.epicBoonId)) {
        dnd.featIds.push(payload.epicBoonId);
      }
      if (payload.epicBoonAbility) {
        nextPlayer.attributes[payload.epicBoonAbility] = Math.min(
          EPIC_BOON_ATTRIBUTE_CAP,
          (nextPlayer.attributes[payload.epicBoonAbility] ?? 10) + 1,
        );
      }
      dnd.pendingEpicBoon = false;
      if (DND_FEATS[payload.epicBoonId]) {
        notes.push(`${tr('Dádiva Épica:', 'Epic Boon:', 'Don Épique :')} ${getFeatText(payload.epicBoonId, settings.language).label}`);
      }
    }

    dnd.classResources = computeClassResourcesForLevel(
      dnd.classId,
      nextPlayer.level,
      getEffectiveAttributes(nextPlayer),
      dnd.classResources,
      dnd.featIds,
    );

    const oldMax = nextPlayer.maxVigor;
    const newMax = computeMaxHpForRuleset(camp.ruleset, nextPlayer, camp.difficulty);
    const hpGain = Math.max(0, newMax - oldMax);
    nextPlayer.maxVigor = newMax;
    nextPlayer.vigor = Math.min(newMax, nextPlayer.vigor + hpGain);

    persistActiveCampaign({
      ...camp,
      interactionId: undefined,
      player: nextPlayer,
    });
    setLevelUpModalOpen(false);
    pushToast('level', `${tr('Evolução D&D 5.2 aplicada!', 'D&D 5.2 level-up applied!', 'Progression D&D 5.2 appliquée !')} ${notes.join(' · ')}`);
  };

  const handleConfirmRespec = (payload: RespecPayload) => {
    const camp = activeCampaignRef.current;
    if (!camp?.player.dnd) return;

    const nextPlayer: PlayerState = structuredClone(camp.player);
    const dnd = nextPlayer.dnd!;
    nextPlayer.attributes = { ...payload.attributes };
    if (payload.subclassId) dnd.subclassId = payload.subclassId;
    dnd.featIds = [...payload.featIds];
    dnd.skillProficiencies = [...payload.skillProficiencies];
    dnd.savingThrowProficiencies = [...payload.savingThrowProficiencies];
    dnd.classResources = computeClassResourcesForLevel(
      dnd.classId,
      nextPlayer.level,
      getEffectiveAttributes(nextPlayer),
      dnd.classResources,
      dnd.featIds,
    );

    const oldMax = Math.max(1, nextPlayer.maxVigor);
    const pct = Math.max(0, Math.min(1, nextPlayer.vigor / oldMax));
    const newMax = computeMaxHpForRuleset(camp.ruleset, nextPlayer, camp.difficulty);
    nextPlayer.maxVigor = newMax;
    nextPlayer.vigor = nextPlayer.vigor <= 0 ? 0 : Math.max(1, Math.min(newMax, Math.round(newMax * pct)));

    const sysEntry: StoryEntry = {
      id: `entry_respec_${Date.now()}`,
      role: 'system',
      turn: camp.turnCount,
      text: tr(
        `Respec concluído para ${nextPlayer.name}: build redistribuída (${newMax} PV máx · ${dnd.featIds.length} talento(s)).`,
        `Respec complete for ${nextPlayer.name}: build rebuilt (${newMax} Max HP · ${dnd.featIds.length} feat(s)).`,
        `Réinitialisation terminée pour ${nextPlayer.name} (${newMax} PV max · ${dnd.featIds.length} don(s)).`,
      ),
      timestamp: Date.now(),
    };

    persistActiveCampaign({
      ...camp,
      interactionId: undefined,
      player: nextPlayer,
      entries: [...camp.entries, sysEntry],
    });
    setRespecTarget(null);
    pushToast('level', tr('Respec aplicado! Atributos, perícias e talentos atualizados.', 'Respec applied! Abilities, skills, and feats updated.', 'Réinitialisation appliquée !'));
  };

  const handleConfirmNpcRespec = (npcId: string, payload: RespecPayload) => {
    const camp = activeCampaignRef.current;
    if (!camp) return;
    const target = camp.codex.npcs.find((n) => n.id === npcId);
    if (!target) return;

    const baseSheet = ensureCompanionDndSheet(target);
    const nextClassId = payload.classId ?? baseSheet.classId;
    const nextCls = DND_CLASSES[nextClassId] ?? DND_CLASSES.fighter;
    const nextBgId = payload.backgroundId ?? baseSheet.backgroundId;
    const lv = Math.max(1, Math.min(MAX_LEVEL, Math.round(target.level ?? 1)));

    const nextSheet = buildDnd5eSheetFromConfig({
      classId: nextClassId,
      speciesId: baseSheet.speciesId,
      backgroundId: nextBgId,
      level: lv,
      attributes: payload.attributes,
      subclassId: payload.subclassId ?? baseSheet.subclassId,
      chosenSkills: payload.skillProficiencies,
      fightingStyleId: baseSheet.fightingStyleId,
    });
    nextSheet.featIds = [...payload.featIds];
    nextSheet.skillProficiencies = [...payload.skillProficiencies];
    nextSheet.savingThrowProficiencies = [...payload.savingThrowProficiencies];
    nextSheet.subclassId = payload.subclassId ?? nextSheet.subclassId;
    nextSheet.classResources = computeClassResourcesForLevel(
      nextClassId,
      lv,
      payload.attributes,
      baseSheet.classResources,
      nextSheet.featIds,
    );
    nextSheet.pendingSubclassChoice = false;
    nextSheet.pendingAsiOrFeat = 0;
    nextSheet.pendingEpicBoon = false;
    nextSheet.storyAttributeBoons = baseSheet.storyAttributeBoons;

    const updatedNpc = recalculateNpcDerivedStats(
      {
        ...target,
        attributes: { ...payload.attributes },
        assistAttribute: payload.assistAttribute ?? nextCls.primaryAbilities[0] ?? target.assistAttribute,
        attributePoints: 0,
        skills: payload.skillProficiencies.map((s) =>
          getThemedSkillLabel(s, camp.world.primaryTheme, settings.useClassicDndNames, false, settings.language),
        ),
        dnd: nextSheet,
      },
      camp.ruleset,
      camp.difficulty,
    );

    const npcClassLabel = getThemedClassLabel(nextClassId, camp.world.primaryTheme, settings.useClassicDndNames, false, settings.language);
    const sysEntry: StoryEntry = {
      id: `entry_npc_respec_${Date.now()}`,
      role: 'system',
      turn: camp.turnCount,
      text: tr(
        `Respec concluído para ${target.name} (${npcClassLabel} Nv.${lv}): ${updatedNpc.maxVigor} PV máx · CA ${updatedNpc.armorClass} · ${nextSheet.featIds.length} talento(s).`,
        `Respec complete for ${target.name} (${npcClassLabel} Lv.${lv}): ${updatedNpc.maxVigor} Max HP · AC ${updatedNpc.armorClass} · ${nextSheet.featIds.length} feat(s).`,
        `Réinitialisation de ${target.name} (${npcClassLabel} Niv.${lv}) : ${updatedNpc.maxVigor} PV max · CA ${updatedNpc.armorClass} · ${nextSheet.featIds.length} don(s).`,
      ),
      timestamp: Date.now(),
    };

    persistActiveCampaign({
      ...camp,
      interactionId: undefined,
      codex: {
        ...camp.codex,
        npcs: camp.codex.npcs.map((n) => (n.id === npcId ? updatedNpc : n)),
      },
      entries: [...camp.entries, sysEntry],
    });
    setRespecTarget(null);
    pushToast(
      'level',
      tr(
        `Respec de ${target.name} aplicado! ${npcClassLabel} · CA ${updatedNpc.armorClass} · ${updatedNpc.maxVigor} PV`,
        `${target.name} respec applied! ${npcClassLabel} · AC ${updatedNpc.armorClass} · ${updatedNpc.maxVigor} HP`,
        `Build de ${target.name} mis à jour ! ${npcClassLabel} · CA ${updatedNpc.armorClass} · ${updatedNpc.maxVigor} PV`,
      ),
    );
  };

  const handleMigrateCampaignToDnd52 = async () => {
    const camp = activeCampaignRef.current;
    if (!camp || isDndRuleset(camp) || isBusy) return;
    if (camp.activeClash?.status === 'active') {
      pushToast('error', tr('Conclua o Confronto Tático antes de migrar para D&D 5.2.', 'Finish the Tactical Clash before migrating to D&D 5.2.', 'Terminez l’Affrontement Tactique avant de migrer vers D&D 5.2.'));
      return;
    }

    const updatedSlots = await createSaveSlotAsync(camp, tr('Backup pré-migração D&D 5.2', 'Pre-D&D 5.2 migration backup', 'Sauvegarde pré-migration D&D 5.2'));
    setSaveSlots(updatedSlots);

    const migrated = hydrateDnd5eSheetFromLegacy(camp);
    const sysEntry: StoryEntry = {
      id: `entry_mig_${Date.now()}`,
      role: 'system',
      turn: migrated.turnCount,
      text: tr(
        `Campanha migrada com segurança para D&D 5e (2024 / SRD 5.2)! Backup salvo automaticamente. Herói: ${migrated.player.vigor}/${migrated.player.maxVigor} PV · ${migrated.codex.npcs.length} NPC(s) convertidos proporcionalmente.`,
        `Campaign safely migrated to D&D 5e (2024 / SRD 5.2)! Auto-backup saved. Hero: ${migrated.player.vigor}/${migrated.player.maxVigor} HP · ${migrated.codex.npcs.length} NPC(s) converted.`,
        `Campagne migrée vers D&D 5e (2024 / SRD 5.2) avec sauvegarde auto. Héros : ${migrated.player.vigor}/${migrated.player.maxVigor} PV · ${migrated.codex.npcs.length} PNJ convertis.`,
      ),
      timestamp: Date.now(),
    };

    setUndoStack([]);
    setLastTurnMeta(null);
    persistActiveCampaign({
      ...migrated,
      interactionId: undefined,
      entries: [...migrated.entries, sysEntry],
    });
    pushToast('level', tr('Campanha migrada para D&D 5.2 (2024) com backup automático!', 'Campaign migrated to D&D 5.2 (2024) with auto-backup!', 'Campagne migrée vers D&D 5.2 (2024) !'));
  };

  const handleAdvanceWorld = useCallback(async () => {
    const camp = activeCampaignRef.current;
    if (
      !camp ||
      isBusy ||
      isTurnInFlightRef.current ||
      camp.activeWorldEvent ||
      camp.pendingSavingThrow ||
      camp.activeClash?.status === 'active' ||
      camp.status !== 'active'
    ) {
      return;
    }

    const mySeq = ++turnSeqRef.current;
    const abortController = new AbortController();
    turnAbortRef.current = abortController;
    isTurnInFlightRef.current = true;
    setIsBusy(true);
    try {
      const response = await requestLivingWorldPulse(
        camp,
        settings,
        apiHealth,
        abortController.signal,
      );
      if (mySeq !== turnSeqRef.current) {
        return;
      }
      const latest = activeCampaignRef.current;
      if (!latest || latest.id !== camp.id || latest.turnCount !== camp.turnCount) {
        return;
      }

      const { nextPlayer, deltas: playerDeltas } = applyStateChanges(
        latest.player,
        response.stateChanges,
        latest.turnCount,
        { ruleset: latest.ruleset, lang: settings.language },
      );
      const resolvedLoc = response.location || latest.currentLocation;
      const { nextCodex, deltas: codexDeltas } = applyCodexChanges(
        latest.codex,
        resolvedLoc,
        latest.turnCount,
        response.stateChanges,
        latest.ruleset,
        settings.language,
      );
      const nextStatus = evaluateStatus(nextPlayer.vigor, nextPlayer.tension);

      const pulseEntry: StoryEntry = {
        id: `entry_pulse_${Date.now()}`,
        role: 'pulse',
        turn: latest.turnCount,
        sceneTitle: response.sceneTitle,
        location: resolvedLoc,
        mood: response.mood,
        text: response.narration,
        deltas: [...playerDeltas, ...codexDeltas] as StateDelta[],
        timestamp: Date.now(),
      };

      persistActiveCampaign({
        ...latest,
        currentLocation: resolvedLoc,
        currentMood: response.mood || latest.currentMood,
        player: nextPlayer,
        codex: nextCodex,
        status: nextStatus,
        actions:
          response.actions.length > 0
            ? toTacticalActions(response.actions)
            : latest.actions,
        entries: [...latest.entries, pulseEntry],
        engineUsed: response.engineUsed,
      });
      setPulseSecondsLeft(settings.livingWorldSeconds);
      if (response.waitingForResponse || nextStatus !== 'active') {
        setPulsePaused(true);
      }
    } catch (err) {
      if (
        mySeq !== turnSeqRef.current ||
        (err instanceof DOMException && err.name === 'AbortError')
      ) {
        return;
      }
      pushToast(
        'error',
        err instanceof Error ? err.message : tr('Erro no Pulso do Mundo Vivo.', 'Living World pulse error.', 'Erreur du pouls du Monde Vivant.'),
      );
    } finally {
      if (mySeq === turnSeqRef.current) {
        if (turnAbortRef.current === abortController) {
          turnAbortRef.current = null;
        }
        isTurnInFlightRef.current = false;
        setIsBusy(false);
      }
    }
  }, [apiHealth, isBusy, persistActiveCampaign, pushToast, settings]);

  useEffect(() => {
    if (
      view !== 'stage' ||
      !activeCampaign ||
      activeCampaign.status !== 'active' ||
      Boolean(activeCampaign.activeWorldEvent) ||
      Boolean(activeCampaign.activeClash?.status === 'active') ||
      !settings.livingWorldEnabled ||
      pulsePaused ||
      isBusy ||
      settingsOpen ||
      savesOpen
    ) {
      return;
    }

    const timer = window.setInterval(() => {
      if (isTurnInFlightRef.current) return;
      const next = pulseSecondsRef.current - 1;
      if (next <= 0) {
        pulseSecondsRef.current = settings.livingWorldSeconds;
        setPulseSecondsLeft(settings.livingWorldSeconds);
        void handleAdvanceWorld();
      } else {
        pulseSecondsRef.current = next;
        setPulseSecondsLeft(next);
      }
    }, 1000);

    return () => window.clearInterval(timer);
  }, [
    activeCampaign,
    handleAdvanceWorld,
    isBusy,
    pulsePaused,
    savesOpen,
    settings.livingWorldEnabled,
    settings.livingWorldSeconds,
    settingsOpen,
    view,
  ]);

  const handleAddCanonFact = (factText: string) => {
    const camp = activeCampaignRef.current;
    if (!camp) return;
    const text = factText.trim();
    if (!text) return;

    const updated: Campaign = {
      ...camp,
      // Clear interactionId so Gemini reads the newly pinned fact cleanly on the next turn
      interactionId: undefined,
      codex: {
        ...camp.codex,
        canonFacts: [
          ...camp.codex.canonFacts,
          {
            id: `fact_pin_${Date.now()}`,
            text,
            turn: camp.turnCount,
            pinned: true,
          },
        ],
      },
    };
    persistActiveCampaign(updated);
    pushToast('memory', tr('Fato fixado na memória da IA.', 'Canon fact pinned to AI memory.', 'Fait gravé dans la mémoire de l’IA.'));
  };

  const handleRemoveCanonFact = (factId: string) => {
    const camp = activeCampaignRef.current;
    if (!camp) return;
    persistActiveCampaign({
      ...camp,
      interactionId: undefined,
      codex: {
        ...camp.codex,
        canonFacts: camp.codex.canonFacts.filter((f) => f.id !== factId),
      },
    });
  };

  const handleUpdateWorldNotes = (
    patch: Partial<Pick<WorldConfig, 'era' | 'history' | 'premise' | 'creativePrompt'>>,
  ) => {
    const camp = activeCampaignRef.current;
    if (!camp) return;
    const updated: Campaign = {
      ...camp,
      interactionId: undefined,
      world: {
        ...camp.world,
        ...patch,
      },
    };
    persistActiveCampaign(updated);
    pushToast('memory', tr('Contexto do mundo atualizado na memória da IA.', 'World context updated in AI memory.', 'Contexte du monde mis à jour dans l’IA.'));
  };

  const handleSpendAttributePoint = (attr: AttributeId) => {
    const camp = activeCampaignRef.current;
    if (!camp || camp.player.attributePoints <= 0) return;
    const currentVal = camp.player.attributes[attr] ?? 10;
    const hasEpicBoon = Boolean(
      camp.player.dnd?.featIds.some((id) => DND_FEATS[id]?.category === 'epic_boon'),
    );
    const attrCap = hasEpicBoon ? EPIC_BOON_ATTRIBUTE_CAP : NATURAL_ATTRIBUTE_CAP;
    if (currentVal >= attrCap) return;

    const nextAttributes = {
      ...camp.player.attributes,
      [attr]: currentVal + 1,
    };
    const nextMaxVigor = computeMaxHpForRuleset(camp.ruleset, {
      ...camp.player,
      attributes: nextAttributes,
    });
    const vigorBonus = Math.max(0, nextMaxVigor - camp.player.maxVigor);

    persistActiveCampaign({
      ...camp,
      player: {
        ...camp.player,
        attributes: nextAttributes,
        attributePoints: camp.player.attributePoints - 1,
        maxVigor: nextMaxVigor,
        vigor:
          camp.player.vigor <= 0
            ? 0
            : Math.min(nextMaxVigor, camp.player.vigor + vigorBonus),
      },
    });
    pushToast(
      'level',
      `${ATTRIBUTE_META[attr].full[settings.language]} ${tr('aumentou para', 'increased to', 'passe à')} ${currentVal + 1}!`,
    );
  };

  const handleUpdatePlayerProfile = (
    patch: Partial<
      Pick<
        PlayerState,
        'name' | 'age' | 'occupation' | 'height' | 'physique' | 'appearance' | 'attributes'
      >
    >,
  ) => {
    const camp = activeCampaignRef.current;
    if (!camp) return;
    const nextAttributes = patch.attributes
      ? { ...camp.player.attributes, ...patch.attributes }
      : camp.player.attributes;
    const nextMaxVigor = computeMaxHpForRuleset(camp.ruleset, {
      ...camp.player,
      attributes: nextAttributes,
    });
    const nextVigor =
      camp.player.vigor <= 0
        ? 0
        : Math.min(
            nextMaxVigor,
            camp.player.vigor + Math.max(0, nextMaxVigor - camp.player.maxVigor),
          );

    persistActiveCampaign({
      ...camp,
      interactionId: undefined,
      player: {
        ...camp.player,
        ...patch,
        attributes: nextAttributes,
        maxVigor: nextMaxVigor,
        vigor: nextVigor,
      },
    });
    pushToast('memory', tr('Perfil, biometria e atributos atualizados na memória da IA!', 'Profile, biometrics & abilities updated in AI memory!', 'Profil, biométrie & attributs mis à jour dans l’IA !'));
  };

  const handleToggleEquipItem = (itemId: string) => {
    const camp = activeCampaignRef.current;
    if (!camp) return;
    const target = camp.player.inventory.find((i) => i.id === itemId);
    if (!target || !target.equipSlot) return;

    const equipping = !target.equipped;
    const dndMode = isDndRuleset(camp);

    // D&D 5.2 Attunement Limit (max 3 attuned items simultaneously!)
    if (equipping && dndMode && target.dndStats?.requiresAttunement) {
      const currentAttuned = camp.player.inventory.filter(
        (i) => i.equipped && i.dndStats?.requiresAttunement && i.id !== itemId,
      ).length;
      if (currentAttuned >= 3) {
        pushToast(
          'error',
          tr(
            'Limite D&D 5.2 de Sintonia atingido (máx. 3 itens mágicos sintonizados). Desequipe um primeiro.',
            'D&D 5.2 Attunement limit reached (max 3 attuned magic items). Unequip one first.',
            'Limite d’Harmonisation D&D 5.2 atteinte (max 3 objets). Déséquipez-en un d’abord.',
          ),
        );
        return;
      }
    }

    const equippingTwoHanded =
      equipping &&
      target.equipSlot === 'weapon' &&
      Boolean(target.dndStats?.properties?.includes('two_handed'));
    const equippingShield =
      equipping &&
      target.equipSlot === 'offhand' &&
      target.dndStats?.armorCategory === 'shield';

    const nextInventory = camp.player.inventory.map((item) => {
      if (item.id === itemId) {
        return { ...item, equipped: equipping };
      }
      if (equipping && item.equipSlot === target.equipSlot && item.equipped) {
        return { ...item, equipped: false };
      }
      if (equippingTwoHanded && item.equipSlot === 'offhand' && item.equipped) {
        return { ...item, equipped: false };
      }
      if (
        equippingShield &&
        item.equipSlot === 'weapon' &&
        item.equipped &&
        item.dndStats?.properties?.includes('two_handed')
      ) {
        return { ...item, equipped: false };
      }
      return item;
    });

    const nextMaxVigor = computeMaxHpForRuleset(
      camp.ruleset,
      {
        ...camp.player,
        inventory: nextInventory,
      },
      camp.difficulty,
    );

    persistActiveCampaign({
      ...camp,
      player: {
        ...camp.player,
        inventory: nextInventory,
        maxVigor: nextMaxVigor,
        vigor: Math.min(nextMaxVigor, camp.player.vigor),
      },
    });
    pushToast(
      'item_add',
      equipping
        ? `${tr('Equipado:', 'Equipped:', 'Équipé :')} ${target.name}`
        : `${tr('Desequipado:', 'Unequipped:', 'Déséquipé :')} ${target.name}`,
    );
  };

  const handleUpsertInventoryItem = (draft: InventoryItem) => {
    const camp = activeCampaignRef.current;
    if (!camp) return;
    const enriched = enrichItemDefaults(draft, camp.world.primaryTheme);
    const exists = camp.player.inventory.some((i) => i.id === enriched.id);
    const nextInventory = exists
      ? camp.player.inventory.map((i) => (i.id === enriched.id ? enriched : i))
      : [enriched, ...camp.player.inventory];
    const nextMaxVigor = computeMaxHpForRuleset(
      camp.ruleset,
      { ...camp.player, inventory: nextInventory },
      camp.difficulty,
    );
    persistActiveCampaign({
      ...camp,
      player: {
        ...camp.player,
        inventory: nextInventory,
        maxVigor: nextMaxVigor,
        vigor: Math.min(nextMaxVigor, camp.player.vigor),
      },
    });
    pushToast(
      'item_add',
      exists
        ? `${tr('Atualizado:', 'Updated:', 'Mis à jour :')} ${enriched.name}`
        : `${tr('Forjado/Adicionado:', 'Forged/Added:', 'Forgé/Ajouté :')} ${enriched.name}`,
    );
  };

  const handleSellInventoryItem = (itemId: string, qty = 1) => {
    const camp = activeCampaignRef.current;
    if (!camp) return;
    const target = camp.player.inventory.find((i) => i.id === itemId);
    if (!target) return;
    const count = Math.max(1, Math.min(target.quantity, qty));
    const goldEarned = computeSellPrice(target) * count;
    const nextInventory = camp.player.inventory
      .map((i) =>
        i.id === itemId
          ? { ...i, quantity: i.quantity - count, equipped: i.quantity - count > 0 ? i.equipped : false }
          : i,
      )
      .filter((i) => i.quantity > 0);
    const nextMaxVigor = computeMaxHpForRuleset(
      camp.ruleset,
      { ...camp.player, inventory: nextInventory },
      camp.difficulty,
    );
    const currencyLabel = camp.player.currency?.label ?? tr('Ouro', 'Gold', 'Or');
    persistActiveCampaign({
      ...camp,
      player: {
        ...camp.player,
        inventory: nextInventory,
        maxVigor: nextMaxVigor,
        vigor: Math.min(nextMaxVigor, camp.player.vigor),
        currency: {
          label: currencyLabel,
          amount: (camp.player.currency?.amount ?? 0) + goldEarned,
        },
      },
    });
    pushToast(
      'currency',
      tr(
        `Vendido ${target.name}${count > 1 ? ` (x${count})` : ''} por +${goldEarned} ${currencyLabel}`,
        `Sold ${target.name}${count > 1 ? ` (x${count})` : ''} for +${goldEarned} ${currencyLabel}`,
        `Vendu ${target.name}${count > 1 ? ` (x${count})` : ''} pour +${goldEarned} ${currencyLabel}`,
      ),
    );
  };

  const handleDropInventoryItem = (itemId: string, all = false) => {
    const camp = activeCampaignRef.current;
    if (!camp) return;
    const target = camp.player.inventory.find((i) => i.id === itemId);
    if (!target) return;
    const nextInventory = camp.player.inventory
      .map((i) => {
        if (i.id !== itemId) return i;
        if (all || i.quantity <= 1) return { ...i, quantity: 0 };
        return { ...i, quantity: i.quantity - 1 };
      })
      .filter((i) => i.quantity > 0);
    const nextMaxVigor = computeMaxHpForRuleset(
      camp.ruleset,
      { ...camp.player, inventory: nextInventory },
      camp.difficulty,
    );
    persistActiveCampaign({
      ...camp,
      player: {
        ...camp.player,
        inventory: nextInventory,
        maxVigor: nextMaxVigor,
        vigor: Math.min(nextMaxVigor, camp.player.vigor),
      },
    });
    pushToast('item_remove', `${tr('Descartado:', 'Dropped:', 'Jeté :')} ${target.name}`);
  };

  const handleSplitInventoryItem = (itemId: string) => {
    const camp = activeCampaignRef.current;
    if (!camp) return;
    const target = camp.player.inventory.find((i) => i.id === itemId);
    if (!target || target.quantity <= 1) return;
    const half = Math.floor(target.quantity / 2);
    const rem = target.quantity - half;
    const splitCopy: InventoryItem = {
      ...target,
      id: `${target.id}_split_${Date.now().toString(36)}`,
      quantity: half,
      equipped: false,
    };
    const idx = camp.player.inventory.findIndex((i) => i.id === itemId);
    const nextInventory = [...camp.player.inventory];
    nextInventory[idx] = { ...target, quantity: rem };
    nextInventory.splice(idx + 1, 0, splitCopy);
    persistActiveCampaign({
      ...camp,
      player: { ...camp.player, inventory: nextInventory },
    });
    pushToast('info', `${tr('Pilha dividida:', 'Stack split:', 'Pile divisée :')} ${target.name} (${rem} + ${half})`);
  };

  const handleUseItemCharge = (itemId: string) => {
    const camp = activeCampaignRef.current;
    if (!camp) return;
    const target = camp.player.inventory.find((i) => i.id === itemId);
    if (!target || typeof target.charges !== 'number' || target.charges <= 0) return;
    const nextCharges = target.charges - 1;
    const nextInventory = camp.player.inventory.map((i) =>
      i.id === itemId ? { ...i, charges: nextCharges } : i,
    );
    const sysEntry: StoryEntry = {
      id: `entry_charge_${Date.now()}`,
      role: 'system',
      turn: camp.turnCount,
      text: tr(
        `⚡ Você ativou 1 carga de ${target.name}${target.dndStats?.spellGranted ? ` (${target.dndStats.spellGranted})` : ''}. Restantes: ${nextCharges}/${target.maxCharges ?? target.charges}.`,
        `⚡ Activated 1 charge of ${target.name}${target.dndStats?.spellGranted ? ` (${target.dndStats.spellGranted})` : ''}. Remaining: ${nextCharges}/${target.maxCharges ?? target.charges}.`,
        `⚡ 1 charge activée sur ${target.name}${target.dndStats?.spellGranted ? ` (${target.dndStats.spellGranted})` : ''}. Restantes : ${nextCharges}/${target.maxCharges ?? target.charges}.`,
      ),
      timestamp: Date.now(),
    };
    persistActiveCampaign({
      ...camp,
      player: { ...camp.player, inventory: nextInventory },
      entries: [...camp.entries, sysEntry],
    });
    pushToast(
      'info',
      `${target.name}: ${nextCharges} ${tr('carga(s) restante(s)', 'charge(s) left', 'charge(s) restante(s)')}`,
    );
  };

  const handleTogglePartyMember = (npcId: string) => {
    const camp = activeCampaignRef.current;
    if (!camp) return;
    const target = camp.codex.npcs.find((n) => n.id === npcId);
    if (!target || target.status !== 'alive') return;

    const currentPartyCount = camp.codex.npcs.filter(
      (n) => n.inParty && n.status === 'alive',
    ).length;

    if (!target.inParty && currentPartyCount >= MAX_PARTY_SIZE) {
      pushToast(
        'error',
        tr(
          `Seu grupo já está cheio (${MAX_PARTY_SIZE}/${MAX_PARTY_SIZE}).`,
          `Your party is already full (${MAX_PARTY_SIZE}/${MAX_PARTY_SIZE}).`,
          `Votre groupe est déjà complet (${MAX_PARTY_SIZE}/${MAX_PARTY_SIZE}).`,
        ),
      );
      return;
    }

    const joining = !target.inParty;
    const nextNpcs = camp.codex.npcs.map((n) =>
      n.id === npcId ? { ...n, inParty: joining } : n,
    );

    persistActiveCampaign({
      ...camp,
      codex: {
        ...camp.codex,
        npcs: nextNpcs,
      },
    });

    const attrLabel =
      ATTRIBUTE_META[target.assistAttribute ?? 'wis'].short[settings.language];
    pushToast(
      'bond',
      joining
        ? tr(
            `${target.name} entrou no grupo! (Vantagem 2×d20 em ${attrLabel})`,
            `${target.name} joined the party! (Advantage 2×d20 on ${attrLabel})`,
            `${target.name} a rejoint le groupe ! (Avantage 2×d20 en ${attrLabel})`,
          )
        : tr(
            `${target.name} saiu do grupo.`,
            `${target.name} left the party.`,
            `${target.name} a quitté le groupe.`,
          ),
    );
  };

  const handleGenerateNpcPortrait = async (npcId: string) => {
    const camp = activeCampaignRef.current;
    if (!camp || generatingNpcPortraitId) return;
    const npc = camp.codex.npcs.find((n) => n.id === npcId);
    if (!npc) return;

    setGeneratingNpcPortraitId(npcId);
    try {
      const res = await requestNpcPortrait(camp.world, npc, settings, apiHealth);
      const latest = activeCampaignRef.current;
      if (latest && latest.id === camp.id) {
        persistActiveCampaign({
          ...latest,
          codex: {
            ...latest.codex,
            npcs: latest.codex.npcs.map((n) =>
              n.id === npcId ? { ...n, portraitUrl: res.dataUrl } : n,
            ),
          },
        });
        pushToast('npc', `${tr('Retrato gerado para', 'Portrait generated for', 'Portrait généré pour')} ${npc.name}`);
      }
    } catch (err) {
      pushToast(
        'error',
        err instanceof Error ? err.message : tr('Falha ao gerar retrato do NPC.', 'Failed to generate NPC portrait.', 'Échec de génération du portrait.'),
      );
    } finally {
      setGeneratingNpcPortraitId(null);
    }
  };

  const openRelationships = (npcId?: string) => {
    setRelationshipsFocusNpcId(npcId ?? null);
    setRelationshipsOpen(true);
  };

  const handleUpdateNpcProfile = (npcId: string, patch: Partial<NpcRecord>) => {
    const camp = activeCampaignRef.current;
    if (!camp) return;
    const target = camp.codex.npcs.find((n) => n.id === npcId);
    if (!target) return;

    const nextNpcs = camp.codex.npcs.map((n) => {
      if (n.id !== npcId) return n;
      const mergedAttrs = patch.attributes
        ? {
            ...(n.attributes ?? defaultNpcAttributes(n.assistAttribute ?? 'wis')),
            ...patch.attributes,
          }
        : n.attributes ?? defaultNpcAttributes(n.assistAttribute ?? 'wis');
      const nextLevel = Math.max(1, Math.min(MAX_LEVEL, Math.round(patch.level ?? n.level ?? 1)));
      const nextDraftNpc: NpcRecord = {
        ...n,
        ...patch,
        level: nextLevel,
        attributes: mergedAttrs,
      };
      const recalculated = recalculateNpcDerivedStats(
        nextDraftNpc,
        camp.ruleset,
        camp.difficulty,
      );
      return {
        ...recalculated,
        armorClass:
          typeof patch.armorClass === 'number'
            ? patch.armorClass
            : recalculated.armorClass,
      };
    });

    persistActiveCampaign({
      ...camp,
      interactionId: undefined,
      codex: {
        ...camp.codex,
        npcs: nextNpcs,
      },
    });
    pushToast(
      'bond',
      tr(
        `Ficha de ${target.name} salva e recalculada na memória da IA!`,
        `${target.name}’s sheet saved and recalculated in AI memory!`,
        `Fiche de ${target.name} enregistrée et recalculée dans l’IA !`,
      ),
    );
  };

  const handleSpendCompanionAttributePoint = (npcId: string, attr: AttributeId) => {
    const camp = activeCampaignRef.current;
    if (!camp) return;
    const target = camp.codex.npcs.find((n) => n.id === npcId);
    if (!target || (target.attributePoints ?? 0) <= 0) return;

    const baseAttrs = target.attributes ?? defaultNpcAttributes(target.assistAttribute ?? 'wis');
    if ((baseAttrs[attr] ?? 10) >= NATURAL_ATTRIBUTE_CAP) {
      pushToast('info', `${ATTRIBUTE_META[attr].full[settings.language]} ${tr('já atingiu o teto natural', 'already reached the natural cap', 'a déjà atteint le plafond naturel')} (${NATURAL_ATTRIBUTE_CAP}).`);
      return;
    }

    const updated = recalculateNpcDerivedStats(
      {
        ...target,
        attributes: {
          ...baseAttrs,
          [attr]: Math.min(NATURAL_ATTRIBUTE_CAP, (baseAttrs[attr] ?? 10) + 1),
        },
        attributePoints: Math.max(0, (target.attributePoints ?? 1) - 1),
      },
      camp.ruleset,
      camp.difficulty,
    );

    persistActiveCampaign({
      ...camp,
      codex: {
        ...camp.codex,
        npcs: camp.codex.npcs.map((n) => (n.id === npcId ? updated : n)),
      },
    });
    pushToast(
      'level',
      `${target.name}: +1 ${tr('em', 'in', 'en')} ${ATTRIBUTE_META[attr].full[settings.language]} (${updated.attributes?.[attr]})!`,
    );
  };

  const handleAwardManualCompanionXp = (npcId: string, amount: number) => {
    const camp = activeCampaignRef.current;
    if (!camp || amount <= 0) return;
    const res = awardCompanionsXp(camp.codex.npcs, amount, {
      ruleset: camp.ruleset,
      difficulty: camp.difficulty,
      targetNpcIds: [npcId],
    });
    persistActiveCampaign({
      ...camp,
      codex: { ...camp.codex, npcs: res.nextNpcs },
    });
    const npc = res.nextNpcs.find((n) => n.id === npcId);
    if (res.leveledUp.length > 0) {
      const u = res.leveledUp[0];
      pushToast(
        'level',
        `✨ ${u.name} ${tr('subiu para Nível', 'reached Level', 'passe Niveau')} ${u.newLevel}! (+${u.hpGain} ${tr('PV', 'HP', 'PV')}${u.asiGained > 0 ? ` · +${u.asiGained} ${tr('pts de Atributo', 'Ability pts', 'pts d’Attribut')}` : ''})`,
      );
    } else if (npc) {
      pushToast('xp', `${npc.name}: +${res.xpAwardedPerNpc} XP`);
    }
  };

  const handleSyncCompanionLevel = (npcId: string) => {
    const camp = activeCampaignRef.current;
    if (!camp) return;
    const target = camp.codex.npcs.find((n) => n.id === npcId);
    if (!target) return;
    const targetLv = Math.max(1, Math.min(MAX_LEVEL, camp.player.level));
    const oldLv = target.level ?? 1;
    let bonusPts = target.attributePoints ?? 0;
    if (targetLv > oldLv) {
      for (let lv = oldLv + 1; lv <= targetLv; lv++) {
        if ([4, 8, 12, 16, 19].includes(lv)) bonusPts += 2;
      }
    }
    const synced = recalculateNpcDerivedStats(
      {
        ...target,
        level: targetLv,
        xp: 0,
        attributePoints: bonusPts,
      },
      camp.ruleset,
      camp.difficulty,
    );
    persistActiveCampaign({
      ...camp,
      codex: {
        ...camp.codex,
        npcs: camp.codex.npcs.map((n) => (n.id === npcId ? synced : n)),
      },
    });
    pushToast(
      'level',
      tr(
        `${target.name} sincronizado para Nível ${targetLv} (${synced.maxVigor} PV · CA ${synced.armorClass})!`,
        `${target.name} synced to Level ${targetLv} (${synced.maxVigor} HP · AC ${synced.armorClass})!`,
        `${target.name} synchronisé au Niveau ${targetLv} (${synced.maxVigor} PV · CA ${synced.armorClass}) !`,
      ),
    );
  };

  const handleEquipItemToNpc = (npcId: string, itemId: string) => {
    const camp = activeCampaignRef.current;
    if (!camp) return;
    const npc = camp.codex.npcs.find((n) => n.id === npcId);
    const rawItem = camp.player.inventory.find((i) => i.id === itemId);
    if (!npc || !rawItem) return;

    const item = enrichItemDefaults(rawItem, camp.world.primaryTheme);
    const slot = item.equipSlot ?? 'utility';
    const currentGear = [...(npc.equippedItems ?? [])];
    const replaced = currentGear.find((g) => g.equipSlot === slot);

    const nextNpcGear: InventoryItem[] = [
      ...currentGear.filter((g) => g.equipSlot !== slot),
      { ...item, id: `${item.id}_npc_${Date.now().toString(36)}`, quantity: 1, equipped: true },
    ];

    let nextPlayerInv = camp.player.inventory
      .map((i) =>
        i.id === itemId
          ? {
              ...i,
              quantity: i.quantity - 1,
              equipped: i.quantity - 1 > 0 ? i.equipped : false,
            }
          : i,
      )
      .filter((i) => i.quantity > 0);

    if (replaced) {
      nextPlayerInv = [
        ...nextPlayerInv,
        { ...replaced, id: `ret_${Date.now().toString(36)}`, equipped: false, storage: 'carry' },
      ];
    }

    const updatedNpc = recalculateNpcDerivedStats(
      { ...npc, equippedItems: nextNpcGear },
      camp.ruleset,
      camp.difficulty,
    );
    const nextMaxVigor = computeMaxHpForRuleset(
      camp.ruleset,
      { ...camp.player, inventory: nextPlayerInv },
      camp.difficulty,
    );

    persistActiveCampaign({
      ...camp,
      player: {
        ...camp.player,
        inventory: nextPlayerInv,
        maxVigor: nextMaxVigor,
        vigor: Math.min(nextMaxVigor, camp.player.vigor),
      },
      codex: {
        ...camp.codex,
        npcs: camp.codex.npcs.map((n) => (n.id === npcId ? updatedNpc : n)),
      },
    });
    const transferredFromHero = Boolean(rawItem.equipped && rawItem.quantity <= 1);
    pushToast(
      'item_add',
      transferredFromHero
        ? tr(
            `${item.name} transferido de ${camp.player.name} para ${npc.name} (CA ${updatedNpc.armorClass} · Ataque +${updatedNpc.attackBonus})!`,
            `${item.name} transferred from ${camp.player.name} to ${npc.name} (AC ${updatedNpc.armorClass} · Attack +${updatedNpc.attackBonus})!`,
            `${item.name} transféré de ${camp.player.name} à ${npc.name} (CA ${updatedNpc.armorClass} · Attaque +${updatedNpc.attackBonus}) !`,
          )
        : tr(
            `${item.name} equipado em ${npc.name} (CA ${updatedNpc.armorClass} · Ataque +${updatedNpc.attackBonus})!`,
            `${item.name} equipped on ${npc.name} (AC ${updatedNpc.armorClass} · Attack +${updatedNpc.attackBonus})!`,
            `${item.name} équipé sur ${npc.name} (CA ${updatedNpc.armorClass} · Attaque +${updatedNpc.attackBonus}) !`,
          ),
    );
  };

  const handleUnequipItemFromNpc = (npcId: string, gearItemId: string) => {
    const camp = activeCampaignRef.current;
    if (!camp) return;
    const npc = camp.codex.npcs.find((n) => n.id === npcId);
    if (!npc) return;
    const gear = (npc.equippedItems ?? []).find((g) => g.id === gearItemId);
    if (!gear) return;

    const updatedNpc = recalculateNpcDerivedStats(
      {
        ...npc,
        equippedItems: (npc.equippedItems ?? []).filter((g) => g.id !== gearItemId),
      },
      camp.ruleset,
      camp.difficulty,
    );

    const existingStack = camp.player.inventory.find(
      (i) => i.name.toLowerCase() === gear.name.toLowerCase() && !i.equipped,
    );
    const nextPlayerInv = existingStack
      ? camp.player.inventory.map((i) =>
          i.id === existingStack.id ? { ...i, quantity: i.quantity + 1 } : i,
        )
      : [
          ...camp.player.inventory,
          { ...gear, id: `inv_${Date.now().toString(36)}`, quantity: 1, equipped: false, storage: 'carry' as const },
        ];

    persistActiveCampaign({
      ...camp,
      player: { ...camp.player, inventory: nextPlayerInv },
      codex: {
        ...camp.codex,
        npcs: camp.codex.npcs.map((n) => (n.id === npcId ? updatedNpc : n)),
      },
    });
    pushToast('item_add', tr(`${gear.name} devolvido de ${npc.name} à mochila.`, `${gear.name} returned from ${npc.name} to bag.`, `${gear.name} récupéré de ${npc.name} dans le sac.`));
  };

  const handleGiftItemToNpc = (npcId: string, itemId: string) => {
    const camp = activeCampaignRef.current;
    if (!camp) return;
    const npc = camp.codex.npcs.find((n) => n.id === npcId);
    const item = camp.player.inventory.find((i) => i.id === itemId);
    if (!npc || !item) return;

    const rarityGain: Record<string, number> = {
      common: 8,
      uncommon: 12,
      rare: 16,
      epic: 22,
      legendary: 30,
    };
    const itemLower = `${item.name} ${item.note ?? ''}`.toLowerCase();
    const matchedLike = (npc.likes ?? []).some((like) =>
      like
        .toLowerCase()
        .split(/\s+/)
        .some((w) => w.length >= 4 && itemLower.includes(w)),
    );
    const gain = (rarityGain[item.rarity ?? 'common'] ?? 8) + (matchedLike ? 6 : 0);

    const nextInventory = camp.player.inventory
      .map((i) => (i.id === itemId ? { ...i, quantity: i.quantity - 1 } : i))
      .filter((i) => i.quantity > 0);

    const nextAffinity = Math.min(100, (npc.affinity ?? 0) + gain);
    const nextRelationship =
      npc.relationship === 'romance' || npc.relationship === 'partner'
        ? npc.relationship
        : deriveRelationshipFromAffinity(nextAffinity, npc.relationship);

    const nextNpcs = camp.codex.npcs.map((n) =>
      n.id === npcId
        ? {
            ...n,
            affinity: nextAffinity,
            relationship: nextRelationship,
            stance: nextAffinity >= 15 ? ('ally' as const) : n.stance,
            currentMood: matchedLike
              ? tr('Encantada(o)', 'Delighted', 'Ravi(e)')
              : tr('Grata(o)', 'Grateful', 'Reconnaissant(e)'),
            bondMemories: [
              ...(n.bondMemories ?? []),
              {
                turn: camp.turnCount,
                text: tr(
                  `Presenteou com ${item.name}${matchedLike ? ' (adorou!)' : ''} (+${gain} afinidade).`,
                  `Gifted ${item.name}${matchedLike ? ' (loved it!)' : ''} (+${gain} affinity).`,
                  `A reçu ${item.name}${matchedLike ? ' (adoré !)' : ''} (+${gain} affinité).`,
                ),
                approved: true,
              },
            ].slice(-15),
          }
        : n,
    );

    const giftEntry: StoryEntry = {
      id: `entry_gift_${Date.now()}`,
      role: 'system',
      turn: camp.turnCount,
      text: tr(
        `Você presenteou ${npc.name} com ${item.name}. Afinidade +${gain}${matchedLike ? ' (Bônus de gosto pessoal!)' : ''}.`,
        `You gifted ${item.name} to ${npc.name}. Affinity +${gain}${matchedLike ? ' (Favorite match bonus!)' : ''}.`,
        `Vous avez offert ${item.name} à ${npc.name}. Affinité +${gain}${matchedLike ? ' (Bonus coup de cœur !)' : ''}.`,
      ),
      timestamp: Date.now(),
    };

    persistActiveCampaign({
      ...camp,
      interactionId: undefined,
      player: {
        ...camp.player,
        inventory: nextInventory,
      },
      codex: {
        ...camp.codex,
        npcs: nextNpcs,
      },
      entries: [...camp.entries, giftEntry],
    });
    pushToast(
      'bond',
      tr(
        `${npc.name} adorou ${item.name}! (+${gain} afinidade)`,
        `${npc.name} loved ${item.name}! (+${gain} affinity)`,
        `${npc.name} a apprécié ${item.name} ! (+${gain} affinité)`,
      ),
    );
  };

  const handleSpendQualityTime = (npc: NpcRecord) => {
    const rom = inferEffectiveRomanceStatus(npc);
    const isRomantic = rom !== 'none' && rom !== 'broken';
    const actionPrompt = isRomantic
      ? `Passar um momento especial a sós com ${npc.name}, conversando com carinho, ouvindo seus pensamentos e fortalecendo nosso relacionamento.`
      : `Passar um tempo conversando em particular com ${npc.name} para conhecer melhor sua história, habilidades e fortalecer nosso vínculo.`;
    void handleSendAction(
      actionPrompt,
      'diplomatic',
      'safe',
      false,
      false,
      'cha',
    );
  };

  const handleBondInteraction = (
    npcId: string,
    kind: CampInteractionKind,
    options?: { narrate?: boolean },
  ) => {
    const camp = activeCampaignRef.current;
    if (!camp) return;
    const npc = camp.codex.npcs.find((n) => n.id === npcId);
    if (!npc) return;

    const narrate = options?.narrate ?? true;
    const arc = resolveCompanionPersonalArc(npc, camp.world.primaryTheme, settings.language);
    const prevRank = computeBondRank(npc);
    const prevAff = npc.affinity ?? 0;

    if (kind === 'spar_train') {
      const nextAff = Math.min(100, prevAff + 5);
      const xpRes = awardCompanionsXp(camp.codex.npcs, 120, {
        ruleset: camp.ruleset,
        difficulty: camp.difficulty,
        targetNpcIds: [npcId],
      });
      const updatedNpcs = xpRes.nextNpcs.map((n) => {
        if (n.id !== npcId) return n;
        const draft: NpcRecord = {
          ...n,
          affinity: nextAff,
          wantsCampTalk: false,
          lastCampTalkTurn: camp.turnCount,
          bondMemories: [
            {
              turn: camp.turnCount,
              text: tr(
                'Treinou em dupla com você (+120 XP, +5 afinidade).',
                'Trained together with you (+120 XP, +5 affinity).',
                'S’est entraîné(e) avec vous (+120 XP, +5 affinité).',
              ),
              approved: true,
            },
            ...(n.bondMemories ?? []),
          ].slice(0, 15),
        };
        return { ...draft, bondRank: computeBondRank(draft) };
      });
      persistActiveCampaign({
        ...camp,
        codex: { ...camp.codex, npcs: updatedNpcs },
      });
      if (xpRes.leveledUp.length > 0) {
        const u = xpRes.leveledUp[0];
        pushToast('level', `✨ ${u.name} ${tr('subiu para Nível', 'reached Level', 'passe Niveau')} ${u.newLevel}! (+${u.hpGain} ${tr('PV', 'HP', 'PV')})`);
      } else {
        pushToast('bond', `${npc.name}: ${tr('Treino em dupla', 'Sparring', 'Entraînement')} (+${xpRes.xpAwardedPerNpc} XP · +5 ${tr('Afinidade', 'Affinity', 'Affinité')})`);
      }
      return;
    }

    let affGain = 6;
    let nextRomance = npc.romanceStatus;
    let nextArc = { ...arc };
    let nextQuests = camp.player.quests;
    let memoryText = 'Conversou junto à fogueira sobre o passado e objetivos.';
    let chatPrompt = `Sentar-se à fogueira com ${npc.name} em particular para ouvir sua história e fortalecer a confiança mútua.`;

    if (kind === 'campfire_talk') {
      affGain = 6;
      if (nextArc.stage === 'locked') {
        nextArc.stage = 'secret_known';
      }
      memoryText = `Conversa de fogueira (+6 afinidade). Segredo percebido: ${nextArc.secretHint}`;
      chatPrompt = `Conversar em particular com ${npc.name} à beira da fogueira, abrindo espaço para confidências sobre ${nextArc.secretHint}`;
    } else if (kind === 'resolve_tension') {
      affGain = 10;
      memoryText = 'Conversa franca que dissipou atritos antigos (+10 afinidade).';
      chatPrompt = `Chamar ${npc.name} para uma conversa franca e respeitosa para resolver desentendimentos e reconstruir a confiança no grupo.`;
    } else if (kind === 'loyalty_request') {
      affGain = 5;
      if (nextArc.stage === 'locked' || nextArc.stage === 'secret_known') {
        const qId = nextArc.questId ?? `quest_bond_${npc.id}_${Date.now().toString(36)}`;
        const qTitle = nextArc.questTitle ?? `Lealdade (${npc.name}): ${nextArc.title}`;
        nextArc = { ...nextArc, stage: 'quest_active', questId: qId, questTitle: qTitle };
        if (!nextQuests.some((q) => q.id === qId || q.title === qTitle)) {
          nextQuests = [
            {
              id: qId,
              title: qTitle,
              description: `${nextArc.secretHint} Ajude ${npc.name} a resolver esta questão pessoal.`,
              status: 'active',
            },
            ...nextQuests,
          ];
        }
      }
      memoryText = `Você se comprometeu com a Missão de Lealdade: "${nextArc.title}".`;
      chatPrompt = `Procurar ${npc.name} para tratar do seu assunto pendente ("${nextArc.title}"): ${nextArc.secretHint}`;
    } else if (kind === 'romance_advance') {
      affGain = 8;
      const curRom = inferEffectiveRomanceStatus(npc);
      nextRomance =
        curRom === 'none' || curRom === 'broken'
          ? 'flirt'
          : curRom === 'flirt'
            ? 'dating'
            : curRom;
      memoryText = `Momento romântico compartilhado (${ROMANCE_STATUS_META[nextRomance].label}).`;
      chatPrompt = `Compartilhar um momento íntimo e afetuoso a sós com ${npc.name}, expressando sentimentos verdadeiros (${ROMANCE_STATUS_META[nextRomance].label}).`;
    }

    const nextAff = Math.min(100, prevAff + affGain);
    const updatedNpcs = camp.codex.npcs.map((n) => {
      if (n.id !== npcId) return n;
      const draft: NpcRecord = {
        ...n,
        affinity: nextAff,
        romanceStatus: nextRomance ?? n.romanceStatus,
        relationship:
          nextRomance === 'dating'
            ? ('romance' as const)
            : nextRomance === 'exclusive' || nextRomance === 'open'
              ? ('partner' as const)
              : n.relationship,
        personalArc: nextArc,
        wantsCampTalk: false,
        lastCampTalkTurn: camp.turnCount,
        bondMemories: [
          { turn: camp.turnCount, text: memoryText, approved: true },
          ...(n.bondMemories ?? []),
        ].slice(0, 15),
      };
      return { ...draft, bondRank: computeBondRank(draft) };
    });

    const updatedNpc = updatedNpcs.find((n) => n.id === npcId);
    const nextRank = updatedNpc ? computeBondRank(updatedNpc) : prevRank;

    persistActiveCampaign({
      ...camp,
      interactionId: undefined,
      player: { ...camp.player, quests: nextQuests },
      codex: { ...camp.codex, npcs: updatedNpcs },
    });

    pushToast(
      'bond',
      `${npc.name}: ${getCampInteractionText(kind, settings.language).short} (+${affGain} ${tr('afinidade', 'affinity', 'affinité')}${nextRank > prevRank ? ` · Rank ${nextRank}!` : ''})`,
    );

    if (narrate) {
      void handleSendAction(chatPrompt, 'diplomatic', 'safe', false, false, 'cha');
    }
  };

  const handleSetRomanceStatus = (npcId: string, nextStatus: RomanceStatus) => {
    const camp = activeCampaignRef.current;
    if (!camp) return;
    const npc = camp.codex.npcs.find((n) => n.id === npcId);
    if (!npc) return;

    const existingExclusive =
      nextStatus === 'exclusive'
        ? camp.codex.npcs.find(
            (n) =>
              n.id !== npcId &&
              n.status === 'alive' &&
              inferEffectiveRomanceStatus(n) === 'exclusive',
          )
        : undefined;

    const nextNpcs = camp.codex.npcs.map((n) => {
      if (n.id === npcId) {
        const nextRel =
          nextStatus === 'exclusive' || nextStatus === 'open'
            ? ('partner' as const)
            : nextStatus === 'dating' || nextStatus === 'flirt'
              ? ('romance' as const)
              : deriveRelationshipFromAffinity(n.affinity ?? 0);
        const draft: NpcRecord = {
          ...n,
          romanceStatus: nextStatus,
          relationship: nextRel,
          bondMemories: [
            {
              turn: camp.turnCount,
              text: `${tr('Status afetivo alterado para:', 'Relationship status set to:', 'Statut affectif défini sur :')} ${getRomanceText(nextStatus, settings.language).label}.`,
              approved: nextStatus !== 'broken',
            },
            ...(n.bondMemories ?? []),
          ].slice(0, 15),
        };
        return { ...draft, bondRank: computeBondRank(draft) };
      }
      if (existingExclusive && n.id === existingExclusive.id) {
        const jealousyAff = Math.max(-100, (n.affinity ?? 0) - 18);
        return {
          ...n,
          romanceStatus: 'broken' as const,
          relationship: 'rival' as const,
          affinity: jealousyAff,
          wantsCampTalk: true,
          bondMemories: [
            {
              turn: camp.turnCount,
              text: tr(
                `Soube do seu compromisso exclusivo com ${npc.name} (−18 afinidade).`,
                `Learned of your exclusive commitment to ${npc.name} (−18 affinity).`,
                `A appris votre engagement exclusif avec ${npc.name} (−18 affinité).`,
              ),
              approved: false,
            },
            ...(n.bondMemories ?? []),
          ].slice(0, 15),
        };
      }
      return n;
    });

    persistActiveCampaign({
      ...camp,
      codex: { ...camp.codex, npcs: nextNpcs },
    });
    const romLabel = getRomanceText(nextStatus, settings.language).label;
    if (existingExclusive) {
      pushToast(
        'crisis',
        `${npc.name}: ${romLabel} · ${existingExclusive.name} ${tr('reagiu com ciúmes (−18 afinidade)!', 'reacted with jealousy (−18 affinity)!', 'a réagi avec jalousie (−18 affinité) !')}`,
      );
    } else {
      pushToast('bond', `${npc.name}: ${romLabel}`);
    }
  };

  const handleAdvancePersonalArc = (npcId: string) => {
    const camp = activeCampaignRef.current;
    if (!camp) return;
    const npc = camp.codex.npcs.find((n) => n.id === npcId);
    if (!npc) return;

    const arc = resolveCompanionPersonalArc(npc, camp.world.primaryTheme, settings.language);
    if (arc.stage === 'locked' || arc.stage === 'secret_known') {
      handleBondInteraction(npcId, 'loyalty_request', { narrate: false });
      return;
    }
    if (arc.stage === 'quest_active') {
      const completedArc = {
        ...arc,
        stage: 'completed' as const,
        completedTurn: camp.turnCount,
      };
      const nextAff = Math.min(100, (npc.affinity ?? 0) + 15);
      const rewardTrait = arc.rewardTrait ?? `Elo de ${npc.name}`;
      const xpRes = awardCompanionsXp(camp.codex.npcs, 200, {
        ruleset: camp.ruleset,
        difficulty: camp.difficulty,
        targetNpcIds: [npcId],
      });
      const updatedNpcs = xpRes.nextNpcs.map((n) => {
        if (n.id !== npcId) return n;
        const traits = Array.from(new Set([...(n.traits ?? []), rewardTrait]));
        const draft: NpcRecord = {
          ...n,
          affinity: nextAff,
          personalArc: completedArc,
          traits,
          wantsCampTalk: false,
          bondMemories: [
            {
              turn: camp.turnCount,
              text: `Arco Pessoal concluído: "${arc.title}"! (+15 afinidade, traço "${rewardTrait}")`,
              approved: true,
            },
            ...(n.bondMemories ?? []),
          ].slice(0, 15),
        };
        return { ...draft, bondRank: computeBondRank(draft) };
      });
      const nextQuests = camp.player.quests.map((q) =>
        (arc.questId && q.id === arc.questId) || (arc.questTitle && q.title === arc.questTitle)
          ? { ...q, status: 'completed' as const }
          : q,
      );
      const finalizedNpc = updatedNpcs.find((n) => n.id === npcId);
      const rank = finalizedNpc ? computeBondRank(finalizedNpc) : 4;
      persistActiveCampaign({
        ...camp,
        player: { ...camp.player, quests: nextQuests },
        codex: { ...camp.codex, npcs: updatedNpcs },
      });
      pushToast(
        'quest',
        `🏆 ${tr('Arco de', 'Arc complete:', 'Arc de')} ${npc.name} ${tr('concluído!', 'done!', 'terminé !')} Rank ${rank} (${getBondRankText(rank, settings.language).title}) · +15 ${tr('Afinidade', 'Affinity', 'Affinité')}`,
      );
    }
  };

  const handleFetchRumors = async () => {
    const camp = activeCampaignRef.current;
    if (!camp || isFetchingRumors) return;
    setIsFetchingRumors(true);
    try {
      const res = await requestWorldRumors(camp, settings, apiHealth);
      const latest = activeCampaignRef.current;
      if (!latest || latest.id !== camp.id) return;
      const clock = latest.worldClock;
      const dayGenerated = clock?.day ?? 1;
      const timeGenerated = formatClockTime(clock?.hour ?? 8, clock?.minute ?? 30);
      const freshItems: WorldRumorItem[] = res.items.map((item, idx) => ({
        id: `rumor_${Date.now()}_${idx}`,
        headline: item.headline,
        source: item.source,
        body: item.body,
        locationHint: item.locationHint,
        urgency: item.urgency,
        hookAction: item.hookAction,
        questTitle: item.questTitle,
        dayGenerated,
        timeGenerated,
        investigated: false,
      }));
      persistActiveCampaign({
        ...latest,
        rumors: [...freshItems, ...(latest.rumors ?? [])].slice(0, 12),
      });
      pushToast('info', `${freshItems.length} ${tr('novos boletins captados em', 'new bulletins picked up on', 'nouveaux bulletins captés sur')} ${res.channelName}!`);
    } catch (err) {
      pushToast(
        'error',
        err instanceof Error ? err.message : tr('Falha ao captar boletins do mundo.', 'Failed to catch world bulletins.', 'Échec de réception des bulletins.'),
      );
    } finally {
      setIsFetchingRumors(false);
    }
  };

  const handleTrackRumorQuest = (rumor: WorldRumorItem) => {
    const camp = activeCampaignRef.current;
    if (!camp) return;
    const title = rumor.questTitle || rumor.headline;
    const exists = camp.player.quests.some(
      (q) => q.title.toLowerCase() === title.toLowerCase(),
    );
    if (exists) return;

    persistActiveCampaign({
      ...camp,
      interactionId: undefined,
      player: {
        ...camp.player,
        quests: [
          ...camp.player.quests,
          {
            id: `quest_rumor_${Date.now()}`,
            title,
            description: `${rumor.body}${rumor.locationHint ? ` (Local: ${rumor.locationHint})` : ''}`,
            status: 'active',
            primary: false,
          },
        ],
      },
    });
    pushToast('quest', `${tr('Missão adicionada:', 'Quest added:', 'Quête ajoutée :')} ${title}`);
  };

  const handleInvestigateRumor = (rumor: WorldRumorItem) => {
    const camp = activeCampaignRef.current;
    if (!camp) return;
    const title = rumor.questTitle || rumor.headline;
    const exists = camp.player.quests.some(
      (q) => q.title.toLowerCase() === title.toLowerCase(),
    );
    const nextQuests = exists
      ? camp.player.quests
      : [
          ...camp.player.quests,
          {
            id: `quest_rumor_${Date.now()}`,
            title,
            description: `${rumor.body}${rumor.locationHint ? ` (Local: ${rumor.locationHint})` : ''}`,
            status: 'active' as const,
            primary: false,
          },
        ];

    const updated: Campaign = {
      ...camp,
      interactionId: undefined,
      player: {
        ...camp.player,
        quests: nextQuests,
      },
      rumors: (camp.rumors ?? []).map((r) =>
        r.id === rumor.id ? { ...r, investigated: true } : r,
      ),
    };
    persistActiveCampaign(updated);
    void handleSendAction(
      rumor.hookAction,
      'investigate',
      'low',
      false,
      false,
      'wis',
    );
  };

  const handleExecuteCraft = async (request: CraftRequest) => {
    const camp = activeCampaignRef.current;
    if (!camp || isCrafting) return;
    setIsCrafting(true);
    try {
      const res = await requestCraftUpgrade(camp, request, settings, apiHealth);
      const latest = activeCampaignRef.current;
      if (!latest || latest.id !== camp.id) return;

      const stronghold =
        latest.stronghold ??
        defaultStrongholdForTheme(
          latest.world.primaryTheme,
          latest.currentLocation,
          latest.language,
        );
      const currentSupplies =
        stronghold.supplies ?? defaultBaseSuppliesForTheme(latest.world.primaryTheme);
      const nextMaterials = Math.max(
        0,
        currentSupplies.materials - Math.max(0, request.materialsSpent),
      );

      let nextInventory = [...latest.player.inventory];
      if (request.secondaryItemId) {
        nextInventory = nextInventory
          .map((item) =>
            item.id === request.secondaryItemId
              ? { ...item, quantity: item.quantity - 1 }
              : item,
          )
          .filter((item) => item.quantity > 0);
      }

      let nextVehicles = [...(stronghold.vehicles ?? [])];
      if (request.targetKind === 'item' && res.upgradedItem) {
        nextInventory = nextInventory.map((item) =>
          item.id === request.targetId
            ? {
                ...item,
                name: res.upgradedItem!.name,
                category: res.upgradedItem!.category,
                rarity: res.upgradedItem!.rarity,
                note: res.upgradedItem!.note,
                equipSlot: res.upgradedItem!.equipSlot ?? item.equipSlot,
                bonuses: res.upgradedItem!.bonuses ?? item.bonuses,
              }
            : item,
        );
      } else if (request.targetKind === 'vehicle' && res.upgradedVehicle) {
        nextVehicles = nextVehicles.map((veh) =>
          veh.id === request.targetId
            ? {
                ...veh,
                name: res.upgradedVehicle!.name,
                kind: res.upgradedVehicle!.kind,
                condition: Math.min(100, veh.condition + res.upgradedVehicle!.conditionGain),
                fuel: Math.min(100, veh.fuel + res.upgradedVehicle!.fuelGain),
                note: res.upgradedVehicle!.note,
              }
            : veh,
        );
      }

      const { nextPlayer: craftedPlayer } = applyStateChanges(
        {
          ...latest.player,
          inventory: nextInventory,
        },
        { xpGain: res.xpGain },
        latest.turnCount,
        { ruleset: latest.ruleset, difficulty: latest.difficulty, lang: settings.language },
      );
      const nextMaxVigor = computeMaxHpForRuleset(latest.ruleset, craftedPlayer);

      const craftEntry: StoryEntry = {
        id: `entry_craft_${Date.now()}`,
        role: 'system',
        turn: latest.turnCount,
        text: `${tr('Bancada:', 'Workbench:', 'Établi :')} ${res.narrativeLog}`,
        timestamp: Date.now(),
      };

      persistActiveCampaign({
        ...latest,
        interactionId: undefined,
        player: {
          ...craftedPlayer,
          maxVigor: nextMaxVigor,
          vigor: Math.min(nextMaxVigor, craftedPlayer.vigor),
        },
        stronghold: {
          ...stronghold,
          supplies: {
            ...currentSupplies,
            materials: nextMaterials,
          },
          vehicles: nextVehicles,
        },
        entries: [...latest.entries, craftEntry],
      });

      setLastCraftResult(res);
      pushToast(
        'base',
        res.upgradedVehicle
          ? `${tr('Veículo modificado:', 'Vehicle upgraded:', 'Véhicule amélioré :')} ${res.upgradedVehicle.name} (+${res.xpGain} XP)`
          : `${tr('Item aprimorado:', 'Item upgraded:', 'Objet amélioré :')} ${res.upgradedItem?.name ?? tr('Equipamento', 'Gear', 'Équipement')} (+${res.xpGain} XP)`,
      );
    } catch (err) {
      pushToast(
        'error',
        err instanceof Error ? err.message : tr('Falha ao processar projeto na bancada.', 'Failed to craft project at workbench.', 'Échec de l’artisanat à l’établi.'),
      );
    } finally {
      setIsCrafting(false);
    }
  };

  const handleBuildStrongholdUpgrade = (upgradeId: string) => {
    const camp = activeCampaignRef.current;
    if (!camp) return;
    const bp = STRONGHOLD_UPGRADE_CATALOG.find((u) => u.id === upgradeId);
    if (!bp) return;

    const stronghold =
      camp.stronghold ??
      defaultStrongholdForTheme(
        camp.world.primaryTheme,
        camp.currentLocation,
        camp.language,
      );

    if (stronghold.upgrades.some((u) => u.id === bp.id)) return;
    const currentAmount = camp.player.currency?.amount ?? 0;
    if (currentAmount < bp.cost) {
      pushToast('error', `${tr('Recursos insuficientes', 'Insufficient resources', 'Ressources insuffisantes')} (${bp.cost} ${camp.player.currency?.label ?? tr('Ouro', 'Gold', 'Or')}).`);
      return;
    }

    const lang = settings.language;
    const builtUpgrade = {
      id: bp.id,
      name: bp.name[lang],
      description: bp.description[lang],
      bonus: bp.bonusLabel[lang],
      builtTurn: camp.turnCount,
    };

    const nextStronghold = {
      ...stronghold,
      defense: Math.min(100, normalizeDefensePct(stronghold) + bp.defenseGain),
      upgrades: [...stronghold.upgrades, builtUpgrade],
    };

    const systemEntry: StoryEntry = {
      id: `entry_base_${Date.now()}`,
      role: 'system',
      turn: camp.turnCount,
      text: tr(
        `Refúgio fortalecido: ${builtUpgrade.name} instalado (${builtUpgrade.bonus}).`,
        `Base fortified: ${builtUpgrade.name} built (${builtUpgrade.bonus}).`,
        `Refuge fortifié : ${builtUpgrade.name} installé (${builtUpgrade.bonus}).`,
      ),
      timestamp: Date.now(),
    };

    persistActiveCampaign({
      ...camp,
      stronghold: nextStronghold,
      player: {
        ...camp.player,
        currency: {
          ...camp.player.currency,
          amount: Math.max(0, currentAmount - bp.cost),
        },
      },
      entries: [...camp.entries, systemEntry],
    });
    pushToast('base', `${tr('Construído no Refúgio:', 'Built at Base:', 'Construit au Refuge :')} ${builtUpgrade.name}`);
  };

  const handleAssignBaseStation = (role: BaseStationRole, npcId: string | null) => {
    const camp = activeCampaignRef.current;
    if (!camp) return;
    const stronghold =
      camp.stronghold ??
      defaultStrongholdForTheme(
        camp.world.primaryTheme,
        camp.currentLocation,
        camp.language,
      );
    const nextAssignments: Partial<Record<BaseStationRole, string>> = {
      ...(stronghold.stationAssignments ?? {}),
    };
    if (npcId) {
      for (const k of Object.keys(nextAssignments) as BaseStationRole[]) {
        if (nextAssignments[k] === npcId) delete nextAssignments[k];
      }
      nextAssignments[role] = npcId;
    } else {
      delete nextAssignments[role];
    }

    persistActiveCampaign({
      ...camp,
      stronghold: {
        ...stronghold,
        defense: normalizeDefensePct(stronghold),
        stationAssignments: nextAssignments,
      },
    });
    const npc = npcId ? camp.codex.npcs.find((n) => n.id === npcId) : null;
    const stMeta = getBaseStationMeta(role, settings.language);
    pushToast(
      'base',
      npc
        ? `${npc.name} → ${stMeta.label}`
        : `${stMeta.label}: ${tr('Posto liberado', 'Station cleared', 'Poste libéré')}`,
    );
  };

  const handleReinforceBase = () => {
    const camp = activeCampaignRef.current;
    if (!camp) return;
    const stronghold =
      camp.stronghold ??
      defaultStrongholdForTheme(
        camp.world.primaryTheme,
        camp.currentLocation,
        camp.language,
      );
    const res = reinforceBasePerimeter(
      stronghold,
      camp.world.primaryTheme,
      settings.language,
    );
    if (!res.ok) {
      pushToast('error', res.message);
      return;
    }
    persistActiveCampaign({
      ...camp,
      stronghold: res.nextStronghold,
    });
    pushToast('base', res.message);
  };

  /* ============================================================================
   * MYTHOS 9.0 — Organization / Guild / Mercenaries / Squads Handlers
   * ============================================================================ */

  const handleFoundOrganization = (payload: {
    name: string;
    motto: string;
    archetype: OrganizationArchetype;
    founderNpcIds: string[];
  }) => {
    const camp = activeCampaignRef.current;
    if (!camp) return;

    const currentDay = camp.worldClock?.day ?? 1;
    const starterOps = createStarterOperationsForCampaign(camp, settings.language);
    const starterRecruits = createStarterRecruitsForCampaign(camp, settings.language);
    const initialMorale = payload.archetype === 'community' ? 80 : 70;

    const newOrg: OrganizationState = {
      name: payload.name,
      motto: payload.motto,
      archetype: payload.archetype,
      foundedTurn: camp.turnCount,
      renown: 20,
      tier: 1,
      morale: initialMorale,
      heat: 8,
      policies: {
        rations: 'standard',
        conduct: 'pragmatic',
        recruitment: payload.archetype === 'mercenary' ? 'contract' : 'selective',
      },
      outposts: [],
      operations: starterOps,
      recruitPool: starterRecruits,
      lastUpkeepDay: currentDay,
      historyLog: [
        {
          id: `org_found_${Date.now()}`,
          day: currentDay,
          turn: camp.turnCount,
          kind: 'founded',
          text: `${payload.name} foi fundada (${payload.founderNpcIds.length} fundadores).`,
        },
      ],
    };

    const founderSet = new Set(payload.founderNpcIds);
    const nextNpcs = camp.codex.npcs.map((n) => {
      if (!founderSet.has(n.id)) return n;
      const autoDiv: OrgDivisionId =
        n.assistAttribute === 'str' || n.assistAttribute === 'con'
          ? 'security'
          : n.assistAttribute === 'int'
            ? 'logistics'
            : n.assistAttribute === 'cha'
              ? 'diplomacy'
              : 'intel';
      return {
        ...n,
        orgMember: true,
        orgRank: (n.inParty ? 'lieutenant' : 'member') as NpcRecord['orgRank'],
        orgDivision: autoDiv,
        orgDuty: (n.inParty ? 'in_party' : 'available') as NpcRecord['orgDuty'],
        dailyWage: n.dailyWage ?? 0,
      };
    });

    const sysEntry: StoryEntry = {
      id: `entry_org_found_${Date.now()}`,
      role: 'system',
      turn: camp.turnCount,
      text: `👑 ${tr('Organização fundada:', 'Organization founded:', 'Organisation fondée :')} ${payload.name} — “${payload.motto}”.`,
      timestamp: Date.now(),
    };

    persistActiveCampaign({
      ...camp,
      interactionId: undefined,
      organization: newOrg,
      codex: {
        ...camp.codex,
        npcs: nextNpcs,
        canonFacts: [
          ...camp.codex.canonFacts,
          {
            id: `fact_org_${Date.now()}`,
            text: tr(
              `${camp.player.name} fundou a organização "${payload.name}" (${payload.motto}).`,
              `${camp.player.name} founded "${payload.name}" (${payload.motto}).`,
              `${camp.player.name} a fondé « ${payload.name} » (${payload.motto}).`,
            ),
            turn: camp.turnCount,
            pinned: true,
          },
        ],
      },
      entries: [...camp.entries, sysEntry],
    });
    pushToast('faction', `${tr('Organização fundada:', 'Organization founded:', 'Organisation fondée :')} ${payload.name}!`);
  };

  const handleUpdateOrgPolicies = (patch: Partial<OrgPolicies>) => {
    const camp = activeCampaignRef.current;
    if (!camp?.organization) return;
    persistActiveCampaign({
      ...camp,
      interactionId: undefined,
      organization: {
        ...camp.organization,
        policies: { ...camp.organization.policies, ...patch },
      },
    });
    pushToast('info', tr('Leis internas da organização atualizadas.', 'Organization policies updated.', 'Lois internes mises à jour.'));
  };

  const handleAssignOrgDivision = (npcId: string, division: OrgDivisionId) => {
    const camp = activeCampaignRef.current;
    if (!camp?.organization) return;
    const target = camp.codex.npcs.find((n) => n.id === npcId);
    if (!target) return;

    persistActiveCampaign({
      ...camp,
      codex: {
        ...camp.codex,
        npcs: camp.codex.npcs.map((n) =>
          n.id === npcId ? { ...n, orgDivision: division } : n,
        ),
      },
    });
    pushToast('info', `${target.name} ${tr('alocado(a) em', 'assigned to', 'affecté(e) à')} ${getOrgDivisionText(division, settings.language).short}.`);
  };

  const handlePromoteDemoteMember = (
    npcId: string,
    direction: 'promote' | 'demote',
  ) => {
    const camp = activeCampaignRef.current;
    if (!camp?.organization) return;
    const target = camp.codex.npcs.find((n) => n.id === npcId);
    if (!target) return;

    const currentRank = target.orgRank ?? 'member';
    const nextRank =
      direction === 'promote'
        ? promoteOrgRank(currentRank)
        : demoteOrgRank(currentRank);
    if (!nextRank) {
      pushToast(
        'info',
        direction === 'promote'
          ? `${target.name} ${tr('já ocupa a patente máxima disponível para oficiais.', 'already holds the highest officer rank.', 'occupe déjà le plus haut grade d’officier.')}`
          : `${target.name} ${tr('já está na patente inicial.', 'is already at the entry rank.', 'est déjà au grade initial.')}`,
      );
      return;
    }

    const prevMult = ORG_RANK_META[currentRank]?.wageMult ?? 1;
    const nextMult = ORG_RANK_META[nextRank]?.wageMult ?? 1;
    const nextWage =
      (target.dailyWage ?? 0) > 0
        ? Math.max(5, Math.round(((target.dailyWage ?? 0) / Math.max(0.5, prevMult)) * nextMult))
        : 0;
    const affDelta = direction === 'promote' ? 5 : -4;
    const nextAff = Math.max(-100, Math.min(100, (target.affinity ?? 0) + affDelta));
    const rankTitle = getEffectiveRankTitle(camp.organization, nextRank, undefined, settings.language);

    persistActiveCampaign({
      ...camp,
      codex: {
        ...camp.codex,
        npcs: camp.codex.npcs.map((n) =>
          n.id === npcId
            ? {
                ...n,
                orgRank: nextRank,
                dailyWage: nextWage,
                affinity: nextAff,
                relationship:
                  n.relationship === 'romance' || n.relationship === 'partner'
                    ? n.relationship
                    : deriveRelationshipFromAffinity(nextAff, n.relationship),
              }
            : n,
        ),
      },
      organization: {
        ...camp.organization,
        historyLog: [
          {
            id: `org_hier_${Date.now()}`,
            day: camp.worldClock?.day ?? 1,
            turn: camp.turnCount,
            kind: 'hierarchy' as const,
            text: `${target.name} ${
              direction === 'promote'
                ? tr('promovido(a) para', 'promoted to', 'promu(e)')
                : tr('rebaixado(a) para', 'demoted to', 'rétrogradé(e)')
            } ${rankTitle}.`,
          },
          ...camp.organization.historyLog,
        ].slice(0, 24),
      },
    });
    pushToast(
      direction === 'promote' ? 'level' : 'info',
      `${target.name} → ${rankTitle}${direction === 'promote' ? ` (+5 ${tr('Afinidade', 'Affinity', 'Affinité')})` : ''}`,
    );
  };

  const handleUpdateOrgHierarchy = (patch: Partial<OrgHierarchyConfig>) => {
    const camp = activeCampaignRef.current;
    if (!camp?.organization) return;
    const prevHier = camp.organization.hierarchy ?? { structure: 'pyramidal' as const };
    const nextHierarchy: OrgHierarchyConfig = {
      ...prevHier,
      ...patch,
      rankTitles: patch.rankTitles
        ? { ...(prevHier.rankTitles ?? {}), ...patch.rankTitles }
        : prevHier.rankTitles,
      divisionLeaders: patch.divisionLeaders
        ? { ...(prevHier.divisionLeaders ?? {}), ...patch.divisionLeaders }
        : prevHier.divisionLeaders,
    };
    persistActiveCampaign({
      ...camp,
      organization: {
        ...camp.organization,
        hierarchy: nextHierarchy,
        historyLog: [
          {
            id: `org_hier_cfg_${Date.now()}`,
            day: camp.worldClock?.day ?? 1,
            turn: camp.turnCount,
            kind: 'hierarchy' as const,
            text: `Hierarquia de ${camp.organization.name} atualizada.`,
          },
          ...camp.organization.historyLog,
        ].slice(0, 24),
      },
    });
    pushToast('info', tr('Hierarquia da organização atualizada!', 'Organization hierarchy updated!', 'Hiérarchie de l’organisation mise à jour !'));
  };

  const handleInviteNpcToOrg = (npcId: string, division: OrgDivisionId) => {
    const camp = activeCampaignRef.current;
    if (!camp?.organization) return;
    const target = camp.codex.npcs.find((n) => n.id === npcId);
    if (!target) return;

    persistActiveCampaign({
      ...camp,
      interactionId: undefined,
      codex: {
        ...camp.codex,
        npcs: camp.codex.npcs.map((n) =>
          n.id === npcId
            ? {
                ...n,
                orgMember: true,
                orgRank: n.inParty ? ('lieutenant' as const) : ('member' as const),
                orgDivision: division,
                orgDuty: n.inParty ? ('in_party' as const) : ('available' as const),
                dailyWage: n.dailyWage ?? 0,
              }
            : n,
        ),
      },
      organization: {
        ...camp.organization,
        historyLog: [
          {
            id: `org_inv_${Date.now()}`,
            day: camp.worldClock?.day ?? 1,
            turn: camp.turnCount,
            kind: 'recruit' as const,
            text: `${target.name} ${tr('juntou-se à organização', 'joined the organization', 'a rejoint l’organisation')} (${getOrgDivisionText(division, settings.language).short}).`,
          },
          ...camp.organization.historyLog,
        ].slice(0, 24),
      },
    });
    pushToast('npc', `${target.name} ${tr('entrou para', 'joined', 'a rejoint')} ${camp.organization.name}!`);
  };

  const handleDismissOrgMember = (npcId: string) => {
    const camp = activeCampaignRef.current;
    if (!camp?.organization) return;
    const target = camp.codex.npcs.find((n) => n.id === npcId);
    if (!target) return;

    persistActiveCampaign({
      ...camp,
      codex: {
        ...camp.codex,
        npcs: camp.codex.npcs.map((n) =>
          n.id === npcId
            ? { ...n, orgMember: false, orgDuty: undefined, orgDivision: undefined }
            : n,
        ),
      },
    });
    pushToast('info', `${target.name} ${tr('foi dispensado(a) da organização.', 'was dismissed from the organization.', 'a quitté l’organisation.')}`);
  };

  const handleRefreshOrgRecruits = async () => {
    const camp = activeCampaignRef.current;
    if (!camp?.organization || isLoadingOrgRecruits) return;
    setIsLoadingOrgRecruits(true);
    try {
      const res = await requestOrgRecruits(camp, settings, apiHealth);
      const latest = activeCampaignRef.current;
      if (!latest?.organization || latest.id !== camp.id) return;
      const now = Date.now();
      const pool: OrgRecruitCandidate[] = res.candidates.map((c, idx) => ({
        ...c,
        id: `rec_${now}_${idx}`,
      }));
      persistActiveCampaign({
        ...latest,
        organization: {
          ...latest.organization,
          recruitPool: pool,
        },
      });
      pushToast('npc', `${pool.length} ${tr('novos candidatos disponíveis para recrutamento!', 'new candidates ready for recruitment!', 'nouveaux candidats prêts au recrutement !')}`);
    } catch (err) {
      pushToast(
        'error',
        err instanceof Error ? err.message : tr('Falha ao buscar candidatos.', 'Failed to fetch candidates.', 'Échec de recherche de candidats.'),
      );
    } finally {
      setIsLoadingOrgRecruits(false);
    }
  };

  const handleHireOrgCandidate = (candidate: OrgRecruitCandidate) => {
    const camp = activeCampaignRef.current;
    if (!camp?.organization) return;
    const cost =
      camp.organization.policies.recruitment === 'open'
        ? Math.round(candidate.hireCost * 0.75)
        : candidate.hireCost;
    const currentAmount = camp.player.currency?.amount ?? 0;
    if (currentAmount < cost) {
      pushToast('error', `${tr('Recursos insuficientes', 'Insufficient funds', 'Fonds insuffisants')} (${cost} ${camp.player.currency?.label ?? tr('Ouro', 'Gold', 'Or')}).`);
      return;
    }

    const recruitLevel = Math.max(1, Math.min(camp.player.level, 5));
    const draftNpc = {
      role: candidate.role,
      level: recruitLevel,
      attributes: candidate.attributes,
      assistAttribute: ORG_DIVISION_META[candidate.recommendedDivision].primaryAttr,
    };
    const maxHp = computeNpcMaxHpForRuleset(camp.ruleset, draftNpc);
    const newNpc: NpcRecord = {
      id: `npc_merc_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      name: candidate.name,
      role: candidate.role,
      stance: 'ally',
      status: 'alive',
      affinity: 25,
      relationship: 'friend',
      inParty: false,
      assistAttribute: ORG_DIVISION_META[candidate.recommendedDivision].primaryAttr,
      assistSpecialty: candidate.role,
      age: candidate.age,
      height: candidate.height,
      personality: candidate.personality,
      currentMood: tr('Pronto para o serviço', 'Ready for duty', 'Prêt au service'),
      level: recruitLevel,
      vigor: maxHp,
      maxVigor: maxHp,
      armorClass: isDndRuleset(camp) ? computeNpcArmorClass(draftNpc) : undefined,
      attributes: candidate.attributes,
      skills: candidate.skills,
      traits: candidate.traits,
      likes: [],
      dislikes: [],
      bondMemories: [
        {
          turn: camp.turnCount,
          text: `${tr('Recrutado(a) para', 'Recruited into', 'Recruté(e) dans')} ${camp.organization.name}.`,
          approved: true,
        },
      ],
      orgMember: true,
      orgRank: candidate.dailyWage > 0 ? 'hired_merc' : 'specialist',
      orgDivision: candidate.recommendedDivision,
      orgDuty: 'available',
      dailyWage: candidate.dailyWage,
      hiddenFlaw: candidate.visibleFlaw,
      lastSeenLocation: camp.currentLocation,
      notes: candidate.pitch,
      firstMetTurn: camp.turnCount,
    };

    persistActiveCampaign({
      ...camp,
      interactionId: undefined,
      player: {
        ...camp.player,
        currency: {
          ...camp.player.currency,
          amount: Math.max(0, currentAmount - cost),
        },
      },
      codex: {
        ...camp.codex,
        npcs: [newNpc, ...camp.codex.npcs],
      },
      organization: {
        ...camp.organization,
        recruitPool: camp.organization.recruitPool.filter(
          (c) => c.id !== candidate.id,
        ),
        historyLog: [
          {
            id: `org_hire_${Date.now()}`,
            day: camp.worldClock?.day ?? 1,
            turn: camp.turnCount,
            kind: 'recruit' as const,
            text: `${tr('Recrutado(a):', 'Recruited:', 'Recruté(e) :')} ${candidate.name} (${candidate.role}) (${cost} ${camp.player.currency?.label ?? tr('Ouro', 'Gold', 'Or')}).`,
          },
          ...camp.organization.historyLog,
        ].slice(0, 24),
      },
    });
    pushToast('npc', `${candidate.name} ${tr('recrutado(a) para', 'recruited to', 'recruté(e) dans')} ${camp.organization.name}!`);
  };

  const handleRefreshOrgOperations = async () => {
    const camp = activeCampaignRef.current;
    if (!camp?.organization || isLoadingOrgOps) return;
    setIsLoadingOrgOps(true);
    try {
      const res = await requestOrgOperations(camp, settings, apiHealth);
      const latest = activeCampaignRef.current;
      if (!latest?.organization || latest.id !== camp.id) return;
      const now = Date.now();
      const preserved = latest.organization.operations.filter(
        (o) =>
          o.status === 'active' ||
          o.status === 'ready_to_claim' ||
          o.kind === 'rescue',
      );
      const fresh: OrgOperation[] = res.operations.map((o, idx) => ({
        ...o,
        id: `op_${now}_${idx}`,
        status: 'available',
      }));
      persistActiveCampaign({
        ...latest,
        organization: {
          ...latest.organization,
          operations: [...preserved, ...fresh],
        },
      });
      pushToast('quest', `${fresh.length} ${tr('novas operações disponíveis no Quadro!', 'new operations posted on the Board!', 'nouvelles opérations sur le Tableau !')}`);
    } catch (err) {
      pushToast(
        'error',
        err instanceof Error ? err.message : tr('Falha ao gerar contratos.', 'Failed to generate contracts.', 'Échec de génération des contrats.'),
      );
    } finally {
      setIsLoadingOrgOps(false);
    }
  };

  const handleDispatchOrgSquad = (
    opId: string,
    npcIds: string[],
    vehicleId?: string,
  ) => {
    const camp = activeCampaignRef.current;
    if (!camp?.organization || npcIds.length === 0) return;
    const op = camp.organization.operations.find((o) => o.id === opId);
    if (!op) return;

    const squadNpcs = camp.codex.npcs.filter((n) => npcIds.includes(n.id));
    const vehicle = (camp.stronghold?.vehicles ?? []).find(
      (v) => v.id === vehicleId,
    );
    const est = estimateOperationSuccess(
      op,
      camp.organization,
      squadNpcs,
      vehicle,
      camp.codex.factions,
    );

    const npcSet = new Set(npcIds);
    const nextNpcs = camp.codex.npcs.map((n) =>
      npcSet.has(n.id)
        ? { ...n, orgDuty: 'on_mission' as const, inParty: false }
        : n,
    );

    const nextVehicles = (camp.stronghold?.vehicles ?? []).map((v) =>
      v.id === vehicleId
        ? { ...v, fuel: Math.max(0, v.fuel - 15) }
        : v,
    );

    const nextOps = camp.organization.operations.map((o) =>
      o.id === opId
        ? {
            ...o,
            status: 'active' as const,
            assignedNpcIds: npcIds,
            assignedVehicleId: vehicleId,
            hoursRemaining: est.effectiveHours,
            turnsRemaining: est.effectiveTurns,
            startedTurn: camp.turnCount,
          }
        : o,
    );

    persistActiveCampaign({
      ...camp,
      interactionId: undefined,
      codex: { ...camp.codex, npcs: nextNpcs },
      stronghold: camp.stronghold
        ? { ...camp.stronghold, vehicles: nextVehicles }
        : camp.stronghold,
      organization: {
        ...camp.organization,
        operations: nextOps,
        historyLog: [
          {
            id: `org_disp_${Date.now()}`,
            day: camp.worldClock?.day ?? 1,
            turn: camp.turnCount,
            kind: 'operation' as const,
            text: `Esquadrão (${squadNpcs.map((n) => n.name).join(', ')}) despachado para "${op.title}".`,
          },
          ...camp.organization.historyLog,
        ].slice(0, 24),
      },
    });
    pushToast(
      'quest',
      `${tr('Esquadrão despachado para', 'Squad dispatched to', 'Escouade envoyée à')} ${op.targetLocationName} (${est.effectiveHours}h / ${est.effectiveTurns}t)!`,
    );
  };

  const handleResolveOrgOperation = async (opId: string) => {
    const camp = activeCampaignRef.current;
    if (!camp?.organization || resolvingOrgOpId) return;
    const op = camp.organization.operations.find((o) => o.id === opId);
    if (!op) return;

    setResolvingOrgOpId(opId);
    try {
      const squadIds = op.assignedNpcIds ?? [];
      const squadNpcs = camp.codex.npcs.filter((n) => squadIds.includes(n.id));
      const vehicle = (camp.stronghold?.vehicles ?? []).find(
        (v) => v.id === op.assignedVehicleId,
      );

      const det = resolveOperationDeterministically(
        op,
        camp.organization,
        squadNpcs,
        vehicle,
        camp.codex.factions,
        settings.language,
      );

      const injuredNpc = squadNpcs.find((n) => n.id === det.injuredNpcId);
      const capturedNpc = squadNpcs.find((n) => n.id === det.capturedNpcId);

      const report = await requestOrgOperationReport(
        camp,
        {
          operation: op,
          outcomeGrade: det.grade,
          rollSummary: det.rollSummary,
          squadNames: squadNpcs.map((n) => n.name),
          vehicleName: vehicle?.name,
          injuredName: injuredNpc?.name,
          capturedName: capturedNpc?.name,
        },
        settings,
        apiHealth,
      );

      const latest = activeCampaignRef.current;
      if (!latest?.organization || latest.id !== camp.id) return;

      const squadSet = new Set(squadIds);
      const squadTargetIds: string[] = [];
      const rawNextNpcs = latest.codex.npcs.map((n) => {
        if (det.rescuedNpcId && n.id === det.rescuedNpcId) {
          return {
            ...n,
            orgDuty: 'available' as const,
            injuryNote: undefined,
            recoveryHoursLeft: 0,
            affinity: Math.min(100, (n.affinity ?? 0) + 18),
          };
        }
        if (!squadSet.has(n.id)) return n;
        if (det.capturedNpcId === n.id) {
          return { ...n, orgDuty: 'captured' as const };
        }
        if (det.injuredNpcId === n.id) {
          squadTargetIds.push(n.id);
          return {
            ...n,
            orgDuty: 'injured' as const,
            injuryNote: det.injuryNote,
            recoveryHoursLeft: 24,
            vigor: Math.max(1, Math.round((n.maxVigor ?? 10) * 0.45)),
          };
        }
        squadTargetIds.push(n.id);
        return {
          ...n,
          orgDuty: 'available' as const,
        };
      });
      const opXp = computeOrgOperationXp(
        op.difficulty,
        det.grade,
        latest.organization.hierarchy?.structure,
      );
      const opXpRes = awardCompanionsXp(rawNextNpcs, opXp, {
        ruleset: latest.ruleset,
        difficulty: latest.difficulty,
        targetNpcIds: squadTargetIds,
      });
      const nextNpcs = opXpRes.nextNpcs;
      for (const u of opXpRes.leveledUp) {
        pushToast(
          'level',
          `✨ ${u.name} ${tr('subiu para Nível', 'reached Level', 'passe Niveau')} ${u.newLevel} ${tr('em missão!', 'on mission!', 'en mission !')} (+${u.hpGain} ${tr('PV', 'HP', 'PV')})`,
        );
      }

      const stronghold =
        latest.stronghold ??
        defaultStrongholdForTheme(
          latest.world.primaryTheme,
          latest.currentLocation,
          latest.language,
        );
      const nextSupplies = {
        ...(stronghold.supplies ??
          defaultBaseSuppliesForTheme(latest.world.primaryTheme)),
      };
      for (const k of SUPPLY_KEYS) {
        const d = det.supplyDeltas[k];
        if (typeof d === 'number' && d > 0) {
          nextSupplies[k] = (nextSupplies[k] ?? 0) + d;
        }
      }

      const nextRenown = latest.organization.renown + det.renownGain;
      const { tier: nextTier } = computeOrgTierFromRenown(nextRenown);
      const nextMorale = Math.max(
        0,
        Math.min(100, latest.organization.morale + det.moraleDelta),
      );
      const nextHeat = Math.max(
        0,
        Math.min(100, latest.organization.heat + det.heatDelta),
      );

      let nextOps = latest.organization.operations.map((o) =>
        o.id === opId
          ? {
              ...o,
              status:
                det.grade === 'disaster'
                  ? ('failed' as const)
                  : ('completed' as const),
              outcomeGrade: det.grade,
              outcomeRollSummary: det.rollSummary,
              outcomeLog: report.narrativeReport,
            }
          : o,
      );
      if (det.spawnRescueOp) {
        nextOps = [det.spawnRescueOp, ...nextOps];
      }

      const nextFacts = report.canonFact
        ? [
            ...latest.codex.canonFacts,
            {
              id: `fact_op_${Date.now()}`,
              text: report.canonFact,
              turn: latest.turnCount,
            },
          ]
        : latest.codex.canonFacts;

      const sysEntry: StoryEntry = {
        id: `entry_op_res_${Date.now()}`,
        role: 'system',
        turn: latest.turnCount,
        text: `📋 ${tr('Relatório de Esquadrão', 'Squad Debrief', 'Rapport d’Escouade')} (${op.title}): ${det.rollSummary}${
          det.currencyDelta > 0
            ? ` · +${det.currencyDelta} ${latest.player.currency?.label ?? tr('Ouro', 'Gold', 'Or')}`
            : ''
        } · +${det.renownGain} ${tr('Renome', 'Renown', 'Renommée')}.`,
        timestamp: Date.now(),
      };

      persistActiveCampaign({
        ...latest,
        interactionId: undefined,
        player: {
          ...latest.player,
          currency: {
            ...latest.player.currency,
            amount: (latest.player.currency?.amount ?? 0) + det.currencyDelta,
          },
        },
        stronghold: {
          ...stronghold,
          supplies: nextSupplies,
        },
        codex: {
          ...latest.codex,
          npcs: nextNpcs,
          canonFacts: nextFacts,
        },
        organization: {
          ...latest.organization,
          renown: nextRenown,
          tier: nextTier,
          morale: nextMorale,
          heat: nextHeat,
          operations: nextOps,
          historyLog: [
            {
              id: `org_rep_${Date.now()}`,
              day: latest.worldClock?.day ?? 1,
              turn: latest.turnCount,
              kind: 'operation' as const,
              text: `${op.title}: ${det.rollSummary}.`,
            },
            ...latest.organization.historyLog,
          ].slice(0, 24),
        },
        entries: [...latest.entries, sysEntry],
      });

      setLastOrgReportBanner({
        opTitle: op.title,
        grade: det.grade,
        rollSummary: det.rollSummary,
        narrativeReport: report.narrativeReport,
        squadQuote: report.squadQuote,
      });

      if (det.spawnRescueOp) {
        pushToast('crisis', `⚠ ${capturedNpc?.name} ${tr('foi capturado(a)! Missão de Resgate aberta!', 'was captured! Rescue mission opened!', 'a été capturé(e) ! Mission de Sauvetage ouverte !')}`);
      } else {
        pushToast('quest', `${tr('Operação resolvida:', 'Operation resolved:', 'Opération résolue :')} ${op.title} (+${det.renownGain} ${tr('Renome', 'Renown', 'Renommée')})`);
      }
    } catch (err) {
      pushToast(
        'error',
        err instanceof Error ? err.message : tr('Falha ao gerar relatório da operação.', 'Failed to generate operation report.', 'Échec du rapport d’opération.'),
      );
    } finally {
      setResolvingOrgOpId(null);
    }
  };

  const handlePlayOrgOperationInChat = (op: OrgOperation) => {
    const camp = activeCampaignRef.current;
    if (!camp?.organization) return;
    persistActiveCampaign({
      ...camp,
      organization: {
        ...camp.organization,
        operations: camp.organization.operations.filter((o) => o.id !== op.id),
      },
    });
    void handleSendAction(
      `Assumo pessoalmente a liderança da operação "${op.title}" em ${op.targetLocationName} pela nossa organização (${camp.organization.name}): ${op.briefing}`,
      op.kind === 'diplomacy'
        ? 'diplomatic'
        : op.kind === 'recon'
          ? 'stealth'
          : 'bold',
      op.difficulty === 'low' ? 'low' : 'medium',
      false,
      false,
      op.recommendedAttributes[0] ?? 'wis',
    );
  };

  const handleClaimOrgOutpost = (
    loc: LocationRecord,
    specialty: OrgOutpostSpecialty,
  ) => {
    const camp = activeCampaignRef.current;
    if (!camp?.organization) return;
    const specMeta = ORG_OUTPOST_SPECIALTY_META[specialty];
    const stronghold =
      camp.stronghold ??
      defaultStrongholdForTheme(
        camp.world.primaryTheme,
        camp.currentLocation,
        camp.language,
      );
    const curSupplies =
      stronghold.supplies ?? defaultBaseSuppliesForTheme(camp.world.primaryTheme);
    const curCurrency = camp.player.currency?.amount ?? 0;

    if (
      curSupplies.materials < specMeta.claimCostMaterials ||
      curCurrency < specMeta.claimCostCurrency
    ) {
      pushToast('error', tr('Materiais ou recursos insuficientes para reivindicar este posto.', 'Insufficient materials or funds to claim this outpost.', 'Matériaux ou fonds insuffisants pour revendiquer cet avant-poste.'));
      return;
    }

    const newOutpost = {
      id: `outpost_${Date.now()}`,
      locationId: loc.id,
      locationName: loc.name,
      specialty,
      dailyYield: specMeta.baseYield,
      defenseBonus: 6,
      garrisonNpcIds: [],
      establishedTurn: camp.turnCount,
    };

    const nextRenown = camp.organization.renown + 25;
    const { tier } = computeOrgTierFromRenown(nextRenown);

    persistActiveCampaign({
      ...camp,
      interactionId: undefined,
      player: {
        ...camp.player,
        currency: {
          ...camp.player.currency,
          amount: Math.max(0, curCurrency - specMeta.claimCostCurrency),
        },
      },
      stronghold: {
        ...stronghold,
        supplies: {
          ...curSupplies,
          materials: Math.max(0, curSupplies.materials - specMeta.claimCostMaterials),
        },
      },
      organization: {
        ...camp.organization,
        renown: nextRenown,
        tier,
        outposts: [...camp.organization.outposts, newOutpost],
        historyLog: [
          {
            id: `org_out_${Date.now()}`,
            day: camp.worldClock?.day ?? 1,
            turn: camp.turnCount,
            kind: 'outpost' as const,
            text: `${tr('Posto Avançado estabelecido em', 'Outpost established at', 'Avant-poste établi à')} ${loc.name} (${getOrgOutpostText(specialty, settings.language).label}).`,
          },
          ...camp.organization.historyLog,
        ].slice(0, 24),
      },
    });
    pushToast('location', `${tr('Posto Avançado reivindicado:', 'Outpost claimed:', 'Avant-poste revendiqué :')} ${loc.name}!`);
  };

  const handleReleaseOrgOutpost = (outpostId: string) => {
    const camp = activeCampaignRef.current;
    if (!camp?.organization) return;
    persistActiveCampaign({
      ...camp,
      organization: {
        ...camp.organization,
        outposts: camp.organization.outposts.filter((o) => o.id !== outpostId),
      },
    });
    pushToast('info', tr('Posto avançado desmobilizado.', 'Outpost decommissioned.', 'Avant-poste démantelé.'));
  };

  const handleSetFactionTreaty = (factionId: string, treaty: FactionTreaty) => {
    const camp = activeCampaignRef.current;
    if (!camp?.organization) return;
    const fac = camp.codex.factions.find((f) => f.id === factionId);
    if (!fac) return;

    const nextStanding =
      treaty === 'alliance'
        ? ('allied' as const)
        : treaty === 'war'
          ? ('hostile' as const)
          : fac.standing;

    const treatyLabel = getFactionTreatyText(treaty, settings.language).label;
    persistActiveCampaign({
      ...camp,
      interactionId: undefined,
      codex: {
        ...camp.codex,
        factions: camp.codex.factions.map((f) =>
          f.id === factionId ? { ...f, treaty, standing: nextStanding } : f,
        ),
      },
      organization: {
        ...camp.organization,
        heat:
          treaty === 'war'
            ? Math.min(100, camp.organization.heat + 12)
            : camp.organization.heat,
        historyLog: [
          {
            id: `org_dip_${Date.now()}`,
            day: camp.worldClock?.day ?? 1,
            turn: camp.turnCount,
            kind: 'diplomacy' as const,
            text: `${fac.name}: ${tr('status diplomático alterado para', 'diplomatic status set to', 'statut diplomatique passé à')} ${treatyLabel}.`,
          },
          ...camp.organization.historyLog,
        ].slice(0, 24),
      },
    });
    pushToast('faction', `${fac.name}: ${treatyLabel}`);
  };

  const handleUpdateFactionHierarchy = (
    factionId: string,
    patch: Partial<FactionRecord>,
  ) => {
    const camp = activeCampaignRef.current;
    if (!camp) return;
    const fac = camp.codex.factions.find((f) => f.id === factionId);
    if (!fac) return;

    persistActiveCampaign({
      ...camp,
      interactionId: undefined,
      codex: {
        ...camp.codex,
        factions: camp.codex.factions.map((f) =>
          f.id === factionId ? { ...f, ...patch } : f,
        ),
      },
    });
    pushToast('faction', `${tr('Hierarquia de', 'Hierarchy updated:', 'Hiérarchie de')} ${fac.name}${tr(' atualizada.', '', ' mise à jour.')}`);
  };

  const handleCreateFaction = (draft: Omit<FactionRecord, 'id'>) => {
    const camp = activeCampaignRef.current;
    if (!camp || !draft.name.trim()) return;
    const style = draft.hierarchyStyle ?? 'guild';
    const styleMeta = getFactionHierarchyText(style, settings.language);
    const created: FactionRecord = {
      ...draft,
      id: `fac_${Date.now().toString(36)}`,
      name: draft.name.trim(),
      hierarchyStyle: style,
      leaderTitle: draft.leaderTitle?.trim() || styleMeta.defaultLeaderTitle,
      ranks: draft.ranks && draft.ranks.length > 0 ? draft.ranks : [...styleMeta.defaultRanks],
      playerRankIndex: draft.playerRankIndex ?? -1,
    };
    persistActiveCampaign({
      ...camp,
      codex: {
        ...camp.codex,
        factions: [created, ...camp.codex.factions],
      },
    });
    pushToast('faction', `${tr('Facção registrada:', 'Faction registered:', 'Faction enregistrée :')} ${created.name}`);
  };

  const handleNegotiateFactionInChat = (faction: FactionRecord) => {
    const camp = activeCampaignRef.current;
    if (!camp) return;
    const orgPart = camp.organization
      ? tr(
          ` em nome de ${camp.organization.name}`,
          ` on behalf of ${camp.organization.name}`,
          ` au nom de ${camp.organization.name}`,
        )
      : '';
    void handleSendAction(
      tr(
        `Busco contato diplomático com representantes de ${faction.name}${orgPart} para negociar um acordo ou aliviar tensões na região.`,
        `I seek diplomatic contact with representatives of ${faction.name}${orgPart} to negotiate an agreement or ease regional tensions.`,
        `Je cherche un contact diplomatique avec les représentants de ${faction.name}${orgPart} pour négocier un accord ou apaiser les tensions dans la région.`,
      ),
      'diplomatic',
      'low',
      false,
      false,
      'cha',
    );
  };

  const handleUpdateClock = (nextClock: WorldClock, toastMessage?: string) => {
    const camp = activeCampaignRef.current;
    if (!camp) return;
    persistActiveCampaign({
      ...camp,
      worldClock: nextClock,
    });
    if (toastMessage) {
      pushToast('time', toastMessage);
    }
  };

  const handleSyncMapGeocode = async () => {
    const camp = activeCampaignRef.current;
    if (!camp || isSyncingMapGeo) return;
    setIsSyncingMapGeo(true);
    try {
      const geo = await requestMapGeocode(camp, settings, apiHealth);
      const latest = activeCampaignRef.current;
      if (!latest || latest.id !== camp.id) return;

      const geoById = new Map(geo.locations.map((item) => [item.id, item]));
      const nextLocations = latest.codex.locations.map((loc) => {
        const match = geoById.get(loc.id);
        if (!match) return loc;
        return {
          ...loc,
          region: match.region || loc.region,
          lat: typeof match.lat === 'number' ? match.lat : loc.lat,
          lng: typeof match.lng === 'number' ? match.lng : loc.lng,
        };
      });

      const updated: Campaign = {
        ...latest,
        mapMeta: {
          ...latest.mapMeta,
          isRealWorld: geo.isRealWorld,
          realWorldRegion: geo.realWorldRegion,
          centerLat: geo.centerLat ?? latest.mapMeta?.centerLat,
          centerLng: geo.centerLng ?? latest.mapMeta?.centerLng,
          defaultZoom: geo.defaultZoom ?? latest.mapMeta?.defaultZoom ?? 11,
          lastSyncedCount: nextLocations.length,
        },
        codex: {
          ...latest.codex,
          locations: nextLocations,
        },
      };

      persistActiveCampaign(updated);
      const mappedCount = geo.locations.filter(
        (l) => typeof l.lat === 'number' && typeof l.lng === 'number',
      ).length;
      pushToast(
        'info',
        geo.isRealWorld
          ? tr(
              `Mapa Real sincronizado: ${mappedCount} locais posicionados em ${geo.realWorldRegion}.`,
              `Real Map synced: ${mappedCount} places pinned in ${geo.realWorldRegion}.`,
              `Carte Réelle synchronisée : ${mappedCount} lieux placés à ${geo.realWorldRegion}.`,
            )
          : tr(
              `Atlas organizado: ${geo.locations.length} locais agrupados por região em ${geo.realWorldRegion}.`,
              `Atlas organized: ${geo.locations.length} places grouped by region in ${geo.realWorldRegion}.`,
              `Atlas organisé : ${geo.locations.length} lieux regroupés par région dans ${geo.realWorldRegion}.`,
            ),
      );
    } catch (err) {
      pushToast(
        'error',
        err instanceof Error
          ? err.message
          : tr('Não foi possível sincronizar o GPS do Atlas.', 'Could not sync Atlas GPS.', 'Impossible de synchroniser le GPS de l’Atlas.'),
      );
    } finally {
      setIsSyncingMapGeo(false);
    }
  };

  const handleGenerateFictionalMapArt = async () => {
    const camp = activeCampaignRef.current;
    if (!camp || isGeneratingMapArt) return;
    setIsGeneratingMapArt(true);
    try {
      const art = await requestFictionalMapArt(camp, settings, apiHealth);
      const latest = activeCampaignRef.current;
      if (!latest || latest.id !== camp.id) return;

      persistActiveCampaign({
        ...latest,
        mapMeta: {
          ...latest.mapMeta,
          isRealWorld: latest.mapMeta?.isRealWorld ?? false,
          customArtMapUrl: art.dataUrl,
        },
      });
      pushToast('info', tr('Arte cartográfica do mundo gerada com sucesso!', 'World cartography art generated!', 'Carte illustrée générée avec succès !'));
    } catch (err) {
      pushToast(
        'error',
        err instanceof Error
          ? err.message
          : tr('Falha ao gerar arte cartográfica do mapa.', 'Failed to generate map artwork.', 'Échec de génération de la carte illustrée.'),
      );
    } finally {
      setIsGeneratingMapArt(false);
    }
  };

  const handleDeleteLocation = (locId: string) => {
    const camp = activeCampaignRef.current;
    if (!camp) return;
    const target = camp.codex.locations.find((l) => l.id === locId);
    if (!target) return;
    const nextLocations = camp.codex.locations.filter((l) => l.id !== locId);
    if (nextLocations.length === 0) return;

    persistActiveCampaign({
      ...camp,
      codex: {
        ...camp.codex,
        locations: nextLocations,
      },
    });
    pushToast('info', `${tr('Marcador', 'Pin', 'Marqueur')} "${target.name}" ${tr('removido do Atlas.', 'removed from Atlas.', 'supprimé de l’Atlas.')}`);
  };

  const handleConsolidateAtlas = () => {
    const camp = activeCampaignRef.current;
    if (!camp) return;
    const { nextLocations, mergedCount, archivedCount } =
      consolidateAtlasLocations(camp.codex.locations, camp.stronghold?.name);
    if (mergedCount === 0 && archivedCount === 0) {
      pushToast(
        'info',
        tr(
          'Atlas já está organizado: nenhum cômodo solto encontrado.',
          'Atlas is already organized: no loose sub-rooms found.',
          'L’Atlas est déjà organisé : aucune sous-pièce isolée trouvée.',
        ),
      );
      return;
    }
    persistActiveCampaign({
      ...camp,
      codex: {
        ...camp.codex,
        locations: nextLocations,
      },
    });
    pushToast(
      'info',
      tr(
        `Atlas organizado: ${mergedCount} sub-área(s) agrupada(s) em macro-locais (${archivedCount} marcador(es) arquivado(s)).`,
        `Atlas organized: ${mergedCount} sub-area(s) grouped into macro-locations (${archivedCount} pin(s) archived).`,
        `Atlas organisé : ${mergedCount} sous-zone(s) regroupée(s) dans leurs lieux principaux (${archivedCount} marqueur(s) archivé(s)).`,
      ),
    );
  };

  const handleRestoreArchivedLocation = (locId: string) => {
    const camp = activeCampaignRef.current;
    if (!camp) return;
    const target = camp.codex.locations.find((l) => l.id === locId);
    if (!target) return;
    persistActiveCampaign({
      ...camp,
      codex: {
        ...camp.codex,
        locations: camp.codex.locations.map((l) =>
          l.id === locId ? { ...l, archived: false } : l,
        ),
      },
    });
    pushToast(
      'info',
      `${tr('Local restaurado no Atlas:', 'Location restored to Atlas:', 'Lieu restauré dans l’Atlas :')} "${target.name}".`,
    );
  };

  const handleConsumeItemNow = (itemId: string) => {
    const camp = activeCampaignRef.current;
    if (!camp) return;
    const target = camp.player.inventory.find((i) => i.id === itemId);
    if (!target || target.category !== 'consumable') return;

    const dndMode = isDndRuleset(camp);
    const activeClash = camp.activeClash?.status === 'active' ? camp.activeClash : null;

    if (activeClash && dndMode && camp.player.dnd) {
      if (activeClash.bonusActionUsed) {
        pushToast('error', tr('Ação Bônus já usada nesta rodada D&D 5.2!', 'Bonus Action already used this D&D 5.2 round!', 'Action bonus déjà utilisée ce tour D&D 5.2 !'));
        return;
      }
      const res = executeDnd52BonusAction(
        camp,
        activeClash,
        {
          kind: 'potion',
          item: target,
        },
        settings.language,
      );
      if (!res) return;
      persistActiveCampaign({
        ...camp,
        player: res.nextPlayer,
        activeClash: res.nextClash,
      });
      setArenaBeats([
        {
          id: `bonus_pot_${Date.now()}`,
          actorSide: 'hero',
          actorId: 'player',
          targetSide: 'hero',
          targetId: 'player',
          vfx: res.vfx ?? 'heal',
          caption: res.caption,
          floatingText: res.floatingText,
          floatingColor: res.floatingColor,
        },
      ]);
      setArenaBattleNonce((n) => n + 1);
      pushToast('vigor', res.caption);
      return;
    }

    if (activeClash && activeClash.bonusItemUsedRound === activeClash.round) {
      pushToast(
        'error',
        tr(
          'Ação Bônus já usada nesta rodada do confronto (máx. 1 consumível/rodada).',
          'Bonus Action already used this clash round (max 1 consumable/round).',
          'Action bonus déjà utilisée ce tour d’affrontement (max 1 consommable/tour).',
        ),
      );
      return;
    }

    const tempHpDice = target.dndStats?.tempHpGrant;
    const hasHeal = Boolean(target.dndStats?.healDice) || !tempHpDice;
    const healAmount = hasHeal
      ? dndMode
        ? rollDiceFormula(target.dndStats?.healDice ?? '2d4+2').total +
          (camp.player.dnd?.featIds.includes('field_medic')
            ? getProficiencyBonus(camp.player.level)
            : 0)
        : 25
      : 0;
    const tempGain = tempHpDice ? rollDiceFormula(tempHpDice).total : 0;

    const { nextPlayer: consumedPlayer } = applyStateChanges(
      camp.player,
      {
        removeItems: [target.name],
        ...(healAmount > 0 ? { vigorDelta: healAmount } : {}),
      },
      camp.turnCount,
      { ruleset: camp.ruleset, difficulty: camp.difficulty, lang: settings.language },
    );
    const nextPlayer =
      tempGain > 0 && consumedPlayer.dnd
        ? {
            ...consumedPlayer,
            dnd: {
              ...consumedPlayer.dnd,
              tempHp: applyDndTempHpGain(consumedPlayer.dnd.tempHp, tempGain),
            },
          }
        : tempGain > 0
          ? {
              ...consumedPlayer,
              vigor: Math.min(consumedPlayer.maxVigor, consumedPlayer.vigor + tempGain),
            }
          : consumedPlayer;

    const unitLabel = dndMode ? tr('PV', 'HP', 'PV') : tr('Vigor', 'Stamina', 'Vigueur');
    const effectParts: string[] = [];
    if (healAmount > 0) effectParts.push(`+${healAmount} ${unitLabel}`);
    if (tempGain > 0) effectParts.push(`+${tempGain} ${tr('PV Temp', 'Temp HP', 'PV Temp')}`);
    const effectSummary = effectParts.join(' · ') || tr('Efeito aplicado', 'Effect applied', 'Effet appliqué');
    const sysEntry: StoryEntry = {
      id: `entry_use_${Date.now()}`,
      role: 'system',
      turn: camp.turnCount,
      text: activeClash
        ? tr(
            `Você consumiu ${target.name} (${effectSummary}) como Ação Bônus no confronto.`,
            `You consumed ${target.name} (${effectSummary}) as a Bonus Action in the clash.`,
            `Vous avez consommé ${target.name} (${effectSummary}) en Action bonus dans l’affrontement.`,
          )
        : tr(
            `Você consumiu ${target.name} (${effectSummary}).`,
            `You consumed ${target.name} (${effectSummary}).`,
            `Vous avez consommé ${target.name} (${effectSummary}).`,
          ),
      timestamp: Date.now(),
    };
    persistActiveCampaign({
      ...camp,
      player: nextPlayer,
      status: evaluateStatus(nextPlayer.vigor, nextPlayer.tension),
      activeClash: activeClash
        ? { ...activeClash, bonusItemUsedRound: activeClash.round }
        : camp.activeClash,
      entries: [...camp.entries, sysEntry],
    });
    pushToast(
      'vigor',
      `${target.name} ${tr('usado', 'used', 'utilisé')} · ${effectSummary}${activeClash ? tr(' (Ação Bônus)', ' (Bonus Action)', ' (Action bonus)') : ''}`,
    );
  };

  // MYTHOS 11.5 — Instant JRPG Battle Arena Lifecycle Handlers
  const handleStartClash = async (opts: {
    requestedArchetype?: ClashArchetype;
    customPremise?: string;
  }) => {
    const camp = activeCampaignRef.current;
    if (!camp || isStartingClash || camp.status !== 'active') return;
    setIsStartingClash(true);
    try {
      const initRes = await requestClashInit(camp, settings, apiHealth, opts);
      const latest = activeCampaignRef.current;
      if (!latest || latest.id !== camp.id) return;

      const hydrated = hydrateClashState(latest, initRes, settings.language);
      const withMark = recordTimelineCheckpoint(
        {
          ...latest,
          activeClash: hydrated,
        },
        {
          kind: 'manual_mark',
          title: `${tr('Início de Confronto:', 'Clash Started:', 'Début d’affrontement :')} ${hydrated.title}`,
          choiceSummary: `${getClashArchetypeText(hydrated.archetype, settings.language).label} · ${hydrated.objective}`,
        },
      );
      setSuggestedClash(null);
      setClashLauncherOpen(false);
      setArenaDiceRoll(null);
      setArenaBeats([]);
      setArenaBattleNonce(0);
      setLastArenaTurnSnapshot(null);
      setArenaBossArtUrl(null);
      setIsFinishingClash(false);
      persistActiveCampaign(withMark);
    } catch (err) {
      pushToast(
        'error',
        err instanceof Error
          ? err.message
          : tr('Falha ao iniciar confronto tático.', 'Failed to start tactical clash.', 'Échec du démarrage de l’affrontement tactique.'),
      );
    } finally {
      setIsStartingClash(false);
    }
  };

  const handleSelectClashTarget = (enemyId: string) => {
    const camp = activeCampaignRef.current;
    if (!camp?.activeClash || camp.activeClash.status !== 'active') return;
    persistActiveCampaign({
      ...camp,
      activeClash: {
        ...camp.activeClash,
        selectedTargetId: enemyId,
      },
    });
  };

  const handleChangeClashAllyDirective = (
    npcId: string,
    directive: ClashAllyDirective,
  ) => {
    const camp = activeCampaignRef.current;
    if (!camp?.activeClash || camp.activeClash.status !== 'active') return;
    persistActiveCampaign({
      ...camp,
      activeClash: {
        ...camp.activeClash,
        allies: camp.activeClash.allies.map((a) =>
          a.npcId === npcId ? { ...a, directive } : a,
        ),
      },
    });
  };

  /**
   * Instant JRPG turn inside ClashBattleArena: resolves d20, posture/damage,
   * party directives, and enemy counter-attacks in < 2ms with zero AI wait!
   */
  const handleArenaFreeMove = (zone: ClashZone) => {
    const camp = activeCampaignRef.current;
    const clash = camp?.activeClash;
    if (!camp || !clash || clash.status !== 'active') return;
    const res = executeDnd52FreeMove(camp, clash, zone, settings.language);
    if (!res) {
      pushToast('error', tr('Deslocamento já usado neste turno ou impedido por condição.', 'Movement already used this turn or prevented by a condition.', 'Déplacement déjà utilisé ce tour ou empêché par un état.'));
      return;
    }
    persistActiveCampaign({
      ...camp,
      player: res.nextPlayer,
      activeClash: res.nextClash,
    });
    setArenaBeats([
      {
        id: `move_${Date.now()}`,
        actorSide: 'hero',
        actorId: 'player',
        targetSide: 'hero',
        targetId: res.targetId,
        vfx: res.vfx ?? 'shield',
        caption: res.caption,
        floatingText: res.floatingText,
        floatingColor: res.floatingColor,
      },
    ]);
    setArenaBattleNonce((n) => n + 1);
  };

  const handleArenaBonusResource = (resourceId: string) => {
    const camp = activeCampaignRef.current;
    const clash = camp?.activeClash;
    if (!camp || !clash || clash.status !== 'active') return;
    const res = executeDnd52BonusAction(camp, clash, { kind: 'resource', resourceId }, settings.language);
    if (!res) {
      pushToast('error', tr('Recurso indisponível ou Ação Bônus já gasta neste turno.', 'Resource unavailable or Bonus Action already spent this turn.', 'Ressource indisponible ou Action bonus déjà utilisée ce tour.'));
      return;
    }
    persistActiveCampaign({
      ...camp,
      player: res.nextPlayer,
      activeClash: res.nextClash,
    });
    setArenaBeats([
      {
        id: `res_${Date.now()}`,
        actorSide: 'hero',
        actorId: 'player',
        targetSide: res.targetId && res.targetId !== 'player' ? 'enemy' : 'hero',
        targetId: res.targetId ?? 'player',
        vfx: res.vfx ?? 'heal',
        caption: res.caption,
        floatingText: res.floatingText,
        floatingColor: res.floatingColor,
      },
    ]);
    setArenaBattleNonce((n) => n + 1);
  };

  const handleArenaBonusSpell = (spellId: string) => {
    const camp = activeCampaignRef.current;
    const clash = camp?.activeClash;
    if (!camp || !clash || clash.status !== 'active') return;
    const res = executeDnd52BonusAction(camp, clash, { kind: 'spell', spellId }, settings.language);
    if (!res) {
      pushToast('error', tr('Espaço indisponível ou Ação Bônus já usada neste turno.', 'Slot unavailable or Bonus Action already used this turn.', 'Emplacement indisponible ou Action bonus déjà utilisée ce tour.'));
      return;
    }
    persistActiveCampaign({
      ...camp,
      player: res.nextPlayer,
      activeClash: res.nextClash,
    });
    setArenaBeats([
      {
        id: `bsp_${Date.now()}`,
        actorSide: 'hero',
        actorId: 'player',
        targetSide: res.targetId && res.targetId !== 'player' ? 'enemy' : 'hero',
        targetId: res.targetId ?? 'player',
        vfx: res.vfx ?? 'psychic',
        caption: res.caption,
        floatingText: res.floatingText,
        floatingColor: res.floatingColor,
      },
    ]);
    setArenaBattleNonce((n) => n + 1);
  };

  const handleArenaToggleReaction = () => {
    const camp = activeCampaignRef.current;
    const clash = camp?.activeClash;
    if (!camp || !clash || clash.status !== 'active') return;
    const dnd = camp.player.dnd;
    const canShield = Boolean(dnd?.preparedSpellIds.includes('shield'));
    const canUncanny = Boolean(dnd?.classId === 'rogue' && camp.player.level >= 5);
    const defaultReaction = canShield ? 'shield' : canUncanny ? 'uncanny_dodge' : null;
    const nextReaction = clash.preArmedReaction ? null : defaultReaction;
    persistActiveCampaign({
      ...camp,
      activeClash: {
        ...clash,
        preArmedReaction: nextReaction,
      },
    });
  };

  const handleRerollArenaWithInspiration = () => {
    if (!lastArenaTurnSnapshot) return;
    const { campSnapshot, payload, vfx } = lastArenaTurnSnapshot;
    const currentInsp = campSnapshot.player.inspiration ?? 0;
    if (currentInsp <= 0) {
      pushToast('error', tr('Sem Inspiração Heroica disponível.', 'No Heroic Inspiration available.', 'Aucune Inspiration héroïque disponible.'));
      return;
    }
    const spentCamp: Campaign = structuredClone(campSnapshot);
    spentCamp.player.inspiration = Math.max(0, currentInsp - 1);
    activeCampaignRef.current = spentCamp;
    setLastArenaTurnSnapshot(null);
    pushToast(
      'inspiration',
      tr(
        '★ Inspiração Heroica gasta — rerrolando rodada na Arena!',
        '★ Heroic Inspiration spent — rerolling Arena round!',
        '★ Inspiration héroïque dépensée — relance du tour dans l’Arène !',
      ),
    );
    handleExecuteInstantClashTurn(payload, vfx, true);
  };

  const handleExecuteInstantClashTurn = (
    payload: ClashActionPayload,
    vfx: ClashVfxKind,
    isInspirationReroll = false,
  ) => {
    const camp = activeCampaignRef.current;
    const beforeClash = camp?.activeClash;
    if (!camp || !beforeClash || beforeClash.status !== 'active') return;

    if (!isInspirationReroll) {
      setLastArenaTurnSnapshot({
        campSnapshot: structuredClone(camp),
        payload,
        vfx,
      });
    }

    // MYTHOS 12.0 — Official D&D 5.2 (2024) Battle Resolver for Combat & Siege!
    if (
      isDndRuleset(camp) &&
      camp.player.dnd &&
      beforeClash.archetype !== 'social' &&
      beforeClash.archetype !== 'chase'
    ) {
      const resolution = resolveDnd52ClashRound({
        campaign: camp,
        clash: beforeClash,
        actionText: payload.label,
        clashAction: payload,
        lang: settings.language,
      });
      const diceRoll = resolution.diceRoll
        ? { ...resolution.diceRoll, rerolledWithInspiration: isInspirationReroll }
        : undefined;

      const beats = extractClashChoreographyBeats(
        beforeClash,
        resolution as unknown as ClashRoundResolution,
        vfx,
        diceRoll,
        settings.language,
      );

      const nextTension = Math.max(
        0,
        Math.min(94, resolution.nextPlayer.tension + resolution.playerTensionDelta),
      );

      const { nextPlayer } = applyStateChanges(
        {
          ...resolution.nextPlayer,
          tension: nextTension,
        },
        {
          xpGain: resolution.xpBonus,
          inspirationGain: diceRoll?.outcome === 'critical_success' ? 1 : 0,
        },
        camp.turnCount,
        { ruleset: camp.ruleset, difficulty: camp.difficulty, lang: settings.language },
      );

      let nextCodex = camp.codex;
      if (resolution.allyVigorUpdates.length > 0 || resolution.sacrificeGuardianUsedId) {
        const updateMap = new Map(resolution.allyVigorUpdates.map((u) => [u.npcId, u]));
        nextCodex = {
          ...camp.codex,
          npcs: camp.codex.npcs.map((n) => {
            const u = updateMap.get(n.id);
            const usedSacrifice = resolution.sacrificeGuardianUsedId === n.id;
            if (!u && !usedSacrifice) return n;
            const nextAff =
              u && resolution.affinityBonus > 0
                ? Math.max(-100, Math.min(100, (n.affinity ?? 0) + resolution.affinityBonus))
                : n.affinity;
            const updatedNpc = {
              ...n,
              vigor: u ? u.vigor : n.vigor,
              affinity: nextAff,
              relationship:
                typeof nextAff === 'number'
                  ? deriveRelationshipFromAffinity(nextAff)
                  : n.relationship,
              injuryNote: u?.downed ? tr('Ferido no confronto recente', 'Wounded in recent clash', 'Blessé lors du dernier affrontement') : n.injuryNote,
              sacrificeShieldUsed: usedSacrifice ? true : n.sacrificeShieldUsed,
            };
            return {
              ...updatedNpc,
              bondRank: computeBondRank(updatedNpc),
            };
          }),
        };
        if (resolution.sacrificeGuardianUsedId) {
          const guardian = nextCodex.npcs.find((n) => n.id === resolution.sacrificeGuardianUsedId);
          if (guardian) {
            pushToast('bond', tr(`${guardian.name} ativou o Escudo de Sacrificio (R5) e salvou voce!`, `${guardian.name} activated Sacrifice Shield (R5) and saved you!`, `${guardian.name} a activé Bouclier sacrificiel (R5) et vous a sauvé !`));
          }
        }
      }
      if (resolution.xpBonus > 0) {
        const allyXp = awardCompanionsXp(nextCodex.npcs, resolution.xpBonus, {
          ruleset: camp.ruleset,
          difficulty: camp.difficulty,
          onlyInParty: true,
        });
        nextCodex = { ...nextCodex, npcs: allyXp.nextNpcs };
        for (const u of allyXp.leveledUp) {
          pushToast(
            'level',
            tr(
              `✨ ${u.name} subiu para Nível ${u.newLevel}! (+${u.hpGain} PV${u.asiGained > 0 ? ` · +${u.asiGained} pts` : ''})`,
              `✨ ${u.name} reached Level ${u.newLevel}! (+${u.hpGain} HP${u.asiGained > 0 ? ` · +${u.asiGained} pts` : ''})`,
              `✨ ${u.name} passe Niveau ${u.newLevel} ! (+${u.hpGain} PV${u.asiGained > 0 ? ` · +${u.asiGained} pts` : ''})`,
            ),
          );
        }
      }

      let nextStronghold = camp.stronghold;
      if (
        nextStronghold &&
        (resolution.supplyChanges.ammo || resolution.supplyChanges.materials)
      ) {
        const baseSup =
          nextStronghold.supplies ?? defaultBaseSuppliesForTheme(camp.world.primaryTheme);
        nextStronghold = {
          ...nextStronghold,
          supplies: {
            ...baseSup,
            ammo: Math.max(0, baseSup.ammo + (resolution.supplyChanges.ammo ?? 0)),
            materials: Math.max(0, baseSup.materials + (resolution.supplyChanges.materials ?? 0)),
          },
        };
      }

      let nextOrg = camp.organization;
      if (nextOrg && resolution.orgMoraleDelta !== 0) {
        nextOrg = {
          ...nextOrg,
          morale: Math.max(0, Math.min(100, nextOrg.morale + resolution.orgMoraleDelta)),
        };
      }

      persistActiveCampaign({
        ...camp,
        player: nextPlayer,
        codex: nextCodex,
        stronghold: nextStronghold,
        organization: nextOrg,
        activeClash: resolution.nextClash,
      });

      setArenaDiceRoll(diceRoll ?? null);
      setArenaBeats(beats);
      setArenaBattleNonce((n) => n + 1);
      if (
        nextPlayer.level > camp.player.level &&
        nextPlayer.dnd &&
        (nextPlayer.dnd.pendingSubclassChoice ||
          (nextPlayer.dnd.pendingAsiOrFeat ?? 0) > 0 ||
          nextPlayer.dnd.pendingEpicBoon)
      ) {
        setLevelUpModalOpen(true);
      }
      return;
    }

    const intent: ActionIntent =
      payload.kind === 'defend' || payload.kind === 'reposition'
        ? 'survival'
        : payload.kind === 'evidence'
          ? 'investigate'
          : beforeClash.archetype === 'social'
            ? 'diplomatic'
            : 'bold';
    const risk: ActionRisk =
      payload.kind === 'reposition' || payload.kind === 'defend'
        ? 'low'
        : 'high';
    const baseAttr =
      payload.attribute ?? inferActionAttribute(payload.label, intent);

    const clashHints = buildClashRollModifiers(
      camp,
      beforeClash,
      payload,
      baseAttr,
      settings.language,
    );
    const partyHelper = findPartyAdvantage(
      clashHints.attribute,
      camp.codex.npcs,
    );
    const effectiveAttrs = getEffectiveAttributes(camp.player);
    const resolvedRollMode =
      clashHints.grantAdvantage || partyHelper ? 'advantage' : 'normal';
    const resolvedSource = clashHints.advantageSource ?? partyHelper?.name;
    const needsRoll =
      payload.kind !== 'reposition' && payload.kind !== 'guild_support';

    const diceRoll = needsRoll
      ? resolveFateCheck(
          payload.label,
          intent,
          risk,
          camp.difficulty,
          camp.player.skills,
          true,
          camp.player.tension,
          {
            attributes: effectiveAttrs,
            skillLevels: camp.player.skillLevels,
            forcedAttribute: clashHints.attribute,
            rollMode: resolvedRollMode,
            advantageSource: resolvedSource,
            opposedLabel: clashHints.opposedLabel,
            dcOverride: clashHints.dcOverride,
            weatherType: camp.worldClock?.weatherType,
            lang: settings.language,
          },
        )
      : undefined;

    const resolution = resolveClashRound({
      campaign: camp,
      clash: beforeClash,
      actionText: payload.label,
      clashAction: payload,
      diceRoll,
      lang: settings.language,
    });

    const beats = extractClashChoreographyBeats(
      beforeClash,
      resolution,
      vfx,
      diceRoll,
      settings.language,
    );

    // Apply player vigor, tension & XP immediately so arena bars slide smoothly
    const nextVigor = Math.max(
      0,
      Math.min(
        camp.player.maxVigor,
        camp.player.vigor + resolution.playerVigorDelta,
      ),
    );
    const nextTension = Math.max(
      0,
      Math.min(94, camp.player.tension + resolution.playerTensionDelta),
    );

    // If physical vigor reached 0 outside social duels, mark battle defeat cleanly
    const finalClash =
      beforeClash.archetype !== 'social' &&
      nextVigor <= 0 &&
      resolution.nextClash.status === 'active'
        ? { ...resolution.nextClash, status: 'defeat' as const }
        : resolution.nextClash;

    const { nextPlayer } = applyStateChanges(
      {
        ...camp.player,
        vigor: nextVigor,
        tension: nextTension,
      },
      {
        xpGain: resolution.xpBonus,
        inspirationGain: diceRoll?.outcome === 'critical_success' ? 1 : 0,
      },
      camp.turnCount,
      { ruleset: camp.ruleset, difficulty: camp.difficulty, lang: settings.language },
    );

    // Sync party ally vigor + bond affinity
    let nextCodex = camp.codex;
    if (resolution.allyVigorUpdates.length > 0) {
      const updateMap = new Map(
        resolution.allyVigorUpdates.map((u) => [u.npcId, u]),
      );
      nextCodex = {
        ...camp.codex,
        npcs: camp.codex.npcs.map((n) => {
          const u = updateMap.get(n.id);
          if (!u) return n;
          const nextAff =
            resolution.affinityBonus > 0
              ? Math.max(-100, Math.min(100, (n.affinity ?? 0) + resolution.affinityBonus))
              : n.affinity;
          return {
            ...n,
            vigor: u.vigor,
            affinity: nextAff,
            relationship:
              typeof nextAff === 'number'
                ? deriveRelationshipFromAffinity(nextAff)
                : n.relationship,
            injuryNote: u.downed ? tr('Ferido no confronto recente', 'Wounded in recent clash', 'Blessé lors du dernier affrontement') : n.injuryNote,
          };
        }),
      };
    }
    if (resolution.xpBonus > 0) {
      const allyXp = awardCompanionsXp(nextCodex.npcs, resolution.xpBonus, {
        ruleset: camp.ruleset,
        difficulty: camp.difficulty,
        onlyInParty: true,
      });
      nextCodex = { ...nextCodex, npcs: allyXp.nextNpcs };
      for (const u of allyXp.leveledUp) {
        pushToast(
          'level',
          tr(
            `✨ ${u.name} subiu para Nível ${u.newLevel}! (+${u.hpGain} PV${u.asiGained > 0 ? ` · +${u.asiGained} pts` : ''})`,
            `✨ ${u.name} reached Level ${u.newLevel}! (+${u.hpGain} HP${u.asiGained > 0 ? ` · +${u.asiGained} pts` : ''})`,
            `✨ ${u.name} passe Niveau ${u.newLevel} ! (+${u.hpGain} PV${u.asiGained > 0 ? ` · +${u.asiGained} pts` : ''})`,
          ),
        );
      }
    }

    // Sync siege/guild supply costs & org morale
    let nextStronghold = camp.stronghold;
    if (
      nextStronghold &&
      (resolution.supplyChanges.ammo || resolution.supplyChanges.materials)
    ) {
      const baseSup =
        nextStronghold.supplies ??
        defaultBaseSuppliesForTheme(camp.world.primaryTheme);
      nextStronghold = {
        ...nextStronghold,
        supplies: {
          ...baseSup,
          ammo: Math.max(0, baseSup.ammo + (resolution.supplyChanges.ammo ?? 0)),
          materials: Math.max(
            0,
            baseSup.materials + (resolution.supplyChanges.materials ?? 0),
          ),
        },
      };
    }

    let nextOrg = camp.organization;
    if (nextOrg && resolution.orgMoraleDelta !== 0) {
      nextOrg = {
        ...nextOrg,
        morale: Math.max(0, Math.min(100, nextOrg.morale + resolution.orgMoraleDelta)),
      };
    }

    persistActiveCampaign({
      ...camp,
      player: nextPlayer,
      codex: nextCodex,
      stronghold: nextStronghold,
      organization: nextOrg,
      activeClash: finalClash,
    });

    setArenaDiceRoll(diceRoll ?? null);
    setArenaBeats(beats);
    setArenaBattleNonce((n) => n + 1);
  };

  /**
   * Closes the finished Battle Arena and fires ONE single cinematic AI story turn
   * narrating the whole battle climax, aftermath, loot, and consequences into the chronicle!
   */
  const handleFinishClashToStory = async () => {
    const camp = activeCampaignRef.current;
    const finished = camp?.activeClash;
    if (!camp || !finished || isFinishingClash) return;

    setIsFinishingClash(true);
    const meta = getClashArchetypeText(finished.archetype, settings.language);
    const outcomeWord =
      finished.status === 'victory'
        ? tr('VITÓRIA', 'VICTORY', 'VICTOIRE')
        : finished.status === 'escaped'
          ? tr('FUGA BEM-SUCEDIDA', 'SUCCESSFUL ESCAPE', 'FUITE RÉUSSIE')
          : tr('REVÉS / DERROTA', 'SETBACK / DEFEAT', 'REVERS / DÉFAITE');

    const logDigest = finished.roundLog
      .slice(-8)
      .map((l) => `[R${l.round}] ${l.summary}`)
      .join(' | ');

    // On D&D 5.2 victory while unconscious (0 PV), party stabilizes hero at 1 PV!
    const stabilizedPlayer =
      finished.status === 'victory' && camp.player.vigor <= 0 && isDndRuleset(camp)
        ? {
            ...camp.player,
            vigor: 1,
            dnd: camp.player.dnd
              ? {
                  ...camp.player.dnd,
                  deathSaves: { successes: 0, failures: 0, stabilized: false },
                  conditions: camp.player.dnd.conditions.filter((c) => c !== 'unconscious'),
                }
              : camp.player.dnd,
          }
        : camp.player;

    const clearedCamp: Campaign = {
      ...camp,
      player: stabilizedPlayer,
      status:
        stabilizedPlayer.vigor <= 0 && finished.archetype !== 'social'
          ? 'crisis_vigor'
          : 'active',
      activeClash: null,
    };

    persistActiveCampaign(clearedCamp);
    setArenaBossArtUrl(null);
    setArenaBeats([]);
    setArenaDiceRoll(null);
    setLastArenaTurnSnapshot(null);
    setIsFinishingClash(false);

    if (clearedCamp.status === 'crisis_vigor') {
      pushToast('crisis', tr('Vigor esgotado na batalha! Resolva a crise de sobrevivência.', 'Stamina/HP depleted in battle! Resolve the survival crisis.', 'Vigueur épuisée au combat ! Résolvez la crise de survie.'));
      return;
    }

    const summaryAction =
      finished.status === 'escaped'
        ? tr(
            `Concluí a fuga em "${finished.title}" (${finished.round} rodadas).`,
            `I completed the escape in "${finished.title}" (${finished.round} rounds).`,
            `J’ai réussi la fuite dans « ${finished.title} » (${finished.round} tours).`,
          )
        : finished.status === 'victory'
          ? tr(
              `Venci o confronto "${finished.title}" contra ${finished.enemies.map((e) => e.name).join(', ')} em ${finished.round} rodadas!`,
              `I won the clash "${finished.title}" against ${finished.enemies.map((e) => e.name).join(', ')} in ${finished.round} rounds!`,
              `J’ai remporté l’affrontement « ${finished.title} » contre ${finished.enemies.map((e) => e.name).join(', ')} en ${finished.round} tours !`,
            )
          : tr(
              `Sobrevivi ao revés em "${finished.title}" (${finished.round} rodadas).`,
              `I survived the setback in "${finished.title}" (${finished.round} rounds).`,
              `J’ai survécu au revers dans « ${finished.title} » (${finished.round} tours).`,
            );

    const extraNote = [
      `[TACTICAL BATTLE ARENA CONCLUDED — ${outcomeWord}]`,
      `Archetype: ${meta.label} | Title: ${finished.title} | Rounds: ${finished.round}`,
      `Enemies: ${finished.enemies.map((e) => `${e.name} (${e.hp}/${e.maxHp})`).join(', ')}`,
      `Key Battle Highlights: ${logDigest}`,
      `NARRATE THIS EPIC CLIMAX AND AFTERMATH in vivid literary prose/dialogue beats! Reward fitting loot/clues/canonFacts if victorious. Set vigorDelta = 0 and tensionDelta = 0 (already applied during battle).`,
    ].join('\n');

    await executeStoryTurn(
      clearedCamp,
      summaryAction,
      'bold',
      'safe',
      false,
      false,
      undefined,
      {
        skipStoryteller: true,
        extraPromptNote: extraNote,
      },
    );
  };

  const handleGenerateClashBossArt = async (enemy: ClashEnemy) => {
    const camp = activeCampaignRef.current;
    if (!camp || isGeneratingBossArt) return;
    setIsGeneratingBossArt(true);
    try {
      const res = await requestNpcPortrait(
        camp.world,
        {
          name: enemy.name,
          role: enemy.role,
          notes: `Dramatic JRPG boss battle portrait in ${camp.currentLocation}. Weaknesses: ${enemy.weaknesses.join(', ')}`,
        },
        settings,
        apiHealth,
      );
      if (res.dataUrl) {
        setArenaBossArtUrl(res.dataUrl);
      }
    } catch {
      pushToast('error', tr('Não foi possível gerar a arte do inimigo agora.', 'Could not generate enemy artwork right now.', 'Impossible de générer l’illustration de l’ennemi pour le moment.'));
    } finally {
      setIsGeneratingBossArt(false);
    }
  };

  const handleConvertChaseToCombat = () => {
    const camp = activeCampaignRef.current;
    if (!camp?.activeClash || camp.activeClash.archetype !== 'chase') return;
    const nextClash = convertChaseToCombat(camp.activeClash, camp, settings.language);
    persistActiveCampaign({
      ...camp,
      activeClash: nextClash,
    });
    pushToast('crisis', tr('⚔️ Encurralado! Perseguição convertida em Combate!', '⚔️ Cornered! Chase converted into Combat!', '⚔️ Acculé ! Poursuite convertie en Combat !'));
  };

  const handleRetreatFromClash = () => {
    const camp = activeCampaignRef.current;
    if (!camp?.activeClash || isBusy) return;
    const endedTitle = camp.activeClash.title;
    persistActiveCampaign({
      ...camp,
      activeClash: null,
    });
    setSuggestedClash(null);
    setArenaBossArtUrl(null);
    pushToast('info', tr(`Você recuou de "${endedTitle}" e voltou para a história.`, `You retreated from "${endedTitle}" and returned to the story.`, `Vous avez battu en retraite depuis « ${endedTitle} » et repris l’histoire.`));
  };

  const handleMoveItemStorage = (
    itemId: string,
    targetStorage: ItemStorageLocation,
  ) => {
    const camp = activeCampaignRef.current;
    if (!camp) return;
    const target = camp.player.inventory.find((i) => i.id === itemId);
    if (!target) return;

    const nextInventory = camp.player.inventory.map((i) => {
      if (i.id !== itemId) return i;
      return {
        ...i,
        storage: targetStorage,
        equipped: targetStorage === 'carry' ? i.equipped : false,
      };
    });

    const nextMaxVigor = computeMaxHpForRuleset(camp.ruleset, {
      ...camp.player,
      inventory: nextInventory,
    });

    persistActiveCampaign({
      ...camp,
      player: {
        ...camp.player,
        inventory: nextInventory,
        maxVigor: nextMaxVigor,
        vigor: Math.min(nextMaxVigor, camp.player.vigor),
      },
    });

    const destLabel =
      targetStorage === 'base'
        ? tr('Depósito da Base', 'Base Stash', 'Réserve de la Base')
        : targetStorage === 'vehicle'
          ? tr('Porta-Malas', 'Trunk / Cargo', 'Coffre / Soute')
          : tr('Mochila', 'Backpack', 'Sac à dos');
    pushToast('base', `${target.name} → ${destLabel}`);
  };

  const handleAutoOrganizeInventory = () => {
    const camp = activeCampaignRef.current;
    if (!camp) return;

    const base =
      camp.stronghold ??
      defaultStrongholdForTheme(
        camp.world.primaryTheme,
        camp.currentLocation,
        camp.language,
      );
    const supplies = {
      ...(base.supplies ??
        defaultBaseSuppliesForTheme(camp.world.primaryTheme)),
    };
    const vehicles: VehicleRecord[] = [...(base.vehicles ?? [])];

    let movedToBase = 0;
    let vehiclesPromoted = 0;
    const nextInventory: InventoryItem[] = [];

    for (const item of camp.player.inventory) {
      if (!item.equipped && isVehicleLikeItem(item.name)) {
        const exists = vehicles.some((v) =>
          vehiclesMatchName(v.name, item.name),
        );
        if (!exists) {
          vehicles.push({
            id: `veh_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            name: item.name,
            kind: tr('Veículo / Frota', 'Vehicle / Fleet', 'Véhicule / Flotte'),
            fuel: 80,
            condition: 100,
            note: item.note,
          });
        }
        vehiclesPromoted += 1;
        continue;
      }

      if (
        !item.equipped &&
        (item.storage ?? 'carry') === 'carry' &&
        inferItemStorage(item.name, item.category, item.quantity) === 'base'
      ) {
        nextInventory.push({ ...item, storage: 'base' });
        movedToBase += 1;
        const lower = item.name.toLowerCase();
        if (/(combust[ií]vel|gasolina|diesel|gal[aã]o|gal[oõ]es|fuel)/i.test(lower)) {
          supplies.fuel += Math.max(1, item.quantity);
        } else if (/(muni[cç][aã]o|ammo|cartucho|balas)/i.test(lower)) {
          supplies.ammo += Math.max(20, item.quantity * 20);
        } else if (/(provis[oõ]es|comida|ra[cç][aã]o|enlatad|filtro.*água|food)/i.test(lower)) {
          supplies.food += Math.max(3, item.quantity * 2);
        } else if (/(m[eé]dic|trauma|primeiros socorros|rem[eé]dio|medkit)/i.test(lower)) {
          supplies.meds += Math.max(1, item.quantity);
        } else if (/(ferrag|corrent|solar|gerador|pe[cç]a|material)/i.test(lower)) {
          supplies.materials += Math.max(3, item.quantity * 2);
        }
      } else {
        nextInventory.push(item);
      }
    }

    if (movedToBase === 0 && vehiclesPromoted === 0) {
      pushToast('info', tr('Sua mochila já está bem organizada!', 'Your backpack is already well organized!', 'Votre sac à dos est déjà bien organisé !'));
      return;
    }

    persistActiveCampaign({
      ...camp,
      player: {
        ...camp.player,
        inventory: nextInventory,
      },
      stronghold: {
        ...base,
        supplies,
        vehicles,
      },
    });

    const parts: string[] = [];
    if (movedToBase > 0) parts.push(`${movedToBase} ${tr('item(ns) → Base', 'item(s) → Base', 'objet(s) → Base')}`);
    if (vehiclesPromoted > 0) parts.push(`${vehiclesPromoted} ${tr('veículo(s) → Garagem', 'vehicle(s) → Garage', 'véhicule(s) → Garage')}`);
    pushToast('base', `${tr('Auto-organizado:', 'Auto-organized:', 'Organisation auto :')} ${parts.join(' · ')}`);
  };

  const handleAdjustSupply = (supply: SupplyType, delta: number) => {
    const camp = activeCampaignRef.current;
    if (!camp) return;
    const base =
      camp.stronghold ??
      defaultStrongholdForTheme(
        camp.world.primaryTheme,
        camp.currentLocation,
        camp.language,
      );
    const supplies = {
      ...(base.supplies ??
        defaultBaseSuppliesForTheme(camp.world.primaryTheme)),
    };
    supplies[supply] = Math.max(0, (supplies[supply] ?? 0) + Math.round(delta));

    persistActiveCampaign({
      ...camp,
      stronghold: {
        ...base,
        supplies,
      },
    });
  };

  const handleRefuelVehicle = (vehicleId: string) => {
    const camp = activeCampaignRef.current;
    if (!camp || !camp.stronghold) return;
    const supplies = {
      ...(camp.stronghold.supplies ??
        defaultBaseSuppliesForTheme(camp.world.primaryTheme)),
    };
    if ((supplies.fuel ?? 0) <= 0) {
      pushToast('error', tr('Sem combustível disponível no estoque da base.', 'No fuel available in base supplies.', 'Aucun carburant disponible dans la réserve de la base.'));
      return;
    }
    const target = (camp.stronghold.vehicles ?? []).find(
      (v) => v.id === vehicleId,
    );
    if (!target || target.fuel >= 100) return;

    supplies.fuel = Math.max(0, supplies.fuel - 1);
    const nextVehicles = (camp.stronghold.vehicles ?? []).map((v) =>
      v.id === vehicleId ? { ...v, fuel: Math.min(100, v.fuel + 25) } : v,
    );
    persistActiveCampaign({
      ...camp,
      stronghold: {
        ...camp.stronghold,
        supplies,
        vehicles: nextVehicles,
      },
    });
    pushToast('base', `${target.name} ${tr('abastecido (+25% tanque)', 'refueled (+25% tank)', 'ravitaillé (+25% réservoir)')}`);
  };

  const handleUpsertVehicle = (draft: VehicleRecord) => {
    const camp = activeCampaignRef.current;
    if (!camp || !draft.name.trim()) return;
    const stronghold =
      camp.stronghold ??
      defaultStrongholdForTheme(
        camp.world.primaryTheme,
        camp.currentLocation,
        camp.language,
      );
    const list = stronghold.vehicles ?? [];
    const normalized: VehicleRecord = {
      id: draft.id || `veh_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: draft.name.trim(),
      kind: draft.kind.trim() || tr('Veículo / Transporte', 'Vehicle / Transport', 'Véhicule / Transport'),
      fuel: Math.max(0, Math.min(100, Math.round(draft.fuel))),
      condition: Math.max(0, Math.min(100, Math.round(draft.condition))),
      note: draft.note?.trim() || undefined,
    };
    const exists = list.some((v) => v.id === normalized.id);
    const nextVehicles = exists
      ? list.map((v) => (v.id === normalized.id ? normalized : v))
      : [...list, normalized];

    persistActiveCampaign({
      ...camp,
      stronghold: {
        ...stronghold,
        vehicles: nextVehicles,
      },
    });
    pushToast(
      'base',
      exists
        ? `${tr('Veículo atualizado:', 'Vehicle updated:', 'Véhicule mis à jour :')} ${normalized.name}`
        : `${tr('Veículo adicionado à Garagem:', 'Vehicle added to Garage:', 'Véhicule ajouté au Garage :')} ${normalized.name}`,
    );
  };

  const handleRemoveVehicle = (vehicleId: string) => {
    const camp = activeCampaignRef.current;
    if (!camp || !camp.stronghold) return;
    const target = (camp.stronghold.vehicles ?? []).find((v) => v.id === vehicleId);
    if (!target) return;
    const nextVehicles = (camp.stronghold.vehicles ?? []).filter(
      (v) => v.id !== vehicleId,
    );
    const nextOrganization = camp.organization
      ? {
          ...camp.organization,
          operations: camp.organization.operations.map((op) =>
            op.assignedVehicleId === vehicleId
              ? { ...op, assignedVehicleId: undefined }
              : op,
          ),
        }
      : camp.organization;
    persistActiveCampaign({
      ...camp,
      stronghold: {
        ...camp.stronghold,
        vehicles: nextVehicles,
      },
      organization: nextOrganization,
    });
    pushToast('base', `${tr('Veículo removido da Garagem:', 'Vehicle removed from Garage:', 'Véhicule retiré du Garage :')} ${target.name}`);
  };

  const handleConfirmRest = async (payload: RestChoicePayload) => {
    const camp = activeCampaignRef.current;
    if (!camp || isBusy || camp.status !== 'active') return;
    if (camp.activeClash?.status === 'active') {
      pushToast('error', tr('Não é possível descansar no meio de um Confronto Tático!', 'Cannot rest during a Tactical Clash!', 'Impossible de se reposer au milieu d’un affrontement tactique !'));
      return;
    }

    const currentClock =
      camp.worldClock ??
      defaultWorldClockForTheme(camp.world.primaryTheme, camp.language);

    const dndMode = isDndRuleset(camp);
    const isShort = payload.kind === 'short';
    const shortCap = dndMode
      ? getDifficultyBalance(camp.difficulty).shortRestMaxPerDay
      : MAX_SHORT_RESTS_PER_DAY;
    if (shortCap !== null && isShort && (currentClock.shortRestsUsedToday ?? 0) >= shortCap) {
      pushToast(
        'error',
        dndMode
          ? tr(
              `Modo Honra: você já usou seus ${shortCap} Descansos Curtos de hoje.`,
              `Honor Mode: you have already used your ${shortCap} Short Rests today.`,
              `Mode Honneur : vous avez déjà utilisé vos ${shortCap} Repos courts aujourd’hui.`,
            )
          : tr(
              `Você já usou seus ${shortCap} Descansos Curtos de hoje.`,
              `You have already used your ${shortCap} Short Rests today.`,
              `Vous avez déjà utilisé vos ${shortCap} Repos courts aujourd’hui.`,
            ),
      );
      return;
    }

    const hasMedbay = Boolean(
      camp.stronghold?.upgrades.some((u) => u.id === 'medbay'),
    );

    const nextClock: WorldClock = isShort
      ? {
          ...advanceClockByMinutes(currentClock, dndMode ? 60 : 90, { lang: settings.language }),
          shortRestsUsedToday:
            shortCap !== null
              ? Math.min(shortCap, (currentClock.shortRestsUsedToday ?? 0) + 1)
              : (currentClock.shortRestsUsedToday ?? 0) + 1,
        }
      : advanceClockToNextMorning(currentClock);

    const tensionDrop = isShort ? 8 : 20;
    let nextPlayer: PlayerState;
    let restSummaryBadge = '';

    if (dndMode && camp.player.dnd) {
      if (isShort) {
        const sr = applyDnd2024ShortRest(
          camp.player,
          payload.hitDiceToSpend ?? 0,
          camp.difficulty,
          camp.codex.npcs,
          settings.language,
        );
        nextPlayer = {
          ...sr.nextPlayer,
          tension: Math.max(0, camp.player.tension - tensionDrop),
        };
        restSummaryBadge = [
          sr.healedHp > 0 ? `+${sr.healedHp} ${tr('PV', 'HP', 'PV')}` : null,
          ...sr.rechargedNotes,
        ]
          .filter(Boolean)
          .join(' · ') || tr('Fôlego renovado (1h)', 'Breath renewed (1h)', 'Souffle repris (1h)');
      } else {
        const lr = applyDnd2024LongRest(
          camp.player,
          hasMedbay,
          camp.difficulty,
          camp.codex.npcs,
          settings.language,
        );
        nextPlayer = {
          ...lr.nextPlayer,
          tension: Math.max(0, camp.player.tension - tensionDrop),
        };
        restSummaryBadge = lr.notes.join(' · ');
      }
    } else {
      const vigorGain = isShort ? 20 : hasMedbay ? 80 : 55;
      const nextVigor = Math.min(camp.player.maxVigor, camp.player.vigor + vigorGain);
      const actualVigorGain = nextVigor - camp.player.vigor;
      nextPlayer = {
        ...camp.player,
        vigor: nextVigor,
        tension: Math.max(0, camp.player.tension - tensionDrop),
      };
      restSummaryBadge = `+${actualVigorGain} ${tr('Vigor', 'Stamina', 'Vigueur')}`;
    }

    if (payload.focus === 'train' && payload.skillName?.trim()) {
      const trained = applyStateChanges(
        nextPlayer,
        {
          skillTraining: [
            {
              name: payload.skillName.trim(),
              xpGain: isShort ? 25 : 45,
            },
          ],
        },
        camp.turnCount,
        {
          hasTrainingStation: Boolean(
            camp.stronghold?.upgrades.some((u) => u.id === 'training'),
          ),
          ruleset: camp.ruleset,
          difficulty: camp.difficulty,
          lang: settings.language,
        },
      );
      nextPlayer = trained.nextPlayer;
    }

    // Long Rest restores living party NPCs to full HP, resets Rank 5 Sacrifice Shield & triggers daily org upkeep!
    let nextCodex = camp.codex;
    let nextOrg = camp.organization;
    let nextStronghold = camp.stronghold;
    if (!isShort) {
      nextCodex = {
        ...camp.codex,
        npcs: camp.codex.npcs.map((n) => ({
          ...n,
          sacrificeShieldUsed: false,
          ...(n.inParty && n.status === 'alive'
            ? { vigor: n.maxVigor ?? n.vigor, injuryNote: undefined }
            : {}),
        })),
      };
      if (nextOrg && nextClock.day > (nextOrg.lastUpkeepDay ?? 1)) {
        const baseSupplies =
          nextStronghold?.supplies ?? defaultBaseSuppliesForTheme(camp.world.primaryTheme);
        const upkeep = processDailyOrgUpkeep(
          nextOrg,
          nextCodex.npcs,
          baseSupplies,
          nextPlayer.currency?.amount ?? 0,
          nextCodex.factions,
          nextClock.day,
          camp.turnCount,
          settings.language,
        );
        nextOrg = upkeep.nextOrg;
        nextCodex = { ...nextCodex, npcs: upkeep.nextNpcs };
        if (nextStronghold) {
          nextStronghold = { ...nextStronghold, supplies: upkeep.nextSupplies };
        }
        nextPlayer = {
          ...nextPlayer,
          currency: {
            ...nextPlayer.currency,
            amount: upkeep.nextCurrencyAmount,
          },
        };
      }

      const activeBase =
        nextStronghold ??
        defaultStrongholdForTheme(
          camp.world.primaryTheme,
          camp.currentLocation,
          camp.language,
        );
      const baseTick = processStrongholdDailyTick(
        activeBase,
        nextCodex.npcs,
        nextOrg?.heat ?? 0,
        nextClock.day,
        camp.world.primaryTheme,
        settings.language,
      );
      nextStronghold = baseTick.nextStronghold;
      nextCodex = { ...nextCodex, npcs: baseTick.nextNpcs };
      if (baseTick.summary) {
        pushToast(
          'base',
          `${activeBase.name}: ${baseTick.summary}`,
        );
      }
      if (baseTick.triggerSiegeAlert) {
        setSuggestedClash({
          archetype: 'siege',
          title: tr(
            `Cerco a ${activeBase.name}`,
            `Siege of ${activeBase.name}`,
            `Siège de ${activeBase.name}`,
          ),
          reason: tr(
            `A Ameaça Externa (${baseTick.nextStronghold.threat ?? 60}%) superou a Defesa (${baseTick.nextStronghold.defense}%)!`,
            `External Threat (${baseTick.nextStronghold.threat ?? 60}%) exceeded Defense (${baseTick.nextStronghold.defense}%)!`,
            `La Menace (${baseTick.nextStronghold.threat ?? 60} %) a dépassé la Défense (${baseTick.nextStronghold.defense} %) !`,
          ),
        });
        pushToast(
          'crisis',
          tr(
            `⚠️ Alerta de Cerco em ${activeBase.name}! A Ameaça superou a Defesa da Base.`,
            `⚠️ Siege Alert at ${activeBase.name}! Threat exceeded Base Defense.`,
            `⚠️ Alerte de Siège à ${activeBase.name} ! La Menace dépasse la Défense.`,
          ),
        );
      }
    }

    // Companion Bond activity in Camp / Rest
    let campBondNote = '';
    if (payload.focus === 'companion' && payload.companionName) {
      const targetNpc = nextCodex.npcs.find((n) => n.name === payload.companionName);
      if (targetNpc) {
        const bKind: CampInteractionKind = payload.companionInteractionKind ?? 'campfire_talk';
        if (bKind === 'spar_train') {
          const xpRes = awardCompanionsXp(nextCodex.npcs, 120, {
            ruleset: camp.ruleset,
            difficulty: camp.difficulty,
            targetNpcIds: [targetNpc.id],
          });
          nextCodex = {
            ...nextCodex,
            npcs: xpRes.nextNpcs.map((n) => {
              if (n.id !== targetNpc.id) return n;
              const draft: NpcRecord = {
                ...n,
                affinity: Math.min(100, (n.affinity ?? 0) + 5),
                wantsCampTalk: false,
                lastCampTalkTurn: camp.turnCount,
                bondMemories: [
                  { turn: camp.turnCount, text: tr('Treinou em dupla no acampamento (+120 XP, +5 afinidade).', 'Sparred together in camp (+120 XP, +5 affinity).', 'Entraînement en duo au camp (+120 XP, +5 affinité).'), approved: true },
                  ...(n.bondMemories ?? []),
                ].slice(0, 15),
              };
              return { ...draft, bondRank: computeBondRank(draft) };
            }),
          };
          campBondNote = `${targetNpc.name}: ${tr('Treino (+120 XP, +5 afin.)', 'Sparring (+120 XP, +5 aff.)', 'Entraînement (+120 XP, +5 aff.)')}`;
        } else {
          const arc = resolveCompanionPersonalArc(targetNpc, camp.world.primaryTheme, settings.language);
          let affGain = bKind === 'resolve_tension' ? 10 : bKind === 'romance_advance' ? 8 : bKind === 'loyalty_request' ? 5 : 6;
          let nextArc = { ...arc };
          let nextRom = targetNpc.romanceStatus;
          let memText = `${tr('Conversa na pausa sobre', 'Rest talk about', 'Discussion pendant la pause sur')} ${arc.secretHint}`;
          if (bKind === 'campfire_talk' && nextArc.stage === 'locked') {
            nextArc.stage = 'secret_known';
          } else if (bKind === 'resolve_tension') {
            memText = tr('Conversa franca que dissolveu tensões antigas (+10 afinidade).', 'Candid talk that eased old tensions (+10 affinity).', 'Discussion franche qui a apaisé d’anciennes tensions (+10 affinité).');
          } else if (bKind === 'loyalty_request') {
            if (nextArc.stage === 'locked' || nextArc.stage === 'secret_known') {
              const qId = nextArc.questId ?? `quest_bond_${targetNpc.id}_${Date.now().toString(36)}`;
              const qTitle = nextArc.questTitle ?? `${tr('Lealdade', 'Loyalty', 'Loyauté')} (${targetNpc.name}): ${nextArc.title}`;
              nextArc = { ...nextArc, stage: 'quest_active', questId: qId, questTitle: qTitle };
              if (!nextPlayer.quests.some((q) => q.id === qId || q.title === qTitle)) {
                nextPlayer = {
                  ...nextPlayer,
                  quests: [
                    {
                      id: qId,
                      title: qTitle,
                      description: `${nextArc.secretHint} ${tr(`Ajude ${targetNpc.name} a resolver esta questão pessoal.`, `Help ${targetNpc.name} resolve this personal matter.`, `Aidez ${targetNpc.name} à résoudre cette affaire personnelle.`)}`,
                      status: 'active',
                    },
                    ...nextPlayer.quests,
                  ],
                };
              }
            }
            memText = tr(
              `Compromisso com a Missão de Lealdade "${nextArc.title}".`,
              `Committed to Loyalty Quest "${nextArc.title}".`,
              `Engagement envers la quête de loyauté « ${nextArc.title} ».`,
            );
          } else if (bKind === 'romance_advance') {
            const curRom = inferEffectiveRomanceStatus(targetNpc);
            nextRom =
              curRom === 'none' || curRom === 'broken'
                ? 'flirt'
                : curRom === 'flirt'
                  ? 'dating'
                  : curRom;
            memText = `${tr('Momento romântico compartilhado', 'Shared romantic moment', 'Moment romantique partagé')} (${getRomanceText(nextRom, settings.language).label}).`;
          }
          nextCodex = {
            ...nextCodex,
            npcs: nextCodex.npcs.map((n) => {
              if (n.id !== targetNpc.id) return n;
              const draft: NpcRecord = {
                ...n,
                affinity: Math.min(100, (n.affinity ?? 0) + affGain),
                romanceStatus: nextRom ?? n.romanceStatus,
                relationship:
                  nextRom === 'dating'
                    ? ('romance' as const)
                    : nextRom === 'exclusive' || nextRom === 'open'
                      ? ('partner' as const)
                      : n.relationship,
                personalArc: nextArc,
                wantsCampTalk: false,
                lastCampTalkTurn: camp.turnCount,
                bondMemories: [
                  { turn: camp.turnCount, text: memText, approved: true },
                  ...(n.bondMemories ?? []),
                ].slice(0, 15),
              };
              return { ...draft, bondRank: computeBondRank(draft) };
            }),
          };
          campBondNote = `${targetNpc.name}: ${getCampInteractionText(bKind, settings.language).short} (+${affGain} ${tr('afin.', 'aff.', 'aff.')})`;
        }
        if (campBondNote) {
          restSummaryBadge = `${restSummaryBadge} · ${campBondNote}`;
        }
      }
    }

    const restedCamp: Campaign = {
      ...camp,
      worldClock: nextClock,
      player: nextPlayer,
      codex: nextCodex,
      organization: nextOrg,
      stronghold: nextStronghold,
    };

    const restLabel = isShort
      ? tr('Descanso Curto', 'Short Rest', 'Repos court')
      : tr('Descanso Longo', 'Long Rest', 'Repos long');
    const timeLabel = `${tr('Dia', 'Day', 'Jour')} ${nextClock.day} · ${formatClockTime(nextClock.hour, nextClock.minute)}`;
    pushToast(
      'time',
      `${restLabel} (${timeLabel}) · ${restSummaryBadge}`,
    );

    if (!payload.narrateScene) {
      const sysEntry: StoryEntry = {
        id: `entry_rest_silent_${Date.now()}`,
        role: 'system',
        turn: camp.turnCount,
        text: `${restLabel} ${tr('em', 'at', 'à')} ${camp.currentLocation} → ${timeLabel} (${restSummaryBadge}).`,
        timestamp: Date.now(),
      };
      persistActiveCampaign({
        ...restedCamp,
        entries: [...restedCamp.entries, sysEntry],
      });
      return;
    }

    const focusActionMap = {
      quiet: isShort
        ? tr(
            `Fazer uma breve pausa para recuperar o fôlego em ${camp.currentLocation}`,
            `Take a brief break to catch my breath in ${camp.currentLocation}`,
            `Faire une courte pause pour reprendre mon souffle à ${camp.currentLocation}`,
          )
        : tr(
            `Descansar até o amanhecer do Dia ${nextClock.day} em ${camp.currentLocation}`,
            `Rest until dawn of Day ${nextClock.day} in ${camp.currentLocation}`,
            `Me reposer jusqu’à l’aube du Jour ${nextClock.day} à ${camp.currentLocation}`,
          ),
      companion: payload.companionName
        ? tr(
            `Aproveitar a pausa para conversar com ${payload.companionName}`,
            `Use the break to talk with ${payload.companionName}`,
            `Profiter de la pause pour discuter avec ${payload.companionName}`,
          )
        : tr(
            'Aproveitar a pausa para conversar com o grupo',
            'Use the break to talk with the party',
            'Profiter de la pause pour discuter avec le groupe',
          ),
      train: payload.skillName
        ? tr(
            `Usar a pausa para treinar ${payload.skillName}`,
            `Use the break to train ${payload.skillName}`,
            `Profiter de la pause pour entraîner ${payload.skillName}`,
          )
        : tr(
            'Usar a pausa para treinar minhas habilidades',
            'Use the break to train my skills',
            'Profiter de la pause pour entraîner mes compétences',
          ),
      refuge: tr(
        `Usar a pausa para organizar suprimentos e verificar a segurança em ${camp.currentLocation}`,
        `Use the break to organize supplies and check security in ${camp.currentLocation}`,
        `Profiter de la pause pour organiser les provisions et vérifier la sécurité à ${camp.currentLocation}`,
      ),
    };

    const visibleRestAction = payload.customNote
      ? `${focusActionMap[payload.focus]}: ${payload.customNote}`
      : focusActionMap[payload.focus];

    await executeStoryTurn(
      restedCamp,
      visibleRestAction,
      'survival',
      'safe',
      false,
      false,
      'wis',
      {
        extraPromptNote: `[PAUSA / ${isShort ? 'DESCANSO CURTO (+1h30)' : 'DESCANSO LONGO (ATÉ 07:30 DO DIA SEGUINTE)'}: Mantenha total coerência com o local atual (${camp.currentLocation}), o gênero da história e o horário (${timeLabel}, clima ${nextClock.weather}). NÃO invente acampamento medieval se a história for urbana/moderna! Foco escolhido pelo jogador: ${payload.focus}${
          payload.companionName ? ` com ${payload.companionName}` : ''
        }${payload.skillName ? ` treinando ${payload.skillName}` : ''}${
          payload.customNote ? `. Nota do jogador: ${payload.customNote}` : ''
        }${
          nextClock.countdown
            ? `. Contagem regressiva ativa: ${nextClock.countdown.daysLeft}d para ${nextClock.countdown.label}.`
            : ''
        }]`,
      },
    );
  };

  const handleToggleSpeakEntry = async (entryId: string, text: string) => {
    if (speakingEntryId === entryId) {
      stopSpeechPlayback();
      return;
    }

    stopSpeechPlayback();
    const camp = activeCampaignRef.current;
    if (!camp) return;

    setLoadingSpeechEntryId(entryId);
    try {
      const res = await requestSceneSpeech(
        entryId,
        text,
        camp.language,
        camp.world.primaryTheme,
        settings,
        apiHealth,
      );

      if (res?.dataUrl) {
        const audio = new Audio(res.dataUrl);
        speechAudioRef.current = audio;
        setSpeakingEntryId(entryId);
        audio.onended = () => {
          setSpeakingEntryId((cur) => (cur === entryId ? null : cur));
          speechAudioRef.current = null;
        };
        audio.onerror = () => {
          setSpeakingEntryId(null);
          speechAudioRef.current = null;
        };
        await audio.play();
      } else if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        // Offline / Demo Mode browser speech fallback
        const utter = new SpeechSynthesisUtterance(text);
        utter.lang =
          camp.language === 'en'
            ? 'en-US'
            : camp.language === 'fr'
              ? 'fr-FR'
              : 'pt-BR';
        utter.rate = 0.96;
        utter.onend = () => {
          setSpeakingEntryId((cur) => (cur === entryId ? null : cur));
        };
        utter.onerror = () => setSpeakingEntryId(null);
        setSpeakingEntryId(entryId);
        window.speechSynthesis.speak(utter);
      } else {
        pushToast('error', tr('Narração em voz indisponível neste navegador.', 'Voice narration unavailable in this browser.', 'Narration vocale indisponible dans ce navigateur.'));
      }
    } catch (err) {
      pushToast(
        'error',
        err instanceof Error ? err.message : tr('Falha ao gerar narração em voz.', 'Failed to generate voice narration.', 'Échec de la génération de narration vocale.'),
      );
      setSpeakingEntryId(null);
    } finally {
      setLoadingSpeechEntryId(null);
    }
  };

  const handleAddMediaAsset = (asset: MediaAsset) => {
    const camp = activeCampaignRef.current;
    if (!camp) return;
    persistActiveCampaign({
      ...camp,
      mediaAssets: [asset, ...(camp.mediaAssets ?? [])],
    });
    pushToast(
      'info',
      `${tr('Imagem salva na Galeria:', 'Saved to Media Pack:', 'Ajouté à la Galerie :')} ${asset.subject}`,
    );
  };

  const handleDeleteMediaAsset = (assetId: string) => {
    const camp = activeCampaignRef.current;
    if (!camp) return;
    persistActiveCampaign({
      ...camp,
      mediaAssets: (camp.mediaAssets ?? []).filter((a) => a.id !== assetId),
    });
  };

  const handleToggleMediaAutoCache = (enabled: boolean) => {
    const camp = activeCampaignRef.current;
    if (!camp) return;
    persistActiveCampaign({
      ...camp,
      mediaPackAutoCacheAi: enabled,
    });
  };

  const handleImportMediaPack = (imported: MediaAsset[]) => {
    const camp = activeCampaignRef.current;
    if (!camp) return;
    const existingUrls = new Set((camp.mediaAssets ?? []).map((a) => a.url));
    const uniqueNew = imported.filter((a) => !existingUrls.has(a.url));
    persistActiveCampaign({
      ...camp,
      mediaAssets: [...uniqueNew, ...(camp.mediaAssets ?? [])],
    });
    pushToast(
      'save',
      `${uniqueNew.length} ${tr('imagens importadas para a Galeria.', 'images imported to Media Pack.', 'images importées dans la Galerie.')}`,
    );
  };

  const handleTravelFromMap = (loc: LocationRecord) => {
    if (activeCampaignRef.current?.activeClash?.status === 'active') {
      pushToast('error', tr('Encerre ou recue do Confronto Tático antes de viajar pelo Atlas!', 'End or retreat from the Tactical Clash before traveling on the Atlas!', 'Terminez ou fuyez l’affrontement tactique avant de voyager sur l’Atlas !'));
      return;
    }
    void handleSendAction(tr(`Viajar até ${loc.name}`, `Travel to ${loc.name}`, `Voyager vers ${loc.name}`), 'investigate', 'safe', false, false, 'wis');
  };

  const handleCreateSaveSlot = async (slotName: string) => {
    const camp = activeCampaignRef.current;
    if (!camp) return;
    const updatedSlots = await createSaveSlotAsync(camp, slotName);
    setSaveSlots(updatedSlots);
    pushToast('save', `${tr('Ponto salvo:', 'Checkpoint saved:', 'Point sauvegardé :')} ${slotName}`);
  };

  const handleLoadSaveSlot = (slot: SaveSlot) => {
    const restored: Campaign = {
      ...structuredClone(slot.snapshot),
      interactionId: undefined,
      updatedAt: Date.now(),
    };
    setSuggestedClash(null);
    persistActiveCampaign(restored);
    setSavesOpen(false);
    setPulseSecondsLeft(settings.livingWorldSeconds);
    setPulsePaused(false);
    pushToast('save', `${tr('Save carregado:', 'Save loaded:', 'Sauvegarde chargée :')} ${slot.name} ${tr('(memória do mundo restaurada)', '(world memory restored)', '(mémoire du monde restaurée)')}`);
  };

  const handleDeleteSaveSlot = async (slotId: string) => {
    const camp = activeCampaignRef.current;
    const updatedSlots = await deleteSaveSlotAsync(slotId, camp?.id);
    setSaveSlots(updatedSlots);
    pushToast('info', tr('Ponto salvo removido.', 'Saved checkpoint removed.', 'Point sauvegardé supprimé.'));
  };

  const handleTypingActivity = useCallback(() => {
    setPulseSecondsLeft(settings.livingWorldSeconds);
  }, [settings.livingWorldSeconds]);

  const handleChangeCampaignDifficulty = (difficulty: DifficultyId) => {
    if (!activeCampaign) return;
    const oldMax = Math.max(1, activeCampaign.player.maxVigor);
    const pct = Math.max(0, Math.min(1, activeCampaign.player.vigor / oldMax));
    const newMax = computeMaxHpForRuleset(
      activeCampaign.ruleset,
      activeCampaign.player,
      difficulty,
    );
    const nextVigor =
      activeCampaign.player.vigor <= 0
        ? 0
        : Math.max(1, Math.min(newMax, Math.round(newMax * pct)));
    persistActiveCampaign({
      ...activeCampaign,
      difficulty,
      player: {
        ...activeCampaign.player,
        maxVigor: newMax,
        vigor: nextVigor,
      },
    });
    const labelMap: Record<DifficultyId, string> = {
      easy: tr('Fácil (Explorador)', 'Easy (Explorer)', 'Facile (Explorateur)'),
      normal: 'Normal',
      hard: tr('Difícil (+15% XP)', 'Hard (+15% XP)', 'Difficile (+15% XP)'),
      insane: tr('Insano (+25% XP)', 'Insane (+25% XP)', 'Insensé (+25% XP)'),
      'good-luck': tr('Boa Sorte · Modo Honra (+40% XP)', 'Good Luck · Honor Mode (+40% XP)', 'Bonne Chance · Mode Honneur (+40% XP)'),
    };
    pushToast('info', `${tr('Dificuldade alterada para:', 'Difficulty changed to:', 'Difficulté passée à :')} ${labelMap[difficulty] ?? difficulty}`);
  };

  const handleImportCampaign = (rawJson: string) => {
    try {
      const imported = parseImportedCampaign(rawJson);
      void saveCampaignAsync(imported).then((updated) => {
        setCampaigns(updated);
        pushToast('save', `${tr('Crônica importada:', 'Chronicle imported:', 'Chronique importée :')} ${imported.world.title}`);
      });
    } catch {
      pushToast('error', tr('Arquivo JSON inválido para campanha MYTHOS.', 'Invalid JSON file for a MYTHOS campaign.', 'Fichier JSON invalide pour une campagne MYTHOS.'));
    }
  };

  const usingGemini = shouldUseGemini(settings, apiHealth);

  const canRerollLastTurn = Boolean(
    activeCampaign &&
      lastTurnMeta?.diceRoll &&
      !lastTurnMeta.diceRoll.rerolledWithInspiration &&
      (activeCampaign.player.inspiration ?? 1) > 0 &&
      (lastTurnMeta.diceRoll.outcome === 'failure' ||
        lastTurnMeta.diceRoll.outcome === 'critical_failure' ||
        lastTurnMeta.diceRoll.outcome === 'partial'),
  );

  const handleToggleLeftRail = () => {
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setMobileRightHudOpen(false);
      setMobileLeftRailOpen((o) => !o);
      return;
    }
    setLeftRailMode((prev) =>
      prev === 'compact' ? 'pinned' : prev === 'pinned' ? 'hidden' : 'compact',
    );
  };

  const handleToggleRightHud = () => {
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setMobileLeftRailOpen(false);
      setMobileRightHudOpen((o) => !o);
      return;
    }
    setFocusMode((f) => !f);
  };

  const handleOpenDocs = (articleId?: string) => {
    if (view === 'docs') {
      setView(docsReturnView);
      return;
    }
    setDocsReturnView(view);
    setDocsInitialArticleId(articleId);
    setMobileLeftRailOpen(false);
    setMobileRightHudOpen(false);
    setView('docs');
  };

  const handleReturnFromDocs = () => {
    if (docsReturnView === 'stage' && activeCampaign) {
      setView('stage');
    } else if (docsReturnView === 'forge') {
      setView('forge');
    } else {
      setView('home');
    }
  };

  const activeSagaId = activeCampaign?.timeline?.sagaId ?? (activeCampaign ? `saga_${activeCampaign.id}` : null);
  const activeSagaBranchCount = activeSagaId
    ? Math.max(
        1,
        campaigns.filter(
          (c) => (c.timeline?.sagaId ?? `saga_${c.id}`) === activeSagaId,
        ).length,
      )
    : 1;

  const bgStyle = settings.backgroundStyle ?? 'aurora_gemini';
  const activeBgTheme =
    view === 'stage' && activeCampaign
      ? activeCampaign.world.primaryTheme
      : previewTheme;

  return (
    <I18nProvider language={settings.language}>
      <div
      className={
        view === 'stage'
          ? 'relative isolate flex h-dvh flex-col overflow-hidden'
          : 'relative isolate min-h-dvh'
      }
    >
      {bgStyle === 'classic' ? (
        <>
          <div className="mythos-ambient" />
          <div className="mythos-grain" />
        </>
      ) : (
        <AuroraBackground
          variant={bgStyle}
          theme={activeBgTheme}
          colorMode={settings.colorMode}
        />
      )}
      {view === 'stage' && activeCampaign ? (
        <WeatherAtmosphere
          weatherType={activeCampaign.worldClock?.weatherType}
          period={activeCampaign.worldClock?.period}
          enabled={settings.weatherEffectsEnabled}
        />
      ) : null}

      <TopBar
        view={view}
        campaign={activeCampaign}
        settings={settings}
        usingGemini={usingGemini}
        isOnline={pwa.isOnline}
        leftRailMode={leftRailMode}
        rightHudOpen={!focusMode}
        onBackHome={() => {
          stopSpeechPlayback();
          setMobileLeftRailOpen(false);
          setMobileRightHudOpen(false);
          setView('home');
        }}
        onToggleLeftRail={handleToggleLeftRail}
        onToggleRightHud={handleToggleRightHud}
        onOpenClock={() => setClockOpen(true)}
        onOpenMap={() => setWorldMapOpen(true)}
        onOpenWorldEvent={() => setFocusEventNonce((n) => n + 1)}
        isGeneratingEvent={isGeneratingEvent}
        onToggleAmbientSound={() =>
          updateSettings({ ambientSoundEnabled: !settings.ambientSoundEnabled })
        }
        onToggleColorMode={() =>
          updateSettings({
            colorMode: settings.colorMode === 'dark' ? 'light' : 'dark',
          })
        }
        onOpenDocs={() => handleOpenDocs()}
        onChangeLanguage={(language) => updateSettings({ language })}
        onOpenSettings={(tab = 'game') => {
          setSettingsInitialTab(tab);
          setSettingsOpen(true);
        }}
      />

      {view === 'docs' ? (
        <DocsPortal
          initialArticleId={docsInitialArticleId}
          hasActiveCampaign={Boolean(activeCampaign)}
          activeCampaignTitle={activeCampaign?.world.title}
          onReturn={handleReturnFromDocs}
          onStartInteractiveTour={handleStartInteractiveTour}
        />
      ) : null}

      {view === 'home' ? (
        <SanctuaryHome
          campaigns={campaigns}
          language={settings.language}
          previewTheme={previewTheme}
          backgroundStyle={bgStyle}
          defaultDifficulty={settings.difficulty}
          pwa={pwa}
          onSelectBackgroundStyle={(backgroundStyle) =>
            updateSettings({ backgroundStyle })
          }
          onOpenIosInstallGuide={() => setIosInstallGuideOpen(true)}
          onInstalledApp={() =>
            pushToast(
              'save',
              tr(
                'MYTHOS instalado como aplicativo! Leitura offline ativa.',
                'MYTHOS installed as an app! Offline reading active.',
                'MYTHOS installé comme application ! Lecture hors ligne active.',
              ),
            )
          }
          onSelectPreviewTheme={setPreviewTheme}
          onStartForge={() => setView('forge')}
          onStartFreeform={handleStartFreeformStory}
          onPlayInstantDemo={handlePlayInstantDemo}
          onOpenDocs={() => handleOpenDocs('overview')}
          onStartInteractiveTour={handleStartInteractiveTour}
          onOpenCampaignTimeline={(camp) => {
            handleOpenCampaign(camp);
            setTimelineOpen(true);
          }}
          onOpenCampaign={handleOpenCampaign}
          onExportCampaign={exportCampaignJson}
          onDeleteCampaign={(id) => {
            void deleteCampaignAsync(id).then((updated) => {
              setCampaigns(updated);
              pushToast('info', tr('Crônica removida da estante.', 'Chronicle removed from shelf.', 'Chronique retirée de l’étagère.'));
            });
          }}
          onImportCampaign={handleImportCampaign}
          onShareCampaignQr={(camp) =>
            setQrSyncState({ open: true, mode: 'send', campaign: camp })
          }
          onReceiveCampaignQr={() =>
            setQrSyncState({ open: true, mode: 'receive', campaign: null })
          }
        />
      ) : null}

      {view === 'forge' ? (
        <WorldForge
          settings={settings}
          apiHealth={apiHealth}
          isSubmitting={isBusy}
          onPreviewThemeChange={setPreviewTheme}
          onUpdateSettings={updateSettings}
          onOpenAiSettings={() => {
            setSettingsInitialTab('ai');
            setSettingsOpen(true);
          }}
          onNotify={(kind, message) => pushToast(kind, message)}
          onCancel={() => setView('home')}
          onCreateCampaign={handleStartForgedCampaign}
        />
      ) : null}

      {view === 'stage' && activeCampaign ? (
        <StoryStage
          campaign={activeCampaign}
          settings={settings}
          saveSlotCount={saveSlots.length}
          language={settings.language}
          dialogueStyle={settings.dialogueStyle ?? 'bubbles'}
          focusMode={focusMode}
          leftRailMode={leftRailMode}
          mobileLeftRailOpen={mobileLeftRailOpen}
          mobileRightHudOpen={mobileRightHudOpen}
          pulsePaused={pulsePaused}
          pulseSecondsLeft={pulseSecondsLeft}
          onChangeLeftRailMode={setLeftRailMode}
          onCloseMobileLeftRail={() => setMobileLeftRailOpen(false)}
          onToggleRightHud={handleToggleRightHud}
          onCloseMobileRightHud={() => setMobileRightHudOpen(false)}
          onTogglePulsePause={() => setPulsePaused((p) => !p)}
          onAdvanceWorldNow={() => void handleAdvanceWorld()}
          isBusy={isBusy}
          isSummarizing={isSummarizing}
          illustratingEntryId={illustratingEntryId}
          isGeneratingPortrait={isGeneratingPortrait}
          generatingNpcPortraitId={generatingNpcPortraitId}
          speakingEntryId={speakingEntryId}
          loadingSpeechEntryId={loadingSpeechEntryId}
          canUndo={undoStack.length > 0}
          canRegenerate={Boolean(lastTurnMeta)}
          canRerollLastTurn={canRerollLastTurn}
          onUndoTurn={handleUndoTurn}
          onRegenerateTurn={() => void handleRegenerateTurn()}
          onRerollLastTurn={() => void handleRerollLastTurnWithInspiration()}
          onToggleSpeakEntry={(entryId, text) =>
            void handleToggleSpeakEntry(entryId, text)
          }
          onTogglePartyMember={handleTogglePartyMember}
          onGenerateNpcPortrait={(npcId) => void handleGenerateNpcPortrait(npcId)}
          onBuildStrongholdUpgrade={handleBuildStrongholdUpgrade}
          onOpenWorldMap={() => setWorldMapOpen(true)}
          onOpenMediaPack={() => setMediaPackOpen(true)}
          onOpenTimeline={() => setTimelineOpen(true)}
          timelineBranchCount={activeSagaBranchCount}
          suggestedClash={suggestedClash}
          isStartingClash={isStartingClash}
          onOpenClashLauncher={() => setClashLauncherOpen(true)}
          onAcceptSuggestedClash={(arch) =>
            void handleStartClash({ requestedArchetype: arch })
          }
          onDismissSuggestedClash={() => setSuggestedClash(null)}
          onOpenOrganization={() => setOrganizationOpen(true)}
          onOpenCharacterInventory={() => openCharacterInventory('player')}
          onOpenBaseBlueprint={() => setBaseBlueprintOpen(true)}
          onOpenRelationships={(npcId) => openRelationships(npcId)}
          onOpenRumors={() => setRumorsOpen(true)}
          onOpenWorkbench={() => {
            setLastCraftResult(null);
            setWorkbenchOpen(true);
          }}
          onOpenRest={() => setRestModalOpen(true)}
          onOpenEditProtagonist={() => setEditProtagonistOpen(true)}
          onOpenLevelUpModal={() => setLevelUpModalOpen(true)}
          onOpenRespec={() => setRespecTarget('player')}
          onOpenPartyBuild={(npcId) => openCharacterInventory(npcId ?? 'player')}
          onMigrateToDnd52={() => void handleMigrateCampaignToDnd52()}
          onResolvePendingSavingThrow={handleResolvePendingSavingThrow}
          onRollStoryDeathSave={() => void handleRollStoryDeathSave()}
          onOpenOrTriggerWorldEvent={handleOpenOrTriggerWorldEvent}
          onSelectWorldEventChoice={handleResolveWorldEventChoice}
          focusEventNonce={focusEventNonce}
          isGeneratingEvent={isGeneratingEvent}
          queuedUseItem={queuedUseItem}
          onConsumeQueuedUseItem={() => setQueuedUseItem(null)}
          queuedSayNpc={queuedSayNpc}
          onConsumeQueuedSayNpc={() => setQueuedSayNpc(null)}
          onSendAction={handleSendAction}
          onTypingActivity={handleTypingActivity}
          onSummarizeNow={() =>
            void runJournalCompressionIfNeeded(activeCampaign, true)
          }
          onAddCanonFact={handleAddCanonFact}
          onRemoveCanonFact={handleRemoveCanonFact}
          onUpdateWorldNotes={handleUpdateWorldNotes}
          onSpendAttributePoint={handleSpendAttributePoint}
          onToggleEquipItem={handleToggleEquipItem}
          restoredDraft={restoredDraft}
          onConsumeRestoredDraft={() => setRestoredDraft(null)}
          onResolveVigorCrisis={(choice, item) =>
            void handleResolveVigorCrisis(choice, item)
          }
          onConcludeCampaign={() => void handleGenerateEpilogue('victory')}
          onIllustrateEntry={(entryId) => void handleIllustrateEntry(entryId)}
          onGeneratePortrait={() => void handleGeneratePortrait()}
          onOpenSaves={() => setSavesOpen(true)}
          onExportCampaign={() => exportCampaignJson(activeCampaign)}
          onBackHome={() => setView('home')}
        />
      ) : null}

      <ChapterBanner
        banner={chapterBanner}
        onDismiss={() => setChapterBanner(null)}
      />

      <DiceRollOverlay
        roll={activeDiceRoll}
        language={settings.language}
        inspirationCount={activeCampaign?.player.inspiration ?? 0}
        canRerollWithInspiration={awaitingInspirationDecision || canRerollLastTurn}
        onRerollWithInspiration={() => {
          if (diceDecisionRef.current) {
            diceDecisionRef.current('reroll');
          } else {
            void handleRerollLastTurnWithInspiration();
          }
        }}
        onComplete={() => {
          if (diceDecisionRef.current) {
            diceDecisionRef.current('continue');
          }
          setActiveDiceRoll(null);
        }}
      />

      {activeCampaign ? (
        <>
          <WorldMapModal
            open={worldMapOpen}
            campaign={activeCampaign}
            isSyncingGeo={isSyncingMapGeo}
            isGeneratingMapArt={isGeneratingMapArt}
            onClose={() => setWorldMapOpen(false)}
            onTravelLocation={handleTravelFromMap}
            onSyncMapGeocode={() => void handleSyncMapGeocode()}
            onGenerateFictionalMapArt={() => void handleGenerateFictionalMapArt()}
            onDeleteLocation={handleDeleteLocation}
            onConsolidateAtlas={handleConsolidateAtlas}
            onRestoreArchivedLocation={handleRestoreArchivedLocation}
          />
          <MediaPackModal
            open={mediaPackOpen}
            campaign={activeCampaign}
            onClose={() => setMediaPackOpen(false)}
            onAddAsset={handleAddMediaAsset}
            onDeleteAsset={handleDeleteMediaAsset}
            onToggleAutoCache={handleToggleMediaAutoCache}
            onImportPack={handleImportMediaPack}
          />
          <ClockWeatherPopover
            open={clockOpen}
            clock={
              activeCampaign.worldClock ??
              defaultWorldClockForTheme(
                activeCampaign.world.primaryTheme,
                activeCampaign.language,
              )
            }
            campaign={activeCampaign}
            language={settings.language}
            onClose={() => setClockOpen(false)}
            onUpdateClock={handleUpdateClock}
          />
          <RestCampModal
            open={restModalOpen}
            campaign={activeCampaign}
            isBusy={isBusy}
            onClose={() => setRestModalOpen(false)}
            onConfirmRest={(payload) => void handleConfirmRest(payload)}
            onOpenRespec={() => setRespecTarget('player')}
          />
          <CharacterInventoryModal
            open={charInventoryOpen}
            campaign={activeCampaign}
            language={settings.language}
            initialCharacterId={charInventoryFocusId}
            isGeneratingPortrait={isGeneratingPortrait}
            generatingNpcPortraitId={generatingNpcPortraitId}
            onClose={() => setCharInventoryOpen(false)}
            onToggleEquipItem={handleToggleEquipItem}
            onMoveItemStorage={handleMoveItemStorage}
            onAutoOrganizeInventory={handleAutoOrganizeInventory}
            onAdjustSupply={handleAdjustSupply}
            onRefuelVehicle={handleRefuelVehicle}
            onUpsertVehicle={handleUpsertVehicle}
            onRemoveVehicle={handleRemoveVehicle}
            onConsumeItemNow={handleConsumeItemNow}
            onUseItemInScene={(item) => setQueuedUseItem(item)}
            onUpsertItem={handleUpsertInventoryItem}
            onSellItem={handleSellInventoryItem}
            onDropItem={handleDropInventoryItem}
            onSplitItem={handleSplitInventoryItem}
            onUseItemCharge={handleUseItemCharge}
            onEquipItemToNpc={handleEquipItemToNpc}
            onUnequipItemFromNpc={handleUnequipItemFromNpc}
            onSpendCompanionAttributePoint={handleSpendCompanionAttributePoint}
            onAwardCompanionXp={handleAwardManualCompanionXp}
            onSyncCompanionLevel={handleSyncCompanionLevel}
            onSpendAttributePoint={handleSpendAttributePoint}
            onUpdatePlayerProfile={handleUpdatePlayerProfile}
            onUpdateNpcProfile={handleUpdateNpcProfile}
            onGeneratePortrait={() => void handleGeneratePortrait()}
            onGenerateNpcPortrait={(npcId) => void handleGenerateNpcPortrait(npcId)}
            onOpenRespec={() => setRespecTarget('player')}
            onOpenNpcRespec={(npcId) => setRespecTarget(npcId)}
            onOpenLevelUpModal={() => setLevelUpModalOpen(true)}
            onOpenBaseBlueprint={() => setBaseBlueprintOpen(true)}
            onOpenWorkbench={() => {
              setLastCraftResult(null);
              setWorkbenchOpen(true);
            }}
          />
          <ProtagonistEditModal
            open={editProtagonistOpen}
            campaign={activeCampaign}
            language={settings.language}
            onClose={() => setEditProtagonistOpen(false)}
            onOpenRespec={() => setRespecTarget('player')}
            onSaveProfile={handleUpdatePlayerProfile}
          />
          <LevelUpModal
            open={levelUpModalOpen}
            campaign={activeCampaign}
            language={settings.language}
            onClose={() => setLevelUpModalOpen(false)}
            onConfirm={handleConfirmLevelUp}
          />
          <RespecModal
            open={respecTarget !== null}
            campaign={activeCampaign}
            language={settings.language}
            targetNpc={
              respecTarget && respecTarget !== 'player'
                ? activeCampaign.codex.npcs.find((n) => n.id === respecTarget) ?? null
                : null
            }
            onClose={() => setRespecTarget(null)}
            onConfirm={handleConfirmRespec}
            onConfirmNpc={handleConfirmNpcRespec}
          />
          <BaseBlueprintModal
            open={baseBlueprintOpen}
            campaign={activeCampaign}
            language={settings.language}
            onClose={() => setBaseBlueprintOpen(false)}
            onBuildUpgrade={handleBuildStrongholdUpgrade}
            onOpenInventory={() => openCharacterInventory('player')}
            onOpenWorkbench={() => {
              setLastCraftResult(null);
              setWorkbenchOpen(true);
            }}
            onAssignStation={handleAssignBaseStation}
            onReinforceBase={handleReinforceBase}
            onLaunchBaseSiege={() =>
              void handleStartClash({
                requestedArchetype: 'siege',
                customPremise: tr(
                  `Cerco hostil contra ${activeCampaign.stronghold?.name || activeCampaign.currentLocation} enquanto defendemos as barricadas e suprimentos da base.`,
                  `Hostile siege against ${activeCampaign.stronghold?.name || activeCampaign.currentLocation} as we defend the barricades and base supplies.`,
                  `Siège hostile contre ${activeCampaign.stronghold?.name || activeCampaign.currentLocation} pour défendre les barricades et provisions.`,
                ),
              })
            }
          />
          <RelationshipsModal
            open={relationshipsOpen}
            campaign={activeCampaign}
            language={settings.language}
            initialNpcId={relationshipsFocusNpcId}
            generatingNpcPortraitId={generatingNpcPortraitId}
            onClose={() => setRelationshipsOpen(false)}
            onTogglePartyMember={handleTogglePartyMember}
            onGenerateNpcPortrait={(npcId) => void handleGenerateNpcPortrait(npcId)}
            onUpdateNpcProfile={handleUpdateNpcProfile}
            onGiftItemToNpc={handleGiftItemToNpc}
            onTalkToNpc={(npc) => setQueuedSayNpc(npc)}
            onSpendQualityTime={handleSpendQualityTime}
            onBondInteraction={handleBondInteraction}
            onSetRomanceStatus={handleSetRomanceStatus}
            onAdvancePersonalArc={handleAdvancePersonalArc}
            onSpendCompanionAttributePoint={handleSpendCompanionAttributePoint}
            onAwardCompanionXp={handleAwardManualCompanionXp}
            onSyncCompanionLevel={handleSyncCompanionLevel}
            onEquipItemToNpc={handleEquipItemToNpc}
            onUnequipItemFromNpc={handleUnequipItemFromNpc}
            onOpenPartyBuild={(npcId) => openCharacterInventory(npcId)}
            onOpenNpcRespec={(npcId) => setRespecTarget(npcId)}
          />
          <OrganizationModal
            open={organizationOpen}
            campaign={activeCampaign}
            language={settings.language}
            isBusy={isBusy}
            isLoadingRecruits={isLoadingOrgRecruits}
            isLoadingOps={isLoadingOrgOps}
            resolvingOpId={resolvingOrgOpId}
            lastReportBanner={lastOrgReportBanner}
            onClearReportBanner={() => setLastOrgReportBanner(null)}
            onClose={() => setOrganizationOpen(false)}
            onFoundOrganization={handleFoundOrganization}
            onUpdatePolicies={handleUpdateOrgPolicies}
            onAssignDivision={handleAssignOrgDivision}
            onPromoteDemoteMember={handlePromoteDemoteMember}
            onUpdateOrgHierarchy={handleUpdateOrgHierarchy}
            onInviteNpc={handleInviteNpcToOrg}
            onDismissMember={handleDismissOrgMember}
            onRefreshRecruits={() => void handleRefreshOrgRecruits()}
            onHireCandidate={handleHireOrgCandidate}
            onRefreshOperations={() => void handleRefreshOrgOperations()}
            onDispatchSquad={handleDispatchOrgSquad}
            onResolveOperation={(opId) => void handleResolveOrgOperation(opId)}
            onPlayOperationInChat={handlePlayOrgOperationInChat}
            onClaimOutpost={handleClaimOrgOutpost}
            onReleaseOutpost={handleReleaseOrgOutpost}
            onSetFactionTreaty={handleSetFactionTreaty}
            onUpdateFactionHierarchy={handleUpdateFactionHierarchy}
            onCreateFaction={handleCreateFaction}
            onNegotiateFactionInChat={handleNegotiateFactionInChat}
          />
          <NewsRumorsModal
            open={rumorsOpen}
            campaign={activeCampaign}
            language={settings.language}
            isFetching={isFetchingRumors}
            isBusy={isBusy}
            onClose={() => setRumorsOpen(false)}
            onFetchRumors={() => void handleFetchRumors()}
            onInvestigateRumor={handleInvestigateRumor}
            onTrackRumorQuest={handleTrackRumorQuest}
          />
          <WorkbenchModal
            open={workbenchOpen}
            campaign={activeCampaign}
            language={settings.language}
            isCrafting={isCrafting}
            lastResult={lastCraftResult}
            onClearResult={() => setLastCraftResult(null)}
            onClose={() => setWorkbenchOpen(false)}
            onExecuteCraft={(req) => void handleExecuteCraft(req)}
          />
          <TimelineTreeModal
            open={timelineOpen}
            activeCampaign={activeCampaign}
            allCampaigns={campaigns}
            onClose={() => setTimelineOpen(false)}
            onBranchFromNode={handleBranchFromTimelineNode}
            onSwitchCampaign={handleSwitchTimelineCampaign}
            onCreateManualMark={handleCreateManualTimelineMark}
          />
        </>
      ) : null}

      <SaveSlotsDrawer
        open={savesOpen}
        campaign={activeCampaign}
        slots={saveSlots}
        onClose={() => setSavesOpen(false)}
        onCreateSave={(name) => void handleCreateSaveSlot(name)}
        onLoadSave={handleLoadSaveSlot}
        onDeleteSave={(slotId) => void handleDeleteSaveSlot(slotId)}
        onExportJson={() => activeCampaign && exportCampaignJson(activeCampaign)}
        onImportJson={handleImportCampaign}
        onOpenQrSync={() => {
          setSavesOpen(false);
          setQrSyncState({
            open: true,
            mode: activeCampaign ? 'send' : 'receive',
            campaign: activeCampaign,
          });
        }}
      />

      <QrSyncModal
        open={qrSyncState.open}
        initialMode={qrSyncState.mode}
        initialReceiveCode={qrSyncState.receiveCode}
        campaign={qrSyncState.campaign ?? activeCampaign}
        onClose={() =>
          setQrSyncState((prev) => ({ ...prev, open: false, receiveCode: undefined }))
        }
        onCampaignReceived={handleQrCampaignReceived}
      />

      <SettingsDrawer
        open={settingsOpen}
        initialTab={settingsInitialTab}
        settings={settings}
        apiHealth={apiHealth}
        pwa={pwa}
        onOpenIosInstallGuide={() => setIosInstallGuideOpen(true)}
        onStartInteractiveTour={handleStartInteractiveTour}
        onClose={() => setSettingsOpen(false)}
        onUpdateSettings={updateSettings}
        onChangeCampaignDifficulty={
          view === 'stage' ? handleChangeCampaignDifficulty : undefined
        }
      />

      <PwaInstallBanner
        pwa={pwa}
        iosGuideOpen={iosInstallGuideOpen}
        onCloseIosGuide={() => setIosInstallGuideOpen(false)}
      />

      <InteractiveTourOverlay
        open={tourOpen}
        onClose={handleCloseTour}
        onPrepareStep={handlePrepareTourStep}
      />

      {view === 'stage' && activeCampaign?.activeClash ? (
        <ClashBattleArena
          campaign={activeCampaign}
          clash={activeCampaign.activeClash}
          lastDiceRoll={arenaDiceRoll}
          activeBeats={arenaBeats}
          battleNonce={arenaBattleNonce}
          isResolvingFinal={isFinishingClash}
          bossArtUrl={arenaBossArtUrl}
          isGeneratingBossArt={isGeneratingBossArt}
          onGenerateBossArt={(enemy) => void handleGenerateClashBossArt(enemy)}
          onSelectTarget={handleSelectClashTarget}
          onChangeAllyDirective={handleChangeClashAllyDirective}
          onExecuteTurn={handleExecuteInstantClashTurn}
          onUseConsumable={(item) => handleConsumeItemNow(item.id)}
          onFreeMove={handleArenaFreeMove}
          onBonusResource={handleArenaBonusResource}
          onBonusSpell={handleArenaBonusSpell}
          onTogglePreArmedReaction={handleArenaToggleReaction}
          canRerollArenaWithInspiration={Boolean(
            lastArenaTurnSnapshot &&
              (lastArenaTurnSnapshot.campSnapshot.player.inspiration ?? 0) > 0 &&
              activeCampaign.activeClash?.status === 'active',
          )}
          onRerollArenaWithInspiration={handleRerollArenaWithInspiration}
          useClassicDndNames={settings.useClassicDndNames}
          onConvertChaseToCombat={handleConvertChaseToCombat}
          onRetreat={handleRetreatFromClash}
          onFinishToStory={() => void handleFinishClashToStory()}
        />
      ) : null}

      <ClashLauncherModal
        open={clashLauncherOpen}
        isStarting={isStartingClash}
        onClose={() => setClashLauncherOpen(false)}
        onStartClash={(opts) => void handleStartClash(opts)}
      />

      <ToastStack
        toasts={toasts}
        onDismiss={(id) =>
          setToasts((prev) => prev.filter((t) => t.id !== id))
        }
      />
      </div>
    </I18nProvider>
  );
}

export default App;
