import {
  DND_BACKGROUNDS,
  DND_CLASSES,
  DND_CONDITIONS,
  DND_FEATS,
  DND_SKILLS,
  DND_SPECIES,
  DND_SPELLS,
  DND_WEAPON_MASTERIES,
  OFFICIAL_DC_LADDER,
  THEME_VOCABULARY,
} from '../data/dnd52Catalog.js';
import {
  ALLY_DIRECTIVE_META,
  CLASH_ARCHETYPE_META,
} from '../engine/clashSystem.js';
import {
  BOND_RANK_META,
  CAMP_INTERACTION_META,
  ROMANCE_STATUS_META,
} from '../engine/bondSystem.js';
import { ITEM_CATEGORY_META } from '../engine/itemSystem.js';
import {
  FACTION_HIERARCHY_STYLE_META,
  FACTION_TREATY_META,
  ORG_ARCHETYPE_META,
  ORG_DIVISION_META,
  ORG_HIERARCHY_STRUCTURE_META,
  ORG_OPERATION_KIND_META,
  ORG_OUTPOST_SPECIALTY_META,
  ORG_POLICY_META,
  ORG_RANK_LABELS,
  ORG_RANK_META,
} from '../engine/orgSystem.js';
import {
  BG3_BUILD_PRESETS,
  EQUIP_SLOT_LABEL,
  LOCATION_KIND_META,
  LOCATION_STATUS_META,
  RARITY_META,
  RELATIONSHIP_META,
  TIME_ADVANCE_MODE_META,
} from '../engine/rpgSystem.js';
import type {
  BondRank,
  CampInteractionKind,
  ClashAllyDirective,
  ClashArchetype,
  ClashZone,
  DndBackgroundId,
  DndClassId,
  DndConditionId,
  DndSkillId,
  DndSpeciesId,
  EquipSlot,
  FactionHierarchyStyle,
  FactionTreaty,
  ItemCategory,
  ItemRarity,
  LanguageId,
  LocationKind,
  LocationStatus,
  OrgDivisionId,
  OrgHierarchyStructure,
  OrgOperationKind,
  OrgOutpostSpecialty,
  OrgRank,
  OrganizationArchetype,
  RelationshipTier,
  RomanceStatus,
  SupplyType,
  TimeAdvanceMode,
  WeaponMasteryId,
  WorldThemeId,
} from '../types/game';
import { pickLang } from './pure.js';

/* ============================================================================
 * 1. RPG SYSTEM ENUMS & META
 * ========================================================================== */

const EQUIP_SLOT_TRANSLATIONS: Record<EquipSlot, { en: string; fr: string }> = {
  weapon: { en: 'Main Hand', fr: 'Arme Principale' },
  offhand: { en: 'Off-Hand', fr: 'Main Gauche' },
  head: { en: 'Head', fr: 'Tête' },
  armor: { en: 'Armor / Outfit', fr: 'Armure / Tenue' },
  boots: { en: 'Boots', fr: 'Bottes' },
  accessory: { en: 'Accessory / Amulet', fr: 'Accessoire / Amulette' },
  ring: { en: 'Ring', fr: 'Anneau' },
  utility: { en: 'Utility / Belt', fr: 'Utilitaire / Ceinture' },
};

export function getEquipSlotLabel(slot: EquipSlot, lang: LanguageId): string {
  if (lang === 'pt-BR') return EQUIP_SLOT_LABEL[slot];
  return EQUIP_SLOT_TRANSLATIONS[slot]?.[lang] ?? EQUIP_SLOT_LABEL[slot];
}

const RARITY_TRANSLATIONS: Record<ItemRarity, { en: string; fr: string }> = {
  common: { en: 'Common', fr: 'Commun' },
  uncommon: { en: 'Uncommon', fr: 'Peu commun' },
  rare: { en: 'Rare', fr: 'Rare' },
  epic: { en: 'Epic', fr: 'Épique' },
  legendary: { en: 'Legendary', fr: 'Légendaire' },
};

export function getRarityLabel(rarity: ItemRarity, lang: LanguageId): string {
  if (lang === 'pt-BR') return RARITY_META[rarity].label;
  return RARITY_TRANSLATIONS[rarity]?.[lang] ?? RARITY_META[rarity].label;
}

const RELATIONSHIP_TRANSLATIONS: Record<RelationshipTier, { en: string; fr: string }> = {
  stranger: { en: 'Stranger', fr: 'Inconnu' },
  acquaintance: { en: 'Acquaintance', fr: 'Connaissance' },
  friend: { en: 'Friend', fr: 'Ami(e)' },
  close: { en: 'Close', fr: 'Proche' },
  romance: { en: 'Romance ♥', fr: 'Romance ♥' },
  partner: { en: 'Partner ♥', fr: 'Partenaire ♥' },
  rival: { en: 'Rival', fr: 'Rival(e)' },
  enemy: { en: 'Enemy', fr: 'Ennemi(e)' },
};

export function getRelationshipLabel(tier: RelationshipTier, lang: LanguageId): string {
  if (lang === 'pt-BR') return RELATIONSHIP_META[tier].label;
  return RELATIONSHIP_TRANSLATIONS[tier]?.[lang] ?? RELATIONSHIP_META[tier].label;
}

const LOCATION_KIND_TRANSLATIONS: Record<LocationKind, { en: string; fr: string }> = {
  city: { en: 'City', fr: 'Ville' },
  safehouse: { en: 'Safehouse', fr: 'Refuge' },
  dungeon: { en: 'Dungeon', fr: 'Donjon' },
  secret: { en: 'Secret', fr: 'Secret' },
  market: { en: 'Market', fr: 'Commerce' },
  wilderness: { en: 'Wilds', fr: 'Terres Sauvages' },
};

export function getLocationKindLabel(kind: LocationKind, lang: LanguageId): string {
  if (lang === 'pt-BR') return LOCATION_KIND_META[kind].label;
  return LOCATION_KIND_TRANSLATIONS[kind]?.[lang] ?? LOCATION_KIND_META[kind].label;
}

const LOCATION_STATUS_TRANSLATIONS: Record<LocationStatus, { en: string; fr: string }> = {
  unexplored: { en: 'Unexplored', fr: 'Inexploré' },
  explored: { en: 'Explored', fr: 'Exploré' },
  cleared: { en: 'Cleared ✓', fr: 'Nettoyé ✓' },
};

export function getLocationStatusLabel(status: LocationStatus, lang: LanguageId): string {
  if (lang === 'pt-BR') return LOCATION_STATUS_META[status].label;
  return LOCATION_STATUS_TRANSLATIONS[status]?.[lang] ?? LOCATION_STATUS_META[status].label;
}

const TIME_ADVANCE_TRANSLATIONS: Record<
  TimeAdvanceMode,
  { en: { label: string; desc: string }; fr: { label: string; desc: string } }
> = {
  ai_auto: {
    en: {
      label: 'Automatic (AI)',
      desc: 'AI estimates how many minutes or hours passed on each action.',
    },
    fr: {
      label: 'Automatique (IA)',
      desc: 'L’IA estime les minutes ou heures écoulées après chaque action.',
    },
  },
  fixed_step: {
    en: {
      label: 'Fixed Step',
      desc: 'Each turn advances by the exact interval you choose.',
    },
    fr: {
      label: 'Pas Fixe',
      desc: 'Chaque tour avance exactement de l’intervalle choisi.',
    },
  },
  manual: {
    en: {
      label: 'Manual',
      desc: 'The clock only moves when you advance it here or rest.',
    },
    fr: {
      label: 'Manuel',
      desc: 'L’horloge n’avance que lorsque vous le faites ici ou lors d’un repos.',
    },
  },
};

export function getTimeAdvanceMeta(mode: TimeAdvanceMode, lang: LanguageId) {
  if (lang === 'pt-BR') return TIME_ADVANCE_MODE_META[mode];
  return TIME_ADVANCE_TRANSLATIONS[mode]?.[lang] ?? TIME_ADVANCE_MODE_META[mode];
}

const SUPPLY_TRANSLATIONS: {
  fantasy: Record<SupplyType, { en: { label: string; unit: string }; fr: { label: string; unit: string } }>;
  modern: Record<SupplyType, { en: { label: string; unit: string }; fr: { label: string; unit: string } }>;
} = {
  fantasy: {
    ammo: { en: { label: 'Arrows & Charges', unit: 'pcs' }, fr: { label: 'Flèches & Charges', unit: 'u.' } },
    fuel: { en: { label: 'Oil & Firewood', unit: 'pcs' }, fr: { label: 'Huile & Bois', unit: 'u.' } },
    food: { en: { label: 'Rations & Water', unit: 'days' }, fr: { label: 'Rations & Eau', unit: 'j.' } },
    meds: { en: { label: 'Potions & Herbs', unit: 'doses' }, fr: { label: 'Potions & Herbes', unit: 'doses' } },
    materials: { en: { label: 'Ore & Parts', unit: 'pcs' }, fr: { label: 'Minerai & Pièces', unit: 'u.' } },
  },
  modern: {
    ammo: { en: { label: 'Ammo', unit: 'rds' }, fr: { label: 'Munitions', unit: 'u.' } },
    fuel: { en: { label: 'Fuel', unit: 'gal.' }, fr: { label: 'Carburant', unit: 'gal.' } },
    food: { en: { label: 'Food & Water', unit: 'days' }, fr: { label: 'Nourriture & Eau', unit: 'j.' } },
    meds: { en: { label: 'Medicine', unit: 'kits' }, fr: { label: 'Soins', unit: 'kits' } },
    materials: { en: { label: 'Materials & Parts', unit: 'pcs' }, fr: { label: 'Matériaux & Pièces', unit: 'u.' } },
  },
};

export function getLocalizedSupplyLabel(
  theme: WorldThemeId,
  supply: SupplyType,
  lang: LanguageId,
): { label: string; unit: string } | null {
  if (lang === 'pt-BR') return null;
  const bucket = theme === 'fantasy' ? SUPPLY_TRANSLATIONS.fantasy : SUPPLY_TRANSLATIONS.modern;
  return bucket[supply]?.[lang] ?? null;
}

const ITEM_CATEGORY_TRANSLATIONS: Record<
  ItemCategory,
  { en: { label: string; short: string }; fr: { label: string; short: string } }
> = {
  weapon: { en: { label: 'Weapon', short: 'Weapon' }, fr: { label: 'Arme', short: 'Arme' } },
  armor: { en: { label: 'Armor / Outfit', short: 'Armor' }, fr: { label: 'Armure / Tenue', short: 'Armure' } },
  shield: { en: { label: 'Shield / Defense', short: 'Shield' }, fr: { label: 'Bouclier / Défense', short: 'Bouclier' } },
  accessory: { en: { label: 'Accessory / Ring / Boots', short: 'Accessory' }, fr: { label: 'Accessoire / Anneau / Bottes', short: 'Access.' } },
  consumable: { en: { label: 'Consumable / Potion', short: 'Consumable' }, fr: { label: 'Consommable / Potion', short: 'Conso.' } },
  tool: { en: { label: 'Tool / Tactical', short: 'Tool' }, fr: { label: 'Outil / Tactique', short: 'Outil' } },
  relic: { en: { label: 'Relic / Artifact', short: 'Relic' }, fr: { label: 'Relique / Artefact', short: 'Relique' } },
  clue: { en: { label: 'Clue / Document', short: 'Clue' }, fr: { label: 'Indice / Document', short: 'Indice' } },
  material: { en: { label: 'Material / Part', short: 'Material' }, fr: { label: 'Matériau / Composant', short: 'Matériau' } },
  misc: { en: { label: 'Miscellaneous', short: 'Misc' }, fr: { label: 'Divers', short: 'Divers' } },
};

export function getItemCategoryText(cat: ItemCategory, lang: LanguageId): { label: string; short: string } {
  if (lang === 'pt-BR') {
    const m = ITEM_CATEGORY_META[cat];
    return { label: m.label, short: m.short };
  }
  return ITEM_CATEGORY_TRANSLATIONS[cat]?.[lang] ?? { label: ITEM_CATEGORY_META[cat].label, short: ITEM_CATEGORY_META[cat].short };
}

const BUILD_PRESET_TRANSLATIONS: Record<
  string,
  { en: { label: string; summary: string }; fr: { label: string; summary: string } }
> = {
  strategist: {
    en: {
      label: 'Strategist / Investigator',
      summary: 'Sharp mind and high perception, ordinary physique (STR 8).',
    },
    fr: {
      label: 'Stratège / Enquêteur',
      summary: 'Esprit vif et haute perception, physique ordinaire (FOR 8).',
    },
  },
  survivor: {
    en: {
      label: 'Survivor / Stealth',
      summary: 'Honed reflexes, marksmanship, and instinct; moderate strength.',
    },
    fr: {
      label: 'Survivant / Furtif',
      summary: 'Réflexes affûtés, tir et instinct ; force modérée.',
    },
  },
  athlete: {
    en: {
      label: 'Athlete / Bruiser',
      summary: 'Dominant strength and grit, frontline physical build.',
    },
    fr: {
      label: 'Athlète / Combattant',
      summary: 'Force et endurance dominantes, profil de première ligne.',
    },
  },
  diplomat: {
    en: {
      label: 'Diplomat / Leader',
      summary: 'Magnetic charisma and social insight, ordinary civilian build.',
    },
    fr: {
      label: 'Diplomate / Meneur',
      summary: 'Charisme magnétique et lecture sociale, physique civil commun.',
    },
  },
};

export function getBg3PresetText(id: string, lang: LanguageId) {
  const base = BG3_BUILD_PRESETS.find((p) => p.id === id) ?? BG3_BUILD_PRESETS[0];
  if (lang === 'pt-BR') return { label: base.label, summary: base.summary };
  return BUILD_PRESET_TRANSLATIONS[id]?.[lang] ?? { label: base.label, summary: base.summary };
}

/* ============================================================================
 * 2. D&D 5e (2024 / SRD 5.2) CATALOG LOCALIZERS
 * ========================================================================== */

const DC_LADDER_TRANSLATIONS: Record<number, { en: string; fr: string }> = {
  5: { en: 'Very Easy', fr: 'Très Facile' },
  10: { en: 'Easy', fr: 'Facile' },
  15: { en: 'Medium', fr: 'Moyen' },
  20: { en: 'Hard', fr: 'Difficile' },
  25: { en: 'Very Hard', fr: 'Très Difficile' },
  30: { en: 'Nearly Impossible', fr: 'Quasi Impossible' },
};

export function getDcLabel(dc: number, lang: LanguageId): string {
  const found = OFFICIAL_DC_LADDER.find((d) => d.dc === dc);
  if (lang === 'pt-BR') return found?.label ?? `CD ${dc}`;
  return DC_LADDER_TRANSLATIONS[dc]?.[lang] ?? found?.label ?? `DC ${dc}`;
}

const SKILL_TRANSLATIONS: Record<
  DndSkillId,
  {
    en: { label: string; shortLabel: string };
    fr: { label: string; shortLabel: string };
  }
> = {
  acrobatics: { en: { label: 'Acrobatics', shortLabel: 'Acrobatics' }, fr: { label: 'Acrobaties', shortLabel: 'Acrobaties' } },
  animal_handling: { en: { label: 'Animal Handling', shortLabel: 'Animals' }, fr: { label: 'Dressage', shortLabel: 'Dressage' } },
  arcana: { en: { label: 'Arcana', shortLabel: 'Arcana' }, fr: { label: 'Arcanes', shortLabel: 'Arcanes' } },
  athletics: { en: { label: 'Athletics', shortLabel: 'Athletics' }, fr: { label: 'Athlétisme', shortLabel: 'Athlétisme' } },
  deception: { en: { label: 'Deception', shortLabel: 'Deception' }, fr: { label: 'Tromperie', shortLabel: 'Tromperie' } },
  history: { en: { label: 'History', shortLabel: 'History' }, fr: { label: 'Histoire', shortLabel: 'Histoire' } },
  insight: { en: { label: 'Insight', shortLabel: 'Insight' }, fr: { label: 'Perspicacité', shortLabel: 'Perspic.' } },
  intimidation: { en: { label: 'Intimidation', shortLabel: 'Intimid.' }, fr: { label: 'Intimidation', shortLabel: 'Intimid.' } },
  investigation: { en: { label: 'Investigation', shortLabel: 'Investig.' }, fr: { label: 'Investigation', shortLabel: 'Enquête' } },
  medicine: { en: { label: 'Medicine', shortLabel: 'Medicine' }, fr: { label: 'Médecine', shortLabel: 'Médecine' } },
  nature: { en: { label: 'Nature', shortLabel: 'Nature' }, fr: { label: 'Nature', shortLabel: 'Nature' } },
  perception: { en: { label: 'Perception', shortLabel: 'Perception' }, fr: { label: 'Perception', shortLabel: 'Perception' } },
  performance: { en: { label: 'Performance', shortLabel: 'Perform.' }, fr: { label: 'Représentation', shortLabel: 'Spectacle' } },
  persuasion: { en: { label: 'Persuasion', shortLabel: 'Persuasion' }, fr: { label: 'Persuasion', shortLabel: 'Persuasion' } },
  religion: { en: { label: 'Religion', shortLabel: 'Religion' }, fr: { label: 'Religion', shortLabel: 'Religion' } },
  sleight_of_hand: { en: { label: 'Sleight of Hand', shortLabel: 'Sleight' }, fr: { label: 'Escamotage', shortLabel: 'Escamot.' } },
  stealth: { en: { label: 'Stealth', shortLabel: 'Stealth' }, fr: { label: 'Discrétion', shortLabel: 'Discrét.' } },
  survival: { en: { label: 'Survival', shortLabel: 'Survival' }, fr: { label: 'Survie', shortLabel: 'Survie' } },
};

