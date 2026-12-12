import type {
  ArmorCategory,
  AttributeId,
  DifficultyId,
  EquipSlot,
  InventoryItem,
  ItemCategory,
  ItemRarity,
  LanguageId,
  NpcRecord,
  PlayerState,
  RulesetId,
  WorldThemeId,
} from '../types/game';
import { getEquipSlotLabel, getItemWarningLabel } from '../i18n/catalogLocalizers.js';
import {
  computeArmorClass,
  computeMaxHpForRuleset,
  computeNpcCombatProfile,
  getAverageDiceRoll,
  getEffectiveProficiencyBonus,
} from './dnd52Rules.js';
import {
  ATTRIBUTE_KEYS,
  ATTRIBUTE_META,
  getAttributeModifier,
  getEffectiveAttributes,
  inferEquipSlotFromCategory,
  inferItemStorage,
} from './rpgSystem.js';

export const ITEM_CATEGORY_META: Record<
  ItemCategory,
  {
    label: string;
    short: string;
    color: string;
    defaultWeight: number;
    defaultBaseValue: number;
  }
> = {
  weapon: {
    label: 'Arma',
    short: 'Arma',
    color: '#f87171',
    defaultWeight: 1.8,
    defaultBaseValue: 35,
  },
  armor: {
    label: 'Armadura / Traje',
    short: 'Armadura',
    color: '#38bdf8',
    defaultWeight: 6.5,
    defaultBaseValue: 55,
  },
  shield: {
    label: 'Escudo / Defesa',
    short: 'Escudo',
    color: '#60a5fa',
    defaultWeight: 2.8,
    defaultBaseValue: 30,
  },
  accessory: {
    label: 'Acessório / Anel / Botas',
    short: 'Acessório',
    color: '#c084fc',
    defaultWeight: 0.4,
    defaultBaseValue: 45,
  },
  consumable: {
    label: 'Consumível / Poção',
    short: 'Consumível',
    color: '#4ade80',
    defaultWeight: 0.3,
    defaultBaseValue: 25,
  },
  tool: {
    label: 'Ferramenta / Tático',
    short: 'Ferramenta',
    color: '#94a3b8',
    defaultWeight: 1.2,
    defaultBaseValue: 20,
  },
  relic: {
    label: 'Relíquia / Artefato',
    short: 'Relíquia',
    color: '#fbbf24',
    defaultWeight: 0.6,
    defaultBaseValue: 90,
  },
  clue: {
    label: 'Pista / Documento',
    short: 'Pista',
    color: '#e879f9',
    defaultWeight: 0.1,
    defaultBaseValue: 5,
  },
  material: {
    label: 'Material / Componente',
    short: 'Material',
    color: '#a3e635',
    defaultWeight: 1.0,
    defaultBaseValue: 18,
  },
  misc: {
    label: 'Diversos',
    short: 'Diversos',
    color: '#cbd5e1',
    defaultWeight: 0.5,
    defaultBaseValue: 10,
  },
};

export const RARITY_VALUE_MULTIPLIER: Record<ItemRarity, number> = {
  common: 1,
  uncommon: 3,
  rare: 8,
  epic: 22,
  legendary: 60,
};

