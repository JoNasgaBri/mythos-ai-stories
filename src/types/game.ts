export type WorldThemeId = 'fantasy' | 'cyberpunk' | 'mystery' | 'zombies' | 'apocalyptic';

export type RulesetId = 'dnd5e_2024' | 'mythos_legacy';

export type ProgressionMode = 'xp' | 'milestone';

export type DndClassId =
  | 'barbarian'
  | 'bard'
  | 'cleric'
  | 'druid'
  | 'fighter'
  | 'monk'
  | 'paladin'
  | 'ranger'
  | 'rogue'
  | 'sorcerer'
  | 'warlock'
  | 'wizard';

export type DndSpeciesId =
  | 'human'
  | 'elf'
  | 'dwarf'
  | 'halfling'
  | 'dragonborn'
  | 'gnome'
  | 'goliath'
  | 'orc'
  | 'tiefling';

export type DndBackgroundId =
  | 'acolyte'
  | 'criminal'
  | 'sage'
  | 'soldier'
  | 'wayfarer'
  | 'medic'
  | 'artisan'
  | 'noble_envoy'
  | 'operative'
  | 'scavenger';

export type DndSkillId =
  | 'acrobatics'
  | 'animal_handling'
  | 'arcana'
  | 'athletics'
  | 'deception'
  | 'history'
  | 'insight'
  | 'intimidation'
  | 'investigation'
  | 'medicine'
  | 'nature'
  | 'perception'
  | 'performance'
  | 'persuasion'
  | 'religion'
  | 'sleight_of_hand'
  | 'stealth'
  | 'survival';

export type DndConditionId =
  | 'blinded'
  | 'charmed'
  | 'deafened'
  | 'frightened'
  | 'grappled'
  | 'incapacitated'
  | 'invisible'
  | 'paralyzed'
  | 'petrified'
  | 'poisoned'
  | 'prone'
  | 'restrained'
  | 'stunned'
  | 'unconscious';

export type WeaponMasteryId =
  | 'cleave'
  | 'graze'
  | 'nick'
  | 'push'
  | 'sap'
  | 'slow'
  | 'topple'
  | 'vex';

export type DndDamageType =
  | 'slashing'
  | 'piercing'
  | 'bludgeoning'
  | 'fire'
  | 'cold'
  | 'lightning'
  | 'acid'
  | 'poison'
  | 'necrotic'
  | 'radiant'
  | 'force'
  | 'psychic'
  | 'thunder';

export type ArmorCategory = 'none' | 'light' | 'medium' | 'heavy' | 'shield';

export type DndWeaponProperty =
  | 'finesse'
  | 'light'
  | 'heavy'
  | 'two_handed'
  | 'versatile'
  | 'ranged'
  | 'thrown'
  | 'reach'
  | 'loading'
  | 'reload';

export type DndTestKind =
  | 'ability_check'
  | 'attack_roll'
  | 'saving_throw'
  | 'death_save';

export interface DndItemStats {
  weaponDice?: string; // e.g. '1d8', '2d6', '1d10'
  versatileDice?: string; // e.g. '1d10'
  damageType?: DndDamageType;
  properties?: DndWeaponProperty[];
  mastery?: WeaponMasteryId;
  attackBonus?: number; // magic weapon +1/+2/+3
  damageBonus?: number;
  armorCategory?: ArmorCategory;
  armorBaseAc?: number; // e.g. 11, 14, 16, 18
  acBonus?: number; // shield +2, ring +1, etc.
  strReq?: number; // 13 or 15 for heavy armor
  stealthDisadvantage?: boolean;
  healDice?: string; // e.g. '2d4+2' for Potion of Healing
  tempHpGrant?: string; // e.g. '1d8+4' temporary HP elixir
  spellGranted?: string;
  passiveEffect?: string;
  critRange?: number; // e.g. 19 for keen weapons
  speedBonus?: number; // in feet, e.g. +5 or +10 for boots
  requiresAttunement?: boolean;
  attuned?: boolean;
}

export interface DndClassResource {
  id: string;
  name: string;
  shortName: string;
  current: number;
  max: number;
  recharge: 'short_rest' | 'long_rest' | 'short_rest_one';
}

export interface DndSpellSlotTier {
  max: number;
  current: number;
}

export interface DndSpellSlotsState {
  // Spell circles 1..9
  tiers: Record<number, DndSpellSlotTier>;
  pactMax?: number;
  pactCurrent?: number;
  pactSlotLevel?: number;
}

export interface DndDeathSaves {
  successes: number; // 0..3
  failures: number; // 0..3
  stabilized?: boolean;
}

export interface Dnd5ePlayerSheet {
  classId: DndClassId;
  subclassId?: string;
  speciesId: DndSpeciesId;
  backgroundId: DndBackgroundId;
  fightingStyleId?: string;
  featIds: string[];
  skillProficiencies: DndSkillId[];
  skillExpertise: DndSkillId[];
  savingThrowProficiencies: AttributeId[];
  weaponMasteries: WeaponMasteryId[];
  hitDie: 6 | 8 | 10 | 12;
  hitDiceRemaining: number;
  tempHp: number;
  exhaustion: number; // 0..6 (2024: -2 per level on D20 Tests, -5 ft/level Speed)
  conditions: DndConditionId[];
  deathSaves: DndDeathSaves;
  cantripIds: string[];
  preparedSpellIds: string[];
  spellSlots: DndSpellSlotsState;
  concentrationSpellId?: string | null;
  classResources: DndClassResource[];
  relentlessEnduranceUsed?: boolean; // Orc trait 1/Long Rest
  arcaneRecoveryUsed?: boolean; // Wizard/Land Druid 1/Long Rest
  magicalCunningUsed?: boolean; // Warlock Lv.2 1/Long Rest
  pendingSubclassChoice?: boolean; // Triggered at Level 3
  pendingAsiOrFeat?: number; // Count of pending ASI/Feat choices (Lv 4/8/12/16/19...)
  pendingEpicBoon?: boolean; // Triggered at Level 19
  storyAttributeBoons?: Partial<Record<AttributeId, number>>; // Rare BG3-style permanent story bonuses (up to 24), preserved across Respec
}