const SKILL_THEMED_TRANSLATIONS: Partial<
  Record<
    DndSkillId,
    Partial<
      Record<
        WorldThemeId,
        {
          en: { label: string; shortLabel: string };
          fr: { label: string; shortLabel: string };
        }
      >
    >
  >
> = {
  animal_handling: {
    cyberpunk: { en: { label: 'Drones & Vehicles', shortLabel: 'Drones' }, fr: { label: 'Drones & Véhicules', shortLabel: 'Drones' } },
    zombies: { en: { label: 'Vehicles & Beasts', shortLabel: 'Vehicles' }, fr: { label: 'Véhicules & Bêtes', shortLabel: 'Véhicules' } },
    apocalyptic: { en: { label: 'Beasts & Engines', shortLabel: 'Engines' }, fr: { label: 'Bêtes & Moteurs', shortLabel: 'Moteurs' } },
  },
  arcana: {
    cyberpunk: { en: { label: 'Systems & Net', shortLabel: 'Net/Hack' }, fr: { label: 'Systèmes & Réseau', shortLabel: 'Net/Hack' } },
    mystery: { en: { label: 'Occult & Ciphers', shortLabel: 'Occult' }, fr: { label: 'Occulte & Chiffres', shortLabel: 'Occulte' } },
    zombies: { en: { label: 'Science & Pathogens', shortLabel: 'Science' }, fr: { label: 'Science & Pathogènes', shortLabel: 'Science' } },
    apocalyptic: { en: { label: 'Old-World Tech', shortLabel: 'Old Tech' }, fr: { label: 'Tech Ancienne', shortLabel: 'Tech Anc.' } },
  },
  religion: {
    cyberpunk: { en: { label: 'Corp Lore & Cults', shortLabel: 'Corp Cult' }, fr: { label: 'Culture Corp & Cultes', shortLabel: 'Cult. Corp' } },
    mystery: { en: { label: 'Theology & Sects', shortLabel: 'Sects' }, fr: { label: 'Théologie & Sectes', shortLabel: 'Sectes' } },
    zombies: { en: { label: 'Ethics & Factions', shortLabel: 'Factions' }, fr: { label: 'Éthique & Factions', shortLabel: 'Factions' } },
    apocalyptic: { en: { label: 'Wasteland Creeds', shortLabel: 'Creeds' }, fr: { label: 'Croyances des Terres', shortLabel: 'Croyances' } },
  },
};

export function getSkillText(
  skillId: DndSkillId,
  theme: WorldThemeId,
  useClassic: boolean,
  short: boolean,
  lang: LanguageId,
): string {
  const sk = DND_SKILLS[skillId];
  if (lang === 'pt-BR') {
    if (!useClassic && theme !== 'fantasy' && sk.themed?.[theme]) {
      return short ? sk.themed[theme]!.shortLabel : sk.themed[theme]!.label;
    }
    return short ? sk.shortLabel : sk.label;
  }
  if (!useClassic && theme !== 'fantasy') {
    const themed = SKILL_THEMED_TRANSLATIONS[skillId]?.[theme]?.[lang];
    if (themed) return short ? themed.shortLabel : themed.label;
  }
  const base = SKILL_TRANSLATIONS[skillId]?.[lang];
  if (base) return short ? base.shortLabel : base.label;
  return short ? sk.shortLabel : sk.label;
}

const CONDITION_TRANSLATIONS: Record<
  DndConditionId,
  {
    en: { label: string; shortLabel: string; summary: string };
    fr: { label: string; shortLabel: string; summary: string };
  }
> = {
  blinded: {
    en: { label: 'Blinded', shortLabel: 'Blind', summary: 'Disadvantage on attacks; attacks against you have Advantage.' },
    fr: { label: 'Aveuglé', shortLabel: 'Aveug.', summary: 'Désavantage aux attaques ; attaques contre vous avec Avantage.' },
  },
  charmed: {
    en: { label: 'Charmed', shortLabel: 'Charm', summary: 'Cannot attack the charmer; charmer has social Advantage.' },
    fr: { label: 'Charmé', shortLabel: 'Charm.', summary: 'Ne peut attaquer le charmeur ; le charmeur a l’Avantage social.' },
  },
  deafened: {
    en: { label: 'Deafened', shortLabel: 'Deaf', summary: 'Automatically fails checks requiring hearing.' },
    fr: { label: 'Assourdi', shortLabel: 'Sourd', summary: 'Échec automatique aux tests basés sur l’ouïe.' },
  },
  frightened: {
    en: { label: 'Frightened', shortLabel: 'Fear', summary: 'Disadvantage on attacks and checks while source is in sight.' },
    fr: { label: 'Effrayé', shortLabel: 'Peur', summary: 'Désavantage aux attaques et tests tant que la source est visible.' },
  },
  grappled: {
    en: { label: 'Grappled', shortLabel: 'Grap.', summary: 'Speed reduced to 0; cannot switch tactical columns.' },
    fr: { label: 'Agrippé', shortLabel: 'Agrip.', summary: 'Vitesse réduite à 0 ; impossible de changer de colonne.' },
  },
  incapacitated: {
    en: { label: 'Incapacitated', shortLabel: 'Incap.', summary: 'No Actions, Bonus Actions, or Reactions; loses Concentration.' },
    fr: { label: 'Incapable d’agir', shortLabel: 'Incap.', summary: 'Aucune Action, Action Bonus ou Réaction ; perd la Concentration.' },
  },
  invisible: {
    en: { label: 'Invisible', shortLabel: 'Invis.', summary: 'Advantage on attacks & Initiative; attacks against you have Disadvantage.' },
    fr: { label: 'Invisible', shortLabel: 'Invis.', summary: 'Avantage aux attaques & Initiative ; attaques contre vous avec Désavantage.' },
  },
  paralyzed: {
    en: { label: 'Paralyzed', shortLabel: 'Paral.', summary: 'Incapacitated, fails STR/DEX saves, attacks have Advantage & melee auto-crits.' },
    fr: { label: 'Paralysé', shortLabel: 'Paral.', summary: 'Incapable d’agir, échoue FOR/DEX, attaques avec Avantage et mêlée critique.' },
  },
  petrified: {
    en: { label: 'Petrified', shortLabel: 'Petrif.', summary: 'Turned to stone; incapacitated, resistant to all damage.' },
    fr: { label: 'Pétrifié', shortLabel: 'Pétrif.', summary: 'Changé en pierre ; incapable d’agir, résistant à tous les dégâts.' },
  },
  poisoned: {
    en: { label: 'Poisoned', shortLabel: 'Poison', summary: 'Disadvantage on attack rolls and ability checks.' },
    fr: { label: 'Empoisonné', shortLabel: 'Poison', summary: 'Désavantage aux jets d’attaque et tests de caractéristique.' },
  },
  prone: {
    en: { label: 'Prone', shortLabel: 'Prone', summary: 'Disadvantage on attacks; melee against you has Advantage, ranged has Disadvantage.' },
    fr: { label: 'À terre', shortLabel: 'À terre', summary: 'Désavantage aux attaques ; mêlée contre vous avec Avantage, distance Désavantage.' },
  },
  restrained: {
    en: { label: 'Restrained', shortLabel: 'Restr.', summary: 'Speed 0, Disadvantage on attacks & DEX; attacks against you have Advantage.' },
    fr: { label: 'Entravé', shortLabel: 'Entr.', summary: 'Vitesse 0, Désavantage aux attaques et DEX ; attaques contre vous avec Avantage.' },
  },
  stunned: {
    en: { label: 'Stunned', shortLabel: 'Stun', summary: 'Incapacitated, fails STR/DEX saves; attacks against you have Advantage.' },
    fr: { label: 'Étourdi', shortLabel: 'Étourd.', summary: 'Incapable d’agir, échoue FOR/DEX ; attaques contre vous avec Avantage.' },
  },
  unconscious: {
    en: { label: 'Unconscious', shortLabel: 'Uncons.', summary: '0 HP / Prone / Incapacitated; rolls Death Saves (DC 10).' },
    fr: { label: 'Inconscient', shortLabel: 'Incons.', summary: '0 PV / À terre / Incapable d’agir ; jets contre la mort (DD 10).' },
  },
};

export function getConditionText(condId: DndConditionId, lang: LanguageId) {
  const base = DND_CONDITIONS[condId];
  if (lang === 'pt-BR') return { label: base.label, shortLabel: base.shortLabel, summary: base.summary };
  return CONDITION_TRANSLATIONS[condId]?.[lang] ?? { label: base.label, shortLabel: base.shortLabel, summary: base.summary };
}

const MASTERY_TRANSLATIONS: Record<
  WeaponMasteryId,
  {
    en: { label: string; shortLabel: string; summary: string };
    fr: { label: string; shortLabel: string; summary: string };
  }
> = {
  cleave: {
    en: { label: 'Cleave', shortLabel: 'Cleave', summary: '1×/turn: on melee hit, also strike a nearby 2nd foe (weapon die, no mod).' },
    fr: { label: 'Enchaînement', shortLabel: 'Enchaîn.', summary: '1×/tour : en mêlée, touche un 2e ennemi proche (dé de l’arme).' },
  },
  graze: {
    en: { label: 'Graze', shortLabel: 'Graze', summary: 'Even on a miss, deal damage equal to your ability modifier (min 0).' },
    fr: { label: 'Éraflure', shortLabel: 'Érafl.', summary: 'Même sur un échec, inflige des dégâts égaux au modificateur (min. 0).' },
  },
  nick: {
    en: { label: 'Nick', shortLabel: 'Nick', summary: '1×/turn dual-wielding light weapons: extra strike in Action without Bonus Action.' },
    fr: { label: 'Estafilade', shortLabel: 'Estaf.', summary: '1×/tour à deux armes légères : frappe bonus sans Action Bonus.' },
  },
  push: {
    en: { label: 'Push', shortLabel: 'Push', summary: 'On hit, push target 1 tactical column back (VAN → MID → REAR).' },
    fr: { label: 'Repousser', shortLabel: 'Repous.', summary: 'À l’impact, repousse la cible d’1 colonne (VAN → CEN → ARR).' },
  },
  sap: {
    en: { label: 'Sap', shortLabel: 'Sap', summary: 'On hit, target has Disadvantage on its next attack roll.' },
    fr: { label: 'Affaiblir', shortLabel: 'Affaib.', summary: 'À l’impact, impose le Désavantage à la prochaine attaque ennemie.' },
  },
  slow: {
    en: { label: 'Slow', shortLabel: 'Slow', summary: 'On hit, reduce target speed and pressure until your next turn.' },
    fr: { label: 'Ralentir', shortLabel: 'Ralent.', summary: 'À l’impact, réduit la vitesse et la pression ennemie jusqu’au tour suivant.' },
  },
  topple: {
    en: { label: 'Topple', shortLabel: 'Topple', summary: 'Target makes CON Save (DC 8 + PB + mod) or falls Prone.' },
    fr: { label: 'Renverser', shortLabel: 'Renvers.', summary: 'JdS CON (DD 8 + BM + mod) ou la cible tombe À terre.' },
  },
  vex: {
    en: { label: 'Vex', shortLabel: 'Vex', summary: 'On dealing damage, gain Advantage on your next attack against that target.' },
    fr: { label: 'Harcèlement', shortLabel: 'Harcel.', summary: 'En infligeant des dégâts, gagne l’Avantage à la prochaine attaque sur cette cible.' },
  },
};

export function getMasteryText(id: WeaponMasteryId, lang: LanguageId) {
  const base = DND_WEAPON_MASTERIES[id];
  if (lang === 'pt-BR') return { label: base.label, shortLabel: base.shortLabel, summary: base.summary };
  return MASTERY_TRANSLATIONS[id]?.[lang] ?? { label: base.label, shortLabel: base.shortLabel, summary: base.summary };
}

const CLASS_TRANSLATIONS: Record<
  DndClassId,
  {
    en: {
      label: string;
      shortLabel: string;
      summary: string;
      themed: Record<WorldThemeId, { label: string; shortLabel: string }>;
    };
    fr: {
      label: string;
      shortLabel: string;
      summary: string;
      themed: Record<WorldThemeId, { label: string; shortLabel: string }>;
    };
  }
