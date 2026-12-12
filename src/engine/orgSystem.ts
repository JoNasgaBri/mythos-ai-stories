import type {
  AttributeId,
  BaseSupplies,
  Campaign,
  FactionHierarchyStyle,
  FactionRecord,
  FactionTreaty,
  LanguageId,
  NpcRecord,
  OrganizationArchetype,
  OrganizationState,
  OrgDivisionId,
  OrgHierarchyConfig,
  OrgHierarchyStructure,
  OrgOperation,
  OrgOperationDifficulty,
  OrgOperationKind,
  OrgOperationOutcomeGrade,
  OrgOutpostSpecialty,
  OrgRank,
  OrgRecruitCandidate,
  SupplyType,
  VehicleRecord,
  WorldThemeId,
} from '../types/game';
import { getAttributeModifier } from './rpgSystem.js';
import { computeBondRank } from './bondSystem.js';
import { pickLang } from '../i18n/pure.js';

export function getOrgRailLabelForTheme(
  theme: WorldThemeId,
  lang: LanguageId = 'pt-BR',
): string {
  switch (theme) {
    case 'fantasy':
      return lang === 'en'
        ? 'Guild & Party'
        : lang === 'fr'
          ? 'Guilde & Groupe'
          : 'Guilda & Grupo';
    case 'cyberpunk':
      return lang === 'en'
        ? 'Syndicate & Cell'
        : lang === 'fr'
          ? 'Syndicat & Cellule'
          : 'Sindicato & Célula';
    case 'mystery':
      return lang === 'en'
        ? 'Agency & Network'
        : lang === 'fr'
          ? 'Agence & Réseau'
          : 'Agência & Rede';
    case 'zombies':
      return lang === 'en'
        ? 'Faction & Squad'
        : lang === 'fr'
          ? 'Faction & Escouade'
          : 'Facção & Esquadrão';
    case 'apocalyptic':
      return lang === 'en'
        ? 'Clan & Convoy'
        : lang === 'fr'
          ? 'Clan & Convoi'
          : 'Clã & Comboio';
    default:
      return lang === 'en'
        ? 'Faction & Guild'
        : lang === 'fr'
          ? 'Faction & Guilde'
          : 'Facção & Guilda';
  }
}

export function getDefaultArchetypeForTheme(
  theme: WorldThemeId,
): OrganizationArchetype {
  switch (theme) {
    case 'fantasy':
      return 'guild';
    case 'cyberpunk':
      return 'syndicate';
    case 'mystery':
      return 'syndicate';
    case 'zombies':
      return 'community';
    case 'apocalyptic':
      return 'caravan';
    default:
      return 'mercenary';
  }
}

export const ORG_ARCHETYPE_META: Record<
  OrganizationArchetype,
  {
    label: string;
    short: string;
    tagline: string;
    bonusLabel: string;
    color: string;
  }
> = {
  mercenary: {
    label: 'Companhia Mercenária',
    short: 'Mercenários',
    tagline: 'Contratos pagos, disciplina tática e poder de fogo sob demanda.',
    bonusLabel: '+25% pagamento em contratos · +2 bônus em Raids/Escoltas',
    color: '#f59e0b',
  },
  community: {
    label: 'Comunidade de Sobreviventes',
    short: 'Comunidade',
    tagline: 'Cooperação mútua, autossuficiência e proteção de civis e aliados.',
    bonusLabel: '-25% consumo de comida · +10 Moral inicial · Cura mais rápida',
    color: '#4ade80',
  },
  guild: {
    label: 'Guilda de Aventureiros',
    short: 'Guilda',
    tagline: 'Expedições, exploração de dungeons, descobertas e contratos de renome.',
    bonusLabel: '+30% Renome em missões · +2 bônus em Coleta/Exploração',
    color: '#a78bfa',
  },
  syndicate: {
    label: 'Sindicato / Rede Clandestina',
    short: 'Sindicato',
    tagline: 'Informação, operações silenciosas, tráfico de influência e sombras.',
    bonusLabel: '-35% ganho de Notoriedade (Heat) · +2 bônus em Espionagem',
    color: '#38bdf8',
  },
  militia: {
    label: 'Força Tática / Milícia',
    short: 'Milícia',
    tagline: 'Defesa territorial rígida, patrulha armada e controle de rotas.',
    bonusLabel: '+12 Defesa da Base · Guarnições de Postos valem o dobro',
    color: '#f87171',
  },
  caravan: {
    label: 'Comboio & Rota Mercante',
    short: 'Comboio',
    tagline: 'Mobilidade, logística veicular, comércio regional e abastecimento.',
    bonusLabel: 'Veículos aceleram operações em 45% · +20% renda de rotas',
    color: '#fb923c',
  },
};

export const ORG_DIVISION_META: Record<
  OrgDivisionId,
  {
    label: string;
    short: string;
    primaryAttr: AttributeId;
    secondaryAttr: AttributeId;
    color: string;
    effectHint: string;
  }
> = {
  security: {
    label: 'Vanguarda & Segurança',
    short: 'Segurança',
    primaryAttr: 'str',
    secondaryAttr: 'con',
    color: '#f87171',
    effectHint: 'Aumenta Defesa da Base e fortalece escoltas/raids.',
  },
  intel: {
    label: 'Inteligência & Recon',
    short: 'Intel',
    primaryAttr: 'wis',
    secondaryAttr: 'int',
    color: '#38bdf8',
    effectHint: 'Reduz Heat diário e eleva sucesso em reconhecimento.',
  },
  logistics: {
    label: 'Logística & Oficina',
    short: 'Logística',
    primaryAttr: 'int',
    secondaryAttr: 'dex',
    color: '#fb923c',
    effectHint: 'Produz Materiais e Combustível diariamente na base.',
  },
  medical: {
    label: 'Enfermaria & Suporte',
    short: 'Enfermaria',
    primaryAttr: 'wis',
    secondaryAttr: 'int',
    color: '#f472b6',
    effectHint: 'Acelera recuperação de feridos e produz Remédios.',
  },
  diplomacy: {
    label: 'Diplomacia & Mercado',
    short: 'Diplomacia',
    primaryAttr: 'cha',
    secondaryAttr: 'wis',
    color: '#fbbf24',
    effectHint: 'Gera renda diária e melhora tratados com facções.',
  },
  reserve: {
    label: 'Reserva / Sem Alocação',
    short: 'Reserva',
    primaryAttr: 'con',
    secondaryAttr: 'wis',
    color: '#94a3b8',
    effectHint: 'Descansa na base mantendo disponibilidade imediata.',
  },
};

export const ORG_RANK_ORDER: OrgRank[] = [
  'leader',
  'commander',
  'lieutenant',
  'specialist',
  'member',
  'recruit',
  'hired_merc',
];

export const ORG_RANK_META: Record<
  OrgRank,
  {
    tier: number;
    defaultLabel: string;
    color: string;
    opBonus: number;
    divisionMult: number;
    wageMult: number;
    description: string;
  }
> = {
  leader: {
    tier: 6,
    defaultLabel: 'Líder Supremo',
    color: '#fbbf24',
    opBonus: 3,
    divisionMult: 1.4,
    wageMult: 1.0,
    description: 'Comando máximo e palavra final sobre doutrinas e tratados.',
  },
  commander: {
    tier: 5,
    defaultLabel: 'Comandante / Imediato',
    color: '#f59e0b',
    opBonus: 3,
    divisionMult: 1.35,
    wageMult: 1.4,
    description: 'Segundo em comando: +3 em Operações e +35% poder de divisão.',
  },
  lieutenant: {
    tier: 4,
    defaultLabel: 'Capitão / Tenente',
    color: '#c084fc',
    opBonus: 2,
    divisionMult: 1.25,
    wageMult: 1.25,
    description: 'Oficial de campo: +2 em Operações e +25% poder de divisão.',
  },
  specialist: {
    tier: 3,
    defaultLabel: 'Especialista',
    color: '#38bdf8',
    opBonus: 1,
    divisionMult: 1.15,
    wageMult: 1.1,
    description: 'Operador sênior: +1 em Operações e +15% eficiência técnica.',
  },
  member: {
    tier: 2,
    defaultLabel: 'Membro Efetivo',
    color: '#4ade80',
    opBonus: 0,
    divisionMult: 1.0,
    wageMult: 1.0,
    description: 'Integrante padrão da organização com voz ativa.',
  },
  recruit: {
    tier: 1,
    defaultLabel: 'Recruta / Iniciado',
    color: '#94a3b8',
    opBonus: 0,
    divisionMult: 0.85,
    wageMult: 0.75,
    description: 'Em período probatório: salário reduzido enquanto ganha experiência.',
  },
  hired_merc: {
    tier: 0,
    defaultLabel: 'Mercenário Contratado',
    color: '#fb923c',
    opBonus: 1,
    divisionMult: 1.0,
    wageMult: 1.25,
    description: 'Contrato pago: +1 em Operações, exige soldo pontual.',
  },
};

export const ORG_RANK_LABELS: Record<OrgRank, string> = {
  leader: 'Líder',
  commander: 'Comandante',
  lieutenant: 'Tenente',
  specialist: 'Especialista',
  member: 'Membro',
  recruit: 'Recruta',
  hired_merc: 'Mercenário',
};

export const ORG_HIERARCHY_STRUCTURE_META: Record<
  OrgHierarchyStructure,
  {
    label: string;
    short: string;
    bonusSummary: string;
    color: string;
  }
> = {
  pyramidal: {
    label: 'Pirâmide Militar (Cadeia Rígida)',
    short: 'Pirâmide Militar',
    bonusSummary: '+2 em Raids/Contratos/Escoltas · +6 Defesa da Base',
    color: '#f87171',
  },
  council: {
    label: 'Conselho Colegiado',
    short: 'Conselho',
    bonusSummary: '+5 Moral na química interna · −10% salários diários',
    color: '#4ade80',
  },
  cells: {
    label: 'Células Compartimentadas',
    short: 'Células Secretas',
    bonusSummary: '−3 Heat extra/dia · +2 em Reconhecimento e Infiltração',
    color: '#38bdf8',
  },
  meritocracy: {
    label: 'Meritocracia Tática',
    short: 'Meritocracia',
    bonusSummary: '+25% XP de Operações · +1 bônus tático geral em missões',
    color: '#c084fc',
  },
  feudal: {
    label: 'Corte & Senhorio Territorial',
    short: 'Corte / Feudo',
    bonusSummary: '+20% produção dos Postos Avançados · +10 Defesa',
    color: '#fbbf24',
  },
};

