import { pickLang } from '../i18n/pure.js';
import type {
  AttributeId,
  BaseStationRole,
  BaseSupplies,
  LanguageId,
  NpcRecord,
  StrongholdState,
  WorldThemeId,
} from '../types/game.js';
import {
  defaultBaseSuppliesForTheme,
  getAttributeModifier,
  getSupplyMetaForTheme,
} from './rpgSystem.js';

export const BASE_STATION_ROLES: BaseStationRole[] = [
  'watch',
  'medic',
  'engineer',
  'scavenger',
];

export function getBaseStationMeta(
  role: BaseStationRole,
  lang: LanguageId = 'pt-BR',
): {
  label: string;
  hint: string;
  keyAttr: AttributeId;
} {
  switch (role) {
    case 'watch':
      return {
        label: pickLang(lang, 'Vigia do Perímetro', 'Perimeter Watch', 'Vigie du Périmètre'),
        hint: pickLang(
          lang,
          'Aumenta Defesa e reduz Ameaça diária (SAB)',
          'Boosts Defense & lowers daily Threat (WIS)',
          'Augmente la Défense et réduit la Menace (SAG)',
        ),
        keyAttr: 'wis',
      };
    case 'medic':
      return {
        label: pickLang(lang, 'Médico / Alquimista', 'Medic / Herbalist', 'Médecin / Herboriste'),
        hint: pickLang(
          lang,
          '+Remédios/dia e cura ferimentos na base (INT)',
          '+Meds/day & heals injured allies at base (INT)',
          '+Soins/jour et soigne les alliés blessés (INT)',
        ),
        keyAttr: 'int',
      };
    case 'engineer':
      return {
        label: pickLang(lang, 'Engenheiro / Oficina', 'Engineer / Mechanic', 'Ingénieur / Mécanicien'),
        hint: pickLang(
          lang,
          '+Materiais/dia e repara veículos (INT)',
          '+Materials/day & repairs vehicles (INT)',
          '+Matériaux/jour et répare les véhicules (INT)',
        ),
        keyAttr: 'int',
      };
    case 'scavenger':
      return {
        label: pickLang(lang, 'Coletor / Batedor', 'Scavenger / Scout', 'Éclaireur / Collecteur'),
        hint: pickLang(
          lang,
          '+Provisões & Munição/Combustível por dia (DES)',
          '+Food & Ammo/Fuel daily yield (DEX)',
          '+Vivres et Munitions/Carburant par jour (DEX)',
        ),
        keyAttr: 'dex',
      };
  }
}

export function normalizeDefensePct(
  stronghold?: Pick<StrongholdState, 'defense' | 'upgrades'> | null,
): number {
  if (!stronghold) return 20;
  const raw = Math.round(stronghold.defense ?? 20);
  if (raw > 100) {
    // Gracefully converts legacy uncapped defense values (e.g. 400+) to balanced 0..100 scale
    const upgradesBonus = Math.min(45, (stronghold.upgrades?.length ?? 0) * 15);
    return Math.max(25, Math.min(100, 40 + upgradesBonus));
  }
  return Math.max(0, Math.min(100, raw));
}

export interface BaseSecuritySummary {
  baseDefense: number;
  watchBonus: number;
  effectiveDefense: number;
  threatPct: number;
  siegeRisk: 'safe' | 'alert' | 'imminent';
  assignedStaff: Array<{ role: BaseStationRole; npc: NpcRecord }>;
  dailyYieldPreview: {
    foodDelta: number;
    medsDelta: number;
    materialsDelta: number;
    ammoDelta: number;
    fuelDelta: number;
    threatDelta: number;
    vehicleRepairPct: number;
  };
}

function getAssignedNpcForRole(
  stronghold: StrongholdState | undefined,
  npcs: NpcRecord[],
  role: BaseStationRole,
): NpcRecord | undefined {
  const npcId = stronghold?.stationAssignments?.[role];
  if (!npcId) return undefined;
  return npcs.find((n) => n.id === npcId && n.status === 'alive');
}

