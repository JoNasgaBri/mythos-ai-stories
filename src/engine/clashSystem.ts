import { DND_WEAPON_MASTERIES } from '../data/dnd52Catalog.js';
import { pickLang } from '../i18n/pure.js';
import {
  getEquippedWeaponDndProfile,
  hydrateDnd52ClashState,
} from './dnd52ClashResolver.js';
import { isDndRuleset } from './dnd52Rules.js';
import {
  getAttributeModifier,
  getEffectiveAttributes,
  getProficiencyBonus,
} from './rpgSystem.js';
import type {
  AttributeId,
  BaseSupplies,
  Campaign,
  ClashActionPayload,
  ClashAllyDirective,
  ClashAllyState,
  ClashArchetype,
  ClashEnemy,
  ClashEnemyIntent,
  ClashEnemyIntentKind,
  ClashInitResponse,
  ClashLogEntry,
  ClashZone,
  DiceRollResult,
  DifficultyId,
  InventoryItem,
  ItemRarity,
  LanguageId,
  StateDelta,
  TacticalClashState,
  WorldThemeId,
} from '../types/game';

function archCopy(arch: ClashArchetype, lang: LanguageId) {
  const m = CLASH_ARCHETYPE_META[arch];
  if (lang === 'pt-BR') {
    return {
      ...m,
      zoneLabels: {
        close: m.zones.close.label,
        mid: m.zones.mid.label,
        far: m.zones.far.label,
      },
    };
  }
  if (lang === 'en') {
    if (arch === 'chase') {
      return {
        ...m,
        label: 'Chase & Escape',
        hpLabel: 'Stamina',
        postureLabel: 'Pace',
        staggerLabel: 'OFF-BALANCE!',
        soloSurgeTitle: 'Unstoppable Sprint',
        partyComboTitle: 'Coordinated Escape',
        zoneLabels: { close: 'On Your Heels', mid: 'Short Lead', far: 'Breakaway' },
      };
    }
    if (arch === 'social') {
      return {
        ...m,
        label: 'Social Duel & Interrogation',
        hpLabel: 'Composure',
        postureLabel: 'Defense',
        staggerLabel: 'EXPOSED!',
        soloSurgeTitle: 'Irrefutable Strike',
        partyComboTitle: 'Cross-Examination',
        zoneLabels: { close: 'Direct Pressure', mid: 'Debate', far: 'High Ground' },
      };
    }
    if (arch === 'siege') {
      return {
        ...m,
        label: 'Siege & Survival',
        hpLabel: 'Force',
        postureLabel: 'Advance',
        staggerLabel: 'REPELLED!',
        soloSurgeTitle: 'Tactical Barrage',
        partyComboTitle: 'Crossfire Volley',
        zoneLabels: { close: 'Perimeter Gate', mid: 'Midline', far: 'Cover Watch' },
      };
    }
    return {
      ...m,
      label: 'Tactical Combat',
      hpLabel: 'HP',
      postureLabel: 'Posture',
      staggerLabel: 'BROKEN!',
      soloSurgeTitle: 'Breaking Strike',
      partyComboTitle: 'Combined Strike',
      zoneLabels: { close: 'Melee', mid: 'Cover', far: 'Flank / Long' },
    };
  }
  if (arch === 'chase') {
    return {
      ...m,
      label: 'Poursuite & Fuite',
      hpLabel: 'Souffle',
      postureLabel: 'Rythme',
      staggerLabel: 'DÉSÉQUILIBRÉ !',
      soloSurgeTitle: 'Sprint Imparable',
      partyComboTitle: 'Fuite Coordonnée',
      zoneLabels: { close: 'Au Contact', mid: 'Courte Distance', far: 'Avance' },
    };
  }
  if (arch === 'social') {
    return {
      ...m,
      label: 'Duel Social & Interrogatoire',
      hpLabel: 'Sang-Froid',
      postureLabel: 'Défense',
      staggerLabel: 'EXPOSÉ !',
      soloSurgeTitle: 'Réplique Irréfutable',
      partyComboTitle: 'Feu Croisé',
      zoneLabels: { close: 'Pression Directe', mid: 'Débat', far: 'Coulisses' },
    };
  }
  if (arch === 'siege') {
    return {
      ...m,
      label: 'Siège & Survie',
      hpLabel: 'Force',
      postureLabel: 'Avancée',
      staggerLabel: 'REPOUSSÉ !',
      soloSurgeTitle: 'Barrage Tactique',
      partyComboTitle: 'Tir Croisé',
      zoneLabels: { close: 'Brèche', mid: 'Ligne Médiane', far: 'Couvert' },
    };
  }
  return {
    ...m,
    label: 'Combat Tactique',
    hpLabel: 'PV',
    postureLabel: 'Posture',
    staggerLabel: 'BRISÉ !',
    soloSurgeTitle: 'Frappe de Rupture',
    partyComboTitle: 'Frappe Combinée',
    zoneLabels: { close: 'Corps à Corps', mid: 'Couvert', far: 'Flanc / Loin' },
  };
}

const WEAPON_MASTERY_I18N: Record<
  string,
  { en: { label: string; summary: string }; fr: { label: string; summary: string } }
> = {
  cleave: { en: { label: 'Cleave', summary: 'Chains damage to adjacent foe' }, fr: { label: 'Fendre', summary: 'Enchaîne les dégâts sur un ennemi proche' } },
  graze: { en: { label: 'Graze', summary: 'Deals Ability Mod damage even on a miss' }, fr: { label: 'Érafler', summary: 'Inflige le modificateur même en cas d’échec' } },
  nick: { en: { label: 'Nick', summary: 'Extra light-weapon strike' }, fr: { label: 'Entaille', summary: 'Frappe supplémentaire d’arme légère' } },
  push: { en: { label: 'Push', summary: 'Pushes target back 10 ft' }, fr: { label: 'Pousser', summary: 'Repousse la cible de 3 m' } },
  sap: { en: { label: 'Sap', summary: 'Gives target Disadvantage on next attack' }, fr: { label: 'Saper', summary: 'Désavantage sur la prochaine attaque cible' } },
  slow: { en: { label: 'Slow', summary: 'Reduces target Speed by 10 ft' }, fr: { label: 'Ralentir', summary: 'Réduit la vitesse cible de 3 m' } },
  topple: { en: { label: 'Topple', summary: 'CON save or knocked Prone' }, fr: { label: 'Renverser', summary: 'JdS CON ou À terre' } },
  vex: { en: { label: 'Vex', summary: 'Advantage on your next attack' }, fr: { label: 'Vexer', summary: 'Avantage sur votre prochaine attaque' } },
};

export interface ClashManeuverPreset {
  id: 'primary' | 'break_posture' | 'reposition' | 'defend';
  label: string;
  shortHint: string;
  attribute: AttributeId;
}

export interface ClashArchetypeMeta {
  id: ClashArchetype;
  label: string;
  shortLabel: string;
  color: string;
  hpLabel: string;
  postureLabel: string;
  staggerLabel: string;
  soloSurgeTitle: string;
  partyComboTitle: string;
  zones: Record<ClashZone, { label: string; hint: string }>;
  maneuvers: ClashManeuverPreset[];
}

export const CLASH_ARCHETYPE_META: Record<ClashArchetype, ClashArchetypeMeta> = {
  combat: {
    id: 'combat',
    label: 'Combate Tático',
    shortLabel: 'Combate',
    color: '#f87171',
    hpLabel: 'Vigor',
    postureLabel: 'Postura',
    staggerLabel: 'QUEBRADO!',
    soloSurgeTitle: 'Golpe de Ruptura',
    partyComboTitle: 'Golpe Combinado',
    zones: {
      close: { label: 'Corpo a Corpo', hint: '+20% dano FOR/Postura · +risco' },
      mid: { label: 'Cobertura', hint: 'Equilibrado · -3 dano recebido' },
      far: { label: 'Flanco / Longo', hint: '+2 DES/INT · -5 dano corpo a corpo' },
    },
    maneuvers: [
      { id: 'primary', label: 'Atacar Alvo', shortHint: 'Dano direto', attribute: 'str' },
      { id: 'break_posture', label: 'Quebrar Postura', shortHint: 'Atordoar / Cancelar', attribute: 'dex' },
      { id: 'reposition', label: 'Reposicionar', shortHint: 'Trocar zona + Escudo', attribute: 'dex' },
      { id: 'defend', label: 'Guarda & Fôlego', shortHint: '+Escudo +Vigor', attribute: 'con' },
    ],
  },
  chase: {
    id: 'chase',
    label: 'Perseguição & Fuga',
    shortLabel: 'Perseguição',
    color: '#38bdf8',
    hpLabel: 'Fôlego',
    postureLabel: 'Ritmo',
    staggerLabel: 'DESEQUILIBRADO!',
    soloSurgeTitle: 'Arrancada Imparável',
    partyComboTitle: 'Manobra de Fuga Coordenada',
    zones: {
      close: { label: 'Colado', hint: 'Risco máximo · pode derrubar' },
      mid: { label: 'Curta Distância', hint: 'Manobras de corte e atalho' },
      far: { label: 'Vantagem', hint: '+Fuga acelerada · -pressão' },
    },
    maneuvers: [
      { id: 'primary', label: 'Acelerar Fuga', shortHint: '+Progresso Fuga', attribute: 'dex' },
      { id: 'break_posture', label: 'Bloquear Passagem', shortHint: 'Atrasar perseguidor', attribute: 'str' },
      { id: 'reposition', label: 'Cortar Atalho', shortHint: 'Ganhar zona', attribute: 'wis' },
      { id: 'defend', label: 'Despistar / Fôlego', shortHint: '-Pressão +Escudo', attribute: 'con' },
    ],
  },
  social: {
    id: 'social',
    label: 'Duelo Social & Interrogatório',
    shortLabel: 'Duelo Social',
    color: '#c084fc',
    hpLabel: 'Compostura',
    postureLabel: 'Defesa',
    staggerLabel: 'EXPOSTO!',
    soloSurgeTitle: 'Xeque-Mate Retórico',
    partyComboTitle: 'Pressão Coordenada',
    zones: {
      close: { label: 'Pressão Direta', hint: '+25% impacto CAR · +risco' },
      mid: { label: 'Debate', hint: 'Equilibrado · leitura SAB' },
      far: { label: 'Bastidores', hint: '+2 INT/SAB · protege compostura' },
    },
    maneuvers: [
      { id: 'primary', label: 'Pressionar Argumento', shortHint: 'Drenar Compostura', attribute: 'cha' },
      { id: 'break_posture', label: 'Expor Contradição', shortHint: 'Quebrar Defesa', attribute: 'int' },
      { id: 'reposition', label: 'Mudar Abordagem', shortHint: 'Trocar postura', attribute: 'wis' },
      { id: 'defend', label: 'Manter Frieza', shortHint: '+Compostura +Escudo', attribute: 'wis' },
    ],
  },
  siege: {
    id: 'siege',
    label: 'Cerco & Sobrevivência',
    shortLabel: 'Cerco',
    color: '#fb923c',
    hpLabel: 'Força da Onda',
    postureLabel: 'Avanço',
    staggerLabel: 'CONTIDA!',
    soloSurgeTitle: 'Última Linha',
    partyComboTitle: 'Saraivada da Equipe',
    zones: {
      close: { label: 'Brecha', hint: 'Segura avanço na barricada' },
      mid: { label: 'Linha de Fogo', hint: 'Dano consistente + cobertura' },
      far: { label: 'Retaguarda', hint: 'Reforço + suporte + tática' },
    },
    maneuvers: [
      { id: 'primary', label: 'Fogo Concentrado', shortHint: 'Conter onda', attribute: 'dex' },
      { id: 'break_posture', label: 'Rechaçar Brecha', shortHint: 'Travamento em área', attribute: 'str' },
      { id: 'reposition', label: 'Mudar Posição', shortHint: 'Ajustar linha', attribute: 'dex' },
      { id: 'defend', label: 'Reforçar Barricada', shortHint: '+Barricada (+com sup.)', attribute: 'int' },
    ],
  },
};

export const ALLY_DIRECTIVE_META: Record<
  ClashAllyDirective,
  { label: string; short: string; hint: string; color: string }
> = {
  strike: {
    label: 'Atacar',
    short: 'Atq',
    hint: 'Causa dano direto ao alvo selecionado',
    color: '#f87171',
  },
  guard: {
    label: 'Proteger',
    short: 'Def',
    hint: 'Concede escudo ao protagonista e absorve pressão',
    color: '#38bdf8',
  },
  flank: {
    label: 'Flanquear',
    short: 'Flq',
    hint: 'Foca em quebrar Postura/Defesa ou avançar Fuga',
    color: '#fbbf24',
  },
  support: {
    label: 'Suporte',
    short: 'Sup',
    hint: 'Recupera Vigor/Compostura e carrega +20 Sinergia',
    color: '#4ade80',
  },
};

const RARITY_WEAPON_BONUS: Record<ItemRarity, number> = {
  common: 2,
  uncommon: 4,
  rare: 6,
  epic: 8,
  legendary: 10,
};

const RARITY_ARMOR_BONUS: Record<ItemRarity, number> = {
  common: 1,
  uncommon: 2,
  rare: 3,
  epic: 4,
  legendary: 5,
};

export interface EquippedCombatProfile {
  weaponBonus: number;
  weaponName?: string;
  armorMitigation: number;
  hasRangedWeapon: boolean;
}

/**
 * Derives deterministic weapon damage bonus & armor mitigation from equipped carry items
 * using equipSlot + rarity (without double-counting item.bonuses already in getEffectiveAttributes).
 */
export function deriveEquippedCombatProfile(
  inventory: InventoryItem[] | undefined,
): EquippedCombatProfile {
  if (!Array.isArray(inventory)) {
    return { weaponBonus: 0, armorMitigation: 0, hasRangedWeapon: false };
  }
  let weaponBonus = 0;
  let weaponName: string | undefined;
  let armorMitigation = 0;
  let hasRangedWeapon = false;

  for (const item of inventory) {
    if (!item.equipped) continue;
    if (item.storage && item.storage !== 'carry') continue;
    const rarity = item.rarity ?? 'common';

    if (item.equipSlot === 'weapon' || item.category === 'weapon') {
      const bonus = RARITY_WEAPON_BONUS[rarity] ?? 2;
      if (bonus > weaponBonus) {
        weaponBonus = bonus;
        weaponName = item.name;
      }
      if (
        /(pistola|rifle|espingarda|arco|besta|sniper|rev[oó]lver|submetralhadora|laser|plasma|carabina|fuzil|gun|bow|rifle|pistol)/i.test(
          `${item.name} ${item.note ?? ''}`,
        )
      ) {
        hasRangedWeapon = true;
      }
    } else if (item.equipSlot === 'offhand') {
      if (/(escudo|shield|broquel)/i.test(item.name)) {
        armorMitigation += Math.max(1, Math.ceil((RARITY_ARMOR_BONUS[rarity] ?? 1) * 0.8));
      } else {
        weaponBonus += Math.max(1, Math.floor((RARITY_WEAPON_BONUS[rarity] ?? 2) * 0.4));
      }
    } else if (item.equipSlot === 'armor' || item.equipSlot === 'head') {
      armorMitigation += RARITY_ARMOR_BONUS[rarity] ?? 1;
    }
  }

  return {
    weaponBonus: Math.min(14, weaponBonus),
    weaponName,
    armorMitigation: Math.min(8, armorMitigation),
    hasRangedWeapon,
  };
}