export function getDefaultRankTitlesForArchetype(
  archetype: OrganizationArchetype,
  lang: LanguageId = 'pt-BR',
): Record<OrgRank, string> {
  if (lang === 'en') {
    switch (archetype) {
      case 'guild':
        return {
          leader: 'Grandmaster',
          commander: 'High Officer',
          lieutenant: 'Ranked Veteran',
          specialist: 'Senior Artificer',
          member: 'Adventurer',
          recruit: 'Initiate',
          hired_merc: 'Hired Blade',
        };
      case 'syndicate':
        return {
          leader: 'Architect / Boss',
          commander: 'Underboss',
          lieutenant: 'Sector Capo',
          specialist: 'Shadow Operative',
          member: 'Associate',
          recruit: 'Informant',
          hired_merc: 'Freelancer',
        };
      case 'militia':
        return {
          leader: 'General Commander',
          commander: 'Colonel',
          lieutenant: 'Captain',
          specialist: 'Tactical Sergeant',
          member: 'Trooper',
          recruit: 'Recruit',
          hired_merc: 'Contractor',
        };
      case 'community':
        return {
          leader: 'Coordinator',
          commander: 'Chief Councilor',
          lieutenant: 'Shift Leader',
          specialist: 'Specialist',
          member: 'Resident',
          recruit: 'Newcomer',
          hired_merc: 'Hired Guard',
        };
      case 'caravan':
        return {
          leader: 'Caravan Master',
          commander: 'Route First Mate',
          lieutenant: 'Escort Chief',
          specialist: 'Navigator / Mechanic',
          member: 'Outrider',
          recruit: 'Hand',
          hired_merc: 'Hired Scout',
        };
      default:
        return {
          leader: 'Supreme Commander',
          commander: 'Executive Officer',
          lieutenant: 'Lieutenant',
          specialist: 'Specialist',
          member: 'Operative',
          recruit: 'Recruit',
          hired_merc: 'Mercenary',
        };
    }
  }
  if (lang === 'fr') {
    switch (archetype) {
      case 'guild':
        return {
          leader: 'Grand Maître',
          commander: 'Haut Officier',
          lieutenant: 'Vétéran gradé',
          specialist: 'Artificier sénior',
          member: 'Aventurier',
          recruit: 'Initié',
          hired_merc: 'Lame à gages',
        };
      case 'syndicate':
        return {
          leader: 'Architecte / Parrain',
          commander: 'Bras droit',
          lieutenant: 'Capo de secteur',
          specialist: 'Agent de l’ombre',
          member: 'Associé',
          recruit: 'Informateur',
          hired_merc: 'Freelance',
        };
      case 'militia':
        return {
          leader: 'Commandant général',
          commander: 'Colonel',
          lieutenant: 'Capitaine',
          specialist: 'Sergent tactique',
          member: 'Soldat',
          recruit: 'Recrue',
          hired_merc: 'Contractuel',
        };
      case 'community':
        return {
          leader: 'Coordinateur',
          commander: 'Conseiller en chef',
          lieutenant: 'Chef d’équipe',
          specialist: 'Spécialiste',
          member: 'Résident',
          recruit: 'Nouvel arrivant',
          hired_merc: 'Garde payé',
        };
      case 'caravan':
        return {
          leader: 'Maître de caravane',
          commander: 'Second de route',
          lieutenant: 'Chef d’escorte',
          specialist: 'Navigateur / Mécanicien',
          member: 'Caravanier',
          recruit: 'Auxiliaire',
          hired_merc: 'Éclaireur payé',
        };
      default:
        return {
          leader: 'Commandant suprême',
          commander: 'Commandant en second',
          lieutenant: 'Lieutenant',
          specialist: 'Spécialiste',
          member: 'Opérateur',
          recruit: 'Recrue',
          hired_merc: 'Mercenaire',
        };
    }
  }
  switch (archetype) {
    case 'guild':
      return {
        leader: 'Grão-Mestre',
        commander: 'Alto Oficial',
        lieutenant: 'Veterano de Patente',
        specialist: 'Artífice Sênior',
        member: 'Aventureiro',
        recruit: 'Iniciado',
        hired_merc: 'Lâmina Alugada',
      };
    case 'syndicate':
      return {
        leader: 'Arquitetor / Chefe',
        commander: 'Subchefe',
        lieutenant: 'Capo de Setor',
        specialist: 'Operador Sombra',
        member: 'Associado',
        recruit: 'Informante',
        hired_merc: 'Freelancer',
      };
    case 'militia':
      return {
        leader: 'Comandante-Geral',
        commander: 'Coronel',
        lieutenant: 'Capitão',
        specialist: 'Sargento Tático',
        member: 'Soldado',
        recruit: 'Recruta',
        hired_merc: 'Contratado',
      };
    case 'community':
      return {
        leader: 'Coordenador',
        commander: 'Conselheiro-Chefe',
        lieutenant: 'Líder de Turno',
        specialist: 'Especialista',
        member: 'Residente',
        recruit: 'Recém-Chegado',
        hired_merc: 'Guarda Pago',
      };
    case 'caravan':
      return {
        leader: 'Mestre da Caravana',
        commander: 'Imediato de Rota',
        lieutenant: 'Chefe de Escolta',
        specialist: 'Navegador / Mecânico',
        member: 'Caravaneiro',
        recruit: 'Auxiliar',
        hired_merc: 'Batedor Pago',
      };
    default:
      return {
        leader: 'Comandante Supremo',
        commander: 'Imediato',
        lieutenant: 'Tenente',
        specialist: 'Especialista',
        member: 'Operador',
        recruit: 'Recruta',
        hired_merc: 'Mercenário',
      };
  }
}

export function getEffectiveRankTitle(
  org: OrganizationState | undefined,
  rank: OrgRank = 'member',
  customOverride?: string,
  lang: LanguageId = 'pt-BR',
): string {
  if (customOverride?.trim()) return customOverride.trim();
  const custom = org?.hierarchy?.rankTitles?.[rank]?.trim();
  if (custom) return custom;
  if (org?.archetype) {
    return getDefaultRankTitlesForArchetype(org.archetype, lang)[rank] ?? ORG_RANK_LABELS[rank];
  }
  const genericFallback: Record<LanguageId, Record<OrgRank, string>> = {
    'pt-BR': ORG_RANK_LABELS,
    en: {
      leader: 'Leader',
      commander: 'Commander',
      lieutenant: 'Officer',
      specialist: 'Specialist',
      member: 'Member',
      recruit: 'Recruit',
      hired_merc: 'Mercenary',
    },
    fr: {
      leader: 'Chef',
      commander: 'Commandant',
      lieutenant: 'Officier',
      specialist: 'Spécialiste',
      member: 'Membre',
      recruit: 'Recrue',
      hired_merc: 'Mercenaire',
    },
  };
  return genericFallback[lang][rank] ?? ORG_RANK_LABELS[rank];
}

const PROMOTABLE_LADDER: OrgRank[] = [
  'recruit',
  'member',
  'specialist',
  'lieutenant',
  'commander',
];

export function promoteOrgRank(current: OrgRank = 'member'): OrgRank | null {
  if (current === 'hired_merc') return 'member';
  const idx = PROMOTABLE_LADDER.indexOf(current);
  if (idx < 0 || idx >= PROMOTABLE_LADDER.length - 1) return null;
  return PROMOTABLE_LADDER[idx + 1];
}

export function demoteOrgRank(current: OrgRank = 'member'): OrgRank | null {
  if (current === 'leader') return null;
  if (current === 'hired_merc') return 'recruit';
  const idx = PROMOTABLE_LADDER.indexOf(current);
  if (idx <= 0) return null;
  return PROMOTABLE_LADDER[idx - 1];
}

export function computeOrgOperationXp(
  difficulty: OrgOperationDifficulty,
  grade: OrgOperationOutcomeGrade,
  structure?: OrgHierarchyStructure,
): number {
  const baseByDiff: Record<OrgOperationDifficulty, number> = {
    low: 120,
    medium: 220,
    high: 380,
    extreme: 600,
  };
  const gradeMult: Record<OrgOperationOutcomeGrade, number> = {
    critical: 1.5,
    success: 1.0,
    partial: 0.6,
    disaster: 0.25,
  };
  const structMult = structure === 'meritocracy' ? 1.25 : 1.0;
  return Math.max(25, Math.round(baseByDiff[difficulty] * gradeMult[grade] * structMult));
}

export const FACTION_HIERARCHY_STYLE_META: Record<
  FactionHierarchyStyle,
  {
    label: string;
    defaultLeaderTitle: string;
    defaultRanks: string[];
    color: string;
  }
> = {
  monarchy: {
    label: 'Monarquia / Nobreza',
    defaultLeaderTitle: 'Monarca / Soberano',
    defaultRanks: ['Súdito', 'Escudeiro', 'Cavaleiro', 'Barão / Dama', 'Regente', 'Monarca'],
    color: '#fbbf24',
  },
  council: {
    label: 'Conselho / República',
    defaultLeaderTitle: 'Arconte / Chanceler',
    defaultRanks: ['Postulante', 'Associado', 'Emissário', 'Magistrado', 'Conselheiro', 'Arconte'],
    color: '#4ade80',
  },
  military: {
    label: 'Ordem Militar',
    defaultLeaderTitle: 'General / Marechal',
    defaultRanks: ['Recruta', 'Soldado', 'Sargento', 'Capitão', 'Coronel', 'General'],
    color: '#f87171',
  },
  syndicate: {
    label: 'Sindicato / Submundo',
    defaultLeaderTitle: 'Chefão / Arquitetor',
    defaultRanks: ['Olheiro', 'Executor', 'Operador', 'Capo', 'Subchefe', 'Chefão'],
    color: '#c084fc',
  },
  guild: {
    label: 'Guilda / Irmandade',
    defaultLeaderTitle: 'Grão-Mestre',
    defaultRanks: ['Aprendiz', 'Artífice', 'Oficial', 'Mestre', 'Grão-Mestre'],
    color: '#38bdf8',
  },
  cult: {
    label: 'Ordem Religiosa / Culto',
    defaultLeaderTitle: 'Sumo-Sacerdote',
    defaultRanks: ['Neófito', 'Acólito', 'Zelote', 'Sacerdote', 'Sumo-Sacerdote'],
    color: '#f472b6',
  },
  corporate: {
    label: 'Megacorporação / Consórcio',
    defaultLeaderTitle: 'Diretor Executivo (CEO)',
    defaultRanks: ['Contratado', 'Analista', 'Coordenador', 'Gerente', 'Diretor', 'CEO'],
    color: '#22d3ee',
  },
};