export function computeBaseSecuritySummary(
  stronghold: StrongholdState | undefined,
  npcs: NpcRecord[] = [],
  orgHeat = 0,
): BaseSecuritySummary {
  const baseDefense = normalizeDefensePct(stronghold);
  const builtIds = new Set((stronghold?.upgrades ?? []).map((u) => u.id));
  const assignedStaff: Array<{ role: BaseStationRole; npc: NpcRecord }> = [];

  for (const r of BASE_STATION_ROLES) {
    const npc = getAssignedNpcForRole(stronghold, npcs, r);
    if (npc) assignedStaff.push({ role: r, npc });
  }

  const watchNpc = getAssignedNpcForRole(stronghold, npcs, 'watch');
  const medicNpc = getAssignedNpcForRole(stronghold, npcs, 'medic');
  const engNpc = getAssignedNpcForRole(stronghold, npcs, 'engineer');
  const scavNpc = getAssignedNpcForRole(stronghold, npcs, 'scavenger');

  const watchMod = watchNpc
    ? Math.max(0, getAttributeModifier(watchNpc.attributes?.wis ?? 10))
    : 0;
  const watchBonus = watchNpc ? Math.min(18, 8 + watchMod * 2) : 0;
  const effectiveDefense = Math.min(100, baseDefense + watchBonus);
  const threatPct = Math.max(0, Math.min(100, Math.round(stronghold?.threat ?? 15)));

  const siegeRisk: 'safe' | 'alert' | 'imminent' =
    threatPct >= effectiveDefense && threatPct >= 55
      ? 'imminent'
      : threatPct >= effectiveDefense - 15 || threatPct >= 65
        ? 'alert'
        : 'safe';

  const hasMedbay = builtIds.has('medbay');
  const hasWorkshop = builtIds.has('workshop');
  const hasBarricade = builtIds.has('barricade');

  const foodGain = scavNpc ? 2 : 0;
  const foodDelta = foodGain - 1; // 1 unit consumed per day
  const medsDelta = (hasMedbay ? 1 : 0) + (medicNpc ? 1 : 0);
  const materialsDelta = (hasWorkshop ? 1 : 0) + (engNpc ? 1 : 0);
  const ammoDelta = scavNpc ? 5 : 0;
  const fuelDelta = scavNpc ? 1 : 0;
  const vehicleRepairPct = (hasWorkshop ? 8 : 0) + (engNpc ? 12 : 0);

  const rawThreatGrowth =
    4 +
    Math.round(Math.max(0, orgHeat) / 25) -
    (hasBarricade ? 4 : 0) -
    (watchNpc ? 5 + watchMod : 0);

  return {
    baseDefense,
    watchBonus,
    effectiveDefense,
    threatPct,
    siegeRisk,
    assignedStaff,
    dailyYieldPreview: {
      foodDelta,
      medsDelta,
      materialsDelta,
      ammoDelta,
      fuelDelta,
      threatDelta: rawThreatGrowth,
      vehicleRepairPct,
    },
  };
}

