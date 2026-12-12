import {
  Activity,
  Award,
  Backpack,
  BookOpen,
  Brain,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Coins,
  Compass,
  Crown,
  Eye,
  FilePlus2,
  Flag,
  Flame,
  Footprints,
  Gem,
  Globe2,
  Hammer,
  Heart,
  Home,
  Key,
  Layers,
  Map as MapIcon,
  MapPin,
  MessageSquare,
  Navigation,
  Package,
  Pencil,
  Pin,
  Plus,
  RotateCcw,
  Scale,
  ScrollText,
  Shield,
  ShieldCheck,
  Skull,
  Sparkles,
  Sword,
  Target,
  Trash2,
  UserMinus,
  UserPlus,
  Users,
  Wand2,
  Wrench,
  X,
  XCircle,
  Zap,
} from 'lucide-react';
import { useState } from 'react';
import {
  BOND_RANK_META,
  computeBondRank,
  computePartyBondBonuses,
  inferEffectiveRomanceStatus,
  ROMANCE_STATUS_META,
} from '../engine/bondSystem';
import { resolveFactionHierarchy } from '../engine/orgSystem';
import {
  DND_CONDITIONS,
  DND_FEATS,
  DND_SKILLS,
  DND_SPELLS,
  DND_WEAPON_MASTERIES,
} from '../data/dnd52Catalog';
import { DIFFICULTIES, STORY_PACE_OPTIONS, UI_COPY } from '../data/presets';
import {
  computeArmorClass,
  computeInitiativeBonus,
  computePassiveScore,
  computeSavingThrowModifier,
  computeSkillModifier,
  computeSpeedFeet,
  computeSpellcastingInfo,
  formatSpeedMetric,
  getEffectiveProficiencyBonus,
  getMaxInspirationForRuleset,
  getThemedClassLabel,
  getThemedSkillLabel,
  getThemedSpeciesLabel,
  getThemedSpellLabel,
  isDndRuleset,
} from '../engine/dnd52Rules';
import {
  ALL_EQUIP_SLOTS,
  ATTRIBUTE_KEYS,
  ATTRIBUTE_META,
  formatModifier,
  getAttributeModifier,
  getAttributeTierMeta,
  getEffectiveAttributes,
  getEquippedGearBonuses,
  getNextAsiLevel,
  LOCATION_KIND_META,
  LOCATION_STATUS_META,
  MAX_LEVEL,
  MAX_PARTY_SIZE,
  NATURAL_ATTRIBUTE_CAP,
  RARITY_META,
  RELATIONSHIP_META,
  STRONGHOLD_UPGRADE_CATALOG,
} from '../engine/rpgSystem';
import {
  getBackgroundText,
  getClassResourceText,
  getConditionText,
  getEquipSlotLabel,
  getFeatText,
  getLocationKindLabel,
  getLocationStatusLabel,
  getMasteryText,
  getRarityLabel,
  getRelationshipLabel,
  getSkillText,
  getSpeciesText,
  getSpellText,
  getSubclassText,
} from '../i18n/catalogLocalizers';
import { fmtNumberForLang, pickLang } from '../i18n/pure';
import type {
  AttributeId,
  Campaign,
  DndSkillId,
  EquipSlot,
  FactionStanding,
  InventoryItem,
  ItemCategory,
  LanguageId,
  LocationDanger,
  LocationRecord,
  NpcRecord,
  NpcStance,
  WorldConfig,
} from '../types/game';

interface ContextHudProps {
  campaign: Campaign;
  language: LanguageId;
  useClassicDndNames?: boolean;
  isSummarizing: boolean;
  isGeneratingPortrait: boolean;
  generatingNpcPortraitId?: string | null;
  onUseItem: (item: InventoryItem) => void;
  onToggleEquipItem?: (itemId: string) => void;
  onSpendAttributePoint?: (attr: AttributeId) => void;
  onTogglePartyMember?: (npcId: string) => void;
  onGenerateNpcPortrait?: (npcId: string) => void;
  onBuildStrongholdUpgrade?: (upgradeId: string) => void;
  onOpenWorldMap?: () => void;
  onOpenCharacterInventory?: () => void;
  onOpenBaseBlueprint?: () => void;
  onOpenRelationships?: (npcId?: string) => void;
  onOpenEditProtagonist?: () => void;
  onOpenLevelUpModal?: () => void;
  onOpenRespec?: () => void;
  onOpenPartyBuild?: (npcId?: string) => void;
  onMigrateToDnd52?: () => void;
  onMentionNpc: (npc: NpcRecord) => void;
  onTravelLocation: (loc: LocationRecord) => void;
  onAddCanonFact: (factText: string) => void;
  onRemoveCanonFact: (factId: string) => void;
  onUpdateWorldNotes?: (
    patch: Partial<Pick<WorldConfig, 'era' | 'history' | 'premise' | 'creativePrompt'>>,
  ) => void;
  onSummarizeNow: () => void;
  onConcludeCampaign: () => void;
  onGeneratePortrait: () => void;
  onZoomImage?: (url: string, caption?: string, engine?: 'gemini' | 'demo') => void;
}

const CATEGORY_ICON: Record<ItemCategory, typeof Sword> = {
  weapon: Sword,
  armor: Shield,
  shield: ShieldCheck,
  accessory: Gem,
  tool: Wrench,
  relic: Sparkles,
  consumable: Flame,
  clue: Key,
  material: Package,
  misc: Backpack,
};

const STANCE_META: Record<
  NpcStance,
  { pt: string; en: string; fr: string; color: string; bg: string }
> = {
  ally: { pt: 'Aliado', en: 'Ally', fr: 'Allié', color: 'var(--success)', bg: 'rgba(110, 196, 134, 0.14)' },
  neutral: { pt: 'Neutro', en: 'Neutral', fr: 'Neutre', color: 'var(--text-secondary)', bg: 'var(--bg-surface)' },
  suspicious: { pt: 'Suspeito', en: 'Suspicious', fr: 'Suspect', color: 'var(--warning)', bg: 'rgba(234, 179, 8, 0.14)' },
  hostile: { pt: 'Hostil', en: 'Hostile', fr: 'Hostile', color: 'var(--danger)', bg: 'rgba(224, 93, 82, 0.14)' },
  unknown: { pt: 'Incerto', en: 'Uncertain', fr: 'Incertain', color: 'var(--text-muted)', bg: 'var(--bg-surface)' },
};

const FACTION_META: Record<
  FactionStanding,
  { pt: string; en: string; fr: string; color: string; bg: string }
> = {
  allied: { pt: 'Aliada', en: 'Allied', fr: 'Alliée', color: 'var(--success)', bg: 'rgba(110, 196, 134, 0.14)' },
  neutral: { pt: 'Neutra', en: 'Neutral', fr: 'Neutre', color: 'var(--text-secondary)', bg: 'var(--bg-surface)' },
  wary: { pt: 'Cautelosa', en: 'Wary', fr: 'Méfiante', color: 'var(--warning)', bg: 'rgba(234, 179, 8, 0.14)' },
  hostile: { pt: 'Hostil', en: 'Hostile', fr: 'Hostile', color: 'var(--danger)', bg: 'rgba(224, 93, 82, 0.14)' },
};

const DANGER_META: Record<LocationDanger, { pt: string; en: string; fr: string; color: string }> = {
  safe: { pt: 'Seguro', en: 'Safe', fr: 'Sûr', color: 'var(--success)' },
  tense: { pt: 'Tenso', en: 'Tense', fr: 'Tendu', color: 'var(--warning)' },
  hostile: { pt: 'Hostil', en: 'Hostile', fr: 'Hostile', color: 'var(--danger)' },
};