function difficultyScale(diff: DifficultyId): number {
  switch (diff) {
    case 'easy':
      return 0.82;
    case 'normal':
      return 1.0;
    case 'hard':
      return 1.18;
    case 'insane':
      return 1.35;
    case 'good-luck':
      return 1.5;
  }
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(n)));
}

function makeLog(
  round: number,
  summary: string,
  tone: ClashLogEntry['tone'],
): ClashLogEntry {
  return {
    id: `cl_${round}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
    round,
    summary,
    tone,
  };
}

export function hydrateClashState(
  campaign: Campaign,
  init: ClashInitResponse,
  lang: LanguageId = 'pt-BR',
): TacticalClashState {
  const scale = difficultyScale(campaign.difficulty);
  const now = Date.now();
  const cMeta = archCopy(init.archetype, lang);

  // Filter truly available party companions (alive, vigor > 0, not captured or away on org mission)
  const allies: ClashAllyState[] = campaign.codex.npcs
    .filter(
      (n) =>
        n.inParty &&
        n.status === 'alive' &&
        (n.vigor ?? 100) > 0 &&
        n.orgDuty !== 'on_mission' &&
        n.orgDuty !== 'captured',
    )
    .slice(0, 3)
    .map((n) => ({
      npcId: n.id,
      name: n.name,
      role: n.role,
      assistAttribute: n.assistAttribute ?? 'wis',
      level: n.level ?? campaign.player.level ?? 1,
      vigor: clamp(n.vigor ?? n.maxVigor ?? 100, 1, n.maxVigor ?? 100),
      maxVigor: Math.max(60, n.maxVigor ?? 100),
      downed: false,
      zone: init.playerStartZone ?? 'mid',
      directive:
        n.assistAttribute === 'con'
          ? 'guard'
          : n.assistAttribute === 'dex' || n.assistAttribute === 'int'
            ? 'flank'
            : n.assistAttribute === 'wis' || n.assistAttribute === 'cha'
              ? 'support'
              : 'strike',
      shield: 0,
    }));

  const rawEnemies =
    Array.isArray(init.enemies) && init.enemies.length > 0
      ? init.enemies.slice(0, 4)
      : createDemoClashInit(campaign, init.archetype, lang).enemies;

  const enemies: ClashEnemy[] = rawEnemies.map((e, idx) => {
    const matchedNpc = campaign.codex.npcs.find(
      (n) => n.name.toLowerCase() === e.name.toLowerCase(),
    );
    const maxHp = clamp((e.maxHp || e.hp || 60) * scale, 25, 280);
    const maxPosture = clamp((e.maxPosture || e.posture || 35) * scale, 18, 120);

    // Resolve targetAllyName safely to real npcId; never target ally if 0 allies or barricade outside siege
    let resolvedTarget: ClashEnemyIntent['target'] = e.nextIntent?.target ?? 'player';
    let targetAllyId: string | undefined;
    if (resolvedTarget === 'ally') {
      if (allies.length === 0) {
        resolvedTarget = 'player';
      } else {
        const byName = e.nextIntent?.targetAllyName
          ? allies.find(
              (a) =>
                a.name.toLowerCase() ===
                e.nextIntent.targetAllyName!.toLowerCase(),
            )
          : undefined;
        targetAllyId = (byName ?? allies[idx % allies.length]).npcId;
      }
    } else if (resolvedTarget === 'barricade' && init.archetype !== 'siege') {
      resolvedTarget = 'player';
    }

    return {
      id: `ce_${now}_${idx}`,
      name:
        e.name.trim() ||
        `${pickLang(lang, 'Ameaça', 'Threat', 'Menace')} ${idx + 1}`,
      role:
        e.role?.trim() ||
        pickLang(lang, 'Oponente', 'Opponent', 'Adversaire'),
      linkedNpcId: matchedNpc?.id,
      isBoss: Boolean(e.isBoss),
      hp: maxHp,
      maxHp,
      posture: maxPosture,
      maxPosture,
      staggered: false,
      zone: e.zone === 'close' || e.zone === 'far' ? e.zone : 'mid',
      armor: clamp(e.armor ?? (e.isBoss ? 3 : 1), 0, 6),
      weaknesses: Array.isArray(e.weaknesses) ? e.weaknesses.slice(0, 3) : [],
      nextIntent: {
        kind: e.nextIntent?.kind ?? 'attack',
        label:
          e.nextIntent?.label?.trim() ||
          pickLang(lang, 'Investida Direta', 'Direct Strike', 'Assaut Direct'),
        damage: clamp((e.nextIntent?.damage ?? 14) * scale, 6, 42),
        target: resolvedTarget,
        targetAllyId,
      },
      statusTags: [],
    };
  });

  const terrain = (Array.isArray(init.terrain) ? init.terrain : [])
    .slice(0, 3)
    .map((t, idx) => ({
      ...t,
      id: `ct_${now}_${idx}`,
      usesLeft: clamp(t.usesLeft ?? 1, 1, 3),
    }));

  const isChase = init.archetype === 'chase';
  const isSiege = init.archetype === 'siege';
  const isSocial = init.archetype === 'social';

  const baseClash: TacticalClashState = {
    id: `clash_${now}_${Math.random().toString(36).slice(2, 6)}`,
    archetype: init.archetype,
    title: init.title?.trim() || cMeta.label,
    stakes:
      init.stakes?.trim() ||
      pickLang(
        lang,
        'O resultado desta cena moldará o rumo da crônica.',
        'The outcome of this clash will shape the course of your chronicle.',
        'L’issue de cet affrontement façonnera le cours de votre chronique.',
      ),
    objective:
      init.objective?.trim() ||
      (isChase
        ? pickLang(
            lang,
            'Chegue a 100% de Fuga antes de ser encurralado.',
            'Reach 100% Escape before getting cornered.',
            'Atteignez 100 % de Fuite avant d’être acculé.',
          )
        : isSocial
          ? pickLang(
              lang,
              'Quebre a Compostura do oponente usando argumentos e provas.',
              'Break the opponent’s Composure using arguments and evidence.',
              'Brisez le Sang-Froid de l’adversaire avec vos arguments et preuves.',
            )
          : isSiege
            ? pickLang(
                lang,
                'Resista a todas as ondas sem deixar a barricada cair.',
                'Hold off every wave without letting the barricade fall.',
                'Résistez à toutes les vagues sans laisser tomber la barricade.',
              )
            : pickLang(
                lang,
                'Neutralize ou quebre a postura dos oponentes.',
                'Neutralize or break the posture of your opponents.',
                'Neutralisez ou brisez la posture de vos adversaires.',
              )),
    round: 1,
    status: 'active',
    playerZone: init.playerStartZone ?? 'mid',
    playerShield: 0,
    playerComposure: isSocial ? 100 : undefined,
    synergy: allies.length > 0 ? 25 : 20,
    guildSupportUsed: false,
    usedArgumentIds: [],
    selectedTargetId: enemies[0].id,
    enemies,
    allies,
    terrain,
    chaseProgress: isChase ? 20 : undefined,
    pursuerThreat: isChase ? 25 : undefined,
    barricadeHp: isSiege ? 100 : undefined,
    barricadeMaxHp: isSiege ? 100 : undefined,
    waveCurrent: isSiege ? 1 : undefined,
    waveTotal: isSiege ? clamp(init.waveTotal ?? 3, 2, 4) : undefined,
    roundLog: [
      makeLog(
        1,
        `${pickLang(lang, 'Confronto iniciado:', 'Clash started:', 'Affrontement lancé :')} ${init.title || cMeta.label}`,
        'system',
      ),
    ],
    startedAtTurn: campaign.turnCount,
  };

  if (isDndRuleset(campaign)) {
    return hydrateDnd52ClashState(campaign, init, baseClash, lang);
  }
  return baseClash;
}

/**
 * Generates a rich thematic local clash when Gemini is unavailable or in Demo mode.
 * Reuses real hostile/suspicious NPCs from campaign.codex.npcs whenever present.
 */
export function createDemoClashInit(
  campaign: Campaign,
  requestedArchetype?: ClashArchetype,
  lang: LanguageId = 'pt-BR',
): ClashInitResponse {
  const theme: WorldThemeId = campaign.world.primaryTheme;
  const archetype: ClashArchetype =
    requestedArchetype ??
    (theme === 'mystery'
      ? 'social'
      : theme === 'zombies'
        ? 'siege'
        : 'combat');

  const hostileNpc = campaign.codex.npcs.find(
    (n) =>
      n.status === 'alive' &&
      !n.inParty &&
      (n.stance === 'hostile' || n.stance === 'suspicious'),
  );
  const loc =
    campaign.currentLocation ||
    pickLang(lang, 'Zona de Conflito', 'Conflict Zone', 'Zone de Conflit');

  if (archetype === 'social') {
    const rivalName =
      hostileNpc?.name ??
      (theme === 'cyberpunk'
        ? pickLang(lang, 'Executivo Vance', 'Executive Vance', 'Directeur Vance')
        : theme === 'fantasy'
          ? pickLang(lang, 'Inquisidor Malrik', 'Inquisitor Malrik', 'Inquisiteur Malrik')
          : pickLang(lang, 'Inspetor Morales', 'Inspector Morales', 'Inspecteur Morales'));
    return {
      archetype: 'social',
      title: `${pickLang(lang, 'Confronto Verbal em', 'Verbal Duel at', 'Duel Verbal à')} ${loc}`,
      stakes: pickLang(
        lang,
        'Se perder a compostura, sua credibilidade e alianças sofrem um golpe duro.',
        'Losing composure deals a heavy blow to your credibility and alliances.',
        'Perdre votre sang-froid portera un coup dur à votre crédibilité et vos alliances.',
      ),
      objective: pickLang(
        lang,
        `Quebre a compostura de ${rivalName} antes que ele vire a sala contra você.`,
        `Break ${rivalName}'s composure before they turn the room against you.`,
        `Brisez le sang-froid de ${rivalName} avant qu’il ne retourne la salle contre vous.`,
      ),
      playerStartZone: 'mid',
      enemies: [
        {
          name: rivalName,
          role:
            hostileNpc?.role ??
            pickLang(lang, 'Interrogador Implacável', 'Relentless Interrogator', 'Interrogateur Implacable'),
          isBoss: true,
          hp: 75,
          maxHp: 75,
          posture: 38,
          maxPosture: 38,
          zone: 'mid',
          armor: 2,
          weaknesses: [pickLang(lang, 'Provas', 'Evidence', 'Preuves'), 'INT', pickLang(lang, 'CAR', 'CHA', 'CHA')],
          nextIntent: {
            kind: 'pressure',
            label: pickLang(lang, 'Acusação Cruzada', 'Cross-Accusation', 'Accusation Croisée'),
            damage: 18,
            target: 'player',
          },
        },
      ],
      terrain: [
        {
          name: pickLang(lang, 'Olhares da Plateia', 'Crowd Attention', 'Regards de l’Auditoire'),
          description: pickLang(
            lang,
            'Jogue a opinião de quem observa contra o adversário.',
            'Turn the onlookers’ opinion against your opponent.',
            'Retournez l’opinion de l’auditoire contre votre adversaire.',
          ),
          zone: 'close',
          attribute: 'cha',
          effectKind: 'social_leverage',
          effectLabel: pickLang(lang, 'Dano extra à Defesa', 'Extra Defense damage', 'Dégâts accrus à la Défense'),
          usesLeft: 2,
        },
        {
          name: pickLang(lang, 'Silêncio Calculado', 'Calculated Silence', 'Silence Calculé'),
          description: pickLang(
            lang,
            'Use a pausa para ler microexpressões e recuperar frieza.',
            'Use the pause to read micro-expressions and recover poise.',
            'Profitez de la pause pour lire les micro-expressions et retrouver votre calme.',
          ),
          zone: 'far',
          attribute: 'wis',
          effectKind: 'cover_shield',
          effectLabel: pickLang(lang, '+18 Escudo de Compostura', '+18 Composure Shield', '+18 Bouclier de Sang-Froid'),
          usesLeft: 2,
        },
      ],
      engineUsed: 'demo',
    };
  }

  if (archetype === 'chase') {
    const hunterName =
      hostileNpc?.name ??
      (theme === 'cyberpunk'
        ? pickLang(lang, 'Drone Caçador K-9', 'Hunter Drone K-9', 'Drone Chasseur K-9')
        : theme === 'zombies'
          ? pickLang(lang, 'Perseguidores Rápidos', 'Swift Stalkers', 'Traqueurs Rapides')
          : pickLang(lang, 'Batedor Implacável', 'Relentless Outrider', 'Éclaireur Implacable'));
    return {
      archetype: 'chase',
      title: `${pickLang(lang, 'Fuga Alucinante por', 'Desperate Escape across', 'Fuite Effrénée à travers')} ${loc}`,
      stakes: pickLang(
        lang,
        'Ser encurralado aqui significa lutar em desvantagem severa.',
        'Getting cornered here means fighting at a severe disadvantage.',
        'Être acculé ici signifie combattre en grave infériorité.',
      ),
      objective: pickLang(
        lang,
        'Alcance 100% de Fuga usando atalhos e obstáculos.',
        'Reach 100% Escape using shortcuts and obstacles.',
        'Atteignez 100 % de Fuite via raccourcis et obstacles.',
      ),
      playerStartZone: 'mid',
      enemies: [
        {
          name: hunterName,
          role:
            hostileNpc?.role ??
            pickLang(lang, 'Perseguidor Principal', 'Lead Pursuer', 'Poursuivant Principal'),
          isBoss: true,
          hp: 70,
          maxHp: 70,
          posture: 34,
          maxPosture: 34,
          zone: 'mid',
          armor: 1,
          weaknesses: [pickLang(lang, 'DES', 'DEX', 'DEX'), pickLang(lang, 'Obstáculos', 'Obstacles', 'Obstacles'), pickLang(lang, 'SAB', 'WIS', 'SAG')],
          nextIntent: {
            kind: 'pursue',
            label: pickLang(lang, 'Fechar Cerco', 'Close the Net', 'Resserrer l’Étau'),
            damage: 16,
            target: 'player',
          },
        },
      ],
      terrain: [
        {
          name: pickLang(lang, 'Atalho Estreito', 'Narrow Shortcut', 'Raccourci Étroit'),
          description: pickLang(
            lang,
            'Passagem apertada que favorece agilidade pura.',
            'Tight passage favoring pure agility.',
            'Passage étroit qui favorise l’agilité pure.',
          ),
          zone: 'far',
          attribute: 'dex',
          effectKind: 'escape_boost',
          effectLabel: pickLang(lang, '+26% Fuga imediata', '+26% Immediate Escape', '+26 % Fuite immédiate'),
          usesLeft: 1,
        },
        {
          name: pickLang(lang, 'Pilha de Caixotes / Barreira', 'Crate Stack / Barrier', 'Pile de Caisses / Barrière'),
          description: pickLang(
            lang,
            'Derrube atrás de você para quebrar o ritmo do perseguidor.',
            'Topple behind you to break the pursuer’s momentum.',
            'Renversez derrière vous pour briser l’élan du poursuivant.',
          ),
          zone: 'close',
          attribute: 'str',
          effectKind: 'posture_break',
          effectLabel: pickLang(lang, 'Quebra Ritmo + -18% Captura', 'Break Pace + -18% Capture', 'Brise le Rythme + -18 % Capture'),
          usesLeft: 2,
        },
      ],
      engineUsed: 'demo',
    };
  }

  if (archetype === 'siege') {
    const waveLeader =
      theme === 'zombies'
        ? pickLang(lang, 'Enxame de Infectados', 'Infected Swarm', 'Nuée d’Infectés')
        : theme === 'cyberpunk'
          ? pickLang(lang, 'Esquadrão Tático Corp', 'Corp Tactical Squad', 'Escouade Tactique Corp')
          : theme === 'fantasy'
            ? pickLang(lang, 'Vanguarda Sombria', 'Shadow Vanguard', 'Avant-Garde Sombre')
            : pickLang(lang, 'Saqueadores Armados', 'Armed Raiders', 'Pilleurs Armés');
    return {
      archetype: 'siege',
      title: `${pickLang(lang, 'Cerco em', 'Siege at', 'Siège à')} ${loc}`,
      stakes: pickLang(
        lang,
        'Se a barricada ceder, o perímetro será invadido.',
        'If the barricade falls, the perimeter will be overrun.',
        'Si la barricade cède, le périmètre sera submergé.',
      ),
      objective: pickLang(
        lang,
        'Aguente 3 ondas mantendo a barricada de pé.',
        'Survive 3 waves while keeping the barricade standing.',
        'Tenez 3 vagues tout en maintenant la barricade debout.',
      ),
      playerStartZone: 'mid',
      waveTotal: 3,
      enemies: [
        {
          name: waveLeader,
          role: pickLang(lang, 'Onda 1 · Linha de Frente', 'Wave 1 · Vanguard', 'Vague 1 · Première Ligne'),
          isBoss: false,
          hp: 58,
          maxHp: 58,
          posture: 30,
          maxPosture: 30,
          zone: 'close',
          armor: 1,
          weaknesses: [pickLang(lang, 'Fogo', 'Fire', 'Feu'), pickLang(lang, 'Área', 'AoE', 'Zone'), pickLang(lang, 'DES', 'DEX', 'DEX')],
          nextIntent: {
            kind: 'heavy_attack',
            label: pickLang(lang, 'Aríete na Barricada', 'Barricade Ram', 'Bélier sur la Barricade'),
            damage: 20,
            target: 'barricade',
          },
        },
        {
          name:
            theme === 'zombies'
              ? pickLang(lang, 'Corredor Ágil', 'Agile Runner', 'Coureur Agile')
              : pickLang(lang, 'Atirador de Flanco', 'Flank Marksman', 'Tireur de Flanc'),
          role: pickLang(lang, 'Flanqueador', 'Flanker', 'Flanqueur'),
          isBoss: false,
          hp: 38,
          maxHp: 38,
          posture: 20,
          maxPosture: 20,
          zone: 'far',
          armor: 0,
          weaknesses: [pickLang(lang, 'DES', 'DEX', 'DEX'), pickLang(lang, 'Flanco', 'Flank', 'Flanc')],
          nextIntent: {
            kind: 'attack',
            label: pickLang(lang, 'Disparo de Supressão', 'Suppressing Fire', 'Tir de Suppression'),
            damage: 13,
            target: 'player',
          },
        },
      ],
      terrain: [
        {
          name: pickLang(lang, 'Barril Inflamável / Armadilha', 'Explosive Barrel / Trap', 'Baril Explosif / Piège'),
          description: pickLang(
            lang,
            'Detone na brecha para varrer o avanço da onda.',
            'Detonate at the breach to sweep back the advancing wave.',
            'Déclenchez dans la brèche pour balayer la vague.',
          ),
          zone: 'close',
          attribute: 'dex',
          effectKind: 'damage_burst',
          effectLabel: pickLang(lang, 'Dano em área na onda', 'Area damage across wave', 'Dégâts de zone sur la vague'),
          usesLeft: 1,
        },
        {
          name: pickLang(lang, 'Ponto Elevado de Cobertura', 'Elevated Cover Vantage', 'Position Surélevée à Couvert'),
          description: pickLang(
            lang,
            'Posição protegida com ótima linha de tiro.',
            'Protected firing position with clean sightlines.',
            'Position protégée avec une excellente ligne de tir.',
          ),
          zone: 'far',
          attribute: 'wis',
          effectKind: 'cover_shield',
          effectLabel: pickLang(lang, '+16 Escudo + vantagem tática', '+16 Shield + tactical advantage', '+16 Bouclier + avantage tactique'),
          usesLeft: 2,
        },
      ],
      engineUsed: 'demo',
    };
  }

  // Default: 'combat'
  const bossName =
    hostileNpc?.name ??
    (theme === 'cyberpunk'
      ? pickLang(lang, 'Ciborgue Executor', 'Cybergun Enforcer', 'Exécuteur Cyborg')
      : theme === 'fantasy'
        ? pickLang(lang, 'Cavaleiro das Cinzas', 'Ashen Knight', 'Chevalier des Cendres')
        : theme === 'zombies'
          ? pickLang(lang, 'Brutamontes Blindado', 'Armored Juggernaut', 'Colosse Blindé')
          : pickLang(lang, 'Líder Mercenário', 'Mercenary Commander', 'Chef Mercenaire'));

  return {
    archetype: 'combat',
    title: `${pickLang(lang, 'Confronto em', 'Clash at', 'Affrontement à')} ${loc}`,
    stakes: pickLang(
      lang,
      'Derrote ou quebre a postura da ameaça antes que dominem o terreno.',
      'Defeat or break the threat’s posture before they seize the field.',
      'Vainquez ou brisez la posture de la menace avant qu’elle ne domine le terrain.',
    ),
    objective: pickLang(
      lang,
      `Neutralize ${bossName} e sua escolta.`,
      `Neutralize ${bossName} and their escort.`,
      `Neutralisez ${bossName} et son escorte.`,
    ),
    playerStartZone: 'mid',
    enemies: [
      {
        name: bossName,
        role:
          hostileNpc?.role ??
          pickLang(lang, 'Chefe da Cena', 'Scene Boss', 'Chef de la Scène'),
        isBoss: true,
        hp: 76,
        maxHp: 76,
        posture: 40,
        maxPosture: 40,
        zone: 'close',
        armor: 2,
        weaknesses: [pickLang(lang, 'Flanco', 'Flank', 'Flanc'), pickLang(lang, 'Terreno', 'Terrain', 'Terrain'), pickLang(lang, 'DES', 'DEX', 'DEX')],
        nextIntent: {
          kind: 'heavy_attack',
          label: pickLang(lang, 'Golpe Esmagador', 'Crushing Blow', 'Frappe Écrasante'),
          damage: 22,
          target: 'player',
        },
      },
      {
        name:
          theme === 'fantasy'
            ? pickLang(lang, 'Besteiro Sombrio', 'Shadow Crossbowman', 'Arbalétrier Sombre')
            : theme === 'cyberpunk'
              ? pickLang(lang, 'Netrunner de Apoio', 'Support Netrunner', 'Netrunner de Soutien')
              : pickLang(lang, 'Atirador de Escolta', 'Escort Marksman', 'Tireur d’Escorte'),
        role: pickLang(lang, 'Suporte Inimigo', 'Enemy Support', 'Soutien Ennemi'),
        isBoss: false,
        hp: 42,
        maxHp: 42,
        posture: 22,
        maxPosture: 22,
        zone: 'far',
        armor: 1,
        weaknesses: [pickLang(lang, 'Corpo a Corpo', 'Melee', 'Corps à Corps'), 'INT'],
        nextIntent: {
          kind: 'attack',
          label: pickLang(lang, 'Tiro Preciso', 'Precision Shot', 'Tir Précis'),
          damage: 13,
          target: 'player',
        },
      },
    ],
    terrain: [
      {
        name:
          theme === 'fantasy'
            ? pickLang(lang, 'Candelabro / Pilastra Instável', 'Chandelier / Unstable Pillar', 'Lustre / Pilier Instable')
            : pickLang(lang, 'Tanque / Estrutura Instável', 'Pressurized Tank / Fragile Structure', 'Réservoir / Structure Instable'),
        description: pickLang(
          lang,
          'Derrube sobre o inimigo para destruir a postura dele.',
          'Bring it down on the enemy to shatter their posture.',
          'Faites-le tomber sur l’ennemi pour briser sa posture.',
        ),
        zone: 'mid',
        attribute: 'dex',
        effectKind: 'posture_break',
        effectLabel: pickLang(lang, 'Quebra massiva de Postura', 'Massive Posture break', 'Rupture massive de Posture'),
        usesLeft: 1,
      },
      {
        name: pickLang(lang, 'Cobertura Reforçada', 'Reinforced Cover', 'Couvert Renforcé'),
        description: pickLang(
          lang,
          'Abrigue-se para amortecer ataques pesados.',
          'Take cover to soften heavy incoming hits.',
          'Abritez-vous pour amortir les frappes lourdes.',
        ),
        zone: 'far',
        attribute: 'wis',
        effectKind: 'cover_shield',
        effectLabel: pickLang(lang, '+18 Escudo tático', '+18 Tactical Shield', '+18 Bouclier tactique'),
        usesLeft: 2,
      },
    ],
    engineUsed: 'demo',
  };
}