export function resolveFactionHierarchy(
  fac: FactionRecord,
  theme: WorldThemeId = 'fantasy',
  lang: LanguageId = 'pt-BR',
): {
  style: FactionHierarchyStyle;
  leaderTitle: string;
  leaderName: string;
  ranks: string[];
  playerRankIndex: number;
} {
  let style: FactionHierarchyStyle | undefined = fac.hierarchyStyle;
  if (!style) {
    const txt = `${fac.name} ${fac.description} ${fac.influence}`.toLowerCase();
    if (/(corp|mega|industria|nexus|bio|holding|banco|tech)/.test(txt)) style = 'corporate';
    else if (/(culto|igreja|templo|ordem|seita|sacerd|fe)/.test(txt)) style = 'cult';
    else if (/(sindicat|cartel|m[aá]fia|gangue|clandest|sombra|contraband)/.test(txt)) style = 'syndicate';
    else if (/(exercit|legiao|guarda|militar|regimento|batalh|for[cç]a)/.test(txt)) style = 'military';
    else if (/(coroa|reino|ducado|nobreza|imperial|dinastia|casa)/.test(txt)) style = 'monarchy';
    else if (/(guilda|mercador|artes|oficina|explorador)/.test(txt)) style = 'guild';
    else {
      style =
        theme === 'cyberpunk'
          ? 'corporate'
          : theme === 'mystery'
            ? 'council'
            : theme === 'zombies' || theme === 'apocalyptic'
              ? 'military'
              : 'guild';
    }
  }
  const meta = FACTION_HIERARCHY_STYLE_META[style];
  const localizedStyleMeta: Record<FactionHierarchyStyle, { en: { leader: string; ranks: string[] }; fr: { leader: string; ranks: string[] } }> = {
    monarchy: {
      en: { leader: 'Monarch / Sovereign', ranks: ['Subject', 'Squire', 'Knight', 'Baron / Dame', 'Regent', 'Monarch'] },
      fr: { leader: 'Monarque / Souverain', ranks: ['Sujet', 'Écuyer', 'Chevalier', 'Baron / Dame', 'Régent', 'Monarque'] },
    },
    council: {
      en: { leader: 'Archon / Chancellor', ranks: ['Postulant', 'Associate', 'Envoy', 'Magistrate', 'Councilor', 'Archon'] },
      fr: { leader: 'Archonte / Chancelier', ranks: ['Postulant', 'Associé', 'Émissaire', 'Magistrat', 'Conseiller', 'Archonte'] },
    },
    military: {
      en: { leader: 'General / Marshal', ranks: ['Recruit', 'Private', 'Sergeant', 'Captain', 'Colonel', 'General'] },
      fr: { leader: 'Général / Maréchal', ranks: ['Recrue', 'Soldat', 'Sergent', 'Capitaine', 'Colonel', 'Général'] },
    },
    syndicate: {
      en: { leader: 'Kingpin / Architect', ranks: ['Lookout', 'Enforcer', 'Operative', 'Capo', 'Underboss', 'Kingpin'] },
      fr: { leader: 'Parrain / Architecte', ranks: ['Guetteur', 'Exécuteur', 'Opérateur', 'Capo', 'Bras droit', 'Parrain'] },
    },
    guild: {
      en: { leader: 'Grandmaster', ranks: ['Apprentice', 'Artificer', 'Journeyman', 'Master', 'Grandmaster'] },
      fr: { leader: 'Grand Maître', ranks: ['Apprenti', 'Artificier', 'Compagnon', 'Maître', 'Grand Maître'] },
    },
    cult: {
      en: { leader: 'High Priest', ranks: ['Neophyte', 'Acolyte', 'Zealot', 'Priest', 'High Priest'] },
      fr: { leader: 'Grand Prêtre', ranks: ['Néophyte', 'Acolyte', 'Zélote', 'Prêtre', 'Grand Prêtre'] },
    },
    corporate: {
      en: { leader: 'Chief Executive Officer (CEO)', ranks: ['Contractor', 'Analyst', 'Coordinator', 'Manager', 'Director', 'CEO'] },
      fr: { leader: 'PDG (Directeur Général)', ranks: ['Contractuel', 'Analyste', 'Coordinateur', 'Manager', 'Directeur', 'PDG'] },
    },
  };
  const loc = lang === 'pt-BR' ? null : localizedStyleMeta[style]?.[lang];
  const ranks = fac.ranks && fac.ranks.length > 0 ? fac.ranks : (loc ? [...loc.ranks] : [...meta.defaultRanks]);
  const playerRankIndex =
    typeof fac.playerRankIndex === 'number'
      ? Math.max(-1, Math.min(ranks.length - 1, fac.playerRankIndex))
      : fac.standing === 'allied'
        ? 1
        : -1;
  return {
    style,
    leaderTitle: fac.leaderTitle?.trim() || loc?.leader || meta.defaultLeaderTitle,
    leaderName:
      fac.leaderName?.trim() ||
      pickLang(
        lang,
        'Liderança Central (Não revelada)',
        'Central Leadership (Undisclosed)',
        'Direction centrale (Non révélée)',
      ),
    ranks,
    playerRankIndex,
  };
}

export const ORG_POLICY_META = {
  rations: {
    generous: {
      label: 'Generosas',
      hint: '+4 Moral/dia · +40% consumo de Comida',
    },
    standard: {
      label: 'Padrão',
      hint: 'Equilíbrio normal entre Moral e estoque',
    },
    strict: {
      label: 'Racionadas',
      hint: '-35% consumo de Comida · -5 Moral/dia',
    },
  },
  conduct: {
    merciful: {
      label: 'Misericordiosa',
      hint: 'Reduz Heat (-2/dia) e agrada aliados empáticos',
    },
    pragmatic: {
      label: 'Pragmática',
      hint: 'Equilibrada: foco em resultados sem excessos',
    },
    ruthless: {
      label: 'Implacável',
      hint: '+2 bônus em Raids/Contratos · +Heat e atrito com empáticos',
    },
  },
  recruitment: {
    open: {
      label: 'Portas Abertas',
      hint: 'Contratação 25% mais barata · maior chance de traços difíceis',
    },
    selective: {
      label: 'Seletiva',
      hint: 'Candidatos equilibrados e maior lealdade',
    },
    contract: {
      label: 'Contrato Mercenário',
      hint: 'Foco em especialistas pagos sob demanda',
    },
  },
} as const;

export const ORG_OPERATION_KIND_META: Record<
  OrgOperationKind,
  { label: string; color: string; short: string }
> = {
  scavenge: { label: 'Coleta & Suprimentos', color: '#4ade80', short: 'Coleta' },
  recon: { label: 'Reconhecimento & Espionagem', color: '#38bdf8', short: 'Recon' },
  contract: { label: 'Contrato Mercenário', color: '#fbbf24', short: 'Contrato' },
  escort: { label: 'Escolta & Comboio', color: '#fb923c', short: 'Escolta' },
  raid: { label: 'Incursão Tática / Raid', color: '#f87171', short: 'Raid' },
  diplomacy: { label: 'Missão Diplomática', color: '#c084fc', short: 'Diplomacia' },
  rescue: { label: 'Resgate de Emergência', color: '#f43f5e', short: 'Resgate' },
};

export const ORG_OUTPOST_SPECIALTY_META: Record<
  OrgOutpostSpecialty,
  {
    label: string;
    yieldLabel: string;
    baseYield: number;
    claimCostMaterials: number;
    claimCostCurrency: number;
    color: string;
  }
> = {
  food: {
    label: 'Produção de Alimentos',
    yieldLabel: 'Comida / dia',
    baseYield: 2,
    claimCostMaterials: 3,
    claimCostCurrency: 150,
    color: '#4ade80',
  },
  fuel: {
    label: 'Ponto de Combustível',
    yieldLabel: 'Combustível / dia',
    baseYield: 2,
    claimCostMaterials: 3,
    claimCostCurrency: 180,
    color: '#fb923c',
  },
  materials: {
    label: 'Oficina / Estoque de Peças',
    yieldLabel: 'Materiais / dia',
    baseYield: 2,
    claimCostMaterials: 2,
    claimCostCurrency: 150,
    color: '#a3e635',
  },
  meds: {
    label: 'Posto Médico / Farmácia',
    yieldLabel: 'Remédios / dia',
    baseYield: 1,
    claimCostMaterials: 3,
    claimCostCurrency: 220,
    color: '#f472b6',
  },
  intel: {
    label: 'Posto de Vigília & Intel',
    yieldLabel: '-Heat & +Defesa / dia',
    baseYield: 4,
    claimCostMaterials: 2,
    claimCostCurrency: 140,
    color: '#38bdf8',
  },
  income: {
    label: 'Ponto Comercial / Coleta',
    yieldLabel: 'Renda / dia',
    baseYield: 180,
    claimCostMaterials: 2,
    claimCostCurrency: 200,
    color: '#fbbf24',
  },
};

export const FACTION_TREATY_META: Record<
  FactionTreaty,
  { label: string; color: string; hint: string }
> = {
  none: {
    label: 'Sem Tratado',
    color: '#94a3b8',
    hint: 'Relações informais sem acordo assinado.',
  },
  non_aggression: {
    label: 'Não-Agressão',
    color: '#38bdf8',
    hint: 'Reduz risco de emboscada nas operações próximas.',
  },
  trade_pact: {
    label: 'Pacto Comercial',
    color: '#fbbf24',
    hint: 'Gera renda passiva diária e descontos em recursos.',
  },
  alliance: {
    label: 'Aliança Estratégica',
    color: '#4ade80',
    hint: '+15% sucesso em operações na região e reforço defensivo.',
  },
  war: {
    label: 'Guerra Aberta',
    color: '#f87171',
    hint: 'Confronto ativo: alto risco de retaliação e aumento de Heat.',
  },
};

const TIER_THRESHOLDS = [0, 100, 260, 480, 780, 1150, 1600, 2150, 2800, 3600];