export interface PendingSavingThrow {
  id: string;
  ability: AttributeId;
  dc: number;
  reason: string;
  failDamageDice?: string;
  failDamageFlat?: number;
  damageType?: DndDamageType;
  halfOnSuccess?: boolean;
  failCondition?: DndConditionId;
  sourceTurn: number;
}

export type DifficultyId = 'easy' | 'normal' | 'hard' | 'insane' | 'good-luck';

export type LanguageId = 'pt-BR' | 'en' | 'fr';

export type ResponseLength = 'short' | 'normal' | 'literary' | 'epic';

export type NarrativeStyle = 'balanced' | 'dialogue' | 'cinematic' | 'tactical';

export type NarrativePerspective = 'adaptive' | 'second' | 'third';

export interface AiNarrationPreferences {
  responseLength: ResponseLength;
  narrativeStyle: NarrativeStyle;
  narrativePerspective: NarrativePerspective;
  customAiInstructions: string;
}

export type StoryPace = 'epic' | 'endless' | 'focused';

export type ActionIntent =
  | 'bold'
  | 'stealth'
  | 'diplomatic'
  | 'investigate'
  | 'survival'
  | 'item';

export type ActionRisk = 'safe' | 'low' | 'medium' | 'high';

export type CommandInputMode = 'act' | 'say' | 'direct';

export type DiceRollPolicy = 'auto' | 'force' | 'off';

export type RollMode = 'normal' | 'advantage' | 'disadvantage';

export type WorldPeriod = 'morning' | 'afternoon' | 'evening' | 'night';

export type WeatherType =
  | 'clear'
  | 'cloudy'
  | 'rain'
  | 'storm'
  | 'fog'
  | 'heatwave'
  | 'snow'
  | 'ash';

export type TimeAdvanceMode = 'ai_auto' | 'fixed_step' | 'manual';

export interface CalendarReminder {
  id: string;
  day: number;
  label: string;
  completed?: boolean;
}

export interface WorldClock {
  day: number;
  hour?: number; // 0 to 23
  minute?: number; // 0 to 59
  dateLabel?: string; // Optional custom calendar date e.g. "14 de Out · 2026"
  period: WorldPeriod;
  weather: string;
  weatherType?: WeatherType;
  advanceMode?: TimeAdvanceMode;
  fixedStepMinutes?: number; // 15, 30, 60, 120 when advanceMode === 'fixed_step'
  shortRestsUsedToday?: number; // 0 to 2 per day (BG3 style)
  countdown?: {
    label: string;
    daysLeft: number;
  };
  reminders?: CalendarReminder[];
}

export interface StrongholdUpgrade {
  id: string;
  name: string;
  description: string;
  bonus: string;
  builtTurn: number;
}

export type ItemStorageLocation = 'carry' | 'base' | 'vehicle';

export type SupplyType = 'ammo' | 'fuel' | 'food' | 'meds' | 'materials';

export type BaseSupplies = Record<SupplyType, number>;

export interface VehicleRecord {
  id: string;
  name: string;
  kind: string;
  fuel: number; // 0 to 100
  condition: number; // 0 to 100
  note?: string;
}

export type BaseStationRole = 'watch' | 'medic' | 'engineer' | 'scavenger';

export interface StrongholdState {
  name: string;
  location: string;
  defense: number;
  threat?: number;
  lastDailyTickDay?: number;
  stationAssignments?: Partial<Record<BaseStationRole, string>>;
  dailyReport?: string;
  upgrades: StrongholdUpgrade[];
  supplies?: BaseSupplies;
  vehicles?: VehicleRecord[];
}

export type AttributeId = 'str' | 'dex' | 'con' | 'int' | 'wis' | 'cha';

export type CharacterAttributes = Record<AttributeId, number>;

export type ItemRarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';

export type EquipSlot =
  | 'weapon'
  | 'offhand'
  | 'head'
  | 'armor'
  | 'boots'
  | 'accessory'
  | 'ring'
  | 'utility';

export interface ItemBonuses {
  str?: number;
  dex?: number;
  con?: number;
  int?: number;
  wis?: number;
  cha?: number;
  maxVigor?: number;
}

export interface SkillProgress {
  name: string;
  level: number; // 1 to 5
  attribute: AttributeId;
  xp: number; // 0 to 100
}

export interface TalentRecord {
  id: string;
  name: string;
  description: string;
  unlockedTurn: number;
}

export type RelationshipTier =
  | 'stranger'
  | 'acquaintance'
  | 'friend'
  | 'close'
  | 'romance'
  | 'partner'
  | 'rival'
  | 'enemy';

export type LocationKind =
  | 'city'
  | 'safehouse'
  | 'dungeon'
  | 'secret'
  | 'market'
  | 'wilderness';

export type LocationStatus = 'unexplored' | 'explored' | 'cleared';

export interface TacticalAction {
  id: string;
  label: string;
  intent: ActionIntent;
  risk: ActionRisk;
  requiresRoll?: boolean;
  rollSkillHint?: string;
  attribute?: AttributeId;
  checkType?: DndTestKind;
  skillId?: DndSkillId;
  saveAbility?: AttributeId;
  suggestedDc?: number;
  effectTag?: string;
  unlockHint?: string;
}

export type ItemCategory =
  | 'weapon'
  | 'armor'
  | 'shield'
  | 'accessory'
  | 'consumable'
  | 'tool'
  | 'relic'
  | 'clue'
  | 'material'
  | 'misc';

export interface InventoryItem {
  id: string;
  name: string;
  category: ItemCategory;
  quantity: number;
  note?: string;
  rarity?: ItemRarity;
  equipSlot?: EquipSlot;
  equipped?: boolean;
  storage?: ItemStorageLocation;
  bonuses?: ItemBonuses;
  dndStats?: DndItemStats;
  value?: number;
  weight?: number;
  charges?: number;
  maxCharges?: number;
  tags?: string[];
  favorite?: boolean;
}