> = {
  fighter: {
    en: {
      label: 'Fighter',
      shortLabel: 'Fighter',
      summary: 'Master of weapons and tactics: high AC, Second Wind, Action Surge, and 3 Masteries.',
      themed: {
        fantasy: { label: 'Fighter', shortLabel: 'Fighter' },
        cyberpunk: { label: 'Solo Mercenary', shortLabel: 'Solo' },
        mystery: { label: 'Combatant', shortLabel: 'Fighter' },
        zombies: { label: 'Tactical Soldier', shortLabel: 'Soldier' },
        apocalyptic: { label: 'Road Warrior', shortLabel: 'Road War.' },
      },
    },
    fr: {
      label: 'Guerrier',
      shortLabel: 'Guerrier',
      summary: 'Maître des armes et tactiques : haute CA, Second Souffle, Sursaut et 3 Maîtrises.',
      themed: {
        fantasy: { label: 'Guerrier', shortLabel: 'Guerrier' },
        cyberpunk: { label: 'Mercenaire Solo', shortLabel: 'Solo' },
        mystery: { label: 'Combattant', shortLabel: 'Combatt.' },
        zombies: { label: 'Soldat Tactique', shortLabel: 'Soldat' },
        apocalyptic: { label: 'Guerrier de la Route', shortLabel: 'Routier' },
      },
    },
  },
  barbarian: {
    en: {
      label: 'Barbarian',
      shortLabel: 'Barbarian',
      summary: 'Largest Hit Die (d12), Rage physical resistance, and Unarmored Defense (10+DEX+CON).',
      themed: {
        fantasy: { label: 'Barbarian', shortLabel: 'Barbarian' },
        cyberpunk: { label: 'Chrome Berserker', shortLabel: 'Chrome' },
        mystery: { label: 'Brawler', shortLabel: 'Brawler' },
        zombies: { label: 'Wrecker', shortLabel: 'Wrecker' },
        apocalyptic: { label: 'Colossus', shortLabel: 'Colossus' },
      },
    },
    fr: {
      label: 'Barbare',
      shortLabel: 'Barbare',
      summary: 'Plus grand Dé de Vie (d12), Rage résistante et Défense sans Armure (10+DEX+CON).',
      themed: {
        fantasy: { label: 'Barbare', shortLabel: 'Barbare' },
        cyberpunk: { label: 'Berserker Chrome', shortLabel: 'Chrome' },
        mystery: { label: 'Bagarreur', shortLabel: 'Bagar.' },
        zombies: { label: 'Démolisseur', shortLabel: 'Démol.' },
        apocalyptic: { label: 'Colosse', shortLabel: 'Colosse' },
      },
    },
  },
  rogue: {
    en: {
      label: 'Rogue',
      shortLabel: 'Rogue',
      summary: '4 skills + Expertise (2×PB), explosive Sneak Attack (+Xd6), and Cunning Action.',
      themed: {
        fantasy: { label: 'Rogue', shortLabel: 'Rogue' },
        cyberpunk: { label: 'Infiltrator', shortLabel: 'Infiltr.' },
        mystery: { label: 'Noir Spy', shortLabel: 'Spy' },
        zombies: { label: 'Scout', shortLabel: 'Scout' },
        apocalyptic: { label: 'Scavenger', shortLabel: 'Raider' },
      },
    },
    fr: {
      label: 'Roublard',
      shortLabel: 'Roublard',
      summary: '4 compétences + Expertise (2×BM), Attaque Sournoise (+Xd6) et Ruse.',
      themed: {
        fantasy: { label: 'Roublard', shortLabel: 'Roublard' },
        cyberpunk: { label: 'Infiltrateur', shortLabel: 'Infiltr.' },
        mystery: { label: 'Espion Noir', shortLabel: 'Espion' },
        zombies: { label: 'Éclaireur', shortLabel: 'Éclaireur' },
        apocalyptic: { label: 'Pillard', shortLabel: 'Pillard' },
      },
    },
  },
  wizard: {
    en: {
      label: 'Wizard',
      shortLabel: 'Wizard',
      summary: 'Versatile INT caster: Shield (+5 AC), Magic Missile, Fireball, and Arcane Recovery.',
      themed: {
        fantasy: { label: 'Wizard', shortLabel: 'Wizard' },
        cyberpunk: { label: 'Netrunner', shortLabel: 'Netrunner' },
        mystery: { label: 'Occultist', shortLabel: 'Occultist' },
        zombies: { label: 'Scientist', shortLabel: 'Scientist' },
        apocalyptic: { label: 'Engineer', shortLabel: 'Engineer' },
      },
    },
    fr: {
      label: 'Magicien',
      shortLabel: 'Magicien',
      summary: 'Lanceur INT polyvalent : Bouclier (+5 CA), Projectiles Magiques, Boule de Feu.',
      themed: {
        fantasy: { label: 'Magicien', shortLabel: 'Magicien' },
        cyberpunk: { label: 'Netrunner', shortLabel: 'Netrunner' },
        mystery: { label: 'Occultiste', shortLabel: 'Occultiste' },
        zombies: { label: 'Scientifique', shortLabel: 'Scientif.' },
        apocalyptic: { label: 'Ingénieur', shortLabel: 'Ingénieur' },
      },
    },
  },
  cleric: {
    en: {
      label: 'Cleric',
      shortLabel: 'Cleric',
      summary: 'WIS divine pillar: armor + shield, strong heals (2d8/2d4), and Channel Divinity.',
      themed: {
        fantasy: { label: 'Cleric', shortLabel: 'Cleric' },
        cyberpunk: { label: 'Medtech', shortLabel: 'Medtech' },
        mystery: { label: 'Forensic Doctor', shortLabel: 'Medic' },
        zombies: { label: 'Paramedic', shortLabel: 'Paramedic' },
        apocalyptic: { label: 'Healer', shortLabel: 'Healer' },
      },
    },
    fr: {
      label: 'Clerc',
      shortLabel: 'Clerc',
      summary: 'Pilier divin SAG : armure + bouclier, soins puissants (2d8/2d4) et Canalisation.',
      themed: {
        fantasy: { label: 'Clerc', shortLabel: 'Clerc' },
        cyberpunk: { label: 'Medtech', shortLabel: 'Medtech' },
        mystery: { label: 'Médecin Légiste', shortLabel: 'Médecin' },
        zombies: { label: 'Secouriste', shortLabel: 'Secour.' },
        apocalyptic: { label: 'Guérisseur', shortLabel: 'Guéris.' },
      },
    },
  },
  ranger: {
    en: {
      label: 'Ranger',
      shortLabel: 'Ranger',
      summary: 'Marksman & tracker with d10 HP, Hunter’s Mark (+1d6), 2 Lv.1 spell slots, 2 Masteries.',
      themed: {
        fantasy: { label: 'Ranger', shortLabel: 'Ranger' },
        cyberpunk: { label: 'Bounty Hunter', shortLabel: 'Hunter' },
        mystery: { label: 'Tracker', shortLabel: 'Tracker' },
        zombies: { label: 'Z-Hunter', shortLabel: 'Hunter' },
        apocalyptic: { label: 'Wasteland Scout', shortLabel: 'Scout' },
      },
    },
    fr: {
      label: 'Rôdeur',
      shortLabel: 'Rôdeur',
      summary: 'Tireur & pisteur d10 PV, Marque du Chasseur (+1d6), 2 emplacements Niv.1, 2 Maîtrises.',
      themed: {
        fantasy: { label: 'Rôdeur', shortLabel: 'Rôdeur' },
        cyberpunk: { label: 'Chasseur Primes', shortLabel: 'Chasseur' },
        mystery: { label: 'Pisteur', shortLabel: 'Pisteur' },
        zombies: { label: 'Chasseur Z', shortLabel: 'Chasseur' },
        apocalyptic: { label: 'Éclaireur Terres', shortLabel: 'Éclaireur' },
      },
    },
  },
  paladin: {
    en: {
      label: 'Paladin',
      shortLabel: 'Paladin',
      summary: 'Armored champion: Lay on Hands (Bonus), Divine Smite (+2d8), and 2 Lv.1 slots.',
      themed: {
        fantasy: { label: 'Paladin', shortLabel: 'Paladin' },
        cyberpunk: { label: 'Corp Sentinel', shortLabel: 'Sentinel' },
        mystery: { label: 'Chief Inspector', shortLabel: 'Inspector' },
        zombies: { label: 'Protector', shortLabel: 'Protector' },
        apocalyptic: { label: 'Templar', shortLabel: 'Templar' },
      },
    },
    fr: {
      label: 'Paladin',
      shortLabel: 'Paladin',
      summary: 'Champion blindé : Imposition des Mains (Bonus), Châtiment Divin (+2d8), 2 emplacements.',
      themed: {
        fantasy: { label: 'Paladin', shortLabel: 'Paladin' },
        cyberpunk: { label: 'Sentinelle Corp', shortLabel: 'Sentinelle' },
        mystery: { label: 'Inspecteur-Chef', shortLabel: 'Inspecteur' },
        zombies: { label: 'Protecteur', shortLabel: 'Protect.' },
        apocalyptic: { label: 'Templier', shortLabel: 'Templier' },
      },
    },
  },
  bard: {
    en: {
      label: 'Bard',
      shortLabel: 'Bard',
      summary: 'Social & CHA support master: Bardic Inspiration, Jack of All Trades (Lv.2), control.',
      themed: {
        fantasy: { label: 'Bard', shortLabel: 'Bard' },
        cyberpunk: { label: 'Rockerboy', shortLabel: 'Rocker' },
        mystery: { label: 'Orator / Socialite', shortLabel: 'Orator' },
        zombies: { label: 'Shelter Leader', shortLabel: 'Leader' },
        apocalyptic: { label: 'Herald', shortLabel: 'Herald' },
      },
    },
    fr: {
      label: 'Barde',
      shortLabel: 'Barde',
      summary: 'Maître social CHA : Inspiration Bardique, Touche-à-tout (Niv.2) et contrôle.',
      themed: {
        fantasy: { label: 'Barde', shortLabel: 'Barde' },
        cyberpunk: { label: 'Rockerboy', shortLabel: 'Rocker' },
        mystery: { label: 'Orateur / Mondain', shortLabel: 'Orateur' },
        zombies: { label: 'Chef de Refuge', shortLabel: 'Meneur' },
        apocalyptic: { label: 'Héraut', shortLabel: 'Héraut' },
      },
    },
  },
  monk: {
    en: {
      label: 'Monk',
      shortLabel: 'Monk',
      summary: 'Extreme speed, Unarmored Defense (10+DEX+WIS), Focus Points, and Flurry of Blows.',
      themed: {
        fantasy: { label: 'Monk', shortLabel: 'Monk' },
        cyberpunk: { label: 'Cyber-Monk', shortLabel: 'C-Monk' },
        mystery: { label: 'Pugilist', shortLabel: 'Pugilist' },
        zombies: { label: 'Martial Artist', shortLabel: 'Martial' },
        apocalyptic: { label: 'Dust Ascetic', shortLabel: 'Ascetic' },
      },
    },
    fr: {
      label: 'Moine',
      shortLabel: 'Moine',
      summary: 'Vitesse extrême, Défense sans Armure (10+DEX+SAG), Points de Ki et Déluge.',
      themed: {
        fantasy: { label: 'Moine', shortLabel: 'Moine' },
        cyberpunk: { label: 'Cyber-Moine', shortLabel: 'C-Moine' },
        mystery: { label: 'Pugiliste', shortLabel: 'Pugiliste' },
        zombies: { label: 'Artiste Martial', shortLabel: 'Martial' },
        apocalyptic: { label: 'Ascète des Cendres', shortLabel: 'Ascète' },
      },
    },
  },
  druid: {
    en: {
      label: 'Druid',
      shortLabel: 'Druid',
      summary: 'Primal WIS guardian: terrain control, healing, and Wild Shape (Temporary HP).',
      themed: {
        fantasy: { label: 'Druid', shortLabel: 'Druid' },
        cyberpunk: { label: 'Bio-Hacker', shortLabel: 'Bio-Hack' },
        mystery: { label: 'Naturalist', shortLabel: 'Natural.' },
        zombies: { label: 'Survivalist', shortLabel: 'Survivor' },
        apocalyptic: { label: 'Hermit', shortLabel: 'Hermit' },
      },
    },
    fr: {
      label: 'Druide',
      shortLabel: 'Druide',
      summary: 'Gardien primordial SAG : contrôle du terrain, soins et Forme Sauvage (PV Temp).',
      themed: {
        fantasy: { label: 'Druide', shortLabel: 'Druide' },
        cyberpunk: { label: 'Bio-Hacker', shortLabel: 'Bio-Hack' },
        mystery: { label: 'Naturaliste', shortLabel: 'Natural.' },
        zombies: { label: 'Survivaliste', shortLabel: 'Surviv.' },
        apocalyptic: { label: 'Ermite', shortLabel: 'Ermite' },
      },
    },
  },
  sorcerer: {
    en: {
      label: 'Sorcerer',
      shortLabel: 'Sorcerer',
      summary: 'Innate CHA magic with CON save proficiency (strong Concentration!), Innate Sorcery, Metamagic.',
      themed: {
        fantasy: { label: 'Sorcerer', shortLabel: 'Sorcer.' },
        cyberpunk: { label: 'Psi-Tech', shortLabel: 'Psi-Tech' },
        mystery: { label: 'Medium', shortLabel: 'Medium' },
        zombies: { label: 'Improviser', shortLabel: 'Improv.' },
        apocalyptic: { label: 'Mutant', shortLabel: 'Mutant' },
      },
    },
    fr: {
      label: 'Ensorceleur',
      shortLabel: 'Ensorc.',
      summary: 'Magie innée CHA avec maîtrise CON (Concentration solide), Sorcellerie & Métamagie.',
      themed: {
        fantasy: { label: 'Ensorceleur', shortLabel: 'Ensorc.' },
        cyberpunk: { label: 'Psi-Tech', shortLabel: 'Psi-Tech' },
        mystery: { label: 'Médium', shortLabel: 'Médium' },
        zombies: { label: 'Improvisateur', shortLabel: 'Improv.' },
        apocalyptic: { label: 'Mutant', shortLabel: 'Mutant' },
      },
    },
  },
  warlock: {
    en: {
      label: 'Warlock',
      shortLabel: 'Warlock',
      summary: 'Eldritch Blast (1d10 Force) and Pact Magic slots that recharge 100% every Short Rest!',
      themed: {
        fantasy: { label: 'Warlock', shortLabel: 'Warlock' },
        cyberpunk: { label: 'AI Pact', shortLabel: 'AI Pact' },
        mystery: { label: 'Invoker', shortLabel: 'Invoker' },
        zombies: { label: 'Zealot', shortLabel: 'Zealot' },
        apocalyptic: { label: 'Shaman', shortLabel: 'Shaman' },
      },
    },
    fr: {
      label: 'Occultiste',
      shortLabel: 'Occult.',
      summary: 'Décharge Occulte (1d10 Force) et Magie de Pacte rechargée 100% à chaque Repos Court !',
      themed: {
        fantasy: { label: 'Occultiste', shortLabel: 'Occult.' },
        cyberpunk: { label: 'Pacte IA', shortLabel: 'Pacte IA' },
        mystery: { label: 'Invocateur', shortLabel: 'Invoc.' },
        zombies: { label: 'Zélote', shortLabel: 'Zélote' },
        apocalyptic: { label: 'Chaman', shortLabel: 'Chaman' },
      },
    },
  },
};

export function getClassText(
  classId: DndClassId,
  theme: WorldThemeId,
  useClassic: boolean,
  short: boolean,
  lang: LanguageId,
): { label: string; summary: string } {
  const cls = DND_CLASSES[classId] ?? DND_CLASSES.fighter;
  if (lang === 'pt-BR') {
    const label = useClassic || theme === 'fantasy'
      ? (short ? cls.shortLabel : cls.label)
      : (short ? cls.themed[theme].shortLabel : cls.themed[theme].label);
    return { label, summary: cls.summary };
  }
  const t = CLASS_TRANSLATIONS[classId]?.[lang];
  if (!t) return { label: short ? cls.shortLabel : cls.label, summary: cls.summary };
  const label = useClassic || theme === 'fantasy'
    ? (short ? t.shortLabel : t.label)
    : (short ? t.themed[theme].shortLabel : t.themed[theme].label);
  return { label, summary: t.summary };
}

const SUBCLASS_TRANSLATIONS: Record<
  string,
  {
    en: { label: string; summary: string; bonusFeatureLabel: string };
    fr: { label: string; summary: string; bonusFeatureLabel: string };
  }
> = {
  champion: {
    en: { label: 'Champion', summary: 'Critical hits on 19–20 and remarkable athleticism.', bonusFeatureLabel: 'Improved Critical (19–20)' },
    fr: { label: 'Champion', summary: 'Coups critiques sur 19–20 et athlétisme exceptionnel.', bonusFeatureLabel: 'Critique Amélioré (19–20)' },
  },
  vanguard_tactician: {
    en: { label: 'Vanguard Tactician', summary: 'Boosts squad defense and battlefield control.', bonusFeatureLabel: '+1 AC for Vanguard allies' },
    fr: { label: 'Stratège d’Avant-Garde', summary: 'Renforce la défense du groupe et le contrôle.', bonusFeatureLabel: '+1 CA aux alliés d’Avant-Garde' },
  },
  berserker: {
    en: { label: 'Berserker', summary: 'Brutal extra damage while Raging.', bonusFeatureLabel: '+2d6 damage in Rage' },
    fr: { label: 'Berserker', summary: 'Dégâts supplémentaires brutaux pendant la Rage.', bonusFeatureLabel: '+2d6 dégâts en Rage' },
  },
  iron_colossus: {
    en: { label: 'Iron Colossus', summary: 'Absorbs heavy impacts and shields the frontline.', bonusFeatureLabel: '+PB Temp HP on Rage' },
    fr: { label: 'Colosse de Fer', summary: 'Absorbe les coups lourds et protège la ligne de front.', bonusFeatureLabel: '+BM PV Temp à l’activation de Rage' },
  },
  thief: {
    en: { label: 'Thief', summary: 'Fast Hands and lethal vertical agility.', bonusFeatureLabel: 'Use Items/Terrain as Bonus' },
    fr: { label: 'Voleur', summary: 'Mains Lestes et agilité létale.', bonusFeatureLabel: 'Objets/Terrain en Action Bonus' },
  },
  night_blade: {
    en: { label: 'Nightblade', summary: 'Advantage on the opening strike of combat.', bonusFeatureLabel: 'Advantage in Round 1' },
    fr: { label: 'Lame Nocturne', summary: 'Avantage sur la première frappe du combat.', bonusFeatureLabel: 'Avantage au Round 1' },
  },
  evoker: {
    en: { label: 'Evoker', summary: 'Sculpts area spells to shield allies and boosts elemental damage.', bonusFeatureLabel: '+INT to Evocation damage' },
    fr: { label: 'Évocateur', summary: 'Sculpte les sorts de zone et augmente les dégâts élémentaires.', bonusFeatureLabel: '+INT dégâts d’Évocation' },
  },
  chronist: {
    en: { label: 'Chronist', summary: 'Adds INT to Initiative and bends combat odds.', bonusFeatureLabel: '+INT to Initiative' },
    fr: { label: 'Chronomancien', summary: 'Ajoute INT à l’Initiative et manipule les probabilités.', bonusFeatureLabel: '+INT à l’Initiative' },
  },
  life_domain: {
    en: { label: 'Life Domain', summary: 'Healing spells gain extra HP and heavy armor mastery.', bonusFeatureLabel: '+3 extra HP on heals' },
    fr: { label: 'Domaine de la Vie', summary: 'Soins renforcés et armure lourde.', bonusFeatureLabel: '+3 PV bonus aux soins' },
  },
  warden_light: {
    en: { label: 'Dawn Warden', summary: 'Radiates light that weakens enemy strikes.', bonusFeatureLabel: '+1d6 radiant 1×/turn' },
    fr: { label: 'Gardien de l’Aube', summary: 'Irradie une lumière affaiblissant les ennemis.', bonusFeatureLabel: '+1d6 radiant 1×/tour' },
  },
  hunter: {
    en: { label: 'Hunter', summary: 'Colossus Slayer (+1d8 against wounded targets).', bonusFeatureLabel: '+1d8 vs wounded foe' },
    fr: { label: 'Chasseur', summary: 'Tueur de Colosses (+1d8 contre cibles blessées).', bonusFeatureLabel: '+1d8 vs cible blessée' },
  },
  frontier_sniper: {
    en: { label: 'Frontier Sniper', summary: 'Ignores cover and range penalties.', bonusFeatureLabel: '+2 ranged attack' },
    fr: { label: 'Tireur d’Élite', summary: 'Ignore les malus de couverture et portée.', bonusFeatureLabel: '+2 attaque à distance' },
  },
  devotion: {
    en: { label: 'Oath of Devotion', summary: 'Sacred Weapon adds CHA to attack rolls.', bonusFeatureLabel: '+CHA to Sacred Attack' },
    fr: { label: 'Serment de Dévotion', summary: 'Arme Sacrée ajoute CHA aux jets d’attaque.', bonusFeatureLabel: '+CHA à l’Attaque Sacrée' },
  },
  iron_oath: {
    en: { label: 'Iron Oath', summary: 'Protective aura shielding allies from harm.', bonusFeatureLabel: '+1 AC & Saving Throws' },
    fr: { label: 'Serment de Fer', summary: 'Aura protectrice réduisant les dégâts aux alliés.', bonusFeatureLabel: '+1 CA et Sauvegardes' },
  },
  lore: {
    en: { label: 'College of Lore', summary: 'Cutting Words weaken enemy attack rolls.', bonusFeatureLabel: 'Reaction lowers foe attack' },
    fr: { label: 'Collège du Savoir', summary: 'Mots Cinglants réduit l’attaque ennemie.', bonusFeatureLabel: 'Réaction réduit attaque ennemie' },
  },
  commander_voice: {
    en: { label: 'Voice of Command', summary: 'Inspired allies deal extra bonus damage.', bonusFeatureLabel: '+1d6 damage for allies' },
    fr: { label: 'Voix de Commandement', summary: 'Les alliés inspirés infligent des dégâts bonus.', bonusFeatureLabel: '+1d6 dégâts pour alliés' },
  },
  open_hand: {
    en: { label: 'Open Hand', summary: 'Knocks targets Prone or pushes them with Flurry of Blows.', bonusFeatureLabel: 'Flurry applies Prone/Push' },
    fr: { label: 'Voie de la Main Ouverte', summary: 'Renverse ou repousse avec Déluge de Coups.', bonusFeatureLabel: 'Déluge applique À terre/Repousser' },
  },
  phantom_step: {
    en: { label: 'Phantom Step', summary: 'Heightened evasion whenever changing columns.', bonusFeatureLabel: '+2 AC after moving' },
    fr: { label: 'Pas Fantôme', summary: 'Esquive renforcée en changeant de colonne.', bonusFeatureLabel: '+2 CA après déplacement' },
  },
  land: {
    en: { label: 'Circle of the Land', summary: 'Natural Recovery restores spell slots on Short Rest.', bonusFeatureLabel: 'Natural Recovery (SR)' },
    fr: { label: 'Cercle de la Terre', summary: 'Récupération Naturelle restaure les emplacements au Repos Court.', bonusFeatureLabel: 'Récupération Naturelle (RC)' },
  },
  wild_warden: {
    en: { label: 'Wild Warden', summary: 'Doubles Temporary HP when shifting into combat form.', bonusFeatureLabel: '+PB×3 Temp HP in Shape' },
    fr: { label: 'Gardien Sauvage', summary: 'Double les PV Temp en forme combative.', bonusFeatureLabel: '+BM×3 PV Temp en Forme' },
  },
  draconic: {
    en: { label: 'Draconic Bloodline', summary: 'Scales grant AC 10+DEX+CHA and +1 HP/level.', bonusFeatureLabel: 'Draconic AC + 1 HP/lv' },
    fr: { label: 'Lignée Draconique', summary: 'Écailles confèrent CA 10+DEX+CHA et +1 PV/niveau.', bonusFeatureLabel: 'CA Draconique + 1 PV/niv' },
  },
  storm_spark: {
    en: { label: 'Storm Spark', summary: 'Unleashes lightning arcs whenever casting leveled spells.', bonusFeatureLabel: '+1d6 lightning on cast' },
    fr: { label: 'Étincelle d’Orage', summary: 'Libère la foudre à chaque sort de niveau.', bonusFeatureLabel: '+1d6 foudre au lancer' },
  },
  fiend: {
    en: { label: 'Fiendish Patron', summary: 'Gains Temporary HP whenever dropping an enemy.', bonusFeatureLabel: 'Temp HP on enemy defeat' },
    fr: { label: 'Patron Fiélon', summary: 'Gagne des PV Temp en abattant un ennemi.', bonusFeatureLabel: 'PV Temp à l’élimination' },
  },
  void_pact: {
    en: { label: 'Void Pact', summary: 'Eldritch Blast can push enemies across columns.', bonusFeatureLabel: 'Knockback on Eldritch Blast' },
    fr: { label: 'Pacte du Vide', summary: 'Décharge Occulte repousse les ennemis sur la grille.', bonusFeatureLabel: 'Projection sur Décharge Occulte' },
  },
};