export function computeOrgTierFromRenown(renown: number): {
  tier: number;
  nextThreshold: number;
  progressPct: number;
} {
  let tier = 1;
  for (let i = 0; i < TIER_THRESHOLDS.length; i++) {
    if (renown >= TIER_THRESHOLDS[i]) {
      tier = i + 1;
    }
  }
  const currentFloor = TIER_THRESHOLDS[tier - 1] ?? 0;
  const nextThreshold = TIER_THRESHOLDS[tier] ?? currentFloor + 1000;
  const span = Math.max(1, nextThreshold - currentFloor);
  const progressPct =
    tier >= 10
      ? 100
      : Math.max(0, Math.min(100, Math.round(((renown - currentFloor) / span) * 100)));
  return { tier, nextThreshold, progressPct };
}

export function getOrgMembers(npcs: NpcRecord[]): NpcRecord[] {
  return npcs.filter((n) => n.orgMember && n.status !== 'dead');
}

export function getMemberDuty(npc: NpcRecord): NonNullable<NpcRecord['orgDuty']> {
  if (npc.orgDuty === 'captured') return 'captured';
  if (npc.orgDuty === 'on_mission') return 'on_mission';
  if (npc.orgDuty === 'injured' || (npc.recoveryHoursLeft ?? 0) > 0) return 'injured';
  if (npc.inParty) return 'in_party';
  return 'available';
}

export interface DivisionSummary {
  byDivision: Record<
    OrgDivisionId,
    { members: NpcRecord[]; power: number; level: number }
  >;
  defenseBonus: number;
  dailyYieldSupplies: Partial<BaseSupplies>;
  dailyYieldCurrency: number;
  dailyHeatCooling: number;
  dailyFoodConsumption: number;
  dailyWagesTotal: number;
  healingRateHoursPerDay: number;
}

export function resolveOrgHierarchy(org: OrganizationState): OrgHierarchyConfig {
  const defaultStructure: OrgHierarchyStructure =
    org.archetype === 'militia' || org.archetype === 'mercenary'
      ? 'pyramidal'
      : org.archetype === 'community'
        ? 'council'
        : org.archetype === 'syndicate'
          ? 'cells'
          : org.archetype === 'guild'
            ? 'meritocracy'
            : 'feudal';
  return {
    structure: org.hierarchy?.structure ?? defaultStructure,
    rankTitles: org.hierarchy?.rankTitles ?? {},
    divisionLeaders: org.hierarchy?.divisionLeaders ?? {},
    allowAutoPromotion: org.hierarchy?.allowAutoPromotion ?? false,
  };
}

export function computeDivisionSummary(
  org: OrganizationState,
  npcs: NpcRecord[],
  factions: Campaign['codex']['factions'] = [],
): DivisionSummary {
  const members = getOrgMembers(npcs);
  const hierarchy = resolveOrgHierarchy(org);
  const byDivision: DivisionSummary['byDivision'] = {
    security: { members: [], power: 0, level: 0 },
    intel: { members: [], power: 0, level: 0 },
    logistics: { members: [], power: 0, level: 0 },
    medical: { members: [], power: 0, level: 0 },
    diplomacy: { members: [], power: 0, level: 0 },
    reserve: { members: [], power: 0, level: 0 },
  };

  for (const m of members) {
    const duty = getMemberDuty(m);
    const div: OrgDivisionId = m.orgDivision ?? 'reserve';
    byDivision[div].members.push(m);
    // Captured or injured members don't produce passive division power
    if (duty === 'captured' || duty === 'injured') continue;
    const meta = ORG_DIVISION_META[div];
    const attrs = m.attributes ?? { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 };
    const attrScore =
      Math.max(1, 2 + getAttributeModifier(attrs[meta.primaryAttr])) +
      Math.max(0, getAttributeModifier(attrs[meta.secondaryAttr]));
    const levelFactor = Math.max(1, Math.floor((m.level ?? 1) / 3) + 1);
    const activityMult = duty === 'on_mission' ? 0.5 : 1;
    const rankMult = ORG_RANK_META[m.orgRank ?? 'member']?.divisionMult ?? 1;
    const bondMult = computeBondRank(m) >= 3 ? 1.1 : 1;
    const leaderMult = hierarchy.divisionLeaders?.[div] === m.id ? 1.35 : 1;
    byDivision[div].power += Math.round(
      (attrScore + levelFactor) * activityMult * rankMult * bondMult * leaderMult,
    );
  }

  for (const key of Object.keys(byDivision) as OrgDivisionId[]) {
    byDivision[key].level =
      byDivision[key].power <= 0
        ? 0
        : Math.min(5, Math.max(1, Math.ceil(byDivision[key].power / 5)));
  }

  const militiaMult = org.archetype === 'militia' ? 2 : 1;
  const outpostDefense = org.outposts.reduce(
    (sum, o) => sum + (o.defenseBonus + o.garrisonNpcIds.length * 4) * militiaMult,
    0,
  );
  const hierarchyDefenseBonus =
    hierarchy.structure === 'pyramidal'
      ? 6
      : hierarchy.structure === 'feudal'
        ? 10
        : 0;
  const defenseBonus =
    byDivision.security.power * 2 +
    (org.archetype === 'militia' ? 12 : 0) +
    hierarchyDefenseBonus +
    outpostDefense;

  const dailyYieldSupplies: Partial<BaseSupplies> = {
    food: 0,
    fuel: 0,
    materials: 0,
    meds: 0,
    ammo: 0,
  };
  let dailyYieldCurrency = 0;
  let dailyHeatCooling =
    3 + byDivision.intel.level * 2 + (hierarchy.structure === 'cells' ? 3 : 0);

  if (byDivision.logistics.level > 0) {
    dailyYieldSupplies.materials =
      (dailyYieldSupplies.materials ?? 0) + byDivision.logistics.level;
    if (byDivision.logistics.level >= 2) {
      dailyYieldSupplies.fuel =
        (dailyYieldSupplies.fuel ?? 0) + Math.floor(byDivision.logistics.level / 2);
    }
  }
  if (byDivision.medical.level > 0) {
    dailyYieldSupplies.meds =
      (dailyYieldSupplies.meds ?? 0) + Math.max(1, Math.floor(byDivision.medical.level / 2));
  }
  if (byDivision.security.level >= 2) {
    dailyYieldSupplies.ammo =
      (dailyYieldSupplies.ammo ?? 0) + Math.floor(byDivision.security.level / 2);
  }
  if (byDivision.diplomacy.level > 0) {
    dailyYieldCurrency += byDivision.diplomacy.level * 95;
  }

  // Outposts passive yields (Feudal hierarchy boosts outpost yields +20%)
  const feudalOutpostMult = hierarchy.structure === 'feudal' ? 1.2 : 1;
  for (const op of org.outposts) {
    const garrisonBoost = 1 + op.garrisonNpcIds.length * 0.4;
    const yieldVal = Math.max(
      1,
      Math.round(op.dailyYield * garrisonBoost * feudalOutpostMult),
    );
    if (op.specialty === 'income') {
      dailyYieldCurrency += yieldVal;
    } else if (op.specialty === 'intel') {
      dailyHeatCooling += yieldVal;
    } else {
      const sKey = op.specialty as SupplyType;
      dailyYieldSupplies[sKey] = (dailyYieldSupplies[sKey] ?? 0) + yieldVal;
    }
  }

  // Trade pact passive income
  const tradePacts = factions.filter((f) => f.treaty === 'trade_pact').length;
  dailyYieldCurrency += tradePacts * 140;
  if (org.archetype === 'caravan') {
    dailyYieldCurrency = Math.round(dailyYieldCurrency * 1.2);
  }

  if (org.policies.conduct === 'merciful') {
    dailyHeatCooling += 2;
  }

  // Daily food consumption & wages (Council hierarchy lowers wage overhead -10%)
  const activeMouths = Math.max(1, members.filter((m) => getMemberDuty(m) !== 'captured').length);
  const rationMult =
    org.policies.rations === 'generous'
      ? 1.4
      : org.policies.rations === 'strict'
        ? 0.65
        : 1;
  const communityMult = org.archetype === 'community' ? 0.75 : 1;
  const dailyFoodConsumption = Math.max(
    1,
    Math.round(activeMouths * 0.6 * rationMult * communityMult),
  );
  const rawWages = members.reduce((sum, m) => {
    if (getMemberDuty(m) === 'captured') return sum;
    const baseWage = Math.max(0, m.dailyWage ?? 0);
    return sum + (computeBondRank(m) >= 3 ? Math.round(baseWage * 0.85) : baseWage);
  }, 0);
  const dailyWagesTotal =
    hierarchy.structure === 'council' ? Math.round(rawWages * 0.9) : rawWages;

  const healingRateHoursPerDay =
    12 +
    byDivision.medical.level * 8 +
    (org.archetype === 'community' ? 6 : 0);

  return {
    byDivision,
    defenseBonus,
    dailyYieldSupplies,
    dailyYieldCurrency,
    dailyHeatCooling,
    dailyFoodConsumption,
    dailyWagesTotal,
    healingRateHoursPerDay,
  };
}

export interface RosterChemistryReport {
  synergies: string[];
  tensions: string[];
  moraleModifier: number;
}