export interface Quest {
  id: string;
  title: string;
  description: string;
  status: 'active' | 'completed' | 'failed';
  primary?: boolean;
}

export interface JournalEntry {
  id: string;
  chapter: number;
  title: string;
  summary: string;
  turnRange: string;
  isArcCompression?: boolean;
  createdAt: number;
}

export type NpcStance = 'ally' | 'neutral' | 'suspicious' | 'hostile' | 'unknown';

export type NpcStatus = 'alive' | 'missing' | 'dead';

export interface NpcBondMemory {
  turn: number;
  text: string;
  approved?: boolean;
}

export type BondRank = 1 | 2 | 3 | 4 | 5;

export type RomanceStatus =
  | 'none'
  | 'flirt'
  | 'dating'
  | 'exclusive'
  | 'open'
  | 'broken';

export type PersonalArcStage =
  | 'locked'
  | 'secret_known'
  | 'quest_active'
  | 'completed';

export interface CompanionPersonalArc {
  stage: PersonalArcStage;
  title: string;
  secretHint: string;
  questId?: string;
  questTitle?: string;
  rewardTrait?: string;
  completedTurn?: number;
}

export interface NpcPeerRelation {
  targetNpcId: string;
  tone: 'admire' | 'ally' | 'tension' | 'rival' | 'protective';
  label: string;
}

export type CampInteractionKind =
  | 'campfire_talk'
  | 'spar_train'
  | 'resolve_tension'
  | 'romance_advance'
  | 'loyalty_request';

export interface NpcRecord {
  id: string;
  name: string;
  role: string;
  stance: NpcStance;
  status: NpcStatus;
  affinity?: number; // -100 to 100
  relationship?: RelationshipTier;
  bondRank?: BondRank;
  romanceStatus?: RomanceStatus;
  personalArc?: CompanionPersonalArc;
  bondPassiveLabel?: string;
  sacrificeShieldUsed?: boolean;
  wantsCampTalk?: boolean;
  lastCampTalkTurn?: number;
  peerRelations?: NpcPeerRelation[];
  inParty?: boolean;
  portraitUrl?: string;
  assistAttribute?: AttributeId;
  assistSpecialty?: string;
  age?: number;
  height?: string;
  appearance?: string;
  personality?: string;
  currentMood?: string;
  level?: number;
  xp?: number;
  xpToNextLevel?: number;
  attributePoints?: number;
  vigor?: number;
  maxVigor?: number;
  armorClass?: number;
  attackBonus?: number;
  damageDice?: string;
  attributes?: CharacterAttributes;
  dnd?: Dnd5ePlayerSheet;
  equippedItems?: InventoryItem[];
  skills?: string[];
  traits?: string[];
  likes?: string[];
  dislikes?: string[];
  bondMemories?: NpcBondMemory[];
  orgMember?: boolean;
  orgRank?: OrgRank;
  orgRankTitle?: string;
  orgDivision?: OrgDivisionId;
  orgDuty?: OrgMemberDuty;
  dailyWage?: number;
  factionId?: string;
  factionRankTitle?: string;
  injuryNote?: string;
  recoveryHoursLeft?: number;
  hiddenFlaw?: string;
  lastSeenLocation: string;
  notes: string;
  firstMetTurn: number;
}

export type LocationDanger = 'safe' | 'tense' | 'hostile';

export interface LocationRecord {
  id: string;
  name: string;
  description: string;
  danger: LocationDanger;
  kind?: LocationKind;
  status?: LocationStatus;
  recommendedLevel?: number;
  visitCount: number;
  firstVisitedTurn: number;
  lat?: number;
  lng?: number;
  region?: string;
  subLocations?: string[];
  archived?: boolean;
}

export interface WorldMapMeta {
  isRealWorld: boolean;
  realWorldAnchor?: string;
  realWorldRegion?: string;
  centerLat?: number;
  centerLng?: number;
  defaultZoom?: number;
  customArtMapUrl?: string;
  syncedLocationCount?: number;
  lastSyncedCount?: number;
}

export type FactionStanding = 'allied' | 'neutral' | 'wary' | 'hostile';

export type FactionTreaty =
  | 'none'
  | 'non_aggression'
  | 'trade_pact'
  | 'alliance'
  | 'war';

export type FactionHierarchyStyle =
  | 'monarchy'
  | 'council'
  | 'military'
  | 'syndicate'
  | 'guild'
  | 'cult'
  | 'corporate';

export interface FactionRecord {
  id: string;
  name: string;
  description: string;
  standing: FactionStanding;
  influence: string;
  treaty?: FactionTreaty;
  reputationScore?: number; // -100 to 100
  hierarchyStyle?: FactionHierarchyStyle;
  leaderName?: string;
  leaderTitle?: string;
  ranks?: string[]; // ascending ranks from lowest to highest
  playerRankIndex?: number; // -1 = outsider, 0..ranks.length-1 = protagonist rank
  hierarchyNotes?: string;
  subGroups?: string[];
}

export interface CanonFact {
  id: string;
  text: string;
  turn: number;
  pinned?: boolean;
}

export interface WorldCodex {
  npcs: NpcRecord[];
  locations: LocationRecord[];
  factions: FactionRecord[];
  canonFacts: CanonFact[];
}

export type CampaignStatus =
  | 'active'
  | 'crisis_vigor'
  | 'crisis_tension'
  | 'ended_fallen'
  | 'ended_victory';

export interface CampaignEpilogue {
  title: string;
  outcome: 'fallen' | 'victory';
  summary: string;
  finalWords: string;
  stats: {
    turns: number;
    chapters: number;
    npcsMet: number;
    locationsDiscovered: number;
    questsCompleted: number;
    criticalHits: number;
    criticalFails: number;
  };
  createdAt: number;
}

export type DiceOutcome =
  | 'critical_failure'
  | 'failure'
  | 'partial'
  | 'success'
  | 'critical_success';