export interface ClashRollHints {
  attribute: AttributeId;
  dcOverride: number;
  opposedLabel: string;
  grantAdvantage: boolean;
  advantageSource?: string;
}

export function buildClashRollModifiers(
  campaign: Campaign,
  clash: TacticalClashState,
  action: ClashActionPayload | undefined,
  inferredAttribute: AttributeId,
  lang: LanguageId = 'pt-BR',
): ClashRollHints {
  const cMeta = archCopy(clash.archetype, lang);
  const target =
    clash.enemies.find((e) => e.id === (action?.targetEnemyId ?? clash.selectedTargetId) && e.hp > 0) ??
    clash.enemies.find((e) => e.hp > 0);

  const terrain = action?.terrainId
    ? clash.terrain.find((t) => t.id === action.terrainId && t.usesLeft > 0)
    : undefined;

  const attribute: AttributeId =
    terrain?.attribute ?? action?.attribute ?? inferredAttribute;

  const baseDc =
    campaign.difficulty === 'easy'
      ? 9
      : campaign.difficulty === 'normal'
        ? 11
        : campaign.difficulty === 'hard'
          ? 13
          : campaign.difficulty === 'insane'
            ? 15
            : 17;

  const bossBonus = target?.isBoss ? 2 : 0;
  const staggeredPenalty = target?.staggered ? -3 : 0;
  const comboPenalty = action?.kind === 'combo' ? -3 : 0;
  const dcOverride = clamp(baseDc + bossBonus + staggeredPenalty + comboPenalty, 7, 21);

  let grantAdvantage = false;
  let advantageSource: string | undefined;

  if (target?.staggered) {
    grantAdvantage = true;
    advantageSource = `${target.name} (${cMeta.staggerLabel})`;
  } else if (action?.kind === 'combo') {
    grantAdvantage = true;
    advantageSource =
      clash.allies.some((a) => !a.downed)
        ? cMeta.partyComboTitle
        : cMeta.soloSurgeTitle;
  } else if (terrain) {
    grantAdvantage = true;
    advantageSource = `${pickLang(lang, 'Terreno:', 'Terrain:', 'Terrain :')} ${terrain.name}`;
  } else if (action?.kind === 'evidence') {
    grantAdvantage = true;
    advantageSource = `${pickLang(lang, 'Prova:', 'Evidence:', 'Preuve :')} ${action.evidenceLabel || pickLang(lang, 'Evidência', 'Evidence', 'Indice')}`;
  }

  return {
    attribute,
    dcOverride,
    opposedLabel: target ? `vs ${target.name}` : clash.title,
    grantAdvantage,
    advantageSource,
  };
}