export function inferCategoryFromItem(item: Partial<InventoryItem>): ItemCategory {
  if (item.category && item.category !== 'tool' && item.category !== 'misc') {
    return item.category;
  }
  const n = (item.name ?? '').toLowerCase();
  const slot = item.equipSlot;
  if (
    item.dndStats?.armorCategory === 'shield' ||
    (slot === 'offhand' && /(escudo|shield|broquel)/i.test(n))
  ) {
    return 'shield';
  }
  if (
    slot === 'armor' ||
    (item.dndStats?.armorCategory && item.dndStats.armorCategory !== 'none') ||
    /(armadura|cota|placas|kevlar|colete|traje|coura[cç]a)/i.test(n)
  ) {
    return 'armor';
  }
  if (
    slot === 'ring' ||
    slot === 'accessory' ||
    slot === 'boots' ||
    /(anel|amuleto|colar|pingente|manto|capa|botas|grevas|ring|amulet|cloak|boots)/i.test(n)
  ) {
    return 'accessory';
  }
  if (item.dndStats?.weaponDice || slot === 'weapon') {
    return 'weapon';
  }
  if (item.dndStats?.healDice || item.dndStats?.tempHpGrant) {
    return 'consumable';
  }
  if (/(sucata|min[eé]rio|fragmento|liga|couro|ervas|reagente|pe[cç]as)/i.test(n)) {
    return 'material';
  }
  return item.category ?? 'misc';
}

/**
 * Normalizes and hydrates item defaults (category, slot, weight, value, and D&D stats)
 * while keeping backward compatibility with legacy saved items.
 */
export function enrichItemDefaults(
  item: InventoryItem,
  _theme?: WorldThemeId,
): InventoryItem {
  const rarity: ItemRarity = item.rarity ?? 'common';
  const category = inferCategoryFromItem(item);
  const catMeta = ITEM_CATEGORY_META[category] ?? ITEM_CATEGORY_META.misc;
  const equipSlot: EquipSlot | undefined =
    item.equipSlot ?? inferEquipSlotFromCategory(category, item.name);

  let dndStats = item.dndStats ? { ...item.dndStats } : undefined;
  if (category === 'weapon' && !dndStats?.weaponDice) {
    const isLight = /(adaga|faca|pistola|punhal|dagger|kunai)/i.test(item.name);
    const isHeavy = /(montante|machado grande|martelo de guerra|escopeta|rifle|greatsword|greataxe)/i.test(
      item.name,
    );
    dndStats = {
      ...dndStats,
      weaponDice: isHeavy ? '2d6' : isLight ? '1d6' : '1d8',
      damageType: dndStats?.damageType ?? 'slashing',
    };
  } else if (category === 'armor' && !dndStats?.armorBaseAc) {
    const isHeavy = /(placas|cota de malha|exoesqueleto|pesad|plate|chain mail)/i.test(
      item.name,
    );
    const isMedium = /(peitoral|escamas|kevlar|t[aá]tic|camis[aã]o|scale|breastplate)/i.test(
      item.name,
    );
    const cat: ArmorCategory = isHeavy ? 'heavy' : isMedium ? 'medium' : 'light';
    dndStats = {
      ...dndStats,
      armorCategory: cat,
      armorBaseAc: cat === 'heavy' ? 16 : cat === 'medium' ? 14 : 12,
    };
  } else if (category === 'shield' && !dndStats?.acBonus) {
    dndStats = {
      ...dndStats,
      armorCategory: 'shield',
      acBonus: 2,
    };
  } else if (category === 'consumable' && !dndStats?.healDice && !dndStats?.tempHpGrant) {
    dndStats = {
      ...dndStats,
      healDice: rarity === 'rare' ? '4d4+4' : rarity === 'uncommon' ? '3d4+3' : '2d4+2',
    };
  }

  const rarityMult = RARITY_VALUE_MULTIPLIER[rarity] ?? 1;
  const weight =
    typeof item.weight === 'number' && item.weight >= 0
      ? item.weight
      : catMeta.defaultWeight;
  const value =
    typeof item.value === 'number' && item.value >= 0
      ? item.value
      : Math.max(2, Math.round(catMeta.defaultBaseValue * rarityMult));

  return {
    ...item,
    category,
    rarity,
    equipSlot,
    storage: item.storage ?? inferItemStorage(item.name, category, item.quantity),
    weight,
    value,
    dndStats,
  };
}