export function getSubclassText(
  classId: DndClassId,
  subclassId: string,
  lang: LanguageId,
): { label: string; summary: string; bonusFeatureLabel: string } | null {
  const cls = DND_CLASSES[classId];
  const sc = cls?.subclasses.find((s) => s.id === subclassId);
  if (!sc) return null;
  if (lang === 'pt-BR') {
    return { label: sc.label, summary: sc.summary, bonusFeatureLabel: sc.bonusFeatureLabel };
  }
  return SUBCLASS_TRANSLATIONS[subclassId]?.[lang] ?? {
    label: sc.label,
    summary: sc.summary,
    bonusFeatureLabel: sc.bonusFeatureLabel,
  };
}

const SPECIES_TRANSLATIONS: Record<
  DndSpeciesId,
  {
    en: {
      label: string;
      shortLabel: string;
      traits: string[];
      themed?: Partial<Record<WorldThemeId, { label: string; shortLabel: string }>>;
    };
    fr: {
      label: string;
      shortLabel: string;
      traits: string[];
      themed?: Partial<Record<WorldThemeId, { label: string; shortLabel: string }>>;
    };
  }
> = {
  human: {
    en: {
      label: 'Human',
      shortLabel: 'Human',
      traits: [
        'Resourceful: gain Heroic Inspiration after a Long Rest',
        'Skillful: +1 proficient Skill of your choice',
        'Versatile: +1 extra Origin Feat',
      ],
      themed: {
        cyberpunk: { label: 'Natural Human', shortLabel: 'Natural' },
        mystery: { label: 'Versatile Profile', shortLabel: 'Versatile' },
        zombies: { label: 'Adaptable Civilian', shortLabel: 'Adaptable' },
        apocalyptic: { label: 'Nomad Born', shortLabel: 'Nomad' },
      },
    },
    fr: {
      label: 'Humain',
      shortLabel: 'Humain',
      traits: [
        'Débrouillard : gagne l’Inspiration Héroïque après un Repos Long',
        'Habile : +1 Compétence maîtrisée au choix',
        'Polyvalent : +1 Don d’Origine supplémentaire',
      ],
      themed: {
        cyberpunk: { label: 'Humain Naturel', shortLabel: 'Naturel' },
        mystery: { label: 'Profil Polyvalent', shortLabel: 'Polyval.' },
        zombies: { label: 'Civil Adaptable', shortLabel: 'Adaptable' },
        apocalyptic: { label: 'Né Nomade', shortLabel: 'Nomade' },
      },
    },
  },
  elf: {
    en: {
      label: 'Elf',
      shortLabel: 'Elf',
      traits: ['Darkvision 60 ft', 'Fey Ancestry (Advantage vs Charmed)', 'Keen Senses (Perception)'],
      themed: {
        cyberpunk: { label: 'Reflex Optics', shortLabel: 'Optics' },
        mystery: { label: 'Clinical Eye', shortLabel: 'Clinical' },
        zombies: { label: 'Hawk Eyes', shortLabel: 'Hawkeye' },
        apocalyptic: { label: 'Night Tracker', shortLabel: 'Night-Eye' },
      },
    },
    fr: {
      label: 'Elfe',
      shortLabel: 'Elfe',
      traits: ['Vision nocturne 18 m', 'Ascendance féerique (Avantage vs Charmé)', 'Sens aiguisés (Perception)'],
      themed: {
        cyberpunk: { label: 'Optique Réflexe', shortLabel: 'Optique' },
        mystery: { label: 'Regard Clinique', shortLabel: 'Clinique' },
        zombies: { label: 'Œil de Faucon', shortLabel: 'Faucon' },
        apocalyptic: { label: 'Pisteur Nocturne', shortLabel: 'Nocturne' },
      },
    },
  },
  dwarf: {
    en: {
      label: 'Dwarf',
      shortLabel: 'Dwarf',
      traits: ['Dwarven Toughness (+1 HP per level)', 'Dwarven Resilience (Poison Resistance)', 'Darkvision 120 ft'],
      themed: {
        cyberpunk: { label: 'Titanium Subdermal', shortLabel: 'Titanium' },
        mystery: { label: 'Iron Constitution', shortLabel: 'Ironclad' },
        zombies: { label: 'Partial Immunity', shortLabel: 'Immune' },
        apocalyptic: { label: 'Ironforged', shortLabel: 'Ironborn' },
      },
    },
    fr: {
      label: 'Nain',
      shortLabel: 'Nain',
      traits: ['Robustesse naine (+1 PV par niveau)', 'Résistance naine (Poison)', 'Vision nocturne 36 m'],
      themed: {
        cyberpunk: { label: 'Sous-dermique Titane', shortLabel: 'Titane' },
        mystery: { label: 'Constitution de Fer', shortLabel: 'Acier' },
        zombies: { label: 'Immunité Partielle', shortLabel: 'Immunisé' },
        apocalyptic: { label: 'Forgé dans le Fer', shortLabel: 'Ferreux' },
      },
    },
  },
  halfling: {
    en: {
      label: 'Halfling',
      shortLabel: 'Halfling',
      traits: ['Lucky (reroll natural 1 on d20)', 'Brave (Advantage vs Frightened)', 'Naturally Stealthy'],
      themed: {
        cyberpunk: { label: 'Net Ghosts', shortLabel: 'Ghost' },
        mystery: { label: 'Discreet & Lucky', shortLabel: 'Discreet' },
        zombies: { label: 'Urban Eel', shortLabel: 'Nimble' },
        apocalyptic: { label: 'Tunnel Rat', shortLabel: 'Shadow' },
      },
    },
    fr: {
      label: 'Halfelin',
      shortLabel: 'Halfelin',
      traits: ['Chanceux (relance les 1 naturels)', 'Vaillant (Avantage vs Effrayé)', 'Discrétion naturelle'],
      themed: {
        cyberpunk: { label: 'Fantômes du Réseau', shortLabel: 'Fantôme' },
        mystery: { label: 'Discret & Chanceux', shortLabel: 'Discret' },
        zombies: { label: 'Anguille Urbaine', shortLabel: 'Agile' },
        apocalyptic: { label: 'Rat des Tunnels', shortLabel: 'Ombre' },
      },
    },
  },
  orc: {
    en: {
      label: 'Orc',
      shortLabel: 'Orc',
      traits: ['Relentless Endurance (drop to 1 HP instead of 0, 1×/LR)', 'Adrenaline Rush (Bonus Dash)', 'Darkvision 120 ft'],
      themed: {
        cyberpunk: { label: 'Adrenaline Implant', shortLabel: 'Adrenal.' },
        mystery: { label: 'Unbreakable Will', shortLabel: 'Steadfast' },
        zombies: { label: 'Born Survivor', shortLabel: 'Relent.' },
        apocalyptic: { label: 'Ironblood', shortLabel: 'Brute' },
      },
    },
    fr: {
      label: 'Orc',
      shortLabel: 'Orc',
      traits: ['Acharnement (tombe à 1 PV au lieu de 0, 1×/RL)', 'Poussée d’adrénaline (Fonce Bonus)', 'Vision nocturne 36 m'],
      themed: {
        cyberpunk: { label: 'Implant Adrénaline', shortLabel: 'Adrénal.' },
        mystery: { label: 'Volonté d’Acier', shortLabel: 'Tenace' },
        zombies: { label: 'Survivant Né', shortLabel: 'Tenace' },
        apocalyptic: { label: 'Sang de Fer', shortLabel: 'Brute' },
      },
    },
  },
  dragonborn: {
    en: {
      label: 'Dragonborn',
      shortLabel: 'Dragonb.',
      traits: ['Breath Weapon (1d10 area)', 'Damage Resistance', 'Darkvision 60 ft'],
      themed: {
        cyberpunk: { label: 'Thermal Chrome', shortLabel: 'Thermal' },
        mystery: { label: 'Old Blood', shortLabel: 'Ancient' },
        zombies: { label: 'Pyrotechnician', shortLabel: 'Pyro' },
        apocalyptic: { label: 'Living Ash', shortLabel: 'Ashborn' },
      },
    },
    fr: {
      label: 'Drakéide',
      shortLabel: 'Drakéide',
      traits: ['Souffle élémentaire (1d10 zone)', 'Résistance élémentaire', 'Vision nocturne 18 m'],
      themed: {
        cyberpunk: { label: 'Chrome Thermique', shortLabel: 'Therm.' },
        mystery: { label: 'Sang Ancien', shortLabel: 'Ancien' },
        zombies: { label: 'Pyrotechnicien', shortLabel: 'Pyro' },
        apocalyptic: { label: 'Cendre Vive', shortLabel: 'Cendre' },
      },
    },
  },
  gnome: {
    en: {
      label: 'Gnome',
      shortLabel: 'Gnome',
      traits: ['Gnomish Cunning (Advantage on INT/WIS/CHA Saves)', 'Darkvision 60 ft'],
      themed: {
        cyberpunk: { label: 'Neural Firewall', shortLabel: 'Firewall' },
        mystery: { label: 'Shielded Mind', shortLabel: 'Analyst' },
        zombies: { label: 'Tinkerer', shortLabel: 'Tech' },
        apocalyptic: { label: 'Scrap Artificer', shortLabel: 'Artificer' },
      },
    },
    fr: {
      label: 'Gnome',
      shortLabel: 'Gnome',
      traits: ['Ruse gnome (Avantage aux JdS INT/SAG/CHA)', 'Vision nocturne 18 m'],
      themed: {
        cyberpunk: { label: 'Pare-feu Neural', shortLabel: 'Pare-feu' },
        mystery: { label: 'Esprit Blindé', shortLabel: 'Analyste' },
        zombies: { label: 'Bricoleur', shortLabel: 'Tech' },
        apocalyptic: { label: 'Artisan des Décombres', shortLabel: 'Artisan' },
      },
    },
  },
  goliath: {
    en: {
      label: 'Goliath',
      shortLabel: 'Goliath',
      traits: ['Speed 35 ft (10.5m)', 'Powerful Build', 'Giant Ancestry'],
      themed: {
        cyberpunk: { label: 'Heavy Frame', shortLabel: 'Heavy' },
        mystery: { label: 'Imposing Stature', shortLabel: 'Imposing' },
        zombies: { label: 'Human Tank', shortLabel: 'Tank' },
        apocalyptic: { label: 'Wasteland Giant', shortLabel: 'Giant' },
      },
    },
    fr: {
      label: 'Goliath',
      shortLabel: 'Goliath',
      traits: ['Vitesse 10,5 m (35 pi)', 'Carrure puissante', 'Ascendance des géants'],
      themed: {
        cyberpunk: { label: 'Châssis Lourd', shortLabel: 'Lourd' },
        mystery: { label: 'Stature Imposante', shortLabel: 'Impos.' },
        zombies: { label: 'Char Humain', shortLabel: 'Tank' },
        apocalyptic: { label: 'Géant des Terres', shortLabel: 'Géant' },
      },
    },
  },
  tiefling: {
    en: {
      label: 'Tiefling',
      shortLabel: 'Tiefling',
      traits: ['Fire Resistance', 'Fiendish Legacy (innate cantrip)', 'Darkvision 60 ft'],
      themed: {
        cyberpunk: { label: 'Experimental Synth', shortLabel: 'Synth' },
        mystery: { label: 'Occult-Marked', shortLabel: 'Marked' },
        zombies: { label: 'Resilient Subject', shortLabel: 'Subject' },
        apocalyptic: { label: 'Rad-Touched', shortLabel: 'Rad-Born' },
      },
    },
    fr: {
      label: 'Tieffelin',
      shortLabel: 'Tieffelin',
      traits: ['Résistance au Feu', 'Héritage planaire (sort mineur inné)', 'Vision nocturne 18 m'],
      themed: {
        cyberpunk: { label: 'Synth Expérimental', shortLabel: 'Synth' },
        mystery: { label: 'Marqué par l’Occulte', shortLabel: 'Marqué' },
        zombies: { label: 'Cobaye Résilient', shortLabel: 'Cobaye' },
        apocalyptic: { label: 'Touché par les Rads', shortLabel: 'Rad-Né' },
      },
    },
  },
};

export function getSpeciesText(
  speciesId: DndSpeciesId,
  theme: WorldThemeId,
  useClassic: boolean,
  short: boolean,
  lang: LanguageId,
): { label: string; traits: string[] } {
  const sp = DND_SPECIES[speciesId] ?? DND_SPECIES.human;
  if (lang === 'pt-BR') {
    const label = !useClassic && theme !== 'fantasy' && sp.themed?.[theme]
      ? (short ? sp.themed[theme]!.shortLabel : sp.themed[theme]!.label)
      : (short ? sp.shortLabel : sp.label);
    return { label, traits: sp.traits };
  }
  const t = SPECIES_TRANSLATIONS[speciesId]?.[lang];
  if (!t) return { label: short ? sp.shortLabel : sp.label, traits: sp.traits };
  const label = !useClassic && theme !== 'fantasy' && t.themed?.[theme]
    ? (short ? t.themed[theme]!.shortLabel : t.themed[theme]!.label)
    : (short ? t.shortLabel : t.label);
  return { label, traits: t.traits };
}

const BACKGROUND_TRANSLATIONS: Record<
  DndBackgroundId,
  { en: { label: string; summary: string }; fr: { label: string; summary: string } }
> = {
  soldier: {
    en: { label: 'Soldier', summary: 'Rigorous frontline military training and discipline.' },
    fr: { label: 'Soldat', summary: 'Entraînement militaire rigoureux et discipline de front.' },
  },
  acolyte: {
    en: { label: 'Acolyte', summary: 'Initiated into sacred orders, ancient rites, or creeds.' },
    fr: { label: 'Acolyte', summary: 'Initié aux ordres sacrés, rites anciens ou dogmes.' },
  },
  criminal: {
    en: { label: 'Criminal', summary: 'Underworld survivor with quick reflexes and danger sense.' },
    fr: { label: 'Criminel', summary: 'Survivant de la pègre aux réflexes vifs et instinct affûté.' },
  },
  sage: {
    en: { label: 'Sage', summary: 'Scholar of forbidden archives, science, or arcane arts.' },
    fr: { label: 'Sage', summary: 'Érudit des archives interdites, de la science ou des arcanes.' },
  },
  wayfarer: {
    en: { label: 'Wayfarer', summary: 'Long roads, hostile trails, and sharp survival instinct.' },
    fr: { label: 'Voyageur', summary: 'Longues routes, pistes hostiles et instinct aiguisé.' },
  },
  medic: {
    en: { label: 'Field Medic', summary: 'Trained to stanch wounds under heavy fire.' },
    fr: { label: 'Secouriste', summary: 'Formé pour stabiliser les blessures sous le feu.' },
  },
  artisan: {
    en: { label: 'Artisan', summary: 'Crafter of gear, gadgets, and field repairs.' },
    fr: { label: 'Artisan', summary: 'Fabricant d’équipements, gadgets et réparations de terrain.' },
  },
  noble_envoy: {
    en: { label: 'Envoy', summary: 'High-stakes diplomacy, political clout, and protocol.' },
    fr: { label: 'Émissaire', summary: 'Diplomatie de haut rang, influence et protocole.' },
  },
  operative: {
    en: { label: 'Tactical Operative', summary: 'Recon, infiltration, and rapid threat assessment.' },
    fr: { label: 'Agent Tactique', summary: 'Reconnaissance, infiltration et lecture rapide des menaces.' },
  },
  scavenger: {
    en: { label: 'Survivor', summary: 'Hardened by scarcity, enduring where others fall.' },
    fr: { label: 'Survivant', summary: 'Endurci par la pénurie, capable de tenir là où d’autres tombent.' },
  },
};

export function getBackgroundText(bgId: DndBackgroundId, lang: LanguageId) {
  const base = DND_BACKGROUNDS[bgId] ?? DND_BACKGROUNDS.soldier;
  if (lang === 'pt-BR') return { label: base.label, summary: base.summary };
  return BACKGROUND_TRANSLATIONS[bgId]?.[lang] ?? { label: base.label, summary: base.summary };
}