export function evaluateRosterChemistry(
  org: OrganizationState,
  npcs: NpcRecord[],
  lang: LanguageId = 'pt-BR',
): RosterChemistryReport {
  const members = getOrgMembers(npcs);
  const hierarchy = resolveOrgHierarchy(org);
  const synergies: string[] = [];
  const tensions: string[] = [];
  let moraleModifier = 0;

  if (members.length === 0) {
    return { synergies, tensions, moraleModifier };
  }

  const hasPartnerOrClose = members.filter(
    (m) =>
      m.relationship === 'partner' ||
      m.relationship === 'romance' ||
      m.relationship === 'close' ||
      (m.affinity ?? 0) >= 55,
  );
  if (hasPartnerOrClose.length >= 1) {
    const names = hasPartnerOrClose.map((m) => m.name).slice(0, 3).join(', ');
    synergies.push(
      pickLang(
        lang,
        `Núcleo Leal (${names}): eleva coesão da equipe (+4 Moral).`,
        `Loyal Core (${names}): boosts team cohesion (+4 Morale).`,
        `Noyau loyal (${names}) : renforce la cohésion (+4 Moral).`,
      ),
    );
    moraleModifier += 4;
  }

  if (hierarchy.structure === 'council') {
    synergies.push(
      pickLang(
        lang,
        'Conselho Colegiado: decisões partilhadas elevam coesão (+5 Moral).',
        'Collegial Council: shared decisions raise cohesion (+5 Morale).',
        'Conseil collégial : les décisions partagées renforcent la cohésion (+5 Moral).',
      ),
    );
    moraleModifier += 5;
  }

  const hasCommander = members.some((m) => m.orgRank === 'commander');
  const divLeaderCount = Object.values(hierarchy.divisionLeaders ?? {}).filter(Boolean).length;
  if (hasCommander || divLeaderCount >= 2) {
    synergies.push(
      pickLang(
        lang,
        'Cadeia de Comando Clara: oficiais e chefes de divisão organizam a rotina (+3 Moral).',
        'Clear Chain of Command: officers and division heads streamline operations (+3 Morale).',
        'Chaîne de commandement claire : officiers et chefs structurent la routine (+3 Moral).',
      ),
    );
    moraleModifier += 3;
  }

  const coveredDivs = new Set(
    members.map((m) => m.orgDivision ?? 'reserve').filter((d) => d !== 'reserve'),
  );
  if (coveredDivs.size >= 3) {
    synergies.push(
      pickLang(
        lang,
        `Operação Multidisciplinar (${coveredDivs.size} divisões ativas): sinergia logística (+3 Moral).`,
        `Multidisciplinary Ops (${coveredDivs.size} active divisions): logistical synergy (+3 Morale).`,
        `Opérations multidisciplinaires (${coveredDivs.size} divisions actives) : synergie logistique (+3 Moral).`,
      ),
    );
    moraleModifier += 3;
  }

  // Policy vs Personality/Traits friction (State of Decay 2 / RimWorld DNA)
  for (const m of members) {
    const profileText = `${m.personality ?? ''} ${(m.traits ?? []).join(' ')} ${(m.likes ?? []).join(' ')} ${(m.dislikes ?? []).join(' ')}`.toLowerCase();
    if (
      org.policies.conduct === 'ruthless' &&
      /(protetor|emp[aá]tic|just|bondos|honest|compass|leal|cuidado)/.test(profileText)
    ) {
      tensions.push(
        pickLang(
          lang,
          `${m.name} demonstra desconforto com a doutrina Implacável (-3 Moral).`,
          `${m.name} is uncomfortable with the Ruthless doctrine (-3 Morale).`,
          `${m.name} montre un malaise face à la doctrine Impitoyable (-3 Moral).`,
        ),
      );
      moraleModifier -= 3;
    }
    if (
      org.policies.rations === 'strict' &&
      (m.orgRank === 'hired_merc' || /(impuls|orgulh|gan[aâ]nc|exigente)/.test(profileText))
    ) {
      tensions.push(
        pickLang(
          lang,
          `${m.name} reclama das rações racionadas (-2 Moral).`,
          `${m.name} complains about strict rations (-2 Morale).`,
          `${m.name} se plaint des rations strictes (-2 Moral).`,
        ),
      );
      moraleModifier -= 2;
    }
    if (m.hiddenFlaw && getMemberDuty(m) !== 'captured') {
      tensions.push(
        pickLang(
          lang,
          `${m.name} — Atenção ao traço: ${m.hiddenFlaw}.`,
          `${m.name} — Watch trait: ${m.hiddenFlaw}.`,
          `${m.name} — Trait à surveiller : ${m.hiddenFlaw}.`,
        ),
      );
    }
  }

  if (org.heat >= 70) {
    tensions.push(
      pickLang(
        lang,
        `Notoriedade Crítica (Heat ${org.heat}%): facções rivais e autoridades estão fechando o cerco (-4 Moral).`,
        `Critical Heat (${org.heat}%): rival factions and authorities are closing in (-4 Morale).`,
        `Notoriété critique (Heat ${org.heat} %) : factions rivales et autorités resserrent l’étau (-4 Moral).`,
      ),
    );
    moraleModifier -= 4;
  }

  return {
    synergies: synergies.slice(0, 4),
    tensions: tensions.slice(0, 4),
    moraleModifier,
  };
}

const OP_DIFFICULTY_DC: Record<OrgOperationDifficulty, number> = {
  low: 10,
  medium: 13,
  high: 16,
  extreme: 19,
};

export interface OperationEstimate {
  dc: number;
  squadBonus: number;
  chancePct: number;
  ratingLabel: string;
  ratingColor: string;
  effectiveHours: number;
  effectiveTurns: number;
  notes: string[];
}

export function estimateOperationSuccess(
  op: OrgOperation,
  org: OrganizationState,
  squadNpcs: NpcRecord[],
  vehicle?: VehicleRecord | null,
  factions: Campaign['codex']['factions'] = [],
  lang: LanguageId = 'pt-BR',
): OperationEstimate {
  const dc = OP_DIFFICULTY_DC[op.difficulty] ?? 13;
  const hierarchy = resolveOrgHierarchy(org);
  const notes: string[] = [];

  if (squadNpcs.length === 0) {
    return {
      dc,
      squadBonus: 0,
      chancePct: 0,
      ratingLabel: pickLang(lang, 'Selecione um Esquadrão', 'Select a Squad', 'Sélectionner une escouade'),
      ratingColor: '#94a3b8',
      effectiveHours: op.durationHours,
      effectiveTurns: op.durationTurns,
      notes: [
        pickLang(
          lang,
          'Escolha de 1 a 3 membros disponíveis para calcular as chances.',
          'Pick 1 to 3 available members to calculate success odds.',
          'Choisissez 1 à 3 membres disponibles pour calculer les chances.',
        ),
      ],
    };
  }

  const targetAttrs: AttributeId[] =
    op.recommendedAttributes.length > 0 ? op.recommendedAttributes : ['wis', 'dex'];

  let totalAttrScore = 0;
  let highestRankBonus = 0;
  for (const m of squadNpcs) {
    const attrs = m.attributes ?? { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 };
    const bestMod = Math.max(
      ...targetAttrs.map((a) => getAttributeModifier(attrs[a])),
    );
    const levelBonus = Math.floor((m.level ?? 1) / 4);
    totalAttrScore += Math.max(0, bestMod + 1) + levelBonus;
    const rankBonus = ORG_RANK_META[m.orgRank ?? 'member']?.opBonus ?? 0;
    if (rankBonus > highestRankBonus) highestRankBonus = rankBonus;
  }

  // Teamwork bonus for 2-3 operatives
  const teamworkBonus = squadNpcs.length >= 3 ? 3 : squadNpcs.length === 2 ? 2 : 0;
  let squadBonus = totalAttrScore + teamworkBonus + highestRankBonus;
  if (highestRankBonus > 0) {
    notes.push(
      pickLang(
        lang,
        `+${highestRankBonus} Liderança de Patente no esquadrão`,
        `+${highestRankBonus} Squad Rank Leadership`,
        `+${highestRankBonus} Leadership de grade`,
      ),
    );
  }

  // Hierarchy structure bonus
  if (
    hierarchy.structure === 'pyramidal' &&
    (op.kind === 'raid' || op.kind === 'escort' || op.kind === 'contract')
  ) {
    squadBonus += 2;
    notes.push(pickLang(lang, '+2 Hierarquia Piramidal', '+2 Military Pyramid', '+2 Pyramide militaire'));
  } else if (hierarchy.structure === 'cells' && op.kind === 'recon') {
    squadBonus += 2;
    notes.push(pickLang(lang, '+2 Células Clandestinas', '+2 Clandestine Cells', '+2 Cellules secrètes'));
  } else if (hierarchy.structure === 'meritocracy') {
    squadBonus += 1;
    notes.push(pickLang(lang, '+1 Meritocracia Tática', '+1 Tactical Meritocracy', '+1 Méritocratie tactique'));
  }

  // Archetype synergy
  if (
    org.archetype === 'mercenary' &&
    (op.kind === 'contract' || op.kind === 'raid' || op.kind === 'escort')
  ) {
    squadBonus += 2;
    notes.push(pickLang(lang, '+2 Companhia Mercenária', '+2 Mercenary Company', '+2 Compagnie mercenaire'));
  } else if (org.archetype === 'syndicate' && op.kind === 'recon') {
    squadBonus += 2;
    notes.push(pickLang(lang, '+2 Rede Clandestina', '+2 Covert Syndicate', '+2 Réseau clandestin'));
  } else if (org.archetype === 'guild' && op.kind === 'scavenge') {
    squadBonus += 2;
    notes.push(pickLang(lang, '+2 Guilda de Exploração', '+2 Explorers Guild', '+2 Guilde d’exploration'));
  }

  // Conduct policy bonus
  if (org.policies.conduct === 'ruthless' && (op.kind === 'raid' || op.kind === 'contract')) {
    squadBonus += 2;
    notes.push(pickLang(lang, '+2 Doutrina Implacável', '+2 Ruthless Doctrine', '+2 Doctrine impitoyable'));
  }

  // Morale modifier
  if (org.morale >= 75) {
    squadBonus += 1;
    notes.push(pickLang(lang, '+1 Moral Alta', '+1 High Morale', '+1 Moral élevé'));
  } else if (org.morale <= 30) {
    squadBonus -= 2;
    notes.push(pickLang(lang, '-2 Moral Baixa', '-2 Low Morale', '-2 Moral bas'));
  }

  // Vehicle bonus (faster + safer extraction)
  let speedFactor = 1;
  if (vehicle) {
    if (vehicle.fuel >= 15 && vehicle.condition >= 25) {
      squadBonus += 1;
      speedFactor = org.archetype === 'caravan' ? 0.55 : 0.65;
      notes.push(
        pickLang(
          lang,
          `+1 & mais rápido (${vehicle.name})`,
          `+1 & faster (${vehicle.name})`,
          `+1 & plus rapide (${vehicle.name})`,
        ),
      );
    } else {
      notes.push(
        pickLang(
          lang,
          `⚠ ${vehicle.name} com pouco combustível/condição`,
          `⚠ ${vehicle.name} low fuel/condition`,
          `⚠ ${vehicle.name} faible carburant/état`,
        ),
      );
    }
  }

  // Alliance bonus
  const hasAlliance =
    op.targetFactionName &&
    factions.some(
      (f) =>
        f.name.toLowerCase() === op.targetFactionName?.toLowerCase() &&
        f.treaty === 'alliance',
    );
  if (hasAlliance) {
    squadBonus += 3;
    notes.push(pickLang(lang, '+3 Aliança na região', '+3 Regional Alliance', '+3 Alliance régionale'));
  }

  // Probability of rolling d20 + squadBonus >= dc
  const needed = dc - squadBonus;
  const rawProb = ((21 - needed) / 20) * 100;
  const chancePct = Math.max(10, Math.min(95, Math.round(rawProb)));

  const ratingLabel =
    chancePct >= 80
      ? pickLang(lang, 'Excelente', 'Excellent', 'Excellent')
      : chancePct >= 62
        ? pickLang(lang, 'Favorável', 'Favorable', 'Favorable')
        : chancePct >= 42
          ? pickLang(lang, 'Arriscado', 'Risky', 'Risqué')
          : pickLang(lang, 'Alto Risco', 'High Risk', 'Haut risque');
  const ratingColor =
    chancePct >= 80
      ? '#4ade80'
      : chancePct >= 62
        ? '#a3e635'
        : chancePct >= 42
          ? '#fbbf24'
          : '#f87171';

  return {
    dc,
    squadBonus,
    chancePct,
    ratingLabel,
    ratingColor,
    effectiveHours: Math.max(1, Math.round(op.durationHours * speedFactor)),
    effectiveTurns: Math.max(1, Math.round(op.durationTurns * speedFactor)),
    notes,
  };
}