function pickNextEnemyIntent(
  enemy: ClashEnemy,
  clash: TacticalClashState,
  nextRound: number,
  scale: number,
  lang: LanguageId = 'pt-BR',
): ClashEnemyIntent {
  const livingAllies = clash.allies.filter((a) => !a.downed && a.vigor > 0);
  const patternIdx = (nextRound + enemy.name.length) % 3;

  if (clash.archetype === 'social') {
    const opts: Array<{ kind: ClashEnemyIntentKind; label: string; dmg: number }> = [
      { kind: 'pressure', label: pickLang(lang, 'Argumento Cortante', 'Cutting Argument', 'Argument Tranchant'), dmg: 16 },
      { kind: 'heavy_attack', label: pickLang(lang, 'Acusação Pública', 'Public Accusation', 'Accusation Publique'), dmg: 22 },
      { kind: 'defend', label: pickLang(lang, 'Postura Impassível', 'Stoic Guard', 'Posture Impassible'), dmg: 10 },
    ];
    const pick = opts[patternIdx];
    return {
      kind: pick.kind,
      label: pick.label,
      damage: clamp(pick.dmg * scale, 8, 34),
      target: 'player',
    };
  }

  if (clash.archetype === 'chase') {
    const opts: Array<{ kind: ClashEnemyIntentKind; label: string; dmg: number }> = [
      { kind: 'pursue', label: pickLang(lang, 'Aceleração Agressiva', 'Aggressive Surge', 'Accélération Agressive'), dmg: 18 },
      { kind: 'flank', label: pickLang(lang, 'Cortar Rota de Fuga', 'Cut Escape Route', 'Couper la Route de Fuite'), dmg: 15 },
      { kind: 'heavy_attack', label: pickLang(lang, 'Investida de Captura', 'Capture Lunge', 'Charge de Capture'), dmg: 22 },
    ];
    const pick = opts[patternIdx];
    return {
      kind: pick.kind,
      label: pick.label,
      damage: clamp(pick.dmg * scale, 10, 32),
      target: 'player',
    };
  }

  if (clash.archetype === 'siege') {
    const hitsBarricade = patternIdx !== 1;
    return {
      kind: hitsBarricade ? 'heavy_attack' : 'attack',
      label: hitsBarricade
        ? pickLang(lang, 'Pressão na Barricada', 'Barricade Pressure', 'Pression sur la Barricade')
        : pickLang(lang, 'Ataque de Flanco', 'Flank Attack', 'Attaque de Flanc'),
      damage: clamp((hitsBarricade ? 20 : 14) * scale, 8, 34),
      target: hitsBarricade ? 'barricade' : 'player',
    };
  }

  // combat
  if (enemy.isBoss && patternIdx === 0) {
    return {
      kind: 'heavy_attack',
      label: pickLang(lang, 'Golpe Devastador Carregado', 'Charged Devastating Blow', 'Coup Dévastateur Chargé'),
      damage: clamp(25 * scale, 14, 42),
      target: 'player',
    };
  }
  if (livingAllies.length > 0 && patternIdx === 2) {
    const targetAlly = livingAllies[nextRound % livingAllies.length];
    return {
      kind: 'attack',
      label: `${pickLang(lang, 'Pressão sobre', 'Pressure on', 'Pression sur')} ${targetAlly.name}`,
      damage: clamp(14 * scale, 8, 28),
      target: 'ally',
      targetAllyId: targetAlly.npcId,
    };
  }
  return {
    kind: patternIdx === 1 ? 'flank' : 'attack',
    label:
      patternIdx === 1
        ? pickLang(lang, 'Avanço Tático', 'Tactical Advance', 'Avancée Tactique')
        : pickLang(lang, 'Ataque Direto', 'Direct Strike', 'Frappe Directe'),
    damage: clamp((enemy.isBoss ? 18 : 13) * scale, 8, 34),
    target: 'player',
  };
}

export function spawnNextSiegeWave(
  clash: TacticalClashState,
  campaign: Campaign,
  lang: LanguageId = 'pt-BR',
): ClashEnemy[] {
  const nextWave = (clash.waveCurrent ?? 1) + 1;
  const scale = difficultyScale(campaign.difficulty) * (1 + (nextWave - 1) * 0.14);
  const theme = campaign.world.primaryTheme;
  const now = Date.now();
  const isFinalWave = nextWave >= (clash.waveTotal ?? 3);

  const leaderName = isFinalWave
    ? theme === 'zombies'
      ? pickLang(lang, 'Tirano da Horda', 'Horde Tyrant', 'Tyran de la Horde')
      : theme === 'cyberpunk'
        ? pickLang(lang, 'Mech Pesado de Assalto', 'Heavy Assault Mech', 'Méca d’Assaut Lourd')
        : theme === 'fantasy'
          ? pickLang(lang, 'Arauto do Cerco', 'Herald of the Siege', 'Héraut du Siège')
          : pickLang(lang, 'Comandante do Assalto', 'Assault Commander', 'Commandant de l’Assaut')
    : theme === 'zombies'
      ? `${pickLang(lang, 'Vaga', 'Wave', 'Vague')} ${nextWave} · ${pickLang(lang, 'Infectados', 'Infected', 'Infectés')}`
      : `${pickLang(lang, 'Vaga', 'Wave', 'Vague')} ${nextWave} · ${pickLang(lang, 'Assaltantes', 'Raiders', 'Assaillants')}`;

  const e1: ClashEnemy = {
    id: `ce_w${nextWave}_${now}_0`,
    name: leaderName,
    role: isFinalWave
      ? `${pickLang(lang, 'Onda Final', 'Final Wave', 'Vague Finale')} (${nextWave}/${clash.waveTotal})`
      : `${pickLang(lang, 'Onda', 'Wave', 'Vague')} ${nextWave}`,
    isBoss: isFinalWave,
    hp: clamp((isFinalWave ? 78 : 56) * scale, 35, 220),
    maxHp: clamp((isFinalWave ? 78 : 56) * scale, 35, 220),
    posture: clamp((isFinalWave ? 42 : 28) * scale, 20, 100),
    maxPosture: clamp((isFinalWave ? 42 : 28) * scale, 20, 100),
    staggered: false,
    zone: 'close',
    armor: isFinalWave ? 3 : 1,
    weaknesses: [pickLang(lang, 'Fogo', 'Fire', 'Feu'), pickLang(lang, 'Barricada', 'Barricade', 'Barricade'), pickLang(lang, 'FOR', 'STR', 'FOR')],
    nextIntent: {
      kind: 'heavy_attack',
      label: isFinalWave
        ? pickLang(lang, 'Rompimento Total', 'Total Breach', 'Rupture Totale')
        : pickLang(lang, 'Aríete na Barricada', 'Barricade Ram', 'Bélier sur la Barricade'),
      damage: clamp((isFinalWave ? 26 : 19) * scale, 12, 40),
      target: 'barricade',
    },
    statusTags: [],
  };

  const e2: ClashEnemy = {
    id: `ce_w${nextWave}_${now}_1`,
    name:
      theme === 'zombies'
        ? pickLang(lang, 'Salteador da Brecha', 'Breach Lurker', 'Rôdeur de Brèche')
        : pickLang(lang, 'Flanqueador da Onda', 'Wave Flanker', 'Flanqueur de Vague'),
    role: pickLang(lang, 'Suporte de Cerco', 'Siege Support', 'Soutien de Siège'),
    isBoss: false,
    hp: clamp(40 * scale, 24, 120),
    maxHp: clamp(40 * scale, 24, 120),
    posture: clamp(22 * scale, 15, 70),
    maxPosture: clamp(22 * scale, 15, 70),
    staggered: false,
    zone: 'mid',
    armor: 1,
    weaknesses: [pickLang(lang, 'DES', 'DEX', 'DEX'), pickLang(lang, 'Flanco', 'Flank', 'Flanc')],
    nextIntent: {
      kind: 'attack',
      label: pickLang(lang, 'Disparo de Supressão', 'Suppressing Fire', 'Tir de Suppression'),
      damage: clamp(14 * scale, 8, 28),
      target: 'player',
    },
    statusTags: [],
  };

  return [e1, e2];
}

/**
 * Converts a cornered Chase (pursuerThreat >= 100) into an active Combat Clash
 * preserving the pursuers and party allies!
 */
export function convertChaseToCombat(
  clash: TacticalClashState,
  campaign: Campaign,
  lang: LanguageId = 'pt-BR',
): TacticalClashState {
  const scale = difficultyScale(campaign.difficulty);
  const nextEnemies = clash.enemies.map((e) => ({
    ...e,
    hp: Math.max(e.hp, Math.round(e.maxHp * 0.75)),
    zone: 'close' as ClashZone,
    staggered: false,
    nextIntent: {
      kind: 'heavy_attack' as const,
      label: pickLang(lang, 'Ataque à Queima-Roupa', 'Point-Blank Strike', 'Frappe à Bout Portant'),
      damage: clamp(20 * scale, 12, 36),
      target: 'player' as const,
    },
  }));

  return {
    ...clash,
    archetype: 'combat',
    status: 'active',
    title: `${pickLang(lang, 'Encurralado!', 'Cornered!', 'Acculé !')} ${clash.title}`,
    objective: pickLang(
      lang,
      'Lute para abrir caminho ou quebre a postura do perseguidor.',
      'Fight your way out or break the pursuer’s posture.',
      'Frayez-vous un chemin ou brisez la posture du poursuivant.',
    ),
    playerZone: 'close',
    chaseProgress: undefined,
    pursuerThreat: undefined,
    enemies: nextEnemies,
    roundLog: [
      ...clash.roundLog,
      makeLog(
        clash.round,
        pickLang(
          lang,
          'Encurralado! Você virou para enfrentar o perseguidor em Combate Tático!',
          'Cornered! You turned to face the pursuer in Tactical Combat!',
          'Acculé ! Vous faites volte-face en Combat Tactique !',
        ),
        'system',
      ),
    ].slice(-24),
  };
}

export interface ClashRoundResolution {
  nextClash: TacticalClashState;
  playerVigorDelta: number;
  playerTensionDelta: number;
  allyVigorUpdates: Array<{ npcId: string; vigor: number; downed: boolean }>;
  supplyChanges: Partial<BaseSupplies>;
  orgMoraleDelta: number;
  xpBonus: number;
  affinityBonus: number;
  deltas: StateDelta[];
  promptDigest: string;
  endedOutcome: 'active' | 'victory' | 'escaped' | 'defeat';
}