export interface DiceRollResult {
  roll: number;
  rolls?: [number, number];
  rollMode?: RollMode;
  actorId?: string;
  actorName?: string;
  advantageSource?: string;
  disadvantageSource?: string;
  opposedLabel?: string;
  rerolledWithInspiration?: boolean;
  testKind?: DndTestKind;
  skillId?: DndSkillId;
  targetAc?: number;
  proficiencyBonus?: number;
  exhaustionPenalty?: number;
  damageFormula?: string;
  damageTotal?: number;
  bonus: number;
  bonusSource?: string;
  attribute?: AttributeId;
  attributeMod?: number;
  skillLevelBonus?: number;
  gearBonus?: number;
  total: number;
  dc: number;
  outcome: DiceOutcome;
}

export interface StateDelta {
  kind:
    | 'item_add'
    | 'item_remove'
    | 'vigor'
    | 'tension'
    | 'trait'
    | 'skill'
    | 'quest'
    | 'journal'
    | 'npc'
    | 'location'
    | 'faction'
    | 'memory'
    | 'crisis'
    | 'xp'
    | 'level'
    | 'talent'
    | 'currency'
    | 'bond'
    | 'inspiration'
    | 'base'
    | 'time';
  label: string;
  positive?: boolean;
}

export type StoryBeatKind = 'narration' | 'dialogue' | 'message';

export interface StoryBeat {
  kind: StoryBeatKind;
  speaker?: string;
  text: string;
  emotion?: string;
  channel?: string;
  isProtagonist?: boolean;
}

export type MediaAssetRole = 'emotion' | 'situation' | 'background';

export interface MediaAsset {
  id: string;
  role: MediaAssetRole;
  subject: string;
  tags: string[];
  caption?: string;
  url: string;
  source: 'upload' | 'url' | 'ai_cached';
  createdAt: number;
}

export interface SceneImageCue {
  subject?: string;
  tags: string[];
  role?: 'situation' | 'background';
}

export interface StoryEntry {
  id: string;
  role: 'prologue' | 'narrator' | 'player' | 'pulse' | 'system';
  text: string;
  beats?: StoryBeat[];
  turn: number;
  chapter?: number;
  sceneTitle?: string;
  location?: string;
  mood?: string;
  diceRoll?: DiceRollResult;
  deltas?: StateDelta[];
  imageUrl?: string;
  imageCaption?: string;
  imageEngine?: 'gemini' | 'demo' | 'media_pack';
  imageCue?: SceneImageCue;
  matchedAssetId?: string;
  isDirection?: boolean;
  isCrisisResolution?: boolean;
  day?: number;
  timestamp: number;
}

export interface PlayerState {
  name: string;
  age: number;
  occupation: string;
  height?: string;
  physique?: string;
  appearance?: string;
  portraitUrl?: string;
  portraitEngine?: 'gemini' | 'demo';
  level: number;
  xp: number;
  xpToNextLevel: number;
  attributePoints: number;
  attributes: CharacterAttributes;
  vigor: number;
  maxVigor: number;
  tension: number;
  inspiration?: number; // 0 to 4 (BG3 Inspiration Points)
  traits: string[];
  skills: string[];
  skillLevels: SkillProgress[];
  talents: TalentRecord[];
  currency: {
    amount: number;
    label: string;
  };
  inventory: InventoryItem[];
  quests: Quest[];
  journal: JournalEntry[];
  dnd?: Dnd5ePlayerSheet;
}

export interface WorldConfig {
  title: string;
  primaryTheme: WorldThemeId;
  genres: string[];
  tone: string;
  era: string;
  history: string;
  worldLaws: string;
  premise: string;
  creativePrompt?: string;
  storyPace: StoryPace;
  matureMode: boolean;
}

export type TimelineNodeKind =
  | 'origin'
  | 'turn'
  | 'chapter'
  | 'world_event'
  | 'crisis'
  | 'branch_root'
  | 'manual_mark'
  | 'ending';

export interface TimelineBranchPoint {
  id: string;
  sagaId: string;
  campaignId: string;
  parentNodeId: string | null;
  turn: number;
  chapter: number;
  arcNumber: number;
  kind: TimelineNodeKind;
  title: string;
  choiceSummary?: string;
  location: string;
  vigor: number;
  maxVigor?: number;
  tension: number;
  mood: string;
  highlights: string[];
  hasSnapshot: boolean;
  createdAt: number;
}

export interface CampaignTimelineMeta {
  sagaId: string;
  branchName: string;
  branchColor: string;
  parentCampaignId?: string;
  branchedFromNodeId?: string;
  branchedFromTurn?: number;
  nodes: TimelineBranchPoint[];
}

export interface TimelineSnapshotRecord {
  nodeId: string;
  sagaId: string;
  campaignId: string;
  turn: number;
  createdAt: number;
  snapshot: Campaign;
}

export interface Campaign {
  id: string;
  createdAt: number;
  updatedAt: number;
  world: WorldConfig;
  player: PlayerState;
  codex: WorldCodex;
  status: CampaignStatus;
  arcNumber: number;
  eraSummaries: JournalEntry[];
  epilogue?: CampaignEpilogue;
  coverImageUrl?: string;
  difficulty: DifficultyId;
  language: LanguageId;
  currentChapter: number;
  currentLocation: string;
  currentMood: string;
  turnCount: number;
  journalEntryCount: number;
  entries: StoryEntry[];
  actions: TacticalAction[];
  interactionId?: string;
  freeformMode?: boolean;
  worldClock?: WorldClock;
  stronghold?: StrongholdState;
  organization?: OrganizationState;
  mapMeta?: WorldMapMeta;
  rumors?: WorldRumorItem[];
  activeWorldEvent?: WorldEventRecord | null;
  lastWorldEventTurn?: number;
  eventHistory?: Array<{
    id: string;
    title: string;
    turn: number;
    day?: number;
    chosenSummary: string;
  }>;
  timeline?: CampaignTimelineMeta;
  activeClash?: TacticalClashState | null;
  ruleset?: RulesetId;
  progressionMode?: ProgressionMode;
  pendingSavingThrow?: PendingSavingThrow | null;
  mediaAssets?: MediaAsset[];
  mediaPackAutoCacheAi?: boolean;
  engineUsed: 'gemini' | 'demo';
}