export function processStrongholdDailyTick(
  stronghold: StrongholdState,
  npcs: NpcRecord[],
  orgHeat: number,
  day: number,
  primaryTheme: WorldThemeId,
  lang: LanguageId = 'pt-BR',
): {
  nextStronghold: StrongholdState;
  nextNpcs: NpcRecord[];
  summary: string;
  triggerSiegeAlert: boolean;
} {
  const prevTickDay = stronghold.lastDailyTickDay ?? 0;
  const security = computeBaseSecuritySummary(stronghold, npcs, orgHeat);
  if (day <= prevTickDay) {
    return {
      nextStronghold: stronghold,
      nextNpcs: npcs,
      summary: '',
      triggerSiegeAlert: false,
    };
  }

  const supplies: BaseSupplies = {
    ...(stronghold.supplies ?? defaultBaseSuppliesForTheme(primaryTheme)),
  };

  let nextDefense = security.baseDefense;
  let extraThreat = 0;

  // Daily food ration check
  if (supplies.food >= 1) {
    supplies.food += security.dailyYieldPreview.foodDelta;
    supplies.food = Math.max(0, supplies.food);
  } else {
    supplies.food = Math.max(0, security.dailyYieldPreview.foodDelta + 1);
    nextDefense = Math.max(0, nextDefense - 5);
    extraThreat += 6;
  }

  supplies.meds = Math.max(0, supplies.meds + security.dailyYieldPreview.medsDelta);
  supplies.materials = Math.max(0, supplies.materials + security.dailyYieldPreview.materialsDelta);
  supplies.ammo = Math.max(0, supplies.ammo + security.dailyYieldPreview.ammoDelta);
  supplies.fuel = Math.max(0, supplies.fuel + security.dailyYieldPreview.fuelDelta);

  const repairPct = security.dailyYieldPreview.vehicleRepairPct;
  const nextVehicles =
    repairPct > 0 && stronghold.vehicles?.length
      ? stronghold.vehicles.map((v) => ({
          ...v,
          condition: Math.min(100, (v.condition ?? 100) + repairPct),
        }))
      : stronghold.vehicles;

  const medicAssigned = Boolean(getAssignedNpcForRole(stronghold, npcs, 'medic'));
  const nextNpcs = npcs.map((n) => {
    if (n.status === 'alive' && !n.inParty) {
      const restVigor = medicAssigned
        ? n.maxVigor ?? n.vigor
        : Math.min(n.maxVigor ?? 100, (n.vigor ?? 100) + 15);
      return {
        ...n,
        vigor: restVigor,
        ...(medicAssigned ? { injuryNote: undefined } : {}),
      };
    }
    return n;
  });

  const nextThreat = Math.max(
    0,
    Math.min(
      100,
      security.threatPct + security.dailyYieldPreview.threatDelta + extraThreat,
    ),
  );

  const effectiveAfter = Math.min(100, nextDefense + security.watchBonus);
  const triggerSiegeAlert = nextThreat >= effectiveAfter && nextThreat >= 55;

  const sMeta = getSupplyMetaForTheme(primaryTheme, lang);
  const parts: string[] = [];
  if (security.dailyYieldPreview.foodDelta !== 0) {
    parts.push(`${security.dailyYieldPreview.foodDelta > 0 ? '+' : ''}${security.dailyYieldPreview.foodDelta} ${sMeta.food.label}`);
  }
  if (security.dailyYieldPreview.medsDelta > 0) {
    parts.push(`+${security.dailyYieldPreview.medsDelta} ${sMeta.meds.label}`);
  }
  if (security.dailyYieldPreview.materialsDelta > 0) {
    parts.push(`+${security.dailyYieldPreview.materialsDelta} ${sMeta.materials.label}`);
  }
  if (security.dailyYieldPreview.ammoDelta > 0) {
    parts.push(`+${security.dailyYieldPreview.ammoDelta} ${sMeta.ammo.label}`);
  }
  parts.push(`${pickLang(lang, 'Ameaça', 'Threat', 'Menace')}: ${nextThreat}%`);

  const summary = parts.join(' · ');

  return {
    nextStronghold: {
      ...stronghold,
      defense: nextDefense,
      threat: nextThreat,
      lastDailyTickDay: day,
      dailyReport: `${pickLang(lang, 'Dia', 'Day', 'Jour')} ${day}: ${summary}`,
      supplies,
      vehicles: nextVehicles,
    },
    nextNpcs,
    summary,
    triggerSiegeAlert,
  };
}

export function reinforceBasePerimeter(
  stronghold: StrongholdState,
  primaryTheme: WorldThemeId,
  lang: LanguageId = 'pt-BR',
):
  | { ok: true; nextStronghold: StrongholdState; message: string }
  | { ok: false; message: string } {
  const supplies: BaseSupplies = {
    ...(stronghold.supplies ?? defaultBaseSuppliesForTheme(primaryTheme)),
  };
  if ((supplies.materials ?? 0) < 2) {
    const sMeta = getSupplyMetaForTheme(primaryTheme, lang);
    return {
      ok: false,
      message: pickLang(
        lang,
        `Precisa de 2 ${sMeta.materials.label} para reforçar o perímetro.`,
        `Requires 2 ${sMeta.materials.label} to reinforce the perimeter.`,
        `Nécessite 2 ${sMeta.materials.label} pour renforcer le périmètre.`,
      ),
    };
  }

  const prevDef = normalizeDefensePct(stronghold);
  const prevThreat = Math.max(0, Math.min(100, Math.round(stronghold.threat ?? 15)));
  const nextDef = Math.min(100, prevDef + 12);
  const nextThreat = Math.max(0, prevThreat - 8);
  supplies.materials -= 2;

  return {
    ok: true,
    nextStronghold: {
      ...stronghold,
      defense: nextDef,
      threat: nextThreat,
      supplies,
    },
    message: pickLang(
      lang,
      `Perímetro reforçado (-2 Materiais): Defesa ${nextDef}% · Ameaça ${nextThreat}%`,
      `Perimeter reinforced (-2 Materials): Defense ${nextDef}% · Threat ${nextThreat}%`,
      `Périmètre renforcé (-2 Matériaux) : Défense ${nextDef}% · Menace ${nextThreat}%`,
    ),
  };
}