export function resolveClashRound(params: {
  campaign: Campaign;
  clash: TacticalClashState;
  actionText: string;
  clashAction?: ClashActionPayload;
  diceRoll?: DiceRollResult;
  lang?: LanguageId;
}): ClashRoundResolution {
  const { campaign, actionText, clashAction, diceRoll, lang = 'pt-BR' } = params;
  const next: TacticalClashState = structuredClone(params.clash);
  const round = next.round;
  const meta = archCopy(next.archetype, lang);
  const scale = difficultyScale(campaign.difficulty);

  const effectiveAttrs = getEffectiveAttributes(campaign.player);
  const prof = getProficiencyBonus(campaign.player.level);
  const gear = deriveEquippedCombatProfile(campaign.player.inventory);

  const logs: ClashLogEntry[] = [];
  const deltas: StateDelta[] = [];
  const supplyChanges: Partial<BaseSupplies> = {};
  let orgMoraleDelta = 0;
  let playerVigorDelta = 0;
  let playerTensionDelta = 0;
  let xpBonus = 0;
  let affinityBonus = 0;

  const outcome = diceRoll?.outcome ?? 'partial';
  const outcomeMult =
    outcome === 'critical_success'
      ? 1.55
      : outcome === 'success'
        ? 1.15
        : outcome === 'partial'
          ? 0.78
          : outcome === 'failure'
            ? 0.35
            : 0.15;

  // Resolve target enemy
  const targetId = clashAction?.targetEnemyId ?? next.selectedTargetId;
  let target =
    next.enemies.find((e) => e.id === targetId && e.hp > 0) ??
    next.enemies.find((e) => e.hp > 0);

  const attrKey: AttributeId =
    clashAction?.attribute ??
    diceRoll?.attribute ??
    (next.archetype === 'social'
      ? 'cha'
      : next.archetype === 'chase'
        ? 'dex'
        : 'str');
  const attrMod = getAttributeModifier(effectiveAttrs[attrKey] ?? 10);

  // Determine maneuver kind
  const kind = clashAction?.kind ?? 'freeform';
  const isSolo = next.allies.filter((a) => !a.downed).length === 0;
  const baseHeroPower = Math.max(
    10,
    14 + attrMod * 3 + prof * 2 + (next.archetype === 'social' ? 0 : gear.weaponBonus),
  );

  // ---------------------------------------------------------------------------
  // SUB-PHASE 1: Protagonist Action (Maneuver / Terrain / Evidence / Combo / Guild / Freeform)
  // ---------------------------------------------------------------------------
  let synergyGain = outcome === 'critical_success' ? 32 : outcome === 'success' ? 24 : 14;

  if (kind === 'reposition') {
    const newZone: ClashZone =
      clashAction?.moveToZone ??
      (next.playerZone === 'close' ? 'mid' : next.playerZone === 'mid' ? 'far' : 'mid');
    next.playerZone = newZone;
    const shieldGain = clamp(10 + attrMod * 2, 6, 22);
    next.playerShield = clamp(next.playerShield + shieldGain, 0, 45);
    logs.push(
      makeLog(
        round,
        `${pickLang(lang, 'Reposicionou para', 'Repositioned to', 'Repositionnement vers')} ${meta.zoneLabels[newZone]} (+${shieldGain} ${pickLang(lang, 'Escudo', 'Shield', 'Bouclier')}).`,
        'hero',
      ),
    );
    if (next.archetype === 'chase') {
      const boost = clamp(18 * outcomeMult, 8, 28);
      next.chaseProgress = clamp((next.chaseProgress ?? 0) + boost, 0, 100);
      logs.push(makeLog(round, `${pickLang(lang, 'Atalho aberto', 'Shortcut found', 'Raccourci trouvé')} (+${boost}% ${pickLang(lang, 'Fuga', 'Escape', 'Fuite')})!`, 'hero'));
    }
  } else if (kind === 'defend') {
    const shieldGain = clamp((16 + attrMod * 2) * Math.max(0.7, outcomeMult), 10, 32);
    next.playerShield = clamp(next.playerShield + shieldGain, 0, 50);

    if (next.archetype === 'social') {
      const compHeal = clamp(14 * Math.max(0.7, outcomeMult), 8, 24);
      next.playerComposure = clamp((next.playerComposure ?? 100) + compHeal, 0, 100);
      logs.push(
        makeLog(
          round,
          `${pickLang(lang, 'Manteve a frieza', 'Kept composure', 'Gardé son sang-froid')} (+${compHeal} ${meta.hpLabel} · +${shieldGain} ${pickLang(lang, 'Escudo', 'Shield', 'Bouclier')}).`,
          'hero',
        ),
      );
    } else if (next.archetype === 'siege') {
      const supplies = campaign.stronghold?.supplies;
      const canBoost =
        Boolean(clashAction?.useSupplyBoost) &&
        ((supplies?.materials ?? 0) >= 2 || (supplies?.ammo ?? 0) >= 2);
      let repair = clamp(15 * Math.max(0.75, outcomeMult), 10, 24);
      if (canBoost) {
        if ((supplies?.materials ?? 0) >= 2) {
          supplyChanges.materials = (supplyChanges.materials ?? 0) - 2;
        } else {
          supplyChanges.ammo = (supplyChanges.ammo ?? 0) - 2;
        }
        repair += 20;
      }
      next.barricadeHp = clamp((next.barricadeHp ?? 100) + repair, 0, next.barricadeMaxHp ?? 100);
      logs.push(
        makeLog(
          round,
          `${pickLang(lang, 'Barricada reforçada', 'Barricade reinforced', 'Barricade renforcée')} (+${repair}${canBoost ? pickLang(lang, ' com suprimentos', ' with supplies', ' avec provisions') : ''}) & +${shieldGain} ${pickLang(lang, 'Escudo', 'Shield', 'Bouclier')}.`,
          'hero',
        ),
      );
    } else {
      const heal = clamp(8 + Math.max(0, attrMod), 5, 16);
      playerVigorDelta += heal;
      if (next.archetype === 'chase') {
        next.pursuerThreat = clamp((next.pursuerThreat ?? 0) - 12, 0, 100);
      }
      logs.push(
        makeLog(
          round,
          `${pickLang(lang, 'Guarda erguida', 'Guard raised', 'Garde levée')} (+${shieldGain} ${pickLang(lang, 'Escudo', 'Shield', 'Bouclier')} · +${heal} ${meta.hpLabel}).`,
          'hero',
        ),
      );
    }
  } else if (kind === 'guild_support') {
    next.guildSupportUsed = true;
    const supplies = campaign.stronghold?.supplies;
    if ((supplies?.ammo ?? 0) >= 2) {
      supplyChanges.ammo = (supplyChanges.ammo ?? 0) - 2;
    } else if ((supplies?.materials ?? 0) >= 2) {
      supplyChanges.materials = (supplyChanges.materials ?? 0) - 2;
    } else {
      orgMoraleDelta -= 5;
    }
    const orgName =
      campaign.organization?.name ||
      pickLang(lang, 'Organização', 'Organization', 'Organisation');
    const tierMult = 1 + ((campaign.organization?.tier ?? 1) - 1) * 0.1;
    const burst = clamp(24 * tierMult, 18, 42);
    for (const enemy of next.enemies) {
      if (enemy.hp <= 0) continue;
      enemy.hp = Math.max(0, enemy.hp - Math.round(burst * 0.7));
      enemy.posture = Math.max(0, enemy.posture - burst);
      if (enemy.posture === 0 && !enemy.staggered) {
        enemy.staggered = true;
      }
    }
    if (next.archetype === 'siege') {
      next.barricadeHp = clamp((next.barricadeHp ?? 100) + 25, 0, next.barricadeMaxHp ?? 100);
    } else if (next.archetype === 'chase') {
      next.chaseProgress = clamp((next.chaseProgress ?? 0) + 28, 0, 100);
    } else {
      next.playerShield = clamp(next.playerShield + 16, 0, 50);
    }
    logs.push(
      makeLog(
        round,
        pickLang(
          lang,
          `Apoio Tático de ${orgName} acionado! Pressão massiva em área (${burst} postura).`,
          `${orgName} Tactical Support deployed! Massive area pressure (${burst} posture).`,
          `Soutien Tactique de ${orgName} activé ! Pression massive de zone (${burst} posture).`,
        ),
        'combo',
      ),
    );
    deltas.push({
      kind: 'faction',
      label: `${pickLang(lang, 'Apoio Tático:', 'Tactical Support:', 'Soutien Tactique :')} ${orgName}`,
      positive: true,
    });
  } else if (kind === 'terrain' && clashAction?.terrainId) {
    const feat = next.terrain.find((t) => t.id === clashAction.terrainId && t.usesLeft > 0);
    if (feat) {
      feat.usesLeft = Math.max(0, feat.usesLeft - 1);
      synergyGain += 12;
      if (feat.effectKind === 'cover_shield') {
        const gain = clamp(20 * Math.max(0.75, outcomeMult), 12, 32);
        next.playerShield = clamp(next.playerShield + gain, 0, 50);
        logs.push(
          makeLog(
            round,
            pickLang(
              lang,
              `Usou ${feat.name}: +${gain} Escudo tático!`,
              `Used ${feat.name}: +${gain} tactical Shield!`,
              `${feat.name} utilisé : +${gain} Bouclier tactique !`,
            ),
            'terrain',
          ),
        );
      } else if (feat.effectKind === 'escape_boost' && next.archetype === 'chase') {
        const boost = clamp(28 * Math.max(0.7, outcomeMult), 14, 38);
        next.chaseProgress = clamp((next.chaseProgress ?? 0) + boost, 0, 100);
        logs.push(
          makeLog(
            round,
            pickLang(
              lang,
              `Usou ${feat.name}: +${boost}% de avanço na fuga!`,
              `Used ${feat.name}: +${boost}% escape progress!`,
              `${feat.name} utilisé : +${boost} % de progression de fuite !`,
            ),
            'terrain',
          ),
        );
      } else if (feat.effectKind === 'posture_break' && target) {
        const pDmg = clamp((baseHeroPower + 14) * outcomeMult, 14, 48);
        const hDmg = clamp(baseHeroPower * 0.65 * outcomeMult, 6, 30);
        target.posture = Math.max(0, target.posture - pDmg);
        target.hp = Math.max(0, target.hp - hDmg);
        if (next.archetype === 'chase') {
          next.pursuerThreat = clamp((next.pursuerThreat ?? 0) - 18, 0, 100);
        }
        if (target.posture === 0 && !target.staggered) {
          target.staggered = true;
          synergyGain += 15;
          logs.push(
            makeLog(
              round,
              pickLang(
                lang,
                `${feat.name} destruiu a ${meta.postureLabel} de ${target.name} — ${meta.staggerLabel} Intenção cancelada!`,
                `${feat.name} shattered ${target.name}’s ${meta.postureLabel} — ${meta.staggerLabel} Intent canceled!`,
                `${feat.name} a brisé la ${meta.postureLabel} de ${target.name} — ${meta.staggerLabel} Intention annulée !`,
              ),
              'terrain',
            ),
          );
        } else {
          logs.push(
            makeLog(
              round,
              `${feat.name} -> ${target.name}: -${hDmg} ${meta.hpLabel} / -${pDmg} ${meta.postureLabel}.`,
              'terrain',
            ),
          );
        }
      } else if (feat.effectKind === 'damage_burst') {
        const burst = clamp((baseHeroPower + 8) * outcomeMult, 12, 42);
        for (const e of next.enemies) {
          if (e.hp <= 0) continue;
          e.hp = Math.max(0, e.hp - burst);
          e.posture = Math.max(0, e.posture - Math.round(burst * 0.65));
          if (e.posture === 0 && !e.staggered) e.staggered = true;
        }
        logs.push(
          makeLog(
            round,
            pickLang(
              lang,
              `${feat.name} detonado! ${burst} de impacto em todos os alvos!`,
              `${feat.name} detonated! ${burst} impact across all targets!`,
              `${feat.name} déclenché ! ${burst} d’impact sur toutes les cibles !`,
            ),
            'terrain',
          ),
        );
      } else if (target) {
        // social_leverage or fallback
        const sDmg = clamp((baseHeroPower + 10) * outcomeMult, 12, 40);
        target.hp = Math.max(0, target.hp - sDmg);
        target.posture = Math.max(0, target.posture - Math.round(sDmg * 0.9));
        if (target.posture === 0 && !target.staggered) target.staggered = true;
        logs.push(
          makeLog(
            round,
            `${feat.name} -> ${target.name}: -${sDmg} ${meta.hpLabel}!`,
            'terrain',
          ),
        );
      }
    }
  } else if (kind === 'evidence' && target) {
    if (clashAction?.evidenceId) {
      next.usedArgumentIds = [...(next.usedArgumentIds ?? []), clashAction.evidenceId];
    }
    const eDmg = clamp((baseHeroPower + 12) * outcomeMult, 14, 48);
    const pDmg = clamp((baseHeroPower + 16) * outcomeMult, 16, 52);
    target.hp = Math.max(0, target.hp - eDmg);
    target.posture = Math.max(0, target.posture - pDmg);
    synergyGain += 16;
    if (target.posture === 0 && !target.staggered) {
      target.staggered = true;
      logs.push(
        makeLog(
          round,
          pickLang(
            lang,
            `Prova "${clashAction?.evidenceLabel ?? 'Fato'}" expôs ${target.name} (-${eDmg} ${meta.hpLabel}) — ${meta.staggerLabel}`,
            `Evidence "${clashAction?.evidenceLabel ?? 'Fact'}" exposed ${target.name} (-${eDmg} ${meta.hpLabel}) — ${meta.staggerLabel}`,
            `Preuve « ${clashAction?.evidenceLabel ?? 'Fait'} » a exposé ${target.name} (-${eDmg} ${meta.hpLabel}) — ${meta.staggerLabel}`,
          ),
          'terrain',
        ),
      );
    } else {
      logs.push(
        makeLog(
          round,
          `"${clashAction?.evidenceLabel ?? pickLang(lang, 'Argumento', 'Argument', 'Argument')}" -> ${target.name}: -${eDmg} ${meta.hpLabel} / -${pDmg} ${meta.postureLabel}.`,
          'hero',
        ),
      );
    }
  } else if (kind === 'combo') {
    next.synergy = 0;
    synergyGain = 0;
    const comboLabel = isSolo ? meta.soloSurgeTitle : meta.partyComboTitle;
    if (!isSolo) {
      affinityBonus += 4;
    }
    if (next.archetype === 'chase') {
      const surge = clamp(36 * Math.max(0.85, outcomeMult), 28, 48);
      next.chaseProgress = clamp((next.chaseProgress ?? 0) + surge, 0, 100);
      next.pursuerThreat = clamp((next.pursuerThreat ?? 0) - 20, 0, 100);
      if (target) {
        target.posture = 0;
        target.staggered = true;
      }
      logs.push(
        makeLog(
          round,
          pickLang(
            lang,
            `⚡ ${comboLabel}! +${surge}% Fuga e perseguidor desequilibrado!`,
            `⚡ ${comboLabel}! +${surge}% Escape and pursuer off-balance!`,
            `⚡ ${comboLabel} ! +${surge} % Fuite et poursuivant déséquilibré !`,
          ),
          'combo',
        ),
      );
    } else if (target) {
      const staggerBonus = target.staggered ? 1.45 : 1.0;
      const dmg = clamp(baseHeroPower * 1.95 * outcomeMult * staggerBonus, 24, 95);
      const pDmg = clamp(baseHeroPower * 2.1 * outcomeMult, 26, 95);
      target.hp = Math.max(0, target.hp - dmg);
      target.posture = Math.max(0, target.posture - pDmg);
      if (target.posture === 0 && !target.staggered) target.staggered = true;
      logs.push(
        makeLog(
          round,
          `⚡ ${comboLabel} -> ${target.name}! -${dmg} ${meta.hpLabel} / -${pDmg} ${meta.postureLabel}!`,
          'combo',
        ),
      );
    }
  } else if (target) {
    // primary, break_posture, or freeform text action
    const isBreakFocus =
      kind === 'break_posture' ||
      /(quebr|atordo|desarm|derrub|expor|contradi|bloque|stagger|break|disarm)/i.test(actionText);
    const zoneBonus =
      next.playerZone === 'close' && (attrKey === 'str' || attrKey === 'cha')
        ? 1.2
        : next.playerZone === 'far' && (attrKey === 'dex' || attrKey === 'int')
          ? 1.15
          : 1.0;
    const staggerMult = target.staggered ? 1.5 : 1.0;
    const weaknessHit = target.weaknesses.some((w) =>
      actionText.toLowerCase().includes(w.toLowerCase()),
    );
    const weakMult = weaknessHit ? 1.25 : 1.0;

    const rawHpDmg =
      baseHeroPower *
      (isBreakFocus ? 0.65 : 1.0) *
      outcomeMult *
      zoneBonus *
      staggerMult *
      weakMult;
    const finalHpDmg = Math.max(
      outcome === 'critical_failure' ? 0 : 3,
      Math.round(rawHpDmg - (target.staggered ? 0 : target.armor)),
    );
    const finalPostureDmg = clamp(
      baseHeroPower * (isBreakFocus ? 1.35 : 0.72) * outcomeMult * weakMult,
      outcome === 'critical_failure' ? 0 : 4,
      60,
    );

    target.hp = Math.max(0, target.hp - finalHpDmg);
    target.posture = Math.max(0, target.posture - finalPostureDmg);

    if (next.archetype === 'chase') {
      const gain = clamp((isBreakFocus ? 12 : 24) * outcomeMult, 4, 34);
      next.chaseProgress = clamp((next.chaseProgress ?? 0) + gain, 0, 100);
      if (isBreakFocus) {
        next.pursuerThreat = clamp((next.pursuerThreat ?? 0) - Math.round(14 * outcomeMult), 0, 100);
      }
      logs.push(
        makeLog(
          round,
          pickLang(
            lang,
            `Manobra de fuga (+${gain}% Fuga) e pressão em ${target.name} (-${finalPostureDmg} ${meta.postureLabel}).`,
            `Escape maneuver (+${gain}% Escape) & pressure on ${target.name} (-${finalPostureDmg} ${meta.postureLabel}).`,
            `Manœuvre de fuite (+${gain} % Fuite) & pression sur ${target.name} (-${finalPostureDmg} ${meta.postureLabel}).`,
          ),
          'hero',
        ),
      );
    } else if (target.posture === 0 && !target.staggered && target.hp > 0) {
      target.staggered = true;
      synergyGain += isSolo ? 20 : 14;
      logs.push(
        makeLog(
          round,
          `${target.name}: -${finalHpDmg} ${meta.hpLabel} & ${meta.staggerLabel} ${pickLang(lang, 'Intenção cancelada!', 'Intent canceled!', 'Intention annulée !')}`,
          'hero',
        ),
      );
    } else {
      logs.push(
        makeLog(
          round,
          `${target.name}: -${finalHpDmg} ${meta.hpLabel} / -${finalPostureDmg} ${meta.postureLabel}${weaknessHit ? ` (${pickLang(lang, 'Fraqueza!', 'Weakness!', 'Faiblesse !')})` : ''}.`,
          'hero',
        ),
      );
    }
  }

  // Update synergy / solo surge
  if (kind !== 'combo') {
    next.synergy = clamp(next.synergy + synergyGain, 0, 100);
  }

  // ---------------------------------------------------------------------------
  // SUB-PHASE 2: Party Companions Execute Sticky Directives
  // ---------------------------------------------------------------------------
  for (const ally of next.allies) {
    if (ally.downed || ally.vigor <= 0) continue;
    const allyTarget =
      next.enemies.find((e) => e.id === target?.id && e.hp > 0) ??
      next.enemies.find((e) => e.hp > 0);
    const allyPower = Math.max(8, 10 + Math.floor(ally.level * 1.4));

    if (ally.directive === 'strike' && allyTarget) {
      const dmg = Math.max(4, allyPower - allyTarget.armor);
      allyTarget.hp = Math.max(0, allyTarget.hp - dmg);
      allyTarget.posture = Math.max(0, allyTarget.posture - Math.round(allyPower * 0.55));
      if (allyTarget.posture === 0 && !allyTarget.staggered && allyTarget.hp > 0) {
        allyTarget.staggered = true;
      }
      next.synergy = clamp(next.synergy + 8, 0, 100);
      logs.push(
        makeLog(
          round,
          `${ally.name} ${pickLang(lang, 'atacou', 'struck', 'a frappé')} ${allyTarget.name} (-${dmg} ${meta.hpLabel}).`,
          'ally',
        ),
      );
    } else if (ally.directive === 'guard') {
      const shield = clamp(10 + Math.floor(ally.level * 0.8), 8, 22);
      next.playerShield = clamp(next.playerShield + shield, 0, 55);
      ally.shield = clamp(ally.shield + 8, 0, 25);
      next.synergy = clamp(next.synergy + 10, 0, 100);
      logs.push(
        makeLog(
          round,
          `${ally.name} ${pickLang(lang, 'cobriu você', 'covered you', 'vous a couvert')} (+${shield} ${pickLang(lang, 'Escudo', 'Shield', 'Bouclier')}).`,
          'ally',
        ),
      );
    } else if (ally.directive === 'flank') {
      if (next.archetype === 'chase') {
        next.chaseProgress = clamp((next.chaseProgress ?? 0) + 10, 0, 100);
        logs.push(
          makeLog(
            round,
            `${ally.name} ${pickLang(lang, 'abriu passagem (+10% Fuga).', 'cleared a path (+10% Escape).', 'a ouvert un passage (+10 % Fuite).')}`,
            'ally',
          ),
        );
      } else if (allyTarget) {
        const pDmg = Math.round(allyPower * 1.2);
        allyTarget.posture = Math.max(0, allyTarget.posture - pDmg);
        allyTarget.hp = Math.max(0, allyTarget.hp - Math.round(allyPower * 0.45));
        if (allyTarget.posture === 0 && !allyTarget.staggered && allyTarget.hp > 0) {
          allyTarget.staggered = true;
          logs.push(
            makeLog(
              round,
              `${ally.name} ${pickLang(lang, 'flanqueou e quebrou', 'flanked and broke', 'a flanqué et brisé')} ${allyTarget.name} — ${meta.staggerLabel}`,
              'ally',
            ),
          );
        } else {
          logs.push(
            makeLog(
              round,
              `${ally.name} ${pickLang(lang, 'flanqueou', 'flanked', 'a flanqué')} ${allyTarget.name} (-${pDmg} ${meta.postureLabel}).`,
              'ally',
            ),
          );
        }
      }
      next.synergy = clamp(next.synergy + 12, 0, 100);
    } else if (ally.directive === 'support') {
      next.synergy = clamp(next.synergy + 20, 0, 100);
      if (next.archetype === 'social') {
        next.playerComposure = clamp((next.playerComposure ?? 100) + 10, 0, 100);
        logs.push(
          makeLog(
            round,
            `${ally.name} ${pickLang(lang, 'apoiou seu argumento (+10 Compostura · +20 Sinergia).', 'backed your point (+10 Composure · +20 Synergy).', 'a appuyé votre argument (+10 Sang-Froid · +20 Synergie).')}`,
            'ally',
          ),
        );
      } else {
        playerVigorDelta += 8;
        logs.push(
          makeLog(
            round,
            `${ally.name} ${pickLang(lang, 'prestou suporte (+8 Vigor · +20 Sinergia).', 'provided support (+8 Vigor · +20 Synergy).', 'a apporté du soutien (+8 Vigueur · +20 Synergie).')}`,
            'ally',
          ),
        );
      }
    }
  }

  // ---------------------------------------------------------------------------
  // SUB-PHASE 3: Surviving Non-Staggered Enemies Execute Telegraphed Intents
  // ---------------------------------------------------------------------------
  const zoneMitigation =
    next.playerZone === 'far' ? 5 : next.playerZone === 'mid' ? 3 : 0;
  const passiveArmor = next.archetype === 'social' ? 0 : gear.armorMitigation;

  for (const enemy of next.enemies) {
    if (enemy.hp <= 0) continue;

    if (enemy.staggered) {
      // Staggered enemies lose their turn and recover 65% posture for next round
      enemy.staggered = false;
      enemy.posture = Math.max(10, Math.round(enemy.maxPosture * 0.65));
      logs.push(
        makeLog(
          round,
          `${enemy.name} ${pickLang(lang, 'perdeu a rodada atordoado e tenta se recompor!', 'lost their turn stunned and tries to recover!', 'a perdu son tour étourdi et tente de se reprendre !')}`,
          'enemy',
        ),
      );
      continue;
    }

    const intent = enemy.nextIntent;
    if (intent.kind === 'defend') {
      enemy.posture = clamp(enemy.posture + Math.round(enemy.maxPosture * 0.35), 0, enemy.maxPosture);
      logs.push(
        makeLog(
          round,
          `${enemy.name} ${pickLang(lang, 'reforçou a própria guarda.', 'reinforced their guard.', 'a renforcé sa garde.')}`,
          'enemy',
        ),
      );
      continue;
    }

    const rawDmg = intent.damage;

    if (next.archetype === 'chase') {
      const threatGain = clamp(rawDmg + (outcome === 'failure' || outcome === 'critical_failure' ? 8 : 0) - zoneMitigation, 6, 30);
      next.pursuerThreat = clamp((next.pursuerThreat ?? 0) + threatGain, 0, 100);
      const chip = Math.max(0, Math.round(rawDmg * 0.35) - next.playerShield);
      next.playerShield = Math.max(0, next.playerShield - Math.round(rawDmg * 0.35));
      if (chip > 0) playerVigorDelta -= chip;
      logs.push(
        makeLog(
          round,
          `${enemy.name} (${intent.label}): +${threatGain}% ${pickLang(lang, 'Captura', 'Capture', 'Capture')}${chip > 0 ? ` (-${chip} ${meta.hpLabel})` : ''}.`,
          'enemy',
        ),
      );
    } else if (next.archetype === 'siege' && intent.target === 'barricade') {
      const bDmg = Math.max(4, rawDmg - (next.playerZone === 'close' ? 4 : 0));
      next.barricadeHp = clamp((next.barricadeHp ?? 100) - bDmg, 0, next.barricadeMaxHp ?? 100);
      logs.push(
        makeLog(
          round,
          `${enemy.name} ${pickLang(lang, 'atingiu a barricada', 'struck the barricade', 'a frappé la barricade')} (-${bDmg} ${pickLang(lang, 'Integridade', 'Integrity', 'Intégrité')})!`,
          'enemy',
        ),
      );
    } else if (intent.target === 'ally' && intent.targetAllyId) {
      const ally = next.allies.find((a) => a.npcId === intent.targetAllyId && !a.downed);
      if (ally) {
        const absorbed = Math.min(ally.shield, rawDmg);
        ally.shield -= absorbed;
        const net = Math.max(2, rawDmg - absorbed - 2);
        ally.vigor = Math.max(0, ally.vigor - net);
        if (ally.vigor === 0) {
          ally.downed = true;
          logs.push(
            makeLog(
              round,
              `${enemy.name} -> ${ally.name} (-${net}) — ${ally.name} ${pickLang(lang, 'ficou incapacitado!', 'is down!', 'est à terre !')}`,
              'enemy',
            ),
          );
        } else {
          logs.push(
            makeLog(
              round,
              `${enemy.name} -> ${ally.name} (-${net} ${pickLang(lang, 'Vigor', 'Vigor', 'Vigueur')}).`,
              'enemy',
            ),
          );
        }
      }
    } else if (next.archetype === 'social') {
      const absorbed = Math.min(next.playerShield, rawDmg);
      next.playerShield -= absorbed;
      const net = Math.max(2, rawDmg - absorbed - zoneMitigation);
      next.playerComposure = clamp((next.playerComposure ?? 100) - net, 0, 100);
      playerTensionDelta += 6;
      logs.push(
        makeLog(
          round,
          `${enemy.name} (${intent.label}): -${net} ${meta.hpLabel}.`,
          'enemy',
        ),
      );
    } else {
      // combat / siege direct hit on player
      const mitigated = Math.max(2, rawDmg - passiveArmor - zoneMitigation);
      const absorbed = Math.min(next.playerShield, mitigated);
      next.playerShield -= absorbed;
      const finalHit = Math.max(0, mitigated - absorbed);
      if (finalHit > 0) {
        playerVigorDelta -= finalHit;
        playerTensionDelta += 5;
      }
      logs.push(
        makeLog(
          round,
          `${enemy.name} (${intent.label}): ${finalHit > 0 ? `-${finalHit} ${meta.hpLabel}` : pickLang(lang, 'totalmente bloqueado pelo Escudo!', 'completely blocked by Shield!', 'totalement bloqué par le Bouclier !')}`,
          'enemy',
        ),
      );
    }
  }

  // Cap tension cleanly below 95 during active clashes so crisis_tension never softlocks
  const projectedTension = campaign.player.tension + playerTensionDelta;
  if (projectedTension > 94) {
    playerTensionDelta = Math.max(-10, 94 - campaign.player.tension);
  }

  // Decay leftover shield partially so defending matters without stacking forever
  next.playerShield = Math.floor(next.playerShield * 0.45);

  // ---------------------------------------------------------------------------
  // SUB-PHASE 4: Check End Conditions & Siege Waves & Next Round Intents
  // ---------------------------------------------------------------------------
  const livingEnemies = next.enemies.filter((e) => e.hp > 0);
  let endedOutcome: ClashRoundResolution['endedOutcome'] = 'active';

  if (next.archetype === 'chase') {
    if ((next.chaseProgress ?? 0) >= 100 || livingEnemies.length === 0) {
      endedOutcome = 'escaped';
    } else if ((next.pursuerThreat ?? 0) >= 100) {
      // Cornered! Keep active at 100% threat so HUD presents "⚡ Virar e Lutar" or surrender
      logs.push(
        makeLog(
          round,
          pickLang(
            lang,
            'ENCURRALADO! O perseguidor alcançou você — vire para lutar ou tente uma manobra desesperada!',
            'CORNERED! Your pursuer caught up — turn and fight or try a desperate maneuver!',
            'ACCULÉ ! Le poursuivant vous a rattrapé — faites face ou tentez une manœuvre désespérée !',
          ),
          'system',
        ),
      );
    }
  } else if (next.archetype === 'social') {
    if (livingEnemies.length === 0) {
      endedOutcome = 'victory';
    } else if ((next.playerComposure ?? 100) <= 0) {
      endedOutcome = 'defeat';
    }
  } else if (next.archetype === 'siege') {
    if ((next.barricadeHp ?? 100) <= 0) {
      endedOutcome = 'defeat';
    } else if (livingEnemies.length === 0) {
      if ((next.waveCurrent ?? 1) < (next.waveTotal ?? 3)) {
        const nextWaveNum = (next.waveCurrent ?? 1) + 1;
        next.waveCurrent = nextWaveNum;
        next.enemies = spawnNextSiegeWave(next, campaign, lang);
        next.selectedTargetId = next.enemies[0].id;
        logs.push(
          makeLog(
            round,
            pickLang(
              lang,
              `Onda ${nextWaveNum - 1} contida! Onda ${nextWaveNum}/${next.waveTotal} avançando sobre o perímetro!`,
              `Wave ${nextWaveNum - 1} held back! Wave ${nextWaveNum}/${next.waveTotal} closing on the perimeter!`,
              `Vague ${nextWaveNum - 1} contenue ! Vague ${nextWaveNum}/${next.waveTotal} en approche !`,
            ),
            'system',
          ),
        );
      } else {
        endedOutcome = 'victory';
      }
    }
  } else {
    // combat
    if (livingEnemies.length === 0) {
      endedOutcome = 'victory';
    }
  }

  // Update next round or conclude
  if (endedOutcome === 'active') {
    next.round = round + 1;
    const stillAlive = next.enemies.filter((e) => e.hp > 0);
    if (!stillAlive.some((e) => e.id === next.selectedTargetId) && stillAlive[0]) {
      next.selectedTargetId = stillAlive[0].id;
    }
    for (const enemy of stillAlive) {
      enemy.nextIntent = pickNextEnemyIntent(enemy, next, next.round, scale, lang);
    }
  } else {
    next.status = endedOutcome;
    if (endedOutcome === 'victory' || endedOutcome === 'escaped') {
      xpBonus =
        endedOutcome === 'victory'
          ? 65 + next.enemies.filter((e) => e.isBoss).length * 45
          : 45;
      if (next.allies.length > 0) affinityBonus += 5;
      deltas.push({
        kind: 'quest',
        label:
          endedOutcome === 'escaped'
            ? `${pickLang(lang, 'Fuga bem-sucedida:', 'Successful escape:', 'Fuite réussie :')} ${next.title}`
            : `${pickLang(lang, 'Vitória no Confronto:', 'Clash Victory:', 'Victoire dans l’Affrontement :')} ${next.title}`,
        positive: true,
      });
    } else {
      deltas.push({
        kind: 'crisis',
        label:
          next.archetype === 'social'
            ? `${pickLang(lang, 'Compostura quebrada em', 'Composure broken in', 'Sang-froid brisé dans')} ${next.title}`
            : next.archetype === 'siege'
              ? `${pickLang(lang, 'Barricada rompida em', 'Barricade breached in', 'Barricade enfoncée dans')} ${next.title}`
              : `${pickLang(lang, 'Derrota em', 'Defeat in', 'Défaite dans')} ${next.title}`,
        positive: false,
      });
    }
  }

  next.roundLog = [...next.roundLog, ...logs].slice(-24);

  const allyVigorUpdates = next.allies.map((a) => ({
    npcId: a.npcId,
    vigor: a.vigor,
    downed: Boolean(a.downed),
  }));

  // Compact deterministic digest fed to /api/story/turn for 100% faithful narration
  const enemySummary = next.enemies
    .map(
      (e) =>
        `${e.name} [${e.hp}/${e.maxHp} ${meta.hpLabel}, ${e.posture}/${e.maxPosture} ${meta.postureLabel}${e.staggered ? ', STAGGERED' : ''}${e.hp === 0 ? ', NEUTRALIZED' : `, next: ${e.nextIntent.label}`}]`,
    )
    .join('; ');

  const promptDigest = [
    `[ACTIVE TACTICAL CLASH — ROUND ${round} RESOLUTION]`,
    `Archetype: ${next.archetype} ("${next.title}") | Status after round: ${endedOutcome.toUpperCase()}`,
    `Player Zone: ${meta.zones[next.playerZone].label} | Shield: ${next.playerShield}${next.archetype === 'social' ? ` | Composure: ${next.playerComposure}/100` : ''}${next.archetype === 'chase' ? ` | Escape: ${next.chaseProgress}% vs Pursuer: ${next.pursuerThreat}%` : ''}${next.archetype === 'siege' ? ` | Wave ${next.waveCurrent}/${next.waveTotal} | Barricade: ${next.barricadeHp}%` : ''}`,
    `Round Events: ${logs.map((l) => l.summary).join(' | ')}`,
    `Targets State: ${enemySummary}`,
    `HARD RULES FOR NARRATION: Narrate these exact tactical events vividly in prose/dialogue beats. Do NOT contradict outcomes. Set stateChanges.vigorDelta = 0 and stateChanges.tensionDelta = 0 (already applied deterministically), do NOT duplicate spent supplies/items, and keep advanceTime.minutes = 1. ${endedOutcome !== 'active' ? `The clash JUST ENDED with outcome "${endedOutcome.toUpperCase()}" — narrate the decisive climax and aftermath cleanly!` : 'Keep tension high and offer 3-4 tactical next actions matching the clash.'}`,
  ].join('\n');

  return {
    nextClash: next,
    playerVigorDelta,
    playerTensionDelta,
    allyVigorUpdates,
    supplyChanges,
    orgMoraleDelta,
    xpBonus,
    affinityBonus,
    deltas,
    promptDigest,
    endedOutcome,
  };
}