export interface SaveSlot {
  id: string;
  campaignId: string;
  name: string;
  savedAt: number;
  turnCount: number;
  chapter: number;
  location: string;
  vigor: number;
  maxVigor?: number;
  snapshot: Campaign;
}

export type GeminiModelId =
  | 'gemini-3.5-flash-lite'
  | 'gemini-3.8-flash'
  | 'gemini-helium'
  | 'gemini-4-neon'
  | 'gemini-4-carbon';

export type GeminiThinkingLevel = 'minimal' | 'low' | 'medium' | 'high';

export type BackgroundStyleId = 'aurora_gemini' | 'aurora_aureus' | 'classic';

export interface AppSettings {
  language: LanguageId;
  difficulty: DifficultyId;
  readerFont: string;
  readerFontSize: number;
  colorMode: 'dark' | 'light';
  dialogueStyle: 'bubbles' | 'classic';
  responseLength: ResponseLength;
  narrativeStyle: NarrativeStyle;
  narrativePerspective: NarrativePerspective;
  customAiInstructions: string;
  livingWorldEnabled: boolean;
  livingWorldSeconds: number;
  storytellerProfile: StorytellerProfile;
  eventDeliveryMode: WorldEventDeliveryMode;
  diceAnimations: boolean;
  autoIllustrateScenes: boolean;
  weatherEffectsEnabled: boolean;
  ambientSoundEnabled: boolean;
  ambientVolume: number;
  geminiApiKey: string;
  geminiModel: GeminiModelId;
  geminiThinkingLevel?: GeminiThinkingLevel;
  backgroundStyle?: BackgroundStyleId;
  forceDemoMode: boolean;
  useClassicDndNames?: boolean;
}

export interface AiStateChanges {
  restCompleted?: 'short' | 'long';
  vigorDelta?: number;
  tempHpGain?: number;
  tensionDelta?: number;
  xpGain?: number;
  inspirationGain?: number;
  exhaustionDelta?: number;
  conditionsAdd?: DndConditionId[];
  conditionsRemove?: DndConditionId[];
  spellSlotsDelta?: {
    level: number;
    delta: number;
  };
  pendingSavingThrow?: Omit<PendingSavingThrow, 'id' | 'sourceTurn'> | null;
  currencyDelta?: number;
  currencyLabel?: string;
  updateIdentity?: {
    name?: string;
    age?: number;
    occupation?: string;
    worldTitle?: string;
    worldEra?: string;
    worldPremise?: string;
  };
  addItems?: Array<{
    name: string;
    category?: ItemCategory;
    quantity?: number;
    note?: string;
    rarity?: ItemRarity;
    equipSlot?: EquipSlot;
    storage?: ItemStorageLocation;
    bonuses?: ItemBonuses;
    dndStats?: DndItemStats;
  }>;
  removeItems?: string[];
  supplyDeltas?: Partial<BaseSupplies>;
  upsertVehicle?: {
    name: string;
    kind?: string;
    fuelDelta?: number;
    conditionDelta?: number;
    note?: string;
  };
  addTraits?: string[];
  addSkills?: string[];
  skillTraining?: Array<{
    name: string;
    attribute?: AttributeId;
    xpGain?: number;
    levelUp?: boolean;
  }>;
  addTalents?: Array<{
    name: string;
    description: string;
  }>;
  addQuests?: Array<{
    title: string;
    description: string;
    primary?: boolean;
  }>;
  completeQuests?: string[];
  failQuests?: string[];
  upsertNpcs?: Array<{
    name: string;
    role?: string;
    stance?: NpcStance;
    status?: NpcStatus;
    affinityDelta?: number;
    relationship?: RelationshipTier;
    romanceStatus?: RomanceStatus;
    secretHint?: string;
    bondPassiveLabel?: string;
    wantsCampTalk?: boolean;
    assistAttribute?: AttributeId;
    assistSpecialty?: string;
    age?: number;
    height?: string;
    appearance?: string;
    personality?: string;
    currentMood?: string;
    skills?: string[];
    traits?: string[];
    likes?: string[];
    dislikes?: string[];
    attributes?: Partial<CharacterAttributes>;
    bondMemory?: string;
    notes?: string;
  }>;
  companionReactions?: Array<{
    name: string;
    approved: boolean;
    reason?: string;
  }>;
  advanceTime?: {
    minutes?: number;
    periods?: number;
    weather?: string;
    weatherType?: WeatherType;
    countdownDelta?: number;
    setCountdown?: {
      label: string;
      daysLeft: number;
    };
  };
  addBaseUpgrade?: {
    name: string;
    description: string;
    bonus: string;
  };
  discoverLocation?: {
    name: string;
    description?: string;
    danger?: LocationDanger;
    kind?: LocationKind;
    status?: LocationStatus;
    recommendedLevel?: number;
    lat?: number;
    lng?: number;
    region?: string;
  };
  upsertFactions?: Array<{
    name: string;
    description?: string;
    standing?: FactionStanding;
    influence?: string;
  }>;
  orgMoraleDelta?: number;
  orgHeatDelta?: number;
  orgRenownGain?: number;
  recruitNpcToOrg?: {
    name: string;
    rank?: OrgRank;
    division?: OrgDivisionId;
    dailyWage?: number;
  };
  permanentAttributeBonus?: {
    attribute: AttributeId;
    amount: 1 | 2;
    source: string;
  };
  addCanonFacts?: string[];
}

export interface StoryTurnResponse {
  worldPrologue?: string;
  sceneTitle: string;
  location: string;
  mood: string;
  narration: string;
  beats?: StoryBeat[];
  actions: Array<{
    label: string;
    intent: ActionIntent;
    risk: ActionRisk;
    requiresRoll?: boolean;
    rollSkillHint?: string;
    attribute?: AttributeId;
    checkType?: DndTestKind;
    skillId?: DndSkillId;
    saveAbility?: AttributeId;
    suggestedDc?: number;
    effectTag?: string;
    unlockHint?: string;
  }>;
  stateChanges: AiStateChanges;
  imageCue?: SceneImageCue | null;
  suggestedClash?: SuggestedClashCue | null;
  waitingForResponse?: boolean;
  interactionId?: string;
  engineUsed: 'gemini' | 'demo';
}

