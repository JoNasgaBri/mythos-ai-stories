import {
  Activity,
  ArrowRightLeft,
  Award,
  Backpack,
  Box,
  Camera,
  Car,
  Check,
  Coins,
  Crown,
  Flame,
  Footprints,
  Fuel,
  Gem,
  Hammer,
  Home,
  Key,
  Layers,
  Minus,
  Package,
  Pencil,
  Plus,
  RotateCcw,
  Ruler,
  Scale,
  Scissors,
  Search,
  Shield,
  ShieldCheck,
  Sparkles,
  Sword,
  Trash2,
  User,
  Users,
  Wand2,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  ALL_EQUIP_SLOTS,
  ATTRIBUTE_KEYS,
  ATTRIBUTE_META,
  defaultBaseSuppliesForTheme,
  defaultNpcAttributes,
  formatModifier,
  getAttributeModifier,
  getEffectiveAttributes,
  getEquippedGearBonuses,
  getSupplyMetaForTheme,
  MAX_LEVEL,
  NATURAL_ATTRIBUTE_CAP,
  RARITY_META,
  SUPPLY_KEYS,
} from '../engine/rpgSystem';
import {
  DND_CLASSES,
  DND_SKILLS,
  DND_WEAPON_MASTERIES,
} from '../data/dnd52Catalog';
import {
  computeArmorClass,
  computeNpcCombatProfile,
  ensureCompanionDndSheet,
  getEffectiveProficiencyBonus,
  getThemedClassLabel,
  getThemedSkillLabel,
  getXpDeltaForRuleset,
  isDndRuleset,
} from '../engine/dnd52Rules';
import {
  compareItemForNpc,
  compareItemWithEquipped,
  computeCarryLoad,
  computeSellPrice,
  getCuratedItemTemplates,
  ITEM_CATEGORY_META,
} from '../engine/itemSystem';
import {
  getBackgroundText,
  getEquipSlotLabel,
  getFeatText,
  getItemCategoryText,
  getMasteryText,
  getRarityLabel,
  getSubclassText,
} from '../i18n/catalogLocalizers';
import { fmtNumberForLang, pickLang } from '../i18n/pure';
import type {
  ArmorCategory,
  AttributeId,
  Campaign,
  CharacterAttributes,
  EquipSlot,
  InventoryItem,
  ItemCategory,
  ItemRarity,
  ItemStorageLocation,
  LanguageId,
  NpcRecord,
  PlayerState,
  SupplyType,
  VehicleRecord,
  WeaponMasteryId,
} from '../types/game';

interface CharacterInventoryModalProps {
  open: boolean;
  campaign: Campaign;
  language: LanguageId;
  initialCharacterId?: string | null;
  isGeneratingPortrait: boolean;
  generatingNpcPortraitId?: string | null;
  onClose: () => void;
  onToggleEquipItem: (itemId: string) => void;
  onMoveItemStorage: (itemId: string, storage: ItemStorageLocation) => void;
  onAutoOrganizeInventory: () => void;
  onAdjustSupply: (supply: SupplyType, delta: number) => void;
  onRefuelVehicle: (vehicleId: string) => void;
  onUpsertVehicle?: (vehicle: VehicleRecord) => void;
  onRemoveVehicle?: (vehicleId: string) => void;
  onConsumeItemNow: (itemId: string) => void;
  onUseItemInScene: (item: InventoryItem) => void;
  onUpsertItem?: (item: InventoryItem) => void;
  onSellItem?: (itemId: string, qty?: number) => void;
  onDropItem?: (itemId: string, all?: boolean) => void;
  onSplitItem?: (itemId: string) => void;
  onUseItemCharge?: (itemId: string) => void;
  onEquipItemToNpc?: (npcId: string, itemId: string) => void;
  onUnequipItemFromNpc?: (npcId: string, gearItemId: string) => void;
  onSpendCompanionAttributePoint?: (npcId: string, attr: AttributeId) => void;
  onAwardCompanionXp?: (npcId: string, amount: number) => void;
  onSyncCompanionLevel?: (npcId: string) => void;
  onSpendAttributePoint: (attr: AttributeId) => void;
  onUpdatePlayerProfile?: (
    patch: Partial<
      Pick<
        PlayerState,
        'name' | 'age' | 'occupation' | 'height' | 'physique' | 'appearance' | 'attributes'
      >
    >,
  ) => void;
  onUpdateNpcProfile?: (npcId: string, patch: Partial<NpcRecord>) => void;
  onGeneratePortrait: () => void;
  onGenerateNpcPortrait?: (npcId: string) => void;
  onOpenRespec?: () => void;
  onOpenNpcRespec?: (npcId: string) => void;
  onOpenLevelUpModal?: () => void;
  onOpenBaseBlueprint: () => void;
  onOpenWorkbench?: () => void;
}

type PackFilter =
  | 'all'
  | 'weapon'
  | 'armor'
  | 'accessory'
  | 'consumable'
  | 'relic'
  | 'clue';
type SortMode = 'equipped' | 'rarity' | 'value' | 'name';
type StorageTab = 'carry' | 'base' | 'supplies';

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

const SLOT_ICON: Record<EquipSlot, typeof Sword> = {
  head: Crown,
  weapon: Sword,
  offhand: ShieldCheck,
  armor: Shield,
  boots: Footprints,
  accessory: Gem,
  ring: Sparkles,
  utility: Wrench,
};

const RARITY_ORDER: Record<ItemRarity, number> = {
  legendary: 5,
  epic: 4,
  rare: 3,
  uncommon: 2,
  common: 1,
};

