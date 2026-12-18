import {
  AlertTriangle,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Compass,
  Dices,
  Eye,
  Flag,
  Flame,
  Footprints,
  ImagePlus,
  Maximize2,
  MessageSquare,
  Pencil,
  Pin,
  RotateCcw,
  Scale,
  Send,
  Shield,
  Skull,
  Sparkles,
  Square,
  Swords,
  Undo2,
  Volume2,
  Wand2,
  X,
  Zap,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { INTENT_LABELS, UI_COPY } from '../data/presets';
import {
  assessFreeAction,
  assessSuggestedAction,
  DIFFICULTY_DC,
  formatOutcomeLabel,
} from '../engine/diceEngine';
import {
  ATTRIBUTE_META,
  formatModifier,
  getAttributeModifier,
  getEffectiveAttributes,
} from '../engine/rpgSystem';
import {
  computeNpcCombatProfile,
  computeSavingThrowModifier,
  isDndRuleset,
} from '../engine/dnd52Rules';
import { pickLang } from '../i18n/pure';
import type {
  ActionIntent,
  ActionRisk,
  AppSettings,
  AttributeId,
  Campaign,
  ClashArchetype,
  CommandInputMode,
  DiceRollPolicy,
  InventoryItem,
  LanguageId,
  LocationRecord,
  NpcRecord,
  SuggestedClashCue,
  TacticalAction,
  WorldConfig,
  WorldEventChoice,
} from '../types/game';
import { ClashSuggestionCard } from './ClashBannerTrigger';
import { ContextHud } from './ContextHud';
import { EpiloguePanel } from './EpiloguePanel';
import { MobileChoicesSheet } from './MobileChoicesSheet';
import { MobileCommandBar } from './MobileCommandBar';
import {
  extractPlayerSpeech,
  SceneBeatsRenderer,
} from './SceneBeatsRenderer';
import { WorldEventInlineCard } from './WorldEventModal';
import { ZenLeftRail, type ZenRailMode } from './ZenLeftRail';

interface StoryStageProps {
  campaign: Campaign;
  settings: AppSettings;
  saveSlotCount: number;
  language: LanguageId;
  dialogueStyle?: 'bubbles' | 'classic';
  focusMode: boolean;
  leftRailMode: ZenRailMode;
  mobileLeftRailOpen: boolean;
  mobileRightHudOpen: boolean;
  pulsePaused: boolean;
  pulseSecondsLeft: number;
  onChangeLeftRailMode: (mode: ZenRailMode) => void;
  onCloseMobileLeftRail: () => void;
  onToggleRightHud: () => void;
  onCloseMobileRightHud: () => void;
  onTogglePulsePause: () => void;
  onAdvanceWorldNow: () => void;
  isBusy: boolean;
  isSummarizing: boolean;
  illustratingEntryId: string | null;
  isGeneratingPortrait: boolean;
  generatingNpcPortraitId?: string | null;
  speakingEntryId?: string | null;
  loadingSpeechEntryId?: string | null;
  canUndo?: boolean;
  canRegenerate?: boolean;
  canRerollLastTurn?: boolean;
  restoredDraft?: { id: number; text: string } | null;
  onConsumeRestoredDraft?: () => void;
  queuedUseItem?: InventoryItem | null;
  onConsumeQueuedUseItem?: () => void;
  queuedSayNpc?: NpcRecord | null;
  onConsumeQueuedSayNpc?: () => void;
  onUndoTurn?: () => void;
  onRegenerateTurn?: () => void;
  onRerollLastTurn?: () => void;
  onToggleSpeakEntry?: (entryId: string, text: string) => void;
  onTogglePartyMember?: (npcId: string) => void;
  onGenerateNpcPortrait?: (npcId: string) => void;
  onBuildStrongholdUpgrade?: (upgradeId: string) => void;
  onOpenWorldMap?: () => void;
  onOpenMediaPack?: () => void;
  onOpenTimeline?: () => void;
  timelineBranchCount?: number;
  suggestedClash?: SuggestedClashCue | null;
  isStartingClash?: boolean;
  onOpenClashLauncher?: () => void;
  onAcceptSuggestedClash?: (archetype: ClashArchetype) => void;
  onDismissSuggestedClash?: () => void;
  onOpenCharacterInventory?: () => void;
  onOpenBaseBlueprint?: () => void;
  onOpenRelationships?: (npcId?: string) => void;
  onOpenOrganization?: () => void;
  onOpenRumors?: () => void;
  onOpenWorkbench?: () => void;
  onOpenRest?: () => void;
  onOpenEditProtagonist?: () => void;
  onOpenLevelUpModal?: () => void;
  onOpenRespec?: () => void;
  onOpenPartyBuild?: (npcId?: string) => void;
  onMigrateToDnd52?: () => void;
  onResolvePendingSavingThrow?: () => void;
  onRollStoryDeathSave?: () => void;
  onOpenOrTriggerWorldEvent?: () => void;
  onSelectWorldEventChoice?: (choice: WorldEventChoice, actorNpcId?: string) => void;
  focusEventNonce?: number;
  isGeneratingEvent?: boolean;
  onSendAction: (
    text: string,
    intent?: ActionIntent,
    risk?: ActionRisk,
    requiresRoll?: boolean,
    isDirection?: boolean,
    forcedAttribute?: AttributeId,
    actorNpcId?: string,
  ) => void;
  onTypingActivity: () => void;
  onSummarizeNow: () => void;
  onAddCanonFact: (factText: string) => void;
  onRemoveCanonFact: (factId: string) => void;
  onUpdateWorldNotes?: (
    patch: Partial<Pick<WorldConfig, 'era' | 'history' | 'premise' | 'creativePrompt'>>,
  ) => void;
  onSpendAttributePoint?: (attr: AttributeId) => void;
  onToggleEquipItem?: (itemId: string) => void;
  onResolveVigorCrisis: (
    choice: 'survival_roll' | 'use_consumable' | 'accept_end',
    consumable?: InventoryItem,
  ) => void;
  onConcludeCampaign: () => void;
  onIllustrateEntry: (entryId: string) => void;
  onGeneratePortrait: () => void;
  onOpenSaves: () => void;
  onExportCampaign: () => void;
  onBackHome: () => void;
}

const INTENT_ICON: Record<ActionIntent, typeof Swords> = {
  bold: Swords,
  stealth: Footprints,
  diplomatic: MessageSquare,
  investigate: Eye,
  survival: Shield,
  item: Sparkles,
};

export function StoryStage({
  campaign,
  settings,
  saveSlotCount,
  language,
  dialogueStyle = 'bubbles',
  focusMode,
  leftRailMode,
  mobileLeftRailOpen,
  mobileRightHudOpen,
  pulsePaused,
  pulseSecondsLeft,
  onChangeLeftRailMode,
  onCloseMobileLeftRail,
  onToggleRightHud,
  onCloseMobileRightHud,
  onTogglePulsePause,
  onAdvanceWorldNow,
  isBusy,
  isSummarizing,
  illustratingEntryId,
  isGeneratingPortrait,
  generatingNpcPortraitId,
  speakingEntryId,
  loadingSpeechEntryId,
  canUndo,
  canRegenerate,
  canRerollLastTurn,
  restoredDraft,
  onConsumeRestoredDraft,
  queuedUseItem,
  onConsumeQueuedUseItem,
  queuedSayNpc,
  onConsumeQueuedSayNpc,
  onUndoTurn,
  onRegenerateTurn,
  onRerollLastTurn,
  onToggleSpeakEntry,
  onTogglePartyMember,
  onGenerateNpcPortrait,
  onBuildStrongholdUpgrade,
  onOpenWorldMap,
  onOpenMediaPack,
  onOpenTimeline,
  timelineBranchCount,
  suggestedClash,
  isStartingClash = false,
  onOpenClashLauncher,
  onAcceptSuggestedClash,
  onDismissSuggestedClash,
  onOpenCharacterInventory,
  onOpenBaseBlueprint,
  onOpenRelationships,
  onOpenOrganization,
  onOpenRumors,
  onOpenWorkbench,
  onOpenRest,
  onOpenEditProtagonist,
  onOpenLevelUpModal,
  onOpenRespec,
  onOpenPartyBuild,
  onMigrateToDnd52,
  onResolvePendingSavingThrow,
  onRollStoryDeathSave,
  onOpenOrTriggerWorldEvent,
  onSelectWorldEventChoice,
  focusEventNonce,
  isGeneratingEvent,
  onSendAction,
  onTypingActivity,
  onSummarizeNow,
  onAddCanonFact,
  onRemoveCanonFact,
  onUpdateWorldNotes,
  onSpendAttributePoint,
  onToggleEquipItem,
  onResolveVigorCrisis,
  onConcludeCampaign,
  onIllustrateEntry,
  onGeneratePortrait,
  onOpenSaves,
  onExportCampaign,
  onBackHome,
}: StoryStageProps) {
  const copy = UI_COPY[language];
  const t = (pt: string, en: string, fr: string) => pickLang(language, pt, en, fr);
  const [inputText, setInputText] = useState('');
  const [inputMode, setInputMode] = useState<CommandInputMode>('act');
  const [dicePolicy, setDicePolicy] = useState<DiceRollPolicy>('auto');
  const [selectedActorId, setSelectedActorId] = useState<'player' | string>('player');
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);
  const [rightHudPeek, setRightHudPeek] = useState(false);
  const [mobileChoicesOpen, setMobileChoicesOpen] = useState(false);
  const hasActiveClash = campaign.activeClash?.status === 'active';
  const [lightboxImage, setLightboxImage] = useState<{
    url: string;
    caption?: string;
    engine?: 'gemini' | 'demo' | 'media_pack';
  } | null>(null);

  const bottomRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const mobileTextareaRef = useRef<HTMLTextAreaElement | null>(null);

  const focusActiveTextarea = () => {
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      mobileTextareaRef.current?.focus();
    } else {
      textareaRef.current?.focus();
    }
  };

  useEffect(() => {
    if (isBusy) {
      setMobileChoicesOpen(false);
    }
  }, [isBusy]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [
    campaign.entries.length,
    campaign.activeWorldEvent?.id,
    suggestedClash?.title,
    focusEventNonce,
    isBusy,
    campaign.status,
  ]);

  useEffect(() => {
    if (!lightboxImage) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxImage(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxImage]);

  useEffect(() => {
    if (!restoredDraft) return;
    setInputText(restoredDraft.text);
    onConsumeRestoredDraft?.();
    textareaRef.current?.focus();
  }, [onConsumeRestoredDraft, restoredDraft]);

  useEffect(() => {
    if (!queuedUseItem) return;
    setSelectedItem(queuedUseItem);
    onConsumeQueuedUseItem?.();
    textareaRef.current?.focus();
  }, [onConsumeQueuedUseItem, queuedUseItem]);

  useEffect(() => {
    if (!queuedSayNpc) return;
    setInputMode('say');
    setInputText(
      language === 'en'
        ? `To ${queuedSayNpc.name}: `
        : language === 'fr'
          ? `Pour ${queuedSayNpc.name} : `
          : `Para ${queuedSayNpc.name}: `,
    );
    onConsumeQueuedSayNpc?.();
    textareaRef.current?.focus();
  }, [language, onConsumeQueuedSayNpc, queuedSayNpc]);

  const isEnded =
    campaign.status === 'ended_fallen' || campaign.status === 'ended_victory';
  const isVigorCrisis = campaign.status === 'crisis_vigor';
  const isTensionCrisis = campaign.status === 'crisis_tension';
  const consumables = campaign.player.inventory.filter(
    (item) => item.category === 'consumable',
  );

  const partyCompanions = campaign.codex.npcs.filter(
    (n) => n.inParty && n.status === 'alive',
  );
  const selectedActorNpc =
    selectedActorId !== 'player'
      ? partyCompanions.find((n) => n.id === selectedActorId) ?? null
      : null;

  const effectiveAttrs = getEffectiveAttributes(campaign.player);
  const activeActorAttrs = selectedActorNpc
    ? computeNpcCombatProfile(selectedActorNpc, campaign.ruleset, campaign.difficulty)
        .effectiveAttrs
    : effectiveAttrs;
  const activeActorSkills = selectedActorNpc
    ? selectedActorNpc.skills ?? []
    : campaign.player.skills;
  const activeActorSkillLevels = selectedActorNpc ? undefined : campaign.player.skillLevels;

  const liveAssessment = assessFreeAction(
    inputText,
    inputMode,
    activeActorSkills,
    campaign.player.tension,
    campaign.difficulty,
    dicePolicy,
    language,
    activeActorAttrs,
    activeActorSkillLevels,
  );

  const cycleDicePolicy = () => {
    setDicePolicy((prev) =>
      prev === 'auto' ? 'force' : prev === 'force' ? 'off' : 'auto',
    );
  };

  const formatSayText = (raw: string): string => {
    const alreadyFormatted =
      /^(você diz:|para\s+\S+:?|falar com|you say:|to\s+\S+:?|vous dites\s*:|[«"'])/i.test(
        raw,
      );
    if (alreadyFormatted) return raw;
    if (language === 'en') return `You say: "${raw}"`;
    if (language === 'fr') return `Vous dites : « ${raw} »`;
    return `Você diz: "${raw}"`;
  };

  const handleSubmit = () => {
    const trimmed = inputText.trim();
    if (!trimmed && !selectedItem) return;
    if (isBusy || isEnded || isVigorCrisis) return;

    if (inputMode === 'direct') {
      const baseText = selectedItem
        ? trimmed
          ? `${trimmed} (${t(`usando ${selectedItem.name}`, `using ${selectedItem.name}`, `avec ${selectedItem.name}`)})`
          : t(
              `Destacar ${selectedItem.name} na cena`,
              `Highlight ${selectedItem.name} in the scene`,
              `Mettre en scène ${selectedItem.name}`,
            )
        : trimmed;
      setInputText('');
      setSelectedItem(null);
      onSendAction(
        `[DIREÇÃO DO AUTOR]: ${baseText}`,
        'investigate',
        'safe',
        false,
        true,
      );
      return;
    }

    const finalPrompt = selectedItem
      ? trimmed
        ? inputMode === 'say'
          ? t(
              `Mostrando ${selectedItem.name}, você diz: "${trimmed}"`,
              `Showing ${selectedItem.name}, you say: "${trimmed}"`,
              `En montrant ${selectedItem.name}, vous dites : « ${trimmed} »`,
            )
          : t(
              `Usar ${selectedItem.name}: ${trimmed}`,
              `Use ${selectedItem.name}: ${trimmed}`,
              `Utiliser ${selectedItem.name} : ${trimmed}`,
            )
        : t(
            `Usar ${selectedItem.name} na cena atual`,
            `Use ${selectedItem.name} in the current scene`,
            `Utiliser ${selectedItem.name} dans la scène actuelle`,
          )
      : inputMode === 'say'
        ? formatSayText(trimmed)
        : trimmed;

    const intentToUse: ActionIntent = selectedItem
      ? 'item'
      : liveAssessment.inferredIntent;
    const willRoll = liveAssessment.requiresRoll;
    const riskToUse: ActionRisk = willRoll
      ? liveAssessment.inferredRisk
      : 'safe';

    setInputText('');
    setSelectedItem(null);
    onSendAction(
      finalPrompt,
      intentToUse,
      riskToUse,
      willRoll,
      false,
      liveAssessment.attribute,
      selectedActorNpc?.id,
    );
  };

  const handleUseItemFromHud = (item: InventoryItem) => {
    setSelectedItem(item);
    onCloseMobileRightHud();
    setRightHudPeek(false);
    textareaRef.current?.focus();
  };

  const handleMentionNpcFromHud = (npc: NpcRecord) => {
    setInputMode('say');
    setInputText((prev) =>
      prev.trim()
        ? `${prev.trim()} (${t(`para ${npc.name}`, `to ${npc.name}`, `pour ${npc.name}`)})`
        : t(`Para ${npc.name}: `, `To ${npc.name}: `, `Pour ${npc.name} : `),
    );
    onCloseMobileRightHud();
    setRightHudPeek(false);
    textareaRef.current?.focus();
  };

  const handleTravelFromHud = (loc: LocationRecord) => {
    setInputMode('act');
    setInputText(
      t(
        `Seguir em direção a ${loc.name}`,
        `Head toward ${loc.name}`,
        `Se diriger vers ${loc.name}`,
      ),
    );
    onCloseMobileRightHud();
    setRightHudPeek(false);
    textareaRef.current?.focus();
  };

  const handleActionCardClick = (action: TacticalAction) => {
    if (isBusy || isEnded || isVigorCrisis) return;
    const cardCheck = assessSuggestedAction(
      action,
      activeActorSkills,
      campaign.difficulty,
      campaign.player.tension,
      dicePolicy,
      activeActorAttrs,
      activeActorSkillLevels,
    );
    onSendAction(
      action.label,
      action.intent,
      action.risk,
      cardCheck.requiresRoll,
      false,
      cardCheck.attribute,
      selectedActorNpc?.id,
    );
  };

  const handleCustomizeAction = (
    e: React.MouseEvent,
    action: TacticalAction,
  ) => {
    e.stopPropagation();
    setInputMode(action.intent === 'diplomatic' ? 'say' : 'act');
    setInputText(action.label);
    window.setTimeout(() => focusActiveTextarea(), 40);
  };

  const renderProseParagraphs = (text: string, useDropCap: boolean) => {
    const paragraphs = text.split(/\n+/).filter(Boolean);
    return paragraphs.map((para, idx) => (
      <p
        key={idx}
        className={`font-prose text-[var(--text-primary)] ${
          idx > 0 ? 'mt-4' : ''
        } ${useDropCap && idx === 0 ? 'story-dropcap' : ''}`}
      >
        {para}
      </p>
    ));
  };

  const firstNarratorIndex = campaign.entries.findIndex(
    (e) => e.role === 'narrator',
  );
  let lastNarratorIndex = -1;
  for (let i = campaign.entries.length - 1; i >= 0; i--) {
    if (campaign.entries[i].role === 'narrator') {
      lastNarratorIndex = i;
      break;
    }
  }

  return (
    <div className="animate-view-enter relative z-10 mx-auto flex min-h-0 w-full max-w-[1860px] flex-1 gap-0 px-0 pt-1 pb-0 sm:gap-4 sm:px-4 sm:py-2.5">
      {/* Left Zen Browser Retractable Tactical Rail */}
      <ZenLeftRail
        campaign={campaign}
        settings={settings}
        saveSlotCount={saveSlotCount}
        isBusy={isBusy}
        mode={leftRailMode}
        mobileOpen={mobileLeftRailOpen}
        pulsePaused={pulsePaused}
        pulseSecondsLeft={pulseSecondsLeft}
        onChangeMode={onChangeLeftRailMode}
        onCloseMobile={onCloseMobileLeftRail}
        onOpenInventory={() => onOpenCharacterInventory?.()}
        onOpenRelationships={() => onOpenRelationships?.()}
        onOpenOrganization={() => onOpenOrganization?.()}
        onOpenRumors={() => onOpenRumors?.()}
        onOpenWorkbench={() => onOpenWorkbench?.()}
        onOpenBaseBlueprint={() => onOpenBaseBlueprint?.()}
        onOpenMap={() => onOpenWorldMap?.()}
        onOpenMediaPack={onOpenMediaPack}
        onOpenTimeline={onOpenTimeline}
        timelineBranchCount={timelineBranchCount}
        onOpenClashLauncher={onOpenClashLauncher}
        onOpenRest={() => onOpenRest?.()}
        onOpenSaves={onOpenSaves}
        onOpenOrTriggerWorldEvent={onOpenOrTriggerWorldEvent}
        isGeneratingEvent={isGeneratingEvent}
        onTogglePulsePause={onTogglePulsePause}
        onAdvanceWorldNow={onAdvanceWorldNow}
      />

      {/* Main Narrative Theater */}
      <section className="flex min-h-0 min-w-0 flex-1 flex-col">
        {/* Scrollable Editorial Chronicle */}
        <div
          data-tour="stage-feed"
          className="flex-1 overflow-y-auto overscroll-contain px-2.5 pb-5 sm:px-0 sm:pr-1 sm:pb-6"
        >
          <div className="mx-auto max-w-[960px] space-y-4 pt-1.5 sm:space-y-6 sm:pt-2 2xl:max-w-[1060px]">
            {campaign.entries.map((entry, idx) => {
              if (entry.role === 'prologue') {
                const isIllustrating = illustratingEntryId === entry.id;
                return (
                  <article
                    key={entry.id}
                    className="animate-beat-enter overflow-hidden rounded-3xl border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-[var(--shadow-elevated)]"
                  >
                    {isIllustrating ? (
                      <div className="animate-shimmer aspect-video w-full" />
                    ) : entry.imageUrl ? (
                      <button
                        type="button"
                        onClick={() =>
                          setLightboxImage({
                            url: entry.imageUrl!,
                            caption: entry.imageCaption || campaign.world.title,
                            engine: entry.imageEngine,
                          })
                        }
                        className="group relative block aspect-video w-full overflow-hidden bg-[var(--bg-elevated)] text-left"
                      >
                        <img
                          src={entry.imageUrl}
                          alt={entry.imageCaption || campaign.world.title}
                          className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[var(--bg-surface)] via-transparent to-black/30" />
                        <span className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-full bg-black/55 px-2.5 py-1 text-[10px] font-medium text-white backdrop-blur-sm">
                          <Maximize2 className="h-3 w-3" />
                          {entry.imageEngine === 'gemini'
                            ? 'Nano Banana 2.1'
                            : entry.imageEngine === 'media_pack'
                              ? t('Galeria · Tags', 'Media Pack', 'Galerie · Tags')
                              : t('Arte Demo', 'Demo Art', 'Art Démo')}
                        </span>
                      </button>
                    ) : null}

                    <div className="border-b border-[var(--border-subtle)] bg-[var(--accent-soft)] px-6 py-4 sm:px-8">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--accent)]">
                          <BookOpen className="h-3.5 w-3.5" />
                          <span>
                            {t(
                              'Prólogo · Crônica do Mundo',
                              'Prologue · World Chronicle',
                              'Prologue · Chronique du Monde',
                            )}
                          </span>
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-[var(--text-secondary)]">
                            {campaign.world.era}
                          </span>
                          <button
                            type="button"
                            disabled={Boolean(illustratingEntryId)}
                            onClick={() => onIllustrateEntry(entry.id)}
                            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--accent)] transition hover:bg-[var(--bg-elevated)] disabled:opacity-45"
                          >
                            <ImagePlus className="h-3 w-3" />
                            <span>
                              {entry.imageUrl
                                ? t('Regerar', 'Regenerate', 'Régénérer')
                                : t('Ilustrar', 'Illustrate', 'Illustrer')}
                            </span>
                          </button>
                        </div>
                      </div>
                      <h1 className="font-display mt-1.5 text-xl font-semibold text-[var(--text-primary)] sm:text-2xl">
                        {campaign.world.title}
                      </h1>
                    </div>

                    <div className="p-4 sm:p-8">
                      <div>{renderProseParagraphs(entry.text, true)}</div>

                      {(campaign.world.worldLaws || campaign.codex.factions.length > 0) ? (
                        <div className="mt-6 grid gap-3 border-t border-[var(--border-subtle)] pt-5 sm:grid-cols-2">
                          {campaign.world.worldLaws ? (
                            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5">
                              <div className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--accent)]">
                                <Scale className="h-3.5 w-3.5" />
                                <span>
                                  {t('Leis deste Universo', 'Laws of this Universe', 'Lois de cet Univers')}
                                </span>
                              </div>
                              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                                {campaign.world.worldLaws}
                              </p>
                            </div>
                          ) : null}

                          {campaign.codex.factions.length > 0 ? (
                            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5">
                              <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--accent)]">
                                <Flag className="h-3.5 w-3.5" />
                                <span>
                                  {t('Forças & Facções', 'Forces & Factions', 'Forces & Factions')}
                                </span>
                              </div>
                              <ul className="space-y-1 text-xs text-[var(--text-secondary)]">
                                {campaign.codex.factions.slice(0, 4).map((fac) => (
                                  <li key={fac.id}>
                                    <strong className="text-[var(--text-primary)]">{fac.name}:</strong>{' '}
                                    {fac.influence}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          ) : null}
                        </div>
                      ) : null}
                    </div>
                  </article>
                );
              }

              if (entry.role === 'player') {
                const playerSpeech =
                  dialogueStyle !== 'classic' && !entry.isDirection
                    ? extractPlayerSpeech(entry.text)
                    : { isSpeech: false, spokenText: entry.text };

                if (playerSpeech.isSpeech) {
                  const protagInitials = campaign.player.name
                    .trim()
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((p) => p[0]?.toUpperCase() ?? '')
                    .join('');
                  return (
                    <div
                      key={entry.id}
                      className="animate-beat-enter flex flex-row-reverse items-start gap-2.5"
                    >
                      {campaign.player.portraitUrl ? (
                        <img
                          src={campaign.player.portraitUrl}
                          alt={campaign.player.name}
                          className="mt-0.5 h-9 w-9 shrink-0 rounded-2xl border-2 border-[var(--accent)] object-cover shadow-sm"
                        />
                      ) : (
                        <span className="font-display mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl border-2 border-[var(--accent)] bg-[var(--accent-soft)] text-xs font-bold text-[var(--accent)]">
                          {protagInitials || 'V'}
                        </span>
                      )}
                      <div className="flex max-w-[85%] flex-col items-end gap-1.5 sm:max-w-[78%]">
                        <div className="flex flex-wrap items-center justify-end gap-1.5 px-1 text-xs">
                          {playerSpeech.recipient ? (
                            <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 text-[10px] text-[var(--text-muted)]">
                              {t('Para', 'To', 'Pour')} {playerSpeech.recipient}
                            </span>
                          ) : null}
                          <span className="font-bold text-[var(--accent)]">
                            {campaign.player.name}
                          </span>
                        </div>
                        <div className="rounded-2xl rounded-tr-sm border border-[var(--accent)]/45 bg-[var(--accent-soft)] px-3.5 py-2.5 text-[15px] leading-relaxed text-[var(--text-primary)] shadow-sm sm:px-4">
                          <p className="whitespace-pre-wrap">{playerSpeech.spokenText}</p>
                        </div>
                        {entry.diceRoll ? (
                          <div className="font-mono-tech inline-flex flex-wrap items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px]">
                            <Dices className="h-3.5 w-3.5 text-[var(--accent)]" />
                            <span className="text-[var(--text-secondary)]">
                              {entry.diceRoll.rolls
                                ? `2×d20 (${entry.diceRoll.rolls[0]}, ${entry.diceRoll.rolls[1]} → ${entry.diceRoll.roll})`
                                : `d20 (${entry.diceRoll.roll})`}
                              {' = '}
                              <strong className="text-[var(--text-primary)]">
                                {entry.diceRoll.total}
                              </strong>{' '}
                              {entry.diceRoll.testKind === 'attack_roll'
                                ? t('vs CA', 'vs AC', 'vs CA')
                                : t('vs CD', 'vs DC', 'vs DD')}{' '}
                              {entry.diceRoll.dc}
                            </span>
                            <span
                              className="font-semibold"
                              style={{
                                color:
                                  entry.diceRoll.outcome === 'critical_success' ||
                                  entry.diceRoll.outcome === 'success'
                                    ? 'var(--success)'
                                    : entry.diceRoll.outcome === 'partial'
                                      ? 'var(--warning)'
                                      : 'var(--danger)',
                              }}
                            >
                              · {formatOutcomeLabel(entry.diceRoll.outcome, language)}
                            </span>
                          </div>
                        ) : null}
                      </div>
                    </div>
                  );
                }

                return (
                  <div
                    key={entry.id}
                    className={`animate-beat-enter flex items-start gap-2.5 border-l-2 py-1 pl-4 ${
                      entry.isDirection
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)]/35 pr-3 rounded-r-xl'
                        : 'border-[var(--accent)]/60'
                    }`}
                  >
                    <span
                      className={`mt-1 shrink-0 text-xs font-semibold uppercase tracking-wider ${
                        entry.isDirection
                          ? 'inline-flex items-center gap-1 rounded-md bg-[var(--accent-soft)] px-1.5 py-0.5 text-[10px] text-[var(--accent)]'
                          : 'text-[var(--accent)]'
                      }`}
                    >
                      {entry.isDirection ? (
                        <>
                          <Wand2 className="h-3 w-3" />
                          <span>{t('Direção', 'Direct', 'Direction')}</span>
                        </>
                      ) : (
                        t('▸ Você', '▸ You', '▸ Vous')
                      )}
                    </span>
                    <div className="space-y-1.5">
                      <p className="text-sm italic leading-relaxed text-[var(--text-secondary)] sm:text-base">
                        {entry.text}
                      </p>
                      {entry.diceRoll ? (
                        <div className="font-mono-tech inline-flex flex-wrap items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px]">
                          <Dices className="h-3.5 w-3.5 text-[var(--accent)]" />
                          <span className="text-[var(--text-secondary)]">
                            {entry.diceRoll.rolls
                              ? `2×d20 (${entry.diceRoll.rolls[0]}, ${entry.diceRoll.rolls[1]} → ${entry.diceRoll.roll})`
                              : `d20 (${entry.diceRoll.roll})`}
                            {entry.diceRoll.attribute &&
                            typeof entry.diceRoll.attributeMod === 'number' &&
                            entry.diceRoll.attributeMod !== 0
                              ? ` ${entry.diceRoll.attributeMod > 0 ? '+' : '-'} ${Math.abs(entry.diceRoll.attributeMod)} (${ATTRIBUTE_META[entry.diceRoll.attribute].short[language]})`
                              : ''}
                            {entry.diceRoll.skillLevelBonus &&
                            entry.diceRoll.skillLevelBonus > 0 &&
                            entry.diceRoll.bonusSource
                              ? ` + ${entry.diceRoll.skillLevelBonus} (${entry.diceRoll.bonusSource})`
                              : !entry.diceRoll.attribute && entry.diceRoll.bonus !== 0
                                ? ` ${formatModifier(entry.diceRoll.bonus)}${entry.diceRoll.bonusSource ? ` (${entry.diceRoll.bonusSource})` : ''}`
                                : ''}{' '}
                            = <strong className="text-[var(--text-primary)]">{entry.diceRoll.total}</strong>{' '}
                            {entry.diceRoll.testKind === 'attack_roll'
                              ? t('vs CA', 'vs AC', 'vs CA')
                              : t('vs CD', 'vs DC', 'vs DD')}{' '}
                            {entry.diceRoll.dc}
                          </span>
                          {entry.diceRoll.opposedLabel ? (
                            <span className="rounded bg-[var(--warning)]/12 px-1.5 py-0.5 text-[10px] font-medium text-[var(--warning)]">
                              {entry.diceRoll.opposedLabel}
                            </span>
                          ) : null}
                          {entry.diceRoll.advantageSource ? (
                            <span
                              className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
                                entry.diceRoll.rollMode === 'disadvantage'
                                  ? 'bg-[var(--danger)]/14 text-[var(--danger)]'
                                  : 'bg-[var(--success)]/12 text-[var(--success)]'
                              }`}
                            >
                              {entry.diceRoll.rollMode === 'disadvantage'
                                ? t(
                                    `Desvantagem (${entry.diceRoll.advantageSource})`,
                                    `Disadvantage (${entry.diceRoll.advantageSource})`,
                                    `Désavantage (${entry.diceRoll.advantageSource})`,
                                  )
                                : t(
                                    `Vantagem (${entry.diceRoll.advantageSource})`,
                                    `Advantage (${entry.diceRoll.advantageSource})`,
                                    `Avantage (${entry.diceRoll.advantageSource})`,
                                  )}
                            </span>
                          ) : null}
                          {entry.diceRoll.rerolledWithInspiration ? (
                            <span className="rounded bg-[#fbbf24]/15 px-1.5 py-0.5 text-[10px] font-medium text-[#fbbf24]">
                              {t('✦ Inspiração', '✦ Inspiration', '✦ Inspiration')}
                            </span>
                          ) : null}
                          <span
                            className="font-semibold"
                            style={{
                              color:
                                entry.diceRoll.outcome === 'critical_success' ||
                                entry.diceRoll.outcome === 'success'
                                  ? 'var(--success)'
                                  : entry.diceRoll.outcome === 'partial'
                                    ? 'var(--warning)'
                                    : 'var(--danger)',
                            }}
                          >
                            · {formatOutcomeLabel(entry.diceRoll.outcome, language)}
                          </span>
                        </div>
                      ) : null}
                    </div>
                  </div>
                );
              }

              if (entry.role === 'pulse') {
                return (
                  <div
                    key={entry.id}
                    className="animate-beat-enter rounded-2xl border border-[var(--warning)]/30 bg-[var(--bg-surface)]/80 px-5 py-4"
                  >
                    <div className="mb-1.5 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-widest text-[var(--warning)]">
                      <Flame className="h-3.5 w-3.5" />
                      <span>
                        {t('Pulso do Mundo Vivo', 'Living World Pulse', 'Pouls du Monde Vivant')}
                      </span>
                    </div>
                    <p className="font-prose text-[var(--text-secondary)]">{entry.text}</p>
                  </div>
                );
              }

              if (entry.role === 'system') {
                return (
                  <div
                    key={entry.id}
                    className="rounded-xl border border-dashed border-[var(--border-subtle)] px-4 py-2 text-center text-xs text-[var(--text-muted)]"
                  >
                    {entry.text}
                  </div>
                );
              }

              // Narrator entry
              const prevNarrator = campaign.entries
                .slice(0, idx)
                .reverse()
                .find((e) => e.role === 'narrator');
              const showSceneHeader =
                idx === firstNarratorIndex ||
                (entry.sceneTitle && entry.sceneTitle !== prevNarrator?.sceneTitle);

              const isIllustrating = illustratingEntryId === entry.id;

              return (
                <article
                  key={entry.id}
                  className="group animate-beat-enter overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/70 shadow-[var(--shadow-card)]"
                >
                  {isIllustrating ? (
                    <div className="animate-shimmer aspect-video w-full" />
                  ) : entry.imageUrl ? (
                    <button
                      type="button"
                      onClick={() =>
                        setLightboxImage({
                          url: entry.imageUrl!,
                          caption: entry.imageCaption || entry.sceneTitle || campaign.currentLocation,
                          engine: entry.imageEngine,
                        })
                      }
                      className="group/img relative block aspect-video w-full overflow-hidden bg-[var(--bg-elevated)] text-left"
                    >
                      <img
                        src={entry.imageUrl}
                        alt={entry.imageCaption || entry.sceneTitle || t('Cena', 'Scene', 'Scène')}
                        className="h-full w-full object-cover transition duration-500 group-hover/img:scale-[1.03]"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[var(--bg-surface)] via-transparent to-black/25" />
                      <div className="absolute right-3 bottom-2.5 left-3 flex items-center justify-between text-[11px] text-white/90">
                        <span className="truncate rounded-full bg-black/55 px-2.5 py-0.5 backdrop-blur-sm">
                          {entry.imageCaption || entry.location}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full bg-black/55 px-2.5 py-0.5 text-[10px] backdrop-blur-sm">
                          <Maximize2 className="h-2.5 w-2.5" />
                          {entry.imageEngine === 'gemini'
                            ? 'Nano Banana 2.1'
                            : entry.imageEngine === 'media_pack'
                              ? t('Galeria · Tags', 'Media Pack', 'Galerie · Tags')
                              : t('Arte Demo', 'Demo Art', 'Art Démo')}
                        </span>
                      </div>
                    </button>
                  ) : null}

                  <div className="p-3.5 sm:p-7">
                    <header className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2.5 sm:mb-4 sm:pb-3">
                      <div className="flex items-center gap-2">
                        <Compass className="h-4 w-4 text-[var(--accent)]" />
                        <h2 className="font-display text-sm font-semibold tracking-wider text-[var(--accent)] uppercase">
                          {showSceneHeader
                            ? entry.sceneTitle || campaign.world.title
                            : `${entry.location || campaign.currentLocation} · ${t('Turno', 'Turn', 'Tour')} ${entry.turn}`}
                        </h2>
                      </div>
                      <div className="flex items-center gap-2">
                        {entry.mood ? (
                          <span className="rounded-full bg-[var(--bg-elevated)] px-2.5 py-0.5 text-[11px] text-[var(--text-muted)]">
                            {entry.mood}
                          </span>
                        ) : null}
                        {onToggleSpeakEntry ? (
                          <button
                            type="button"
                            disabled={
                              Boolean(loadingSpeechEntryId) &&
                              loadingSpeechEntryId !== entry.id
                            }
                            onClick={() => onToggleSpeakEntry(entry.id, entry.text)}
                            title={
                              speakingEntryId === entry.id
                                ? t('Parar narração em voz', 'Stop voice narration', 'Arrêter la narration vocale')
                                : t('Ouvir cena narrada (Gemini 3.8 TTS)', 'Listen to narrated scene (Gemini 3.8 TTS)', 'Écouter la scène (Gemini 3.8 TTS)')
                            }
                            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition disabled:opacity-45 ${
                              speakingEntryId === entry.id
                                ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                                : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)]'
                            }`}
                          >
                            {speakingEntryId === entry.id ? (
                              <>
                                <Square className="h-3 w-3" />
                                <span>{t('Parar', 'Stop', 'Arrêter')}</span>
                              </>
                            ) : (
                              <>
                                <Volume2
                                  className={`h-3 w-3 ${
                                    loadingSpeechEntryId === entry.id
                                      ? 'animate-pulse text-[var(--accent)]'
                                      : ''
                                  }`}
                                />
                                <span>
                                  {loadingSpeechEntryId === entry.id
                                    ? '...'
                                    : t('Ouvir', 'Listen', 'Écouter')}
                                </span>
                              </>
                            )}
                          </button>
                        ) : null}
                        <button
                          type="button"
                          disabled={Boolean(illustratingEntryId)}
                          onClick={() => onIllustrateEntry(entry.id)}
                          title={t('Gerar ilustração desta cena', 'Generate illustration for this scene', 'Générer une illustration de cette scène')}
                          className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)] transition hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:opacity-45"
                        >
                          <ImagePlus className="h-3 w-3" />
                          <span>
                            {entry.imageUrl
                              ? t('Regerar', 'Regenerate', 'Régénérer')
                              : t('Ilustrar', 'Illustrate', 'Illustrer')}
                          </span>
                        </button>
                      </div>
                    </header>

                    <div>
                      {dialogueStyle === 'classic' ? (
                        renderProseParagraphs(entry.text, idx === firstNarratorIndex)
                      ) : (
                        <SceneBeatsRenderer
                          campaign={campaign}
                          text={entry.text}
                          beats={entry.beats}
                          dialogueStyle={dialogueStyle}
                          onOpenRelationships={onOpenRelationships}
                        />
                      )}
                    </div>

                    {entry.deltas && entry.deltas.length > 0 ? (
                      <footer className="mt-4 flex flex-wrap gap-1.5 border-t border-[var(--border-subtle)] pt-3">
                        {entry.deltas.map((d, dIdx) => (
                          <span
                            key={dIdx}
                            className={`rounded-md border px-2 py-0.5 text-[11px] font-medium ${
                              d.positive
                                ? 'border-[var(--success)]/35 bg-[var(--success)]/10 text-[var(--success)]'
                                : 'border-[var(--danger)]/35 bg-[var(--danger)]/10 text-[var(--danger)]'
                            }`}
                          >
                            {d.label}
                          </span>
                        ))}
                      </footer>
                    ) : null}

                    {/* Latest Turn Controls: Undo, Regenerate, BG3 Inspiration Reroll */}
                    {idx === lastNarratorIndex &&
                    !isEnded &&
                    !isBusy &&
                    (canUndo || canRegenerate || canRerollLastTurn) ? (
                      <div className="mt-3.5 flex flex-wrap items-center justify-end gap-1.5 border-t border-[var(--border-subtle)]/70 pt-2.5">
                        {canRerollLastTurn && onRerollLastTurn ? (
                          <button
                            type="button"
                            onClick={onRerollLastTurn}
                            title={t(
                              'Gastar 1 Ponto de Inspiração BG3 para rerrolar o dado d20 deste turno',
                              'Spend 1 Inspiration to reroll this turn’s d20',
                              'Dépenser 1 Inspiration pour relancer le d20 de ce tour',
                            )}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#fbbf24]/50 bg-[#fbbf24]/12 px-2.5 py-1 text-[11px] font-semibold text-[#fbbf24] transition hover:bg-[#fbbf24]/22"
                          >
                            <Sparkles className="h-3 w-3" />
                            <span>
                              {t(
                                `Rerrolar d20 (Inspiração ${campaign.player.inspiration ?? 1})`,
                                `Reroll d20 (Inspiration ${campaign.player.inspiration ?? 1})`,
                                `Relancer d20 (Inspiration ${campaign.player.inspiration ?? 1})`,
                              )}
                            </span>
                          </button>
                        ) : null}
                        {canRegenerate && onRegenerateTurn ? (
                          <button
                            type="button"
                            onClick={onRegenerateTurn}
                            title={t(
                              'Gerar uma versão alternativa desta última resposta da IA',
                              'Generate an alternate take of the latest AI response',
                              'Générer une variante de la dernière réponse IA',
                            )}
                            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
                          >
                            <RotateCcw className="h-3 w-3" />
                            <span>{t('Regerar Cena', 'Regenerate Scene', 'Régénérer la scène')}</span>
                          </button>
                        ) : null}
                        {canUndo && onUndoTurn ? (
                          <button
                            type="button"
                            onClick={onUndoTurn}
                            title={t(
                              'Voltar 1 turno instantaneamente (sem perder o progresso anterior)',
                              'Rewind 1 turn instantly without losing prior progress',
                              'Revenir 1 tour en arrière sans perdre la progression',
                            )}
                            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)] transition hover:border-[var(--warning)] hover:text-[var(--warning)]"
                          >
                            <Undo2 className="h-3 w-3" />
                            <span>{t('Voltar 1 Turno', 'Undo 1 Turn', 'Annuler 1 tour')}</span>
                          </button>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                </article>
              );
            })}

            {isEnded && campaign.epilogue ? (
              <EpiloguePanel
                epilogue={campaign.epilogue}
                onOpenSaves={onOpenSaves}
                onExport={onExportCampaign}
                onBackHome={onBackHome}
              />
            ) : null}

            {campaign.activeWorldEvent && !isEnded && onSelectWorldEventChoice ? (
              <WorldEventInlineCard
                event={campaign.activeWorldEvent}
                campaign={campaign}
                language={language}
                isBusy={isBusy}
                onSelectChoice={onSelectWorldEventChoice}
              />
            ) : null}

            {/* D&D 5.2 Pending Saving Throw Card (Zero-Extra-AI-Call Deterministic Resolution) */}
            {campaign.pendingSavingThrow && !isEnded && onResolvePendingSavingThrow ? (
              <div className="animate-modal-spring rounded-2xl border-2 border-amber-400/70 bg-gradient-to-br from-amber-500/15 via-[var(--bg-surface)] to-rose-500/10 p-4 shadow-[0_12px_36px_rgba(0,0,0,0.4)]">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-400/60 bg-amber-500/20 text-amber-300">
                      <Shield className="h-5 w-5" />
                    </span>
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-amber-300">
                        <span>{t('Salvaguarda Exigida · D&D 5.2', 'Saving Throw Required · D&D 5.2', 'Jet de sauvegarde requis · D&D 5.2')}</span>
                        <span>·</span>
                        <span className="font-mono-tech">
                          {ATTRIBUTE_META[campaign.pendingSavingThrow.ability].short[language]}{' '}
                          {t('vs CD', 'vs DC', 'vs DD')} {campaign.pendingSavingThrow.dc}
                        </span>
                      </div>
                      <h3 className="font-display mt-0.5 text-sm font-bold text-[var(--text-primary)] sm:text-base">
                        {campaign.pendingSavingThrow.reason}
                      </h3>
                      <p className="mt-1 text-xs text-[var(--text-secondary)]">
                        {campaign.pendingSavingThrow.failDamageDice
                          ? t(
                              `Em falha: ${campaign.pendingSavingThrow.failDamageDice} de dano${campaign.pendingSavingThrow.halfOnSuccess ? ' (metade no sucesso)' : ''}.`,
                              `On fail: ${campaign.pendingSavingThrow.failDamageDice} damage${campaign.pendingSavingThrow.halfOnSuccess ? ' (half on save)' : ''}.`,
                              `En cas d’échec : ${campaign.pendingSavingThrow.failDamageDice} dégâts${campaign.pendingSavingThrow.halfOnSuccess ? ' (moitié si réussi)' : ''}.`,
                            )
                          : t(
                              'Resista ao efeito antes de agir.',
                              'Resist the effect before acting.',
                              'Résistez à l’effet avant d’agir.',
                            )}{' '}
                        {t('Seu bônus de Salvaguarda:', 'Your Saving Throw bonus:', 'Votre bonus de sauvegarde :')}{' '}
                        <strong className="font-mono-tech text-[var(--accent)]">
                          {formatModifier(
                            computeSavingThrowModifier(
                              campaign.player,
                              campaign.pendingSavingThrow.ability,
                              campaign.difficulty,
                              campaign.codex.npcs,
                            ),
                          )}
                        </strong>
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={onResolvePendingSavingThrow}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2.5 text-xs font-extrabold text-slate-950 shadow-md transition hover:brightness-110 disabled:opacity-50"
                  >
                    <Dices className="h-4 w-4" />
                    <span>
                      {t(
                        `Rolar Salvaguarda (${ATTRIBUTE_META[campaign.pendingSavingThrow.ability].short[language]} CD ${campaign.pendingSavingThrow.dc})`,
                        `Roll Saving Throw (${ATTRIBUTE_META[campaign.pendingSavingThrow.ability].short[language]} DC ${campaign.pendingSavingThrow.dc})`,
                        `Lancer Sauvegarde (${ATTRIBUTE_META[campaign.pendingSavingThrow.ability].short[language]} DD ${campaign.pendingSavingThrow.dc})`,
                      )}
                    </span>
                  </button>
                </div>
              </div>
            ) : null}

            {isBusy ? (
              <div className="flex items-center gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/60 px-5 py-4 text-sm text-[var(--text-secondary)]">
                <span className="h-2.5 w-2.5 animate-ping rounded-full bg-[var(--accent)]" />
                <span className="font-prose italic">{copy.weaving}</span>
              </div>
            ) : !isEnded &&
              !isVigorCrisis &&
              !campaign.pendingSavingThrow &&
              !campaign.activeWorldEvent &&
              campaign.actions.length > 0 ? (
              <div className="pt-1 pb-2 md:hidden">
                <button
                  type="button"
                  onClick={() => setMobileChoicesOpen(true)}
                  className="flex w-full items-center justify-between gap-3 rounded-2xl border border-[var(--accent)]/45 bg-[var(--accent-soft)]/70 px-4 py-3 text-left shadow-sm transition active:scale-[0.99]"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--accent)]/20 text-[var(--accent)]">
                      <Sparkles className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="text-xs font-semibold text-[var(--text-primary)]">
                        {t(
                          `${campaign.actions.length} escolhas disponíveis`,
                          `${campaign.actions.length} choices available`,
                          `${campaign.actions.length} choix disponibles`,
                        )}
                      </p>
                      <p className="text-[11px] text-[var(--text-secondary)]">
                        {t(
                          'Toque para abrir ou escreva abaixo',
                          'Tap to open or type below',
                          'Touchez pour ouvrir ou écrivez ci-dessous',
                        )}
                      </p>
                    </div>
                  </div>
                  <ChevronUp className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                </button>
              </div>
            ) : null}

            {suggestedClash &&
            !hasActiveClash &&
            !isEnded &&
            !isVigorCrisis &&
            !campaign.pendingSavingThrow &&
            !campaign.activeWorldEvent &&
            onAcceptSuggestedClash &&
            onDismissSuggestedClash ? (
              <ClashSuggestionCard
                suggestion={suggestedClash}
                isStarting={isStartingClash}
                onAccept={onAcceptSuggestedClash}
                onDismiss={onDismissSuggestedClash}
              />
            ) : null}

            <div ref={bottomRef} />
          </div>
        </div>

        {/* Bottom Command Dock */}
        {!isEnded ? (
          <div className="mx-auto w-full max-w-[960px] shrink-0 pt-0 md:pt-2 2xl:max-w-[1060px]">
            {campaign.pendingSavingThrow && onResolvePendingSavingThrow ? (
              <div
                className="animate-beat-enter mx-2.5 mb-2 flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-amber-400/60 bg-amber-500/12 px-3.5 py-2.5 text-xs text-amber-200 shadow-md sm:mx-0 sm:mb-0 sm:px-4 sm:py-3"
                style={{
                  marginBottom: 'max(0.5rem, env(safe-area-inset-bottom))',
                }}
              >
                <div className="flex items-center gap-2.5">
                  <Shield className="h-4 w-4 shrink-0 animate-pulse text-amber-400" />
                  <span>
                    {language === 'en' ? (
                      <>
                        <strong>Pending Save:</strong> resist{' '}
                        <strong className="text-[var(--text-primary)]">
                          “{campaign.pendingSavingThrow.reason}”
                        </strong>{' '}
                        ({ATTRIBUTE_META[campaign.pendingSavingThrow.ability].short[language]} vs DC{' '}
                        {campaign.pendingSavingThrow.dc}) to continue.
                      </>
                    ) : language === 'fr' ? (
                      <>
                        <strong>Sauvegarde requise :</strong> résistez à{' '}
                        <strong className="text-[var(--text-primary)]">
                          « {campaign.pendingSavingThrow.reason} »
                        </strong>{' '}
                        ({ATTRIBUTE_META[campaign.pendingSavingThrow.ability].short[language]} vs DD{' '}
                        {campaign.pendingSavingThrow.dc}) pour continuer.
                      </>
                    ) : (
                      <>
                        <strong>Salvaguarda Pendente:</strong> resista a{' '}
                        <strong className="text-[var(--text-primary)]">
                          “{campaign.pendingSavingThrow.reason}”
                        </strong>{' '}
                        ({ATTRIBUTE_META[campaign.pendingSavingThrow.ability].short[language]} vs CD{' '}
                        {campaign.pendingSavingThrow.dc}) para continuar.
                      </>
                    )}
                  </span>
                </div>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={onResolvePendingSavingThrow}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-1.5 text-[11px] font-bold text-slate-950 transition hover:brightness-110"
                >
                  <Dices className="h-3.5 w-3.5" />
                  {t('Rolar Salvaguarda', 'Roll Save', 'Lancer Sauvegarde')}
                </button>
              </div>
            ) : campaign.activeWorldEvent ? (
              <div
                className="animate-beat-enter mx-2.5 mb-2 flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-[#fbbf24]/55 bg-[#fbbf24]/10 px-3.5 py-2.5 text-xs text-[#fbbf24] shadow-md sm:mx-0 sm:mb-0 sm:px-4 sm:py-3"
                style={{
                  marginBottom: 'max(0.5rem, env(safe-area-inset-bottom))',
                }}
              >
                <div className="flex items-center gap-2.5">
                  <Zap className="h-4 w-4 shrink-0 animate-pulse" />
                  <span>
                    {language === 'en' ? (
                      <>
                        <strong>Required Decision:</strong> resolve event{' '}
                        <strong className="text-[var(--text-primary)]">
                          “{campaign.activeWorldEvent.title}”
                        </strong>{' '}
                        above to continue the story.
                      </>
                    ) : language === 'fr' ? (
                      <>
                        <strong>Décision obligatoire :</strong> résolvez l’événement{' '}
                        <strong className="text-[var(--text-primary)]">
                          « {campaign.activeWorldEvent.title} »
                        </strong>{' '}
                        ci-dessus pour continuer.
                      </>
                    ) : (
                      <>
                        <strong>Decisão Obrigatória:</strong> resolva o evento{' '}
                        <strong className="text-[var(--text-primary)]">
                          “{campaign.activeWorldEvent.title}”
                        </strong>{' '}
                        no chat acima para continuar a história.
                      </>
                    )}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    bottomRef.current?.scrollIntoView({
                      behavior: 'smooth',
                      block: 'end',
                    })
                  }
                  className="shrink-0 rounded-xl border border-[#fbbf24]/55 bg-[#fbbf24]/18 px-3 py-1.5 text-[11px] font-semibold text-[#fbbf24] transition hover:bg-[#fbbf24]/30"
                >
                  {t('Ir para o Evento ↓', 'Go to Event ↓', 'Aller à l’événement ↓')}
                </button>
              </div>
            ) : isVigorCrisis ? (
              <div
                className="animate-beat-enter mx-2.5 mb-2 rounded-2xl border border-[var(--danger)]/60 bg-[var(--bg-surface)] p-4 shadow-[var(--shadow-elevated)] sm:mx-0 sm:mb-0 sm:p-5"
                style={{
                  marginBottom: 'max(0.5rem, env(safe-area-inset-bottom))',
                }}
              >
                {isDndRuleset(campaign) && campaign.player.dnd ? (
                  <div className="flex items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-500/20 text-rose-400">
                      <Skull className="h-5 w-5" />
                    </span>
                    <div className="flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="font-display text-base font-semibold text-rose-400">
                          {t(
                            '0 PV · Salvaguardas Contra a Morte (D&D 5.2)',
                            '0 HP · Death Saving Throws (D&D 5.2)',
                            '0 PV · Jets de sauvegarde contre la mort (D&D 5.2)',
                          )}
                        </h3>
                        <div className="font-mono-tech flex items-center gap-3 text-xs font-bold">
                          <span className="text-emerald-400">
                            {t('Sucessos:', 'Successes:', 'Réussites :')} {'●'.repeat(campaign.player.dnd.deathSaves.successes)}
                            {'○'.repeat(Math.max(0, 3 - campaign.player.dnd.deathSaves.successes))}
                          </span>
                          <span className="text-rose-400">
                            {t('Falhas:', 'Failures:', 'Échecs :')} {'✕'.repeat(campaign.player.dnd.deathSaves.failures)}
                            {'○'.repeat(Math.max(0, 3 - campaign.player.dnd.deathSaves.failures))}
                          </span>
                        </div>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                        {language === 'en' ? (
                          <>
                            Roll a <strong>flat 1d20 (DC 10)</strong>: <strong>3 successes</strong> stabilize you (revive with 1 HP), <strong>Nat 20</strong> revives immediately with 1 HP, <strong>Nat 1</strong> counts as 2 failures, and <strong>3 failures</strong> seal your fate.
                          </>
                        ) : language === 'fr' ? (
                          <>
                            Lancez <strong>1d20 pur (DD 10)</strong> : <strong>3 réussites</strong> vous stabilisent (reprise à 1 PV), un <strong>20 nat</strong> vous relève à 1 PV, un <strong>1 nat</strong> compte 2 échecs et <strong>3 échecs</strong> scellent votre chute.
                          </>
                        ) : (
                          <>
                            Role <strong>1d20 puro (CD 10)</strong>: <strong>3 sucessos</strong> estabilizam você (retoma com 1 PV), <strong>Nat 20</strong> levanta com 1 PV imediatamente, <strong>Nat 1</strong> conta 2 falhas e <strong>3 falhas</strong> selam sua queda.
                          </>
                        )}
                      </p>

                      <div className="mt-4 flex flex-wrap gap-2">
                        {onRollStoryDeathSave ? (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={onRollStoryDeathSave}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-rose-500 px-4 py-2.5 text-xs font-bold text-white shadow-md transition hover:brightness-110 disabled:opacity-50"
                          >
                            <Dices className="h-4 w-4" />
                            <span>
                              {t(
                                'Rolar Salvaguarda contra Morte (1d20 vs CD 10)',
                                'Roll Death Saving Throw (1d20 vs DC 10)',
                                'Lancer Sauvegarde contre la mort (1d20 vs DD 10)',
                              )}
                            </span>
                          </button>
                        ) : null}

                        {consumables.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              onResolveVigorCrisis('use_consumable', item)
                            }
                            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--success)]/50 bg-[var(--success)]/15 px-3.5 py-2.5 text-xs font-semibold text-[var(--success)] transition hover:brightness-110 disabled:opacity-50"
                          >
                            <Flame className="h-3.5 w-3.5" />
                            <span>
                              {t('Usar', 'Use', 'Utiliser')} {item.name} ({item.dndStats?.healDice ?? '2d4+2'} {t('PV', 'HP', 'PV')})
                            </span>
                          </button>
                        ))}

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => onResolveVigorCrisis('accept_end')}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--danger)]/50 bg-[var(--danger)]/10 px-3.5 py-2.5 text-xs font-medium text-[var(--danger)] transition hover:bg-[var(--danger)]/20 disabled:opacity-50"
                        >
                          <Skull className="h-3.5 w-3.5" />
                          <span>{t('Aceitar o Destino', 'Accept Fate', 'Accepter le destin')}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--danger)]/15 text-[var(--danger)]">
                      <AlertTriangle className="h-5 w-5" />
                    </span>
                    <div className="flex-1">
                      <h3 className="font-display text-base font-semibold text-[var(--danger)]">
                        {t('À Beira do Colapso · Vigor 0', 'On the Brink · Vigor 0', 'Au bord du gouffre · Vigueur 0')}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                        {t(
                          `Seu personagem atingiu o limite físico. Role um Teste de Sobrevivência (d20 vs DC ${DIFFICULTY_DC[campaign.difficulty]}), consuma um suprimento de emergência ou aceite o desfecho trágico.`,
                          `Your character has reached their physical limit. Roll a Survival Check (d20 vs DC ${DIFFICULTY_DC[campaign.difficulty]}), use an emergency supply, or accept the tragic end.`,
                          `Votre personnage a atteint sa limite physique. Lancez un test de Survie (d20 vs DD ${DIFFICULTY_DC[campaign.difficulty]}), utilisez une réserve d’urgence ou acceptez cette fin tragique.`,
                        )}
                      </p>

                      <div className="mt-4 flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => onResolveVigorCrisis('survival_roll')}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-xs font-semibold text-[var(--accent-contrast)] transition hover:brightness-110 disabled:opacity-50"
                        >
                          <Dices className="h-4 w-4" />
                          <span>
                            {t('Rolar Teste de Sobrevivência (d20)', 'Roll Survival Check (d20)', 'Lancer test de Survie (d20)')}
                          </span>
                        </button>

                        {consumables.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              onResolveVigorCrisis('use_consumable', item)
                            }
                            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--success)]/50 bg-[var(--success)]/15 px-3.5 py-2.5 text-xs font-semibold text-[var(--success)] transition hover:brightness-110 disabled:opacity-50"
                          >
                            <Flame className="h-3.5 w-3.5" />
                            <span>{t('Usar', 'Use', 'Utiliser')} {item.name} (+30 {t('Vigor', 'Vigor', 'Vigueur')})</span>
                          </button>
                        ))}

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => onResolveVigorCrisis('accept_end')}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--danger)]/50 bg-[var(--danger)]/10 px-3.5 py-2.5 text-xs font-medium text-[var(--danger)] transition hover:bg-[var(--danger)]/20 disabled:opacity-50"
                        >
                          <Skull className="h-3.5 w-3.5" />
                          <span>{t('Aceitar o Destino', 'Accept Fate', 'Accepter le destin')}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <>
                {isTensionCrisis ? (
                  <div className="mx-2.5 mb-2 flex items-center gap-2 rounded-xl border border-[var(--warning)]/60 bg-[var(--warning)]/12 px-3 py-2 text-xs text-[var(--warning)] md:mx-0 md:mb-3 md:px-4 md:py-2.5">
                    <Zap className="h-4 w-4 shrink-0" />
                    <span>
                      {language === 'en' ? (
                        <>
                          <strong>Breaking Point (Tension 100%):</strong> your next move triggers a decisive narrative climax!
                        </>
                      ) : language === 'fr' ? (
                        <>
                          <strong>Point de rupture (Tension 100%) :</strong> votre prochaine action déclenche un tournant décisif !
                        </>
                      ) : (
                        <>
                          <strong>Ponto de Ruptura (Tensão 100%):</strong> sua próxima ação desencadeia uma virada climática decisiva na cena!
                        </>
                      )}
                    </span>
                  </div>
                ) : null}

                {/* Mobile Compact Native Command Bar (Android & iOS — frees ~82% of viewport for reading!) */}
                <MobileCommandBar
                  language={language}
                  inputText={inputText}
                  inputMode={inputMode}
                  dicePolicy={dicePolicy}
                  liveAssessment={liveAssessment}
                  selectedItem={selectedItem}
                  actionsCount={campaign.actions.length}
                  isBusy={isBusy}
                  textareaRef={mobileTextareaRef}
                  onChangeInputText={(val) => {
                    setInputText(val);
                    onTypingActivity();
                  }}
                  onChangeInputMode={setInputMode}
                  onCycleDicePolicy={cycleDicePolicy}
                  onClearSelectedItem={() => setSelectedItem(null)}
                  onOpenChoicesSheet={() => setMobileChoicesOpen(true)}
                  onSubmit={handleSubmit}
                />

                {/* Desktop Full 2x2 Choices + Spotlight Command Bar */}
                <div className="hidden md:block">
                {campaign.actions.length > 0 ? (
                  <div data-tour="choices-area" className="mb-3 space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[11px]">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-semibold uppercase tracking-wider text-[var(--accent)]">
                          {t('Suas Escolhas', 'Your Choices', 'Vos choix')}
                        </span>
                        {partyCompanions.length > 0 ? (
                          <div className="inline-flex flex-wrap items-center gap-1">
                            <span className="text-[10px] text-[var(--text-muted)]">·</span>
                            <button
                              type="button"
                              onClick={() => setSelectedActorId('player')}
                              className={`rounded-md border px-1.5 py-0.5 text-[10px] font-semibold transition ${
                                !selectedActorNpc
                                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                              }`}
                            >
                              ★ {campaign.player.name.split(' ')[0]}
                            </button>
                            {partyCompanions.map((npc) => {
                              const prof = computeNpcCombatProfile(
                                npc,
                                campaign.ruleset,
                                campaign.difficulty,
                              );
                              const mainAttr = npc.assistAttribute ?? 'wis';
                              const mod = getAttributeModifier(prof.effectiveAttrs[mainAttr] ?? 10);
                              const active = selectedActorNpc?.id === npc.id;
                              return (
                                <button
                                  key={npc.id}
                                  type="button"
                                  onClick={() => setSelectedActorId(npc.id)}
                                  title={t(
                                    `Fazer testes usando a ficha e atributos de ${npc.name} (estilo Baldur's Gate 3)`,
                                    `Roll checks using ${npc.name}'s stats (Baldur's Gate 3 style)`,
                                    `Lancer les dés avec les stats de ${npc.name} (style Baldur's Gate 3)`,
                                  )}
                                  className={`rounded-md border px-1.5 py-0.5 text-[10px] font-semibold transition ${
                                    active
                                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                                  }`}
                                >
                                  {npc.name.split(' ')[0]}{' '}
                                  <span className="font-mono-tech text-[9px] opacity-80">
                                    {ATTRIBUTE_META[mainAttr].short[language]} {formatModifier(mod)}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        ) : null}
                      </div>
                      <span className="text-[var(--text-muted)]">
                        {t(
                          'Clique para escolher ou escreva abaixo',
                          'Click to choose or write below',
                          'Cliquez pour choisir ou écrivez ci-dessous',
                        )}
                      </span>
                    </div>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {campaign.actions.map((action, idx) => {
                      const Icon = INTENT_ICON[action.intent] ?? Sparkles;
                      const cardCheck = assessSuggestedAction(
                        action,
                        activeActorSkills,
                        campaign.difficulty,
                        campaign.player.tension,
                        dicePolicy,
                        activeActorAttrs,
                        activeActorSkillLevels,
                      );
                      const isHighRisk = action.risk === 'high';
                      const attrShort =
                        ATTRIBUTE_META[cardCheck.attribute].short[language];
                      return (
                        <div
                          key={action.id}
                          style={{ animationDelay: `${idx * 45}ms` }}
                          onClick={() => handleActionCardClick(action)}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              handleActionCardClick(action);
                            }
                          }}
                          className={`animate-choice-in group flex cursor-pointer items-start justify-between gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 p-3 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--accent)] hover:bg-[var(--bg-elevated)] hover:shadow-md active:translate-y-0 active:scale-[0.99] ${
                            isBusy ? 'pointer-events-none opacity-50' : ''
                          }`}
                        >
                          <div className="flex min-w-0 flex-1 items-start gap-2.5">
                            <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]">
                              <Icon className="h-3.5 w-3.5" />
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="mb-0.5 flex flex-wrap items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                                <span>
                                  {action.effectTag ||
                                    INTENT_LABELS[action.intent][language]}
                                </span>
                                <span
                                  title={`${ATTRIBUTE_META[cardCheck.attribute].full[language]} ${formatModifier(cardCheck.attributeMod)}`}
                                  className="font-mono-tech rounded bg-[var(--bg-canvas)]/80 px-1.5 py-0.5 text-[9px] font-bold tracking-normal text-[var(--text-secondary)]"
                                >
                                  {attrShort} {formatModifier(cardCheck.attributeMod)}
                                </span>
                                {cardCheck.requiresRoll ? (
                                  <span
                                    title={`${cardCheck.reason || t('Teste de risco', 'Risk check', 'Test risqué')} · ${attrShort} ${formatModifier(cardCheck.attributeMod)}${
                                      cardCheck.bonusSource
                                        ? ` + ${cardCheck.bonusSource}`
                                        : ''
                                    }`}
                                    className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[9px] font-bold tracking-normal normal-case ${
                                      isHighRisk
                                        ? 'border-[var(--danger)]/45 bg-[var(--danger)]/12 text-[var(--danger)]'
                                        : 'border-[var(--warning)]/45 bg-[var(--warning)]/12 text-[var(--warning)]'
                                    }`}
                                  >
                                    <Dices className="h-2.5 w-2.5" />
                                    d20
                                    {cardCheck.totalBonus !== 0
                                      ? ` · ${formatModifier(cardCheck.totalBonus)}`
                                      : ''}
                                  </span>
                                ) : (
                                  <span
                                    title={t(
                                      'Avança a história sem rolagem de dado',
                                      'Advances the story with no dice roll',
                                      'Fait avancer l’histoire sans jet de dé',
                                    )}
                                    className="rounded-md bg-[var(--bg-canvas)]/70 px-1.5 py-0.5 text-[9px] font-semibold tracking-normal normal-case text-[var(--success)]"
                                  >
                                    {t('Livre', 'Free', 'Libre')}
                                  </span>
                                )}
                                {action.unlockHint ? (
                                  <span className="inline-flex items-center gap-0.5 rounded-md bg-[var(--accent-soft)] px-1.5 py-0.5 text-[9px] font-semibold tracking-normal normal-case text-[var(--accent)]">
                                    <Sparkles className="h-2.5 w-2.5" />
                                    {action.unlockHint}
                                  </span>
                                ) : null}
                              </div>
                              <p className="text-xs leading-snug font-medium text-[var(--text-primary)]">
                                {action.label}
                              </p>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={(e) => handleCustomizeAction(e, action)}
                            title={t(
                              'Editar ação antes de enviar',
                              'Edit action before sending',
                              'Modifier l’action avant l’envoi',
                            )}
                            className="shrink-0 rounded-md p-1 text-[var(--text-muted)] opacity-60 transition hover:bg-[var(--bg-canvas)] hover:text-[var(--accent)] group-hover:opacity-100"
                          >
                            <Pencil className="h-3 w-3" />
                          </button>
                        </div>
                      );
                    })}
                    </div>
                  </div>
                ) : null}

                {/* Spotlight Command Bar */}
                <div
                  data-tour="command-bar"
                  className="rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-2.5 shadow-[var(--shadow-elevated)]"
                >
                  <div className="mb-2 flex flex-wrap items-center gap-2 px-1">
                    {/* Clear 3-mode pill toggle: Agir vs Falar vs Dirigir */}
                    <div className="inline-flex rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 p-0.5">
                      <button
                        type="button"
                        onClick={() => setInputMode('act')}
                        title={t(
                          'Descrever uma ação, movimento, exploração ou combate',
                          'Describe an action, movement, exploration, or combat',
                          'Décrire une action, un déplacement, une exploration ou un combat',
                        )}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                          inputMode === 'act'
                            ? 'bg-[var(--accent-soft)] text-[var(--accent)] shadow-sm'
                            : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        <Compass className="h-3.5 w-3.5" />
                        <span>
                          {t('Agir', 'Act', 'Agir')}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setInputMode('say')}
                        title={t(
                          'Falar em diálogo com personagens da cena',
                          'Speak in dialogue with scene characters',
                          'Parler en dialogue avec les personnages présents',
                        )}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                          inputMode === 'say'
                            ? 'bg-[var(--accent-soft)] text-[var(--accent)] shadow-sm'
                            : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        <MessageSquare className="h-3.5 w-3.5" />
                        <span>
                          {t('Falar', 'Say', 'Parler')}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setInputMode('direct')}
                        title={t(
                          'Guiar a história como co-autor: mudar linha do tempo, apresentar personagens ou corrigir o cenário (sempre sem dado)',
                          'Direct the story as co-author: adjust timeline, introduce characters, or tweak setting details (no dice roll)',
                          'Diriger le récit en co-auteur : ajuster la chronologie, introduire des personnages ou adapter le décor (sans dé)',
                        )}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                          inputMode === 'direct'
                            ? 'bg-[var(--accent-soft)] text-[var(--accent)] shadow-sm'
                            : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        <Wand2 className="h-3.5 w-3.5" />
                        <span>
                          {t('Dirigir', 'Direct', 'Diriger')}
                        </span>
                      </button>
                    </div>

                    {/* Transparent Dice Policy & Live Trigger Pill */}
                    <button
                      type="button"
                      disabled={inputMode === 'direct'}
                      onClick={cycleDicePolicy}
                      title={
                        inputMode === 'direct'
                          ? t(
                              'Modo Dirigir nunca rola dado — a IA obedece sua direção narrativa',
                              'Direct mode never rolls dice — the AI follows your narrative cue',
                              'Le mode Diriger ne lance jamais de dé — l’IA suit votre indication narrative',
                            )
                          : t(
                              'Clique para alternar: d20 Automático (só quando há risco) → Forçar teste → Sem dado',
                              'Click to cycle: Auto d20 (only on risk) → Force check → No dice',
                              'Cliquez pour alterner : d20 Auto (si risqué) → Forcer test → Sans dé',
                            )
                      }
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
                        inputMode === 'direct'
                          ? 'border-[var(--accent)]/40 bg-[var(--accent-soft)] text-[var(--accent)]'
                          : dicePolicy === 'force'
                            ? 'border-[var(--accent)]/60 bg-[var(--accent-soft)] text-[var(--accent)]'
                            : dicePolicy === 'off'
                              ? 'border-[var(--success)]/45 bg-[var(--success)]/12 text-[var(--success)]'
                              : liveAssessment.requiresRoll
                                ? 'border-[var(--warning)]/60 bg-[var(--warning)]/14 text-[var(--warning)]'
                                : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)]/50 text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      <Dices className="h-3.5 w-3.5" />
                      <span>
                        {inputMode === 'direct'
                          ? t(
                              'Sem dado · Direção da História',
                              'No dice · Story Direction',
                              'Sans dé · Direction du récit',
                            )
                          : dicePolicy === 'force'
                            ? t('d20: Forçar teste', 'd20: Force check', 'd20 : Forcer test')
                            : dicePolicy === 'off'
                              ? t('Sem dado (Narrativo)', 'No dice (Narrative)', 'Sans dé (Narratif)')
                              : liveAssessment.requiresRoll
                                ? `${t('Rolará d20', 'Will roll d20', 'Jet d20')} · ${liveAssessment.reason}${
                                    liveAssessment.attribute
                                      ? ` (${ATTRIBUTE_META[liveAssessment.attribute].short[language]}${
                                          typeof liveAssessment.totalBonus === 'number' &&
                                          liveAssessment.totalBonus !== 0
                                            ? ` ${formatModifier(liveAssessment.totalBonus)}`
                                            : ''
                                        })`
                                      : ''
                                  }`
                                : t('d20 Auto · Sem dado', 'd20 Auto · Free action', 'd20 Auto · Sans dé')}
                      </span>
                    </button>

                    {selectedItem ? (
                      <span className="ml-auto inline-flex items-center gap-1.5 rounded-lg border border-[var(--accent)] bg-[var(--accent-soft)] px-2.5 py-1 text-[11px] font-medium text-[var(--accent)]">
                        <span>{t('Item:', 'Item:', 'Objet :')} {selectedItem.name}</span>
                        <button
                          type="button"
                          onClick={() => setSelectedItem(null)}
                          className="hover:text-[var(--text-primary)]"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ) : null}
                  </div>

                  <div className="flex items-end gap-2">
                    <textarea
                      ref={textareaRef}
                      rows={1}
                      value={inputText}
                      onChange={(e) => {
                        setInputText(e.target.value);
                        onTypingActivity();
                      }}
                      onKeyDown={(e) => {
                        if (
                          e.key === 'Enter' &&
                          !e.shiftKey &&
                          !e.repeat &&
                          !e.nativeEvent.isComposing
                        ) {
                          e.preventDefault();
                          handleSubmit();
                        }
                      }}
                      placeholder={
                        inputMode === 'direct'
                          ? language === 'en'
                            ? 'Guide the story, adjust the timeline, introduce an NPC or rewrite the scene context...'
                            : language === 'fr'
                              ? 'Orientez le récit, ajustez la chronologie ou introduisez un personnage...'
                              : 'Guie a narrativa, volte no tempo, apresente um personagem ou ajuste o cenário (ex: "Ainda falta 1 semana para o surto e Jonas tem uma vizinha...")...'
                          : inputMode === 'say'
                            ? language === 'en'
                              ? 'Write what you say aloud (e.g. "Who passed through here last night?")...'
                              : language === 'fr'
                                ? 'Écrivez ce que vous dites à voix haute...'
                                : 'Escreva o que você diz em diálogo (ex: "Quem esteve aqui ontem à noite?")...'
                            : language === 'en'
                              ? 'Describe what you do (explore, inspect, confront, sneak)...'
                              : language === 'fr'
                                ? 'Décrivez votre action (explorer, observer, combattre)...'
                                : 'Descreva o que você faz (explorar, examinar, lutar, agir)...'
                      }
                      className="max-h-32 min-h-[42px] flex-1 resize-none bg-transparent px-2 py-2 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none"
                    />
                    <button
                      type="button"
                      disabled={isBusy || (!inputText.trim() && !selectedItem)}
                      onClick={handleSubmit}
                      className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 text-xs font-semibold text-[var(--accent-contrast)] transition hover:brightness-110 disabled:opacity-40"
                    >
                      <Send className="h-3.5 w-3.5" />
                      <span>
                        {inputMode === 'direct'
                          ? language === 'en'
                            ? 'Direct'
                            : language === 'fr'
                              ? 'Diriger'
                              : 'Guiar'
                          : inputMode === 'say'
                            ? language === 'en'
                              ? 'Say'
                              : language === 'fr'
                                ? 'Parler'
                                : 'Falar'
                            : copy.sendAction}
                      </span>
                    </button>
                  </div>
                </div>
                </div>
              </>
            )}
          </div>
        ) : null}
      </section>

      {/* Desktop Right Zen Browser Split / Auto-Peek HUD */}
      {!focusMode ? (
        <aside
          data-tour="right-hud"
          className="relative hidden w-[350px] shrink-0 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] lg:block xl:w-[395px] 2xl:w-[415px]"
        >
          <button
            type="button"
            onClick={onToggleRightHud}
            title={t('Recolher Painel Direito (Zen Foco)', 'Collapse Right Panel (Zen Focus)', 'Replier le panneau droit (Focus Zen)')}
            className="absolute top-1/2 -left-3 z-20 flex h-12 w-5 -translate-y-1/2 items-center justify-center rounded-l-lg border border-r-0 border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-muted)] shadow-md transition hover:bg-[var(--bg-elevated)] hover:text-[var(--accent)]"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
          <ContextHud
            campaign={campaign}
            language={language}
            useClassicDndNames={settings.useClassicDndNames}
            isSummarizing={isSummarizing}
            isGeneratingPortrait={isGeneratingPortrait}
            generatingNpcPortraitId={generatingNpcPortraitId}
            onUseItem={handleUseItemFromHud}
            onToggleEquipItem={onToggleEquipItem}
            onSpendAttributePoint={onSpendAttributePoint}
            onTogglePartyMember={onTogglePartyMember}
            onGenerateNpcPortrait={onGenerateNpcPortrait}
            onBuildStrongholdUpgrade={onBuildStrongholdUpgrade}
            onOpenWorldMap={onOpenWorldMap}
            onOpenCharacterInventory={onOpenCharacterInventory}
            onOpenBaseBlueprint={onOpenBaseBlueprint}
            onOpenRelationships={onOpenRelationships}
            onOpenEditProtagonist={onOpenEditProtagonist}
            onOpenLevelUpModal={onOpenLevelUpModal}
            onOpenRespec={onOpenRespec}
            onOpenPartyBuild={onOpenPartyBuild}
            onMigrateToDnd52={onMigrateToDnd52}
            onMentionNpc={handleMentionNpcFromHud}
            onTravelLocation={handleTravelFromHud}
            onAddCanonFact={onAddCanonFact}
            onRemoveCanonFact={onRemoveCanonFact}
            onUpdateWorldNotes={onUpdateWorldNotes}
            onSummarizeNow={onSummarizeNow}
            onConcludeCampaign={onConcludeCampaign}
            onGeneratePortrait={onGeneratePortrait}
            onZoomImage={(url, caption, engine) =>
              setLightboxImage({ url, caption, engine })
            }
          />
        </aside>
      ) : (
        <div className="hidden lg:block">
          {!rightHudPeek ? (
            <button
              type="button"
              onMouseEnter={() => setRightHudPeek(true)}
              onClick={onToggleRightHud}
              title={t('Puxar Painel Direito (Ficha & Mundo)', 'Open Right Panel (Sheet & World)', 'Ouvrir le panneau droit (Fiche & Monde)')}
              className="fixed top-1/2 right-0 z-30 flex -translate-y-1/2 flex-col items-center gap-1 rounded-l-xl border border-r-0 border-[var(--border-strong)] bg-[var(--bg-glass)] px-1 py-4 text-[var(--text-muted)] shadow-lg backdrop-blur-xl transition hover:px-1.5 hover:text-[var(--accent)]"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              <span className="h-6 w-0.5 rounded-full bg-[var(--accent)]/60" />
            </button>
          ) : (
            <div
              onMouseLeave={() => setRightHudPeek(false)}
              className="animate-zen-peek-right fixed top-12 right-3 bottom-3 z-40 flex w-[380px] flex-col overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-canvas)]/95 p-2 shadow-[0_18px_50px_rgba(0,0,0,0.6)] backdrop-blur-2xl"
            >
              <div className="mb-1.5 flex items-center justify-between px-1.5">
                <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--text-muted)]">
                  {t('Ficha & Mundo (Prévia Zen)', 'Sheet & World (Zen Peek)', 'Fiche & Monde (Aperçu Zen)')}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setRightHudPeek(false);
                    onToggleRightHud();
                  }}
                  title={t('Fixar Painel Direito em Split', 'Pin Right Panel Split', 'Épingler le panneau droit')}
                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-strong)] bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--accent)] transition hover:brightness-110"
                >
                  <Pin className="h-3 w-3" />
                  {t('Fixar Split', 'Pin Split', 'Épingler')}
                </button>
              </div>
              <div className="min-h-0 flex-1 overflow-hidden">
                <ContextHud
                  campaign={campaign}
                  language={language}
                  useClassicDndNames={settings.useClassicDndNames}
                  isSummarizing={isSummarizing}
                  isGeneratingPortrait={isGeneratingPortrait}
                  generatingNpcPortraitId={generatingNpcPortraitId}
                  onUseItem={handleUseItemFromHud}
                  onToggleEquipItem={onToggleEquipItem}
                  onSpendAttributePoint={onSpendAttributePoint}
                  onTogglePartyMember={onTogglePartyMember}
                  onGenerateNpcPortrait={onGenerateNpcPortrait}
                  onBuildStrongholdUpgrade={onBuildStrongholdUpgrade}
                  onOpenWorldMap={() => {
                    setRightHudPeek(false);
                    onOpenWorldMap?.();
                  }}
                  onOpenCharacterInventory={() => {
                    setRightHudPeek(false);
                    onOpenCharacterInventory?.();
                  }}
                  onOpenBaseBlueprint={() => {
                    setRightHudPeek(false);
                    onOpenBaseBlueprint?.();
                  }}
                  onOpenRelationships={(npcId) => {
                    setRightHudPeek(false);
                    onOpenRelationships?.(npcId);
                  }}
                  onOpenEditProtagonist={() => {
                    setRightHudPeek(false);
                    onOpenEditProtagonist?.();
                  }}
                  onOpenLevelUpModal={() => {
                    setRightHudPeek(false);
                    onOpenLevelUpModal?.();
                  }}
                  onOpenRespec={() => {
                    setRightHudPeek(false);
                    onOpenRespec?.();
                  }}
                  onOpenPartyBuild={(npcId) => {
                    setRightHudPeek(false);
                    onOpenPartyBuild?.(npcId);
                  }}
                  onMigrateToDnd52={() => {
                    setRightHudPeek(false);
                    onMigrateToDnd52?.();
                  }}
                  onMentionNpc={handleMentionNpcFromHud}
                  onTravelLocation={handleTravelFromHud}
                  onAddCanonFact={onAddCanonFact}
                  onRemoveCanonFact={onRemoveCanonFact}
                  onUpdateWorldNotes={onUpdateWorldNotes}
                  onSummarizeNow={onSummarizeNow}
                  onConcludeCampaign={onConcludeCampaign}
                  onGeneratePortrait={onGeneratePortrait}
                  onZoomImage={(url, caption, engine) =>
                    setLightboxImage({ url, caption, engine })
                  }
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* Mobile Right HUD Slide-over Sheet (Triggered from GNOME TopBar Right Button) */}
      {mobileRightHudOpen ? (
        <div className="animate-backdrop-in fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm lg:hidden">
          <div
            className="fixed inset-0"
            onClick={onCloseMobileRightHud}
            aria-hidden="true"
          />
          <div
            className="animate-drawer-right relative z-10 flex h-full w-full max-w-sm flex-col bg-[var(--bg-canvas)] px-3"
            style={{
              paddingTop: 'max(0.75rem, env(safe-area-inset-top))',
              paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))',
            }}
          >
            <div className="mb-2 flex items-center justify-between px-1">
              <span className="font-display text-sm font-semibold text-[var(--accent)]">
                {t('Mundo, Memória & Ficha', 'World, Memory & Sheet', 'Monde, Mémoire & Fiche')}
              </span>
              <button
                type="button"
                onClick={onCloseMobileRightHud}
                className="rounded-lg border border-[var(--border-subtle)] p-1.5 text-[var(--text-secondary)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-hidden">
              <ContextHud
                campaign={campaign}
                language={language}
                useClassicDndNames={settings.useClassicDndNames}
                isSummarizing={isSummarizing}
                isGeneratingPortrait={isGeneratingPortrait}
                generatingNpcPortraitId={generatingNpcPortraitId}
                onUseItem={handleUseItemFromHud}
                onToggleEquipItem={onToggleEquipItem}
                onSpendAttributePoint={onSpendAttributePoint}
                onTogglePartyMember={onTogglePartyMember}
                onGenerateNpcPortrait={onGenerateNpcPortrait}
                onBuildStrongholdUpgrade={onBuildStrongholdUpgrade}
                onOpenWorldMap={() => {
                  onCloseMobileRightHud();
                  onOpenWorldMap?.();
                }}
                onOpenCharacterInventory={() => {
                  onCloseMobileRightHud();
                  onOpenCharacterInventory?.();
                }}
                onOpenBaseBlueprint={() => {
                  onCloseMobileRightHud();
                  onOpenBaseBlueprint?.();
                }}
                onOpenRelationships={(npcId) => {
                  onCloseMobileRightHud();
                  onOpenRelationships?.(npcId);
                }}
                onOpenEditProtagonist={() => {
                  onCloseMobileRightHud();
                  onOpenEditProtagonist?.();
                }}
                onOpenLevelUpModal={() => {
                  onCloseMobileRightHud();
                  onOpenLevelUpModal?.();
                }}
                onOpenRespec={() => {
                  onCloseMobileRightHud();
                  onOpenRespec?.();
                }}
                onOpenPartyBuild={(npcId) => {
                  onCloseMobileRightHud();
                  onOpenPartyBuild?.(npcId);
                }}
                onMigrateToDnd52={() => {
                  onCloseMobileRightHud();
                  onMigrateToDnd52?.();
                }}
                onMentionNpc={handleMentionNpcFromHud}
                onTravelLocation={handleTravelFromHud}
                onAddCanonFact={onAddCanonFact}
                onRemoveCanonFact={onRemoveCanonFact}
                onUpdateWorldNotes={onUpdateWorldNotes}
                onSummarizeNow={onSummarizeNow}
                onConcludeCampaign={onConcludeCampaign}
                onGeneratePortrait={onGeneratePortrait}
                onZoomImage={(url, caption, engine) =>
                  setLightboxImage({ url, caption, engine })
                }
              />
            </div>
          </div>
        </div>
      ) : null}

      {/* Fullscreen Image Lightbox */}
      {lightboxImage ? (
        <div
          onClick={() => setLightboxImage(null)}
          className="animate-backdrop-in fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-modal-spring relative max-h-[90vh] max-w-4xl overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setLightboxImage(null)}
              className="absolute top-3 right-3 z-10 rounded-full bg-black/65 p-2 text-white transition hover:bg-black"
            >
              <X className="h-4 w-4" />
            </button>
            <img
              src={lightboxImage.url}
              alt={lightboxImage.caption || t('Ilustração', 'Illustration', 'Illustration')}
              className="max-h-[80vh] w-full object-contain"
            />
            {lightboxImage.caption ? (
              <div className="flex items-center justify-between border-t border-[var(--border-subtle)] px-4 py-3 text-xs text-[var(--text-secondary)]">
                <span>{lightboxImage.caption}</span>
                <span className="text-[11px] text-[var(--accent)]">
                  {lightboxImage.engine === 'gemini'
                    ? 'Gemini Nano Banana 2.1'
                    : lightboxImage.engine === 'media_pack'
                      ? t('Galeria · Tags (Consistente)', 'Media Pack (Tag-Matched)', 'Galerie · Tags')
                      : t('Arte Procedural Demo', 'Procedural Demo Art', 'Art procédural démo')}
                </span>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* Native-feeling Mobile Choices Bottom Sheet (Android & iOS) */}
      <MobileChoicesSheet
        open={mobileChoicesOpen}
        campaign={campaign}
        language={language}
        dicePolicy={dicePolicy}
        effectiveAttrs={effectiveAttrs}
        isBusy={isBusy}
        onClose={() => setMobileChoicesOpen(false)}
        onSelectAction={handleActionCardClick}
        onCustomizeAction={handleCustomizeAction}
      />
    </div>
  );
}