export interface JournalSummaryResponse {
  title: string;
  summary: string;
  engineUsed: 'gemini' | 'demo';
}

export interface EpilogueResponse {
  title: string;
  summary: string;
  finalWords: string;
  engineUsed: 'gemini' | 'demo';
}

export type IllustrationKind = 'scene' | 'portrait' | 'map';

export interface IllustrationResponse {
  dataUrl: string;
  caption: string;
  engineUsed: 'gemini' | 'demo';
}

export interface SpeechResponse {
  dataUrl: string;
  mimeType: string;
  engineUsed: 'gemini' | 'demo';
}

export interface ChapterTransitionEvent {
  id: string;
  eyebrow: string;
  title: string;
  subtitle?: string;
}

export interface ToastMessage {
  id: string;
  kind: StateDelta['kind'] | 'save' | 'info' | 'error';
  message: string;
}

export type AppView = 'home' | 'forge' | 'stage' | 'docs';

export type ForgeArchitectMode =
  | 'full_world'
  | 'refine_lore'
  | 'protagonist_only'
  | 'surprise_me';

export interface ForgeWorldRequest {
  inspirationPrompt: string;
  mode: ForgeArchitectMode;
  language: LanguageId;
  preferredTheme?: WorldThemeId;
  existingWorld?: {
    title?: string;
    primaryTheme?: WorldThemeId;
    genres?: string[];
    tone?: string;
    era?: string;
    premise?: string;
    history?: string;
    worldLaws?: string;
    creativePrompt?: string;
  };
  matureMode?: boolean;
}

export interface ForgedWorldBlueprint {
  primaryTheme: WorldThemeId;
  extraGenres: string[];
  tone: string;
  title: string;
  era: string;
  premise: string;
  history: string;
  worldLaws: string;
  creativePrompt: string;
  factions: Array<{
    name: string;
    description: string;
    standing: FactionStanding;
    influence: string;
  }>;
  protagonist?: {
    name: string;
    age: number;
    occupation: string;
    attributes?: Partial<CharacterAttributes>;
    startingCurrency?: {
      amount: number;
      label: string;
    };
    traits: string[];
    skills: string[];
    starterItem: {
      name: string;
      category: ItemCategory;
      note: string;
    };
  };
  engineUsed: 'gemini' | 'demo';
}

export type RumorUrgency = 'low' | 'medium' | 'urgent';

export interface WorldRumorItem {
  id: string;
  headline: string;
  source: string;
  body: string;
  locationHint?: string;
  urgency: RumorUrgency;
  hookAction: string;
  questTitle?: string;
  dayGenerated: number;
  timeGenerated: string;
  investigated?: boolean;
}

export interface WorldRumorsResponse {
  channelName: string;
  channelSubtitle: string;
  items: Array<{
    headline: string;
    source: string;
    body: string;
    locationHint?: string;
    urgency: RumorUrgency;
    hookAction: string;
    questTitle?: string;
  }>;
  engineUsed: 'gemini' | 'demo';
}

export interface CraftRequest {
  targetKind: 'item' | 'vehicle';
  targetId: string;
  secondaryItemId?: string;
  materialsSpent: number;
  blueprintIdea?: string;
}

export interface CraftResponse {
  success: boolean;
  narrativeLog: string;
  upgradedItem?: {
    name: string;
    category: ItemCategory;
    rarity: ItemRarity;
    note: string;
    equipSlot?: EquipSlot;
    bonuses?: Partial<CharacterAttributes> & { maxVigor?: number };
    dndStats?: DndItemStats;
  };
  upgradedVehicle?: {
    name: string;
    kind: string;
    conditionGain: number;
    fuelGain: number;
    note: string;
  };
  xpGain: number;
  engineUsed: 'gemini' | 'demo';
}

export type StorytellerProfile = 'balanced' | 'slow' | 'chaotic' | 'manual';

export type WorldEventDeliveryMode = 'island' | 'immediate';

export type WorldEventCategory =
  | 'dilemma'
  | 'opportunity'
  | 'crisis'
  | 'encounter'
  | 'base'
  | 'weather';

export interface WorldEventChoice {
  id: string;
  label: string;
  consequenceHint: string;
  intent: ActionIntent;
  risk: ActionRisk;
  requiresRoll: boolean;
  attribute?: AttributeId;
  supplyDeltas?: Partial<BaseSupplies>;
  currencyDelta?: number;
  vigorDelta?: number;
  tensionDelta?: number;
  defenseDelta?: number;
  affinityDelta?: number;
  targetNpcName?: string;
  narrativeHook: string;
}

export interface WorldEventRecord {
  id: string;
  title: string;
  category: WorldEventCategory;
  urgency: RumorUrgency;
  description: string;
  companionReaction?: {
    speaker: string;
    quote: string;
  };
  choices: WorldEventChoice[];
  triggerTurn: number;
  dayTriggered: number;
  timeTriggered: string;
  triggerReason?: string;
}

export interface WorldEventResponse {
  title: string;
  category: WorldEventCategory;
  urgency: RumorUrgency;
  description: string;
  companionReaction?: {
    speaker: string;
    quote: string;
  };
  choices: Array<Omit<WorldEventChoice, 'id'>>;
  engineUsed: 'gemini' | 'demo';
}

export interface MapGeocodeResponse {
  isRealWorld: boolean;
  realWorldAnchor?: string;
  realWorldRegion: string;
  centerLat?: number;
  centerLng?: number;
  defaultZoom?: number;
  locations: Array<{
    id: string;
    name?: string;
    region?: string;
    lat?: number;
    lng?: number;
  }>;
  engineUsed: 'gemini' | 'demo';
}

/* ============================================================================
 * MYTHOS 9.0 — Organization, Guild, Mercenary Company & Squad Operations
 * ============================================================================ */