const FEAT_TRANSLATIONS: Record<
  string,
  { en: { label: string; summary: string }; fr: { label: string; summary: string } }
> = {
  alert: {
    en: { label: 'Alert', summary: 'Adds your Proficiency Bonus (+PB) to Initiative rolls.' },
    fr: { label: 'Vigilant', summary: 'Ajoute votre Bonus de Maîtrise (+BM) à l’Initiative.' },
  },
  magic_initiate: {
    en: { label: 'Magic Initiate', summary: 'Learn 2 Cantrips and 1 Level-1 Spell (1 free cast per Long Rest).' },
    fr: { label: 'Initié à la Magie', summary: 'Apprend 2 Sorts Mineurs et 1 Sort Niv.1 (1 lancer gratuit/RL).' },
  },
  savage_attacker: {
    en: { label: 'Savage Attacker', summary: '1×/turn: roll weapon damage dice twice and take the higher.' },
    fr: { label: 'Sauvagerie Martiale', summary: '1×/tour : lance deux fois les dés de dégâts d’arme et garde le meilleur.' },
  },
  skilled: {
    en: { label: 'Skilled', summary: 'Gain proficiency in 3 additional Skills of your choice.' },
    fr: { label: 'Doué', summary: 'Gagne la maîtrise de 3 Compétences supplémentaires au choix.' },
  },
  vigorous_body: {
    en: { label: 'Tough / Vigorous', summary: '+2 Max HP per level (applied retroactively on level up).' },
    fr: { label: 'Robuste', summary: '+2 PV maximum par niveau (appliqué rétroactivement).' },
  },
  field_medic: {
    en: { label: 'Healer / Field Medic', summary: 'Potions, medkits, and Hit Dice restore +PB extra HP.' },
    fr: { label: 'Médecin de Terrain', summary: 'Potions, kits et Dés de Vie rendent +BM PV supplémentaires.' },
  },
  fortune_spark: {
    en: { label: 'Lucky Spark', summary: 'Start every tactical clash with Heroic Inspiration charged.' },
    fr: { label: 'Étincelle de Chance', summary: 'Démarre chaque affrontement tactique avec l’Inspiration Héroïque.' },
  },
  style_defense: {
    en: { label: 'Style: Defense', summary: '+1 bonus to Armor Class (AC) while wearing armor.' },
    fr: { label: 'Style : Défense', summary: '+1 à la Classe d’Armure (CA) en portant une armure.' },
  },
  style_dueling: {
    en: { label: 'Style: Dueling', summary: '+2 damage with one-handed melee weapons.' },
    fr: { label: 'Style : Duel', summary: '+2 aux dégâts avec une arme de mêlée à une main.' },
  },
  style_archery: {
    en: { label: 'Style: Archery', summary: '+2 bonus to attack rolls with ranged weapons.' },
    fr: { label: 'Style : Archerie', summary: '+2 aux jets d’attaque avec des armes à distance.' },
  },
  style_two_weapon: {
    en: { label: 'Style: Two-Weapon', summary: 'Add your ability modifier to the off-hand light weapon attack damage.' },
    fr: { label: 'Style : Deux Armes', summary: 'Ajoute le modificateur de caractéristique aux dégâts de la seconde arme.' },
  },
  grappler: {
    en: { label: 'Grappler', summary: '+1 STR or DEX; Advantage on attacks against Grappled/Prone/Restrained foes.' },
    fr: { label: 'Lutteur', summary: '+1 FOR ou DEX ; Avantage contre cibles Agrippées/À terre/Entravées.' },
  },
  great_weapon_master: {
    en: { label: 'Great Weapon Master', summary: '+1 STR; two-handed weapons deal +PB damage and grant a bonus strike on kill/crit.' },
    fr: { label: 'Maître des Armes Lourdes', summary: '+1 FOR ; armes à 2 mains infligent +BM dégâts et frappent après critique/KO.' },
  },
  defensive_duelist: {
    en: { label: 'Defensive Duelist', summary: '+1 DEX; automatic reaction (+PB AC) against 1 melee hit per round.' },
    fr: { label: 'Duelliste Défensif', summary: '+1 DEX ; réaction automatique (+BM CA) contre 1 coup en mêlée par tour.' },
  },
  sharpshooter_eye: {
    en: { label: 'Sharpshooter', summary: '+1 DEX; removes point-blank Disadvantage in Vanguard and adds +2 ranged damage.' },
    fr: { label: 'Tireur d’Élite', summary: '+1 DEX ; annule le Désavantage à bout portant et ajoute +2 dégâts à distance.' },
  },
  mobile_striker: {
    en: { label: 'Speedy / Mobile', summary: '+1 DEX or CON; +10 ft movement and disengaging Vanguard avoids Opportunity Attacks.' },
    fr: { label: 'Rapide (Mobile)', summary: '+1 DEX ou CON ; +3 m de vitesse et reculer évite les Attaques d’Opportunité.' },
  },
  sentinel_guard: {
    en: { label: 'Sentinel', summary: '+1 STR or CON; reaction strike against foes attacking allies and halts their advance.' },
    fr: { label: 'Sentinelle', summary: '+1 FOR ou CON ; réaction de contre-attaque si un allié est touché.' },
  },
  heavy_armor_master: {
    en: { label: 'Heavy Armor Master', summary: '+1 STR or CON; while wearing heavy armor, reduce physical damage by PB.' },
    fr: { label: 'Maître des Armures Lourdes', summary: '+1 FOR ou CON ; en armure lourde, réduit les dégâts physiques de BM.' },
  },
  war_focus: {
    en: { label: 'War Caster', summary: '+1 INT, WIS, or CHA; Advantage on all Concentration Saving Throws.' },
    fr: { label: 'Mage de Guerre', summary: '+1 INT, SAG ou CHA ; Avantage à tous les JdS de Concentration.' },
  },
  elemental_adept: {
    en: { label: 'Elemental Adept', summary: '+1 INT, WIS, or CHA; spells ignore enemy resistances and treat 1s as 2s.' },
    fr: { label: 'Adepte Élémentaire', summary: '+1 INT, SAG ou CHA ; les sorts ignorent les résistances (1 comptent comme 2).' },
  },
  inspiring_leader: {
    en: { label: 'Inspiring Leader', summary: '+1 CHA or WIS; grants Level + mod Temporary HP after each Short or Long Rest.' },
    fr: { label: 'Meneur Inspirant', summary: '+1 CHA ou SAG ; confère Niveau + mod PV Temp après chaque Repos Court ou Long.' },
  },
  resilient: {
    en: { label: 'Resilient', summary: '+1 to any ability and permanent proficiency in that ability’s Saving Throws.' },
    fr: { label: 'Résilient', summary: '+1 à n’importe quelle caractéristique et maîtrise permanente de ce JdS.' },
  },
  lucky_star: {
    en: { label: 'Lucky', summary: '+1 to any ability; gain PB Luck Points per Long Rest to reroll misses.' },
    fr: { label: 'Chanceux', summary: '+1 à une caractéristique ; gagne BM Points de Chance/Repos Long pour relancer.' },
  },
  boon_combat_prowess: {
    en: { label: 'Boon of Combat Prowess', summary: '+1 to any ability (cap 30); 1×/turn turn a missed attack into a hit.' },
    fr: { label: 'Don de Prouesse au Combat', summary: '+1 à une caractéristique (max 30) ; 1×/tour transforme un échec en coup réussi.' },
  },
  boon_fortitude: {
    en: { label: 'Boon of Fortitude', summary: '+1 to any ability (cap 30) and +40 permanent Max HP.' },
    fr: { label: 'Don de Robustesse', summary: '+1 à une caractéristique (max 30) et +40 PV max permanents.' },
  },
  boon_fate: {
    en: { label: 'Boon of Fate', summary: '+1 to any ability (cap 30) and +2d4 to a critical check per clash.' },
    fr: { label: 'Don du Destin', summary: '+1 à une caractéristique (max 30) et +2d4 à un jet critique par combat.' },
  },
};

export function getFeatText(featId: string, lang: LanguageId): { label: string; summary: string } {
  const base = DND_FEATS[featId];
  if (!base) return { label: featId, summary: '' };
  if (lang === 'pt-BR') return { label: base.label, summary: base.summary };
  return FEAT_TRANSLATIONS[featId]?.[lang] ?? { label: base.label, summary: base.summary };
}

const SPELL_TRANSLATIONS: Record<
  string,
  {
    en: { label: string; shortLabel: string; summary: string };
    fr: { label: string; shortLabel: string; summary: string };
  }
> = {
  fire_bolt: { en: { label: 'Fire Bolt', shortLabel: 'Fire Bolt', summary: 'Ranged spell attack: 1d10 Fire damage (scales Lv.5/11/17).' }, fr: { label: 'Trait de Feu', shortLabel: 'Trait Feu', summary: 'Attaque magique à distance : 1d10 Feu (Niv.5/11/17).' } },
  ray_of_frost: { en: { label: 'Ray of Frost', shortLabel: 'Frost Ray', summary: 'Spell attack: 1d8 Cold and slows target.' }, fr: { label: 'Rayon de Givre', shortLabel: 'Givre', summary: 'Attaque magique : 1d8 Froid et ralentit la cible.' } },
  sacred_flame: { en: { label: 'Sacred Flame', shortLabel: 'Sac. Flame', summary: 'DEX save or 1d8 Radiant damage (ignores cover).' }, fr: { label: 'Flamme Sacrée', shortLabel: 'Fl. Sacrée', summary: 'JdS DEX ou 1d8 Radiant (ignore la couverture).' } },
  eldritch_blast: { en: { label: 'Eldritch Blast', shortLabel: 'Blast', summary: 'Beam of pure Force: 1d10 Force (extra beams at Lv.5/11/17).' }, fr: { label: 'Décharge Occulte', shortLabel: 'Décharge', summary: 'Rayon de pure Force : 1d10 Force (rayons sup. Niv.5/11/17).' } },
  vicious_mockery: { en: { label: 'Vicious Mockery', shortLabel: 'Mockery', summary: 'WIS save or 1d6 Psychic + Disadvantage on next attack.' }, fr: { label: 'Moquerie Cruelle', shortLabel: 'Moquerie', summary: 'JdS SAG ou 1d6 Psychique + Désavantage à la prochaine attaque.' } },
  produce_flame: { en: { label: 'Produce Flame', shortLabel: 'Flame', summary: 'Spell attack: 1d8 Fire damage.' }, fr: { label: 'Flammes', shortLabel: 'Flammes', summary: 'Attaque magique : 1d8 dégâts de Feu.' } },
  shillelagh: { en: { label: 'Shillelagh', shortLabel: 'Shillel.', summary: 'Bonus Action: use WIS on staff strikes (1d8 Force).' }, fr: { label: 'Gourdin Magique', shortLabel: 'Gourdin', summary: 'Action Bonus : utilise SAG au bâton (1d8 Force).' } },
  guidance: { en: { label: 'Guidance', shortLabel: 'Guidance', summary: 'Grants +1d4 to the next ability check.' }, fr: { label: 'Assistance', shortLabel: 'Assist.', summary: 'Ajoute +1d4 au prochain test de caractéristique.' } },
  minor_illusion: { en: { label: 'Minor Illusion', shortLabel: 'Illusion', summary: 'Create a tactical distraction for Advantage on your next move.' }, fr: { label: 'Illusion Mineure', shortLabel: 'Illusion', summary: 'Crée une diversion pour gagner l’Avantage au coup suivant.' } },
  magic_missile: { en: { label: 'Magic Missile', shortLabel: 'Missiles', summary: 'GUARANTEED hit (ignores AC!): 3 darts for 3d4+3 Force.' }, fr: { label: 'Projectiles Magiques', shortLabel: 'Project.', summary: 'Toujours TOUCHÉ (ignore CA!) : 3 dards pour 3d4+3 Force.' } },
  shield: { en: { label: 'Shield', shortLabel: 'Shield +5', summary: 'Reaction: +5 AC until your next turn (blocks guaranteed hits!).' }, fr: { label: 'Bouclier', shortLabel: 'Boucl. +5', summary: 'Réaction : +5 CA jusqu’au tour suivant.' } },
  mage_armor: { en: { label: 'Mage Armor', shortLabel: 'Mage Arm.', summary: 'Sets unarmored base AC to 13 + DEX mod.' }, fr: { label: 'Armure de Mage', shortLabel: 'Arm. Mage', summary: 'Fixe la CA sans armure à 13 + mod DEX.' } },
  burning_hands: { en: { label: 'Burning Hands', shortLabel: 'Burn Hand', summary: 'Area (DEX half): 3d6 Fire to nearby enemies.' }, fr: { label: 'Mains Brûlantes', shortLabel: 'Mains Brûl.', summary: 'Zone (DEX moitié) : 3d6 Feu aux ennemis proches.' } },
  chromatic_orb: { en: { label: 'Chromatic Orb', shortLabel: 'Chrom Orb', summary: 'High-impact spell attack: 3d8 Lightning.' }, fr: { label: 'Orbe Chromatique', shortLabel: 'Orbe Chr.', summary: 'Attaque magique puissante : 3d8 Foudre.' } },
  cure_wounds: { en: { label: 'Cure Wounds', shortLabel: 'Cure 2d8', summary: 'Restores 2d8 + spell mod HP (doubled 2024 rule!).' }, fr: { label: 'Soin des Blessures', shortLabel: 'Soin 2d8', summary: 'Rend 2d8 + mod incantation PV (règle 2024 doublée!).' } },
  healing_word: { en: { label: 'Healing Word', shortLabel: 'Heal Bon.', summary: 'Bonus Action: heal 2d4 + mod without spending your Main Action!' }, fr: { label: 'Mot de Guérison', shortLabel: 'Soin Bon.', summary: 'Action Bonus : rend 2d4 + mod sans dépenser l’Action!' } },
  bless: { en: { label: 'Bless', shortLabel: 'Bless', summary: 'Concentration: +1d4 to all party attack rolls & Saving Throws.' }, fr: { label: 'Bénédiction', shortLabel: 'Bénédic.', summary: 'Concentration : +1d4 à toutes les attaques et JdS du groupe.' } },
  guiding_bolt: { en: { label: 'Guiding Bolt', shortLabel: 'Guiding B.', summary: 'Spell attack 4d6 Radiant + Advantage on next hit against target!' }, fr: { label: 'Éclair Traçant', shortLabel: 'Éclair Tr.', summary: 'Attaque 4d6 Radiant + Avantage au prochain coup sur la cible!' } },
  divine_smite: { en: { label: 'Divine Smite', shortLabel: 'Smite 2d8', summary: 'Bonus Action (2024): unleash +2d8 Radiant on target (crits double!).' }, fr: { label: 'Châtiment Divin', shortLabel: 'Chât. 2d8', summary: 'Action Bonus (2024) : +2d8 Radiant (doublé sur critique!).' } },
  hunters_mark: { en: { label: "Hunter's Mark", shortLabel: 'Mark +1d6', summary: 'Bonus + Concentration: +1d6 extra damage on hits vs target.' }, fr: { label: 'Marque du Chasseur', shortLabel: 'Marq. +1d6', summary: 'Bonus + Concentration : +1d6 dégâts bonus contre la cible.' } },
  hex: { en: { label: 'Hex', shortLabel: 'Hex +1d6', summary: 'Bonus + Concentration: +1d6 Necrotic on every hit vs target.' }, fr: { label: 'Maléfice (Hex)', shortLabel: 'Hex +1d6', summary: 'Bonus + Concentration : +1d6 Nécrotique à chaque coup.' } },
  hellish_rebuke: { en: { label: 'Hellish Rebuke', shortLabel: 'Rebuke', summary: 'Punishing flames: 2d10 Fire (DEX half).' }, fr: { label: 'Représailles Infernales', shortLabel: 'Représ.', summary: 'Flammes punitives : 2d10 Feu (DEX moitié).' } },
  dissonant_whispers: { en: { label: 'Dissonant Whispers', shortLabel: 'Whispers', summary: 'WIS save (half): 3d6 Psychic and forces target back.' }, fr: { label: 'Murmures Dissonants', shortLabel: 'Murmures', summary: 'JdS SAG (moitié) : 3d6 Psychique et force la cible à reculer.' } },
  faerie_fire: { en: { label: 'Faerie Fire', shortLabel: 'Faerie F.', summary: 'Outlines foes (DEX); attacks against them have Advantage!' }, fr: { label: 'Lueur Féerique', shortLabel: 'Lueur F.', summary: 'Illumine les ennemis (DEX) ; attaques avec Avantage!' } },
  entangle: { en: { label: 'Entangle', shortLabel: 'Entangle', summary: 'STR save or target is Restrained (Advantage on attacks!).' }, fr: { label: 'Enchevêtrement', shortLabel: 'Enchev.', summary: 'JdS FOR ou cible Entravée (Avantage aux attaques!).' } },
  thunderwave: { en: { label: 'Thunderwave', shortLabel: 'Thunderw.', summary: 'Area (CON half): 2d8 Thunder and blasts enemies back!' }, fr: { label: 'Vague Tonnante', shortLabel: 'Vague Ton.', summary: 'Zone (CON moitié) : 2d8 Tonnerre et repousse les ennemis!' } },
  charm_person: { en: { label: 'Charm Person', shortLabel: 'Charm', summary: 'WIS save or target is Charmed (great in Social Duels).' }, fr: { label: 'Charme-Personne', shortLabel: 'Charme', summary: 'JdS SAG ou cible Charmée (idéal en Duel Social).' } },
  misty_step: { en: { label: 'Misty Step', shortLabel: 'Misty St.', summary: 'Bonus Action: teleport cleanly to any column without Opportunity Attacks.' }, fr: { label: 'Foulée Brumeuse', shortLabel: 'Téléport', summary: 'Action Bonus : téléportation vers toute colonne sans Attaque d’Opportunité.' } },
  hold_person: { en: { label: 'Hold Person', shortLabel: 'Hold P.', summary: 'WIS save or Paralyzed (melee attacks auto-Crit!).' }, fr: { label: 'Immobilisation', shortLabel: 'Paralyser', summary: 'JdS SAG ou Paralysé (mêlée = Critique automatique!).' } },
  scorching_ray: { en: { label: 'Scorching Ray', shortLabel: 'Scorch R.', summary: '3 fiery bolts: 6d6 Fire against one target.' }, fr: { label: 'Rayon Ardent', shortLabel: 'R. Ardent', summary: '3 rayons enflammés : 6d6 Feu sur une cible.' } },
  spiritual_weapon: { en: { label: 'Spiritual Weapon', shortLabel: 'Spir. Wpn', summary: 'Bonus Action: spectral strike for 1d8 + mod Force.' }, fr: { label: 'Arme Spirituelle', shortLabel: 'Arme Sp.', summary: 'Action Bonus : frappe spectrale 1d8 + mod Force.' } },
  fireball: { en: { label: 'Fireball', shortLabel: 'Fireball', summary: 'Devastating area blast: 8d6 Fire (DEX half)!' }, fr: { label: 'Boule de Feu', shortLabel: 'Boule Feu', summary: 'Explosion dévastatrice : 8d6 Feu (DEX moitié)!' } },
  lightning_bolt: { en: { label: 'Lightning Bolt', shortLabel: 'Lightning', summary: 'High-voltage line: 8d6 Lightning (DEX half).' }, fr: { label: 'Éclair', shortLabel: 'Éclair', summary: 'Ligne à haute tension : 8d6 Foudre (DEX moitié).' } },
  spirit_guardians: { en: { label: 'Spirit Guardians', shortLabel: 'Guardians', summary: 'Area Concentration: 3d8 Radiant (WIS half) & slows foes.' }, fr: { label: 'Esprits Gardiens', shortLabel: 'Gardiens', summary: 'Zone Concentration : 3d8 Radiant (SAG moitié) et ralentit.' } },
  mass_healing_word: { en: { label: 'Mass Healing Word', shortLabel: 'Mass Heal', summary: 'Bonus Action: heal you and all allies for 2d4 + mod!' }, fr: { label: 'Mot de Guérison de Groupe', shortLabel: 'Soin Grp.', summary: 'Action Bonus : soigne vous et tous les alliés de 2d4 + mod!' } },
};