export interface DeterministicOperationResolution {
  grade: OrgOperationOutcomeGrade;
  roll: number;
  total: number;
  dc: number;
  rollSummary: string;
  currencyDelta: number;
  supplyDeltas: Partial<BaseSupplies>;
  renownGain: number;
  moraleDelta: number;
  heatDelta: number;
  injuredNpcId?: string;
  injuryNote?: string;
  capturedNpcId?: string;
  rescuedNpcId?: string;
  spawnRescueOp?: OrgOperation;
}

export function resolveOperationDeterministically(
  op: OrgOperation,
  org: OrganizationState,
  squadNpcs: NpcRecord[],
  vehicle?: VehicleRecord | null,
  factions: Campaign['codex']['factions'] = [],
  lang: LanguageId = 'pt-BR',
): DeterministicOperationResolution {
  const est = estimateOperationSuccess(op, org, squadNpcs, vehicle, factions, lang);
  const roll = Math.floor(Math.random() * 20) + 1;
  const total = roll + est.squadBonus;

  let grade: OrgOperationOutcomeGrade;
  if (roll === 20 || total >= est.dc + 5) {
    grade = 'critical';
  } else if (roll !== 1 && total >= est.dc) {
    grade = 'success';
  } else if (roll !== 1 && total >= est.dc - 4) {
    grade = 'partial';
  } else {
    grade = 'disaster';
  }

  const mercPayMult =
    org.archetype === 'mercenary' && (op.kind === 'contract' || op.kind === 'escort')
      ? 1.25
      : 1;
  const guildRenownMult = org.archetype === 'guild' ? 1.3 : 1;
  const syndicateHeatMult = org.archetype === 'syndicate' ? 0.65 : 1;

  const rewardMult =
    grade === 'critical'
      ? 1.4
      : grade === 'success'
        ? 1
        : grade === 'partial'
          ? 0.55
          : 0;

  const currencyDelta = Math.round(
    (op.rewardCurrency ?? 0) * mercPayMult * rewardMult,
  );
  const supplyDeltas: Partial<BaseSupplies> = {};
  if (op.rewardSupplies && rewardMult > 0) {
    for (const [k, v] of Object.entries(op.rewardSupplies)) {
      if (typeof v === 'number' && v > 0) {
        supplyDeltas[k as SupplyType] = Math.max(1, Math.round(v * rewardMult));
      }
    }
  }

  const baseRenown = op.rewardRenown ?? 28;
  const renownGain =
    grade === 'disaster'
      ? 4
      : Math.round(baseRenown * guildRenownMult * (grade === 'critical' ? 1.4 : grade === 'success' ? 1 : 0.5));

  const moraleDelta =
    grade === 'critical' ? 8 : grade === 'success' ? 4 : grade === 'partial' ? -2 : -10;

  const rawHeat =
    grade === 'critical'
      ? Math.max(0, op.heatGain - 4)
      : grade === 'disaster'
        ? op.heatGain + 10
        : op.heatGain;
  const heatDelta =
    op.kind === 'recon' && (grade === 'critical' || grade === 'success')
      ? -Math.max(4, Math.abs(op.heatGain))
      : Math.round(rawHeat * syndicateHeatMult);

  let injuredNpcId: string | undefined;
  let injuryNote: string | undefined;
  let capturedNpcId: string | undefined;
  let spawnRescueOp: OrgOperation | undefined;

  if (squadNpcs.length > 0 && (grade === 'partial' || grade === 'disaster')) {
    const unlucky = squadNpcs[Math.floor(Math.random() * squadNpcs.length)];
    if (grade === 'partial' && (op.difficulty === 'high' || op.difficulty === 'extreme')) {
      injuredNpcId = unlucky.id;
      injuryNote = pickLang(
        lang,
        `Ferimento leve em ${op.targetLocationName}`,
        `Light wound at ${op.targetLocationName}`,
        `Blessure légère à ${op.targetLocationName}`,
      );
    } else if (grade === 'disaster') {
      if (op.kind !== 'rescue' && (op.difficulty === 'high' || op.difficulty === 'extreme')) {
        capturedNpcId = unlucky.id;
        spawnRescueOp = {
          id: `op_rescue_${Date.now()}`,
          title: pickLang(
            lang,
            `Resgate Urgente: ${unlucky.name}`,
            `Urgent Rescue: ${unlucky.name}`,
            `Sauvetage d’urgence : ${unlucky.name}`,
          ),
          kind: 'rescue',
          briefing: pickLang(
            lang,
            `${unlucky.name} foi interceptado(a) e mantido(a) refém em ${op.targetLocationName} após a falha da operação "${op.title}". Monte um esquadrão de extração ou assuma pessoalmente no chat!`,
            `${unlucky.name} was intercepted and held hostage at ${op.targetLocationName} after operation "${op.title}" failed. Send an extraction squad or handle it personally in chat!`,
            `${unlucky.name} a été intercepté(e) et retenu(e) en otage à ${op.targetLocationName} après l’échec de "${op.title}". Envoyez une escouade ou intervenez en personne !`,
          ),
          targetLocationName: op.targetLocationName,
          targetFactionName: op.targetFactionName,
          difficulty: 'high',
          recommendedAttributes: ['dex', 'str', 'wis'],
          durationHours: 3,
          durationTurns: 2,
          rewardSummary: pickLang(
            lang,
            `Liberta ${unlucky.name} · +45 Renome · +12 Moral`,
            `Frees ${unlucky.name} · +45 Renown · +12 Morale`,
            `Libère ${unlucky.name} · +45 Renom · +12 Moral`,
          ),
          rewardRenown: 45,
          heatGain: 12,
          status: 'available',
          captiveNpcId: unlucky.id,
        };
      } else {
        injuredNpcId = unlucky.id;
        injuryNote = pickLang(
          lang,
          `Ferimento moderado durante retirada de ${op.targetLocationName}`,
          `Moderate wound during extraction from ${op.targetLocationName}`,
          `Blessure modérée lors du repli depuis ${op.targetLocationName}`,
        );
      }
    }
  }

  const rescuedNpcId =
    op.kind === 'rescue' && (grade === 'critical' || grade === 'success' || grade === 'partial')
      ? op.captiveNpcId
      : undefined;

  const gradePt: Record<OrgOperationOutcomeGrade, string> = {
    critical: pickLang(lang, 'Sucesso Crítico', 'Critical Success', 'Succès critique'),
    success: pickLang(lang, 'Sucesso', 'Success', 'Succès'),
    partial: pickLang(lang, 'Sucesso Parcial', 'Partial Success', 'Succès partiel'),
    disaster: pickLang(lang, 'Falha Crítica', 'Critical Failure', 'Échec critique'),
  };

  return {
    grade,
    roll,
    total,
    dc: est.dc,
    rollSummary: `d20 (${roll}) + ${est.squadBonus} = ${total} vs DC ${est.dc} · ${gradePt[grade]}`,
    currencyDelta,
    supplyDeltas,
    renownGain,
    moraleDelta,
    heatDelta,
    injuredNpcId,
    injuryNote,
    capturedNpcId,
    rescuedNpcId,
    spawnRescueOp,
  };
}

export function advanceOrgOperations(
  org: OrganizationState,
  elapsedHours: number,
  elapsedTurns: number,
): { nextOrg: OrganizationState; newlyReadyTitles: string[] } {
  const newlyReadyTitles: string[] = [];
  let changed = false;

  const nextOps = org.operations.map((op) => {
    if (op.status !== 'active') return op;
    const nextHours = Math.max(0, (op.hoursRemaining ?? op.durationHours) - elapsedHours);
    const nextTurns = Math.max(0, (op.turnsRemaining ?? op.durationTurns) - elapsedTurns);
    changed = true;
    if (nextHours <= 0 || nextTurns <= 0) {
      newlyReadyTitles.push(op.title);
      return {
        ...op,
        hoursRemaining: 0,
        turnsRemaining: 0,
        status: 'ready_to_claim' as const,
      };
    }
    return {
      ...op,
      hoursRemaining: Number(nextHours.toFixed(1)),
      turnsRemaining: nextTurns,
    };
  });

  if (!changed) return { nextOrg: org, newlyReadyTitles };
  return {
    nextOrg: { ...org, operations: nextOps },
    newlyReadyTitles,
  };
}

export interface DailyUpkeepResult {
  nextOrg: OrganizationState;
  nextNpcs: NpcRecord[];
  nextSupplies: BaseSupplies;
  nextCurrencyAmount: number;
  summaryText: string;
  shortageWarning?: string;
}