// ---------------------------------------------------------------------------
// MYTHOS 11.5 — JRPG Named Moves & Choreographed Battle Beats (FF / Pokemon)
// ---------------------------------------------------------------------------

export type ClashVfxKind =
  | 'slash'
  | 'shot'
  | 'heavy'
  | 'psychic'
  | 'shield'
  | 'heal'
  | 'limit';

export interface ClashPlayerMove {
  id: string;
  name: string;
  typeTag: string;
  powerHint: string;
  description: string;
  color: string;
  vfx: ClashVfxKind;
  maneuverKind: 'primary' | 'break_posture' | 'reposition' | 'defend';
  attribute: AttributeId;
}

/**
 * Generates 4 evocative Pokemon/Final Fantasy-style named moves tailored to the
 * active archetype, world theme, and equipped weapon!
 */
export function getPlayerClashMoves(
  campaign: Campaign,
  clash: TacticalClashState,
  lang: LanguageId = 'pt-BR',
): ClashPlayerMove[] {
  const theme = campaign.world.primaryTheme;
  const gear = deriveEquippedCombatProfile(campaign.player.inventory);
  const wName = gear.weaponName;

  if (clash.archetype === 'social') {
    return [
      {
        id: 'soc_press',
        name: pickLang(lang, 'Argumento Cortante', 'Cutting Argument', 'Argument Tranchant'),
        typeTag: pickLang(lang, 'CAR · Pressão', 'CHA · Pressure', 'CHA · Pression'),
        powerHint: pickLang(lang, 'Alto impacto na Compostura', 'Heavy Composure impact', 'Fort impact sur le Sang-Froid'),
        description: pickLang(
          lang,
          'Encara o adversário de frente e ataca o ponto mais fraco do discurso.',
          'Confront the opponent head-on and strike their argument’s weakest link.',
          'Affrontez l’adversaire de front et attaquez le point faible de son discours.',
        ),
        color: '#c084fc',
        vfx: 'psychic',
        maneuverKind: 'primary',
        attribute: 'cha',
      },
      {
        id: 'soc_expose',
        name: pickLang(lang, 'Expor Contradição', 'Expose Contradiction', 'Exposer la Contradiction'),
        typeTag: pickLang(lang, 'INT · Quebra', 'INT · Break', 'INT · Rupture'),
        powerHint: pickLang(lang, 'Destrói a Defesa retórica', 'Shatters rhetorical Defense', 'Brise la Défense rhétorique'),
        description: pickLang(
          lang,
          'Aponta uma falha lógica para deixar o oponente exposto e sem resposta.',
          'Point out a logical flaw to leave your opponent exposed and speechless.',
          'Pointez une faille logique pour laisser l’adversaire à découvert.',
        ),
        color: '#38bdf8',
        vfx: 'heavy',
        maneuverKind: 'break_posture',
        attribute: 'int',
      },
      {
        id: 'soc_read',
        name: pickLang(lang, 'Leitura Fria', 'Cold Read', 'Lecture Froide'),
        typeTag: pickLang(lang, 'SAB · Tática', 'WIS · Tactic', 'SAG · Tactique'),
        powerHint: pickLang(lang, 'Muda postura + Escudo', 'Shifts stance + Shield', 'Change de posture + Bouclier'),
        description: pickLang(
          lang,
          'Recua um passo, lê microexpressões e retoma o controle do ritmo.',
          'Step back, read micro-expressions, and retake control of the pace.',
          'Reculez d’un pas, lisez les micro-expressions et reprenez le rythme.',
        ),
        color: '#fbbf24',
        vfx: 'shield',
        maneuverKind: 'reposition',
        attribute: 'wis',
      },
      {
        id: 'soc_poise',
        name: pickLang(lang, 'Frieza Absoluta', 'Iron Composure', 'Sang-Froid Absolu'),
        typeTag: pickLang(lang, 'SAB · Defesa', 'WIS · Defense', 'SAG · Défense'),
        powerHint: pickLang(lang, '+Compostura +Escudo', '+Composure +Shield', '+Sang-Froid +Bouclier'),
        description: pickLang(
          lang,
          'Respira fundo, absorve provocações e recupera Compostura.',
          'Breathe deeply, shrug off taunts, and recover Composure.',
          'Respirez profondément, ignorez les provocations et récupérez du Sang-Froid.',
        ),
        color: '#4ade80',
        vfx: 'heal',
        maneuverKind: 'defend',
        attribute: 'wis',
      },
    ];
  }

  if (clash.archetype === 'chase') {
    return [
      {
        id: 'ch_sprint',
        name: pickLang(lang, 'Arrancada Explosiva', 'Explosive Sprint', 'Sprint Explosif'),
        typeTag: pickLang(lang, 'DES · Velocidade', 'DEX · Speed', 'DEX · Vitesse'),
        powerHint: pickLang(lang, '+Avanço de Fuga', '+Escape Progress', '+Progression de Fuite'),
        description: pickLang(
          lang,
          'Dispara em velocidade máxima abrindo distância do perseguidor.',
          'Dash at full speed to widen the gap from your pursuer.',
          'Foncez à pleine vitesse pour distancer le poursuivant.',
        ),
        color: '#38bdf8',
        vfx: 'shot',
        maneuverKind: 'primary',
        attribute: 'dex',
      },
      {
        id: 'ch_block',
        name: pickLang(lang, 'Fechar Passagem', 'Block Passage', 'Bloquer le Passage'),
        typeTag: pickLang(lang, 'FOR · Obstáculo', 'STR · Obstacle', 'FOR · Obstacle'),
        powerHint: pickLang(lang, 'Quebra Ritmo · -Captura', 'Breaks Pace · -Capture', 'Brise le Rythme · -Capture'),
        description: pickLang(
          lang,
          'Derruba o que houver pelo caminho para travar quem vem atrás.',
          'Topple obstacles in your wake to stall whoever is chasing you.',
          'Renversez tout sur votre passage pour bloquer vos poursuivants.',
        ),
        color: '#fb923c',
        vfx: 'heavy',
        maneuverKind: 'break_posture',
        attribute: 'str',
      },
      {
        id: 'ch_shortcut',
        name: pickLang(lang, 'Cortar Atalho', 'Cut Shortcut', 'Prendre un Raccourci'),
        typeTag: pickLang(lang, 'SAB · Rota', 'WIS · Route', 'SAG · Itinéraire'),
        powerHint: pickLang(lang, 'Ganha Zona + Fuga', 'Gain Zone + Escape', 'Gagne Zone + Fuite'),
        description: pickLang(
          lang,
          'Encontra um desvio inesperado para ganhar vantagem de terreno.',
          'Spot an unexpected detour to seize the terrain advantage.',
          'Trouvez un détour inattendu pour prendre l’avantage du terrain.',
        ),
        color: '#fbbf24',
        vfx: 'shield',
        maneuverKind: 'reposition',
        attribute: 'wis',
      },
      {
        id: 'ch_feint',
        name: pickLang(lang, 'Finta & Fôlego', 'Feint & Second Wind', 'Feinte & Souffle'),
        typeTag: pickLang(lang, 'CON · Controle', 'CON · Control', 'CON · Contrôle'),
        powerHint: pickLang(lang, '+Vigor +Escudo', '+Vigor +Shield', '+Vigueur +Bouclier'),
        description: pickLang(
          lang,
          'Despista a linha de visão e recupera o fôlego em movimento.',
          'Break line of sight and catch your breath on the move.',
          'Brisez la ligne de vue et reprenez votre souffle en courant.',
        ),
        color: '#4ade80',
        vfx: 'heal',
        maneuverKind: 'defend',
        attribute: 'con',
      },
    ];
  }

  if (clash.archetype === 'siege') {
    return [
      {
        id: 'sg_fire',
        name: gear.hasRangedWeapon
          ? pickLang(lang, 'Fogo de Supressão', 'Suppressing Fire', 'Tir de Suppression')
          : pickLang(lang, 'Varrida na Brecha', 'Breach Sweep', 'Balayage de Brèche'),
        typeTag: gear.hasRangedWeapon
          ? pickLang(lang, 'DES · Fogo', 'DEX · Fire', 'DEX · Tir')
          : pickLang(lang, 'FOR · Linha', 'STR · Line', 'FOR · Ligne'),
        powerHint: pickLang(lang, 'Contém a onda atual', 'Holds the current wave', 'Contient la vague actuelle'),
        description: wName
          ? pickLang(
              lang,
              `Usa ${wName} para derrubar quem força a linha de frente.`,
              `Use ${wName} to drop anyone pushing the front line.`,
              `Utilisez ${wName} pour abattre ceux qui forcent le front.`,
            )
          : pickLang(
              lang,
              'Golpe firme para conter o avanço da onda.',
              'Firm strike to hold back the advancing wave.',
              'Frappe ferme pour contenir la vague.',
            ),
        color: '#f87171',
        vfx: gear.hasRangedWeapon ? 'shot' : 'slash',
        maneuverKind: 'primary',
        attribute: gear.hasRangedWeapon ? 'dex' : 'str',
      },
      {
        id: 'sg_push',
        name: pickLang(lang, 'Rechaçar Avanço', 'Repel Advance', 'Repousser l’Assaut'),
        typeTag: pickLang(lang, 'FOR · Impacto', 'STR · Impact', 'FOR · Impact'),
        powerHint: pickLang(lang, 'Quebra avanço da onda', 'Breaks wave momentum', 'Brise l’élan de la vague'),
        description: pickLang(
          lang,
          'Empurra os atacantes para longe da barricada e atordoa o líder.',
          'Push attackers back from the barricade and stagger their leader.',
          'Repoussez les assaillants loin de la barricade et étourdissez le meneur.',
        ),
        color: '#fbbf24',
        vfx: 'heavy',
        maneuverKind: 'break_posture',
        attribute: 'str',
      },
      {
        id: 'sg_angle',
        name: pickLang(lang, 'Ângulo Elevado', 'High Ground Angle', 'Angle Surélevé'),
        typeTag: pickLang(lang, 'DES · Posição', 'DEX · Position', 'DEX · Position'),
        powerHint: pickLang(lang, 'Troca linha + Escudo', 'Shifts line + Shield', 'Change de ligne + Bouclier'),
        description: pickLang(
          lang,
          'Busca melhor linha de fogo com proteção lateral.',
          'Seek a cleaner firing lane with flank protection.',
          'Cherchez une meilleure ligne de tir avec protection latérale.',
        ),
        color: '#38bdf8',
        vfx: 'shield',
        maneuverKind: 'reposition',
        attribute: 'dex',
      },
      {
        id: 'sg_fortify',
        name: pickLang(lang, 'Reforçar Barricada', 'Reinforce Barricade', 'Renforcer la Barricade'),
        typeTag: pickLang(lang, 'INT · Perímetro', 'INT · Perimeter', 'INT · Périmètre'),
        powerHint: pickLang(lang, 'Restaura Barricada', 'Restores Barricade', 'Restaure la Barricade'),
        description: pickLang(
          lang,
          'Trava pontos fracos da defesa (usa suprimentos se disponíveis).',
          'Shore up weak defensive points (uses supplies if available).',
          'Sécurisez les points faibles (utilise les provisions si disponibles).',
        ),
        color: '#4ade80',
        vfx: 'heal',
        maneuverKind: 'defend',
        attribute: 'int',
      },
    ];
  }

  // D&D 5e (2024 / SRD 5.2) Combat Moves — show real weapon dice, attack bonus & 2024 Weapon Mastery!
  if (isDndRuleset(campaign) && campaign.player.dnd) {
    const wpn = getEquippedWeaponDndProfile(campaign);
    const dmgModStr = wpn.damageBonus >= 0 ? `+${wpn.damageBonus}` : `${wpn.damageBonus}`;
    const atkStr = wpn.attackBonus >= 0 ? `+${wpn.attackBonus}` : `${wpn.attackBonus}`;
    const masteryBase = wpn.mastery ? DND_WEAPON_MASTERIES[wpn.mastery] : null;
    const masteryInfo =
      wpn.mastery && masteryBase
        ? lang === 'pt-BR'
          ? masteryBase
          : WEAPON_MASTERY_I18N[wpn.mastery]?.[lang] ?? masteryBase
        : null;
    const attrTag = wpn.attribute.toUpperCase();

    return [
      {
        id: 'cb_strike',
        name: wpn.name,
        typeTag: `${attrTag} ${atkStr}`,
        powerHint: `${wpn.dice}${dmgModStr}${masteryInfo ? ` · ${masteryInfo.label}` : ''}`,
        description: `${pickLang(lang, 'Ataque vs CA', 'Attack vs AC', 'Attaque vs CA')} (${atkStr}) ${pickLang(lang, 'causando', 'dealing', 'infligeant')} ${wpn.dice}${dmgModStr}.${masteryInfo ? ` ${pickLang(lang, 'Maestria:', 'Mastery:', 'Maîtrise :')} ${masteryInfo.summary}` : ''}`,
        color: '#f87171',
        vfx: wpn.isRanged ? 'shot' : 'slash',
        maneuverKind: 'primary',
        attribute: wpn.attribute,
      },
      {
        id: 'cb_break',
        name: wpn.isRanged
          ? pickLang(lang, 'Tiro Disruptor', 'Disrupting Shot', 'Tir Perturbateur')
          : pickLang(lang, 'Derrubar / Empurrão', 'Topple / Shove', 'Renverser / Bousculer'),
        typeTag: pickLang(lang, 'CON · Controle', 'CON · Control', 'CON · Contrôle'),
        powerHint: pickLang(lang, 'Derruba Caído · Quebra Canalização', 'Knocks Prone · Breaks Concentration', 'Met À terre · Brise Canalisation'),
        description: pickLang(
          lang,
          'Força Salvaguarda de CON do inimigo para deixá-lo Caído e cancelar golpes carregados.',
          'Forces an enemy CON Save to knock them Prone and interrupt charged strikes.',
          'Force un JdS CON pour mettre l’ennemi À terre et annuler les attaques chargées.',
        ),
        color: '#fbbf24',
        vfx: 'heavy',
        maneuverKind: 'break_posture',
        attribute: wpn.attribute,
      },
      {
        id: 'cb_flank',
        name: pickLang(lang, 'Desengajar', 'Disengage', 'Se Désengager'),
        typeTag: pickLang(lang, 'DES · Mobilidade', 'DEX · Mobility', 'DEX · Mobilité'),
        powerHint: pickLang(lang, 'Troca coluna sem Oportunidade', 'Switch lane without Opportunity Attacks', 'Change de colonne sans Opportunité'),
        description: pickLang(
          lang,
          'Muda de coluna (RET/CEN/VAN) com segurança, evitando Ataques de Oportunidade.',
          'Safely switch battle lanes without provoking Opportunity Attacks.',
          'Changez de colonne en sécurité sans provoquer d’Attaque d’Opportunité.',
        ),
        color: '#38bdf8',
        vfx: 'shield',
        maneuverKind: 'reposition',
        attribute: 'dex',
      },
      {
        id: 'cb_guard',
        name: pickLang(lang, 'Esquivar (Dodge)', 'Dodge', 'Esquive'),
        typeTag: pickLang(lang, 'DEF · Guarda', 'DEF · Guard', 'DÉF · Garde'),
        powerHint: pickLang(lang, 'Inimigos têm Desvantagem contra você', 'Enemies have Disadvantage against you', 'Les ennemis ont un Désavantage'),
        description: pickLang(
          lang,
          'Ação Esquivar (SRD 5.2): ataques contra você sofrem Desvantagem + Vantagem em DES.',
          'Dodge Action (SRD 5.2): attacks against you have Disadvantage + Advantage on DEX saves.',
          'Action Esquive (SRD 5.2) : attaques subies avec Désavantage + Avantage en DEX.',
        ),
        color: '#4ade80',
        vfx: 'shield',
        maneuverKind: 'defend',
        attribute: 'dex',
      },
    ];
  }

  // Legacy MYTHOS 'combat' moves
  const primaryMoveName = gear.hasRangedWeapon
    ? theme === 'cyberpunk'
      ? pickLang(lang, 'Rajada Cyber-Precisa', 'Precision Cyber Burst', 'Rafale Cyber-Précise')
      : pickLang(lang, 'Disparo Certeiro', 'Deadshot Fire', 'Tir Précis')
    : theme === 'fantasy'
      ? wName
        ? `${pickLang(lang, 'Corte', 'Slash', 'Entaille')} · ${wName}`
        : pickLang(lang, 'Golpe Cruzado', 'Cross Slash', 'Frappe Croisée')
      : theme === 'cyberpunk'
        ? pickLang(lang, 'Golpe Cinético', 'Kinetic Strike', 'Frappe Cinétique')
        : pickLang(lang, 'Ataque Direto', 'Direct Strike', 'Frappe Directe');

  const breakMoveName = gear.hasRangedWeapon
    ? pickLang(lang, 'Tiro Disruptor', 'Disrupting Shot', 'Tir Perturbateur')
    : theme === 'fantasy'
      ? pickLang(lang, 'Quebra-Guarda', 'Guard Breaker', 'Brise-Garde')
      : pickLang(lang, 'Golpe Atordoador', 'Staggering Blow', 'Coup Étourdi');

  return [
    {
      id: 'cb_strike',
      name: primaryMoveName,
      typeTag: gear.hasRangedWeapon
        ? pickLang(lang, 'DES · Precisão', 'DEX · Precision', 'DEX · Précision')
        : pickLang(lang, 'FOR · Ataque', 'STR · Attack', 'FOR · Attaque'),
      powerHint: pickLang(lang, 'Dano direto alto', 'High direct damage', 'Dégâts directs élevés'),
      description: wName
        ? pickLang(
            lang,
            `Desfere ataque preciso com ${wName} no alvo marcado.`,
            `Deliver a focused attack with ${wName} on the marked target.`,
            `Portez une attaque précise avec ${wName} sur la cible marquée.`,
          )
        : pickLang(
            lang,
            'Ataque decisivo mirando o ponto vital do alvo.',
            'Decisive strike aimed at the target’s weak point.',
            'Frappe décisive visant le point vital de la cible.',
          ),
      color: '#f87171',
      vfx: gear.hasRangedWeapon ? 'shot' : 'slash',
      maneuverKind: 'primary',
      attribute: gear.hasRangedWeapon ? 'dex' : 'str',
    },
    {
      id: 'cb_break',
      name: breakMoveName,
      typeTag: pickLang(lang, 'DES · Postura', 'DEX · Posture', 'DEX · Posture'),
      powerHint: pickLang(lang, 'Quebra guarda · Cancela golpe', 'Breaks guard · Cancels hit', 'Brise garde · Annule coup'),
      description: pickLang(
        lang,
        'Mira a estabilidade do inimigo para atordoar e cancelar a intenção dele.',
        'Target enemy balance to stagger them and cancel their intent.',
        'Visez l’équilibre ennemi pour l’étourdir et annuler son intention.',
      ),
      color: '#fbbf24',
      vfx: 'heavy',
      maneuverKind: 'break_posture',
      attribute: 'dex',
    },
    {
      id: 'cb_flank',
      name: pickLang(lang, 'Passo Sombrio', 'Shadow Step', 'Pas de l’Ombre'),
      typeTag: pickLang(lang, 'DES · Mobilidade', 'DEX · Mobility', 'DEX · Mobilité'),
      powerHint: pickLang(lang, 'Muda zona + Escudo', 'Switch zone + Shield', 'Change de zone + Bouclier'),
      description: pickLang(
        lang,
        'Esquiva lateral para posição vantajosa ganhando escudo tático.',
        'Sidestep to an advantageous position while gaining tactical shield.',
        'Esquivez latéralement vers une position avantageuse avec bouclier tactique.',
      ),
      color: '#38bdf8',
      vfx: 'shield',
      maneuverKind: 'reposition',
      attribute: 'dex',
    },
    {
      id: 'cb_guard',
      name: pickLang(lang, 'Postura Férrea', 'Iron Stance', 'Posture de Fer'),
      typeTag: pickLang(lang, 'CON · Guarda', 'CON · Guard', 'CON · Garde'),
      powerHint: pickLang(lang, '+Escudo +Vigor', '+Shield +Vigor', '+Bouclier +Vigueur'),
      description: pickLang(
        lang,
        'Firma a defesa, absorve o próximo impacto e recupera o fôlego.',
        'Brace your defense, soak the next hit, and catch your breath.',
        'Affermissez votre défense, absorbez l’impact et reprenez votre souffle.',
      ),
      color: '#4ade80',
      vfx: 'heal',
      maneuverKind: 'defend',
      attribute: 'con',
    },
  ];
}