export function computeSellPrice(item: InventoryItem): number {
  const baseVal =
    typeof item.value === 'number' && item.value > 0
      ? item.value
      : ITEM_CATEGORY_META[item.category]?.defaultBaseValue ?? 15;
  const rarityMult =
    typeof item.value === 'number' && item.value > 0
      ? 1
      : RARITY_VALUE_MULTIPLIER[item.rarity ?? 'common'] ?? 1;
  return Math.max(1, Math.round(baseVal * rarityMult * 0.5));
}

export function computeCarryLoad(player: PlayerState): {
  currentKg: number;
  maxKg: number;
  pct: number;
  encumbered: boolean;
} {
  const effAttrs = getEffectiveAttributes(player);
  const maxKg = Math.max(30, Math.round(effAttrs.str * 7.5));
  let currentKg = 0;
  for (const raw of player.inventory ?? []) {
    if (raw.storage === 'base' || raw.storage === 'vehicle') continue;
    const cat = raw.category ?? 'misc';
    const w =
      typeof raw.weight === 'number'
        ? raw.weight
        : ITEM_CATEGORY_META[cat]?.defaultWeight ?? 0.5;
    currentKg += w * Math.max(1, raw.quantity ?? 1);
  }
  const rounded = Math.round(currentKg * 10) / 10;
  const pct = Math.max(0, Math.min(100, Math.round((rounded / maxKg) * 100)));
  return {
    currentKg: rounded,
    maxKg,
    pct,
    encumbered: rounded > maxKg,
  };
}

export interface ItemComparisonResult {
  canCompare: boolean;
  replacesItem?: InventoryItem;
  currentAc: number;
  nextAc: number;
  deltaAc: number;
  currentMaxHp: number;
  nextMaxHp: number;
  deltaHp: number;
  currentAttackBonus?: number;
  nextAttackBonus?: number;
  deltaAtk?: number;
  currentWeaponDice?: string;
  nextWeaponDice?: string;
  avgDamageDelta?: number;
  attributeDeltas: Array<{
    attr: AttributeId;
    label: string;
    delta: number;
  }>;
  warnings: string[];
}

function getWeaponStatInfo(
  item: InventoryItem | undefined,
  player: PlayerState,
  difficulty?: DifficultyId,
): { atkBonus: number; dice: string; avgDmg: number } {
  const attrs = getEffectiveAttributes(player);
  const pb = getEffectiveProficiencyBonus(player.level, difficulty);
  if (!item) {
    const strMod = getAttributeModifier(attrs.str);
    return { atkBonus: pb + strMod, dice: '1d4', avgDmg: Math.max(1, 2.5 + strMod) };
  }
  const props = item.dndStats?.properties ?? [];
  const isFinesse = props.includes('finesse');
  const isRanged = props.includes('ranged');
  const mod = isRanged
    ? getAttributeModifier(attrs.dex)
    : isFinesse
      ? Math.max(getAttributeModifier(attrs.str), getAttributeModifier(attrs.dex))
      : getAttributeModifier(attrs.str);
  const dice = item.dndStats?.weaponDice ?? '1d8';
  const magicAtk = item.dndStats?.attackBonus ?? 0;
  const magicDmg = item.dndStats?.damageBonus ?? magicAtk;
  return {
    atkBonus: pb + mod + magicAtk,
    dice,
    avgDmg: Math.max(1, getAverageDiceRoll(dice) + mod + magicDmg),
  };
}