export function CharacterInventoryModal({
  open,
  campaign,
  language,
  initialCharacterId,
  isGeneratingPortrait,
  generatingNpcPortraitId,
  onClose,
  onToggleEquipItem,
  onMoveItemStorage,
  onAutoOrganizeInventory,
  onAdjustSupply,
  onRefuelVehicle,
  onUpsertVehicle,
  onRemoveVehicle,
  onConsumeItemNow,
  onUseItemInScene,
  onUpsertItem,
  onSellItem,
  onDropItem,
  onSplitItem,
  onUseItemCharge,
  onEquipItemToNpc,
  onUnequipItemFromNpc,
  onSpendCompanionAttributePoint,
  onAwardCompanionXp,
  onSyncCompanionLevel,
  onSpendAttributePoint,
  onUpdatePlayerProfile,
  onUpdateNpcProfile,
  onGeneratePortrait,
  onGenerateNpcPortrait,
  onOpenRespec,
  onOpenNpcRespec,
  onOpenLevelUpModal,
  onOpenBaseBlueprint,
  onOpenWorkbench,
}: CharacterInventoryModalProps) {
  const [activeCharacterId, setActiveCharacterId] = useState<string>('player');
  const [selectedCompanionGearId, setSelectedCompanionGearId] = useState<string | null>(null);
  const [draggingPayload, setDraggingPayload] = useState<{
    source: 'pack' | 'slot';
    itemId: string;
    slot?: EquipSlot;
  } | null>(null);
  const [dragOverSlot, setDragOverSlot] = useState<EquipSlot | 'portrait' | null>(null);
  const [dragOverPack, setDragOverPack] = useState(false);

  const [editingNpcProfile, setEditingNpcProfile] = useState(false);
  const [draftNpcName, setDraftNpcName] = useState('');
  const [draftNpcRole, setDraftNpcRole] = useState('');
  const [draftNpcAge, setDraftNpcAge] = useState('');
  const [draftNpcHeight, setDraftNpcHeight] = useState('');
  const [draftNpcAppearance, setDraftNpcAppearance] = useState('');
  const [draftNpcPersonality, setDraftNpcPersonality] = useState('');

  const [renamingCompanionGearId, setRenamingCompanionGearId] = useState<string | null>(null);
  const [draftGearName, setDraftGearName] = useState('');
  const [draftGearNote, setDraftGearNote] = useState('');

  const [mobileSection, setMobileSection] = useState<'doll' | 'pack' | 'stats'>(
    'pack',
  );
  const [storageTab, setStorageTab] = useState<StorageTab>('carry');
  const [filter, setFilter] = useState<PackFilter>('all');
  const [sortMode, setSortMode] = useState<SortMode>('equipped');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [npcTransferOpen, setNpcTransferOpen] = useState(false);

  // Item Forge / Editor state
  const [forgeOpen, setForgeOpen] = useState(false);
  const [forgeTab, setForgeTab] = useState<'templates' | 'custom'>('templates');
  const [editItemId, setEditItemId] = useState<string | null>(null);
  const [itemDraftName, setItemDraftName] = useState('');
  const [itemDraftCategory, setItemDraftCategory] = useState<ItemCategory>('weapon');
  const [itemDraftSlot, setItemDraftSlot] = useState<EquipSlot | ''>('weapon');
  const [itemDraftRarity, setItemDraftRarity] = useState<ItemRarity>('common');
  const [itemDraftQty, setItemDraftQty] = useState(1);
  const [itemDraftValue, setItemDraftValue] = useState(50);
  const [itemDraftWeight, setItemDraftWeight] = useState(1.5);
  const [itemDraftNote, setItemDraftNote] = useState('');
  const [itemDraftWeaponDice, setItemDraftWeaponDice] = useState('1d8');
  const [itemDraftMastery, setItemDraftMastery] = useState<WeaponMasteryId | ''>('');
  const [itemDraftAtkBonus, setItemDraftAtkBonus] = useState(0);
  const [itemDraftArmorCat, setItemDraftArmorCat] = useState<ArmorCategory>('light');
  const [itemDraftArmorAc, setItemDraftArmorAc] = useState(12);
  const [itemDraftAcBonus, setItemDraftAcBonus] = useState(0);
  const [itemDraftHealDice, setItemDraftHealDice] = useState('2d4+2');
  const [itemDraftTempHpDice, setItemDraftTempHpDice] = useState('');
  const [itemDraftCharges, setItemDraftCharges] = useState(0);
  const [itemDraftAttune, setItemDraftAttune] = useState(false);
  const [itemDraftBonuses, setItemDraftBonuses] = useState<Partial<CharacterAttributes> & { maxVigor?: number }>({});

  // Vehicle Editor state (rename, type, fuel, condition, notes)
  const t = (pt: string, en: string, fr: string) => pickLang(language, pt, en, fr);
  const defaultVehicleKind = t('Veículo / Transporte', 'Vehicle / Transport', 'Véhicule / Transport');
  const [vehicleEditorOpen, setVehicleEditorOpen] = useState(false);
  const [editVehicleId, setEditVehicleId] = useState<string | null>(null);
  const [vehDraftName, setVehDraftName] = useState('');
  const [vehDraftKind, setVehDraftKind] = useState(defaultVehicleKind);
  const [vehDraftFuel, setVehDraftFuel] = useState(80);
  const [vehDraftCondition, setVehDraftCondition] = useState(100);
  const [vehDraftNote, setVehDraftNote] = useState('');

  const openNewVehicleEditor = () => {
    setEditVehicleId(null);
    setVehDraftName('');
    setVehDraftKind(defaultVehicleKind);
    setVehDraftFuel(80);
    setVehDraftCondition(100);
    setVehDraftNote('');
    setVehicleEditorOpen(true);
  };

  const openEditVehicleEditor = (v: VehicleRecord) => {
    setEditVehicleId(v.id);
    setVehDraftName(v.name);
    setVehDraftKind(v.kind || defaultVehicleKind);
    setVehDraftFuel(v.fuel);
    setVehDraftCondition(v.condition);
    setVehDraftNote(v.note ?? '');
    setVehicleEditorOpen(true);
  };

  const saveEditedVehicle = () => {
    if (!vehDraftName.trim() || !onUpsertVehicle) return;
    onUpsertVehicle({
      id:
        editVehicleId ??
        `veh_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: vehDraftName.trim(),
      kind: vehDraftKind.trim() || defaultVehicleKind,
      fuel: Math.max(0, Math.min(100, Math.round(vehDraftFuel))),
      condition: Math.max(0, Math.min(100, Math.round(vehDraftCondition))),
      note: vehDraftNote.trim() || undefined,
    });
    setVehicleEditorOpen(false);
    setEditVehicleId(null);
  };

  const [editingProfile, setEditingProfile] = useState(false);
  const [draftName, setDraftName] = useState(campaign.player.name);
  const [draftAge, setDraftAge] = useState(String(campaign.player.age));
  const [draftHeight, setDraftHeight] = useState(campaign.player.height ?? '');
  const [draftPhysique, setDraftPhysique] = useState(
    campaign.player.physique ?? '',
  );
  const [draftAppearance, setDraftAppearance] = useState(
    campaign.player.appearance ?? '',
  );
  const [draftAttrs, setDraftAttrs] = useState<CharacterAttributes>({
    ...campaign.player.attributes,
  });

  const openForgeForNew = () => {
    setEditItemId(null);
    setForgeTab('templates');
    setItemDraftName('');
    setItemDraftCategory('weapon');
    setItemDraftSlot('weapon');
    setItemDraftRarity('uncommon');
    setItemDraftQty(1);
    setItemDraftValue(80);
    setItemDraftWeight(1.5);
    setItemDraftNote('');
    setItemDraftWeaponDice('1d8');
    setItemDraftMastery('');
    setItemDraftAtkBonus(0);
    setItemDraftArmorCat('medium');
    setItemDraftArmorAc(14);
    setItemDraftAcBonus(0);
    setItemDraftHealDice('2d4+2');
    setItemDraftTempHpDice('');
    setItemDraftCharges(0);
    setItemDraftAttune(false);
    setItemDraftBonuses({});
    setForgeOpen(true);
  };

  const openForgeForEdit = (item: InventoryItem) => {
    setEditItemId(item.id);
    setForgeTab('custom');
    setItemDraftName(item.name);
    setItemDraftCategory(item.category);
    setItemDraftSlot(item.equipSlot ?? '');
    setItemDraftRarity(item.rarity ?? 'common');
    setItemDraftQty(item.quantity);
    setItemDraftValue(item.value ?? ITEM_CATEGORY_META[item.category]?.defaultBaseValue ?? 25);
    setItemDraftWeight(item.weight ?? ITEM_CATEGORY_META[item.category]?.defaultWeight ?? 1);
    setItemDraftNote(item.note ?? '');
    setItemDraftWeaponDice(item.dndStats?.weaponDice ?? '1d8');
    setItemDraftMastery(item.dndStats?.mastery ?? '');
    setItemDraftAtkBonus(item.dndStats?.attackBonus ?? 0);
    setItemDraftArmorCat(item.dndStats?.armorCategory ?? 'medium');
    setItemDraftArmorAc(item.dndStats?.armorBaseAc ?? 14);
    setItemDraftAcBonus(item.dndStats?.acBonus ?? 0);
    setItemDraftHealDice(item.dndStats?.healDice ?? '');
    setItemDraftTempHpDice(item.dndStats?.tempHpGrant ?? '');
    setItemDraftCharges(item.charges ?? 0);
    setItemDraftAttune(Boolean(item.dndStats?.requiresAttunement));
    setItemDraftBonuses({ ...(item.bonuses ?? {}) });
    setForgeOpen(true);
  };

  const saveForgedItem = () => {
    if (!itemDraftName.trim() || !onUpsertItem) return;
    const existing = editItemId
      ? campaign.player.inventory.find((i) => i.id === editItemId)
      : undefined;
    const dndStats: InventoryItem['dndStats'] = {};
    if (itemDraftCategory === 'weapon') {
      dndStats.weaponDice = itemDraftWeaponDice.trim() || '1d8';
      if (itemDraftMastery) dndStats.mastery = itemDraftMastery;
      if (itemDraftAtkBonus !== 0) {
        dndStats.attackBonus = itemDraftAtkBonus;
        dndStats.damageBonus = itemDraftAtkBonus;
      }
    } else if (itemDraftCategory === 'armor') {
      dndStats.armorCategory = itemDraftArmorCat;
      dndStats.armorBaseAc = itemDraftArmorAc;
    } else if (itemDraftCategory === 'shield') {
      dndStats.armorCategory = 'shield';
      dndStats.acBonus = Math.max(1, itemDraftAcBonus || 2);
    } else if (itemDraftCategory === 'consumable') {
      if (itemDraftHealDice.trim()) dndStats.healDice = itemDraftHealDice.trim();
      if (itemDraftTempHpDice.trim()) dndStats.tempHpGrant = itemDraftTempHpDice.trim();
    } else if (itemDraftAcBonus > 0) {
      dndStats.acBonus = itemDraftAcBonus;
    }
    if (itemDraftAttune) dndStats.requiresAttunement = true;

    const cleanBonuses: InventoryItem['bonuses'] = {};
    for (const k of ATTRIBUTE_KEYS) {
      if (itemDraftBonuses[k]) cleanBonuses[k] = itemDraftBonuses[k];
    }
    if (itemDraftBonuses.maxVigor) cleanBonuses.maxVigor = itemDraftBonuses.maxVigor;

    const payload: InventoryItem = {
      ...(existing ?? {}),
      id: existing?.id ?? `forge_${Date.now().toString(36)}`,
      name: itemDraftName.trim(),
      category: itemDraftCategory,
      quantity: Math.max(1, Math.round(itemDraftQty || 1)),
      rarity: itemDraftRarity,
      equipSlot: itemDraftSlot || undefined,
      equipped: existing?.equipped ?? false,
      storage: existing?.storage ?? (storageTab === 'base' ? 'base' : 'carry'),
      value: Math.max(0, Math.round(itemDraftValue || 0)),
      weight: Math.max(0, Number(itemDraftWeight || 0)),
      note: itemDraftNote.trim() || undefined,
      charges: itemDraftCharges > 0 ? itemDraftCharges : undefined,
      maxCharges: itemDraftCharges > 0 ? Math.max(itemDraftCharges, existing?.maxCharges ?? itemDraftCharges) : undefined,
      bonuses: Object.keys(cleanBonuses).length > 0 ? cleanBonuses : undefined,
      dndStats: Object.keys(dndStats).length > 0 ? dndStats : undefined,
    };
    onUpsertItem(payload);
    setSelectedItemId(payload.id);
    setForgeOpen(false);
  };

  const startEditingProfile = () => {
    setDraftName(campaign.player.name);
    setDraftAge(String(campaign.player.age));
    setDraftHeight(campaign.player.height ?? '');
    setDraftPhysique(campaign.player.physique ?? '');
    setDraftAppearance(campaign.player.appearance ?? '');
    setDraftAttrs({ ...campaign.player.attributes });
    setEditingProfile(true);
  };

  const saveProfileEdits = () => {
    onUpdatePlayerProfile?.({
      name: draftName.trim() || campaign.player.name,
      age: Math.max(14, Math.min(120, Math.round(Number(draftAge) || campaign.player.age))),
      height: draftHeight.trim() || undefined,
      physique: draftPhysique.trim() || undefined,
      appearance: draftAppearance.trim() || undefined,
      attributes: draftAttrs,
    });
    setEditingProfile(false);
  };

  const startEditingNpcProfile = (npc: NpcRecord) => {
    setDraftNpcName(npc.name);
    setDraftNpcRole(npc.role);
    setDraftNpcAge(npc.age ? String(npc.age) : '');
    setDraftNpcHeight(npc.height ?? '');
    setDraftNpcAppearance(npc.appearance ?? '');
    setDraftNpcPersonality(npc.personality ?? '');
    setEditingNpcProfile(true);
  };

  const saveNpcProfileEdits = (npc: NpcRecord) => {
    const parsedAge = Number(draftNpcAge);
    onUpdateNpcProfile?.(npc.id, {
      name: draftNpcName.trim() || npc.name,
      role: draftNpcRole.trim() || npc.role,
      age:
        draftNpcAge.trim() && Number.isFinite(parsedAge)
          ? Math.max(12, Math.min(999, Math.round(parsedAge)))
          : undefined,
      height: draftNpcHeight.trim() || undefined,
      appearance: draftNpcAppearance.trim() || undefined,
      personality: draftNpcPersonality.trim() || undefined,
    });
    setEditingNpcProfile(false);
  };

  useEffect(() => {
    if (!open) return;
    const initChar = initialCharacterId || 'player';
    setActiveCharacterId(initChar);
    setSelectedCompanionGearId(null);
    setEditingNpcProfile(false);
    setRenamingCompanionGearId(null);
    if (initChar !== 'player') {
      const firstLoose = campaign.player.inventory.find(
        (i) => (i.storage ?? 'carry') === 'carry' && Boolean(i.equipSlot) && !i.equipped,
      );
      if (firstLoose) setSelectedItemId(firstLoose.id);
    }
  }, [open, initialCharacterId]);

  useEffect(() => {
    setEditingNpcProfile(false);
    setRenamingCompanionGearId(null);
    if (!open || activeCharacterId === 'player') return;
    const cur = campaign.player.inventory.find((i) => i.id === selectedItemId);
    if (!cur || cur.equipped) {
      const firstLoose = campaign.player.inventory.find(
        (i) => (i.storage ?? 'carry') === 'carry' && Boolean(i.equipSlot) && !i.equipped,
      );
      if (firstLoose) setSelectedItemId(firstLoose.id);
    }
  }, [activeCharacterId]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const { player, stronghold } = campaign;
  const isDnd = isDndRuleset(campaign);
  const ruleset = isDnd ? 'dnd5e_2024' : 'mythos_legacy';
  const acInfo = isDnd ? computeArmorClass(player, 0, language) : null;
  const attunedCount = player.inventory.filter(
    (i) => i.equipped && i.dndStats?.requiresAttunement,
  ).length;
  const isEnded =
    campaign.status === 'ended_fallen' || campaign.status === 'ended_victory';
  const effectiveAttrs = getEffectiveAttributes(player);
  const gearBonuses = getEquippedGearBonuses(player.inventory);
  const heroHasPendingPoints = Boolean(
    (isDnd &&
      player.dnd &&
      (player.dnd.pendingSubclassChoice ||
        (player.dnd.pendingAsiOrFeat ?? 0) > 0 ||
        player.dnd.pendingEpicBoon)) ||
      player.attributePoints > 0,
  );
  const supplyMeta = getSupplyMetaForTheme(campaign.world.primaryTheme, language);
  const supplies =
    stronghold?.supplies ?? defaultBaseSuppliesForTheme(campaign.world.primaryTheme);
  const vehicles = stronghold?.vehicles ?? [];

  const carryItems = player.inventory.filter(
    (i) => (i.storage ?? 'carry') === 'carry',
  );
  const baseItems = player.inventory.filter((i) => i.storage === 'base');
  const vehicleItems = player.inventory.filter((i) => i.storage === 'vehicle');

  const activeList =
    storageTab === 'base'
      ? baseItems
      : storageTab === 'carry'
        ? carryItems
        : vehicleItems;

  const trimmedQuery = searchQuery.trim().toLowerCase();
  const filteredItems = activeList
    .filter((item) => {
      if (trimmedQuery) {
        const hay = `${item.name} ${item.note ?? ''}`.toLowerCase();
        if (!hay.includes(trimmedQuery)) return false;
      }
      if (filter === 'all') return true;
      if (filter === 'weapon') return item.category === 'weapon' || item.equipSlot === 'weapon';
      if (filter === 'armor') {
        return (
          item.category === 'armor' ||
          item.category === 'shield' ||
          item.equipSlot === 'armor' ||
          item.equipSlot === 'offhand' ||
          item.equipSlot === 'head' ||
          item.equipSlot === 'boots'
        );
      }
      if (filter === 'accessory') {
        return (
          item.category === 'accessory' ||
          item.equipSlot === 'accessory' ||
          item.equipSlot === 'ring' ||
          item.equipSlot === 'utility'
        );
      }
      if (filter === 'consumable') return item.category === 'consumable';
      if (filter === 'relic') return item.category === 'relic';
      if (filter === 'clue') {
        return item.category === 'clue' || item.category === 'material' || item.category === 'misc' || item.category === 'tool';
      }
      return true;
    })
    .sort((a, b) => {
      if (sortMode === 'equipped') {
        if (Boolean(a.equipped) !== Boolean(b.equipped)) return a.equipped ? -1 : 1;
        return (RARITY_ORDER[b.rarity ?? 'common'] ?? 1) - (RARITY_ORDER[a.rarity ?? 'common'] ?? 1);
      }
      if (sortMode === 'rarity') {
        return (RARITY_ORDER[b.rarity ?? 'common'] ?? 1) - (RARITY_ORDER[a.rarity ?? 'common'] ?? 1);
      }
      if (sortMode === 'value') {
        return (b.value ?? 0) - (a.value ?? 0);
      }
      return a.name.localeCompare(b.name);
    });

  const carryLoad = computeCarryLoad(player);
  const currencyLabel = player.currency?.label ?? t('Ouro', 'Gold', 'Or');
  const livingCompanions = campaign.codex.npcs.filter((n) => n.status === 'alive');
  const partyCompanions = livingCompanions.filter((n) => n.inParty);
  const otherLivingNpcs = livingCompanions.filter((n) => !n.inParty);
  const activeNpc: NpcRecord | null =
    activeCharacterId !== 'player'
      ? livingCompanions.find((n) => n.id === activeCharacterId) ?? null
      : null;
  const activeNpcCombatProf = activeNpc
    ? computeNpcCombatProfile(activeNpc, ruleset, campaign.difficulty)
    : null;
  const templates = getCuratedItemTemplates(campaign.world.primaryTheme);

  const selectedItem =
    player.inventory.find((i) => i.id === selectedItemId) ??
    filteredItems[0] ??
    null;

  const equippedBySlot = (slot: EquipSlot): InventoryItem | undefined =>
    player.inventory.find((i) => i.equipped && i.equipSlot === slot);

  const activeEquippedBySlot = (slot: EquipSlot): InventoryItem | undefined =>
    activeNpc
      ? (activeNpc.equippedItems ?? []).find((i) => i.equipSlot === slot)
      : equippedBySlot(slot);

  const equippedCount = player.inventory.filter((i) => i.equipped).length;
  const xpPct = Math.max(
    0,
    Math.min(100, (player.xp / Math.max(1, player.xpToNextLevel)) * 100),
  );

  const handleDropPackItemOnActiveCharacter = (itemId: string) => {
    if (isEnded) return;
    const draggedItem = player.inventory.find((i) => i.id === itemId);
    if (!draggedItem || !draggedItem.equipSlot) return;
    if (activeNpc && onEquipItemToNpc) {
      onEquipItemToNpc(activeNpc.id, draggedItem.id);
    } else if (!draggedItem.equipped) {
      onToggleEquipItem(draggedItem.id);
    }
  };

  const renderSlotTile = (slot: EquipSlot) => {
    const item = activeEquippedBySlot(slot);
    const SlotIcon = SLOT_ICON[slot];
    const rarity = item ? RARITY_META[item.rarity ?? 'common'] : null;
    const isSelected = Boolean(
      item &&
        (activeNpc ? selectedCompanionGearId === item.id : selectedItem?.id === item.id),
    );
    const isDropHighlight = dragOverSlot === slot;

    return (
      <button
        key={slot}
        type="button"
        draggable={!isEnded && Boolean(item)}
        onDragStart={(e) => {
          if (!item || isEnded) return;
          e.dataTransfer.effectAllowed = 'move';
          e.dataTransfer.setData('text/plain', item.id);
          setDraggingPayload({ source: 'slot', itemId: item.id, slot });
        }}
        onDragEnd={() => {
          setDraggingPayload(null);
          setDragOverSlot(null);
          setDragOverPack(false);
        }}
        onDragOver={(e) => {
          if (isEnded || draggingPayload?.source !== 'pack') return;
          e.preventDefault();
          e.dataTransfer.dropEffect = 'move';
          if (dragOverSlot !== slot) setDragOverSlot(slot);
        }}
        onDragLeave={() => {
          if (dragOverSlot === slot) setDragOverSlot(null);
        }}
        onDrop={(e) => {
          if (isEnded) return;
          e.preventDefault();
          const droppedId =
            draggingPayload?.source === 'pack'
              ? draggingPayload.itemId
              : e.dataTransfer.getData('text/plain');
          setDraggingPayload(null);
          setDragOverSlot(null);
          if (droppedId) handleDropPackItemOnActiveCharacter(droppedId);
        }}
        onClick={() => {
          if (!item) return;
          if (activeNpc) {
            setSelectedCompanionGearId((prev) => (prev === item.id ? null : item.id));
            setRenamingCompanionGearId(null);
          } else {
            setSelectedItemId(item.id);
            setStorageTab((item.storage ?? 'carry') === 'base' ? 'base' : 'carry');
          }
        }}
        title={
          item
            ? `${getEquipSlotLabel(slot, language)}: ${item.name} · ${t('Arraste para a mochila para desequipar', 'Drag to pack to unequip', 'Glisser vers le sac pour retirer')}`
            : `${getEquipSlotLabel(slot, language)} (${t('Vazio · solte um item aqui', 'Empty · drop an item here', 'Vide · déposer un objet ici')})`
        }
        style={{
          borderColor: isDropHighlight || isSelected
            ? 'var(--accent)'
            : item && rarity && item.rarity !== 'common'
              ? rarity.color
              : undefined,
        }}
        className={`group flex flex-col items-center justify-center rounded-2xl border p-2 text-center transition ${
          isDropHighlight
            ? 'bg-[var(--accent-soft)] ring-2 ring-[var(--accent)]'
            : item
              ? 'cursor-grab border-[var(--border-strong)] bg-[var(--bg-elevated)] shadow-sm hover:brightness-110 active:cursor-grabbing'
              : 'border-dashed border-[var(--border-subtle)] bg-[var(--bg-canvas)]/45 opacity-75'
        }`}
      >
        <div
          className="flex h-8 w-8 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
          style={
            item && rarity
              ? { color: rarity.color, backgroundColor: rarity.bg }
              : undefined
          }
        >
          <SlotIcon className="h-4 w-4" />
        </div>
        <span className="mt-1 text-[9px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          {getEquipSlotLabel(slot, language)}
        </span>
        <span className="mt-0.5 line-clamp-1 w-full text-[10px] font-medium text-[var(--text-primary)]">
          {item ? item.name : t('Vazio', 'Empty', 'Vide')}
        </span>
      </button>
    );
  };

  return (
    <div
      className="animate-backdrop-in fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-2.5 backdrop-blur-md sm:p-5"
      onClick={onClose}
      role="dialog"
      aria-label={t('Personagem e Inventário Tático', 'Character & Tactical Inventory', 'Personnage & Inventaire Tactique')}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-modal-spring flex h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-3xl border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-[var(--shadow-elevated)]"
      >
        {/* Top Banner */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2.5 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/60 px-4 py-3 sm:px-5">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-2xl border border-[var(--border-strong)] bg-[var(--accent-soft)] text-[var(--accent)]">
              <Shield className="h-4 w-4" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-display text-sm font-semibold tracking-wide text-[var(--text-primary)] sm:text-base">
                  {activeNpc ? `${activeNpc.name} · ${t('Build & Itens', 'Build & Gear', 'Build & Équipement')}` : player.name}
                </h2>
                <span className="font-mono-tech rounded-md border border-[var(--accent)]/50 bg-[var(--accent-soft)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--accent)]">
                  {t('Nv.', 'Lv.', 'Nv.')}{activeNpc ? (activeNpcCombatProf?.level ?? activeNpc.level ?? 1) : player.level}
                </span>
              </div>
              <p className="text-[11px] text-[var(--text-muted)]">
                {activeNpc
                  ? `${activeNpc.role} · ${(activeNpc.equippedItems ?? []).length} ${t('equipados no aliado', 'equipped on ally', 'équipés sur l’allié')} · ${t(`Mochila compartilhada (${carryItems.length})`, `Shared pack (${carryItems.length})`, `Sac partagé (${carryItems.length})`)}`
                  : `${player.occupation} · ${equippedCount}/${ALL_EQUIP_SLOTS.length} ${t('equipados', 'equipped', 'équipés')} · ${carryItems.length} ${t('mochila', 'pack', 'sac')} · ${baseItems.length} ${t('na base', 'at base', 'à la base')}`}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isDnd &&
            !isEnded &&
            ((activeNpc && onOpenNpcRespec) || (!activeNpc && onOpenRespec)) ? (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  if (activeNpc && onOpenNpcRespec) {
                    onOpenNpcRespec(activeNpc.id);
                  } else {
                    onOpenRespec?.();
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--accent)]/45 bg-[var(--accent-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--accent)] transition hover:brightness-110"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>{t('Respec Oficial', 'Official Respec', 'Respec Officiel')}</span>
              </button>
            ) : null}

            {!activeNpc && heroHasPendingPoints && onOpenLevelUpModal && !isEnded ? (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenLevelUpModal();
                }}
                className="inline-flex items-center gap-1 rounded-xl border border-amber-400/55 bg-amber-500/15 px-2.5 py-1.5 text-xs font-bold text-amber-200 transition hover:brightness-110"
              >
                {t('⚠ Pontos pendentes', '⚠ Pending points', '⚠ Points en attente')}
              </button>
            ) : null}

            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenBaseBlueprint();
              }}
              className="hidden items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-semibold text-[var(--accent)] transition hover:bg-[var(--accent-soft)] sm:inline-flex"
            >
              <Layers className="h-3.5 w-3.5" />
              <span>{t('Planta da Base', 'Base Blueprint', 'Plan de la base')}</span>
            </button>

            {onOpenWorkbench ? (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenWorkbench();
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#fb923c]/45 bg-[#fb923c]/12 px-3 py-1.5 text-xs font-semibold text-[#fb923c] transition hover:bg-[#fb923c]/20"
              >
                <Hammer className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{t('Bancada', 'Workbench', 'Établi')}</span>
              </button>
            ) : null}

            <div className="flex items-center gap-1.5 rounded-xl border border-[#fbbf24]/40 bg-[#fbbf24]/10 px-3 py-1.5 text-xs font-semibold text-[#fbbf24]">
              <Coins className="h-3.5 w-3.5" />
              <span className="font-mono-tech">
                {fmtNumberForLang(player.currency?.amount ?? 0, language)}{' '}
                {currencyLabel}
              </span>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[var(--border-subtle)] p-1.5 text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* BG3 Party Character Switcher Bar */}
        {livingCompanions.length > 0 ? (
          <div className="flex shrink-0 items-center gap-1.5 overflow-x-auto border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/40 px-4 py-2 sm:px-5">
            <span className="shrink-0 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              {t('Grupo:', 'Party:', 'Groupe :')}
            </span>
            <button
              type="button"
              onClick={() => {
                setActiveCharacterId('player');
                setSelectedCompanionGearId(null);
              }}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-2.5 py-1 text-xs font-semibold transition ${
                !activeNpc
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)] shadow-sm'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
              }`}
            >
              <span>★ {player.name}</span>
              <span className="font-mono-tech text-[10px] opacity-80">{t('Nv.', 'Lv.', 'Nv.')}{player.level}</span>
              {heroHasPendingPoints ? (
                <span className="rounded bg-amber-500/25 px-1 text-[9px] font-extrabold text-amber-300">
                  !
                </span>
              ) : null}
            </button>

            {partyCompanions.map((npc) => {
              const isSelected = activeNpc?.id === npc.id;
              const npcLv = computeNpcCombatProfile(npc, ruleset, campaign.difficulty).level;
              const hasNpcPending =
                (npc.attributePoints ?? 0) > 0 ||
                Boolean(npc.dnd?.pendingSubclassChoice) ||
                (npc.dnd?.pendingAsiOrFeat ?? 0) > 0 ||
                Boolean(npc.dnd?.pendingEpicBoon);
              return (
                <button
                  key={npc.id}
                  type="button"
                  onClick={() => {
                    setActiveCharacterId(npc.id);
                    setSelectedCompanionGearId(null);
                  }}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-2.5 py-1 text-xs font-semibold transition ${
                    isSelected
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)] shadow-sm'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <span>{npc.name}</span>
                  <span className="font-mono-tech text-[10px] opacity-80">{t('Nv.', 'Lv.', 'Nv.')}{npcLv}</span>
                  {(npc.attributePoints ?? 0) > 0 ? (
                    <span className="font-mono-tech rounded bg-amber-500/20 px-1 text-[9px] font-bold text-amber-300">
                      +{npc.attributePoints} pts
                    </span>
                  ) : hasNpcPending ? (
                    <span className="rounded bg-amber-500/25 px-1 text-[9px] font-extrabold text-amber-300">
                      !
                    </span>
                  ) : null}
                </button>
              );
            })}

            {otherLivingNpcs.length > 0 ? (
              <>
                <span className="mx-1 h-4 w-px shrink-0 bg-[var(--border-subtle)]" />
                {otherLivingNpcs.map((npc) => {
                  const isSelected = activeNpc?.id === npc.id;
                  const npcLv = computeNpcCombatProfile(npc, ruleset, campaign.difficulty).level;
                  return (
                    <button
                      key={npc.id}
                      type="button"
                      onClick={() => {
                        setActiveCharacterId(npc.id);
                        setSelectedCompanionGearId(null);
                      }}
                      className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-2 py-1 text-[11px] font-medium transition ${
                        isSelected
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                          : 'border-dashed border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <span>{npc.name}</span>
                      <span className="font-mono-tech text-[9px] opacity-75">{t('Nv.', 'Lv.', 'Nv.')}{npcLv}</span>
                    </button>
                  );
                })}
              </>
            ) : null}
          </div>
        ) : null}

        {/* Mobile Section Switcher */}
        <div className="grid shrink-0 grid-cols-3 gap-1 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/40 p-1.5 lg:hidden">
          {(
            [
              { id: 'pack', label: `${t('Estoque', 'Stock', 'Stock')} (${player.inventory.length})` },
              { id: 'doll', label: t('Equipamento', 'Gear', 'Équipement') },
              { id: 'stats', label: t('Atributos', 'Attributes', 'Attributs') },
            ] as const
          ).map((sec) => (
            <button
              key={sec.id}
              type="button"
              onClick={() => setMobileSection(sec.id)}
              className={`rounded-xl py-2 text-xs font-semibold transition ${
                mobileSection === sec.id
                  ? 'border border-[var(--border-strong)] bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              {sec.label}
            </button>
          ))}
        </div>

        {/* Main Split Layout — Independent Scrolling so Inspector NEVER disappears */}
        <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 overflow-hidden p-3.5 sm:p-5 lg:grid-cols-12">
          {/* LEFT COLUMN: Paper Doll + 8 Slots + Attributes (Hero OR Selected Companion) */}
          <div
            className={`min-h-0 space-y-4 overflow-y-auto pr-0.5 lg:col-span-5 ${
              mobileSection === 'pack' ? 'hidden lg:block' : ''
            }`}
          >
            {activeNpc && activeNpcCombatProf ? (
              (() => {
                const npcLevel = activeNpcCombatProf.level;
                const npcXp = activeNpc.xp ?? 0;
                const npcNextXp =
                  activeNpc.xpToNextLevel ?? getXpDeltaForRuleset(npcLevel, ruleset);
                const npcXpPct =
                  npcLevel >= MAX_LEVEL
                    ? 100
                    : Math.max(0, Math.min(100, Math.round((npcXp / Math.max(1, npcNextXp)) * 100)));
                const freePts = activeNpc.attributePoints ?? 0;
                const npcDnd = ensureCompanionDndSheet(activeNpc);
                const npcCls = DND_CLASSES[npcDnd.classId] ?? DND_CLASSES.fighter;
                const npcSub = npcDnd.subclassId ? getSubclassText(npcCls.id, npcDnd.subclassId, language) : null;
                const npcBg = getBackgroundText(npcDnd.backgroundId, language);
                const npcPb = getEffectiveProficiencyBonus(npcLevel, campaign.difficulty);
                const npcHasPending =
                  freePts > 0 ||
                  Boolean(npcDnd.pendingSubclassChoice) ||
                  (npcDnd.pendingAsiOrFeat ?? 0) > 0 ||
                  Boolean(npcDnd.pendingEpicBoon);
                const npcAttrs = activeNpcCombatProf.effectiveAttrs;
                const npcHpCur = activeNpc.vigor ?? activeNpcCombatProf.maxHp;
                const npcHpMax = activeNpc.maxVigor ?? activeNpcCombatProf.maxHp;
                const npcGear = activeNpc.equippedItems ?? [];
                const inspectedGear =
                  npcGear.find((g) => g.id === selectedCompanionGearId) ?? null;

                return (
                  <>
                    {/* Companion Paper Doll */}
                    <div
                      className={`rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/45 p-3.5 ${
                        mobileSection === 'stats' ? 'hidden lg:block' : ''
                      }`}
                    >
                      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-1.5">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent)]">
                          {t('Visual & Equipamento', 'Visual & Gear', 'Apparence & Équipement')} · {activeNpc.name}
                        </span>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-mono-tech inline-flex items-center gap-1 rounded-lg border border-sky-400/45 bg-sky-500/15 px-2 py-0.5 text-[10px] font-bold text-sky-300">
                            <Shield className="h-3 w-3" />
                            {t('CA', 'AC', 'CA')} {activeNpcCombatProf.ac}
                          </span>
                          <span className="font-mono-tech rounded-lg border border-emerald-400/35 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                            +{activeNpcCombatProf.attackBonus} · {activeNpcCombatProf.damageDice}
                          </span>
                          <span className="font-mono-tech rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 text-[10px] text-[var(--text-secondary)]">
                            {t('BP', 'PB', 'BM')} +{activeNpcCombatProf.pb}
                          </span>
                          {onGenerateNpcPortrait && !isEnded ? (
                            <button
                              type="button"
                              disabled={generatingNpcPortraitId === activeNpc.id}
                              onClick={() => onGenerateNpcPortrait(activeNpc.id)}
                              title={t(
                                `Gerar retrato atualizado de ${activeNpc.name} com equipamentos`,
                                `Generate updated portrait of ${activeNpc.name} wearing gear`,
                                `Générer un portrait de ${activeNpc.name} avec équipement`,
                              )}
                              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2 py-0.5 text-[10px] font-semibold text-[var(--accent)] transition hover:bg-[var(--accent-soft)] disabled:opacity-45"
                            >
                              <Camera
                                className={`h-3 w-3 ${generatingNpcPortraitId === activeNpc.id ? 'animate-spin' : ''}`}
                              />
                              <span>
                                {generatingNpcPortraitId === activeNpc.id
                                  ? t('Gerando...', 'Generating...', 'Génération...')
                                  : t('Retrato c/ Gear', 'Portrait w/ Gear', 'Portrait équipé')}
                              </span>
                            </button>
                          ) : null}
                        </div>
                      </div>

                      <div className="mb-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 px-2.5 py-1.5 text-[10px] text-[var(--text-secondary)]">
                        {t(
                          'Arraste um item da mochila para um slot ou para o retrato de',
                          'Drag a pack item onto a slot or portrait for',
                          'Glissez un objet du sac sur un emplacement ou sur le portrait de',
                        )}{' '}
                        <strong className="text-[var(--text-primary)]">{activeNpc.name}</strong>
                        {t(
                          ', dê duplo clique na mochila, ou arraste do slot para remover.',
                          ', double-click in the pack, or drag out of a slot to unequip.',
                          ', double-cliquez dans le sac ou glissez hors d’un emplacement.',
                        )}
                      </div>

                      <div className="grid grid-cols-3 items-stretch gap-2">
                        <div className="flex flex-col justify-between gap-1.5">
                          {renderSlotTile('head')}
                          {renderSlotTile('weapon')}
                          {renderSlotTile('offhand')}
                          {renderSlotTile('utility')}
                        </div>

                        <div
                          onDragOver={(e) => {
                            if (isEnded || draggingPayload?.source !== 'pack') return;
                            e.preventDefault();
                            e.dataTransfer.dropEffect = 'move';
                            if (dragOverSlot !== 'portrait') setDragOverSlot('portrait');
                          }}
                          onDragLeave={() => {
                            if (dragOverSlot === 'portrait') setDragOverSlot(null);
                          }}
                          onDrop={(e) => {
                            if (isEnded) return;
                            e.preventDefault();
                            const droppedId =
                              draggingPayload?.source === 'pack'
                                ? draggingPayload.itemId
                                : e.dataTransfer.getData('text/plain');
                            setDraggingPayload(null);
                            setDragOverSlot(null);
                            if (droppedId) handleDropPackItemOnActiveCharacter(droppedId);
                          }}
                          className={`relative flex min-h-[260px] flex-col overflow-hidden rounded-2xl border bg-gradient-to-b from-[var(--bg-elevated)] via-[var(--bg-surface)] to-[var(--bg-canvas)] shadow-inner transition ${
                            dragOverSlot === 'portrait'
                              ? 'border-[var(--accent)] ring-2 ring-[var(--accent)]'
                              : 'border-[var(--border-strong)]'
                          }`}
                        >
                          <div className="relative flex-1 overflow-hidden">
                            {activeNpc.portraitUrl ? (
                              <img
                                src={activeNpc.portraitUrl}
                                alt={activeNpc.name}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full flex-col items-center justify-center p-2 text-center">
                                <div className="font-display flex h-16 w-16 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--accent-soft)] text-lg font-bold text-[var(--accent)]">
                                  {activeNpc.name.slice(0, 2).toUpperCase()}
                                </div>
                                <span className="mt-2 text-[10px] text-[var(--text-muted)]">
                                  {activeNpc.role}
                                </span>
                              </div>
                            )}
                          </div>
                          <div className="shrink-0 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 px-2.5 py-1.5">
                            <div className="mb-1 flex items-center justify-between gap-1 text-[10px]">
                              <span className="inline-flex items-center gap-1 text-[var(--text-secondary)]">
                                <Activity className="h-2.5 w-2.5 text-[var(--success)]" />
                                {t('PV', 'HP', 'PV')}
                              </span>
                              <span className="font-mono-tech font-semibold text-[var(--text-primary)]">
                                {npcHpCur}/{npcHpMax}
                              </span>
                            </div>
                            <div className="h-1.5 overflow-hidden rounded-full bg-[var(--bg-canvas)]">
                              <div
                                className="h-full rounded-full bg-[var(--success)] transition-all"
                                style={{
                                  width: `${Math.max(0, Math.min(100, (npcHpCur / Math.max(1, npcHpMax)) * 100))}%`,
                                }}
                              />
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-col justify-between gap-1.5">
                          {renderSlotTile('armor')}
                          {renderSlotTile('boots')}
                          {renderSlotTile('accessory')}
                          {renderSlotTile('ring')}
                        </div>
                      </div>

                      {inspectedGear ? (
                        <div className="mt-3 space-y-2 rounded-xl border border-[var(--accent)]/45 bg-[var(--bg-surface)] px-3 py-2.5 text-xs">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="min-w-0">
                              <div className="font-semibold text-[var(--text-primary)]">
                                {inspectedGear.name}
                              </div>
                              <div className="text-[10px] text-[var(--text-muted)]">
                                {getEquipSlotLabel(inspectedGear.equipSlot ?? 'utility', language)}
                                {inspectedGear.note ? ` · ${inspectedGear.note}` : ''}
                              </div>
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              {!isEnded && onUpdateNpcProfile ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (renamingCompanionGearId === inspectedGear.id) {
                                      setRenamingCompanionGearId(null);
                                    } else {
                                      setDraftGearName(inspectedGear.name);
                                      setDraftGearNote(inspectedGear.note ?? '');
                                      setRenamingCompanionGearId(inspectedGear.id);
                                    }
                                  }}
                                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 text-[11px] font-medium text-[var(--text-secondary)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
                                >
                                  <Pencil className="h-3 w-3" />
                                  <span>{t('Renomear', 'Rename', 'Renommer')}</span>
                                </button>
                              ) : null}
                              {!isEnded && onUnequipItemFromNpc ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    onUnequipItemFromNpc(activeNpc.id, inspectedGear.id);
                                    setSelectedCompanionGearId(null);
                                    setRenamingCompanionGearId(null);
                                  }}
                                  className="inline-flex items-center gap-1 rounded-lg border border-rose-400/45 bg-rose-500/12 px-2.5 py-1 text-[11px] font-semibold text-rose-300 transition hover:bg-rose-500/20"
                                >
                                  {t('Desequipar p/ Mochila', 'Unequip to Pack', 'Déséquiper vers le sac')}
                                </button>
                              ) : null}
                            </div>
                          </div>

                          {renamingCompanionGearId === inspectedGear.id && onUpdateNpcProfile ? (
                            <div className="space-y-1.5 border-t border-[var(--border-subtle)] pt-2">
                              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                                <input
                                  type="text"
                                  value={draftGearName}
                                  onChange={(e) => setDraftGearName(e.target.value)}
                                  placeholder={t('Novo nome do item...', 'New item name...', 'Nouveau nom...')}
                                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1 text-[11px] text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                                />
                                <input
                                  type="text"
                                  value={draftGearNote}
                                  onChange={(e) => setDraftGearNote(e.target.value)}
                                  placeholder={t('Descrição / nota opcional...', 'Optional note...', 'Note optionnelle...')}
                                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1 text-[11px] text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                                />
                              </div>
                              <div className="flex justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setRenamingCompanionGearId(null)}
                                  className="rounded-lg border border-[var(--border-subtle)] px-2 py-0.5 text-[10px] text-[var(--text-secondary)]"
                                >
                                  {t('Cancelar', 'Cancel', 'Annuler')}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const nextGear = npcGear.map((g) =>
                                      g.id === inspectedGear.id
                                        ? {
                                            ...g,
                                            name: draftGearName.trim() || g.name,
                                            note: draftGearNote.trim() || undefined,
                                          }
                                        : g,
                                    );
                                    onUpdateNpcProfile(activeNpc.id, { equippedItems: nextGear });
                                    setRenamingCompanionGearId(null);
                                  }}
                                  className="inline-flex items-center gap-1 rounded-lg bg-[var(--accent)] px-2.5 py-0.5 text-[10px] font-bold text-[#111] hover:brightness-110"
                                >
                                  <Check className="h-3 w-3" />
                                  {t('Salvar', 'Save', 'Enregistrer')}
                                </button>
                              </div>
                            </div>
                          ) : null}
                        </div>
                      ) : null}
                    </div>

                    {/* Companion Build, XP, Class/Feats/Skills & Unified Respec */}
                    <div
                      className={`rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5 ${
                        mobileSection === 'doll' ? 'hidden lg:block' : ''
                      }`}
                    >
                      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--accent)]">
                          <Award className="h-3.5 w-3.5" />
                          {t('Build & Biometria', 'Build & Biometrics', 'Build & Biométrie')} · {activeNpc.name}
                        </span>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-mono-tech text-[10px] text-[var(--text-secondary)]">
                            {npcLevel >= MAX_LEVEL ? 'MAX' : `${npcXp}/${npcNextXp} XP`}
                          </span>
                          {onUpdateNpcProfile && !isEnded ? (
                            <button
                              type="button"
                              onClick={() =>
                                editingNpcProfile
                                  ? setEditingNpcProfile(false)
                                  : startEditingNpcProfile(activeNpc)
                              }
                              className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[10px] font-semibold transition ${
                                editingNpcProfile
                                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)]'
                              }`}
                            >
                              <Pencil className="h-2.5 w-2.5" />
                              {editingNpcProfile
                                ? t('Fechar', 'Close', 'Fermer')
                                : t('Editar', 'Edit', 'Modifier')}
                            </button>
                          ) : null}
                          {isDnd && !isEnded && onOpenNpcRespec ? (
                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                onOpenNpcRespec(activeNpc.id);
                              }}
                              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2 py-0.5 text-[10px] font-semibold text-[var(--accent)] transition hover:border-[var(--accent)]"
                            >
                              <RotateCcw className="h-2.5 w-2.5" />
                              {t('Respec Oficial', 'Official Respec', 'Respec Officiel')}
                            </button>
                          ) : null}
                        </div>
                      </div>

                      <div className="mb-2.5 h-1.5 overflow-hidden rounded-full bg-[var(--bg-canvas)]">
                        <div
                          className="h-full rounded-full bg-[var(--accent)] transition-all"
                          style={{ width: `${npcXpPct}%` }}
                        />
                      </div>

                      {editingNpcProfile ? (
                        <div className="animate-tab-fade mb-3 space-y-2.5 rounded-xl border border-[var(--accent)]/40 bg-[var(--bg-surface)] p-3 text-xs">
                          <div className="grid grid-cols-2 gap-2">
                            <label className="block">
                              <span className="text-[10px] text-[var(--text-muted)]">
                                {t('Nome do Companheiro', 'Companion Name', 'Nom du compagnon')}
                              </span>
                              <input
                                type="text"
                                value={draftNpcName}
                                onChange={(e) => setDraftNpcName(e.target.value)}
                                className="mt-0.5 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                              />
                            </label>
                            <label className="block">
                              <span className="text-[10px] text-[var(--text-muted)]">
                                {t('Papel / Ocupação', 'Role / Occupation', 'Rôle / Occupation')}
                              </span>
                              <input
                                type="text"
                                value={draftNpcRole}
                                onChange={(e) => setDraftNpcRole(e.target.value)}
                                className="mt-0.5 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                              />
                            </label>
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            <label className="block">
                              <span className="text-[10px] text-[var(--text-muted)]">
                                {t('Idade', 'Age', 'Âge')}
                              </span>
                              <input
                                type="number"
                                min={12}
                                max={999}
                                value={draftNpcAge}
                                onChange={(e) => setDraftNpcAge(e.target.value)}
                                placeholder={t('Ex.: 26', 'e.g. 26', 'Ex. : 26')}
                                className="mt-0.5 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                              />
                            </label>
                            <label className="block">
                              <span className="text-[10px] text-[var(--text-muted)]">
                                {t('Altura (ex.: 1,72m)', 'Height (e.g. 1.72m)', 'Taille (ex. : 1,72m)')}
                              </span>
                              <input
                                type="text"
                                value={draftNpcHeight}
                                onChange={(e) => setDraftNpcHeight(e.target.value)}
                                placeholder={t('1,72m', '1.72m', '1,72m')}
                                className="mt-0.5 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                              />
                            </label>
                          </div>

                          <label className="block">
                            <span className="text-[10px] text-[var(--text-muted)]">
                              {t('Aparência / Detalhes Físicos (Opcional)', 'Appearance / Physical Details (Optional)', 'Apparence / Détails physiques')}
                            </span>
                            <input
                              type="text"
                              value={draftNpcAppearance}
                              onChange={(e) => setDraftNpcAppearance(e.target.value)}
                              className="mt-0.5 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                            />
                          </label>

                          <label className="block">
                            <span className="text-[10px] text-[var(--text-muted)]">
                              {t('Personalidade (Opcional)', 'Personality (Optional)', 'Personnalité')}
                            </span>
                            <input
                              type="text"
                              value={draftNpcPersonality}
                              onChange={(e) => setDraftNpcPersonality(e.target.value)}
                              className="mt-0.5 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                            />
                          </label>

                          <div className="flex justify-end gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => setEditingNpcProfile(false)}
                              className="rounded-lg border border-[var(--border-subtle)] px-2.5 py-1 text-[11px] text-[var(--text-secondary)]"
                            >
                              {t('Cancelar', 'Cancel', 'Annuler')}
                            </button>
                            <button
                              type="button"
                              onClick={() => saveNpcProfileEdits(activeNpc)}
                              className="inline-flex items-center gap-1 rounded-lg bg-[var(--accent)] px-3 py-1 text-[11px] font-semibold text-[#111] hover:brightness-110"
                            >
                              <Check className="h-3 w-3" />
                              {t('Salvar Ficha', 'Save Sheet', 'Enregistrer')}
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="mb-2.5 flex flex-wrap items-center gap-1.5 text-[10px] text-[var(--text-secondary)]">
                          <span className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5">
                            <Ruler className="h-2.5 w-2.5 text-[var(--accent)]" />
                            {activeNpc.height
                              ? `${t('Altura:', 'Height:', 'Taille :')} ${activeNpc.height}`
                              : t('Altura não definida', 'Height not set', 'Taille non définie')}
                          </span>
                          <span className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5">
                            {activeNpc.role}
                            {activeNpc.age ? ` · ${activeNpc.age}` : ''}
                          </span>
                        </div>
                      )}

                      {isDnd ? (
                        <div className="mb-2.5 flex flex-wrap gap-1.5 text-[10px]">
                          <span className="rounded-md border border-[var(--accent)]/35 bg-[var(--accent-soft)] px-2 py-0.5 font-semibold text-[var(--accent)]">
                            {getThemedClassLabel(npcCls.id, campaign.world.primaryTheme, false, false, language)} d{npcCls.hitDie}
                          </span>
                          {npcSub ? (
                            <span className="rounded-md border border-violet-400/35 bg-violet-500/12 px-2 py-0.5 font-semibold text-violet-300">
                              {npcSub.label}
                            </span>
                          ) : null}
                          <span className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 text-[var(--text-secondary)]">
                            {npcBg.label}
                          </span>
                        </div>
                      ) : null}

                      {npcHasPending && !isEnded ? (
                        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-400/55 bg-amber-500/15 px-3 py-1.5 text-[11px] font-bold text-amber-200">
                          <span>
                            ⚠ {freePts > 0
                              ? t(`Pontos ASI disponíveis (+${freePts})`, `Available ASI points (+${freePts})`, `Points ASI disponibles (+${freePts})`)
                              : t('Evolução/Marcos pendentes', 'Pending Level/Milestones', 'Évolution/Jalon en attente')}
                          </span>
                          {isDnd && onOpenNpcRespec ? (
                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                onOpenNpcRespec(activeNpc.id);
                              }}
                              className="rounded-md bg-amber-400 px-2 py-0.5 text-[10px] font-bold text-black hover:brightness-110"
                            >
                              {t('Abrir Respec', 'Open Respec', 'Ouvrir Respec')}
                            </button>
                          ) : null}
                        </div>
                      ) : (
                        <div className="mb-2.5 flex items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-[10px] font-semibold text-emerald-300">
                          <span>{t('✓ Build completa · 0 pts pendentes', '✓ Build complete · 0 pts remaining', '✓ Build complète · 0 pt en attente')}</span>
                          <span className="font-mono-tech">{t('Nv.', 'Lv.', 'Nv.')}{npcLevel}</span>
                        </div>
                      )}

                      <div className="mb-2.5 grid grid-cols-3 gap-2">
                        {ATTRIBUTE_KEYS.map((key) => {
                          const meta = ATTRIBUTE_META[key];
                          const baseScore =
                            (activeNpc.attributes ??
                              defaultNpcAttributes(activeNpc.assistAttribute ?? 'wis'))[key] ?? 10;
                          const val = npcAttrs[key] ?? baseScore;
                          const mod = getAttributeModifier(val);
                          const saveProf = Boolean(
                            isDnd && npcDnd.savingThrowProficiencies.includes(key),
                          );
                          const saveMod = mod + (saveProf ? npcPb : 0);
                          const canSpend =
                            freePts > 0 &&
                            baseScore < NATURAL_ATTRIBUTE_CAP &&
                            !isEnded &&
                            Boolean(onSpendCompanionAttributePoint);
                          return (
                            <div
                              key={key}
                              className={`flex flex-col items-center rounded-xl border px-2 py-2 text-center ${
                                canSpend
                                  ? 'border-[var(--accent)]/60 bg-[var(--accent-soft)]/35'
                                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]'
                              }`}
                            >
                              <span className="text-[10px] font-bold text-[var(--text-muted)]">
                                {meta.short[language]}
                              </span>
                              <span className="font-display text-base font-bold text-[var(--text-primary)]">
                                {formatModifier(mod)}
                              </span>
                              <span className="font-mono-tech text-[10px] text-[var(--text-secondary)]">
                                {val}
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
                                  <span>{t('Salv', 'Save', 'JdS')} {formatModifier(saveMod)}</span>
                                </span>
                              ) : null}
                              {canSpend ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onSpendCompanionAttributePoint?.(activeNpc.id, key)
                                  }
                                  className="mt-1 w-full rounded-md bg-[var(--accent)] py-0.5 text-[10px] font-bold text-[#111] hover:brightness-110"
                                >
                                  +1
                                </button>
                              ) : null}
                            </div>
                          );
                        })}
                      </div>

                      {isDnd ? (
                        <div className="mb-2.5 space-y-2 border-t border-[var(--border-subtle)] pt-2 text-[10px]">
                          {npcDnd.featIds.length > 0 ? (
                            <div className="flex flex-wrap items-center gap-1">
                              <span className="font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                                {t('Talentos:', 'Feats:', 'Dons :')}
                              </span>
                              {npcDnd.featIds.map((fid) => (
                                <span
                                  key={fid}
                                  className="rounded-md border border-amber-400/35 bg-amber-500/12 px-1.5 py-0.5 font-semibold text-amber-200"
                                >
                                  {getFeatText(fid, language).label}
                                </span>
                              ))}
                            </div>
                          ) : null}
                          {npcDnd.skillProficiencies.length > 0 ? (
                            <div className="flex flex-wrap items-center gap-1">
                              <span className="font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                                {t('Perícias:', 'Skills:', 'Compétences :')}
                              </span>
                              {npcDnd.skillProficiencies.map((sk) => (
                                <span
                                  key={sk}
                                  className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1.5 py-0.5 text-[var(--text-secondary)]"
                                >
                                  {DND_SKILLS[sk]
                                    ? getThemedSkillLabel(sk, campaign.world.primaryTheme, false, false, language)
                                    : sk}
                                </span>
                              ))}
                            </div>
                          ) : null}
                        </div>
                      ) : null}

                      {!isEnded ? (
                        <div className="flex flex-wrap items-center gap-1.5 border-t border-[var(--border-subtle)] pt-2.5 text-[11px]">
                          {onAwardCompanionXp && npcLevel < MAX_LEVEL ? (
                            <button
                              type="button"
                              onClick={() => onAwardCompanionXp(activeNpc.id, 150)}
                              className="rounded-lg border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-2.5 py-1 font-semibold text-[var(--accent)] hover:brightness-110"
                            >
                              {t('+150 XP Treino', '+150 XP Training', '+150 XP Entraînement')}
                            </button>
                          ) : null}
                          {onSyncCompanionLevel && npcLevel < player.level ? (
                            <button
                              type="button"
                              onClick={() => onSyncCompanionLevel(activeNpc.id)}
                              className="rounded-lg border border-sky-400/40 bg-sky-500/12 px-2.5 py-1 font-semibold text-sky-300 hover:brightness-110"
                            >
                              {t(`Sincronizar Nv.${player.level}`, `Sync Lv.${player.level}`, `Synchroniser Nv.${player.level}`)}
                            </button>
                          ) : null}
                        </div>
                      ) : null}
                    </div>
                  </>
                );
              })()
            ) : (
              <>
            {/* Paper Doll */}
            <div
              className={`rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/45 p-3.5 ${
                mobileSection === 'stats' ? 'hidden lg:block' : ''
              }`}
            >
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent)]">
                  {t('Visual & Equipamento', 'Visual & Gear', 'Apparence & Équipement')}
                </span>
                <div className="flex items-center gap-1.5">
                  {acInfo ? (
                    <span
                      title={acInfo.formula}
                      className="font-mono-tech inline-flex items-center gap-1 rounded-lg border border-sky-400/45 bg-sky-500/15 px-2 py-0.5 text-[10px] font-bold text-sky-300"
                    >
                      <Shield className="h-3 w-3" />
                      {t('CA', 'AC', 'CA')} {acInfo.ac}
                    </span>
                  ) : null}
                  {isDnd ? (
                    <span
                      title={t(
                        'Itens mágicos sintonizados (máximo 3 pelas regras oficiais de D&D 5.2)',
                        'Attuned magic items (max 3 under official D&D 5.2 rules)',
                        'Objets magiques harmonisés (max 3 selon D&D 5.2)',
                      )}
                      className="font-mono-tech rounded-lg border border-violet-400/35 bg-violet-500/12 px-2 py-0.5 text-[10px] font-semibold text-violet-300"
                    >
                      {t('Sintonia', 'Attuned', 'Harmon.')} {attunedCount}/3
                    </span>
                  ) : null}
                  <button
                    type="button"
                    disabled={isGeneratingPortrait || isEnded}
                    onClick={onGeneratePortrait}
                    title={t(
                      'Gera retrato atualizado considerando seus itens equipados',
                      'Generate updated portrait wearing your equipped gear',
                      'Générer un portrait mis à jour avec votre équipement',
                    )}
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-1 text-[10px] font-semibold text-[var(--accent)] transition hover:bg-[var(--accent-soft)] disabled:opacity-45"
                  >
                    <Camera
                      className={`h-3 w-3 ${isGeneratingPortrait ? 'animate-spin' : ''}`}
                    />
                    <span>
                      {isGeneratingPortrait
                        ? t('Gerando...', 'Generating...', 'Génération...')
                        : t('Retrato c/ Gear', 'Portrait w/ Gear', 'Portrait équipé')}
                    </span>
                  </button>
                </div>
              </div>

              {acInfo ? (
                <div className="mb-2.5 space-y-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 px-2.5 py-1.5 text-[10px] text-[var(--text-secondary)]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate">{acInfo.formula}</span>
                  </div>
                  {(acInfo.stealthDisadvantage || acInfo.nonProficientArmor || acInfo.lacksStrReq) ? (
                    <div className="flex flex-wrap gap-1 pt-0.5">
                      {acInfo.stealthDisadvantage ? (
                        <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[9px] font-semibold text-amber-300">
                          {t('Desvantagem em Furtividade', 'Stealth Disadvantage', 'Désavantage en Discrétion')}
                        </span>
                      ) : null}
                      {acInfo.lacksStrReq ? (
                        <span className="rounded bg-rose-500/15 px-1.5 py-0.5 text-[9px] font-semibold text-rose-300">
                          {t('FOR insuficiente (−3m deslocamento)', 'Insufficient STR (−10 ft speed)', 'FOR insuffisante (−3m vitesse)')}
                        </span>
                      ) : null}
                      {acInfo.nonProficientArmor ? (
                        <span className="rounded bg-rose-500/20 px-1.5 py-0.5 text-[9px] font-semibold text-rose-300">
                          {t(
                            'Sem proficiência na armadura (Desv. FOR/DES, sem magias)',
                            'Not proficient in armor (STR/DEX Disadv., no spells)',
                            'Armure non maîtrisée (Désav. FOR/DEX, pas de sorts)',
                          )}
                        </span>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              ) : null}

              {/* Carry Load / Encumbrance Meter */}
              <div className="mb-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/75 px-2.5 py-1.5 text-[10px]">
                <div className="mb-1 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 font-semibold text-[var(--text-secondary)]">
                    <Scale className="h-3 w-3 text-[var(--accent)]" />
                    {t('Carga na Mochila', 'Pack Carry Load', 'Charge du sac')}
                  </span>
                  <span
                    className={`font-mono-tech font-bold ${
                      carryLoad.encumbered ? 'text-[var(--warning)]' : 'text-[var(--text-primary)]'
                    }`}
                  >
                    {carryLoad.currentKg} / {carryLoad.maxKg} kg
                    {carryLoad.encumbered ? t(' (Sobrecarregado)', ' (Encumbered)', ' (Surchargé)') : ''}
                  </span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-[var(--bg-canvas)]">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${carryLoad.pct}%`,
                      backgroundColor: carryLoad.encumbered ? '#f59e0b' : 'var(--accent)',
                    }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 items-stretch gap-2">
                <div className="flex flex-col justify-between gap-1.5">
                  {renderSlotTile('head')}
                  {renderSlotTile('weapon')}
                  {renderSlotTile('offhand')}
                  {renderSlotTile('utility')}
                </div>

                {/* Center Character Portrait with clean PV footer */}
                <div
                  onDragOver={(e) => {
                    if (isEnded || draggingPayload?.source !== 'pack') return;
                    e.preventDefault();
                    e.dataTransfer.dropEffect = 'move';
                    if (dragOverSlot !== 'portrait') setDragOverSlot('portrait');
                  }}
                  onDragLeave={() => {
                    if (dragOverSlot === 'portrait') setDragOverSlot(null);
                  }}
                  onDrop={(e) => {
                    if (isEnded) return;
                    e.preventDefault();
                    const droppedId =
                      draggingPayload?.source === 'pack'
                        ? draggingPayload.itemId
                        : e.dataTransfer.getData('text/plain');
                    setDraggingPayload(null);
                    setDragOverSlot(null);
                    if (droppedId) handleDropPackItemOnActiveCharacter(droppedId);
                  }}
                  className={`relative flex min-h-[260px] flex-col overflow-hidden rounded-2xl border bg-gradient-to-b from-[var(--bg-elevated)] via-[var(--bg-surface)] to-[var(--bg-canvas)] shadow-inner transition ${
                    dragOverSlot === 'portrait'
                      ? 'border-[var(--accent)] ring-2 ring-[var(--accent)]'
                      : 'border-[var(--border-strong)]'
                  }`}
                >
                  <div className="relative flex-1 overflow-hidden">
                    {player.portraitUrl ? (
                      <img
                        src={player.portraitUrl}
                        alt={player.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full flex-col items-center justify-center p-2 text-center">
                        <div className="flex h-16 w-16 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--accent-soft)] text-[var(--accent)]">
                          <User className="h-8 w-8" />
                        </div>
                        <span className="mt-2 text-[10px] text-[var(--text-muted)]">
                          {t('Sem retrato', 'No portrait', 'Sans portrait')}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Clean non-overlapping PV/Vigor footer */}
                  <div className="shrink-0 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 px-2.5 py-1.5">
                    <div className="mb-1 flex items-center justify-between gap-1 text-[10px]">
                      <span className="inline-flex items-center gap-1 text-[var(--text-secondary)]">
                        <Activity className="h-2.5 w-2.5 text-[var(--success)]" />
                        {isDnd ? t('PV', 'HP', 'PV') : 'HP'}
                      </span>
                      <span className="font-mono-tech font-semibold text-[var(--text-primary)]">
                        {player.vigor}/{player.maxVigor}
                        {isDnd && (player.dnd?.tempHp ?? 0) > 0 ? (
                          <span className="ml-1 text-cyan-300">+{player.dnd!.tempHp}</span>
                        ) : null}
                      </span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-[var(--bg-canvas)]">
                      <div
                        className="h-full rounded-full bg-[var(--success)] transition-all"
                        style={{
                          width: `${Math.max(0, Math.min(100, (player.vigor / Math.max(1, player.maxVigor)) * 100))}%`,
                        }}
                      />
                    </div>
                  </div>
                </div>

                <div className="flex flex-col justify-between gap-1.5">
                  {renderSlotTile('armor')}
                  {renderSlotTile('boots')}
                  {renderSlotTile('accessory')}
                  {renderSlotTile('ring')}
                </div>
              </div>
            </div>

            {/* Attributes + XP */}
            <div
              className={`rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5 ${
                mobileSection === 'doll' ? 'hidden lg:block' : ''
              }`}
            >
              <div className="mb-2 flex items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--accent)]">
                  <Award className="h-3.5 w-3.5" />
                  {t('Atributos & Biometria', 'Attributes & Biometrics', 'Attributs & Biométrie')}
                </span>
                <div className="flex items-center gap-2">
                  <span className="font-mono-tech text-[10px] text-[var(--text-secondary)]">
                    {player.xp}/{player.xpToNextLevel} XP
                  </span>
                  {onUpdatePlayerProfile && !isEnded ? (
                    <button
                      type="button"
                      onClick={() =>
                        editingProfile ? setEditingProfile(false) : startEditingProfile()
                      }
                      className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[10px] font-semibold transition ${
                        editingProfile
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)]'
                      }`}
                    >
                      <Pencil className="h-2.5 w-2.5" />
                      {editingProfile ? t('Fechar', 'Close', 'Fermer') : t('Editar', 'Edit', 'Modifier')}
                    </button>
                  ) : null}
                </div>
              </div>
              <div className="mb-2.5 h-1.5 overflow-hidden rounded-full bg-[var(--bg-canvas)]">
                <div
                  className="h-full rounded-full bg-[var(--accent)]"
                  style={{ width: `${xpPct}%` }}
                />
              </div>

              {/* Biometrics Summary Strip */}
              {!editingProfile ? (
                <div className="mb-3 flex flex-wrap items-center gap-1.5 text-[10px] text-[var(--text-secondary)]">
                  <span className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5">
                    <Ruler className="h-2.5 w-2.5 text-[var(--accent)]" />
                    {player.height ? `${t('Altura:', 'Height:', 'Taille :')} ${player.height}` : t('Altura não definida', 'Height not set', 'Taille non définie')}
                  </span>
                  <span className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5">
                    {player.physique ? `${t('Porte:', 'Build:', 'Stature :')} ${player.physique}` : t('Porte não definido', 'Build not set', 'Stature non définie')}
                  </span>
                </div>
              ) : (
                <div className="animate-tab-fade mb-3 space-y-2.5 rounded-xl border border-[var(--accent)]/40 bg-[var(--bg-surface)] p-3 text-xs">
                  <div className="grid grid-cols-2 gap-2">
                    <label className="block">
                      <span className="text-[10px] text-[var(--text-muted)]">{t('Nome', 'Name', 'Nom')}</span>
                      <input
                        type="text"
                        value={draftName}
                        onChange={(e) => setDraftName(e.target.value)}
                        className="mt-0.5 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                      />
                    </label>
                    <label className="block">
                      <span className="text-[10px] text-[var(--text-muted)]">{t('Idade', 'Age', 'Âge')}</span>
                      <input
                        type="number"
                        min={14}
                        max={120}
                        value={draftAge}
                        onChange={(e) => setDraftAge(e.target.value)}
                        className="mt-0.5 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <label className="block">
                      <span className="text-[10px] text-[var(--text-muted)]">{t('Altura (ex.: 1,70m)', 'Height (e.g. 5ft 7in / 1.70m)', 'Taille (ex. : 1,70m)')}</span>
                      <input
                        type="text"
                        value={draftHeight}
                        onChange={(e) => setDraftHeight(e.target.value)}
                        placeholder={t('1,70m', '1.70m', '1,70m')}
                        className="mt-0.5 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                      />
                    </label>
                    <label className="block">
                      <span className="text-[10px] text-[var(--text-muted)]">{t('Porte Físico', 'Physique / Build', 'Stature')}</span>
                      <input
                        type="text"
                        value={draftPhysique}
                        onChange={(e) => setDraftPhysique(e.target.value)}
                        placeholder={t('Comum / Não atlético', 'Average / Non-athletic', 'Ordinaire / Non athlétique')}
                        className="mt-0.5 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                      />
                    </label>
                  </div>

                  <div className="flex flex-wrap gap-1">
                    {[
                      t('Franzino', 'Slim', 'Mince'),
                      t('Comum / Não atlético', 'Average / Non-athletic', 'Ordinaire / Non athlétique'),
                      t('Médio', 'Medium', 'Moyen'),
                      t('Atlético', 'Athletic', 'Athlétique'),
                      t('Robusto', 'Stout / Heavy', 'Robuste'),
                    ].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setDraftPhysique(preset)}
                        className={`rounded-md border px-1.5 py-0.5 text-[9px] transition ${
                          draftPhysique === preset
                            ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>

                  <label className="block">
                    <span className="text-[10px] text-[var(--text-muted)]">
                      {t('Aparência / Detalhes Físicos (Opcional)', 'Appearance / Physical Details (Optional)', 'Apparence / Détails physiques (Optionnel)')}
                    </span>
                    <input
                      type="text"
                      value={draftAppearance}
                      onChange={(e) => setDraftAppearance(e.target.value)}
                      placeholder={t(
                        'Ex.: 1,70m, corpo comum não atlético, cabelo escuro...',
                        'e.g., 1.70m, ordinary non-athletic build, dark hair...',
                        'Ex. : 1,70m, stature ordinaire non athlétique, cheveux sombres...',
                      )}
                      className="mt-0.5 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                    />
                  </label>

                  <div>
                    <div className="mb-1 text-[10px] font-semibold text-[var(--text-muted)]">
                      {t('Recalibrar Atributos Base (6–20)', 'Recalibrate Base Attributes (6–20)', 'Recalibrer les attributs de base (6–20)')}
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {ATTRIBUTE_KEYS.map((key) => (
                        <div
                          key={key}
                          className="flex items-center justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-1.5 py-1"
                        >
                          <span className="text-[10px] font-bold text-[var(--text-muted)]">
                            {ATTRIBUTE_META[key].short[language]}
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() =>
                                setDraftAttrs((prev) => ({
                                  ...prev,
                                  [key]: Math.max(6, (prev[key] ?? 10) - 1),
                                }))
                              }
                              className="flex h-4 w-4 items-center justify-center rounded bg-[var(--bg-elevated)] text-[10px] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                            >
                              -
                            </button>
                            <span className="font-mono-tech w-5 text-center text-[11px] font-bold text-[var(--text-primary)]">
                              {draftAttrs[key]}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setDraftAttrs((prev) => ({
                                  ...prev,
                                  [key]: Math.min(20, (prev[key] ?? 10) + 1),
                                }))
                              }
                              className="flex h-4 w-4 items-center justify-center rounded bg-[var(--bg-elevated)] text-[10px] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                            >
                              +
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setEditingProfile(false)}
                      className="rounded-lg border border-[var(--border-subtle)] px-2.5 py-1 text-[11px] text-[var(--text-secondary)]"
                    >
                      {t('Cancelar', 'Cancel', 'Annuler')}
                    </button>
                    <button
                      type="button"
                      onClick={saveProfileEdits}
                      className="inline-flex items-center gap-1 rounded-lg bg-[var(--accent)] px-3 py-1 text-[11px] font-semibold text-[#111] hover:brightness-110"
                    >
                      <Check className="h-3 w-3" />
                      {t('Salvar Ficha', 'Save Sheet', 'Enregistrer')}
                    </button>
                  </div>
                </div>
              )}

              {heroHasPendingPoints && !isEnded ? (
                <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-400/55 bg-amber-500/15 px-3 py-1.5 text-[11px] font-bold text-amber-200">
                  <span>
                    {player.attributePoints > 0
                      ? t(`Pontos livres para distribuir (+${player.attributePoints})`, `Free points to spend (+${player.attributePoints})`, `Points libres à répartir (+${player.attributePoints})`)
                      : t('⚠ Pontos/Marcos D&D 5.2 pendentes', '⚠ Pending D&D 5.2 Points/Milestones', '⚠ Points/Jalons D&D 5.2 en attente')}
                  </span>
                  {onOpenLevelUpModal && (player.dnd?.pendingAsiOrFeat ?? 0) > 0 ? (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenLevelUpModal();
                      }}
                      className="rounded-md bg-amber-400 px-2 py-0.5 text-[10px] font-bold text-black hover:brightness-110"
                    >
                      {t('Distribuir', 'Allocate', 'Répartir')}
                    </button>
                  ) : null}
                </div>
              ) : (
                <div className="mb-2.5 flex items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-[10px] font-semibold text-emerald-300">
                  <span>{t('✓ Build completa · 0 pts sobrando', '✓ Build complete · 0 pts remaining', '✓ Build complète · 0 pt restant')}</span>
                  <span className="font-mono-tech">{t('Nv.', 'Lv.', 'Nv.')}{player.level}</span>
                </div>
              )}

              <div className="grid grid-cols-3 gap-2">
                {ATTRIBUTE_KEYS.map((key) => {
                  const meta = ATTRIBUTE_META[key];
                  const baseVal = player.attributes[key] ?? 10;
                  const effVal = effectiveAttrs[key];
                  const mod = getAttributeModifier(effVal);
                  const gearAdd = gearBonuses[key] ?? 0;
                  const canSpend =
                    player.attributePoints > 0 && baseVal < 20 && !isEnded;

                  return (
                    <div
                      key={key}
                      title={`${meta.full[language]}: ${meta.hint[language]}`}
                      className="flex flex-col items-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-2 text-center"
                    >
                      <span className="text-[10px] font-bold text-[var(--text-muted)]">
                        {meta.short[language]}
                      </span>
                      <span className="font-display text-base font-bold text-[var(--text-primary)]">
                        {formatModifier(mod)}
                      </span>
                      <span className="font-mono-tech text-[10px] text-[var(--text-secondary)]">
                        {effVal}
                        {gearAdd !== 0 ? (
                          <span className="ml-0.5 text-[var(--success)]">
                            ({gearAdd > 0 ? `+${gearAdd}` : gearAdd})
                          </span>
                        ) : null}
                      </span>
                      {canSpend ? (
                        <button
                          type="button"
                          onClick={() => onSpendAttributePoint(key)}
                          className="mt-1 w-full rounded-md bg-[var(--accent)] py-0.5 text-[10px] font-bold text-[#111] hover:brightness-110"
                        >
                          +1
                        </button>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </div>
              </>
            )}
          </div>

          {/* RIGHT COLUMN: 3 Storage Tabs + PINNED Item Inspector + Dedicated Scrollable Grid */}
          <div
            className={`flex min-h-0 flex-col gap-3 overflow-hidden lg:col-span-7 ${
              mobileSection !== 'pack' ? 'hidden lg:flex' : 'flex'
            }`}
          >
            {/* 3 Primary Storage Tabs: Mochila | Depósito da Base | Suprimentos & Frota */}
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-2">
              <div className="grid flex-1 grid-cols-3 gap-1 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/60 p-1">
                <button
                  type="button"
                  onClick={() => setStorageTab('carry')}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-[11px] font-semibold transition ${
                    storageTab === 'carry'
                      ? 'bg-[var(--accent-soft)] text-[var(--accent)] shadow-sm'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Backpack className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{t('Mochila', 'Pack', 'Sac')} ({carryItems.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setStorageTab('base')}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-[11px] font-semibold transition ${
                    storageTab === 'base'
                      ? 'bg-[var(--accent-soft)] text-[var(--accent)] shadow-sm'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Home className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{t('Base', 'Base', 'Base')} ({baseItems.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setStorageTab('supplies')}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-[11px] font-semibold transition ${
                    storageTab === 'supplies'
                      ? 'bg-[var(--accent-soft)] text-[var(--accent)] shadow-sm'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Fuel className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{t('Suprimentos & Frota', 'Supplies & Fleet', 'Ravitaillement & Flotte')}</span>
                </button>
              </div>

              {!isEnded && storageTab !== 'supplies' ? (
                <button
                  type="button"
                  onClick={onAutoOrganizeInventory}
                  title={t(
                    'Move automaticamente estoques pesados, munição, combustível e veículos para a Base/Garagem',
                    'Automatically moves heavy stocks, ammo, fuel, and vehicles to Base/Garage',
                    'Déplace automatiquement les stocks lourds, munitions, carburant et véhicules vers la Base/Garage',
                  )}
                  className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-2.5 py-2 text-[11px] font-semibold text-[var(--accent)] transition hover:bg-[var(--accent-soft)]"
                >
                  <Wand2 className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{t('Auto-Organizar', 'Auto-Sort', 'Tri auto')}</span>
                </button>
              ) : null}
            </div>

            {storageTab === 'supplies' ? (
              /* SUPPLIES & VEHICLES PANEL */
              <div className="min-h-0 flex-1 space-y-4 overflow-y-auto pr-1">
                {/* Strategic Supplies Gauges */}
                <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Box className="h-4 w-4 text-[var(--accent)]" />
                      <h3 className="font-display text-sm font-semibold text-[var(--text-primary)]">
                        {t('Recursos Estratégicos', 'Strategic Supplies', 'Ressources stratégiques')} · {stronghold?.name || t('Refúgio', 'Stronghold', 'Refuge')}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenBaseBlueprint();
                      }}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--accent)] hover:underline"
                    >
                      <Layers className="h-3 w-3" />
                      {t('Ver Planta da Base', 'View Base Blueprint', 'Voir le plan de la base')}
                    </button>
                  </div>

                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {SUPPLY_KEYS.map((key) => {
                      const meta = supplyMeta[key];
                      const amount = supplies[key] ?? 0;
                      const pct = Math.max(
                        0,
                        Math.min(100, (amount / Math.max(1, meta.maxBar)) * 100),
                      );
                      return (
                        <div
                          key={key}
                          className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-[var(--text-primary)]">
                              {meta.label}
                            </span>
                            <span
                              className="font-mono-tech text-xs font-bold"
                              style={{ color: meta.color }}
                            >
                              {amount} {meta.unit}
                            </span>
                          </div>
                          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[var(--bg-canvas)]">
                            <div
                              className="h-full rounded-full transition-all duration-300"
                              style={{
                                width: `${pct}%`,
                                backgroundColor: meta.color,
                              }}
                            />
                          </div>
                          {!isEnded ? (
                            <div className="mt-2 flex items-center justify-end gap-1">
                              <button
                                type="button"
                                disabled={amount <= 0}
                                onClick={() => onAdjustSupply(key, -1)}
                                className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-1 text-[var(--text-secondary)] hover:border-[var(--danger)] hover:text-[var(--danger)] disabled:opacity-35"
                              >
                                <Minus className="h-3 w-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onAdjustSupply(key, 1)}
                                className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-1 text-[var(--text-secondary)] hover:border-[var(--success)] hover:text-[var(--success)]"
                              >
                                <Plus className="h-3 w-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  onAdjustSupply(key, key === 'ammo' ? 10 : 5)
                                }
                                className="font-mono-tech rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                              >
                                +{key === 'ammo' ? 10 : 5}
                              </button>
                            </div>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Garage / Vehicles & Mounts */}
                <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Car className="h-4 w-4 text-[var(--accent)]" />
                      <h3 className="font-display text-sm font-semibold text-[var(--text-primary)]">
                        {t('Garagem, Veículos & Montarias', 'Garage, Vehicles & Mounts', 'Garage, Véhicules & Montures')} ({vehicles.length})
                      </h3>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {!isEnded && vehicles.length === 0 ? (
                        <button
                          type="button"
                          onClick={onAutoOrganizeInventory}
                          className="text-[11px] font-semibold text-[var(--accent)] hover:underline"
                        >
                          {t('Detectar veículos da mochila', 'Detect vehicles from pack', 'Détecter les véhicules du sac')}
                        </button>
                      ) : null}
                      {!isEnded && onUpsertVehicle ? (
                        <button
                          type="button"
                          onClick={openNewVehicleEditor}
                          className="inline-flex items-center gap-1 rounded-lg border border-[var(--accent)]/50 bg-[var(--accent-soft)] px-2.5 py-1 text-[11px] font-semibold text-[var(--accent)] transition hover:brightness-110"
                        >
                          <Plus className="h-3 w-3" />
                          <span>{t('Novo Veículo', 'New Vehicle', 'Nouveau Véhicule')}</span>
                        </button>
                      ) : null}
                    </div>
                  </div>

                  {vehicleEditorOpen && !isEnded && onUpsertVehicle ? (
                    <div className="mb-3 space-y-2.5 rounded-xl border border-[var(--accent)]/50 bg-[var(--bg-surface)] p-3 shadow-sm">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold uppercase tracking-wider text-[var(--accent)]">
                          {editVehicleId
                            ? t('Editar / Renomear Veículo', 'Edit / Rename Vehicle', 'Modifier / Renommer Véhicule')
                            : t('Novo Veículo na Frota', 'New Fleet Vehicle', 'Nouveau Véhicule de la Flotte')}
                        </span>
                        <button
                          type="button"
                          onClick={() => setVehicleEditorOpen(false)}
                          className="text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                        >
                          {t('Fechar', 'Close', 'Fermer')}
                        </button>
                      </div>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <label className="block text-[10px]">
                          <span className="mb-1 block font-semibold text-[var(--text-secondary)]">
                            {t('Nome do Veículo', 'Vehicle Name', 'Nom du véhicule')}
                          </span>
                          <input
                            type="text"
                            value={vehDraftName}
                            onChange={(e) => setVehDraftName(e.target.value)}
                            placeholder={t(
                              'Ex: Blindado Oshkosh M-ATV, Ford F-250...',
                              'e.g., Oshkosh M-ATV Armored, Ford F-250...',
                              'Ex. : Blindé Oshkosh M-ATV, Ford F-250...',
                            )}
                            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                          />
                        </label>
                        <label className="block text-[10px]">
                          <span className="mb-1 block font-semibold text-[var(--text-secondary)]">
                            {t('Tipo / Categoria', 'Type / Category', 'Type / Catégorie')}
                          </span>
                          <input
                            type="text"
                            value={vehDraftKind}
                            onChange={(e) => setVehDraftKind(e.target.value)}
                            placeholder={t(
                              'Ex: Veículo Blindado, Caminhonete, Moto...',
                              'e.g., Armored Vehicle, Pickup Truck, Motorcycle...',
                              'Ex. : Véhicule blindé, Pick-up, Moto...',
                            )}
                            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                          />
                        </label>
                      </div>
                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                        <label className="block text-[10px]">
                          <span className="mb-1 block font-semibold text-[var(--text-secondary)]">
                            {t('Tanque (%)', 'Fuel (%)', 'Carburant (%)')}
                          </span>
                          <input
                            type="number"
                            min={0}
                            max={100}
                            value={vehDraftFuel}
                            onChange={(e) =>
                              setVehDraftFuel(Math.max(0, Math.min(100, Number(e.target.value) || 0)))
                            }
                            className="font-mono-tech w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                          />
                        </label>
                        <label className="block text-[10px]">
                          <span className="mb-1 block font-semibold text-[var(--text-secondary)]">
                            {t('Integridade (%)', 'Integrity (%)', 'Intégrité (%)')}
                          </span>
                          <input
                            type="number"
                            min={0}
                            max={100}
                            value={vehDraftCondition}
                            onChange={(e) =>
                              setVehDraftCondition(Math.max(0, Math.min(100, Number(e.target.value) || 0)))
                            }
                            className="font-mono-tech w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                          />
                        </label>
                        <label className="col-span-2 block text-[10px]">
                          <span className="mb-1 block font-semibold text-[var(--text-secondary)]">
                            {t('Notas / Equipamentos', 'Notes / Equipment', 'Notes / Équipements')}
                          </span>
                          <input
                            type="text"
                            value={vehDraftNote}
                            onChange={(e) => setVehDraftNote(e.target.value)}
                            placeholder={t(
                              'Ex: Blindagem militar, tração 4x4...',
                              'e.g., Military armor plating, 4x4 drive...',
                              'Ex. : Blindage militaire, transmission 4x4...',
                            )}
                            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                          />
                        </label>
                      </div>
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setVehicleEditorOpen(false)}
                          className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                        >
                          {t('Cancelar', 'Cancel', 'Annuler')}
                        </button>
                        <button
                          type="button"
                          disabled={!vehDraftName.trim()}
                          onClick={saveEditedVehicle}
                          className="rounded-lg bg-[var(--accent)] px-3.5 py-1.5 text-[11px] font-bold text-[#111] transition hover:brightness-110 disabled:opacity-45"
                        >
                          {editVehicleId
                            ? t('Salvar Veículo', 'Save Vehicle', 'Enregistrer')
                            : t('Adicionar à Garagem', 'Add to Garage', 'Ajouter au garage')}
                        </button>
                      </div>
                    </div>
                  ) : null}

                  {vehicles.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-[var(--border-subtle)] p-4 text-center text-xs text-[var(--text-muted)]">
                      {t(
                        'Nenhum veículo registrado na garagem. Clique em Auto-Organizar ou Novo Veículo para cadastrar sua frota!',
                        'No vehicles registered in the garage. Click Auto-Sort or New Vehicle to register your fleet!',
                        'Aucun véhicule enregistré au garage. Cliquez sur Tri auto ou Nouveau Véhicule pour ajouter votre flotte !',
                      )}
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {vehicles.map((v) => (
                        <div
                          key={v.id}
                          className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-3.5"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-[var(--text-primary)]">
                                {v.name}
                              </div>
                              <div className="text-[10px] text-[var(--text-muted)]">
                                {v.kind}
                                {v.note ? ` · ${v.note}` : ''}
                              </div>
                            </div>
                            {!isEnded ? (
                              <div className="flex flex-wrap items-center gap-1.5">
                                {onUpsertVehicle ? (
                                  <button
                                    type="button"
                                    onClick={() => openEditVehicleEditor(v)}
                                    title={t('Renomear ou personalizar veículo', 'Rename or customize vehicle', 'Renommer ou personnaliser le véhicule')}
                                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 text-[11px] font-semibold text-[var(--text-primary)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
                                  >
                                    <Pencil className="h-3 w-3" />
                                    <span>{t('Renomear / Editar', 'Rename / Edit', 'Renommer / Éditer')}</span>
                                  </button>
                                ) : null}
                                <button
                                  type="button"
                                  disabled={supplies.fuel <= 0 || v.fuel >= 100}
                                  onClick={() => onRefuelVehicle(v.id)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-[#fb923c]/50 bg-[#fb923c]/12 px-2.5 py-1 text-[11px] font-semibold text-[#fb923c] transition hover:bg-[#fb923c]/20 disabled:opacity-40"
                                >
                                  <Fuel className="h-3 w-3" />
                                  {t('Abastecer', 'Refuel', 'Faire le plein')} (-1 {supplyMeta.fuel.unit})
                                </button>
                                {onRemoveVehicle ? (
                                  <button
                                    type="button"
                                    onClick={() => onRemoveVehicle(v.id)}
                                    title={t('Remover veículo da garagem', 'Remove vehicle from garage', 'Retirer le véhicule du garage')}
                                    className="inline-flex items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-1.5 text-[var(--text-muted)] transition hover:border-[var(--danger)] hover:text-[var(--danger)]"
                                  >
                                    <Trash2 className="h-3 w-3" />
                                  </button>
                                ) : null}
                              </div>
                            ) : null}
                          </div>

                          <div className="mt-2.5 grid grid-cols-2 gap-3 text-[10px]">
                            <div>
                              <div className="mb-1 flex justify-between text-[var(--text-secondary)]">
                                <span>{t('Tanque / Energia', 'Fuel / Energy', 'Carburant / Énergie')}</span>
                                <span className="font-mono-tech font-semibold text-[#fb923c]">
                                  {v.fuel}%
                                </span>
                              </div>
                              <div className="h-1.5 overflow-hidden rounded-full bg-[var(--bg-canvas)]">
                                <div
                                  className="h-full rounded-full bg-[#fb923c]"
                                  style={{ width: `${v.fuel}%` }}
                                />
                              </div>
                            </div>
                            <div>
                              <div className="mb-1 flex justify-between text-[var(--text-secondary)]">
                                <span>{t('Integridade', 'Integrity', 'Intégrité')}</span>
                                <span className="font-mono-tech font-semibold text-[var(--success)]">
                                  {v.condition}%
                                </span>
                              </div>
                              <div className="h-1.5 overflow-hidden rounded-full bg-[var(--bg-canvas)]">
                                <div
                                  className="h-full rounded-full bg-[var(--success)]"
                                  style={{ width: `${v.condition}%` }}
                                />
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Vehicle Trunk Items */}
                  {vehicleItems.length > 0 ? (
                    <div className="mt-3 border-t border-[var(--border-subtle)] pt-3">
                      <div className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                        {t('No Porta-Malas / Caçamba', 'In Trunk / Cargo Bed', 'Dans le coffre / benne')} ({vehicleItems.length})
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {vehicleItems.map((it) => (
                          <button
                            key={it.id}
                            type="button"
                            onClick={() => onMoveItemStorage(it.id, 'carry')}
                            title={t('Clique para trazer de volta à Mochila', 'Click to bring back to Pack', 'Cliquer pour remettre dans le sac')}
                            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] text-[var(--text-primary)] hover:border-[var(--accent)]"
                          >
                            <span>{it.name}</span>
                            {it.quantity > 1 ? (
                              <span className="font-mono-tech text-[10px] text-[var(--accent)]">
                                x{it.quantity}
                              </span>
                            ) : null}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : null}
                </div>
              </div>
            ) : (
              /* MOCHILA OR BASE DEPOT WITH FORGE PANEL + PINNED INSPECTOR + SCROLLABLE GRID */
              <>
                {/* Item Forge / Custom Editor Panel */}
                {forgeOpen && !isEnded && onUpsertItem ? (
                  <div className="shrink-0 space-y-2.5 rounded-2xl border border-[var(--accent)]/50 bg-[var(--bg-elevated)] p-3.5 shadow-md">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Hammer className="h-4 w-4 text-[var(--accent)]" />
                        <span className="font-display text-xs font-bold uppercase tracking-wider text-[var(--accent)]">
                          {editItemId ? t('Editar Item', 'Edit Item', 'Modifier l’objet') : t('Forjar / Adicionar Item', 'Forge / Add Item', 'Forger / Ajouter un objet')}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {!editItemId ? (
                          <div className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0.5 text-[10px]">
                            <button
                              type="button"
                              onClick={() => setForgeTab('templates')}
                              className={`rounded-md px-2 py-0.5 font-semibold ${
                                forgeTab === 'templates'
                                  ? 'bg-[var(--accent)] text-[#111]'
                                  : 'text-[var(--text-secondary)]'
                              }`}
                            >
                              {t('Templates 5.2', '5.2 Templates', 'Modèles 5.2')}
                            </button>
                            <button
                              type="button"
                              onClick={() => setForgeTab('custom')}
                              className={`rounded-md px-2 py-0.5 font-semibold ${
                                forgeTab === 'custom'
                                  ? 'bg-[var(--accent)] text-[#111]'
                                  : 'text-[var(--text-secondary)]'
                              }`}
                            >
                              {t('Personalizado', 'Custom', 'Personnalisé')}
                            </button>
                          </div>
                        ) : null}
                        <button
                          type="button"
                          onClick={() => setForgeOpen(false)}
                          className="rounded-lg p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {forgeTab === 'templates' && !editItemId ? (
                      <div className="grid max-h-48 grid-cols-1 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">
                        {templates.map((tpl) => {
                          const rMeta = RARITY_META[tpl.item.rarity ?? 'common'];
                          return (
                            <button
                              key={tpl.key}
                              type="button"
                              onClick={() => {
                                const newId = `tpl_${tpl.key}_${Date.now().toString(36)}`;
                                onUpsertItem({
                                  ...tpl.item,
                                  id: newId,
                                  storage: storageTab === 'base' ? 'base' : 'carry',
                                });
                                setSelectedItemId(newId);
                                setForgeOpen(false);
                              }}
                              className="flex flex-col items-start rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2 text-left transition hover:border-[var(--accent)]"
                            >
                              <span
                                className="line-clamp-1 text-[11px] font-bold"
                                style={{ color: rMeta.color }}
                              >
                                + {tpl.item.name}
                              </span>
                              <span className="mt-0.5 line-clamp-1 text-[10px] text-[var(--text-muted)]">
                                {tpl.item.note}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="space-y-2 text-xs">
                        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                          <input
                            type="text"
                            value={itemDraftName}
                            onChange={(e) => setItemDraftName(e.target.value)}
                            placeholder={t('Nome do item...', 'Item name...', 'Nom de l’objet...')}
                            className="col-span-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                          />
                          <select
                            value={itemDraftCategory}
                            onChange={(e) => setItemDraftCategory(e.target.value as ItemCategory)}
                            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1.5 text-xs text-[var(--text-primary)]"
                          >
                            {(Object.keys(ITEM_CATEGORY_META) as ItemCategory[]).map((cat) => (
                              <option key={cat} value={cat}>
                                {getItemCategoryText(cat, language).label}
                              </option>
                            ))}
                          </select>
                          <select
                            value={itemDraftRarity}
                            onChange={(e) => setItemDraftRarity(e.target.value as ItemRarity)}
                            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1.5 text-xs text-[var(--text-primary)]"
                          >
                            {(Object.keys(RARITY_META) as ItemRarity[]).map((r) => (
                              <option key={r} value={r}>
                                {getRarityLabel(r, language)}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                          <select
                            value={itemDraftSlot}
                            onChange={(e) => setItemDraftSlot(e.target.value as EquipSlot | '')}
                            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 text-[11px] text-[var(--text-primary)]"
                          >
                            <option value="">{t('Sem Slot Equipável', 'No Equip Slot', 'Sans emplacement')}</option>
                            {ALL_EQUIP_SLOTS.map((sl) => (
                              <option key={sl} value={sl}>
                                Slot: {getEquipSlotLabel(sl, language)}
                              </option>
                            ))}
                          </select>
                          <label className="flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 text-[11px]">
                            <span className="text-[var(--text-muted)]">{t('Qtd', 'Qty', 'Qté')}</span>
                            <input
                              type="number"
                              min={1}
                              value={itemDraftQty}
                              onChange={(e) => setItemDraftQty(Math.max(1, Number(e.target.value) || 1))}
                              className="font-mono-tech w-full bg-transparent text-right text-[var(--text-primary)] outline-none"
                            />
                          </label>
                          <label className="flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 text-[11px]">
                            <span className="text-[var(--text-muted)]">{t('Valor', 'Value', 'Valeur')}</span>
                            <input
                              type="number"
                              min={0}
                              value={itemDraftValue}
                              onChange={(e) => setItemDraftValue(Math.max(0, Number(e.target.value) || 0))}
                              className="font-mono-tech w-full bg-transparent text-right text-[var(--text-primary)] outline-none"
                            />
                          </label>
                          <label className="flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 text-[11px]">
                            <span className="text-[var(--text-muted)]">kg</span>
                            <input
                              type="number"
                              min={0}
                              step={0.1}
                              value={itemDraftWeight}
                              onChange={(e) => setItemDraftWeight(Math.max(0, Number(e.target.value) || 0))}
                              className="font-mono-tech w-full bg-transparent text-right text-[var(--text-primary)] outline-none"
                            />
                          </label>
                        </div>

                        {itemDraftCategory === 'weapon' ? (
                          <div className="grid grid-cols-3 gap-2">
                            <input
                              type="text"
                              value={itemDraftWeaponDice}
                              onChange={(e) => setItemDraftWeaponDice(e.target.value)}
                              placeholder={t('Dano (ex: 1d8)', 'Damage (e.g. 1d8)', 'Dégâts (ex: 1d8)')}
                              className="font-mono-tech rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 text-[11px] text-[var(--text-primary)]"
                            />
                            <select
                              value={itemDraftMastery}
                              onChange={(e) => setItemDraftMastery(e.target.value as WeaponMasteryId | '')}
                              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 text-[11px] text-[var(--text-primary)]"
                            >
                              <option value="">{t('Sem Maestria', 'No Mastery', 'Sans maîtrise')}</option>
                              {Object.keys(DND_WEAPON_MASTERIES).map((id) => (
                                <option key={id} value={id}>
                                  {getMasteryText(id as WeaponMasteryId, language).label}
                                </option>
                              ))}
                            </select>
                            <label className="flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 text-[11px]">
                              <span className="text-[var(--text-muted)]">{t('Bônus +', 'Bonus +', 'Bonus +')}</span>
                              <input
                                type="number"
                                min={0}
                                max={3}
                                value={itemDraftAtkBonus}
                                onChange={(e) => setItemDraftAtkBonus(Number(e.target.value) || 0)}
                                className="font-mono-tech w-full bg-transparent text-right text-[var(--text-primary)] outline-none"
                              />
                            </label>
                          </div>
                        ) : itemDraftCategory === 'armor' ? (
                          <div className="grid grid-cols-2 gap-2">
                            <select
                              value={itemDraftArmorCat}
                              onChange={(e) => setItemDraftArmorCat(e.target.value as ArmorCategory)}
                              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 text-[11px] text-[var(--text-primary)]"
                            >
                              <option value="light">{t('Armadura Leve', 'Light Armor', 'Armure légère')}</option>
                              <option value="medium">{t('Armadura Média', 'Medium Armor', 'Armure intermédiaire')}</option>
                              <option value="heavy">{t('Armadura Pesada', 'Heavy Armor', 'Armure lourde')}</option>
                            </select>
                            <label className="flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 text-[11px]">
                              <span className="text-[var(--text-muted)]">{t('CA Base', 'Base AC', 'CA base')}</span>
                              <input
                                type="number"
                                min={10}
                                max={20}
                                value={itemDraftArmorAc}
                                onChange={(e) => setItemDraftArmorAc(Number(e.target.value) || 12)}
                                className="font-mono-tech w-full bg-transparent text-right text-[var(--text-primary)] outline-none"
                              />
                            </label>
                          </div>
                        ) : itemDraftCategory === 'consumable' ? (
                          <div className="grid grid-cols-2 gap-2">
                            <input
                              type="text"
                              value={itemDraftHealDice}
                              onChange={(e) => setItemDraftHealDice(e.target.value)}
                              placeholder={t('Dado de Cura (ex: 2d4+2)', 'Heal Dice (e.g. 2d4+2)', 'Dés de soin (ex: 2d4+2)')}
                              className="font-mono-tech rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 text-[11px] text-[var(--text-primary)]"
                            />
                            <input
                              type="text"
                              value={itemDraftTempHpDice}
                              onChange={(e) => setItemDraftTempHpDice(e.target.value)}
                              placeholder={t('PV Temporário (ex: 1d8+4)', 'Temp HP (e.g. 1d8+4)', 'PV temp. (ex: 1d8+4)')}
                              className="font-mono-tech rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 text-[11px] text-[var(--text-primary)]"
                            />
                          </div>
                        ) : (
                          <div className="grid grid-cols-2 gap-2">
                            <label className="flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 text-[11px]">
                              <span className="text-[var(--text-muted)]">{t('+CA', '+AC', '+CA')}</span>
                              <input
                                type="number"
                                min={0}
                                max={5}
                                value={itemDraftAcBonus}
                                onChange={(e) => setItemDraftAcBonus(Number(e.target.value) || 0)}
                                className="font-mono-tech w-full bg-transparent text-right text-[var(--text-primary)] outline-none"
                              />
                            </label>
                            <label className="flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 text-[11px]">
                              <span className="text-[var(--text-muted)]">{t('Cargas', 'Charges', 'Charges')}</span>
                              <input
                                type="number"
                                min={0}
                                max={20}
                                value={itemDraftCharges}
                                onChange={(e) => setItemDraftCharges(Number(e.target.value) || 0)}
                                className="font-mono-tech w-full bg-transparent text-right text-[var(--text-primary)] outline-none"
                              />
                            </label>
                          </div>
                        )}

                        <input
                          type="text"
                          value={itemDraftNote}
                          onChange={(e) => setItemDraftNote(e.target.value)}
                          placeholder={t('Descrição tática / propriedades...', 'Tactical description / properties...', 'Description tactique / propriétés...')}
                          className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] text-[var(--text-primary)]"
                        />

                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <label className="inline-flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)]">
                            <input
                              type="checkbox"
                              checked={itemDraftAttune}
                              onChange={(e) => setItemDraftAttune(e.target.checked)}
                            />
                            {t('Requer Sintonia Mágica', 'Requires Magic Attunement', 'Nécessite harmonisation magique')}
                          </label>
                          <button
                            type="button"
                            disabled={!itemDraftName.trim()}
                            onClick={saveForgedItem}
                            className="inline-flex items-center gap-1 rounded-xl bg-[var(--accent)] px-3.5 py-1.5 text-[11px] font-bold text-[#111] disabled:opacity-40"
                          >
                            <Check className="h-3.5 w-3.5" />
                            <span>{editItemId ? t('Salvar Alterações', 'Save Changes', 'Enregistrer') : t('Criar Item', 'Create Item', 'Créer l’objet')}</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ) : null}

                {/* PINNED ITEM INSPECTOR — ALWAYS VISIBLE WITHOUT SCROLLING! */}
                {selectedItem ? (
                  (() => {
                    const ruleset = isDnd ? 'dnd5e_2024' : 'mythos_legacy';
                    const comparison = activeNpc
                      ? compareItemForNpc(
                          selectedItem,
                          activeNpc,
                          player.name,
                          ruleset,
                          campaign.difficulty,
                          language,
                        )
                      : compareItemWithEquipped(
                          selectedItem,
                          player,
                          ruleset,
                          campaign.difficulty,
                          language,
                        );
                    const unitValue = selectedItem.value ?? ITEM_CATEGORY_META[selectedItem.category]?.defaultBaseValue ?? 15;
                    const unitWeight = selectedItem.weight ?? ITEM_CATEGORY_META[selectedItem.category]?.defaultWeight ?? 0.5;
                    const sellGold = computeSellPrice(selectedItem);

                    return (
                      <div className="shrink-0 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-3.5 shadow-sm">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <h3 className="font-display text-sm font-semibold text-[var(--text-primary)]">
                                {selectedItem.name}
                              </h3>
                              <span
                                className="rounded-md px-1.5 py-0.5 text-[10px] font-semibold"
                                style={{
                                  color: RARITY_META[selectedItem.rarity ?? 'common'].color,
                                  backgroundColor:
                                    RARITY_META[selectedItem.rarity ?? 'common'].bg,
                                }}
                              >
                                {getRarityLabel(selectedItem.rarity ?? 'common', language)}
                              </span>
                              <span className="rounded-md bg-[var(--bg-canvas)]/70 px-1.5 py-0.5 text-[10px] text-[var(--text-secondary)]">
                                {getItemCategoryText(selectedItem.category, language).short}
                              </span>
                              {selectedItem.quantity > 1 ? (
                                <span className="font-mono-tech rounded-md bg-[var(--bg-canvas)]/70 px-1.5 py-0.5 text-[10px] text-[var(--accent)]">
                                  {t('Qtd', 'Qty', 'Qté')}: x{selectedItem.quantity}
                                </span>
                              ) : null}
                              {selectedItem.equipSlot ? (
                                <span className="rounded-md bg-[var(--bg-canvas)]/70 px-1.5 py-0.5 text-[10px] text-[var(--text-secondary)]">
                                  {getEquipSlotLabel(selectedItem.equipSlot, language)}
                                </span>
                              ) : null}
                              {selectedItem.equipped ? (
                                <span className="inline-flex items-center gap-1 rounded-md border border-[var(--accent)]/45 bg-[var(--accent-soft)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--accent)]">
                                  <Check className="h-2.5 w-2.5" />
                                  {t('Equipado em', 'Equipped on', 'Équipé sur')} {player.name.split(' ')[0] || player.name}
                                </span>
                              ) : null}
                              <span className="font-mono-tech inline-flex items-center gap-0.5 rounded-md bg-[#fbbf24]/15 px-1.5 py-0.5 text-[10px] font-semibold text-[#fbbf24]">
                                <Coins className="h-2.5 w-2.5" />
                                {unitValue}
                              </span>
                              <span className="font-mono-tech inline-flex items-center gap-0.5 rounded-md bg-[var(--bg-canvas)]/70 px-1.5 py-0.5 text-[10px] text-[var(--text-muted)]">
                                {unitWeight} kg
                              </span>
                              {typeof selectedItem.charges === 'number' ? (
                                <span className="font-mono-tech inline-flex items-center gap-0.5 rounded-md bg-cyan-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-cyan-300">
                                  <Zap className="h-2.5 w-2.5" />
                                  {selectedItem.charges}/{selectedItem.maxCharges ?? selectedItem.charges}
                                </span>
                              ) : null}
                            </div>

                            {selectedItem.note ? (
                              <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                                {selectedItem.note}
                              </p>
                            ) : null}

                            {selectedItem.dndStats ? (
                              <div className="mt-1.5 flex flex-wrap gap-1">
                                {selectedItem.dndStats.weaponDice ? (
                                  <span className="font-mono-tech rounded-md border border-amber-400/35 bg-amber-500/12 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">
                                    ⚔️ {selectedItem.dndStats.weaponDice}
                                    {selectedItem.dndStats.versatileDice
                                      ? ` / ${selectedItem.dndStats.versatileDice}`
                                      : ''}
                                    {selectedItem.dndStats.attackBonus
                                      ? ` (+${selectedItem.dndStats.attackBonus})`
                                      : ''}
                                  </span>
                                ) : null}
                                {selectedItem.dndStats.mastery ? (
                                  <span className="rounded-md border border-violet-400/35 bg-violet-500/12 px-1.5 py-0.5 text-[10px] font-semibold text-violet-300">
                                    {t('Maestria:', 'Mastery:', 'Maîtrise :')} {getMasteryText(selectedItem.dndStats.mastery, language).label}
                                  </span>
                                ) : null}
                                {selectedItem.dndStats.armorBaseAc ? (
                                  <span className="font-mono-tech rounded-md border border-sky-400/35 bg-sky-500/12 px-1.5 py-0.5 text-[10px] font-semibold text-sky-300">
                                    🛡️ {t('CA Base', 'Base AC', 'CA base')} {selectedItem.dndStats.armorBaseAc}
                                  </span>
                                ) : null}
                                {selectedItem.dndStats.acBonus ? (
                                  <span className="font-mono-tech rounded-md border border-sky-400/35 bg-sky-500/12 px-1.5 py-0.5 text-[10px] font-semibold text-sky-300">
                                    🛡️ +{selectedItem.dndStats.acBonus} {t('CA', 'AC', 'CA')}
                                  </span>
                                ) : null}
                                {selectedItem.dndStats.speedBonus ? (
                                  <span className="font-mono-tech rounded-md border border-emerald-400/35 bg-emerald-500/12 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                                    +{selectedItem.dndStats.speedBonus} {t('pés veloc.', 'ft speed', 'pi vitesse')}
                                  </span>
                                ) : null}
                                {selectedItem.dndStats.healDice ? (
                                  <span className="font-mono-tech rounded-md border border-emerald-400/35 bg-emerald-500/12 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                                    {t('Cura', 'Heal', 'Soin')} {selectedItem.dndStats.healDice} {t('PV', 'HP', 'PV')}
                                  </span>
                                ) : null}
                                {selectedItem.dndStats.tempHpGrant ? (
                                  <span className="font-mono-tech rounded-md border border-cyan-400/35 bg-cyan-500/12 px-1.5 py-0.5 text-[10px] font-semibold text-cyan-300">
                                    +{selectedItem.dndStats.tempHpGrant} {t('PV Temp', 'Temp HP', 'PV temp')}
                                  </span>
                                ) : null}
                                {selectedItem.dndStats.requiresAttunement ? (
                                  <span className="rounded-md border border-fuchsia-400/35 bg-fuchsia-500/12 px-1.5 py-0.5 text-[10px] font-semibold text-fuchsia-300">
                                    {t('Requer Sintonia', 'Requires Attunement', 'Harmonisation requise')}
                                  </span>
                                ) : null}
                              </div>
                            ) : null}

                            {selectedItem.bonuses ? (
                              <div className="mt-1.5 flex flex-wrap gap-1">
                                {ATTRIBUTE_KEYS.filter(
                                  (k) => (selectedItem.bonuses?.[k] ?? 0) !== 0,
                                ).map((k) => {
                                  const v = selectedItem.bonuses![k]!;
                                  return (
                                    <span
                                      key={k}
                                      className="font-mono-tech rounded-md border border-[var(--success)]/35 bg-[var(--success)]/10 px-1.5 py-0.5 text-[10px] font-semibold text-[var(--success)]"
                                    >
                                      {v > 0 ? `+${v}` : v}{' '}
                                      {ATTRIBUTE_META[k].short[language]}
                                    </span>
                                  );
                                })}
                                {selectedItem.bonuses.maxVigor ? (
                                  <span className="font-mono-tech rounded-md border border-[var(--success)]/35 bg-[var(--success)]/10 px-1.5 py-0.5 text-[10px] font-semibold text-[var(--success)]">
                                    +{selectedItem.bonuses.maxVigor} {isDnd ? t('PV Máx', 'Max HP', 'PV max') : t('Vigor Máx', 'Max Vigor', 'Vigueur max')}
                                  </span>
                                ) : null}
                              </div>
                            ) : null}

                            {/* Live BG3 Equip Diff Comparison Block */}
                            {comparison.canCompare ? (
                              <div className="mt-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 px-2.5 py-2 text-[10px]">
                                <div className="mb-1 font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                                  {t('Comparação ao Equipar', 'Equip Comparison', 'Comparaison à l’équipement')} ({activeNpc ? activeNpc.name : player.name})
                                </div>
                                <div className="flex flex-wrap gap-1.5">
                                  <span
                                    className={`font-mono-tech rounded px-1.5 py-0.5 font-semibold ${
                                      comparison.deltaAc > 0
                                        ? 'bg-emerald-500/15 text-emerald-300'
                                        : comparison.deltaAc < 0
                                          ? 'bg-rose-500/15 text-rose-300'
                                          : 'bg-[var(--bg-canvas)] text-[var(--text-secondary)]'
                                    }`}
                                  >
                                    {t('CA', 'AC', 'CA')} {comparison.currentAc} → {comparison.nextAc} (
                                    {comparison.deltaAc >= 0 ? `+${comparison.deltaAc}` : comparison.deltaAc})
                                  </span>

                                  {comparison.deltaHp !== 0 ? (
                                    <span
                                      className={`font-mono-tech rounded px-1.5 py-0.5 font-semibold ${
                                        comparison.deltaHp > 0
                                          ? 'bg-emerald-500/15 text-emerald-300'
                                          : 'bg-rose-500/15 text-rose-300'
                                      }`}
                                    >
                                      {t('PV Máx', 'Max HP', 'PV max')} {comparison.currentMaxHp} → {comparison.nextMaxHp} (
                                      {comparison.deltaHp >= 0 ? `+${comparison.deltaHp}` : comparison.deltaHp})
                                    </span>
                                  ) : null}

                                  {typeof comparison.deltaAtk === 'number' ? (
                                    <span
                                      className={`font-mono-tech rounded px-1.5 py-0.5 font-semibold ${
                                        comparison.deltaAtk > 0
                                          ? 'bg-emerald-500/15 text-emerald-300'
                                          : comparison.deltaAtk < 0
                                            ? 'bg-rose-500/15 text-rose-300'
                                            : 'bg-[var(--bg-canvas)] text-[var(--text-secondary)]'
                                      }`}
                                    >
                                      {t('Acerto', 'To Hit', 'Toucher')} +{comparison.currentAttackBonus} → +{comparison.nextAttackBonus} ·{' '}
                                      {comparison.currentWeaponDice} → {comparison.nextWeaponDice}
                                    </span>
                                  ) : null}

                                  {comparison.attributeDeltas.map((ad) => (
                                    <span
                                      key={ad.attr}
                                      className={`font-mono-tech rounded px-1.5 py-0.5 font-semibold ${
                                        ad.delta > 0
                                          ? 'bg-emerald-500/15 text-emerald-300'
                                          : 'bg-rose-500/15 text-rose-300'
                                      }`}
                                    >
                                      {ad.label} {ad.delta > 0 ? `+${ad.delta}` : ad.delta}
                                    </span>
                                  ))}
                                </div>
                                {comparison.warnings.length > 0 ? (
                                  <div className="mt-1 space-y-0.5 text-[10px] text-amber-300">
                                    {comparison.warnings.map((w, idx) => (
                                      <div key={idx}>• {w}</div>
                                    ))}
                                  </div>
                                ) : null}
                              </div>
                            ) : null}
                          </div>
                        </div>

                        {!isEnded ? (
                          <div className="mt-2.5 space-y-2 border-t border-[var(--border-subtle)] pt-2.5">
                            {activeNpc && selectedItem.equipSlot ? (() => {
                              const npcExistingInSlot = activeEquippedBySlot(selectedItem.equipSlot);
                              const isTransferFromHero = Boolean(
                                selectedItem.equipped && (selectedItem.quantity ?? 1) <= 1,
                              );
                              return (
                                <>
                                  {isTransferFromHero ? (
                                    <div className="rounded-lg border border-rose-400/45 bg-rose-500/10 px-2.5 py-1.5 text-[10px] leading-snug text-rose-200">
                                      ⚠ {t('Atualmente equipado em', 'Currently equipped on', 'Actuellement équipé sur')} <strong>{player.name}</strong>.{' '}
                                      {t('Transferir removerá este item de', 'Transferring will remove this item from', 'Transférer retirera cet objet à')} <strong>{player.name}</strong>{' '}
                                      {t('para equipar em', 'to equip on', 'pour l’équiper sur')}{' '}
                                      <strong>{activeNpc.name}</strong>.
                                    </div>
                                  ) : null}
                                  {npcExistingInSlot ? (
                                    <div className="rounded-lg border border-amber-400/35 bg-amber-500/10 px-2.5 py-1 text-[10px] text-amber-200">
                                      {t('Troca em', 'Swap on', 'Échange sur')} <strong>{activeNpc.name}</strong> ({getEquipSlotLabel(selectedItem.equipSlot, language)}):{' '}
                                      <strong>{npcExistingInSlot.name}</strong> {t('volta para a Mochila.', 'returns to Pack.', 'retourne dans le sac.')}
                                    </div>
                                  ) : null}
                                </>
                              );
                            })() : null}
                            <div className="flex flex-wrap items-center gap-1.5">
                              {selectedItem.equipSlot ? (() => {
                                const heroFirstName = player.name.split(' ')[0] || player.name;
                                const isTransferFromHero = Boolean(
                                  activeNpc && selectedItem.equipped && (selectedItem.quantity ?? 1) <= 1,
                                );
                                return activeNpc && onEquipItemToNpc ? (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => onEquipItemToNpc(activeNpc.id, selectedItem.id)}
                                      className="inline-flex items-center gap-1 rounded-xl border border-[var(--accent)] bg-[var(--accent)] px-3 py-1.5 text-[11px] font-bold text-[#111] transition hover:brightness-110"
                                    >
                                      <Shield className="h-3 w-3" />
                                      <span>
                                        {isTransferFromHero
                                          ? t(`Transferir de ${heroFirstName} p/ ${activeNpc.name}`, `Transfer from ${heroFirstName} to ${activeNpc.name}`, `Transférer de ${heroFirstName} à ${activeNpc.name}`)
                                          : t(`Equipar em ${activeNpc.name}`, `Equip on ${activeNpc.name}`, `Équiper sur ${activeNpc.name}`)}
                                      </span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => onToggleEquipItem(selectedItem.id)}
                                      className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--text-secondary)] hover:border-[var(--accent)]"
                                    >
                                      <span>
                                        {selectedItem.equipped
                                          ? t(`Desequipar (${heroFirstName})`, `Unequip (${heroFirstName})`, `Déséquiper (${heroFirstName})`)
                                          : t(`Equipar em ${heroFirstName}`, `Equip on ${heroFirstName}`, `Équiper sur ${heroFirstName}`)}
                                      </span>
                                    </button>
                                  </>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => onToggleEquipItem(selectedItem.id)}
                                    className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-[11px] font-semibold transition ${
                                      selectedItem.equipped
                                        ? 'border-[var(--accent)] bg-[var(--accent)] text-[#111]'
                                        : 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent)]'
                                    }`}
                                  >
                                    <Shield className="h-3 w-3" />
                                    <span>
                                      {selectedItem.equipped
                                        ? t(`Desequipar (${heroFirstName})`, `Unequip (${heroFirstName})`, `Déséquiper (${heroFirstName})`)
                                        : t(`Equipar em ${heroFirstName}`, `Equip on ${heroFirstName}`, `Équiper sur ${heroFirstName}`)}
                                    </span>
                                  </button>
                                );
                              })() : null}

                              {selectedItem.category === 'consumable' ? (
                                <button
                                  type="button"
                                  onClick={() => onConsumeItemNow(selectedItem.id)}
                                  className="inline-flex items-center gap-1 rounded-xl border border-[var(--success)]/50 bg-[var(--success)]/15 px-3 py-1.5 text-[11px] font-semibold text-[var(--success)] hover:brightness-110"
                                >
                                  <Flame className="h-3 w-3" />
                                  <span>
                                    {selectedItem.dndStats?.tempHpGrant
                                      ? t(`Ativar (+${selectedItem.dndStats.tempHpGrant} Temp)`, `Activate (+${selectedItem.dndStats.tempHpGrant} Temp)`, `Activer (+${selectedItem.dndStats.tempHpGrant} Temp)`)
                                      : isDnd
                                        ? t(`Curar (${selectedItem.dndStats?.healDice ?? '2d4+2'} PV)`, `Heal (${selectedItem.dndStats?.healDice ?? '2d4+2'} HP)`, `Soigner (${selectedItem.dndStats?.healDice ?? '2d4+2'} PV)`)
                                        : t('+25 Vigor', '+25 Vigor', '+25 Vigueur')}
                                  </span>
                                </button>
                              ) : null}

                              {typeof selectedItem.charges === 'number' &&
                              selectedItem.charges > 0 &&
                              onUseItemCharge ? (
                                <button
                                  type="button"
                                  onClick={() => onUseItemCharge(selectedItem.id)}
                                  className="inline-flex items-center gap-1 rounded-xl border border-cyan-400/50 bg-cyan-500/15 px-2.5 py-1.5 text-[11px] font-semibold text-cyan-300 hover:brightness-110"
                                >
                                  <Zap className="h-3 w-3" />
                                  <span>{t('Usar Carga', 'Use Charge', 'Utiliser charge')}</span>
                                </button>
                              ) : null}

                              {onUpsertItem ? (
                                <button
                                  type="button"
                                  onClick={() => openForgeForEdit(selectedItem)}
                                  title={t('Renomear item, alterar categoria, raridade, atributos, dano ou notas', 'Rename item, change category, rarity, stats, damage or notes', 'Renommer l’objet, modifier catégorie, rareté, bonus, dégâts ou notes')}
                                  className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                                >
                                  <Pencil className="h-3 w-3" />
                                  <span>{t('Renomear / Editar', 'Rename / Edit', 'Renommer / Éditer')}</span>
                                </button>
                              ) : null}

                              {!activeNpc &&
                              selectedItem.equipSlot &&
                              livingCompanions.length > 0 &&
                              onEquipItemToNpc ? (
                                <button
                                  type="button"
                                  onClick={() => setNpcTransferOpen((v) => !v)}
                                  className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--text-primary)] hover:border-[var(--accent)]"
                                >
                                  <Users className="h-3 w-3 text-[var(--accent)]" />
                                  <span>{t('Equipar em Aliado', 'Equip on Ally', 'Équiper sur allié')}</span>
                                </button>
                              ) : null}

                              <button
                                type="button"
                                onClick={() =>
                                  onMoveItemStorage(
                                    selectedItem.id,
                                    (selectedItem.storage ?? 'carry') === 'base'
                                      ? 'carry'
                                      : 'base',
                                  )
                                }
                                className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--text-primary)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
                              >
                                <ArrowRightLeft className="h-3 w-3" />
                                <span>
                                  {(selectedItem.storage ?? 'carry') === 'base'
                                    ? t('P/ Mochila', 'To Pack', 'Vers sac')
                                    : t('Base', 'Base', 'Base')}
                                </span>
                              </button>

                              {vehicles.length > 0 ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onMoveItemStorage(selectedItem.id, 'vehicle')
                                  }
                                  className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--text-secondary)] transition hover:border-[#fb923c] hover:text-[#fb923c]"
                                >
                                  <Car className="h-3 w-3" />
                                  <span>{t('Veículo', 'Vehicle', 'Véhicule')}</span>
                                </button>
                              ) : null}

                              {selectedItem.quantity > 1 && onSplitItem ? (
                                <button
                                  type="button"
                                  onClick={() => onSplitItem(selectedItem.id)}
                                  title={t('Dividir pilha ao meio', 'Split stack in half', 'Diviser la pile en deux')}
                                  className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--text-secondary)] hover:border-[var(--accent)]"
                                >
                                  <Scissors className="h-3 w-3" />
                                  <span>{t('Dividir', 'Split', 'Diviser')}</span>
                                </button>
                              ) : null}

                              {onSellItem ? (
                                <button
                                  type="button"
                                  onClick={() => onSellItem(selectedItem.id, 1)}
                                  className="inline-flex items-center gap-1 rounded-xl border border-[#fbbf24]/45 bg-[#fbbf24]/12 px-2.5 py-1.5 text-[11px] font-semibold text-[#fbbf24] hover:brightness-110"
                                >
                                  <Coins className="h-3 w-3" />
                                  <span>{t(`Vender (+${sellGold})`, `Sell (+${sellGold})`, `Vendre (+${sellGold})`)}</span>
                                </button>
                              ) : null}

                              {onDropItem ? (
                                <button
                                  type="button"
                                  onClick={() => onDropItem(selectedItem.id, false)}
                                  title={t('Descartar 1 unidade', 'Drop 1 unit', 'Jeter 1 unité')}
                                  className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1.5 text-[11px] text-[var(--text-muted)] hover:border-[var(--danger)] hover:text-[var(--danger)]"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </button>
                              ) : null}

                              <button
                                type="button"
                                onClick={() => {
                                  onUseItemInScene(selectedItem);
                                  onClose();
                                }}
                                className="ml-auto inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-[11px] font-semibold text-[var(--accent)] transition hover:border-[var(--accent)] hover:bg-[var(--accent-soft)]"
                              >
                                <Sparkles className="h-3 w-3" />
                                <span>{t('Usar na Cena', 'Use in Scene', 'Utiliser en scène')}</span>
                              </button>
                            </div>

                            {!activeNpc &&
                            npcTransferOpen &&
                            selectedItem.equipSlot &&
                            livingCompanions.length > 0 &&
                            onEquipItemToNpc ? (
                              <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-[var(--accent)]/40 bg-[var(--bg-surface)] p-2 text-[11px]">
                                <span className="text-[var(--text-muted)]">{t('Equipar em:', 'Equip on:', 'Équiper sur :')}</span>
                                {livingCompanions.map((npc) => (
                                  <button
                                    key={npc.id}
                                    type="button"
                                    onClick={() => {
                                      onEquipItemToNpc(npc.id, selectedItem.id);
                                      setNpcTransferOpen(false);
                                    }}
                                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 text-[10px] font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                                  >
                                    {npc.name} ({t('CA', 'AC', 'CA')} {npc.armorClass ?? 12})
                                  </button>
                                ))}
                              </div>
                            ) : null}
                          </div>
                        ) : null}
                      </div>
                    );
                  })()
                ) : null}

                {/* Search + Sort + Category Filter + Forge Button */}
                <div className="flex shrink-0 flex-col gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative min-w-[140px] flex-1">
                      <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder={
                          storageTab === 'base'
                            ? t('Buscar no depósito da base...', 'Search base depot...', 'Rechercher dans la base...')
                            : t('Buscar na mochila...', 'Search pack...', 'Rechercher dans le sac...')
                        }
                        className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] py-1.5 pr-3 pl-8 text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none focus:border-[var(--accent)]"
                      />
                    </div>
                    <select
                      value={sortMode}
                      onChange={(e) => setSortMode(e.target.value as SortMode)}
                      className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                    >
                      <option value="equipped">{t('Ordenar: Equipados', 'Sort: Equipped', 'Trier : Équipés')}</option>
                      <option value="rarity">{t('Ordenar: Raridade', 'Sort: Rarity', 'Trier : Rareté')}</option>
                      <option value="value">{t(`Ordenar: Valor (${currencyLabel})`, `Sort: Value (${currencyLabel})`, `Trier : Valeur (${currencyLabel})`)}</option>
                      <option value="name">{t('Ordenar: Nome', 'Sort: Name', 'Trier : Nom')}</option>
                    </select>
                    {!isEnded && onUpsertItem ? (
                      <button
                        type="button"
                        onClick={() => (forgeOpen ? setForgeOpen(false) : openForgeForNew())}
                        className="inline-flex items-center gap-1 rounded-xl border border-[var(--accent)]/55 bg-[var(--accent-soft)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--accent)] transition hover:brightness-110"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>{t('Novo Item', 'New Item', 'Nouvel objet')}</span>
                      </button>
                    ) : null}
                  </div>

                  <div className="no-scrollbar flex flex-nowrap gap-1 overflow-x-auto pb-0.5">
                    {(
                      [
                        { id: 'all', label: t('Tudo', 'All', 'Tout') },
                        { id: 'weapon', label: t('Armas', 'Weapons', 'Armes') },
                        { id: 'armor', label: t('Armaduras', 'Armor', 'Armures') },
                        { id: 'accessory', label: t('Acessórios', 'Accessories', 'Accessoires') },
                        { id: 'consumable', label: t('Consumíveis', 'Consumables', 'Consommables') },
                        { id: 'relic', label: t('Relíquias', 'Relics', 'Reliques') },
                        { id: 'clue', label: t('Pistas/Outros', 'Clues/Other', 'Indices/Autres') },
                      ] as Array<{ id: PackFilter; label: string }>
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setFilter(f.id)}
                        className={`shrink-0 rounded-lg border px-2 py-1 text-[10px] font-semibold transition ${
                          filter === f.id
                            ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* INDEPENDENTLY SCROLLABLE ITEM GRID */}
                <div
                  onDragOver={(e) => {
                    if (isEnded || draggingPayload?.source !== 'slot') return;
                    e.preventDefault();
                    e.dataTransfer.dropEffect = 'move';
                    if (!dragOverPack) setDragOverPack(true);
                  }}
                  onDragLeave={() => {
                    if (dragOverPack) setDragOverPack(false);
                  }}
                  onDrop={(e) => {
                    if (isEnded || draggingPayload?.source !== 'slot') return;
                    e.preventDefault();
                    const itemId = draggingPayload.itemId;
                    setDraggingPayload(null);
                    setDragOverPack(false);
                    if (activeNpc && onUnequipItemFromNpc) {
                      onUnequipItemFromNpc(activeNpc.id, itemId);
                      setSelectedCompanionGearId(null);
                    } else {
                      onToggleEquipItem(itemId);
                    }
                  }}
                  className={`min-h-0 flex-1 overflow-y-auto rounded-2xl border bg-[var(--bg-canvas)]/45 p-3 transition ${
                    dragOverPack
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)]/35 ring-2 ring-[var(--accent)]'
                      : 'border-[var(--border-subtle)]'
                  }`}
                >
                  {filteredItems.length === 0 ? (
                    <div className="flex h-full min-h-[160px] flex-col items-center justify-center text-center text-xs text-[var(--text-muted)]">
                      {storageTab === 'base' ? (
                        <>
                          <Home className="mb-2 h-7 w-7 opacity-40" />
                          <span>{t('Nenhum item guardado no depósito da base ainda.', 'No items stored in base depot yet.', 'Aucun objet stocké dans le dépôt de la base.')}</span>
                          <span className="mt-1 text-[11px]">
                            {t(
                              'Use Auto-Organizar ou clique em Base em qualquer item da mochila.',
                              'Use Auto-Sort or click Base on any item in your pack.',
                              'Utilisez Tri auto ou cliquez sur Base sur n’importe quel objet.',
                            )}
                          </span>
                        </>
                      ) : (
                        <>
                          <Backpack className="mb-2 h-7 w-7 opacity-40" />
                          <span>{t('Nenhum item encontrado com este filtro.', 'No items match this filter.', 'Aucun objet ne correspond à ce filtre.')}</span>
                        </>
                      )}
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
                      {filteredItems.map((item) => {
                        const Icon = CATEGORY_ICON[item.category] ?? Backpack;
                        const rarity = RARITY_META[item.rarity ?? 'common'];
                        const isSelected = selectedItem?.id === item.id;
                        const microStat = item.dndStats?.weaponDice
                          ? `⚔️ ${item.dndStats.weaponDice}${item.dndStats.attackBonus ? ` +${item.dndStats.attackBonus}` : ''}`
                          : item.dndStats?.armorBaseAc
                            ? `🛡️ ${t('CA', 'AC', 'CA')} ${item.dndStats.armorBaseAc}`
                            : item.dndStats?.acBonus
                              ? `🛡️ +${item.dndStats.acBonus} ${t('CA', 'AC', 'CA')}`
                              : item.dndStats?.healDice
                                ? `💚 ${item.dndStats.healDice}`
                                : item.dndStats?.tempHpGrant
                                  ? `🩵 +${item.dndStats.tempHpGrant}`
                                  : typeof item.charges === 'number'
                                    ? `⚡ ${item.charges}`
                                    : null;

                        return (
                          <button
                            key={item.id}
                            type="button"
                            draggable={!isEnded && Boolean(item.equipSlot)}
                            onDragStart={(e) => {
                              if (isEnded || !item.equipSlot) return;
                              e.dataTransfer.effectAllowed = 'move';
                              e.dataTransfer.setData('text/plain', item.id);
                              setDraggingPayload({ source: 'pack', itemId: item.id });
                            }}
                            onDragEnd={() => {
                              setDraggingPayload(null);
                              setDragOverSlot(null);
                              setDragOverPack(false);
                            }}
                            onClick={() => setSelectedItemId(item.id)}
                            onDoubleClick={() => {
                              if (isEnded || !item.equipSlot) return;
                              if (activeNpc && onEquipItemToNpc) {
                                onEquipItemToNpc(activeNpc.id, item.id);
                              } else {
                                onToggleEquipItem(item.id);
                              }
                            }}
                            style={{
                              borderColor: isSelected
                                ? 'var(--accent)'
                                : item.rarity && item.rarity !== 'common'
                                  ? rarity.color
                                  : undefined,
                            }}
                            className={`relative flex flex-col items-center rounded-2xl border p-2.5 text-center transition ${
                              !isEnded && item.equipSlot ? 'cursor-grab active:cursor-grabbing' : ''
                            } ${
                              isSelected
                                ? 'bg-[var(--accent-soft)] shadow-md ring-1 ring-[var(--accent)]'
                                : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[var(--border-strong)]'
                            }`}
                          >
                            {item.equipped ? (
                              <span
                                title={`${t('Equipado em', 'Equipped on', 'Équipé sur')} ${player.name}`}
                                className="absolute top-1.5 left-1.5 z-10 inline-flex max-w-[64%] items-center gap-0.5 truncate rounded-full bg-[var(--accent)] px-1.5 py-0.5 text-[9px] font-bold text-[#111] shadow"
                              >
                                <Check className="h-2.5 w-2.5 shrink-0" />
                                <span className="truncate">
                                  {t('Em', 'On', 'Sur')} {player.name.split(' ')[0] || player.name}
                                </span>
                              </span>
                            ) : null}

                            {item.quantity > 1 ? (
                              <span className="font-mono-tech absolute top-2 right-2 rounded-md bg-[var(--bg-canvas)]/85 px-1.5 py-0.5 text-[10px] font-bold text-[var(--text-primary)]">
                                x{item.quantity}
                              </span>
                            ) : null}

                            <div
                              className="mt-0.5 flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-subtle)]"
                              style={{
                                color: rarity.color,
                                backgroundColor: rarity.bg,
                              }}
                            >
                              <Icon className="h-4 w-4" />
                            </div>

                            <span className="mt-1.5 line-clamp-2 text-[11px] leading-tight font-semibold text-[var(--text-primary)]">
                              {item.name}
                            </span>

                            {microStat ? (
                              <span className="font-mono-tech mt-1 rounded bg-[var(--bg-canvas)]/80 px-1.5 py-0.5 text-[9px] font-semibold text-[var(--text-primary)]">
                                {microStat}
                              </span>
                            ) : null}

                            <div className="mt-1 flex items-center gap-1.5 text-[9px] font-semibold uppercase">
                              <span style={{ color: rarity.color }}>{getRarityLabel(item.rarity ?? 'common', language)}</span>
                              {typeof item.value === 'number' && item.value > 0 ? (
                                <span className="font-mono-tech text-[#fbbf24]">
                                  · {item.value}
                                </span>
                              ) : null}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