export function ContextHud({
  campaign,
  language,
  useClassicDndNames = false,
  isSummarizing,
  isGeneratingPortrait,
  generatingNpcPortraitId,
  onUseItem,
  onToggleEquipItem,
  onSpendAttributePoint,
  onTogglePartyMember,
  onGenerateNpcPortrait,
  onBuildStrongholdUpgrade,
  onOpenWorldMap,
  onOpenCharacterInventory,
  onOpenBaseBlueprint,
  onOpenRelationships,
  onOpenEditProtagonist,
  onOpenLevelUpModal,
  onOpenRespec,
  onOpenPartyBuild,
  onMigrateToDnd52,
  onMentionNpc,
  onTravelLocation,
  onAddCanonFact,
  onRemoveCanonFact,
  onUpdateWorldNotes,
  onSummarizeNow,
  onConcludeCampaign,
  onGeneratePortrait,
  onZoomImage,
}: ContextHudProps) {
  const [activeTab, setActiveTab] = useState<
    'sheet' | 'pack' | 'world' | 'quests' | 'chronicle'
  >('sheet');
  const [worldSubTab, setWorldSubTab] = useState<'lore' | 'memory' | 'codex' | 'base'>('lore');
  const [newFactInput, setNewFactInput] = useState('');
  const [showAll18Skills, setShowAll18Skills] = useState(false);
  const [showGrimoireSection, setShowGrimoireSection] = useState(false);
  const [isEditingLore, setIsEditingLore] = useState(false);
  const [draftEra, setDraftEra] = useState(campaign.world.era);
  const [draftHistory, setDraftHistory] = useState(campaign.world.history);
  const [draftPremise, setDraftPremise] = useState(campaign.world.premise);
  const [draftCreativePrompt, setDraftCreativePrompt] = useState(
    campaign.world.creativePrompt ?? '',
  );

  const startEditingLore = () => {
    setDraftEra(campaign.world.era);
    setDraftHistory(campaign.world.history);
    setDraftPremise(campaign.world.premise);
    setDraftCreativePrompt(campaign.world.creativePrompt ?? '');
    setIsEditingLore(true);
  };

  const saveEditingLore = () => {
    onUpdateWorldNotes?.({
      era: draftEra.trim() || campaign.world.era,
      history: draftHistory.trim() || campaign.world.history,
      premise: draftPremise.trim() || campaign.world.premise,
      creativePrompt: draftCreativePrompt.trim() || undefined,
    });
    setIsEditingLore(false);
  };

  const copy = UI_COPY[language];
  const t = (pt: string, en: string, fr: string) => pickLang(language, pt, en, fr);
  const { player, codex, world } = campaign;
  const isDnd = isDndRuleset(campaign);
  const dnd = player.dnd;
  const effectiveAttrs = getEffectiveAttributes(player);
  const gearBonuses = getEquippedGearBonuses(player.inventory);
  const difficultyMeta = DIFFICULTIES.find((d) => d.id === campaign.difficulty);
  const paceMeta = STORY_PACE_OPTIONS.find((p) => p.id === world.storyPace);
  const maxInsp = getMaxInspirationForRuleset(campaign.ruleset);
  const acInfo = isDnd ? computeArmorClass(player, 0, language) : null;
  const initBonus = isDnd
    ? computeInitiativeBonus(player, campaign.difficulty, codex.npcs)
    : 0;
  const speedFeet = isDnd ? computeSpeedFeet(player) : 30;
  const passivePerception = isDnd
    ? computePassiveScore(player, 'perception', campaign.difficulty, codex.npcs)
    : 10;
  const partyBondBonuses = computePartyBondBonuses(codex.npcs, language);
  const spellcastingInfo = isDnd ? computeSpellcastingInfo(player, campaign.difficulty) : null;
  const hasPendingLevelChoices = Boolean(
    isDnd &&
      dnd &&
      (dnd.pendingSubclassChoice ||
        (dnd.pendingAsiOrFeat ?? 0) > 0 ||
        dnd.pendingEpicBoon),
  );
  const vigorPct = Math.max(
    0,
    Math.min(100, (player.vigor / Math.max(1, player.maxVigor)) * 100),
  );

  const initials = player.name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');

  const activeQuests = player.quests.filter((q) => q.status === 'active');
  const resolvedQuests = player.quests.filter((q) => q.status !== 'active');
  const worldCount =
    codex.npcs.length + codex.locations.length + codex.canonFacts.length;
  const isEnded =
    campaign.status === 'ended_fallen' || campaign.status === 'ended_victory';
  const partyMembers = codex.npcs.filter(
    (n) => n.inParty && n.status === 'alive',
  );
  const inspirationCount = Math.min(maxInsp, player.inspiration ?? (isDnd ? 1 : 1));

  const handlePinFact = () => {
    const trimmed = newFactInput.trim();
    if (!trimmed) return;
    onAddCanonFact(trimmed);
    setNewFactInput('');
  };

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 shadow-[var(--shadow-card)] backdrop-blur-md">
      {/* Main 5 Tabs */}
      <div className="grid grid-cols-5 gap-1 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/45 p-1.5">
        {(
          [
            { id: 'sheet', label: copy.sheetTab, icon: Shield },
            { id: 'pack', label: copy.inventoryTab, icon: Backpack, count: player.inventory.length },
            { id: 'world', label: copy.worldTab, icon: Globe2, count: worldCount },
            { id: 'quests', label: copy.questsTab, icon: Target, count: activeQuests.length },
            { id: 'chronicle', label: copy.chronicleTab, icon: BookOpen, count: player.journal.length + campaign.eraSummaries.length },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex flex-col items-center justify-center gap-1 rounded-xl px-1 py-2 text-[10px] font-medium transition ${
                active
                  ? 'border border-[var(--border-strong)] bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
              }`}
            >
              <div className="relative">
                <Icon className="h-3.5 w-3.5" />
                {'count' in tab && tab.count > 0 ? (
                  <span className="font-mono-tech absolute -top-1.5 -right-2.5 rounded-full bg-[var(--bg-elevated)] px-1 text-[9px] text-[var(--text-secondary)]">
                    {tab.count}
                  </span>
                ) : null}
              </div>
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Body */}
      <div key={activeTab} className="animate-tab-fade flex-1 overflow-y-auto p-4">
        {activeTab === 'sheet' ? (
          <div className="space-y-4">
            {/* Legacy 1-Click Migration Banner */}
            {!isDnd && !isEnded && onMigrateToDnd52 ? (
              <div className="rounded-xl border border-amber-400/45 bg-amber-500/10 p-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-amber-200">
                      <Sparkles className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                      {t(
                        'Campanha no Modo Legado (MYTHOS Clássico)',
                        'Legacy Mode Campaign (Classic MYTHOS)',
                        'Campagne en Mode Hérité (MYTHOS Classique)',
                      )}
                    </div>
                    <p className="mt-0.5 text-[10px] leading-snug text-amber-100/80">
                      {t(
                        'Converta herói e aliados para D&D 5e 2024 (CA, 18 Perícias, Salvaguardas, Magias & Maestrias). Um backup automático é salvo antes.',
                        'Convert hero and allies to D&D 5e 2024 (AC, 18 Skills, Saving Throws, Spells & Masteries). An automatic backup is saved first.',
                        'Convertissez héros et alliés vers D&D 5e 2024 (CA, 18 Compétences, Sauvegardes, Sorts & Maîtrises). Une sauvegarde automatique est créée avant.',
                      )}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onMigrateToDnd52}
                  className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-amber-400 px-3 py-1.5 text-[11px] font-bold text-slate-950 transition hover:brightness-110"
                >
                  <Wand2 className="h-3.5 w-3.5" />
                  {t(
                    'Migrar para D&D 5.2 (2024)',
                    'Migrate to D&D 5.2 (2024)',
                    'Migrer vers D&D 5.2 (2024)',
                  )}
                </button>
              </div>
            ) : null}

            {/* Pending Level-Up Modal Banner (Subclass / ASI / Feat / Epic Boon) */}
            {hasPendingLevelChoices && !isEnded && onOpenLevelUpModal ? (
              <button
                type="button"
                onClick={onOpenLevelUpModal}
                className="flex w-full items-center justify-between gap-2 rounded-xl border border-amber-400/60 bg-gradient-to-r from-amber-500/20 to-violet-500/20 px-3.5 py-2.5 text-left shadow-sm transition hover:brightness-110"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-amber-200">
                    <Award className="h-4 w-4 shrink-0 text-amber-400" />
                    <span>
                      {t(
                        `Evolução Pendente (Nv.${player.level})!`,
                        `Pending Level Up (Lv.${player.level})!`,
                        `Montée de niveau en attente (Nv.${player.level}) !`,
                      )}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[10px] text-amber-100/80">
                    {[
                      dnd?.pendingSubclassChoice
                        ? t('Escolher Subclasse', 'Choose Subclass', 'Choisir Sous-classe')
                        : null,
                      (dnd?.pendingAsiOrFeat ?? 0) > 0
                        ? t('ASI (+2) ou Talento', 'ASI (+2) or Feat', 'ASI (+2) ou Don')
                        : null,
                      dnd?.pendingEpicBoon
                        ? t('Dádiva Épica (Nv.19)', 'Epic Boon (Lv.19)', 'Don épique (Nv.19)')
                        : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                </div>
                <span className="shrink-0 rounded-lg bg-amber-400 px-2.5 py-1 text-[10px] font-bold text-slate-950">
                  {t('Escolher', 'Choose', 'Choisir')}
                </span>
              </button>
            ) : null}

            {/* Portrait / Crest + Identity */}
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3.5">
                {player.portraitUrl ? (
                  <button
                    type="button"
                    onClick={() =>
                      onZoomImage?.(
                        player.portraitUrl!,
                        `${player.name} · ${player.occupation}`,
                        player.portraitEngine,
                      )
                    }
                    title={t('Ampliar retrato', 'Enlarge portrait', 'Agrandir le portrait')}
                    className="group relative h-14 w-14 shrink-0 overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] shadow-md transition hover:border-[var(--accent)]"
                  >
                    <img
                      src={player.portraitUrl}
                      alt={player.name}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                    />
                  </button>
                ) : (
                  <div className="font-display flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-[var(--border-strong)] bg-[var(--accent-soft)] text-base font-bold text-[var(--accent)]">
                    {initials || 'M'}
                  </div>
                )}
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h3 className="truncate text-base font-semibold text-[var(--text-primary)]">
                      {player.name}
                    </h3>
                    <span className="font-mono-tech shrink-0 rounded-md border border-[var(--accent)]/50 bg-[var(--accent-soft)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--accent)]">
                      {t(`Nv.${player.level}`, `Lv.${player.level}`, `Nv.${player.level}`)}
                    </span>
                  </div>
                  {isDnd && dnd ? (
                    <p className="truncate text-xs font-medium text-[var(--accent)]">
                      {getThemedClassLabel(dnd.classId, world.primaryTheme, useClassicDndNames, false, language)}
                      {dnd.subclassId
                        ? ` (${getSubclassText(dnd.classId, dnd.subclassId, language)?.label ?? dnd.subclassId})`
                        : ''}{' '}
                      · {getThemedSpeciesLabel(dnd.speciesId, world.primaryTheme, useClassicDndNames, false, language)}
                    </p>
                  ) : null}
                  <p className="truncate text-[11px] text-[var(--text-secondary)]">
                    {isDnd && dnd
                      ? `${getBackgroundText(dnd.backgroundId, language).label} · ${player.age} ${t('anos', 'yrs', 'ans')}`
                      : `${player.occupation} · ${player.age} ${t('anos', 'yrs', 'ans')}${player.height ? ` · ${player.height}` : ''}`}
                  </p>
                  {player.physique ? (
                    <p className="truncate text-[10px] text-[var(--text-muted)]">
                      {t('Porte:', 'Build:', 'Stature :')} {player.physique}
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                {onOpenEditProtagonist && !isEnded ? (
                  <button
                    type="button"
                    onClick={onOpenEditProtagonist}
                    title={t(
                      'Editar Nome, Altura, Porte Físico e Atributos',
                      'Edit Name, Height, Build & Attributes',
                      'Modifier Nom, Taille, Corpulence & Attributs',
                    )}
                    className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-[var(--border-strong)] bg-[var(--accent-soft)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--accent)] transition hover:brightness-110"
                  >
                    <Pencil className="h-3 w-3" />
                    <span>{t('Editar', 'Edit', 'Éditer')}</span>
                  </button>
                ) : null}
                <button
                  type="button"
                  disabled={isGeneratingPortrait}
                  onClick={onGeneratePortrait}
                  title={
                    player.portraitUrl
                      ? t('Gerar novo retrato', 'Generate new portrait', 'Générer un nouveau portrait')
                      : t('Gerar retrato do personagem', 'Generate character portrait', 'Générer un portrait')
                  }
                  className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--accent)] transition hover:border-[var(--accent)] disabled:opacity-50"
                >
                  <Camera className={`h-3.5 w-3.5 ${isGeneratingPortrait ? 'animate-spin' : ''}`} />
                  <span>
                    {isGeneratingPortrait
                      ? '...'
                      : player.portraitUrl
                        ? t('Novo', 'New', 'Nouveau')
                        : t('Retrato', 'Portrait', 'Portrait')}
                  </span>
                </button>
              </div>
            </div>

            {/* 4-Badge D&D 5.2 Combat Strip (AC / Initiative / Speed / Passive Perception) */}
            {isDnd && acInfo ? (
              <div className="grid grid-cols-4 gap-1.5">
                <div
                  title={`${t('Classe de Armadura:', 'Armor Class:', 'Classe d’armure :')} ${acInfo.formula}`}
                  className="flex flex-col items-center rounded-xl border border-sky-400/35 bg-sky-500/10 px-1.5 py-1.5 text-center"
                >
                  <span className="inline-flex items-center gap-0.5 text-[9px] font-bold uppercase text-sky-300">
                    <Shield className="h-2.5 w-2.5" />
                    {t('CA', 'AC', 'CA')}
                  </span>
                  <span className="font-mono-tech text-sm font-black text-[var(--text-primary)]">
                    {acInfo.ac}
                  </span>
                </div>
                <div
                  title={t(
                    'Bônus de Iniciativa (1d20 + DES + talentos)',
                    'Initiative Bonus (1d20 + DEX + feats)',
                    'Bonus d’Initiative (1d20 + DEX + dons)',
                  )}
                  className="flex flex-col items-center rounded-xl border border-amber-400/35 bg-amber-500/10 px-1.5 py-1.5 text-center"
                >
                  <span className="inline-flex items-center gap-0.5 text-[9px] font-bold uppercase text-amber-300">
                    <Zap className="h-2.5 w-2.5" />
                    {t('Ini', 'Init', 'Ini')}
                  </span>
                  <span className="font-mono-tech text-sm font-black text-[var(--text-primary)]">
                    {formatModifier(initBonus)}
                  </span>
                </div>
                <div
                  title={`${t('Deslocamento:', 'Speed:', 'Vitesse :')} ${speedFeet} ${t('pés', 'ft', 'pi')} (${formatSpeedMetric(speedFeet)})`}
                  className="flex flex-col items-center rounded-xl border border-emerald-400/35 bg-emerald-500/10 px-1.5 py-1.5 text-center"
                >
                  <span className="inline-flex items-center gap-0.5 text-[9px] font-bold uppercase text-emerald-300">
                    <Footprints className="h-2.5 w-2.5" />
                    {t('Mov', 'Spd', 'Dépl')}
                  </span>
                  <span className="font-mono-tech text-sm font-black text-[var(--text-primary)]">
                    {formatSpeedMetric(speedFeet)}
                  </span>
                </div>
                <div
                  title={`${t('Percepção Passiva = 10 + Percepção', 'Passive Perception = 10 + Perception', 'Perception passive = 10 + Perception')} (${formatModifier(computeSkillModifier(player, 'perception', campaign.difficulty))})`}
                  className="flex flex-col items-center rounded-xl border border-violet-400/35 bg-violet-500/10 px-1.5 py-1.5 text-center"
                >
                  <span className="inline-flex items-center gap-0.5 text-[9px] font-bold uppercase text-violet-300">
                    <Eye className="h-2.5 w-2.5" />
                    {t('Pas', 'Pas', 'Pas')}
                  </span>
                  <span className="font-mono-tech text-sm font-black text-[var(--text-primary)]">
                    {passivePerception}
                  </span>
                </div>
              </div>
            ) : null}

            {/* Level XP Bar + Proficiency + Next ASI */}
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5">
              <div className="mb-1 flex items-center justify-between text-[11px]">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--accent)]">
                  <Award className="h-3.5 w-3.5" />
                  {t(
                    `Nível ${player.level}/${MAX_LEVEL} · BP +${getEffectiveProficiencyBonus(player.level, campaign.difficulty)}`,
                    `Level ${player.level}/${MAX_LEVEL} · PB +${getEffectiveProficiencyBonus(player.level, campaign.difficulty)}`,
                    `Niveau ${player.level}/${MAX_LEVEL} · BM +${getEffectiveProficiencyBonus(player.level, campaign.difficulty)}`,
                  )}
                </span>
                <span className="font-mono-tech text-[10px] text-[var(--text-secondary)]">
                  {player.level >= MAX_LEVEL
                    ? t('NÍVEL MÁXIMO', 'MAX LEVEL', 'NIVEAU MAX')
                    : `${player.xp} / ${player.xpToNextLevel} XP`}
                </span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-[var(--bg-canvas)]">
                <div
                  className="h-full rounded-full bg-[var(--accent)] transition-all duration-500"
                  style={{
                    width: `${
                      player.level >= MAX_LEVEL
                        ? 100
                        : Math.max(0, Math.min(100, (player.xp / Math.max(1, player.xpToNextLevel)) * 100))
                    }%`,
                  }}
                />
              </div>
              <div className="mt-1.5 flex items-center justify-between text-[10px] text-[var(--text-muted)]">
                <span>
                  {(() => {
                    const nextAsi = getNextAsiLevel(player.level);
                    return nextAsi
                      ? t(
                          `Próximo ASI/Talento: Nv.${nextAsi}`,
                          `Next ASI/Feat: Lv.${nextAsi}`,
                          `Prochain ASI/Don : Nv.${nextAsi}`,
                        )
                      : t(
                          'Todos os ASIs (4/8/12/16/19) alcançados',
                          'All ASIs (4/8/12/16/19) unlocked',
                          'Tous les ASI (4/8/12/16/19) atteints',
                        );
                  })()}
                </span>
                <span>
                  {isDnd
                    ? 'D&D 5.2 (2024)'
                    : t(
                        `Teto Natural: ${NATURAL_ATTRIBUTE_CAP}`,
                        `Natural Cap: ${NATURAL_ATTRIBUTE_CAP}`,
                        `Plafond naturel : ${NATURAL_ATTRIBUTE_CAP}`,
                      )}
                </span>
              </div>
              {hasPendingLevelChoices && !isEnded && onOpenLevelUpModal ? (
                <button
                  type="button"
                  onClick={onOpenLevelUpModal}
                  className="mt-2 flex w-full items-center justify-between rounded-lg border border-amber-400/60 bg-amber-500/15 px-2.5 py-1.5 text-[11px] font-bold text-amber-200 transition hover:brightness-110"
                >
                  <span>
                    {t(
                      '⚠ Pontos/Marcos pendentes — Clique para distribuir',
                      '⚠ Pending points/milestones — Click to assign',
                      '⚠ Points/Paliers en attente — Cliquez pour attribuer',
                    )}
                  </span>
                  <span className="font-mono-tech text-amber-300">
                    {t(`Nv.${player.level}`, `Lv.${player.level}`, `Nv.${player.level}`)}
                  </span>
                </button>
              ) : player.attributePoints > 0 && onSpendAttributePoint && !isEnded ? (
                <div className="mt-2 flex items-center justify-between rounded-lg border border-[var(--accent)]/60 bg-[var(--accent-soft)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--accent)]">
                  <span>{t('Pontos ASI disponíveis!', 'ASI points available!', 'Points ASI disponibles !')}</span>
                  <span className="font-mono-tech">+{player.attributePoints}</span>
                </div>
              ) : (
                <div className="mt-2 flex items-center justify-between rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[10px] font-semibold text-emerald-300">
                  <span>
                    {t(
                      '✓ Build completa · 0 pts sobrando',
                      '✓ Build complete · 0 pts left',
                      '✓ Build complet · 0 pt restant',
                    )}
                  </span>
                  <span className="font-mono-tech">
                    {t(`Nv.${player.level}`, `Lv.${player.level}`, `Nv.${player.level}`)}
                  </span>
                </div>
              )}
            </div>

            {/* 6-Attribute + Integrated Saving Throw Grid */}
            <div>
              <div className="mb-2 flex items-center justify-between gap-2">
                <h4 className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  {isDnd
                    ? t('Atributos & Salvaguardas', 'Attributes & Saving Throws', 'Attributs & Sauvegardes')
                    : t(
                        `Atributos (BG3 · Teto ${NATURAL_ATTRIBUTE_CAP})`,
                        `Attributes (BG3 · Cap ${NATURAL_ATTRIBUTE_CAP})`,
                        `Attributs (BG3 · Plafond ${NATURAL_ATTRIBUTE_CAP})`,
                      )}
                </h4>
                <div className="flex items-center gap-2">
                  {isDnd && onOpenRespec && !isEnded ? (
                    <button
                      type="button"
                      onClick={onOpenRespec}
                      title={t(
                        'Redistribuir build (Point Buy, Subclasse, Talentos e Perícias)',
                        'Rebuild character (Point Buy, Subclass, Feats & Skills)',
                        'Réattribuer le build (Point Buy, Sous-classe, Dons & Compétences)',
                      )}
                      className="inline-flex items-center gap-1 rounded-md border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-2 py-0.5 text-[10px] font-semibold text-[var(--accent)] transition hover:border-[var(--accent)]"
                    >
                      <RotateCcw className="h-2.5 w-2.5" />
                      Respec
                    </button>
                  ) : null}
                  {onOpenEditProtagonist && !isEnded ? (
                    <button
                      type="button"
                      onClick={onOpenEditProtagonist}
                      className="text-[10px] font-semibold text-[var(--accent)] hover:underline"
                    >
                      {isDnd
                        ? t('Editar Perfil', 'Edit Profile', 'Éditer le profil')
                        : t('Recalibrar build', 'Recalibrate build', 'Recalibrer le build')}
                    </button>
                  ) : null}
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {ATTRIBUTE_KEYS.map((key) => {
                  const meta = ATTRIBUTE_META[key];
                  const baseScore = player.attributes[key] ?? 10;
                  const effScore = effectiveAttrs[key];
                  const mod = getAttributeModifier(effScore);
                  const gearAdd = gearBonuses[key] ?? 0;
                  const tier = getAttributeTierMeta(effScore, language);
                  const saveProf = Boolean(isDnd && dnd?.savingThrowProficiencies.includes(key));
                  const saveMod = isDnd
                    ? computeSavingThrowModifier(player, key, campaign.difficulty, codex.npcs)
                    : mod;
                  const canSpend =
                    player.attributePoints > 0 &&
                    baseScore < NATURAL_ATTRIBUTE_CAP &&
                    Boolean(onSpendAttributePoint) &&
                    !isEnded;

                  return (
                    <div
                      key={key}
                      title={`${meta.full[language]}: ${meta.hint[language]}${
                        isDnd
                          ? ` · ${t('Salvaguarda', 'Saving Throw', 'Sauvegarde')} ${formatModifier(saveMod)}${
                              saveProf ? t(' (Proficiente)', ' (Proficient)', ' (Maîtrisé)') : ''
                            }`
                          : ''
                      }`}
                      className={`relative flex flex-col items-center rounded-xl border px-2 py-2 text-center transition ${
                        canSpend
                          ? 'border-[var(--accent)]/70 bg-[var(--accent-soft)]/50'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]'
                      }`}
                    >
                      <span className="text-[10px] font-bold tracking-wider text-[var(--text-muted)]">
                        {meta.short[language]}
                      </span>
                      <span className="font-display mt-0.5 text-lg leading-tight font-bold text-[var(--text-primary)]">
                        {formatModifier(mod)}
                      </span>
                      <span className="font-mono-tech text-[10px] text-[var(--text-secondary)]">
                        {effScore}
                        {gearAdd !== 0 ? (
                          <span className="ml-0.5 text-[var(--success)]">
                            ({gearAdd > 0 ? `+${gearAdd}` : gearAdd})
                          </span>
                        ) : null}
                      </span>
                      {isDnd ? (
                        <span
                          className={`font-mono-tech mt-1 inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[9px] font-semibold ${
                            saveProf
                              ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                              : 'bg-[var(--bg-canvas)]/70 text-[var(--text-muted)]'
                          }`}
                        >
                          <span>{saveProf ? '●' : '○'}</span>
                          <span>
                            {t('Salv', 'Save', 'Sauv')} {formatModifier(saveMod)}
                          </span>
                        </span>
                      ) : (
                        <span
                          className="mt-0.5 max-w-full truncate text-[9px] font-medium"
                          style={{ color: tier.color }}
                        >
                          {tier.label}
                        </span>
                      )}
                      {canSpend ? (
                        <button
                          type="button"
                          onClick={() => onSpendAttributePoint?.(key)}
                          title={t(
                            `Aumentar ${meta.full[language]} (+1)`,
                            `Increase ${meta.full[language]} (+1)`,
                            `Augmenter ${meta.full[language]} (+1)`,
                          )}
                          className="mt-1.5 w-full rounded-md bg-[var(--accent)] py-0.5 text-[10px] font-bold text-[var(--accent-contrast)] transition hover:brightness-110"
                        >
                          +1
                        </button>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* PV / Vigor, Hit Dice, Tension, Heroic Inspiration, Conditions & Exhaustion */}
            <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5">
              <div>
                <div className="mb-1 flex items-center justify-between gap-2 text-xs">
                  <span className="flex items-center gap-1.5 font-medium text-[var(--text-secondary)]">
                    <Activity className="h-3.5 w-3.5 text-[var(--success)]" />
                    {isDnd ? t('Pontos de Vida (PV)', 'Hit Points (HP)', 'Points de vie (PV)') : t('Vigor', 'Stamina', 'Vigueur')}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono-tech font-semibold text-[var(--text-primary)]">
                      {player.vigor}/{player.maxVigor}
                    </span>
                    {isDnd && (dnd?.tempHp ?? 0) > 0 ? (
                      <span
                        title={t('Pontos de Vida Temporários (absorvem dano primeiro)', 'Temporary Hit Points (absorb damage first)', 'Points de vie temporaires (absorbent les dégâts d’abord)')}
                        className="font-mono-tech rounded bg-cyan-500/20 px-1.5 py-0.5 text-[10px] font-bold text-cyan-300"
                      >
                        +{dnd!.tempHp} Temp
                      </span>
                    ) : null}
                  </div>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-[var(--bg-canvas)]">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${vigorPct}%`,
                      backgroundColor:
                        vigorPct > 55
                          ? 'var(--success)'
                          : vigorPct > 28
                            ? 'var(--warning)'
                            : 'var(--danger)',
                    }}
                  />
                </div>
                {isDnd && dnd ? (
                  <div className="mt-1.5 flex items-center justify-between text-[10px] text-[var(--text-muted)]">
                    <span>
                      {t('🎲 Dados de Vida:', '🎲 Hit Dice:', '🎲 Dés de vie :')}{' '}
                      <strong className="font-mono-tech text-[var(--text-secondary)]">
                        {dnd.hitDiceRemaining}/{player.level} d{dnd.hitDie}
                      </strong>
                    </span>
                    {player.vigor <= 0 ? (
                      <span className="font-mono-tech font-bold text-rose-400">
                        {t('Morte:', 'Death:', 'Mort :')} ✓{dnd.deathSaves.successes} / ✕{dnd.deathSaves.failures}
                      </span>
                    ) : null}
                  </div>
                ) : null}
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1.5 font-medium text-[var(--text-secondary)]">
                    <Flame className="h-3.5 w-3.5 text-[var(--warning)]" />
                    {t('Tensão da Cena', 'Scene Tension', 'Tension de la scène')}
                  </span>
                  <span className="font-mono-tech text-[var(--text-primary)]">
                    {player.tension}%
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-[var(--bg-canvas)]">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${Math.max(0, Math.min(100, player.tension))}%`,
                      backgroundColor:
                        player.tension >= 85 ? 'var(--danger)' : 'var(--accent)',
                    }}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-2.5 text-xs">
                <span
                  title={
                    isDnd
                      ? t(
                          'Inspiração Heroica (2024): binária (0/1). Gaste para rerrolar qualquer dado!',
                          'Heroic Inspiration (2024): binary (0/1). Spend to reroll any die!',
                          'Inspiration héroïque (2024) : binaire (0/1). Dépensez pour relancer n’importe quel dé !',
                        )
                      : t(
                          "Gaste 1 Inspiração para rerrolar um dado d20 que falhou (Estilo Baldur's Gate 3)",
                          "Spend 1 Inspiration to reroll a failed d20 check (Baldur's Gate 3 Style)",
                          "Dépensez 1 Inspiration pour relancer un d20 raté (Style Baldur's Gate 3)",
                        )
                  }
                  className="inline-flex items-center gap-1.5 font-medium text-[#fbbf24]"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {isDnd
                    ? t('Inspiração Heroica', 'Heroic Inspiration', 'Inspiration héroïque')
                    : t('Inspiração BG3', 'BG3 Inspiration', 'Inspiration BG3')}
                </span>
                <div className="flex items-center gap-1">
                  {isDnd ? (
                    <span
                      className={`font-mono-tech inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                        inspirationCount >= 1
                          ? 'border-amber-400/70 bg-amber-400/20 text-amber-300 shadow-[0_0_8px_rgba(251,191,36,0.35)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-muted)]'
                      }`}
                    >
                      {inspirationCount >= 1 ? t('★ Ativa (1/1)', '★ Active (1/1)', '★ Active (1/1)') : '☆ 0/1'}
                    </span>
                  ) : (
                    <>
                      {Array.from({ length: maxInsp }).map((_, i) => (
                        <span
                          key={i}
                          className={`h-2.5 w-2.5 rounded-full border transition ${
                            i < inspirationCount
                              ? 'border-[#fbbf24] bg-[#fbbf24] shadow-[0_0_6px_rgba(251,191,36,0.6)]'
                              : 'border-[var(--border-strong)] bg-[var(--bg-canvas)]'
                          }`}
                        />
                      ))}
                      <span className="font-mono-tech ml-1 text-[11px] font-semibold text-[#fbbf24]">
                        {inspirationCount}/{maxInsp}
                      </span>
                    </>
                  )}
                </div>
              </div>

              {/* Zero-Noise Active Conditions & Exhaustion (only visible when active!) */}
              {isDnd && dnd && (dnd.conditions.length > 0 || dnd.exhaustion > 0) ? (
                <div className="space-y-1.5 border-t border-[var(--border-subtle)] pt-2.5">
                  {dnd.exhaustion > 0 ? (
                    <div className="flex items-center justify-between rounded-lg border border-rose-500/40 bg-rose-500/12 px-2.5 py-1.5 text-[10px] font-semibold text-rose-300">
                      <span className="inline-flex items-center gap-1">
                        <Skull className="h-3 w-3" />
                        Exaustão Nv.{dnd.exhaustion}/6
                      </span>
                      <span className="font-mono-tech">
                        −{dnd.exhaustion * 2} em d20 · −{Math.round(dnd.exhaustion * 1.5 * 2) / 2}m
                      </span>
                    </div>
                  ) : null}
                  {dnd.conditions.length > 0 ? (
                    <div className="flex flex-wrap gap-1">
                      {dnd.conditions.map((condId) => {
                        const meta = DND_CONDITIONS[condId];
                        if (!meta) return null;
                        const condText = getConditionText(condId, language);
                        return (
                          <span
                            key={condId}
                            title={condText.summary}
                            className="inline-flex items-center gap-1 rounded-md border border-amber-400/40 bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-200"
                          >
                            <span>{meta.icon}</span>
                            <span>{condText.label}</span>
                          </span>
                        );
                      })}
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>

            {/* 1-Row Spell Slots & Class Resources Strip (D&D 5.2) */}
            {isDnd && dnd && (
              Object.keys(dnd.spellSlots.tiers ?? {}).length > 0 ||
              (dnd.spellSlots.pactMax ?? 0) > 0 ||
              dnd.classResources.length > 0 ||
              dnd.concentrationSpellId
            ) ? (
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
                <div className="mb-2 flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  <span>{t('Recursos & Espaços de Magia', 'Resources & Spell Slots', 'Ressources & Emplacements')}</span>
                  {spellcastingInfo ? (
                    <span className="font-mono-tech text-[var(--accent)]">
                      {t('CD', 'DC', 'DD')} {spellcastingInfo.saveDc} · {t('Atq', 'Atk', 'Atq')} {formatModifier(spellcastingInfo.attackBonus)}
                    </span>
                  ) : null}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {Object.entries(dnd.spellSlots.tiers ?? {}).map(([circle, tier]) => (
                    <span
                      key={`slot_${circle}`}
                      title={t(
                        `Espaços de ${circle}º Círculo: ${tier.current}/${tier.max}`,
                        `Level ${circle} Spell Slots: ${tier.current}/${tier.max}`,
                        `Emplacements niveau ${circle} : ${tier.current}/${tier.max}`,
                      )}
                      className="font-mono-tech inline-flex items-center gap-1 rounded-lg border border-violet-400/35 bg-violet-500/12 px-2 py-1 text-[10px] font-semibold text-violet-200"
                    >
                      <span>{circle}{t('º', 'th', 'e')}</span>
                      <span className="tracking-tight text-violet-300">
                        {'●'.repeat(Math.max(0, tier.current))}
                        {'○'.repeat(Math.max(0, tier.max - tier.current))}
                      </span>
                    </span>
                  ))}
                  {(dnd.spellSlots.pactMax ?? 0) > 0 ? (
                    <span
                      title={t(
                        `Magia de Pacto (${dnd.spellSlots.pactSlotLevel ?? 1}º Círculo — recarrega em Descanso Curto)`,
                        `Pact Magic (Level ${dnd.spellSlots.pactSlotLevel ?? 1} — recharges on Short Rest)`,
                        `Magie de Pacte (Niveau ${dnd.spellSlots.pactSlotLevel ?? 1} — recharge en Repos court)`,
                      )}
                      className="font-mono-tech inline-flex items-center gap-1 rounded-lg border border-fuchsia-400/40 bg-fuchsia-500/15 px-2 py-1 text-[10px] font-semibold text-fuchsia-200"
                    >
                      <span>{t('Pacto', 'Pact', 'Pacte')} {dnd.spellSlots.pactSlotLevel ?? 1}{t('º', '', 'e')}</span>
                      <span>
                        {'●'.repeat(Math.max(0, dnd.spellSlots.pactCurrent ?? 0))}
                        {'○'.repeat(
                          Math.max(0, (dnd.spellSlots.pactMax ?? 0) - (dnd.spellSlots.pactCurrent ?? 0)),
                        )}
                      </span>
                    </span>
                  ) : null}
                  {dnd.classResources.map((res) => {
                    const resText = getClassResourceText(res.id, language, res.name, res.shortName);
                    return (
                    <span
                      key={res.id}
                      title={`${resText.name}: ${res.current}/${res.max}`}
                      className="font-mono-tech inline-flex items-center gap-1 rounded-lg border border-emerald-400/35 bg-emerald-500/12 px-2 py-1 text-[10px] font-semibold text-emerald-200"
                    >
                      <span>{resText.shortName}</span>
                      <span>
                        {res.max <= 6
                          ? `${'●'.repeat(Math.max(0, res.current))}${'○'.repeat(Math.max(0, res.max - res.current))}`
                          : `${res.current}/${res.max}`}
                      </span>
                    </span>
                    );
                  })}
                  {dnd.concentrationSpellId ? (
                    <span className="inline-flex items-center gap-1 rounded-lg border border-cyan-400/45 bg-cyan-500/15 px-2 py-1 text-[10px] font-semibold text-cyan-200">
                      <span>◎</span>
                      <span>
                        {getThemedSpellLabel(
                          dnd.concentrationSpellId,
                          world.primaryTheme,
                          useClassicDndNames,
                          true,
                        )}
                      </span>
                    </span>
                  ) : null}
                </div>
              </div>
            ) : null}

            {/* Active Party Companions Strip */}
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  <Users className="h-3.5 w-3.5 text-[var(--accent)]" />
                  Seu Grupo ({partyMembers.length}/{MAX_PARTY_SIZE})
                </span>
                <div className="flex items-center gap-1.5">
                  {onOpenPartyBuild && partyMembers.length > 0 ? (
                    <button
                      type="button"
                      onClick={() => onOpenPartyBuild(partyMembers[0]?.id)}
                      title="Personalizar Build, Atributos e Equipamentos do Grupo"
                      className="inline-flex items-center gap-1 rounded-md border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--accent)] transition hover:brightness-110"
                    >
                      <Sword className="h-2.5 w-2.5" />
                      Build &amp; Itens
                    </button>
                  ) : null}
                  {onOpenRelationships ? (
                    <button
                      type="button"
                      onClick={() => onOpenRelationships(partyMembers[0]?.id)}
                      className="inline-flex items-center gap-1 rounded-md border border-[#f472b6]/35 bg-[#f472b6]/10 px-2 py-0.5 text-[10px] font-semibold text-[#f472b6] transition hover:bg-[#f472b6]/20"
                    >
                      <Heart className="h-2.5 w-2.5" />
                      Vínculos
                    </button>
                  ) : partyMembers.length > 0 ? (
                    <span className="text-[10px] text-[var(--success)]">
                      Vantagem 2×d20 ativa
                    </span>
                  ) : null}
                </div>
              </div>

              {partyMembers.length === 0 ? (
                <p className="text-[11px] text-[var(--text-muted)]">
                  Nenhum companheiro no grupo. Convide aliados na aba{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('world');
                      setWorldSubTab('codex');
                    }}
                    className="font-semibold text-[var(--accent)] hover:underline"
                  >
                    Mundo → Códice
                  </button>{' '}
                  para ganhar Vantagem (2× d20) nos testes!
                </p>
              ) : (
                <div className="space-y-2">
                  {partyBondBonuses.activePerkLabels.length > 0 ? (
                    <div className="flex flex-wrap gap-1 rounded-lg border border-[#f59e0b]/30 bg-[#f59e0b]/8 px-2 py-1.5">
                      <span className="text-[9px] font-bold uppercase tracking-wider text-[#fbbf24]">
                        Sinergia do Grupo:
                      </span>
                      {partyBondBonuses.activePerkLabels.map((lbl, idx) => (
                        <span
                          key={idx}
                          className="rounded bg-[var(--bg-surface)] px-1.5 py-0.5 text-[9px] font-semibold text-[var(--text-primary)]"
                        >
                          {lbl}
                        </span>
                      ))}
                    </div>
                  ) : null}
                  <div className="space-y-1.5">
                    {partyMembers.map((member) => {
                      const attrShort =
                        ATTRIBUTE_META[member.assistAttribute ?? 'wis'].short[language];
                      const rel =
                        RELATIONSHIP_META[member.relationship ?? 'friend'] ??
                        RELATIONSHIP_META.friend;
                      const rank = computeBondRank(member);
                      const rankMeta = BOND_RANK_META[rank];
                      const rom = inferEffectiveRomanceStatus(member);
                      return (
                        <div
                          key={member.id}
                          className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 transition hover:border-[#f472b6]/50"
                        >
                          <button
                            type="button"
                            onClick={() => onOpenRelationships?.(member.id)}
                            title={`${rankMeta.title} (${rankMeta.perkTitle}): ${rankMeta.perkSummary}`}
                            className="flex min-w-0 flex-1 items-center gap-2 text-left"
                          >
                            {member.portraitUrl ? (
                              <img
                                src={member.portraitUrl}
                                alt={member.name}
                                className="h-7 w-7 shrink-0 rounded-lg border border-[var(--border-strong)] object-cover"
                              />
                            ) : (
                              <span className="font-display flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[10px] font-bold text-[var(--accent)]">
                                {member.name.slice(0, 2).toUpperCase()}
                              </span>
                            )}
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1">
                                <span className="truncate text-xs font-semibold text-[var(--text-primary)]">
                                  {member.name}
                                </span>
                                <span
                                  className="font-mono-tech shrink-0 rounded px-1 py-0.5 text-[9px] font-bold"
                                  style={{ color: rankMeta.color, backgroundColor: rankMeta.bg }}
                                >
                                  R{rank}
                                </span>
                                {member.wantsCampTalk ? (
                                  <span
                                    title="Quer conversar na pausa/fogueira"
                                    className="font-mono-tech shrink-0 rounded bg-[#f59e0b]/20 px-1 text-[9px] font-extrabold text-[#fbbf24]"
                                  >
                                    !
                                  </span>
                                ) : null}
                                {(member.attributePoints ?? 0) > 0 ? (
                                  <span
                                    title="Pontos de atributo para distribuir neste companheiro"
                                    className="font-mono-tech shrink-0 rounded bg-amber-500/20 px-1 py-0.5 text-[9px] font-bold text-amber-300"
                                  >
                                    +{member.attributePoints} pts
                                  </span>
                                ) : null}
                                {isDnd && member.vigor !== undefined && member.maxVigor !== undefined ? (
                                  <span className="font-mono-tech text-[9px] text-[var(--success)]">
                                    {member.vigor}/{member.maxVigor} PV
                                  </span>
                                ) : null}
                              </div>
                              <div className="flex items-center gap-1.5 text-[10px] text-[var(--text-muted)]">
                                <span className="font-mono-tech font-semibold text-[var(--success)]">
                                  Vant. {attrShort}
                                </span>
                                <span>·</span>
                                <span style={{ color: rel.color }}>{rel.label}</span>
                                {rom !== 'none' && rom !== 'broken' ? (
                                  <>
                                    <span>·</span>
                                    <span style={{ color: ROMANCE_STATUS_META[rom].color }}>
                                      ♥ {ROMANCE_STATUS_META[rom].label}
                                    </span>
                                  </>
                                ) : null}
                              </div>
                            </div>
                          </button>
                          <div className="flex shrink-0 items-center gap-0.5">
                            {onOpenPartyBuild ? (
                              <button
                                type="button"
                                onClick={() => onOpenPartyBuild(member.id)}
                                title="Build & Equipamentos deste companheiro"
                                className="rounded-md p-1 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--accent)]"
                              >
                                <Sword className="h-3 w-3" />
                              </button>
                            ) : null}
                            {onTogglePartyMember && !isEnded ? (
                              <button
                                type="button"
                                onClick={() => onTogglePartyMember(member.id)}
                                title="Remover do grupo"
                                className="rounded-md p-1 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--danger)]"
                              >
                                <UserMinus className="h-3 w-3" />
                              </button>
                            ) : null}
                          </div>
                        </div>
                    );
                  })}
                  </div>
                </div>
              )}
            </div>

            {/* Difficulty & Arc Badge */}
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2">
                <div className="text-[10px] text-[var(--text-muted)]">Destino</div>
                <div className="font-mono-tech mt-0.5 font-semibold text-[var(--accent)]">
                  {difficultyMeta?.label[language]}
                </div>
              </div>
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2">
                <div className="text-[10px] text-[var(--text-muted)]">Livro / Arco</div>
                <div className="font-mono-tech mt-0.5 font-semibold text-[var(--text-primary)]">
                  Arco {campaign.arcNumber} · Cap. {campaign.currentChapter}
                </div>
              </div>
            </div>

            {/* D&D 5.2 Proficient Skills + Collapsible 18 Skills (replaces duplicate legacy skillLevels!) */}
            {isDnd && dnd ? (
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <h4 className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    Perícias D&amp;D 5.2 ({dnd.skillProficiencies.length} prof.)
                  </h4>
                  <button
                    type="button"
                    onClick={() => setShowAll18Skills((v) => !v)}
                    className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-[var(--accent)] hover:underline"
                  >
                    <span>{showAll18Skills ? 'Recolher' : 'Ver todas as 18'}</span>
                    {showAll18Skills ? (
                      <ChevronUp className="h-3 w-3" />
                    ) : (
                      <ChevronDown className="h-3 w-3" />
                    )}
                  </button>
                </div>

                {!showAll18Skills ? (
                  <div className="flex flex-wrap gap-1.5">
                    {dnd.skillProficiencies.map((skillId) => {
                      const isExp = dnd.skillExpertise.includes(skillId);
                      const mod = computeSkillModifier(player, skillId, campaign.difficulty);
                      return (
                        <span
                          key={skillId}
                          title={`${getSkillText(skillId, world.primaryTheme, useClassicDndNames, false, language)} (${ATTRIBUTE_META[DND_SKILLS[skillId]?.attribute ?? 'wis'].short[language]})${isExp ? t(' · Especialização (2× BP)', ' · Expertise (2× PB)', ' · Expertise (2× BM)') : t(' · Proficiente', ' · Proficient', ' · Maîtrisé')}`}
                          className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-medium ${
                            isExp
                              ? 'border-amber-400/50 bg-amber-500/15 text-amber-200'
                              : 'border-[var(--border-strong)] bg-[var(--accent-soft)]/50 text-[var(--text-primary)]'
                          }`}
                        >
                          <span className="text-[9px] text-[var(--accent)]">
                            {isExp ? '◈' : '●'}
                          </span>
                          <span>
                            {getThemedSkillLabel(skillId, world.primaryTheme, useClassicDndNames, false, language)}
                          </span>
                          <span className="font-mono-tech text-[10px] font-bold text-[var(--accent)]">
                            {formatModifier(mod)}
                          </span>
                        </span>
                      );
                    })}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
                    {(Object.keys(DND_SKILLS) as DndSkillId[]).map((skillId) => {
                      const sk = DND_SKILLS[skillId];
                      const isExp = dnd.skillExpertise.includes(skillId);
                      const isProf = isExp || dnd.skillProficiencies.includes(skillId);
                      const mod = computeSkillModifier(player, skillId, campaign.difficulty);
                      return (
                        <div
                          key={skillId}
                          className={`flex items-center justify-between rounded-lg border px-2 py-1 text-[11px] ${
                            isProf
                              ? 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
                              : 'border-transparent bg-[var(--bg-canvas)]/45 text-[var(--text-secondary)]'
                          }`}
                        >
                          <span className="flex min-w-0 items-center gap-1.5 truncate">
                            <span
                              className={
                                isExp
                                  ? 'text-amber-400'
                                  : isProf
                                    ? 'text-[var(--accent)]'
                                    : 'text-[var(--text-muted)]'
                              }
                            >
                              {isExp ? '◈' : isProf ? '●' : '○'}
                            </span>
                            <span className="truncate">
                              {getThemedSkillLabel(skillId, world.primaryTheme, useClassicDndNames, false, language)}
                            </span>
                            <span className="text-[9px] text-[var(--text-muted)]">
                              {ATTRIBUTE_META[sk.attribute].short[language]}
                            </span>
                          </span>
                          <span className="font-mono-tech shrink-0 text-[11px] font-bold text-[var(--accent)]">
                            {formatModifier(mod)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : (
              /* Legacy Leveled Skills */
              <div>
                <h4 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  {t('Habilidades Evoluíveis', 'Leveled Skills', 'Compétences évolutives')}
                </h4>
                <div className="space-y-1.5">
                  {player.skillLevels.length > 0 ? (
                    player.skillLevels.map((sk) => (
                      <div
                        key={sk.name}
                        className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2"
                      >
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="truncate font-medium text-[var(--text-primary)]">
                            {sk.name}
                          </span>
                          <div className="flex shrink-0 items-center gap-1.5">
                            <span className="font-mono-tech rounded bg-[var(--bg-canvas)] px-1.5 py-0.5 text-[9px] text-[var(--text-muted)]">
                              {ATTRIBUTE_META[sk.attribute].short[language]}
                            </span>
                            <span className="font-mono-tech rounded bg-[var(--accent-soft)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--accent)]">
                              {t(`Nv.${sk.level}`, `Lv.${sk.level}`, `Niv.${sk.level}`)} (+{sk.level})
                            </span>
                          </div>
                        </div>
                        {sk.level < 5 ? (
                          <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-[var(--bg-canvas)]">
                            <div
                              className="h-full rounded-full bg-[var(--accent)]/80 transition-all duration-500"
                              style={{ width: `${Math.max(4, Math.min(100, sk.xp))}%` }}
                            />
                          </div>
                        ) : null}
                      </div>
                    ))
                  ) : (
                    <span className="text-xs text-[var(--text-muted)]">
                      {t(
                        'Treine ou pratique na história para desenvolver habilidades.',
                        'Train or practice in the story to develop skills.',
                        'Entraînez-vous ou pratiquez dans l’histoire pour développer des compétences.',
                      )}
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* Collapsible D&D Grimoire, Weapon Masteries & Feats */}
            {isDnd && dnd ? (
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
                <button
                  type="button"
                  onClick={() => setShowGrimoireSection((v) => !v)}
                  className="flex w-full items-center justify-between text-left"
                >
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    {t('Grimório, Maestrias & Talentos', 'Grimoire, Masteries & Feats', 'Grimoire, Maîtrises & Dons')} ({dnd.featIds.length + dnd.weaponMasteries.length + dnd.cantripIds.length + dnd.preparedSpellIds.length})
                  </span>
                  {showGrimoireSection ? (
                    <ChevronUp className="h-3.5 w-3.5 text-[var(--accent)]" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5 text-[var(--accent)]" />
                  )}
                </button>

                {showGrimoireSection ? (
                  <div className="mt-3 space-y-3 border-t border-[var(--border-subtle)] pt-2.5 text-xs">
                    {dnd.weaponMasteries.length > 0 ? (
                      <div>
                        <div className="mb-1 text-[10px] font-bold uppercase text-amber-300">
                          {t('Maestrias de Arma (2024)', 'Weapon Masteries (2024)', 'Maîtrises d’arme (2024)')}
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {dnd.weaponMasteries.map((mId) => {
                            if (!DND_WEAPON_MASTERIES[mId]) return null;
                            const m = getMasteryText(mId, language);
                            return (
                              <span
                                key={mId}
                                title={m.summary}
                                className="rounded-md border border-amber-400/35 bg-amber-500/12 px-2 py-0.5 text-[10px] font-semibold text-amber-200"
                              >
                                {m.label}
                              </span>
                            );
                          })}
                        </div>
                      </div>
                    ) : null}

                    {(dnd.cantripIds.length > 0 || dnd.preparedSpellIds.length > 0) ? (
                      <div>
                        <div className="mb-1 text-[10px] font-bold uppercase text-violet-300">
                          {t('Truques & Magias Preparadas', 'Cantrips & Prepared Spells', 'Tours de magie & Sorts préparés')}
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {dnd.cantripIds.map((spId) => (
                            <span
                              key={spId}
                              title={getSpellText(spId, language).summary}
                              className="rounded-md border border-cyan-400/30 bg-cyan-500/12 px-2 py-0.5 text-[10px] text-cyan-200"
                            >
                              ✦ {getThemedSpellLabel(spId, world.primaryTheme, useClassicDndNames, false, language)}
                            </span>
                          ))}
                          {dnd.preparedSpellIds.map((spId) => {
                            const sp = DND_SPELLS[spId];
                            return (
                              <span
                                key={spId}
                                title={getSpellText(spId, language).summary}
                                className="rounded-md border border-violet-400/35 bg-violet-500/12 px-2 py-0.5 text-[10px] text-violet-200"
                              >
                                {sp ? t(`${sp.level}º `, `L${sp.level} `, `N${sp.level} `) : ''}
                                {getThemedSpellLabel(spId, world.primaryTheme, useClassicDndNames, false, language)}
                              </span>
                            );
                          })}
                        </div>
                      </div>
                    ) : null}

                    <div>
                      <div className="mb-1 text-[10px] font-bold uppercase text-[var(--accent)]">
                        {t('Talentos D&D 5.2 & Traços de Espécie', 'D&D 5.2 Feats & Species Traits', 'Dons D&D 5.2 & Traits d’espèce')}
                      </div>
                      <div className="space-y-1.5">
                        {dnd.featIds.map((fId) => {
                          if (!DND_FEATS[fId]) return null;
                          const f = getFeatText(fId, language);
                          return (
                            <div
                              key={fId}
                              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5"
                            >
                              <div className="text-[11px] font-semibold text-[var(--text-primary)]">
                                {f.label}
                              </div>
                              <p className="text-[10px] text-[var(--text-muted)]">{f.summary}</p>
                            </div>
                          );
                        })}
                        {(getSpeciesText(dnd.speciesId, world.primaryTheme, useClassicDndNames, false, language).traits ?? []).map((tr) => (
                          <div
                            key={tr}
                            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/60 px-2.5 py-1 text-[10px] text-[var(--text-secondary)]"
                          >
                            • {tr}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : null}
              </div>
            ) : null}

            {/* Traits */}
            <div>
              <h4 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                {t('Traços', 'Traits', 'Traits')}
              </h4>
              <div className="flex flex-wrap gap-1.5">
                {player.traits.length > 0 ? (
                  player.traits.map((trait) => (
                    <span
                      key={trait}
                      className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 text-xs text-[var(--text-secondary)]"
                    >
                      {trait}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-[var(--text-muted)]">—</span>
                )}
              </div>
            </div>

            {/* Story Talents / Passives */}
            <div>
              <h4 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                {t('Talentos Narrativos', 'Narrative Talents', 'Talents narratifs')} ({player.talents.length})
              </h4>
              {player.talents.length > 0 ? (
                <div className="space-y-2">
                  {player.talents.map((tal) => (
                    <div
                      key={tal.id}
                      className="rounded-xl border border-[var(--accent)]/35 bg-[var(--accent-soft)]/50 p-2.5"
                    >
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--accent)]">
                        <Sparkles className="h-3 w-3 shrink-0" />
                        <span>{tal.name}</span>
                      </div>
                      <p className="mt-1 text-[11px] leading-snug text-[var(--text-secondary)]">
                        {tal.description}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[var(--text-muted)]">
                  {t(
                    'Novos talentos narrativos despertam conforme você supera marcos da crônica.',
                    'New narrative talents awaken as you overcome chronicle milestones.',
                    'De nouveaux talents narratifs s’éveillent à mesure que vous franchissez les jalons de la chronique.',
                  )}
                </p>
              )}
            </div>
          </div>
        ) : null}

        {activeTab === 'pack' ? (
          <div className="space-y-3">
            {/* Currency & Resources */}
            <div className="flex items-center justify-between rounded-xl border border-[var(--border-strong)] bg-[var(--accent-soft)]/60 px-3.5 py-2.5">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent)]">
                <Coins className="h-4 w-4" />
                {t('Recursos / Carteira', 'Resources / Wallet', 'Ressources / Bourse')}
              </span>
              <span className="font-mono-tech text-sm font-bold text-[var(--text-primary)]">
                {fmtNumberForLang(player.currency.amount, language)} {player.currency.label}
              </span>
            </div>

            {/* Equipped 6-Slot Visual Summary + Full BG3 Modal Trigger */}
            {onOpenCharacterInventory ? (
              <button
                type="button"
                onClick={onOpenCharacterInventory}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--accent)]/60 bg-[var(--accent-soft)] py-2 text-xs font-semibold text-[var(--accent)] transition hover:bg-[var(--accent)] hover:text-[#111]"
              >
                <Shield className="h-3.5 w-3.5" />
                <span>{t('Abrir Personagem & Inventário Visual (BG3)', 'Open Character & Visual Inventory (BG3)', 'Ouvrir Personnage & Inventaire Visuel (BG3)')}</span>
              </button>
            ) : null}

            <div className="grid grid-cols-3 gap-1.5">
              {ALL_EQUIP_SLOTS.map((slot: EquipSlot) => {
                const eq = player.inventory.find(
                  (i) => i.equipped && i.equipSlot === slot,
                );
                return (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => onOpenCharacterInventory?.()}
                    className={`rounded-xl border p-2 text-center transition ${
                      eq
                        ? 'border-[var(--accent)]/50 bg-[var(--bg-elevated)] hover:border-[var(--accent)]'
                        : 'border-dashed border-[var(--border-subtle)] bg-[var(--bg-canvas)]/40 hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <div className="text-[9px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                      {getEquipSlotLabel(slot, language)}
                    </div>
                    <div className="mt-0.5 truncate text-[10px] font-medium text-[var(--text-primary)]">
                      {eq ? eq.name : t('Vazio', 'Empty', 'Vide')}
                    </div>
                  </button>
                );
              })}
            </div>

            {player.inventory.length === 0 ? (
              <p className="py-6 text-center text-xs text-[var(--text-muted)]">
                {t('Sua mochila está vazia.', 'Your pack is empty.', 'Votre sac est vide.')}
              </p>
            ) : (
              player.inventory.map((item) => {
                const Icon = CATEGORY_ICON[item.category] ?? Backpack;
                const rarityMeta = RARITY_META[item.rarity ?? 'common'];
                const bonusPills: string[] = [];
                if (item.bonuses) {
                  for (const key of ATTRIBUTE_KEYS) {
                    const val = item.bonuses[key];
                    if (typeof val === 'number' && val !== 0) {
                      bonusPills.push(
                        `${val > 0 ? '+' : ''}${val} ${ATTRIBUTE_META[key].short[language]}`,
                      );
                    }
                  }
                  if (item.bonuses.maxVigor) {
                    bonusPills.push(`+${item.bonuses.maxVigor} ${t('Vigor Máx', 'Max Vigor', 'Vigueur max')}`);
                  }
                }
                return (
                  <div
                    key={item.id}
                    className={`rounded-xl border bg-[var(--bg-elevated)] p-3 transition ${
                      item.equipped
                        ? 'border-[var(--accent)] shadow-sm'
                        : 'border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]">
                        <Icon className="h-3.5 w-3.5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-xs font-semibold text-[var(--text-primary)]">
                            {item.name}
                          </span>
                          {item.quantity > 1 ? (
                            <span className="font-mono-tech text-[11px] text-[var(--accent)]">
                              x{item.quantity}
                            </span>
                          ) : null}
                          {item.rarity && item.rarity !== 'common' ? (
                            <span
                              className="rounded px-1.5 py-0.5 text-[9px] font-semibold"
                              style={{
                                color: rarityMeta.color,
                                backgroundColor: rarityMeta.bg,
                              }}
                            >
                              {getRarityLabel(item.rarity ?? 'common', language)}
                            </span>
                          ) : null}
                        </div>
                        {bonusPills.length > 0 ? (
                          <div className="mt-1 flex flex-wrap gap-1">
                            {bonusPills.map((bp) => (
                              <span
                                key={bp}
                                className="font-mono-tech rounded bg-[var(--success)]/12 px-1.5 py-0.5 text-[9px] font-semibold text-[var(--success)]"
                              >
                                {bp}
                              </span>
                            ))}
                          </div>
                        ) : null}
                        {item.note ? (
                          <p className="mt-1 text-[11px] leading-snug text-[var(--text-muted)]">
                            {item.note}
                          </p>
                        ) : null}
                      </div>
                    </div>
                    <div className="mt-2.5 flex gap-1.5">
                      {item.equipSlot && onToggleEquipItem ? (
                        <button
                          type="button"
                          disabled={isEnded}
                          onClick={() => onToggleEquipItem(item.id)}
                          className={`flex-1 rounded-lg border py-1.5 text-[11px] font-semibold transition disabled:opacity-40 ${
                            item.equipped
                              ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-contrast)]'
                              : 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent)]'
                          }`}
                        >
                          {item.equipped
                            ? t(`Equipado (${getEquipSlotLabel(item.equipSlot, language)})`, `Equipped (${getEquipSlotLabel(item.equipSlot, language)})`, `Équipé (${getEquipSlotLabel(item.equipSlot, language)})`)
                            : t(`Equipar (${getEquipSlotLabel(item.equipSlot, language)})`, `Equip (${getEquipSlotLabel(item.equipSlot, language)})`, `Équiper (${getEquipSlotLabel(item.equipSlot, language)})`)}
                        </button>
                      ) : null}
                      <button
                        type="button"
                        disabled={isEnded}
                        onClick={() => onUseItem(item)}
                        className="flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-1.5 text-[11px] font-medium text-[var(--accent)] transition hover:border-[var(--accent)] hover:bg-[var(--accent-soft)] disabled:opacity-40"
                      >
                        {copy.useInAction}
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        ) : null}

        {/* WORLD TAB: Lore + AI Memory + Codex */}
        {activeTab === 'world' ? (
          <div className="space-y-4">
            {/* Sub-pills */}
            <div className="grid grid-cols-4 gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/60 p-1">
              {(
                [
                  { id: 'lore', label: 'Lore' },
                  { id: 'memory', label: t('Memória', 'Memory', 'Mémoire') },
                  { id: 'codex', label: t('Códice', 'Codex', 'Codex') },
                  { id: 'base', label: t('Refúgio', 'Stronghold', 'Refuge') },
                ] as const
              ).map((sub) => (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => setWorldSubTab(sub.id)}
                  className={`rounded-lg py-1.5 text-[11px] font-semibold transition ${
                    worldSubTab === sub.id
                      ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {sub.label}
                </button>
              ))}
            </div>

            {worldSubTab === 'lore' ? (
              <div className="space-y-4">
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5">
                  <div className="flex items-center justify-between gap-2 text-[10px] font-semibold uppercase tracking-wider text-[var(--accent)]">
                    <span className="truncate">{world.era}</span>
                    <div className="flex items-center gap-2 shrink-0">
                      <span>{paceMeta?.label[language]}</span>
                      {onUpdateWorldNotes && !isEnded ? (
                        <button
                          type="button"
                          onClick={() =>
                            isEditingLore
                              ? setIsEditingLore(false)
                              : startEditingLore()
                          }
                          className="inline-flex items-center gap-1 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2 py-0.5 text-[10px] font-medium normal-case tracking-normal text-[var(--accent)] hover:brightness-110"
                        >
                          {isEditingLore ? (
                            <>
                              <X className="h-2.5 w-2.5" />
                              {t('Cancelar', 'Cancel', 'Annuler')}
                            </>
                          ) : (
                            <>
                              <Pencil className="h-2.5 w-2.5" />
                              {t('Editar Lore / Prompt', 'Edit Lore / Prompt', 'Modifier Lore / Prompt')}
                            </>
                          )}
                        </button>
                      ) : null}
                    </div>
                  </div>

                  {isEditingLore ? (
                    <div className="mt-3 space-y-2.5">
                      <div>
                        <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                          {t('Momento / Época', 'Time / Era', 'Époque / Période')}
                        </label>
                        <input
                          type="text"
                          value={draftEra}
                          onChange={(e) => setDraftEra(e.target.value)}
                          className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                          {t('História do Mundo', 'World History', 'Histoire du monde')}
                        </label>
                        <textarea
                          rows={3}
                          value={draftHistory}
                          onChange={(e) => setDraftHistory(e.target.value)}
                          className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                          {t('Premissa Atual', 'Current Premise', 'Prémisse actuelle')}
                        </label>
                        <textarea
                          rows={2}
                          value={draftPremise}
                          onChange={(e) => setDraftPremise(e.target.value)}
                          className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-[var(--accent)]">
                          {t('Direção Criativa da IA (Prompt)', 'AI Creative Direction (Prompt)', 'Direction créative de l’IA (Prompt)')}
                        </label>
                        <textarea
                          rows={3}
                          value={draftCreativePrompt}
                          onChange={(e) => setDraftCreativePrompt(e.target.value)}
                          placeholder={t(
                            'Ex: Ainda falta 1 semana para o surto, não existem infectados na rua ainda...',
                            'e.g., 1 week before the outbreak, no infected in the streets yet...',
                            'Ex. : Encore 1 semaine avant l’épidémie, aucun infecté dans les rues pour l’instant...',
                          )}
                          className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                        />
                      </div>
                      <div className="flex justify-end gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setIsEditingLore(false)}
                          className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-[11px] font-medium text-[var(--text-secondary)]"
                        >
                          {t('Cancelar', 'Cancel', 'Annuler')}
                        </button>
                        <button
                          type="button"
                          onClick={saveEditingLore}
                          className="inline-flex items-center gap-1 rounded-lg bg-[var(--accent)] px-3 py-1.5 text-[11px] font-semibold text-[var(--accent-contrast)] hover:brightness-110"
                        >
                          <Check className="h-3 w-3" />
                          {t('Salvar na Memória', 'Save to Memory', 'Enregistrer en mémoire')}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <h4 className="font-display mt-1.5 text-sm font-semibold text-[var(--text-primary)]">
                        {t('História do Mundo', 'World History', 'Histoire du monde')}
                      </h4>
                      <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                        {world.history || world.premise}
                      </p>
                    </>
                  )}
                </div>

                {world.worldLaws ? (
                  <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5">
                    <h4 className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
                      <Scale className="h-3.5 w-3.5 text-[var(--accent)]" />
                      {t('Leis deste Universo', 'Laws of This Universe', 'Lois de cet univers')}
                    </h4>
                    <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                      {world.worldLaws}
                    </p>
                  </div>
                ) : null}

                {world.creativePrompt ? (
                  <div className="rounded-xl border border-[var(--accent)]/40 bg-[var(--accent-soft)] p-3.5">
                    <h4 className="flex items-center gap-1.5 text-xs font-semibold text-[var(--accent)]">
                      <Sparkles className="h-3.5 w-3.5" />
                      {t('Inspiração & Direção Criativa', 'Inspiration & Creative Direction', 'Inspiration & Direction créative')}
                    </h4>
                    <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-primary)]">
                      {world.creativePrompt}
                    </p>
                  </div>
                ) : null}

                <div>
                  <h4 className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    <Flag className="h-3.5 w-3.5 text-[var(--accent)]" />
                    {t('Facções em Conflito', 'Factions in Conflict', 'Factions en conflit')} ({codex.factions.length})
                  </h4>
                  <div className="space-y-2">
                    {codex.factions.length === 0 ? (
                      <p className="text-xs text-[var(--text-muted)]">
                        {t('Nenhuma facção registrada ainda.', 'No factions recorded yet.', 'Aucune faction enregistrée pour le moment.')}
                      </p>
                    ) : (
                      codex.factions.map((fac) => {
                        const meta = FACTION_META[fac.standing] ?? FACTION_META.neutral;
                        const h = resolveFactionHierarchy(fac, world.primaryTheme, language);
                        const myRank = h.playerRankIndex >= 0 ? h.ranks[h.playerRankIndex] : null;
                        return (
                          <div
                            key={fac.id}
                            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-[var(--text-primary)]">
                                {fac.name}
                              </span>
                              <span
                                className="rounded-md px-2 py-0.5 text-[10px] font-semibold"
                                style={{ color: meta.color, backgroundColor: meta.bg }}
                              >
                                {meta[language === 'pt-BR' ? 'pt' : language]}
                              </span>
                            </div>
                            {fac.description ? (
                              <p className="mt-1 text-[11px] leading-relaxed text-[var(--text-secondary)]">
                                {fac.description}
                              </p>
                            ) : null}
                            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[10px] text-[var(--accent)]">
                              <span>{t('Influência:', 'Influence:', 'Influence :')} {fac.influence}</span>
                              <span>· {t('Líder:', 'Leader:', 'Chef :')} {h.leaderTitle}</span>
                              {myRank ? (
                                <span className="inline-flex items-center gap-0.5 rounded bg-[var(--accent-soft)] px-1.5 py-0.5 font-semibold text-[var(--accent)]">
                                  <Crown className="h-2.5 w-2.5" />
                                  {t('Patente:', 'Rank:', 'Grade :')} {myRank}
                                </span>
                              ) : null}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>
            ) : null}

            {worldSubTab === 'memory' ? (
              <div className="space-y-4">
                <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--accent-soft)] p-3 text-[11px] leading-relaxed text-[var(--text-secondary)]">
                  <div className="mb-1 flex items-center gap-1.5 font-semibold text-[var(--accent)]">
                    <Brain className="h-3.5 w-3.5" />
                    {t('Memória Persistente da IA', 'AI Persistent Memory', 'Mémoire persistante de l’IA')}
                  </div>
                  {t(
                    'A IA consulta todos estes fatos em cada turno — inclusive depois de você salvar e carregar semanas depois.',
                    'The AI reads all of these facts on every turn — even after you save and reload weeks later.',
                    'L’IA consulte tous ces faits à chaque tour — même après une sauvegarde et un rechargement des semaines plus tard.',
                  )}
                </div>

                {/* Add custom fact */}
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={newFactInput}
                    onChange={(e) => setNewFactInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handlePinFact()}
                    placeholder={t('Fixar fato importante para a IA lembrar...', 'Pin important fact for AI to remember...', 'Épingler un fait important pour l’IA...')}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  />
                  <button
                    type="button"
                    onClick={handlePinFact}
                    title={t('Fixar fato', 'Pin fact', 'Épingler le fait')}
                    className="inline-flex shrink-0 items-center justify-center rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-2.5 text-[var(--accent)] hover:bg-[var(--accent-soft)]"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>

                {/* Canon Facts */}
                <div className="space-y-2">
                  {codex.canonFacts.length === 0 ? (
                    <p className="py-4 text-center text-xs text-[var(--text-muted)]">
                      {t('Nenhum fato fixado ainda.', 'No pinned facts yet.', 'Aucun fait épinglé pour le moment.')}
                    </p>
                  ) : (
                    codex.canonFacts.map((fact) => (
                      <div
                        key={fact.id}
                        className="flex items-start justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2.5"
                      >
                        <div className="flex items-start gap-2">
                          <Pin className="mt-0.5 h-3 w-3 shrink-0 text-[var(--accent)]" />
                          <div>
                            <p className="text-[11px] leading-relaxed text-[var(--text-primary)]">
                              {fact.text}
                            </p>
                            <span className="font-mono-tech text-[9px] text-[var(--text-muted)]">
                              {t(`Turno ${fact.turn}`, `Turn ${fact.turn}`, `Tour ${fact.turn}`)}
                            </span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemoveCanonFact(fact.id)}
                          className="shrink-0 p-1 text-[var(--text-muted)] hover:text-[var(--danger)]"
                          title={t('Remover fato', 'Remove fact', 'Supprimer le fait')}
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    ))
                  )}
                </div>

                {/* Past Era Archives */}
                {campaign.eraSummaries.length > 0 ? (
                  <div className="space-y-2 border-t border-[var(--border-subtle)] pt-3">
                    <h4 className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                      {t('Arquivos de Arcos Anteriores', 'Previous Arc Archives', 'Archives des arcs précédents')} ({campaign.eraSummaries.length})
                    </h4>
                    {campaign.eraSummaries.map((era) => (
                      <div
                        key={era.id}
                        className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/50 p-3"
                      >
                        <div className="text-[11px] font-semibold text-[var(--accent)]">
                          {era.title}
                        </div>
                        <p className="mt-1 text-[11px] leading-relaxed text-[var(--text-secondary)]">
                          {era.summary}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>
            ) : null}

            {worldSubTab === 'codex' ? (
              <div className="space-y-5">
                {/* NPCs */}
                <div>
                  <div className="mb-2.5 flex items-center justify-between gap-2">
                    <h4 className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                      {t('Pessoas & Relações', 'People & Relationships', 'Personnages & Relations')} ({codex.npcs.length})
                    </h4>
                    {onOpenRelationships ? (
                      <button
                        type="button"
                        onClick={() => onOpenRelationships()}
                        className="inline-flex items-center gap-1 rounded-md border border-[#f472b6]/40 bg-[#f472b6]/10 px-2 py-0.5 text-[10px] font-semibold text-[#f472b6] hover:bg-[#f472b6]/20"
                      >
                        <Heart className="h-3 w-3" />
                        {t('Menu de Vínculos', 'Bonds Menu', 'Menu des liens')}
                      </button>
                    ) : null}
                  </div>
                  {codex.npcs.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-[var(--border-subtle)] p-4 text-center text-xs text-[var(--text-muted)]">
                      {t('Nenhum NPC registrado ainda.', 'No NPCs recorded yet.', 'Aucun PNJ enregistré pour le moment.')}
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {codex.npcs.map((npc) => {
                        const stance = STANCE_META[npc.stance] ?? STANCE_META.neutral;
                        const rel =
                          RELATIONSHIP_META[npc.relationship ?? 'stranger'] ??
                          RELATIONSHIP_META.stranger;
                        const affinity = npc.affinity ?? 0;
                        const affinityPercent = Math.max(
                          0,
                          Math.min(100, Math.round(((affinity + 100) / 200) * 100)),
                        );
                        const npcInitials = npc.name
                          .split(/\s+/)
                          .slice(0, 2)
                          .map((p) => p[0]?.toUpperCase() ?? '')
                          .join('');
                        return (
                          <div
                            key={npc.id}
                            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-center gap-2.5">
                                {npc.portraitUrl ? (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onZoomImage?.(
                                        npc.portraitUrl!,
                                        `${npc.name} · ${npc.role}`,
                                      )
                                    }
                                    className="h-9 w-9 shrink-0 overflow-hidden rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)]"
                                  >
                                    <img
                                      src={npc.portraitUrl}
                                      alt={npc.name}
                                      className="h-full w-full object-cover"
                                    />
                                  </button>
                                ) : (
                                  <span className="font-display flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--border-strong)] bg-[var(--accent-soft)] text-xs font-bold text-[var(--accent)]">
                                    {npcInitials || '?'}
                                  </span>
                                )}
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1.5">
                                    <span className="truncate text-xs font-semibold text-[var(--text-primary)]">
                                      {npc.name}
                                    </span>
                                    {(() => {
                                      const rk = computeBondRank(npc);
                                      const rkMeta = BOND_RANK_META[rk];
                                      return (
                                        <span
                                          className="font-mono-tech shrink-0 rounded px-1 py-0.5 text-[9px] font-bold"
                                          style={{ color: rkMeta.color, backgroundColor: rkMeta.bg }}
                                        >
                                          R{rk}
                                        </span>
                                      );
                                    })()}
                                    {npc.inParty ? (
                                      <span className="rounded bg-[var(--success)]/15 px-1.5 py-0.5 text-[9px] font-bold text-[var(--success)]">
                                        {t('GRUPO', 'PARTY', 'GROUPE')}
                                      </span>
                                    ) : null}
                                  </div>
                                  <div className="truncate text-[11px] text-[var(--text-muted)]">
                                    {npc.role}
                                    {npc.assistAttribute
                                      ? ` · ${t('Ajuda', 'Assists', 'Aide')} ${ATTRIBUTE_META[npc.assistAttribute].short[language]}`
                                      : ''}
                                  </div>
                                </div>
                              </div>
                              <span
                                className="shrink-0 rounded-md px-2 py-0.5 text-[10px] font-semibold"
                                style={{
                                  color:
                                    npc.status === 'alive' ? rel.color : stance.color,
                                  backgroundColor:
                                    npc.status === 'alive' ? rel.bg : stance.bg,
                                }}
                              >
                                {npc.status === 'dead'
                                  ? t('Morto', 'Dead', 'Mort')
                                  : npc.status === 'missing'
                                    ? t('Sumido', 'Missing', 'Disparu')
                                    : getRelationshipLabel(npc.relationship ?? 'stranger', language)}
                              </span>
                            </div>

                            {/* Affinity / Bond Meter */}
                            {npc.status === 'alive' ? (
                              <div className="mt-2">
                                <div className="mb-0.5 flex items-center justify-between text-[10px] text-[var(--text-muted)]">
                                  <span className="inline-flex items-center gap-1">
                                    <Heart className="h-2.5 w-2.5" style={{ color: rel.color }} />
                                    {t('Afinidade', 'Affinity', 'Affinité')}
                                  </span>
                                  <span className="font-mono-tech" style={{ color: rel.color }}>
                                    {affinity > 0 ? `+${affinity}` : affinity}
                                  </span>
                                </div>
                                <div className="h-1.5 overflow-hidden rounded-full bg-[var(--bg-canvas)]">
                                  <div
                                    className="h-full rounded-full transition-all duration-500"
                                    style={{
                                      width: `${affinityPercent}%`,
                                      backgroundColor: rel.color,
                                    }}
                                  />
                                </div>
                              </div>
                            ) : null}

                            {npc.notes ? (
                              <p className="mt-2 text-[11px] leading-relaxed text-[var(--text-secondary)]">
                                {npc.notes}
                              </p>
                            ) : null}

                            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-1.5 border-t border-[var(--border-subtle)] pt-2">
                              <span className="truncate text-[10px] text-[var(--text-muted)]">
                                {npc.lastSeenLocation}
                              </span>
                              {npc.status === 'alive' && !isEnded ? (
                                <div className="flex flex-wrap items-center gap-1">
                                  {onOpenRelationships ? (
                                    <button
                                      type="button"
                                      onClick={() => onOpenRelationships(npc.id)}
                                      title={t('Ver Ficha Completa, Atributos e Vínculo', 'View Full Sheet, Attributes & Bond', 'Voir la fiche complète, attributs et lien')}
                                      className="inline-flex items-center gap-1 rounded-md border border-[#f472b6]/40 bg-[#f472b6]/10 px-2 py-1 text-[10px] font-semibold text-[#f472b6] hover:bg-[#f472b6]/20"
                                    >
                                      <Heart className="h-2.5 w-2.5" />
                                      {t('Ficha', 'Sheet', 'Fiche')}
                                    </button>
                                  ) : null}
                                  {onGenerateNpcPortrait ? (
                                    <button
                                      type="button"
                                      disabled={Boolean(generatingNpcPortraitId)}
                                      onClick={() => onGenerateNpcPortrait(npc.id)}
                                      title={t('Gerar retrato deste NPC', 'Generate portrait for this NPC', 'Générer le portrait de ce PNJ')}
                                      className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 text-[10px] font-medium text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:opacity-45"
                                    >
                                      <Camera
                                        className={`h-2.5 w-2.5 ${
                                          generatingNpcPortraitId === npc.id
                                            ? 'animate-spin'
                                            : ''
                                        }`}
                                      />
                                      {generatingNpcPortraitId === npc.id
                                        ? '...'
                                        : t('Retrato', 'Portrait', 'Portrait')}
                                    </button>
                                  ) : null}
                                  {onTogglePartyMember ? (
                                    <button
                                      type="button"
                                      disabled={
                                        !npc.inParty &&
                                        partyMembers.length >= MAX_PARTY_SIZE
                                      }
                                      onClick={() => onTogglePartyMember(npc.id)}
                                      className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[10px] font-semibold transition disabled:opacity-40 ${
                                        npc.inParty
                                          ? 'border-[var(--success)]/45 bg-[var(--success)]/12 text-[var(--success)]'
                                          : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent)]'
                                      }`}
                                    >
                                      {npc.inParty ? (
                                        <>
                                          <UserMinus className="h-2.5 w-2.5" />
                                          {t('No Grupo', 'In Party', 'Dans le groupe')}
                                        </>
                                      ) : (
                                        <>
                                          <UserPlus className="h-2.5 w-2.5" />
                                          {t('Convidar', 'Invite', 'Inviter')}
                                        </>
                                      )}
                                    </button>
                                  ) : null}
                                  <button
                                    type="button"
                                    onClick={() => onMentionNpc(npc)}
                                    className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 text-[10px] font-medium text-[var(--accent)] hover:border-[var(--accent)]"
                                  >
                                    <MessageSquare className="h-2.5 w-2.5" />
                                    {t('Falar', 'Talk', 'Parler')}
                                  </button>
                                </div>
                              ) : null}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Atlas of Locations & Dungeons */}
                <div>
                  <div className="mb-2.5 flex items-center justify-between">
                    <h4 className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                      Atlas & Dungeons ({codex.locations.length})
                    </h4>
                    {onOpenWorldMap ? (
                      <button
                        type="button"
                        onClick={onOpenWorldMap}
                        className="inline-flex items-center gap-1 rounded-md border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-2 py-0.5 text-[10px] font-semibold text-[var(--accent)] hover:bg-[var(--accent-soft)]"
                      >
                        <MapIcon className="h-3 w-3" />
                        {t('Mapa Visual', 'Visual Map', 'Carte visuelle')}
                      </button>
                    ) : null}
                  </div>
                  <div className="space-y-2">
                    {codex.locations.map((loc) => {
                      const isCurrent =
                        loc.name.toLowerCase() === campaign.currentLocation.toLowerCase();
                      const danger = DANGER_META[loc.danger] ?? DANGER_META.tense;
                      const kindMeta = LOCATION_KIND_META[loc.kind ?? 'city'];
                      const statusMeta = LOCATION_STATUS_META[loc.status ?? 'explored'];
                      return (
                        <div
                          key={loc.id}
                          className={`rounded-xl border p-3 ${
                            isCurrent
                              ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                              : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-1.5">
                              <MapPin
                                className={`h-3.5 w-3.5 shrink-0 ${
                                  isCurrent ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'
                                }`}
                              />
                              <span className="text-xs font-semibold text-[var(--text-primary)]">
                                {loc.name}
                              </span>
                            </div>
                            <span
                              className="text-[10px] font-semibold"
                              style={{ color: danger.color }}
                            >
                              {danger[language === 'pt-BR' ? 'pt' : language]}
                            </span>
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px]">
                            <span
                              className="rounded bg-[var(--bg-canvas)]/70 px-1.5 py-0.5 font-semibold"
                              style={{ color: kindMeta.color }}
                            >
                              {getLocationKindLabel(loc.kind ?? 'city', language)}
                            </span>
                            <span
                              className="rounded bg-[var(--bg-canvas)]/70 px-1.5 py-0.5 font-medium"
                              style={{ color: statusMeta.color }}
                            >
                              {getLocationStatusLabel(loc.status ?? 'explored', language)}
                            </span>
                            {loc.recommendedLevel ? (
                              <span className="font-mono-tech rounded bg-[var(--bg-canvas)]/70 px-1.5 py-0.5 text-[var(--text-muted)]">
                                {t(`Nv.${loc.recommendedLevel}+`, `Lv.${loc.recommendedLevel}+`, `Niv.${loc.recommendedLevel}+`)}
                              </span>
                            ) : null}
                          </div>
                          {loc.description ? (
                            <p className="mt-1 text-[11px] leading-relaxed text-[var(--text-secondary)]">
                              {loc.description}
                            </p>
                          ) : null}
                          {!isCurrent && !isEnded ? (
                            <button
                              type="button"
                              onClick={() => onTravelLocation(loc)}
                              className="mt-2 inline-flex items-center gap-1 text-[10px] font-medium text-[var(--accent)] hover:underline"
                            >
                              <Navigation className="h-2.5 w-2.5" />
                              {t('Seguir para este local', 'Travel to this location', 'Se rendre à cet endroit')}
                            </button>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : null}

            {worldSubTab === 'base' ? (
              <div className="space-y-4">
                <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Home className="h-4 w-4 text-[var(--accent)]" />
                      <div>
                        <h4 className="font-display text-sm font-semibold text-[var(--text-primary)]">
                          {campaign.stronghold?.name || t('Refúgio', 'Stronghold', 'Refuge')}
                        </h4>
                        <p className="text-[11px] text-[var(--text-muted)]">
                          {campaign.stronghold?.location || campaign.currentLocation}
                        </p>
                      </div>
                    </div>
                    <span className="font-mono-tech rounded-lg border border-[var(--success)]/35 bg-[var(--success)]/12 px-2 py-0.5 text-[11px] font-semibold text-[var(--success)]">
                      {t('Defesa', 'Defense', 'Défense')} {campaign.stronghold?.defense ?? 20}
                    </span>
                  </div>
                  <div className="mt-2.5 flex items-center justify-between border-t border-[var(--border-subtle)] pt-2 text-[11px]">
                    <span className="text-[var(--text-muted)]">{t('Recursos disponíveis', 'Available resources', 'Ressources disponibles')}</span>
                    <span className="font-mono-tech inline-flex items-center gap-1 font-semibold text-[#fbbf24]">
                      <Coins className="h-3 w-3" />
                      {fmtNumberForLang(player.currency?.amount ?? 0, language)}{' '}
                      {player.currency?.label ?? t('Ouro', 'Gold', 'Or')}
                    </span>
                  </div>
                  {onOpenBaseBlueprint ? (
                    <button
                      type="button"
                      onClick={onOpenBaseBlueprint}
                      className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-xl border border-[var(--accent)]/55 bg-[var(--accent-soft)] py-1.5 text-[11px] font-semibold text-[var(--accent)] transition hover:bg-[var(--accent)] hover:text-[#111]"
                    >
                      <Layers className="h-3.5 w-3.5" />
                      <span>{t('Abrir Planta Visual da Base', 'Open Visual Base Blueprint', 'Ouvrir le plan visuel de la base')}</span>
                    </button>
                  ) : null}
                </div>

                {/* Installed Upgrades */}
                {(campaign.stronghold?.upgrades?.length ?? 0) > 0 ? (
                  <div>
                    <h4 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                      {t('Melhorias Instaladas', 'Installed Upgrades', 'Améliorations installées')} ({campaign.stronghold?.upgrades.length})
                    </h4>
                    <div className="space-y-2">
                      {campaign.stronghold?.upgrades.map((up) => (
                        <div
                          key={up.id}
                          className="rounded-xl border border-[var(--success)]/30 bg-[var(--success)]/8 p-3"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-[var(--text-primary)]">
                              {up.name}
                            </span>
                            <span className="text-[10px] font-semibold text-[var(--success)]">
                              {t('Ativo ✓', 'Active ✓', 'Actif ✓')}
                            </span>
                          </div>
                          <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
                            {up.bonus}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null}

                {/* Upgrade Blueprints Catalog */}
                <div>
                  <h4 className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    <Hammer className="h-3.5 w-3.5 text-[var(--accent)]" />
                    {t('Construir & Fortificar', 'Build & Fortify', 'Construire & Fortifier')}
                  </h4>
                  <div className="space-y-2.5">
                    {STRONGHOLD_UPGRADE_CATALOG.map((bp) => {
                      const alreadyBuilt = Boolean(
                        campaign.stronghold?.upgrades.some((u) => u.id === bp.id),
                      );
                      const canAfford = (player.currency?.amount ?? 0) >= bp.cost;
                      return (
                        <div
                          key={bp.id}
                          className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="text-xs font-semibold text-[var(--text-primary)]">
                              {bp.name[language]}
                            </span>
                            <span className="font-mono-tech shrink-0 text-[11px] font-semibold text-[#fbbf24]">
                              {bp.cost} {player.currency?.label ?? t('Ouro', 'Gold', 'Or')}
                            </span>
                          </div>
                          <p className="mt-1 text-[11px] leading-relaxed text-[var(--text-secondary)]">
                            {bp.description[language]}
                          </p>
                          <div className="mt-1.5 text-[10px] font-medium text-[var(--success)]">
                            {bp.bonusLabel[language]}
                          </div>
                          {onBuildStrongholdUpgrade && !isEnded ? (
                            <button
                              type="button"
                              disabled={alreadyBuilt || !canAfford}
                              onClick={() => onBuildStrongholdUpgrade(bp.id)}
                              className={`mt-2.5 w-full rounded-lg border py-1.5 text-[11px] font-semibold transition disabled:opacity-45 ${
                                alreadyBuilt
                                  ? 'border-[var(--success)]/35 bg-[var(--success)]/12 text-[var(--success)]'
                                  : canAfford
                                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)] hover:bg-[var(--accent)] hover:text-[#111]'
                                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)]'
                              }`}
                            >
                              {alreadyBuilt
                                ? t('Já instalado ✓', 'Already installed ✓', 'Déjà installé ✓')
                                : canAfford
                                  ? t(`Construir (${bp.cost} ${player.currency?.label ?? 'Ouro'})`, `Build (${bp.cost} ${player.currency?.label ?? 'Gold'})`, `Construire (${bp.cost} ${player.currency?.label ?? 'Or'})`)
                                  : t(`Recursos insuficientes (${bp.cost})`, `Insufficient resources (${bp.cost})`, `Ressources insuffisantes (${bp.cost})`)}
                            </button>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        ) : null}

        {activeTab === 'quests' ? (
          <div className="space-y-4">
            <div className="space-y-2.5">
              {activeQuests.length === 0 ? (
                <p className="py-6 text-center text-xs text-[var(--text-muted)]">
                  {t('Nenhum objetivo ativo no momento.', 'No active objectives right now.', 'Aucun objectif actif pour le moment.')}
                </p>
              ) : (
                activeQuests.map((q) => (
                  <div
                    key={q.id}
                    className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-3.5"
                  >
                    <div className="flex items-start gap-2">
                      <Compass className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" />
                      <div>
                        <div className="text-xs font-semibold text-[var(--text-primary)]">
                          {q.title}
                        </div>
                        {q.description ? (
                          <p className="mt-1 text-[11px] leading-relaxed text-[var(--text-secondary)]">
                            {q.description}
                          </p>
                        ) : null}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {resolvedQuests.length > 0 ? (
              <div className="space-y-2 border-t border-[var(--border-subtle)] pt-3">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  {t('Histórico', 'History', 'Historique')}
                </span>
                {resolvedQuests.map((q) => (
                  <div
                    key={q.id}
                    className="flex items-start gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/40 px-3 py-2 text-xs text-[var(--text-muted)]"
                  >
                    {q.status === 'completed' ? (
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--success)]" />
                    ) : (
                      <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--danger)]" />
                    )}
                    <span className="line-through">{q.title}</span>
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        ) : null}

        {activeTab === 'chronicle' ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-2">
              <button
                type="button"
                disabled={isSummarizing || campaign.entries.length === 0}
                onClick={onSummarizeNow}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--accent-soft)] py-2 text-xs font-semibold text-[var(--accent)] transition hover:brightness-110 disabled:opacity-50"
              >
                <FilePlus2 className="h-3.5 w-3.5" />
                <span>{isSummarizing ? t('Arquivando...', 'Archiving...', 'Archivage...') : copy.summarizeNow}</span>
              </button>

              {!isEnded ? (
                <button
                  type="button"
                  disabled={campaign.turnCount < 1}
                  onClick={onConcludeCampaign}
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] py-2 text-xs font-medium text-[var(--text-secondary)] transition hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:opacity-40"
                >
                  <Award className="h-3.5 w-3.5" />
                  <span>{t('Encerrar & Gerar Epílogo', 'Conclude & Generate Epilogue', 'Terminer & Générer l’épilogue')}</span>
                </button>
              ) : null}
            </div>

            {campaign.eraSummaries.length > 0 ? (
              <div className="space-y-2">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--accent)]">
                  {t('Livros / Arcos Anteriores', 'Previous Books / Arcs', 'Livres / Arcs précédents')}
                </span>
                {campaign.eraSummaries.map((era) => (
                  <div
                    key={era.id}
                    className="rounded-xl border border-[var(--border-strong)] bg-[var(--accent-soft)] p-3"
                  >
                    <div className="text-xs font-semibold text-[var(--text-primary)]">
                      {era.title}
                    </div>
                    <p className="mt-1 text-[11px] leading-relaxed text-[var(--text-secondary)]">
                      {era.summary}
                    </p>
                  </div>
                ))}
              </div>
            ) : null}

            {player.journal.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[var(--border-subtle)] p-4 text-center text-xs leading-relaxed text-[var(--text-muted)]">
                {t(
                  'A crônica resume os últimos capítulos automaticamente a cada 5 turnos, arquivando eras completas sem perder a memória do mundo.',
                  'The chronicle automatically summarizes recent chapters every 5 turns, archiving complete eras without losing world memory.',
                  'La chronique résume automatiquement les derniers chapitres tous les 5 tours, archivant des ères entières sans perdre la mémoire du monde.',
                )}
              </div>
            ) : (
              <div className="relative space-y-4 border-l border-[var(--border-strong)] pl-4">
                {player.journal.map((entry) => (
                  <div key={entry.id} className="relative">
                    <span className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full border border-[var(--bg-surface)] bg-[var(--accent)]" />
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono-tech text-[10px] uppercase tracking-wider text-[var(--accent)]">
                        {t('Cap.', 'Ch.', 'Ch.')} {entry.chapter} · {entry.turnRange}
                      </span>
                    </div>
                    <h4 className="mt-0.5 flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
                      <ScrollText className="h-3 w-3 text-[var(--accent)]" />
                      {entry.title}
                    </h4>
                    <p className="mt-1 text-[11px] leading-relaxed text-[var(--text-secondary)]">
                      {entry.summary}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
}