export function compareItemWithEquipped(
  item: InventoryItem,
  player: PlayerState,
  ruleset: 'dnd5e_2024' | 'mythos_legacy' = 'dnd5e_2024',
  difficulty?: DifficultyId,
  lang: LanguageId = 'pt-BR',
): ItemComparisonResult {
  if (!item.equipSlot || item.equipped) {
    return {
      canCompare: false,
      currentAc: computeArmorClass(player).ac,
      nextAc: computeArmorClass(player).ac,
      deltaAc: 0,
      currentMaxHp: player.maxVigor,
      nextMaxHp: player.maxVigor,
      deltaHp: 0,
      attributeDeltas: [],
      warnings: [],
    };
  }

  const equippingTwoHanded =
    item.equipSlot === 'weapon' &&
    Boolean(item.dndStats?.properties?.includes('two_handed'));
  const equippingShield =
    item.equipSlot === 'offhand' &&
    (item.dndStats?.armorCategory === 'shield' || item.category === 'shield');

  const replacesItem = player.inventory.find(
    (i) => i.equipped && i.equipSlot === item.equipSlot && i.id !== item.id,
  );
  const offhandToUnequip = equippingTwoHanded
    ? player.inventory.find((i) => i.equipped && i.equipSlot === 'offhand')
    : undefined;
  const twoHandToUnequip = equippingShield
    ? player.inventory.find(
        (i) =>
          i.equipped &&
          i.equipSlot === 'weapon' &&
          i.dndStats?.properties?.includes('two_handed'),
      )
    : undefined;

  const simulatedInventory = player.inventory.map((i) => {
    if (i.id === item.id) return { ...i, equipped: true };
    if (replacesItem && i.id === replacesItem.id) return { ...i, equipped: false };
    if (offhandToUnequip && i.id === offhandToUnequip.id) return { ...i, equipped: false };
    if (twoHandToUnequip && i.id === twoHandToUnequip.id) return { ...i, equipped: false };
    return i;
  });

  const simulatedPlayer: PlayerState = {
    ...player,
    inventory: simulatedInventory,
  };

  const curAcInfo = computeArmorClass(player);
  const nextAcInfo = computeArmorClass(simulatedPlayer);
  const curMaxHp = computeMaxHpForRuleset(ruleset, player, difficulty);
  const nextMaxHp = computeMaxHpForRuleset(ruleset, simulatedPlayer, difficulty);

  const curEffAttrs = getEffectiveAttributes(player);
  const nextEffAttrs = getEffectiveAttributes(simulatedPlayer);
  const attributeDeltas: ItemComparisonResult['attributeDeltas'] = [];
  for (const key of ATTRIBUTE_KEYS) {
    const diff = nextEffAttrs[key] - curEffAttrs[key];
    if (diff !== 0) {
      attributeDeltas.push({
        attr: key,
        label: ATTRIBUTE_META[key].short[lang],
        delta: diff,
      });
    }
  }

  let currentAttackBonus: number | undefined;
  let nextAttackBonus: number | undefined;
  let deltaAtk: number | undefined;
  let currentWeaponDice: string | undefined;
  let nextWeaponDice: string | undefined;
  let avgDamageDelta: number | undefined;

  if (item.equipSlot === 'weapon') {
    const curWeapon = player.inventory.find((i) => i.equipped && i.equipSlot === 'weapon');
    const curInfo = getWeaponStatInfo(curWeapon, player, difficulty);
    const nextInfo = getWeaponStatInfo(item, simulatedPlayer, difficulty);
    currentAttackBonus = curInfo.atkBonus;
    nextAttackBonus = nextInfo.atkBonus;
    deltaAtk = nextInfo.atkBonus - curInfo.atkBonus;
    currentWeaponDice = curInfo.dice;
    nextWeaponDice = nextInfo.dice;
    avgDamageDelta = Math.round((nextInfo.avgDmg - curInfo.avgDmg) * 10) / 10;
  }

  const wMsg = getItemWarningLabel(lang);
  const warnings: string[] = [];
  if (replacesItem) {
    warnings.push(
      wMsg.replaces(replacesItem.name, getEquipSlotLabel(item.equipSlot, lang)),
    );
  }
  if (offhandToUnequip) {
    warnings.push(wMsg.unequipTwoHanded(offhandToUnequip.name));
  }
  if (twoHandToUnequip) {
    warnings.push(wMsg.unequipShieldNeedsHand(twoHandToUnequip.name));
  }
  if (nextAcInfo.stealthDisadvantage && !curAcInfo.stealthDisadvantage) {
    warnings.push(wMsg.stealthDisadvantage());
  }
  if (nextAcInfo.lacksStrReq) {
    warnings.push(wMsg.lacksStrReq());
  }
  if (nextAcInfo.nonProficientArmor && !curAcInfo.nonProficientArmor) {
    warnings.push(wMsg.nonProficientArmor());
  }
  if (ruleset === 'dnd5e_2024' && item.dndStats?.requiresAttunement) {
    const attunedExcludingReplaced = simulatedInventory.filter(
      (i) => i.equipped && i.dndStats?.requiresAttunement,
    ).length;
    if (attunedExcludingReplaced > 3) {
      warnings.push(wMsg.exceedsAttunement());
    }
  }

  return {
    canCompare: true,
    replacesItem,
    currentAc: curAcInfo.ac,
    nextAc: nextAcInfo.ac,
    deltaAc: nextAcInfo.ac - curAcInfo.ac,
    currentMaxHp: curMaxHp,
    nextMaxHp,
    deltaHp: nextMaxHp - curMaxHp,
    currentAttackBonus,
    nextAttackBonus,
    deltaAtk,
    currentWeaponDice,
    nextWeaponDice,
    avgDamageDelta,
    attributeDeltas,
    warnings,
  };
}