export function getSpellText(spellId: string, lang: LanguageId) {
  const base = DND_SPELLS[spellId];
  if (!base) return { label: spellId, shortLabel: spellId, summary: '' };
  if (lang === 'pt-BR') return { label: base.label, shortLabel: base.shortLabel, summary: base.summary };
  return SPELL_TRANSLATIONS[spellId]?.[lang] ?? { label: base.label, shortLabel: base.shortLabel, summary: base.summary };
}

const THEME_VOCAB_TRANSLATIONS: Record<
  WorldThemeId,
  {
    en: typeof THEME_VOCABULARY['fantasy'];
    fr: typeof THEME_VOCABULARY['fantasy'];
  }
> = {
  fantasy: {
    en: {
      spellSlotsLabel: 'Spell Slots',
      spellSlotsShort: 'Magic',
      cantripsLabel: 'Cantrips',
      potionLabel: 'Healing Potion',
      heavyArmorName: 'Chain Mail',
      mediumArmorName: 'Steel Breastplate',
      lightArmorName: 'Studded Leather',
      shieldName: 'Steel Shield',
    },
    fr: {
      spellSlotsLabel: 'Emplacements de Sort',
      spellSlotsShort: 'Magie',
      cantripsLabel: 'Sorts Mineurs',
      potionLabel: 'Potion de Soin',
      heavyArmorName: 'Cotte de Mailles',
      mediumArmorName: 'Cuirasse d’Acier',
      lightArmorName: 'Cuir Clouté',
      shieldName: 'Bouclier d’Acier',
    },
  },
  cyberpunk: {
    en: {
      spellSlotsLabel: 'RAM Blocks',
      spellSlotsShort: 'RAM',
      cantripsLabel: 'Scripts',
      potionLabel: 'Stim-Med Injector',
      heavyArmorName: 'Ballistic Exoskeleton',
      mediumArmorName: 'Tactical Kevlar Jacket',
      lightArmorName: 'Subdermal Weave',
      shieldName: 'Kinetic Shield',
    },
    fr: {
      spellSlotsLabel: 'Blocs RAM',
      spellSlotsShort: 'RAM',
      cantripsLabel: 'Scripts',
      potionLabel: 'Injecteur Stim-Med',
      heavyArmorName: 'Exosquelette Balistique',
      mediumArmorName: 'Veste Kevlar Tactique',
      lightArmorName: 'Tissage Sous-Dermique',
      shieldName: 'Bouclier Cinétique',
    },
  },
  mystery: {
    en: {
      spellSlotsLabel: 'Rites & Reserves',
      spellSlotsShort: 'Rites',
      cantripsLabel: 'Maneuvers',
      potionLabel: 'Revitalizing Tonic',
      heavyArmorName: 'Armored Trenchcoat',
      mediumArmorName: 'Reinforced Vest',
      lightArmorName: 'Leather Coat',
      shieldName: 'Hidden Buckler',
    },
    fr: {
      spellSlotsLabel: 'Rites & Réserves',
      spellSlotsShort: 'Rites',
      cantripsLabel: 'Manœuvres',
      potionLabel: 'Tonique Revitalisant',
      heavyArmorName: 'Manteau Blindé',
      mediumArmorName: 'Gilet Renforcé',
      lightArmorName: 'Veste en Cuir',
      shieldName: 'Targe Dissimulée',
    },
  },
  zombies: {
    en: {
      spellSlotsLabel: 'Tactical Charges',
      spellSlotsShort: 'Charges',
      cantripsLabel: 'Techniques',
      potionLabel: 'First-Aid Kit',
      heavyArmorName: 'SWAT Suit',
      mediumArmorName: 'Ballistic Vest',
      lightArmorName: 'Bite-Proof Jacket',
      shieldName: 'Riot Shield',
    },
    fr: {
      spellSlotsLabel: 'Charges Tactiques',
      spellSlotsShort: 'Charges',
      cantripsLabel: 'Techniques',
      potionLabel: 'Trousse de Soins',
      heavyArmorName: 'Combinaison SWAT',
      mediumArmorName: 'Gilet Pare-balles',
      lightArmorName: 'Veste Anti-Morsure',
      shieldName: 'Bouclier Anti-Émeute',
    },
  },
  apocalyptic: {
    en: {
      spellSlotsLabel: 'Charges & Juries',
      spellSlotsShort: 'Charges',
      cantripsLabel: 'Maneuvers',
      potionLabel: 'Adrenaline Shot',
      heavyArmorName: 'Scrap Plate Armor',
      mediumArmorName: 'Welded Plating',
      lightArmorName: 'Wasteland Leathers',
      shieldName: 'Scrap Plate Shield',
    },
    fr: {
      spellSlotsLabel: 'Charges & Systèmes D',
      spellSlotsShort: 'Charges',
      cantripsLabel: 'Manœuvres',
      potionLabel: 'Injecteur Adrénaline',
      heavyArmorName: 'Armure de Ferraille',
      mediumArmorName: 'Plaques Soudées',
      lightArmorName: 'Cuir des Terres',
      shieldName: 'Bouclier de Tôle',
    },
  },
};

export function getLocalizedThemeVocab(
  theme: WorldThemeId,
  useClassic: boolean,
  lang: LanguageId,
) {
  const t = useClassic ? 'fantasy' : theme;
  if (lang === 'pt-BR') return THEME_VOCABULARY[t] ?? THEME_VOCABULARY.fantasy;
  return THEME_VOCAB_TRANSLATIONS[t]?.[lang] ?? THEME_VOCABULARY[t] ?? THEME_VOCABULARY.fantasy;
}

/* ============================================================================
 * 3. BOND SYSTEM LOCALIZERS
 * ========================================================================== */

const BOND_RANK_TRANSLATIONS: Record<
  BondRank,
  {
    en: { title: string; perkTitle: string; perkSummary: string };
    fr: { title: string; perkTitle: string; perkSummary: string };
  }
> = {
  1: {
    en: { title: 'Acquaintance', perkTitle: 'Scene Aid', perkSummary: 'Grants Advantage (2×d20) on their specialty attribute out of combat.' },
    fr: { title: 'Connaissance', perkTitle: 'Aide en Scène', perkSummary: 'Confère l’Avantage (2×d20) sur leur spécialité hors combat.' },
  },
  2: {
    en: { title: 'Trusted Ally', perkTitle: 'Tactical Intervention', perkSummary: '+1 to Saving Throws near ally (up to +2) + unlocks Personal Arc secret.' },
    fr: { title: 'Allié Fiable', perkTitle: 'Intervention Tactique', perkSummary: '+1 aux Jets de Sauvegarde (jusqu’à +2) + débloque le secret d’Arc Personnel.' },
  },
  3: {
    en: { title: 'Confidant', perkTitle: 'Unique Passive & Loyalty', perkSummary: 'Unlocks companion’s unique Tactical Passive and cuts Org wage by 15%.' },
    fr: { title: 'Confident(e)', perkTitle: 'Passif Unique & Loyauté', perkSummary: 'Débloque le Passif Tactique unique du compagnon et réduit son salaire de 15 %.' },
  },
  4: {
    en: { title: 'Unbreakable Bond', perkTitle: 'Bond Combo +1d8 & Inspiration', perkSummary: '+1d8 Combo Strike damage, +25% Arena Synergy, and +1 Inspiration on Long Rest.' },
    fr: { title: 'Lien Indestructible', perkTitle: 'Combo +1d8 & Inspiration', perkSummary: '+1d8 dégâts Frappe Combinée, +25 % Synergie et +1 Inspiration au Repos Long.' },
  },
  5: {
    en: { title: 'Sworn Soul', perkTitle: 'Sacrifice Shield (1×/Rest)', perkSummary: 'If you drop to 0 HP in combat, intercepts the blow leaving you at 1 HP + Temp HP.' },
    fr: { title: 'Âme / Serment', perkTitle: 'Bouclier du Sacrifice (1×/Repos)', perkSummary: 'Si vous tombez à 0 PV, intercepte le coup pour vous laisser à 1 PV + PV Temp.' },
  },
};

export function getBondRankText(rank: BondRank, lang: LanguageId) {
  const base = BOND_RANK_META[rank];
  if (lang === 'pt-BR') return { title: base.title, perkTitle: base.perkTitle, perkSummary: base.perkSummary };
  return BOND_RANK_TRANSLATIONS[rank]?.[lang] ?? { title: base.title, perkTitle: base.perkTitle, perkSummary: base.perkSummary };
}

const ROMANCE_TRANSLATIONS: Record<
  RomanceStatus,
  { en: { label: string; hint: string }; fr: { label: string; hint: string } }
> = {
  none: {
    en: { label: 'Friendship / Platonic', hint: 'Purely platonic bond or tactical camaraderie.' },
    fr: { label: 'Amitié / Sans Romance', hint: 'Lien purement amical ou camaraderie tactique.' },
  },
  flirt: {
    en: { label: 'Flirt & Tension', hint: 'Subtle mutual interest — choose when to advance by the campfire.' },
    fr: { label: 'Flirt & Tension', hint: 'Intérêt mutuel subtil — avancez au feu de camp quand vous voulez.' },
  },
  dating: {
    en: { label: 'Involved ♥', hint: 'Active romantic bond without an exclusive vow yet.' },
    fr: { label: 'Épris ♥', hint: 'Relation romantique active sans engagement exclusif encore.' },
  },
  exclusive: {
    en: { label: 'Exclusive Partner ♥♥', hint: 'Exclusive vow: accelerates Rank 5 and sparks fierce protection.' },
    fr: { label: 'Partenaire Exclusif ♥♥', hint: 'Serment exclusif : facilite le Rang 5 et génère des réactions protectrices.' },
  },
  open: {
    en: { label: 'Open Romance ♥', hint: 'Free romantic bond with no jealousy toward other partners.' },
    fr: { label: 'Relation Ouverte ♥', hint: 'Lien affectif libre sans jalousie envers d’autres romances.' },
  },
  broken: {
    en: { label: 'Broken Bond', hint: 'Fractured intimacy; requires rebuilding trust.' },
    fr: { label: 'Lien Brisé', hint: 'Rupture affective ; demande de rebâtir la confiance.' },
  },
};

export function getRomanceText(status: RomanceStatus, lang: LanguageId) {
  const base = ROMANCE_STATUS_META[status];
  if (lang === 'pt-BR') return { label: base.label, hint: base.hint };
  return ROMANCE_TRANSLATIONS[status]?.[lang] ?? { label: base.label, hint: base.hint };
}

const CAMP_INTERACTION_TRANSLATIONS: Record<
  CampInteractionKind,
  {
    en: { label: string; short: string; hint: string };
    fr: { label: string; short: string; hint: string };
  }
> = {
  campfire_talk: {
    en: { label: 'Campfire Talk', short: 'Campfire', hint: '+6 Affinity · uncovers secrets and advances Act I of Personal Arc.' },
    fr: { label: 'Discussion au Feu', short: 'Feu', hint: '+6 Affinité · révèle des secrets et lance l’Acte I de l’Arc Personnel.' },
  },
  spar_train: {
    en: { label: 'Paired Training', short: 'Spar (+XP)', hint: '+120 XP for companion and +5 tactical Affinity.' },
    fr: { label: 'Entraînement à Deux', short: 'Duel (+XP)', hint: '+120 XP pour le compagnon et +5 Affinité tactique.' },
  },
  resolve_tension: {
    en: { label: 'Resolve Tension', short: 'Reconcile', hint: '+10 Affinity · clears friction after disapproved choices.' },
    fr: { label: 'Apaiser la Tension', short: 'Concilier', hint: '+10 Affinité · apaise les tensions après des choix désapprouvés.' },
  },
  loyalty_request: {
    en: { label: 'Accept Personal Quest', short: 'Loyalty Quest', hint: 'Activates the Loyalty Mission (Act II) directly in your Journal.' },
    fr: { label: 'Accepter Quête Personnelle', short: 'Quête Loyauté', hint: 'Active la Mission de Loyauté (Acte II) directement dans le Journal.' },
  },
  romance_advance: {
    en: { label: 'Romantic Moment ♥', short: 'Romance ♥', hint: 'Intimate campfire scene that deepens romance status and +8 Affinity.' },
    fr: { label: 'Moment Romantique ♥', short: 'Romance ♥', hint: 'Scène intime au feu qui fait évoluer la romance et +8 Affinité.' },
  },
};

export function getCampInteractionText(kind: CampInteractionKind, lang: LanguageId) {
  const base = CAMP_INTERACTION_META[kind];
  if (lang === 'pt-BR') return { label: base.label, short: base.short, hint: base.hint };
  return CAMP_INTERACTION_TRANSLATIONS[kind]?.[lang] ?? { label: base.label, short: base.short, hint: base.hint };
}

/* ============================================================================
 * 4. ORGANIZATION / GUILD LOCALIZERS
 * ========================================================================== */

const ORG_ARCHETYPE_TRANSLATIONS: Record<
  OrganizationArchetype,
  {
    en: { label: string; short: string; tagline: string; bonusLabel: string };
    fr: { label: string; short: string; tagline: string; bonusLabel: string };
  }
> = {
  mercenary: {
    en: { label: 'Mercenary Company', short: 'Mercenaries', tagline: 'Paid contracts, tactical discipline, and firepower on demand.', bonusLabel: '+25% contract pay · +2 bonus to Raids/Escorts' },
    fr: { label: 'Compagnie Mercenaire', short: 'Mercenaires', tagline: 'Contrats payés, discipline tactique et puissance de feu.', bonusLabel: '+25 % paie de contrat · +2 bonus Raids/Escortes' },
  },
  community: {
    en: { label: 'Survivor Community', short: 'Community', tagline: 'Mutual aid, self-sufficiency, and protection for civilians & allies.', bonusLabel: '-25% food upkeep · +10 starting Morale · faster healing' },
    fr: { label: 'Communauté de Survivants', short: 'Communauté', tagline: 'Entraide, autosuffisance et protection des civils et alliés.', bonusLabel: '-25 % conso. vivres · +10 Moral initial · soins accélérés' },
  },
  guild: {
    en: { label: 'Adventurers Guild', short: 'Guild', tagline: 'Expeditions, dungeon delves, discoveries, and renown contracts.', bonusLabel: '+30% mission Renown · +2 bonus to Scavenge/Explore' },
    fr: { label: 'Guilde d’Aventuriers', short: 'Guilde', tagline: 'Expéditions, exploration de donjons, découvertes et renommée.', bonusLabel: '+30 % Renommée · +2 bonus Collecte/Exploration' },
  },
  syndicate: {
    en: { label: 'Syndicate / Underground', short: 'Syndicate', tagline: 'Intelligence, covert operations, leverage, and shadows.', bonusLabel: '-35% Heat gain · +2 bonus to Espionage' },
    fr: { label: 'Syndicat / Réseau Clandestin', short: 'Syndicat', tagline: 'Renseignement, opérations discrètes et trafic d’influence.', bonusLabel: '-35 % gain de Notoriété · +2 bonus Espionnage' },
  },
  militia: {
    en: { label: 'Tactical Force / Militia', short: 'Militia', tagline: 'Strict territorial defense, armed patrols, and route control.', bonusLabel: '+12 Base Defense · Outpost garrisons count double' },
    fr: { label: 'Force Tactique / Milice', short: 'Milice', tagline: 'Défense territoriale stricte, patrouilles armées et contrôle.', bonusLabel: '+12 Défense Base · Garnisons des avant-postes doublées' },
  },
  caravan: {
    en: { label: 'Convoy & Trade Route', short: 'Convoy', tagline: 'Mobility, vehicle logistics, regional trade, and supply.', bonusLabel: 'Vehicles speed up ops by 45% · +20% trade income' },
    fr: { label: 'Convoi & Route Marchande', short: 'Convoi', tagline: 'Mobilité, logistique motorisée, commerce et ravitaillement.', bonusLabel: 'Véhicules accélèrent de 45 % · +20 % revenus commerciaux' },
  },
};