export function processDailyOrgUpkeep(
  org: OrganizationState,
  npcs: NpcRecord[],
  supplies: BaseSupplies,
  currencyAmount: number,
  factions: Campaign['codex']['factions'],
  newDay: number,
  currentTurn: number,
  lang: LanguageId = 'pt-BR',
): DailyUpkeepResult {
  const summary = computeDivisionSummary(org, npcs, factions);
  const chemistry = evaluateRosterChemistry(org, npcs, lang);

  const nextSupplies: BaseSupplies = { ...supplies };
  for (const [k, v] of Object.entries(summary.dailyYieldSupplies)) {
    if (typeof v === 'number' && v > 0) {
      nextSupplies[k as SupplyType] = (nextSupplies[k as SupplyType] ?? 0) + v;
    }
  }

  let moraleDelta = 0;
  const warnings: string[] = [];

  // Rations policy moral effect
  if (org.policies.rations === 'generous') moraleDelta += 4;
  else if (org.policies.rations === 'strict') moraleDelta -= 5;

  // Consume Food
  if (nextSupplies.food >= summary.dailyFoodConsumption) {
    nextSupplies.food -= summary.dailyFoodConsumption;
    moraleDelta += 2;
  } else {
    nextSupplies.food = 0;
    moraleDelta -= 12;
    warnings.push(pickLang(lang, 'Faltou comida na base!', 'Out of food at base!', 'Pénurie de vivres à la base !'));
  }

  // Income vs Mercenary Wages
  let nextCurrencyAmount = currencyAmount + summary.dailyYieldCurrency;
  if (summary.dailyWagesTotal > 0) {
    if (nextCurrencyAmount >= summary.dailyWagesTotal) {
      nextCurrencyAmount -= summary.dailyWagesTotal;
    } else {
      nextCurrencyAmount = 0;
      moraleDelta -= 15;
      warnings.push(pickLang(lang, 'Salário de mercenários atrasado!', 'Mercenary wages overdue!', 'Solde des mercenaires en retard !'));
    }
  }

  // Chemistry nudge (clamped gently per day)
  moraleDelta += Math.max(-5, Math.min(5, Math.round(chemistry.moraleModifier / 2)));

  // Heal injured org members using infirmary rate
  const healedNames: string[] = [];
  const nextNpcs = npcs.map((n) => {
    if (!n.orgMember || getMemberDuty(n) !== 'injured') return n;
    const rem = Math.max(0, (n.recoveryHoursLeft ?? 12) - summary.healingRateHoursPerDay);
    if (rem <= 0) {
      healedNames.push(n.name);
      return {
        ...n,
        orgDuty: n.inParty ? ('in_party' as const) : ('available' as const),
        recoveryHoursLeft: 0,
        injuryNote: undefined,
        vigor: n.maxVigor ?? 100,
      };
    }
    return {
      ...n,
      recoveryHoursLeft: rem,
    };
  });

  const nextMorale = Math.max(0, Math.min(100, org.morale + moraleDelta));
  const nextHeat = Math.max(0, Math.min(100, org.heat - summary.dailyHeatCooling));

  const parts: string[] = [
    pickLang(
      lang,
      `Dia ${newDay}: -${summary.dailyFoodConsumption} Comida`,
      `Day ${newDay}: -${summary.dailyFoodConsumption} Food`,
      `Jour ${newDay} : -${summary.dailyFoodConsumption} Vivres`,
    ),
  ];
  if (summary.dailyWagesTotal > 0) {
    parts.push(
      pickLang(
        lang,
        `-${summary.dailyWagesTotal} salários`,
        `-${summary.dailyWagesTotal} wages`,
        `-${summary.dailyWagesTotal} soldes`,
      ),
    );
  }
  if (summary.dailyYieldCurrency > 0) {
    parts.push(
      pickLang(
        lang,
        `+${summary.dailyYieldCurrency} renda`,
        `+${summary.dailyYieldCurrency} income`,
        `+${summary.dailyYieldCurrency} revenu`,
      ),
    );
  }
  if (healedNames.length > 0) {
    parts.push(
      pickLang(
        lang,
        `Recuperados: ${healedNames.join(', ')}`,
        `Recovered: ${healedNames.join(', ')}`,
        `Rétablis : ${healedNames.join(', ')}`,
      ),
    );
  }
  if (warnings.length > 0) parts.push(`⚠ ${warnings.join(' ')}`);

  const summaryText = parts.join(' · ');

  const nextOrg: OrganizationState = {
    ...org,
    morale: nextMorale,
    heat: nextHeat,
    lastUpkeepDay: newDay,
    historyLog: [
      {
        id: `org_upkeep_${Date.now()}`,
        day: newDay,
        turn: currentTurn,
        kind: 'upkeep' as const,
        text: summaryText,
      },
      ...org.historyLog,
    ].slice(0, 24),
  };

  return {
    nextOrg,
    nextNpcs,
    nextSupplies,
    nextCurrencyAmount,
    summaryText,
    shortageWarning: warnings.length > 0 ? warnings.join(' ') : undefined,
  };
}

export function createStarterOperationsForCampaign(
  campaign: Campaign,
  lang: LanguageId = 'pt-BR',
): OrgOperation[] {
  const loc = campaign.currentLocation || pickLang(lang, 'Setor Central', 'Central Sector', 'Secteur central');
  const altLoc =
    campaign.codex.locations.find(
      (l) => l.name.toLowerCase() !== loc.toLowerCase(),
    )?.name ?? pickLang(lang, 'Distrito Comercial', 'Commercial District', 'Quartier commercial');
  const faction = campaign.codex.factions[0]?.name;
  const now = Date.now();
  const theme = campaign.world.primaryTheme;

  const isFantasy = theme === 'fantasy';

  return [
    {
      id: `op_seed_1_${now}`,
      title: isFantasy
        ? pickLang(lang, `Expedição de Abastecimento em ${altLoc}`, `Supply Expedition in ${altLoc}`, `Expédition de ravitaillement à ${altLoc}`)
        : pickLang(lang, `Varredura Logística em ${altLoc}`, `Logistics Sweep in ${altLoc}`, `Ratissage logistique à ${altLoc}`),
      kind: 'scavenge',
      briefing: isFantasy
        ? pickLang(
            lang,
            `Enviar um esquadrão discreto para coletar provisões, ervas e materiais úteis nos arredores de ${altLoc}.`,
            `Send a discreet squad to gather provisions, herbs, and useful materials around ${altLoc}.`,
            `Envoyer une escouade discrète collecter vivres, herbes et matériaux autour de ${altLoc}.`,
          )
        : pickLang(
            lang,
            `Despachar equipe rápida para comprar/recuperar suprimentos, peças e combustível em ${altLoc} sem chamar atenção.`,
            `Dispatch a fast team to buy/recover supplies, parts, and fuel in ${altLoc} without drawing attention.`,
            `Envoyer une équipe rapide acheter/récupérer vivres, pièces et carburant à ${altLoc} sans attirer l’attention.`,
          ),
      targetLocationName: altLoc,
      difficulty: 'low',
      recommendedAttributes: ['wis', 'dex'],
      durationHours: 3,
      durationTurns: 2,
      rewardSummary: pickLang(
        lang,
        '+3 Materiais · +2 Comida · +20 Renome',
        '+3 Materials · +2 Food · +20 Renown',
        '+3 Matériaux · +2 Vivres · +20 Renom',
      ),
      rewardSupplies: { materials: 3, food: 2 },
      rewardRenown: 20,
      heatGain: 4,
      status: 'available',
    },
    {
      id: `op_seed_2_${now}`,
      title: isFantasy
        ? pickLang(lang, `Escolta de Caravana pela Rota de ${loc}`, `Caravan Escort along ${loc} Road`, `Escorte de caravane sur la route de ${loc}`)
        : pickLang(lang, `Contrato de Segurança Privada em ${altLoc}`, `Private Security Contract in ${altLoc}`, `Contrat de sécurité privée à ${altLoc}`),
      kind: 'contract',
      briefing: isFantasy
        ? pickLang(
            lang,
            `Mercadores locais oferecem boa paga em moedas por proteção armada contra saqueadores na estrada.`,
            `Local merchants offer solid coin for armed protection against highway raiders.`,
            `Les marchands locaux offrent une bonne paie contre une protection armée sur la route.`,
          )
        : pickLang(
            lang,
            `Um contato local precisa de escolta discreta e transporte seguro entre ${loc} e ${altLoc}. Bom pagamento garantido.`,
            `A local contact needs discreet escort and safe transport between ${loc} and ${altLoc}. Good pay guaranteed.`,
            `Un contact local a besoin d’une escorte discrète entre ${loc} et ${altLoc}. Bonne paie garantie.`,
          ),
      targetLocationName: altLoc,
      targetFactionName: faction,
      difficulty: 'medium',
      recommendedAttributes: ['str', 'con', 'wis'],
      durationHours: 5,
      durationTurns: 3,
      rewardSummary: pickLang(
        lang,
        '+450 recursos · +1 Munição · +35 Renome',
        '+450 currency · +1 Ammo · +35 Renown',
        '+450 fonds · +1 Munitions · +35 Renom',
      ),
      rewardCurrency: 450,
      rewardSupplies: { ammo: 1 },
      rewardRenown: 35,
      heatGain: 10,
      status: 'available',
    },
    {
      id: `op_seed_3_${now}`,
      title: faction
        ? pickLang(lang, `Reconhecimento & Inteligência sobre ${faction}`, `Recon & Intel on ${faction}`, `Reconnaissance & Renseignement sur ${faction}`)
        : pickLang(lang, `Mapeamento Silencioso de Rotas em ${loc}`, `Silent Route Mapping in ${loc}`, `Cartographie silencieuse des routes à ${loc}`),
      kind: 'recon',
      briefing: faction
        ? pickLang(
            lang,
            `Observar movimentações e contatos ligados a ${faction}, reduzindo a pressão sobre nossa base e coletando informações.`,
            `Observe movements and contacts tied to ${faction}, easing pressure on our base and gathering intel.`,
            `Observer les mouvements et contacts liés à ${faction} pour réduire la pression sur notre base.`,
          )
        : pickLang(
            lang,
            `Monitorar rádios, rotas secundárias e movimentos suspeitos na região para baixar nossa Notoriedade (Heat).`,
            `Monitor radios, side roads, and suspicious activity in the region to lower our Heat.`,
            `Surveiller les fréquences, routes secondaires et mouvements suspects pour réduire notre Notoriété (Heat).`,
          ),
      targetLocationName: loc,
      targetFactionName: faction,
      difficulty: 'medium',
      recommendedAttributes: ['int', 'dex', 'wis'],
      durationHours: 4,
      durationTurns: 2,
      rewardSummary: pickLang(
        lang,
        '-12 Heat · +25 Renome · +Inteligência',
        '-12 Heat · +25 Renown · +Intel',
        '-12 Heat · +25 Renom · +Renseignement',
      ),
      rewardRenown: 25,
      heatGain: 12,
      status: 'available',
    },
  ];
}