export function compareItemForNpc(
  item: InventoryItem,
  npc: NpcRecord,
  playerName: string,
  ruleset: RulesetId | undefined = 'dnd5e_2024',
  difficulty?: DifficultyId,
  lang: LanguageId = 'pt-BR',
): ItemComparisonResult {
  const curProf = computeNpcCombatProfile(npc, ruleset, difficulty);
  if (!item.equipSlot) {
    return {
      canCompare: false,
      currentAc: curProf.ac,
      nextAc: curProf.ac,
      deltaAc: 0,
      currentMaxHp: curProf.maxHp,
      nextMaxHp: curProf.maxHp,
      deltaHp: 0,
      attributeDeltas: [],
      warnings: [],
    };
  }

  const currentGear = npc.equippedItems ?? [];
  const equippingTwoHanded =
    item.equipSlot === 'weapon' &&
    Boolean(item.dndStats?.properties?.includes('two_handed'));
  const equippingShield =
    item.equipSlot === 'offhand' &&
    (item.dndStats?.armorCategory === 'shield' || item.category === 'shield');

  const replacesItem = currentGear.find(
    (g) => g.equipSlot === item.equipSlot && g.id !== item.id,
  );
  const offhandToUnequip = equippingTwoHanded
    ? currentGear.find((g) => g.equipSlot === 'offhand')
    : undefined;
  const twoHandToUnequip = equippingShield
    ? currentGear.find(
        (g) => g.equipSlot === 'weapon' && g.dndStats?.properties?.includes('two_handed'),
      )
    : undefined;

  const simulatedGear: InventoryItem[] = [
    ...currentGear.filter((g) => {
      if (replacesItem && g.id === replacesItem.id) return false;
      if (offhandToUnequip && g.id === offhandToUnequip.id) return false;
      if (twoHandToUnequip && g.id === twoHandToUnequip.id) return false;
      return g.equipSlot !== item.equipSlot;
    }),
    { ...item, equipped: true, quantity: 1 },
  ];

  const simulatedNpc: NpcRecord = {
    ...npc,
    equippedItems: simulatedGear,
  };
  const nextProf = computeNpcCombatProfile(simulatedNpc, ruleset, difficulty);

  const attributeDeltas: ItemComparisonResult['attributeDeltas'] = [];
  for (const key of ATTRIBUTE_KEYS) {
    const diff = nextProf.effectiveAttrs[key] - curProf.effectiveAttrs[key];
    if (diff !== 0) {
      attributeDeltas.push({
        attr: key,
        label: ATTRIBUTE_META[key].short[lang],
        delta: diff,
      });
    }
  }

  const wMsg = getItemWarningLabel(lang);
  const warnings: string[] = [];
  if (item.equipped && item.quantity <= 1) {
    warnings.push(wMsg.heroEquippedTransfer(playerName));
  }
  if (replacesItem) {
    warnings.push(
      wMsg.replaces(`${replacesItem.name} (${npc.name})`, getEquipSlotLabel(item.equipSlot, lang)),
    );
  }
  if (offhandToUnequip) {
    warnings.push(wMsg.unequipTwoHanded(`${offhandToUnequip.name} (${npc.name})`));
  }
  if (twoHandToUnequip) {
    warnings.push(wMsg.unequipShieldNeedsHand(`${twoHandToUnequip.name} (${npc.name})`));
  }

  return {
    canCompare: true,
    replacesItem,
    currentAc: curProf.ac,
    nextAc: nextProf.ac,
    deltaAc: nextProf.ac - curProf.ac,
    currentMaxHp: curProf.maxHp,
    nextMaxHp: nextProf.maxHp,
    deltaHp: nextProf.maxHp - curProf.maxHp,
    currentAttackBonus: item.equipSlot === 'weapon' ? curProf.attackBonus : undefined,
    nextAttackBonus: item.equipSlot === 'weapon' ? nextProf.attackBonus : undefined,
    deltaAtk:
      item.equipSlot === 'weapon' ? nextProf.attackBonus - curProf.attackBonus : undefined,
    currentWeaponDice: item.equipSlot === 'weapon' ? curProf.damageDice : undefined,
    nextWeaponDice: item.equipSlot === 'weapon' ? nextProf.damageDice : undefined,
    attributeDeltas,
    warnings,
  };
}