export function getOrgArchetypeText(arch: OrganizationArchetype, lang: LanguageId) {
  const base = ORG_ARCHETYPE_META[arch];
  if (lang === 'pt-BR') return { label: base.label, short: base.short, tagline: base.tagline, bonusLabel: base.bonusLabel };
  return ORG_ARCHETYPE_TRANSLATIONS[arch]?.[lang] ?? base;
}

const ORG_DIVISION_TRANSLATIONS: Record<
  OrgDivisionId,
  {
    en: { label: string; short: string; effectHint: string };
    fr: { label: string; short: string; effectHint: string };
  }
> = {
  security: {
    en: { label: 'Vanguard & Security', short: 'Security', effectHint: 'Raises Base Defense and strengthens escorts & raids.' },
    fr: { label: 'Avant-Garde & Sécurité', short: 'Sécurité', effectHint: 'Augmente la Défense de la Base et renforce escortes/raids.' },
  },
  intel: {
    en: { label: 'Intelligence & Recon', short: 'Intel', effectHint: 'Lowers daily Heat and improves reconnaissance success.' },
    fr: { label: 'Renseignement & Recon', short: 'Rens.', effectHint: 'Réduit la Notoriété quotidienne et améliore les reconnaissances.' },
  },
  logistics: {
    en: { label: 'Logistics & Workshop', short: 'Logistics', effectHint: 'Produces Materials and Fuel daily at base.' },
    fr: { label: 'Logistique & Atelier', short: 'Logistique', effectHint: 'Produit Matériaux et Carburant chaque jour à la base.' },
  },
  medical: {
    en: { label: 'Medbay & Support', short: 'Medical', effectHint: 'Speeds recovery of wounded and produces Meds.' },
    fr: { label: 'Infirmerie & Soutien', short: 'Médical', effectHint: 'Accélère la guérison des blessés et produit des Soins.' },
  },
  diplomacy: {
    en: { label: 'Diplomacy & Trade', short: 'Diplomacy', effectHint: 'Generates daily income and improves faction treaties.' },
    fr: { label: 'Diplomatie & Commerce', short: 'Diplomatie', effectHint: 'Génère un revenu quotidien et améliore les traités.' },
  },
  reserve: {
    en: { label: 'Reserve / Unassigned', short: 'Reserve', effectHint: 'Rests at base remaining immediately available.' },
    fr: { label: 'Réserve / Non Assigné', short: 'Réserve', effectHint: 'Se repose à la base tout en restant disponible.' },
  },
};

export function getOrgDivisionText(div: OrgDivisionId, lang: LanguageId) {
  const base = ORG_DIVISION_META[div];
  if (lang === 'pt-BR') return { label: base.label, short: base.short, effectHint: base.effectHint };
  return ORG_DIVISION_TRANSLATIONS[div]?.[lang] ?? base;
}

const ORG_RANK_TRANSLATIONS: Record<
  OrgRank,
  { en: { short: string; defaultLabel: string; description: string }; fr: { short: string; defaultLabel: string; description: string } }
> = {
  leader: {
    en: { short: 'Leader', defaultLabel: 'Supreme Leader', description: 'Maximum command and final say over doctrines and treaties.' },
    fr: { short: 'Chef', defaultLabel: 'Chef Suprême', description: 'Commandement suprême et dernier mot sur doctrines et traités.' },
  },
  commander: {
    en: { short: 'Commander', defaultLabel: 'Commander / XO', description: 'Second in command: +3 to Operations and +35% division power.' },
    fr: { short: 'Commandant', defaultLabel: 'Commandant / Second', description: 'Commandant en second : +3 Opérations et +35 % puissance de division.' },
  },
  lieutenant: {
    en: { short: 'Lieutenant', defaultLabel: 'Captain / Lieutenant', description: 'Field officer: +2 to Operations and +25% division power.' },
    fr: { short: 'Lieutenant', defaultLabel: 'Capitaine / Lieutenant', description: 'Officier de terrain : +2 Opérations et +25 % puissance.' },
  },
  specialist: {
    en: { short: 'Specialist', defaultLabel: 'Specialist', description: 'Senior operator: +1 to Operations and +15% technical efficiency.' },
    fr: { short: 'Spécialiste', defaultLabel: 'Spécialiste', description: 'Opérateur senior : +1 Opérations et +15 % efficacité technique.' },
  },
  member: {
    en: { short: 'Member', defaultLabel: 'Full Member', description: 'Standard organization member with active voice.' },
    fr: { short: 'Membre', defaultLabel: 'Membre Actif', description: 'Membre standard de l’organisation avec voix active.' },
  },
  recruit: {
    en: { short: 'Recruit', defaultLabel: 'Recruit / Initiate', description: 'Probationary period: reduced wage while gaining experience.' },
    fr: { short: 'Recrue', defaultLabel: 'Recrue / Initié', description: 'En période probatoire : salaire réduit pendant l’expérience.' },
  },
  hired_merc: {
    en: { short: 'Mercenary', defaultLabel: 'Hired Mercenary', description: 'Paid contract: +1 to Operations, requires punctual pay.' },
    fr: { short: 'Mercenaire', defaultLabel: 'Mercenaire Engagé', description: 'Contrat payé : +1 Opérations, exige une paie ponctuelle.' },
  },
};

export function getOrgRankText(rank: OrgRank, lang: LanguageId) {
  const base = ORG_RANK_META[rank];
  const shortPt = ORG_RANK_LABELS[rank];
  if (lang === 'pt-BR') return { short: shortPt, defaultLabel: base.defaultLabel, description: base.description };
  return ORG_RANK_TRANSLATIONS[rank]?.[lang] ?? { short: shortPt, defaultLabel: base.defaultLabel, description: base.description };
}

const ORG_STRUCTURE_TRANSLATIONS: Record<
  OrgHierarchyStructure,
  { en: { label: string; short: string; bonusSummary: string }; fr: { label: string; short: string; bonusSummary: string } }
> = {
  pyramidal: {
    en: { label: 'Military Pyramid (Strict Chain)', short: 'Military Pyramid', bonusSummary: '+2 to Raids/Contracts/Escorts · +6 Base Defense' },
    fr: { label: 'Pyramide Militaire (Chaîne stricte)', short: 'Pyramide Mil.', bonusSummary: '+2 Raids/Contrats/Escortes · +6 Défense Base' },
  },
  council: {
    en: { label: 'Collegiate Council', short: 'Council', bonusSummary: '+5 internal chemistry Morale · −10% daily wages' },
    fr: { label: 'Conseil Collégial', short: 'Conseil', bonusSummary: '+5 Moral interne · −10 % salaires quotidiens' },
  },
  cells: {
    en: { label: 'Compartmentalized Cells', short: 'Secret Cells', bonusSummary: '−3 extra Heat/day · +2 to Recon & Infiltration' },
    fr: { label: 'Cellules Cloisonnées', short: 'Cellules Secr.', bonusSummary: '−3 Notoriété/jour · +2 Recon & Infiltration' },
  },
  meritocracy: {
    en: { label: 'Tactical Meritocracy', short: 'Meritocracy', bonusSummary: '+25% Operations XP · +1 general tactical bonus' },
    fr: { label: 'Méritocratie Tactique', short: 'Méritocratie', bonusSummary: '+25 % XP Opérations · +1 bonus tactique général' },
  },
  feudal: {
    en: { label: 'Court & Territorial Lordship', short: 'Court / Fief', bonusSummary: '+20% Outpost yield · +10 Defense' },
    fr: { label: 'Cour & Seigneurie Territoriale', short: 'Cour / Fief', bonusSummary: '+20 % production Avant-Postes · +10 Défense' },
  },
};

export function getOrgStructureText(st: OrgHierarchyStructure, lang: LanguageId) {
  const base = ORG_HIERARCHY_STRUCTURE_META[st];
  if (lang === 'pt-BR') return { label: base.label, short: base.short, bonusSummary: base.bonusSummary };
  return ORG_STRUCTURE_TRANSLATIONS[st]?.[lang] ?? base;
}

const FACTION_HIERARCHY_TRANSLATIONS: Record<
  FactionHierarchyStyle,
  { en: { label: string; defaultLeaderTitle: string; defaultRanks: string[] }; fr: { label: string; defaultLeaderTitle: string; defaultRanks: string[] } }
> = {
  monarchy: {
    en: { label: 'Monarchy / Nobility', defaultLeaderTitle: 'Monarch / Sovereign', defaultRanks: ['Subject', 'Squire', 'Knight', 'Baron / Dame', 'Regent', 'Monarch'] },
    fr: { label: 'Monarchie / Noblesse', defaultLeaderTitle: 'Monarque / Souverain', defaultRanks: ['Sujet', 'Écuyer', 'Chevalier', 'Baron / Dame', 'Régent', 'Monarque'] },
  },
  council: {
    en: { label: 'Council / Republic', defaultLeaderTitle: 'Archon / Chancellor', defaultRanks: ['Aspirant', 'Associate', 'Envoy', 'Magistrate', 'Councilor', 'Archon'] },
    fr: { label: 'Conseil / République', defaultLeaderTitle: 'Archonte / Chancelier', defaultRanks: ['Postulant', 'Associé', 'Émissaire', 'Magistrat', 'Conseiller', 'Archonte'] },
  },
  military: {
    en: { label: 'Military Order', defaultLeaderTitle: 'General / Marshal', defaultRanks: ['Recruit', 'Private', 'Sergeant', 'Captain', 'Colonel', 'General'] },
    fr: { label: 'Ordre Militaire', defaultLeaderTitle: 'Général / Maréchal', defaultRanks: ['Recrue', 'Soldat', 'Sergent', 'Capitaine', 'Colonel', 'Général'] },
  },
  syndicate: {
    en: { label: 'Syndicate / Underworld', defaultLeaderTitle: 'Kingpin / Architect', defaultRanks: ['Lookout', 'Enforcer', 'Operative', 'Capo', 'Underboss', 'Kingpin'] },
    fr: { label: 'Syndicat / Pègre', defaultLeaderTitle: 'Parrain / Architecte', defaultRanks: ['Guetteur', 'Exécuteur', 'Opérateur', 'Capo', 'Sous-Chef', 'Parrain'] },
  },
  guild: {
    en: { label: 'Guild / Brotherhood', defaultLeaderTitle: 'Grandmaster', defaultRanks: ['Apprentice', 'Artisan', 'Journeyman', 'Master', 'Grandmaster'] },
    fr: { label: 'Guilde / Confrérie', defaultLeaderTitle: 'Grand Maître', defaultRanks: ['Apprenti', 'Artisan', 'Compagnon', 'Maître', 'Grand Maître'] },
  },
  cult: {
    en: { label: 'Religious Order / Cult', defaultLeaderTitle: 'High Priest', defaultRanks: ['Neophyte', 'Acolyte', 'Zealot', 'Priest', 'High Priest'] },
    fr: { label: 'Ordre Religieux / Culte', defaultLeaderTitle: 'Grand Prêtre', defaultRanks: ['Néophyte', 'Acolyte', 'Zélote', 'Prêtre', 'Grand Prêtre'] },
  },
  corporate: {
    en: { label: 'Megacorp / Consortium', defaultLeaderTitle: 'Chief Executive (CEO)', defaultRanks: ['Contractor', 'Analyst', 'Coordinator', 'Manager', 'Director', 'CEO'] },
    fr: { label: 'Mégacorporation / Consortium', defaultLeaderTitle: 'Directeur Général (PDG)', defaultRanks: ['Sous-traitant', 'Analyste', 'Coordinateur', 'Gérant', 'Directeur', 'PDG'] },
  },
};

export function getFactionHierarchyText(style: FactionHierarchyStyle, lang: LanguageId) {
  const base = FACTION_HIERARCHY_STYLE_META[style];
  if (lang === 'pt-BR') return { label: base.label, defaultLeaderTitle: base.defaultLeaderTitle, defaultRanks: base.defaultRanks };
  return FACTION_HIERARCHY_TRANSLATIONS[style]?.[lang] ?? base;
}

const ORG_OP_TRANSLATIONS: Record<
  OrgOperationKind,
  { en: { label: string; short: string }; fr: { label: string; short: string } }
> = {
  scavenge: { en: { label: 'Scavenge & Supplies', short: 'Scavenge' }, fr: { label: 'Collecte & Vivres', short: 'Collecte' } },
  recon: { en: { label: 'Recon & Espionage', short: 'Recon' }, fr: { label: 'Recon & Espionnage', short: 'Recon' } },
  contract: { en: { label: 'Mercenary Contract', short: 'Contract' }, fr: { label: 'Contrat Mercenaire', short: 'Contrat' } },
  escort: { en: { label: 'Escort & Convoy', short: 'Escort' }, fr: { label: 'Escorte & Convoi', short: 'Escorte' } },
  raid: { en: { label: 'Tactical Incursion / Raid', short: 'Raid' }, fr: { label: 'Incursion Tactique / Raid', short: 'Raid' } },
  diplomacy: { en: { label: 'Diplomatic Mission', short: 'Diplomacy' }, fr: { label: 'Mission Diplomatique', short: 'Diplomatie' } },
  rescue: { en: { label: 'Emergency Rescue', short: 'Rescue' }, fr: { label: 'Sauvetage d’Urgence', short: 'Sauvetage' } },
};

export function getOrgOpKindText(kind: OrgOperationKind, lang: LanguageId) {
  const base = ORG_OPERATION_KIND_META[kind];
  if (lang === 'pt-BR') return { label: base.label, short: base.short };
  return ORG_OP_TRANSLATIONS[kind]?.[lang] ?? base;
}

const ORG_OUTPOST_TRANSLATIONS: Record<
  OrgOutpostSpecialty,
  { en: { label: string; yieldLabel: string }; fr: { label: string; yieldLabel: string } }
> = {
  food: { en: { label: 'Food Production', yieldLabel: 'Food / day' }, fr: { label: 'Production Alimentaire', yieldLabel: 'Vivres / jour' } },
  fuel: { en: { label: 'Fuel Depot', yieldLabel: 'Fuel / day' }, fr: { label: 'Dépôt de Carburant', yieldLabel: 'Carburant / jour' } },
  materials: { en: { label: 'Workshop / Parts Depot', yieldLabel: 'Materials / day' }, fr: { label: 'Atelier / Pièces', yieldLabel: 'Matériaux / jour' } },
  meds: { en: { label: 'Medical Post / Pharmacy', yieldLabel: 'Meds / day' }, fr: { label: 'Poste Médical / Pharmacie', yieldLabel: 'Soins / jour' } },
  intel: { en: { label: 'Watchtower & Intel Post', yieldLabel: '-Heat & +Defense / day' }, fr: { label: 'Poste de Guet & Rens.', yieldLabel: '-Notoriété & +Défense / jour' } },
  income: { en: { label: 'Trade Post / Toll', yieldLabel: 'Income / day' }, fr: { label: 'Comptoir Commercial', yieldLabel: 'Revenu / jour' } },
};

export function getOrgOutpostText(spec: OrgOutpostSpecialty, lang: LanguageId) {
  const base = ORG_OUTPOST_SPECIALTY_META[spec];
  if (lang === 'pt-BR') return { label: base.label, yieldLabel: base.yieldLabel };
  return ORG_OUTPOST_TRANSLATIONS[spec]?.[lang] ?? base;
}

const TREATY_TRANSLATIONS: Record<
  FactionTreaty,
  { en: { label: string; hint: string }; fr: { label: string; hint: string } }
> = {
  none: { en: { label: 'No Treaty', hint: 'Informal relations with no signed accord.' }, fr: { label: 'Sans Traité', hint: 'Relations informelles sans accord signé.' } },
  non_aggression: { en: { label: 'Non-Aggression', hint: 'Reduces ambush risk in nearby operations.' }, fr: { label: 'Non-Agression', hint: 'Réduit les embuscades dans les opérations proches.' } },
  trade_pact: { en: { label: 'Trade Pact', hint: 'Generates passive daily income and resource discounts.' }, fr: { label: 'Pacte Commercial', hint: 'Génère un revenu passif quotidien et des remises.' } },
  alliance: { en: { label: 'Strategic Alliance', hint: '+15% operation success in the region and defensive backup.' }, fr: { label: 'Alliance Stratégique', hint: '+15 % succès d’opérations dans la région et soutien défensif.' } },
  war: { en: { label: 'Open War', hint: 'Active conflict: high retaliation risk and Heat spike.' }, fr: { label: 'Guerre Ouverte', hint: 'Conflit actif : fort risque de représailles et Notoriété.' } },
};

export function getFactionTreatyText(treaty: FactionTreaty, lang: LanguageId) {
  const base = FACTION_TREATY_META[treaty];
  if (lang === 'pt-BR') return { label: base.label, hint: base.hint };
  return TREATY_TRANSLATIONS[treaty]?.[lang] ?? base;
}