export type OrganizationArchetype =
  | 'mercenary'
  | 'community'
  | 'guild'
  | 'syndicate'
  | 'militia'
  | 'caravan';

export type OrgDivisionId =
  | 'security'
  | 'intel'
  | 'logistics'
  | 'medical'
  | 'diplomacy'
  | 'reserve';

export type OrgRank =
  | 'leader'
  | 'commander'
  | 'lieutenant'
  | 'specialist'
  | 'member'
  | 'recruit'
  | 'hired_merc';

export type OrgHierarchyStructure =
  | 'pyramidal'
  | 'council'
  | 'cells'
  | 'meritocracy'
  | 'feudal';

export interface OrgHierarchyConfig {
  structure: OrgHierarchyStructure;
  rankTitles?: Partial<Record<OrgRank, string>>;
  divisionLeaders?: Partial<Record<OrgDivisionId, string>>;
  allowAutoPromotion?: boolean;
}

export type OrgMemberDuty =
  | 'available'
  | 'in_party'
  | 'on_mission'
  | 'injured'
  | 'captured';

export interface OrgPolicies {
  rations: 'generous' | 'standard' | 'strict';
  conduct: 'merciful' | 'pragmatic' | 'ruthless';
  recruitment: 'open' | 'selective' | 'contract';
}

export interface OrgRecruitCandidate {
  id: string;
  name: string;
  role: string;
  age?: number;
  height?: string;
  personality: string;
  pitch: string;
  recommendedDivision: OrgDivisionId;
  attributes: CharacterAttributes;
  skills: string[];
  traits: string[];
  visibleFlaw: string;
  hireCost: number;
  dailyWage: number;
}

export type OrgOperationKind =
  | 'scavenge'
  | 'recon'
  | 'contract'
  | 'escort'
  | 'raid'
  | 'diplomacy'
  | 'rescue';

export type OrgOperationDifficulty = 'low' | 'medium' | 'high' | 'extreme';

export type OrgOperationOutcomeGrade =
  | 'critical'
  | 'success'
  | 'partial'
  | 'disaster';

export interface OrgOperation {
  id: string;
  title: string;
  kind: OrgOperationKind;
  briefing: string;
  targetLocationName: string;
  targetFactionName?: string;
  difficulty: OrgOperationDifficulty;
  recommendedAttributes: AttributeId[];
  durationHours: number;
  durationTurns: number;
  rewardSummary: string;
  rewardCurrency?: number;
  rewardSupplies?: Partial<BaseSupplies>;
  rewardRenown?: number;
  heatGain: number;
  status: 'available' | 'active' | 'ready_to_claim' | 'completed' | 'failed';
  assignedNpcIds?: string[];
  assignedVehicleId?: string;
  hoursRemaining?: number;
  turnsRemaining?: number;
  startedTurn?: number;
  captiveNpcId?: string;
  outcomeGrade?: OrgOperationOutcomeGrade;
  outcomeRollSummary?: string;
  outcomeLog?: string;
}

export type OrgOutpostSpecialty =
  | 'food'
  | 'fuel'
  | 'materials'
  | 'meds'
  | 'intel'
  | 'income';

export interface OrgOutpost {
  id: string;
  locationId: string;
  locationName: string;
  specialty: OrgOutpostSpecialty;
  dailyYield: number;
  defenseBonus: number;
  garrisonNpcIds: string[];
  establishedTurn: number;
}

export interface OrgHistoryEntry {
  id: string;
  day: number;
  turn: number;
  kind: 'founded' | 'operation' | 'upkeep' | 'recruit' | 'outpost' | 'diplomacy' | 'hierarchy';
  text: string;
}

export interface OrganizationState {
  name: string;
  motto: string;
  archetype: OrganizationArchetype;
  foundedTurn: number;
  renown: number;
  tier: number; // 1 to 10
  morale: number; // 0 to 100
  heat: number; // 0 to 100
  policies: OrgPolicies;
  hierarchy?: OrgHierarchyConfig;
  outposts: OrgOutpost[];
  operations: OrgOperation[];
  recruitPool: OrgRecruitCandidate[];
  lastUpkeepDay: number;
  historyLog: OrgHistoryEntry[];
}

export interface OrgRecruitsResponse {
  candidates: Array<Omit<OrgRecruitCandidate, 'id'>>;
  engineUsed: 'gemini' | 'demo';
}

export interface OrgOperationsResponse {
  operations: Array<
    Omit<
      OrgOperation,
      | 'id'
      | 'status'
      | 'assignedNpcIds'
      | 'assignedVehicleId'
      | 'hoursRemaining'
      | 'turnsRemaining'
      | 'startedTurn'
      | 'outcomeGrade'
      | 'outcomeRollSummary'
      | 'outcomeLog'
    >
  >;
  engineUsed: 'gemini' | 'demo';
}

export interface OrgOperationReportResponse {
  narrativeReport: string;
  squadQuote?: {
    speaker: string;
    text: string;
  };
  canonFact?: string;
  engineUsed: 'gemini' | 'demo';
}


// ---------------------------------------------------------------------------
// MYTHOS 11.0 — Polymorphic Tactical Clash Mode
// ---------------------------------------------------------------------------

export type ClashArchetype = 'combat' | 'chase' | 'social' | 'siege';

export type ClashZone = 'close' | 'mid' | 'far';

export type ClashEnemyIntentKind =
  | 'heavy_attack'
  | 'attack'
  | 'defend'
  | 'flank'
  | 'debuff'
  | 'special'
  | 'pursue'
  | 'pressure';

export type ClashAllyDirective = 'strike' | 'guard' | 'flank' | 'support';

export interface ClashEnemyIntent {
  kind: ClashEnemyIntentKind;
  label: string;
  damage: number;
  damageDice?: string;
  damageType?: DndDamageType;
  saveAbility?: AttributeId;
  saveDc?: number;
  inflictCondition?: DndConditionId;
  target: 'player' | 'ally' | 'barricade' | 'all';
  targetAllyId?: string;
}