export interface CuratedItemTemplate {
  key: string;
  item: Omit<InventoryItem, 'id'>;
}

export function getCuratedItemTemplates(theme: WorldThemeId): CuratedItemTemplate[] {
  const isTech = theme === 'cyberpunk';
  const isModern = theme === 'zombies' || theme === 'apocalyptic' || theme === 'mystery';

  return [
    {
      key: 'weapon_masterwork',
      item: {
        name: isTech
          ? 'Katana Térmica +1'
          : isModern
            ? 'Carabina Tática +1'
            : 'Espada Longa Rúnica +1',
        category: 'weapon',
        quantity: 1,
        rarity: 'uncommon',
        equipSlot: 'weapon',
        storage: 'carry',
        weight: 1.6,
        value: 140,
        note: '+1 em jogadas de ataque e dano. Arma refinada com maestria tática.',
        dndStats: {
          weaponDice: '1d8',
          versatileDice: '1d10',
          damageType: isModern && !isTech ? 'piercing' : 'slashing',
          properties: isModern && !isTech ? ['ranged', 'two_handed'] : ['versatile'],
          mastery: 'sap',
          attackBonus: 1,
          damageBonus: 1,
        },
      },
    },
    {
      key: 'armor_medium',
      item: {
        name: isTech
          ? 'Jaqueta Balística Subdérmica'
          : isModern
            ? 'Colete Kevlar Reforçado'
            : 'Peitoral de Escamas Élfico',
        category: 'armor',
        quantity: 1,
        rarity: 'uncommon',
        equipSlot: 'armor',
        storage: 'carry',
        weight: 7.0,
        value: 160,
        note: 'CA Base 14 + DES (máx. +2) sem penalidade de furtividade.',
        dndStats: {
          armorCategory: 'medium',
          armorBaseAc: 14,
          stealthDisadvantage: false,
        },
      },
    },
    {
      key: 'shield_bastion',
      item: {
        name: isTech
          ? 'Escudo Defletor de Energia'
          : isModern
            ? 'Escudo Tático Leve'
            : 'Escudo do Bastião +1',
        category: 'shield',
        quantity: 1,
        rarity: 'rare',
        equipSlot: 'offhand',
        storage: 'carry',
        weight: 2.5,
        value: 260,
        note: 'Concede +3 de CA total enquanto empunhado na mão secundária.',
        dndStats: {
          armorCategory: 'shield',
          acBonus: 3,
        },
      },
    },
    {
      key: 'boots_wind',
      item: {
        name: isTech
          ? 'Botas Cinéticas de Propulsão'
          : isModern
            ? 'Coturnos de Infiltração Leve'
            : 'Botas da Alvorada',
        category: 'accessory',
        quantity: 1,
        rarity: 'rare',
        equipSlot: 'boots',
        storage: 'carry',
        weight: 0.9,
        value: 240,
        note: 'Aumenta mobilidade (+10 pés) e agilidade (+1 DES).',
        bonuses: { dex: 1 },
        dndStats: {
          speedBonus: 10,
          requiresAttunement: true,
        },
      },
    },
    {
      key: 'ring_protection',
      item: {
        name: isTech
          ? 'Anel Neural de Campo Estático'
          : isModern
            ? 'Selo Balístico de Titânio'
            : 'Anel de Proteção +1',
        category: 'accessory',
        quantity: 1,
        rarity: 'rare',
        equipSlot: 'ring',
        storage: 'carry',
        weight: 0.1,
        value: 320,
        note: '+1 CA e +1 em Constituição enquanto sintonizado.',
        bonuses: { con: 1 },
        dndStats: {
          acBonus: 1,
          requiresAttunement: true,
        },
      },
    },
    {
      key: 'amulet_vital',
      item: {
        name: isTech
          ? 'Implante Cardíaco Bio-Regen'
          : isModern
            ? 'Med-Tag de Emergência'
            : 'Amuleto de Vitalidade',
        category: 'accessory',
        quantity: 1,
        rarity: 'rare',
        equipSlot: 'accessory',
        storage: 'carry',
        weight: 0.2,
        value: 290,
        note: '+6 PV Máx e +1 SAB.',
        bonuses: { wis: 1, maxVigor: 6 },
        dndStats: { requiresAttunement: true },
      },
    },
    {
      key: 'potion_superior',
      item: {
        name: isTech
          ? 'Injetor Nanomédico Avançado'
          : isModern
            ? 'Kit Trauma Militar'
            : 'Poção de Cura Maior',
        category: 'consumable',
        quantity: 2,
        rarity: 'uncommon',
        storage: 'carry',
        weight: 0.3,
        value: 75,
        note: 'Ação Bônus: recupera 4d4+4 PV imediatamente.',
        dndStats: { healDice: '4d4+4' },
      },
    },
    {
      key: 'elixir_shield',
      item: {
        name: isTech
          ? 'Cápsula de Pele de Grafeno'
          : isModern
            ? 'Estimulante de Adrenalina'
            : 'Elixir de Fôlego Férreo',
        category: 'consumable',
        quantity: 1,
        rarity: 'uncommon',
        storage: 'carry',
        weight: 0.2,
        value: 65,
        note: 'Concede 1d8+4 Pontos de Vida Temporários para absorver impactos.',
        dndStats: { tempHpGrant: '1d8+4' },
      },
    },
    {
      key: 'relic_charges',
      item: {
        name: isTech
          ? 'Núcleo EMP Portátil'
          : isModern
            ? 'Sinalizador Tático de Elite'
            : 'Varinha de Fulgor Arcano',
        category: 'relic',
        quantity: 1,
        rarity: 'rare',
        equipSlot: 'utility',
        storage: 'carry',
        weight: 0.5,
        value: 280,
        charges: 3,
        maxCharges: 3,
        note: 'Relíquia com 3 cargas táticas utilizáveis em cena ou combate.',
        dndStats: {
          spellGranted: 'Chama Sagrada / Pulso Tático',
          requiresAttunement: false,
        },
      },
    },
  ];
}