export function getOrgPolicyText(
  category: 'rations' | 'conduct' | 'recruitment',
  key: string,
  lang: LanguageId,
): { label: string; hint: string } {
  const map: Record<string, Record<string, { en: { label: string; hint: string }; fr: { label: string; hint: string } }>> = {
    rations: {
      generous: { en: { label: 'Generous', hint: '+4 Morale/day · +40% Food consumption' }, fr: { label: 'Généreuses', hint: '+4 Moral/jour · +40 % conso. vivres' } },
      standard: { en: { label: 'Standard', hint: 'Normal balance between Morale and reserves' }, fr: { label: 'Standard', hint: 'Équilibre normal entre Moral et réserves' } },
      strict: { en: { label: 'Rationed', hint: '-35% Food consumption · -5 Morale/day' }, fr: { label: 'Rationnées', hint: '-35 % conso. vivres · -5 Moral/jour' } },
    },
    conduct: {
      merciful: { en: { label: 'Merciful', hint: 'Lowers Heat (-2/day) and pleases empathetic allies' }, fr: { label: 'Miséricordieuse', hint: 'Réduit la Notoriété (-2/j) et plaît aux alliés empathiques' } },
      pragmatic: { en: { label: 'Pragmatic', hint: 'Balanced: results-focused without extremes' }, fr: { label: 'Pragmatique', hint: 'Équilibrée : axée sur les résultats sans excès' } },
      ruthless: { en: { label: 'Ruthless', hint: '+2 Raid/Contract bonus · +Heat and friction with empathetic allies' }, fr: { label: 'Impitoyable', hint: '+2 Raids/Contrats · +Notoriété et friction interne' } },
    },
    recruitment: {
      open: { en: { label: 'Open Doors', hint: '25% cheaper hiring · higher chance of tricky traits' }, fr: { label: 'Portes Ouvertes', hint: 'Recrutement 25 % moins cher · traits risqués possibles' } },
      selective: { en: { label: 'Selective', hint: 'Balanced candidates and higher loyalty' }, fr: { label: 'Sélective', hint: 'Candidats équilibrés et loyauté accrue' } },
      contract: { en: { label: 'Mercenary Contract', hint: 'Focus on paid specialists on demand' }, fr: { label: 'Contrat Mercenaire', hint: 'Priorité aux spécialistes engagés à la demande' } },
    },
  };
  const ptEntry = (ORG_POLICY_META[category] as Record<string, { label: string; hint: string }>)[key];
  if (lang === 'pt-BR') return ptEntry ?? { label: key, hint: '' };
  return map[category]?.[key]?.[lang] ?? ptEntry ?? { label: key, hint: '' };
}

/* ============================================================================
 * 5. CLASH ARENA LOCALIZERS
 * ========================================================================== */

const CLASH_TRANSLATIONS: Record<
  ClashArchetype,
  {
    en: {
      label: string;
      shortLabel: string;
      hpLabel: string;
      postureLabel: string;
      staggerLabel: string;
      soloSurgeTitle: string;
      partyComboTitle: string;
      zones: Record<ClashZone, { label: string; hint: string }>;
      maneuvers: Record<string, { label: string; shortHint: string }>;
    };
    fr: {
      label: string;
      shortLabel: string;
      hpLabel: string;
      postureLabel: string;
      staggerLabel: string;
      soloSurgeTitle: string;
      partyComboTitle: string;
      zones: Record<ClashZone, { label: string; hint: string }>;
      maneuvers: Record<string, { label: string; shortHint: string }>;
    };
  }
> = {
  combat: {
    en: {
      label: 'Tactical Combat',
      shortLabel: 'Combat',
      hpLabel: 'HP / Vigor',
      postureLabel: 'Posture',
      staggerLabel: 'BROKEN!',
      soloSurgeTitle: 'Breaking Strike',
      partyComboTitle: 'Combined Strike',
      zones: {
        close: { label: 'Vanguard (Melee)', hint: '+20% STR/Posture damage · +risk' },
        mid: { label: 'Cover', hint: 'Balanced · -3 incoming damage' },
        far: { label: 'Flank / Ranged', hint: '+2 DEX/INT · -5 melee damage taken' },
      },
      maneuvers: {
        primary: { label: 'Strike Target', shortHint: 'Direct damage' },
        break_posture: { label: 'Break Posture', shortHint: 'Stagger / Interrupt' },
        reposition: { label: 'Reposition', shortHint: 'Switch zone + Shield' },
        defend: { label: 'Guard & Catch Breath', shortHint: '+Shield +HP' },
      },
    },
    fr: {
      label: 'Combat Tactique',
      shortLabel: 'Combat',
      hpLabel: 'Vigueur / PV',
      postureLabel: 'Posture',
      staggerLabel: 'BRISÉ !',
      soloSurgeTitle: 'Frappe de Rupture',
      partyComboTitle: 'Frappe Combinée',
      zones: {
        close: { label: 'Avant-Garde (Mêlée)', hint: '+20 % dégâts FOR/Posture · +risque' },
        mid: { label: 'Couvert', hint: 'Équilibré · -3 dégâts reçus' },
        far: { label: 'Flanc / Distance', hint: '+2 DEX/INT · -5 dégâts de mêlée' },
      },
      maneuvers: {
        primary: { label: 'Attaquer Cible', shortHint: 'Dégâts directs' },
        break_posture: { label: 'Briser Posture', shortHint: 'Étourdir / Annuler' },
        reposition: { label: 'Se Repositionner', shortHint: 'Changer de zone + Bouclier' },
        defend: { label: 'Garde & Souffle', shortHint: '+Bouclier +PV' },
      },
    },
  },
  chase: {
    en: {
      label: 'Pursuit & Escape',
      shortLabel: 'Chase',
      hpLabel: 'Stamina',
      postureLabel: 'Pace',
      staggerLabel: 'OFF-BALANCE!',
      soloSurgeTitle: 'Unstoppable Sprint',
      partyComboTitle: 'Coordinated Escape',
      zones: {
        close: { label: 'Bumper-to-Bumper', hint: 'Max risk · can topple' },
        mid: { label: 'Short Lead', hint: 'Cutoff and shortcut maneuvers' },
        far: { label: 'Clean Lead', hint: '+Faster escape · -pressure' },
      },
      maneuvers: {
        primary: { label: 'Push Escape', shortHint: '+Escape Progress' },
        break_posture: { label: 'Block Path', shortHint: 'Slow pursuer' },
        reposition: { label: 'Cut Shortcut', shortHint: 'Gain zone' },
        defend: { label: 'Lose Tail / Breath', shortHint: '-Pressure +Shield' },
      },
    },
    fr: {
      label: 'Poursuite & Fuite',
      shortLabel: 'Poursuite',
      hpLabel: 'Souffle',
      postureLabel: 'Rythme',
      staggerLabel: 'DÉSÉQUILIBRÉ !',
      soloSurgeTitle: 'Élan Imparable',
      partyComboTitle: 'Manœuvre de Fuite',
      zones: {
        close: { label: 'Au Contact', hint: 'Risque max · peut renverser' },
        mid: { label: 'Courte Distance', hint: 'Coupes et raccourcis' },
        far: { label: 'Avance', hint: '+Fuite accélérée · -pression' },
      },
      maneuvers: {
        primary: { label: 'Accélérer la Fuite', shortHint: '+Progression Fuite' },
        break_posture: { label: 'Bloquer le Passage', shortHint: 'Ralentir poursuivant' },
        reposition: { label: 'Couper au Court', shortHint: 'Gagner une zone' },
        defend: { label: 'Semer / Souffle', shortHint: '-Pression +Bouclier' },
      },
    },
  },
  social: {
    en: {
      label: 'Social Duel & Interrogation',
      shortLabel: 'Social Duel',
      hpLabel: 'Composure',
      postureLabel: 'Guard',
      staggerLabel: 'EXPOSED!',
      soloSurgeTitle: 'Rhetorical Checkmate',
      partyComboTitle: 'Coordinated Pressure',
      zones: {
        close: { label: 'Direct Pressure', hint: '+25% CHA impact · +risk' },
        mid: { label: 'Debate', hint: 'Balanced · WIS reading' },
        far: { label: 'Backstage', hint: '+2 INT/WIS · shields composure' },
      },
      maneuvers: {
        primary: { label: 'Press Argument', shortHint: 'Drain Composure' },
        break_posture: { label: 'Expose Contradiction', shortHint: 'Break Guard' },
        reposition: { label: 'Shift Angle', shortHint: 'Switch stance' },
        defend: { label: 'Keep Composure', shortHint: '+Composure +Shield' },
      },
    },
    fr: {
      label: 'Duel Social & Interrogatoire',
      shortLabel: 'Duel Social',
      hpLabel: 'Sang-Froid',
      postureLabel: 'Défense',
      staggerLabel: 'EXPOSÉ !',
      soloSurgeTitle: 'Échec et Mat Rhétorique',
      partyComboTitle: 'Pression Coordonnée',
      zones: {
        close: { label: 'Pression Directe', hint: '+25 % impact CHA · +risque' },
        mid: { label: 'Débat', hint: 'Équilibré · lecture SAG' },
        far: { label: 'Coulisses', hint: '+2 INT/SAG · protège sang-froid' },
      },
      maneuvers: {
        primary: { label: 'Appuyer l’Argument', shortHint: 'Drainer Sang-Froid' },
        break_posture: { label: 'Révéler Contradiction', shortHint: 'Briser Défense' },
        reposition: { label: 'Changer d’Approche', shortHint: 'Changer de posture' },
        defend: { label: 'Garder son Calme', shortHint: '+Sang-Froid +Bouclier' },
      },
    },
  },
  siege: {
    en: {
      label: 'Siege & Survival',
      shortLabel: 'Siege',
      hpLabel: 'Wave Strength',
      postureLabel: 'Advance',
      staggerLabel: 'CONTAINED!',
      soloSurgeTitle: 'Last Line',
      partyComboTitle: 'Squad Volley',
      zones: {
        close: { label: 'Breach', hint: 'Hold advance at the barricade' },
        mid: { label: 'Firing Line', hint: 'Steady damage + cover' },
        far: { label: 'Rearguard', hint: 'Support + tactics' },
      },
      maneuvers: {
        primary: { label: 'Concentrated Fire', shortHint: 'Contain wave' },
        break_posture: { label: 'Repel Breach', shortHint: 'Area lockdown' },
        reposition: { label: 'Shift Line', shortHint: 'Adjust position' },
        defend: { label: 'Reinforce Barricade', shortHint: '+Barricade' },
      },
    },
    fr: {
      label: 'Siège & Survie',
      shortLabel: 'Siège',
      hpLabel: 'Force de Vague',
      postureLabel: 'Avance',
      staggerLabel: 'CONTENUE !',
      soloSurgeTitle: 'Dernière Ligne',
      partyComboTitle: 'Salve d’Équipe',
      zones: {
        close: { label: 'Brèche', hint: 'Contient la poussée à la barricade' },
        mid: { label: 'Ligne de Tir', hint: 'Dégâts réguliers + couvert' },
        far: { label: 'Arrière-Garde', hint: 'Soutien + tactique' },
      },
      maneuvers: {
        primary: { label: 'Tir Concentré', shortHint: 'Contenir la vague' },
        break_posture: { label: 'Repousser la Brèche', shortHint: 'Verrouillage de zone' },
        reposition: { label: 'Déplacer la Ligne', shortHint: 'Ajuster la position' },
        defend: { label: 'Renforcer Barricade', shortHint: '+Barricade' },
      },
    },
  },
};

export function getClashArchetypeText(arch: ClashArchetype, lang: LanguageId) {
  const base = CLASH_ARCHETYPE_META[arch];
  if (lang === 'pt-BR') {
    const mMap: Record<string, { label: string; shortHint: string }> = {};
    for (const m of base.maneuvers) mMap[m.id] = { label: m.label, shortHint: m.shortHint };
    return {
      label: base.label,
      shortLabel: base.shortLabel,
      hpLabel: base.hpLabel,
      postureLabel: base.postureLabel,
      staggerLabel: base.staggerLabel,
      soloSurgeTitle: base.soloSurgeTitle,
      partyComboTitle: base.partyComboTitle,
      zones: base.zones,
      maneuvers: mMap,
    };
  }
  return CLASH_TRANSLATIONS[arch]?.[lang] ?? CLASH_TRANSLATIONS.combat.en;
}

const ALLY_DIRECTIVE_TRANSLATIONS: Record<
  ClashAllyDirective,
  { en: { label: string; short: string; hint: string }; fr: { label: string; short: string; hint: string } }
> = {
  strike: { en: { label: 'Attack', short: 'Atk', hint: 'Deals direct damage to the selected target' }, fr: { label: 'Attaquer', short: 'Atq', hint: 'Inflige des dégâts directs à la cible' } },
  guard: { en: { label: 'Protect', short: 'Def', hint: 'Grants shield to the hero and absorbs pressure' }, fr: { label: 'Protéger', short: 'Déf', hint: 'Confère un bouclier au héros et absorbe la pression' } },
  flank: { en: { label: 'Flank', short: 'Flk', hint: 'Focuses on breaking Posture/Guard or advancing Escape' }, fr: { label: 'Flanquer', short: 'Flq', hint: 'Brise la Posture/Défense ou accélère la Fuite' } },
  support: { en: { label: 'Support', short: 'Sup', hint: 'Restores HP/Composure and charges +20 Synergy' }, fr: { label: 'Soutien', short: 'Sou', hint: 'Restaure Vigueur/Sang-Froid et charge +20 Synergie' } },
};

export function getAllyDirectiveText(dir: ClashAllyDirective, lang: LanguageId) {
  const base = ALLY_DIRECTIVE_META[dir];
  if (lang === 'pt-BR') return { label: base.label, short: base.short, hint: base.hint };
  return ALLY_DIRECTIVE_TRANSLATIONS[dir]?.[lang] ?? base;
}

export function getItemWarningLabel(lang: LanguageId) {
  return {
    replaces: (name: string, slotLabel: string) =>
      pickLang(lang, `Substitui ${name} (${slotLabel})`, `Replaces ${name} (${slotLabel})`, `Remplace ${name} (${slotLabel})`),
    unequipTwoHanded: (name: string) =>
      pickLang(lang, `Desequipa ${name} (arma de duas mãos)`, `Unequips ${name} (two-handed weapon)`, `Déséquipe ${name} (arme à deux mains)`),
    unequipShieldNeedsHand: (name: string) =>
      pickLang(lang, `Desequipa ${name} (escudo requer 1 mão livre)`, `Unequips ${name} (shield needs 1 free hand)`, `Déséquipe ${name} (le bouclier requiert 1 main libre)`),
    stealthDisadvantage: () =>
      pickLang(lang, 'Impõe Desvantagem em Furtividade', 'Imposes Disadvantage on Stealth', 'Impose le Désavantage en Discrétion'),
    lacksStrReq: () =>
      pickLang(lang, 'FOR insuficiente (−3m deslocamento)', 'Insufficient STR (−10 ft speed)', 'FOR insuffisante (−3 m de vitesse)'),
    nonProficientArmor: () =>
      pickLang(lang, 'Sem proficiência nesta armadura', 'Not proficient with this armor', 'Non maîtrisé avec cette armure'),
    exceedsAttunement: () =>
      pickLang(lang, 'Excede o limite de 3 Sintonias mágicas!', 'Exceeds the 3 magic Attunement limit!', 'Dépasse la limite de 3 Harmonisations magiques !'),
    heroEquippedTransfer: (playerName: string) =>
      pickLang(
        lang,
        `⚠ Atualmente equipado em ${playerName} (transferir vai desequipar de ${playerName})`,
        `⚠ Currently equipped on ${playerName} (transferring unequips from ${playerName})`,
        `⚠ Actuellement équipé sur ${playerName} (le transfert le déséquipera de ${playerName})`,
      ),
  };
}

const CLASS_RESOURCE_TRANSLATIONS: Record<
  string,
  Record<'en' | 'fr', { name: string; shortName: string }>
> = {
  second_wind: {
    en: { name: 'Second Wind', shortName: '2nd Wind' },
    fr: { name: 'Second Souffle', shortName: 'Souffle' },
  },
  action_surge: {
    en: { name: 'Action Surge', shortName: 'Surge' },
    fr: { name: 'Fougue', shortName: 'Fougue' },
  },
  rage: {
    en: { name: 'Rage', shortName: 'Rage' },
    fr: { name: 'Rage', shortName: 'Rage' },
  },
  lay_on_hands: {
    en: { name: 'Lay on Hands (HP)', shortName: 'Lay Hands' },
    fr: { name: 'Imposition des mains (PV)', shortName: 'Imposition' },
  },
  channel_divinity: {
    en: { name: 'Channel Divinity', shortName: 'Divinity' },
    fr: { name: 'Conduit divin', shortName: 'Divinité' },
  },
  bardic_inspiration: {
    en: { name: 'Bardic Inspiration', shortName: 'Bard Insp.' },
    fr: { name: 'Inspiration bardique', shortName: 'Insp. bard.' },
  },
  focus_points: {
    en: { name: 'Focus Points (Ki)', shortName: 'Focus' },
    fr: { name: 'Points de Concentration (Ki)', shortName: 'Ki' },
  },
  wild_shape: {
    en: { name: 'Wild Shape', shortName: 'Wild Shape' },
    fr: { name: 'Forme sauvage', shortName: 'Forme' },
  },
  sorcery_points: {
    en: { name: 'Sorcery Points', shortName: 'Sorcery' },
    fr: { name: 'Points de sorcellerie', shortName: 'Sorcell.' },
  },
  innate_sorcery: {
    en: { name: 'Innate Sorcery', shortName: 'Innate' },
    fr: { name: 'Sorcellerie innée', shortName: 'Innée' },
  },
  luck_points: {
    en: { name: 'Luck Points', shortName: 'Luck' },
    fr: { name: 'Points de Chance', shortName: 'Chance' },
  },
};

export function getClassResourceText(
  id: string,
  lang: LanguageId,
  fallbackName: string,
  fallbackShort: string,
): { name: string; shortName: string } {
  if (lang === 'pt-BR') return { name: fallbackName, shortName: fallbackShort };
  return CLASS_RESOURCE_TRANSLATIONS[id]?.[lang] ?? { name: fallbackName, shortName: fallbackShort };
}