export interface ClashChoreographyBeat {
  id: string;
  actorSide: 'hero' | 'enemy' | 'system';
  actorId?: string; // 'player', ally npcId, or enemy id
  targetSide: 'hero' | 'enemy' | 'none';
  targetId?: string;
  vfx: ClashVfxKind;
  floatingText?: string;
  floatingColor?: string;
  isCrit?: boolean;
  brokePosture?: boolean;
  screenShake?: boolean;
  caption: string;
}

/**
 * Extracts crisp animated visual beats from a resolved clash round so the
 * Battle Arena can choreograph lunges, slashes, shakes, SFX, and floating numbers!
 */
export function extractClashChoreographyBeats(
  before: TacticalClashState,
  resolution: ClashRoundResolution,
  actionVfx: ClashVfxKind,
  diceRoll?: DiceRollResult,
  lang: LanguageId = 'pt-BR',
): ClashChoreographyBeat[] {
  const after = resolution.nextClash;
  const beats: ClashChoreographyBeat[] = [];
  const newLogs = after.roundLog.filter((l) => l.round === before.round);
  const isCrit = diceRoll?.outcome === 'critical_success';

  // Compare enemy HP / posture deltas for floating numbers
  const beforeEnemies = new Map(before.enemies.map((e) => [e.id, e]));
  const primaryTarget =
    after.enemies.find((e) => e.id === before.selectedTargetId) ??
    after.enemies[0];

  const heroLogs = newLogs.filter(
    (l) => l.tone === 'hero' || l.tone === 'terrain' || l.tone === 'combo',
  );
  if (heroLogs.length > 0) {
    const prevTarget = primaryTarget ? beforeEnemies.get(primaryTarget.id) : undefined;
    const hpLost =
      prevTarget && primaryTarget
        ? Math.max(0, prevTarget.hp - primaryTarget.hp)
        : 0;
    const broke =
      Boolean(primaryTarget?.staggered && !prevTarget?.staggered) ||
      heroLogs.some((l) => /QUEBRAD|EXPOST|DESEQUILIBR|CONTID|BROKEN|EXPOSED|STAGGERED|OFF-BALANCE|BRISÉ|EXPOSÉ|DÉSÉQUILIBRÉ/i.test(l.summary));
    const isHealOrShield = actionVfx === 'heal' || actionVfx === 'shield';
    const isHeroMiss =
      hpLost === 0 &&
      !broke &&
      heroLogs.some((l) => /errou|missed|raté/i.test(l.summary)) &&
      !isHealOrShield;
    const isShieldReaction = heroLogs.some((l) => /REAÇÃO:.*Escudo|REACTION:.*Shield|RÉACTION\s*:.*Bouclier/i.test(l.summary));

    let floatingText: string | undefined;
    let floatingColor = '#f87171';
    const hpShort = pickLang(lang, 'PV', 'HP', 'PV');
    if (isShieldReaction) {
      floatingText = pickLang(lang, '🛡️ ESCUDO +5 CA!', '🛡️ SHIELD +5 AC!', '🛡️ BOUCLIER +5 CA !');
      floatingColor = '#38bdf8';
    } else if (broke) {
      const brk = pickLang(lang, 'QUEBRADO!', 'BROKEN!', 'BRISÉ !');
      floatingText = hpLost > 0 ? `${brk} −${hpLost}` : brk;
      floatingColor = '#fbbf24';
    } else if (hpLost > 0) {
      floatingText = isCrit
        ? `${pickLang(lang, 'CRÍTICO!', 'CRIT!', 'CRITIQUE !')} −${hpLost}`
        : `−${hpLost} ${hpShort}`;
      floatingColor = isCrit ? '#fbbf24' : '#f87171';
    } else if (isHeroMiss) {
      floatingText = pickLang(lang, 'ERROU!', 'MISSED!', 'RATÉ !');
      floatingColor = '#94a3b8';
    } else if (resolution.playerVigorDelta > 0 && isHealOrShield) {
      floatingText = `+${resolution.playerVigorDelta} ${hpShort}`;
      floatingColor = '#4ade80';
    } else if (after.playerShield > before.playerShield) {
      floatingText = `${pickLang(lang, 'ESCUDO', 'SHIELD', 'BOUCLIER')} +${after.playerShield - before.playerShield}`;
      floatingColor = '#38bdf8';
    } else if (
      after.archetype === 'chase' &&
      (after.chaseProgress ?? 0) > (before.chaseProgress ?? 0)
    ) {
      floatingText = `+${(after.chaseProgress ?? 0) - (before.chaseProgress ?? 0)}% ${pickLang(lang, 'FUGA', 'ESCAPE', 'FUITE')}`;
      floatingColor = '#38bdf8';
    }

    beats.push({
      id: `beat_hero_${Date.now()}`,
      actorSide: 'hero',
      actorId: 'player',
      targetSide: isHealOrShield ? 'hero' : 'enemy',
      targetId: isHealOrShield ? 'player' : primaryTarget?.id,
      vfx: actionVfx,
      floatingText,
      floatingColor,
      isCrit,
      brokePosture: broke,
      screenShake: isCrit || broke || actionVfx === 'limit',
      caption: heroLogs.map((l) => l.summary).join(' '),
    });
  }

  // Ally beat (grouped cleanly so battle stays snappy!)
  const allyLogs = newLogs.filter((l) => l.tone === 'ally');
  if (allyLogs.length > 0) {
    beats.push({
      id: `beat_ally_${Date.now()}`,
      actorSide: 'hero',
      actorId: after.allies[0]?.npcId,
      targetSide: 'enemy',
      targetId: primaryTarget?.id,
      vfx: 'slash',
      floatingText: pickLang(lang, 'APOIO!', 'ASSIST!', 'SOUTIEN !'),
      floatingColor: '#38bdf8',
      caption: allyLogs.map((l) => l.summary).join(' · '),
    });
  }

  // Enemy counter-attack beats
  const enemyLogs = newLogs.filter((l) => l.tone === 'enemy');
  if (enemyLogs.length > 0) {
    const firstLivingBefore = before.enemies.find((e) => e.hp > 0);
    const playerTookDmg = resolution.playerVigorDelta < 0;
    const compLost =
      before.archetype === 'social' &&
      (after.playerComposure ?? 100) < (before.playerComposure ?? 100)
        ? (before.playerComposure ?? 100) - (after.playerComposure ?? 100)
        : 0;
    const barLost =
      before.archetype === 'siege' &&
      (after.barricadeHp ?? 100) < (before.barricadeHp ?? 100)
        ? (before.barricadeHp ?? 100) - (after.barricadeHp ?? 100)
        : 0;

    let eFloat: string | undefined;
    let eColor = '#f87171';
    const hpShort = pickLang(lang, 'PV', 'HP', 'PV');
    if (playerTookDmg) {
      eFloat = `${resolution.playerVigorDelta} ${hpShort}`;
    } else if (compLost > 0) {
      eFloat = `−${compLost} ${pickLang(lang, 'COMP', 'COMP', 'SF')}`;
      eColor = '#c084fc';
    } else if (barLost > 0) {
      eFloat = `−${barLost} BARR`;
      eColor = '#fb923c';
    } else if (enemyLogs.some((l) => /ERROU|MISSED|RATÉ/i.test(l.summary))) {
      eFloat = pickLang(lang, 'ERROU! vs CA', 'MISSED! vs AC', 'RATÉ ! vs CA');
      eColor = '#38bdf8';
    } else if (enemyLogs.some((l) => /bloqueado|atordoado|incapacitado|blocked|stunned|down|bloqué|étourdi/i.test(l.summary))) {
      eFloat = enemyLogs.some((l) => /atordoado|incapacitado|stunned|down|étourdi/i.test(l.summary))
        ? pickLang(lang, 'INCAPACITADO!', 'STUNNED!', 'ÉTOURDI !')
        : pickLang(lang, 'BLOQUEADO!', 'BLOCKED!', 'BLOQUÉ !');
      eColor = '#38bdf8';
    }

    beats.push({
      id: `beat_enemy_${Date.now()}`,
      actorSide: 'enemy',
      actorId: firstLivingBefore?.id,
      targetSide: 'hero',
      targetId: 'player',
      vfx: playerTookDmg || compLost > 0 ? 'heavy' : 'shield',
      floatingText: eFloat,
      floatingColor: eColor,
      screenShake: playerTookDmg || compLost > 0 || barLost > 0,
      caption: enemyLogs.map((l) => l.summary).join(' · '),
    });
  }

  return beats;
}