export function createStarterRecruitsForCampaign(
  campaign: Campaign,
  lang: LanguageId = 'pt-BR',
): OrgRecruitCandidate[] {
  const theme = campaign.world.primaryTheme;
  const now = Date.now();

  if (theme === 'fantasy') {
    return [
      {
        id: `rec_1_${now}`,
        name: pickLang(lang, 'Garrick Ferro-Frio', 'Garrick Coldiron', 'Garrick Fer-Froid'),
        role: pickLang(lang, 'Veterano de Escudo', 'Shield Veteran', 'Vétéran au bouclier'),
        age: 34,
        height: pickLang(lang, '1,86 m', '6ft 1in', '1,86 m'),
        personality: pickLang(lang, 'Pragmático, disciplinado e leal a quem paga em dia.', 'Pragmatic, disciplined, and loyal to those who pay on time.', 'Pragmatique, discipliné et loyal envers qui paie à temps.'),
        pitch: pickLang(lang, 'Servi dez anos em companhias livres. Segure minha paga e nenhum saqueador cruza seu portão.', 'Served ten years in free companies. Keep my pay steady and no raider crosses your gate.', 'Dix ans dans les compagnies franches. Assurez ma solde et aucun pillard ne passera votre porte.'),
        recommendedDivision: 'security',
        attributes: { str: 15, dex: 11, con: 14, int: 10, wis: 11, cha: 9 },
        skills: [
          pickLang(lang, 'Espada & Escudo', 'Sword & Shield', 'Épée & Bouclier'),
          pickLang(lang, 'Vigilância', 'Watchfulness', 'Vigilance'),
          pickLang(lang, 'Tática de Formação', 'Formation Tactics', 'Tactique de formation'),
        ],
        traits: [pickLang(lang, 'Veterano', 'Veteran', 'Vétéran'), pickLang(lang, 'Disciplinado', 'Disciplined', 'Discipliné')],
        visibleFlaw: pickLang(lang, 'Exige pagamento pontual (odeia atrasos)', 'Demands punctual pay (hates late wages)', 'Exige une paie ponctuelle (déteste les retards)'),
        hireCost: 260,
        dailyWage: 35,
      },
      {
        id: `rec_2_${now}`,
        name: pickLang(lang, 'Lyra das Ervas', 'Lyra of the Herbs', 'Lyra des Herbes'),
        role: pickLang(lang, 'Boticária & Cirurgiã de Campo', 'Apothecary & Field Surgeon', 'Apothicaire & Chirurgienne'),
        age: 27,
        height: pickLang(lang, '1,66 m', '5ft 5in', '1,66 m'),
        personality: pickLang(lang, 'Calma sob pressão, empática e meticulosa.', 'Calm under pressure, empathetic, and meticulous.', 'Calme sous pression, empathique et méticuleuse.'),
        pitch: pickLang(lang, 'Mantenho seus feridos de pé e preparo tônicos com metade dos insumos usuais.', 'I keep your wounded standing and brew tonics with half the usual herbs.', 'Je maintiens vos blessés debout et prépare des toniques avec moitié moins d’ingrédients.'),
        recommendedDivision: 'medical',
        attributes: { str: 9, dex: 12, con: 11, int: 14, wis: 15, cha: 12 },
        skills: [
          pickLang(lang, 'Medicina de Campo', 'Field Medicine', 'Médecine de terrain'),
          pickLang(lang, 'Alquimia', 'Alchemy', 'Alchimie'),
          pickLang(lang, 'Percepção', 'Perception', 'Perception'),
        ],
        traits: [pickLang(lang, 'Empática', 'Empathetic', 'Empathique'), pickLang(lang, 'Mãos Firmes', 'Steady Hands', 'Mains sûres')],
        visibleFlaw: pickLang(lang, 'Recusa missões de crueldade gratuita', 'Refuses wanton cruelty missions', 'Refuse les missions de cruauté gratuite'),
        hireCost: 220,
        dailyWage: 25,
      },
      {
        id: `rec_3_${now}`,
        name: 'Vesper',
        role: pickLang(lang, 'Batedor & Arrombador', 'Scout & Lockpick', 'Éclaireur & Crocheteur'),
        age: 24,
        height: pickLang(lang, '1,73 m', '5ft 8in', '1,73 m'),
        personality: pickLang(lang, 'Irônico, observador e rápido para desaparecer.', 'Ironic, observant, and quick to vanish.', 'Ironique, observateur et prompt à disparaître.'),
        pitch: pickLang(lang, 'Sei entrar onde ninguém entra e sair antes que acendam as tochas.', 'I slip in where no one else can and vanish before they light the torches.', 'J’entre là où nul n’entre et je sors avant qu’ils n’allument les torches.'),
        recommendedDivision: 'intel',
        attributes: { str: 10, dex: 15, con: 11, int: 13, wis: 13, cha: 11 },
        skills: [
          pickLang(lang, 'Furtividade', 'Stealth', 'Discrétion'),
          pickLang(lang, 'Arrombamento', 'Lockpicking', 'Crochetage'),
          pickLang(lang, 'Reconhecimento', 'Recon', 'Reconnaissance'),
        ],
        traits: [pickLang(lang, 'Silencioso', 'Silent', 'Silencieux'), pickLang(lang, 'Olho Clínico', 'Keen Eye', 'Œil avisé')],
        visibleFlaw: pickLang(lang, 'Desconfia de autoridade rígida', 'Distrusts rigid authority', 'Se méfie de l’autorité rigide'),
        hireCost: 240,
        dailyWage: 30,
      },
    ];
  }

  return [
    {
      id: `rec_1_${now}`,
      name: 'Hector Alvarez',
      role: pickLang(lang, 'Mecânico Pesado & Logística', 'Heavy Mechanic & Logistics', 'Mécanicien lourd & Logistique'),
      age: 38,
      height: pickLang(lang, '1,79 m', '5ft 10in', '1,79 m'),
      personality: pickLang(lang, 'Direto, confiável e obcecado por motores e geradores.', 'Blunt, reliable, and obsessed with engines and generators.', 'Direct, fiable et obsédé par les moteurs et générateurs.'),
      pitch: pickLang(lang, 'Se tiver oficina e ferramentas, mantenho sua frota rodando e transformo sucata em blindagem.', 'Give me a workshop and tools and I keep your fleet running and turn scrap into armor.', 'Donnez-moi un atelier et je garde votre flotte en marche en transformant la ferraille en blindage.'),
      recommendedDivision: 'logistics',
      attributes: { str: 13, dex: 13, con: 13, int: 15, wis: 11, cha: 10 },
      skills: [
        pickLang(lang, 'Mecânica Diesel', 'Diesel Mechanics', 'Mécanique diesel'),
        pickLang(lang, 'Serralheria', 'Metalworking', 'Serrurerie'),
        pickLang(lang, 'Elétrica de Base', 'Base Electrical', 'Électricité de base'),
      ],
      traits: [pickLang(lang, 'Engenhoso', 'Resourceful', 'Ingénieux'), pickLang(lang, 'Firme', 'Steady', 'Solide')],
      visibleFlaw: pickLang(lang, 'Fica irritado quando desperdiçam combustível', 'Gets irritable when fuel is wasted', 'S’agace quand on gaspille du carburant'),
      hireCost: 320,
      dailyWage: 40,
    },
    {
      id: `rec_2_${now}`,
      name: pickLang(lang, 'Dra. Camila Duarte', 'Dr. Camila Duarte', 'Dre Camila Duarte'),
      role: pickLang(lang, 'Paramédica de Trauma', 'Trauma Paramedic', 'Médecin urgentiste'),
      age: 31,
      height: pickLang(lang, '1,68 m', '5ft 6in', '1,68 m'),
      personality: pickLang(lang, 'Empática, serena e incansável em emergências.', 'Empathetic, calm, and tireless in emergencies.', 'Empathique, sereine et infatigable en urgence.'),
      pitch: pickLang(lang, 'Trabalhei sete anos em pronto-socorro. Se alguém voltar baleado ou ferido, eu salvo.', 'Seven years in the ER. If someone comes back shot or wounded, I save them.', 'Sept ans aux urgences. Si quelqu’un revient blessé ou touché par balle, je le sauve.'),
      recommendedDivision: 'medical',
      attributes: { str: 9, dex: 12, con: 12, int: 14, wis: 15, cha: 13 },
      skills: [
        pickLang(lang, 'Traumatologia', 'Trauma Care', 'Traumatologie'),
        pickLang(lang, 'Triagem', 'Triage', 'Triage'),
        pickLang(lang, 'Farmacologia', 'Pharmacology', 'Pharmacologie'),
      ],
      traits: [pickLang(lang, 'Protetora', 'Protective', 'Protectrice'), pickLang(lang, 'Sangue-Frio', 'Cool-Headed', 'Sang-froid')],
      visibleFlaw: pickLang(lang, 'Desaprova doutrina Implacável', 'Disapproves of Ruthless doctrine', 'Désapprouve la doctrine impitoyable'),
      hireCost: 280,
      dailyWage: 35,
    },
    {
      id: `rec_3_${now}`,
      name: 'Dante "Ghost" Mercer',
      role: pickLang(lang, 'Ex-Fuzileiro / Segurança Privada', 'Ex-Marine / Private Security', 'Ex-Marine / Sécurité privée'),
      age: 35,
      height: pickLang(lang, '1,88 m', '6ft 2in', '1,88 m'),
      personality: pickLang(lang, 'Frio, profissional e focado em perímetro e extração.', 'Cold, professional, and focused on perimeter & extraction.', 'Froid, professionnel et axé sur le périmètre et l’extraction.'),
      pitch: pickLang(lang, 'Faço escolta, treino sua guarda e lidero operações de risco — contrato claro, sem drama.', 'I run escorts, drill your guard, and lead high-risk ops — clear contract, no drama.', 'J’assure les escortes, j’entraîne vos gardes et je mène les opérations à risque — contrat clair, sans drame.'),
      recommendedDivision: 'security',
      attributes: { str: 15, dex: 14, con: 14, int: 11, wis: 12, cha: 9 },
      skills: [
        pickLang(lang, 'Tática Urbana', 'Urban Tactics', 'Tactique urbaine'),
        pickLang(lang, 'Armas Longas', 'Long Arms', 'Armes longues'),
        pickLang(lang, 'Contra-Emboscada', 'Counter-Ambush', 'Contre-embuscade'),
      ],
      traits: [pickLang(lang, 'Veterano', 'Veteran', 'Vétéran'), pickLang(lang, 'Disciplinado', 'Disciplined', 'Discipliné')],
      visibleFlaw: pickLang(lang, 'Cobra salário alto e sai se atrasar', 'Charges high pay and walks if overdue', 'Demande un gros salaire et part si en retard'),
      hireCost: 420,
      dailyWage: 65,
    },
  ];
}