export interface ClashEnemy {
  id: string;
  name: string;
  role: string;
  linkedNpcId?: string;
  isBoss?: boolean;
  hp: number;
  maxHp: number;
  ac?: number; // D&D 5.2 Armor Class (10..22)
  cr?: number; // Challenge Rating (0.125, 0.25, 0.5, 1..20)
  xpValue?: number; // Official SRD 5.2 CR XP reward
  attackBonus?: number;
  damageDice?: string;
  damageType?: DndDamageType;
  saveMods?: Partial<Record<AttributeId, number>>;
  resistances?: DndDamageType[];
  conditions?: DndConditionId[];
  channeling?: boolean; // 5.2 Boss channeling/concentration (broken by CON save or Stunned/Prone)
  sappedUntilRound?: number; // Sap mastery imposes Disadvantage on next attack
  vexedUntilRound?: number; // Vex mastery grants player Advantage on next attack
  slowedUntilRound?: number;
  initiative?: number;
  posture: number;
  maxPosture: number;
  staggered?: boolean;
  zone: ClashZone;
  armor: number; // 0 to 6 flat mitigation (legacy)
  weaknesses: string[];
  nextIntent: ClashEnemyIntent;
  statusTags: string[];
}

export type ClashTerrainEffectKind =
  | 'posture_break'
  | 'damage_burst'
  | 'cover_shield'
  | 'escape_boost'
  | 'social_leverage';

export interface ClashTerrainFeature {
  id: string;
  name: string;
  description: string;
  zone: ClashZone;
  attribute: AttributeId;
  effectKind: ClashTerrainEffectKind;
  effectLabel: string;
  usesLeft: number;
}

export interface ClashAllyState {
  npcId: string;
  name: string;
  role: string;
  assistAttribute: AttributeId;
  level: number;
  vigor: number;
  maxVigor: number;
  ac?: number;
  attackBonus?: number;
  damageDice?: string;
  conditions?: DndConditionId[];
  initiative?: number;
  downed?: boolean;
  zone: ClashZone;
  directive: ClashAllyDirective;
  shield: number;
}

export interface ClashLogEntry {
  id: string;
  round: number;
  summary: string;
  tone: 'hero' | 'ally' | 'enemy' | 'terrain' | 'combo' | 'system';
}

export interface TacticalClashState {
  id: string;
  archetype: ClashArchetype;
  title: string;
  stakes: string;
  objective: string;
  round: number;
  status: 'active' | 'victory' | 'escaped' | 'defeat';
  playerZone: ClashZone;
  playerShield: number;
  /** Social duel defense bar (0-100); prevents social duels from triggering crisis_vigor death! */
  playerComposure?: number;
  synergy: number; // 0 to 100 (100 unlocks Party Combo / Solo Surge)
  guildSupportUsed?: boolean;
  bonusItemUsedRound?: number;
  usedArgumentIds?: string[];
  // D&D 5.2 Action Economy & Initiative state
  heroInitiative?: number;
  turnOrder?: Array<{ id: string; name: string; side: 'hero' | 'ally' | 'enemy'; initiative: number }>;
  actionUsed?: boolean;
  bonusActionUsed?: boolean;
  reactionUsed?: boolean;
  movementUsed?: boolean;
  spellSlotUsedThisTurn?: boolean;
  actionSurgeActive?: boolean;
  rageActive?: boolean;
  dodgeActive?: boolean;
  shieldSpellBonusAc?: number; // +5 AC until start of next turn
  preArmedReaction?: 'shield' | 'uncanny_dodge' | 'parry' | null;
  playerConditions?: DndConditionId[];
  selectedTargetId: string;
  enemies: ClashEnemy[];
  allies: ClashAllyState[];
  terrain: ClashTerrainFeature[];
  // Chase clocks (0-100)
  chaseProgress?: number;
  pursuerThreat?: number;
  // Siege clocks
  barricadeHp?: number;
  barricadeMaxHp?: number;
  waveCurrent?: number;
  waveTotal?: number;
  roundLog: ClashLogEntry[];
  startedAtTurn: number;
}

export type ClashManeuverKind =
  | 'primary'
  | 'break_posture'
  | 'reposition'
  | 'defend'
  | 'terrain'
  | 'evidence'
  | 'combo'
  | 'guild_support'
  | 'spell'
  | 'class_feature'
  | 'death_save'
  | 'stabilize'
  | 'freeform';

export interface ClashActionPayload {
  kind: ClashManeuverKind;
  targetEnemyId?: string;
  moveToZone?: ClashZone;
  terrainId?: string;
  evidenceId?: string;
  evidenceLabel?: string;
  spellId?: string;
  spellSlotLevel?: number;
  resourceId?: string;
  isBonusAction?: boolean;
  useSupplyBoost?: boolean;
  attribute?: AttributeId;
  label: string;
}

export interface ClashInitResponse {
  archetype: ClashArchetype;
  title: string;
  stakes: string;
  objective: string;
  playerStartZone: ClashZone;
  enemies: Array<{
    name: string;
    role: string;
    isBoss?: boolean;
    hp: number;
    maxHp: number;
    ac?: number;
    cr?: number;
    attackBonus?: number;
    damageDice?: string;
    damageType?: DndDamageType;
    saveMods?: Partial<Record<AttributeId, number>>;
    resistances?: DndDamageType[];
    posture: number;
    maxPosture: number;
    zone: ClashZone;
    armor: number;
    weaknesses: string[];
    nextIntent: {
      kind: ClashEnemyIntentKind;
      label: string;
      damage: number;
      damageDice?: string;
      damageType?: DndDamageType;
      saveAbility?: AttributeId;
      saveDc?: number;
      inflictCondition?: DndConditionId;
      target: 'player' | 'ally' | 'barricade' | 'all';
      targetAllyName?: string;
    };
  }>;
  terrain: Array<Omit<ClashTerrainFeature, 'id'>>;
  waveTotal?: number;
  engineUsed: 'gemini' | 'demo';
}

export interface SuggestedClashCue {
  archetype: ClashArchetype;
  title: string;
  reason: string;
}
