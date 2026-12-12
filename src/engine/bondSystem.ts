import type {
  AttributeId,
  BondRank,
  CampInteractionKind,
  CompanionPersonalArc,
  LanguageId,
  NpcPeerRelation,
  NpcRecord,
  RomanceStatus,
  WorldThemeId,
} from '../types/game';
import { pickLang } from '../i18n/pure.js';

export const BOND_RANK_META: Record<
  BondRank,
  {
    rank: BondRank;
    title: string;
    minAffinity: number;
    requiresArcComplete?: boolean;
    color: string;
    bg: string;
    perkTitle: string;
    perkSummary: string;
  }
> = {
  1: {
    rank: 1,
    title: 'Conhecido',
    minAffinity: -100,
    color: '#94a3b8',
    bg: 'rgba(148, 163, 184, 0.14)',
    perkTitle: 'Auxílio de Cena',
    perkSummary: 'Concede Vantagem (2×d20) no atributo de especialidade fora de combate.',
  },
  2: {
    rank: 2,
    title: 'Aliado Confiável',
    minAffinity: 25,
    color: '#4ade80',
    bg: 'rgba(74, 222, 128, 0.14)',
    perkTitle: 'Intervenção Tática',
    perkSummary: '+1 em Salvaguardas perto do aliado (até +2) + libera Segredo do Arco Pessoal.',
  },
  3: {
    rank: 3,
    title: 'Confidente',
    minAffinity: 50,
    color: '#38bdf8',
    bg: 'rgba(56, 189, 248, 0.14)',
    perkTitle: 'Passiva Exclusiva & Lealdade',
    perkSummary: 'Desbloqueia Passiva Tática única do companheiro e reduz salário da Org em 15%.',
  },
  4: {
    rank: 4,
    title: 'Elo Inquebrável',
    minAffinity: 75,
    requiresArcComplete: true,
    color: '#c084fc',
    bg: 'rgba(192, 132, 252, 0.16)',
    perkTitle: 'Bond Combo +1d8 & Inspiração',
    perkSummary: '+1d8 dano no Golpe Combinado, +25% Sinergia na Arena e +1 Inspiração no Descanso Longo.',
  },
  5: {
    rank: 5,
    title: 'Alma / Juramento',
    minAffinity: 95,
    requiresArcComplete: true,
    color: '#fbbf24',
    bg: 'rgba(251, 191, 36, 0.18)',
    perkTitle: 'Escudo de Sacrifício (1×/Descanso)',
    perkSummary: 'Se você cair a 0 PV em combate, intercepta o golpe mantendo 1 PV + PV Temporários.',
  },
};

export const ROMANCE_STATUS_META: Record<
  RomanceStatus,
  { label: string; color: string; bg: string; hint: string }
> = {
  none: {
    label: 'Amizade / Sem Romance',
    color: 'var(--text-secondary)',
    bg: 'var(--bg-surface)',
    hint: 'Vínculo puramente platônico ou camaradagem tática.',
  },
  flirt: {
    label: 'Flerte & Tensão',
    color: '#f472b6',
    bg: 'rgba(244, 114, 182, 0.14)',
    hint: 'Interesse mútuo sutil — escolha quando avançar na fogueira.',
  },
  dating: {
    label: 'Envolvidos ♥',
    color: '#fb7185',
    bg: 'rgba(251, 113, 133, 0.16)',
    hint: 'Relação romântica ativa sem compromisso fechado ainda.',
  },
  exclusive: {
    label: 'Parceiro Exclusivo ♥♥',
    color: '#fbbf24',
    bg: 'rgba(251, 191, 36, 0.18)',
    hint: 'Juramento exclusivo: facilita Rank 5 e gera reações intensas de proteção.',
  },
  open: {
    label: 'Relação Aberta ♥',
    color: '#c084fc',
    bg: 'rgba(192, 132, 252, 0.16)',
    hint: 'Vínculo afetivo livre sem ciúmes por outros romances.',
  },
  broken: {
    label: 'Vínculo Rompido',
    color: '#f87171',
    bg: 'rgba(248, 113, 113, 0.14)',
    hint: 'Rompimento afetivo; requer reconstrução de confiança.',
  },
};

export const CAMP_INTERACTION_META: Record<
  CampInteractionKind,
  { label: string; short: string; color: string; hint: string }
> = {
  campfire_talk: {
    label: 'Conversa de Fogueira',
    short: 'Fogueira',
    color: '#fb923c',
    hint: '+6 Afinidade · revela segredos e avança o Ato I do Arco Pessoal.',
  },
  spar_train: {
    label: 'Treino em Dupla',
    short: 'Treino (+XP)',
    color: '#38bdf8',
    hint: '+120 XP para o companheiro e +5 Afinidade tática.',
  },
  resolve_tension: {
    label: 'Resolver Tensão',
    short: 'Conciliar',
    color: '#4ade80',
    hint: '+10 Afinidade · limpa atritos após decisões desaprovadas.',
  },
  loyalty_request: {
    label: 'Aceitar Pedido Pessoal',
    short: 'Missão Pessoal',
    color: '#c084fc',
    hint: 'Ativa a Missão de Lealdade (Ato II) diretamente no Diário.',
  },
  romance_advance: {
    label: 'Momento Romântico ♥',
    short: 'Romance ♥',
    color: '#f472b6',
    hint: 'Cena íntima de fogueira que evolui o status romântico e +8 Afinidade.',
  },
};

export function inferEffectiveRomanceStatus(npc: NpcRecord): RomanceStatus {
  if (npc.romanceStatus) return npc.romanceStatus;
  if (npc.relationship === 'partner') return 'exclusive';
  if (npc.relationship === 'romance') return 'dating';
  return 'none';
}

export function computeBondRank(npc: NpcRecord): BondRank {
  if (npc.stance === 'hostile' || npc.relationship === 'enemy') return 1;
  const affinity = npc.affinity ?? 0;
  const arcDone = npc.personalArc?.stage === 'completed';
  const rom = inferEffectiveRomanceStatus(npc);

  if (
    arcDone &&
    (affinity >= 95 || (affinity >= 80 && (rom === 'exclusive' || rom === 'open')))
  ) {
    return 5;
  }
  if ((arcDone && affinity >= 75) || affinity >= 88) {
    return 4;
  }
  if (affinity >= 50) return 3;
  if (affinity >= 25) return 2;
  return 1;
}

export function getNextBondRankInfo(
  npc: NpcRecord,
  lang: LanguageId = 'pt-BR',
): {
  currentRank: BondRank;
  nextRank: BondRank | null;
  progressPct: number;
  blockerHint: string | null;
} {
  const currentRank = computeBondRank(npc);
  if (currentRank >= 5) {
    return { currentRank: 5, nextRank: null, progressPct: 100, blockerHint: null };
  }
  const nextRank = (currentRank + 1) as BondRank;
  const curFloor = BOND_RANK_META[currentRank].minAffinity < 0 ? 0 : BOND_RANK_META[currentRank].minAffinity;
  const targetAff = BOND_RANK_META[nextRank].minAffinity;
  const affinity = Math.max(0, npc.affinity ?? 0);
  const progressPct = Math.max(
    0,
    Math.min(100, Math.round(((affinity - curFloor) / Math.max(1, targetAff - curFloor)) * 100)),
  );
  const arcDone = npc.personalArc?.stage === 'completed';
  let blockerHint: string | null = null;
  if (BOND_RANK_META[nextRank].requiresArcComplete && !arcDone && affinity >= targetAff) {
    blockerHint = pickLang(
      lang,
      `Conclua a Missão de Lealdade para desbloquear o Rank ${nextRank}!`,
      `Complete the Loyalty Quest to unlock Rank ${nextRank}!`,
      `Terminez la quête de loyauté pour débloquer le rang ${nextRank} !`,
    );
  }
  return { currentRank, nextRank, progressPct, blockerHint };
}

export function resolveBondPassive(
  npc: NpcRecord,
  lang: LanguageId = 'pt-BR',
): {
  name: string;
  description: string;
} {
  if (npc.bondPassiveLabel?.trim()) {
    return {
      name: npc.bondPassiveLabel.trim(),
      description: pickLang(
        lang,
        'Passiva pessoal desbloqueada no Rank 3 (Confidente).',
        'Personal passive unlocked at Rank 3 (Confidant).',
        'Passif personnel débloqué au Rang 3 (Confident).',
      ),
    };
  }
  const attr: AttributeId = npc.assistAttribute ?? 'wis';
  switch (attr) {
    case 'str':
      return {
        name: pickLang(lang, 'Vanguarda Protetora', 'Protective Vanguard', 'Avant-garde protectrice'),
        description: pickLang(
          lang,
          '+2 de dano físico nos ataques coordenados e interceptação tática.',
          '+2 physical damage on coordinated attacks and tactical interception.',
          '+2 dégâts physiques sur les attaques coordonnées et interception tactique.',
        ),
      };
    case 'dex':
      return {
        name: pickLang(lang, 'Sombra Sincronizada', 'Synchronized Shadow', 'Ombre synchronisée'),
        description: pickLang(
          lang,
          '+2 de Iniciativa para o protagonista enquanto estiver no grupo ativo.',
          '+2 Initiative for the protagonist while in the active party.',
          '+2 Initiative pour le protagoniste tant qu’il est dans le groupe actif.',
        ),
      };
    case 'con':
      return {
        name: pickLang(lang, 'Muralha Leal', 'Loyal Bulwark', 'Rempart loyal'),
        description: pickLang(
          lang,
          'Concede +4 PV Temporários ao grupo após Descansos Curtos.',
          'Grants +4 Temporary HP to the party after Short Rests.',
          'Confère +4 PV temporaires au groupe après les repos courts.',
        ),
      };
    case 'int':
      return {
        name: pickLang(lang, 'Olhar Analítico', 'Analytical Gaze', 'Regard analytique'),
        description: pickLang(
          lang,
          '+1 em testes de Investigação/Arcanismo e fraquezas reveladas.',
          '+1 on Investigation/Arcana checks and revealed weaknesses.',
          '+1 aux tests d’Investigation/Arcanes et faiblesses révélées.',
        ),
      };
    case 'cha':
      return {
        name: pickLang(lang, 'Presença Inspiradora', 'Inspiring Presence', 'Présence inspirante'),
        description: pickLang(
          lang,
          '+1 em persuasão/duelos sociais e −15% custos diplomáticos.',
          '+1 in persuasion/social duels and −15% diplomatic costs.',
          '+1 en persuasion/duels sociaux et −15 % sur les coûts diplomatiques.',
        ),
      };
    case 'wis':
    default:
      return {
        name: pickLang(lang, 'Sentinela Vigilante', 'Vigilant Sentinel', 'Sentinelle vigilante'),
        description: pickLang(
          lang,
          '+2 em Percepção Passiva contra emboscadas e eventos hostis.',
          '+2 Passive Perception against ambushes and hostile events.',
          '+2 en Perception passive contre les embuscades et événements hostiles.',
        ),
      };
  }
}

export function resolveCompanionPersonalArc(
  npc: NpcRecord,
  theme: WorldThemeId = 'fantasy',
  lang: LanguageId = 'pt-BR',
): CompanionPersonalArc {
  if (npc.personalArc) return npc.personalArc;
  const firstName = npc.name.split(/\s+/)[0] || npc.name;
  const role = npc.role || pickLang(lang, 'Aliado', 'Ally', 'Allié');
  const loc = npc.lastSeenLocation || pickLang(lang, 'fronteira', 'frontier', 'frontière');

  const arcByTheme: Record<
    WorldThemeId,
    { title: string; secretHint: string; rewardTrait: string }
  > = {
    fantasy: {
      title: pickLang(
        lang,
        `O Juramento Inacabado de ${firstName}`,
        `${firstName}'s Unfinished Oath`,
        `Le serment inachevé de ${firstName}`,
      ),
      secretHint: pickLang(
        lang,
        `${firstName} (${role}) guarda uma dívida antiga ligada aos acontecimentos próximos a ${loc}.`,
        `${firstName} (${role}) carries an old debt tied to events near ${loc}.`,
        `${firstName} (${role}) garde une ancienne dette liée aux événements près de ${loc}.`,
      ),
      rewardTrait: pickLang(lang, `Juramento de ${firstName}`, `${firstName}'s Oath`, `Serment de ${firstName}`),
    },
    cyberpunk: {
      title: pickLang(
        lang,
        `Contrato Fantasma: ${firstName}`,
        `Ghost Contract: ${firstName}`,
        `Contrat fantôme : ${firstName}`,
      ),
      secretHint: pickLang(
        lang,
        `Existe um arquivo criptografado sobre o passado de ${firstName} antes de ${loc}.`,
        `An encrypted file holds details of ${firstName}'s past before ${loc}.`,
        `Un fichier chiffré renferme le passé de ${firstName} avant ${loc}.`,
      ),
      rewardTrait: pickLang(lang, `Protocolo Leal (${firstName})`, `Loyal Protocol (${firstName})`, `Protocole loyal (${firstName})`),
    },
    mystery: {
      title: pickLang(
        lang,
        `O Dossiê Oculto de ${firstName}`,
        `${firstName}'s Hidden Dossier`,
        `Le dossier caché de ${firstName}`,
      ),
      secretHint: pickLang(
        lang,
        `${firstName} esconde uma testemunha ou pista pessoal que explica sua cautela em ${loc}.`,
        `${firstName} is hiding a witness or personal lead explaining their caution in ${loc}.`,
        `${firstName} cache un témoin ou une piste personnelle expliquant sa prudence à ${loc}.`,
      ),
      rewardTrait: pickLang(lang, `Confiança Plena (${firstName})`, `Full Trust (${firstName})`, `Confiance totale (${firstName})`),
    },
    zombies: {
      title: pickLang(
        lang,
        `Sobreviventes de ${firstName}`,
        `${firstName}'s Survivors`,
        `Les survivants de ${firstName}`,
      ),
      secretHint: pickLang(
        lang,
        `${firstName} ainda procura notícias de quem ficou para trás antes de chegar a ${loc}.`,
        `${firstName} is still searching for word of those left behind before reaching ${loc}.`,
        `${firstName} cherche encore des nouvelles de ceux laissés derrière avant d’atteindre ${loc}.`,
      ),
      rewardTrait: pickLang(lang, `Irmandade de Sobrevivência`, `Siblinghood of Survival`, `Fraternité de survie`),
    },
    apocalyptic: {
      title: pickLang(
        lang,
        `Cinzas do Passado: ${firstName}`,
        `Ashes of the Past: ${firstName}`,
        `Cendres du passé : ${firstName}`,
      ),
      secretHint: pickLang(
        lang,
        `${firstName} carrega uma relíquia ou promessa de antes do colapso perto de ${loc}.`,
        `${firstName} carries a relic or promise from before the collapse near ${loc}.`,
        `${firstName} porte une relique ou promesse d’avant l’effondrement près de ${loc}.`,
      ),
      rewardTrait: pickLang(lang, `Pacto das Cinzas`, `Ashen Pact`, `Pacte des cendres`),
    },
  };

  const preset = arcByTheme[theme] ?? arcByTheme.fantasy;
  const rank = computeBondRank(npc);
  return {
    stage: rank >= 2 ? 'secret_known' : 'locked',
    title: preset.title,
    secretHint: preset.secretHint,
    questTitle: pickLang(
      lang,
      `Lealdade (${firstName}): ${preset.title}`,
      `Loyalty (${firstName}): ${preset.title}`,
      `Loyauté (${firstName}) : ${preset.title}`,
    ),
    rewardTrait: preset.rewardTrait,
  };
}

export interface PartyBondBonuses {
  saveBonus: number;
  initiativeBonus: number;
  passivePerceptionBonus: number;
  shortRestTempHp: number;
  comboDamageBonusDice: string | null;
  synergyMult: number;
  longRestInspiration: boolean;
  sacrificeGuardian: NpcRecord | null;
  activePerkLabels: string[];
}

export function computePartyBondBonuses(
  npcs: NpcRecord[] = [],
  lang: LanguageId = 'pt-BR',
): PartyBondBonuses {
  const active = npcs.filter((n) => n.inParty && n.status === 'alive');
  let rank2PlusCount = 0;
  let initiativeBonus = 0;
  let passivePerceptionBonus = 0;
  let shortRestTempHp = 0;
  let hasRank4 = false;
  let sacrificeGuardian: NpcRecord | null = null;
  const activePerkLabels: string[] = [];

  for (const npc of active) {
    const rank = computeBondRank(npc);
    if (rank >= 2) rank2PlusCount += 1;
    if (rank >= 3) {
      const attr = npc.assistAttribute ?? 'wis';
      if (attr === 'dex') initiativeBonus = Math.max(initiativeBonus, 2);
      if (attr === 'wis') passivePerceptionBonus = Math.max(passivePerceptionBonus, 2);
      if (attr === 'con') shortRestTempHp = Math.max(shortRestTempHp, 4);
      activePerkLabels.push(`${npc.name.split(' ')[0]} R${rank}: ${resolveBondPassive(npc, lang).name}`);
    }
    if (rank >= 4) hasRank4 = true;
    if (rank >= 5 && !npc.sacrificeShieldUsed && !sacrificeGuardian) {
      sacrificeGuardian = npc;
    }
  }

  const saveBonus = Math.min(2, rank2PlusCount);
  if (saveBonus > 0) {
    activePerkLabels.unshift(
      pickLang(
        lang,
        `Vínculo Grupo: +${saveBonus} Salvaguardas`,
        `Party Bond: +${saveBonus} Saves`,
        `Lien du groupe : +${saveBonus} JdS`,
      ),
    );
  }
  if (hasRank4) {
    activePerkLabels.push(
      pickLang(
        lang,
        'Elo R4+: Combo +1d8 & +1 Inspiração',
        'Bond R4+: +1d8 Combo & +1 Inspiration',
        'Lien R4+ : Combo +1d8 & +1 Inspiration',
      ),
    );
  }
  if (sacrificeGuardian) {
    activePerkLabels.push(
      pickLang(
        lang,
        `R5 Escudo (${sacrificeGuardian.name.split(' ')[0]})`,
        `R5 Shield (${sacrificeGuardian.name.split(' ')[0]})`,
        `R5 Bouclier (${sacrificeGuardian.name.split(' ')[0]})`,
      ),
    );
  }

  return {
    saveBonus,
    initiativeBonus,
    passivePerceptionBonus,
    shortRestTempHp,
    comboDamageBonusDice: hasRank4 ? '1d8' : null,
    synergyMult: hasRank4 ? 1.25 : 1.0,
    longRestInspiration: hasRank4,
    sacrificeGuardian,
    activePerkLabels,
  };
}

export interface PeerWebEdge {
  sourceId: string;
  targetId: string;
  tone: NpcPeerRelation['tone'];
  label: string;
  color: string;
}

export function derivePeerRelations(
  npcs: NpcRecord[],
  lang: LanguageId = 'pt-BR',
): PeerWebEdge[] {
  const pool = npcs.slice(0, 12);
  const seenPairs = new Set<string>();
  const edges: PeerWebEdge[] = [];

  const toneColor: Record<NpcPeerRelation['tone'], string> = {
    protective: '#4ade80',
    ally: '#38bdf8',
    admire: '#c084fc',
    tension: '#fb923c',
    rival: '#f87171',
  };

  for (const a of pool) {
    for (const rel of a.peerRelations ?? []) {
      const targetExists = pool.some((p) => p.id === rel.targetNpcId);
      if (!targetExists || rel.targetNpcId === a.id) continue;
      const key = [a.id, rel.targetNpcId].sort().join('::');
      if (seenPairs.has(key)) continue;
      seenPairs.add(key);
      edges.push({
        sourceId: a.id,
        targetId: rel.targetNpcId,
        tone: rel.tone,
        label: rel.label,
        color: toneColor[rel.tone],
      });
    }
  }

  // Deterministic chemistry between pairs that haven't explicit peerRelations
  for (let i = 0; i < pool.length; i++) {
    for (let j = i + 1; j < pool.length; j++) {
      const a = pool[i];
      const b = pool[j];
      const key = [a.id, b.id].sort().join('::');
      if (seenPairs.has(key)) continue;

      const textA = `${a.personality ?? ''} ${(a.traits ?? []).join(' ')} ${(a.likes ?? []).join(' ')}`.toLowerCase();
      const textB = `${b.personality ?? ''} ${(b.traits ?? []).join(' ')} ${(b.likes ?? []).join(' ')}`.toLowerCase();

      if (
        (a.stance === 'hostile' && b.stance === 'ally') ||
        (b.stance === 'hostile' && a.stance === 'ally')
      ) {
        seenPairs.add(key);
        edges.push({
          sourceId: a.id,
          targetId: b.id,
          tone: 'rival',
          label: pickLang(lang, 'Hostilidade', 'Hostility', 'Hostilité'),
          color: toneColor.rival,
        });
      } else if (
        (/(ca[oó]tic|impuls|implac[aÃ¡]vel|frio)/.test(textA) &&
          /(emp[aá]tic|honest|protetor|bondos)/.test(textB)) ||
        (/(ca[oó]tic|impuls|implac[aÃ¡]vel|frio)/.test(textB) &&
          /(emp[aá]tic|honest|protetor|bondos)/.test(textA))
      ) {
        seenPairs.add(key);
        edges.push({
          sourceId: a.id,
          targetId: b.id,
          tone: 'tension',
          label: pickLang(lang, 'Atrito de Valores', 'Clash of Values', 'Conflit de valeurs'),
          color: toneColor.tension,
        });
      } else if (
        (a.inParty && b.inParty) ||
        (a.orgMember && b.orgMember && a.orgDivision && a.orgDivision === b.orgDivision)
      ) {
        seenPairs.add(key);
        edges.push({
          sourceId: a.id,
          targetId: b.id,
          tone: a.inParty && b.inParty ? 'protective' : 'ally',
          label: a.inParty && b.inParty
            ? pickLang(lang, 'Ombro a Ombro', 'Shoulder to Shoulder', 'Côte à côte')
            : pickLang(lang, 'Mesma Divisão', 'Same Division', 'Même division'),
          color: a.inParty && b.inParty ? toneColor.protective : toneColor.ally,
        });
      }
    }
  }

  return edges;
}

export function getCampfireTalkCandidates(
  npcs: NpcRecord[],
  _currentTurn: number,
  lang: LanguageId = 'pt-BR',
): Array<{ npc: NpcRecord; reason: string; suggestedKind: CampInteractionKind }> {
  const out: Array<{ npc: NpcRecord; reason: string; suggestedKind: CampInteractionKind }> = [];
  for (const npc of npcs) {
    if (npc.status !== 'alive') continue;
    const rank = computeBondRank(npc);
    const hasRecentDisapproval = (npc.bondMemories ?? []).some(
      (m) => m.approved === false && Math.abs((npc.affinity ?? 0)) < 40,
    );
    if (npc.wantsCampTalk) {
      out.push({
        npc,
        reason: pickLang(
          lang,
          `Novo marco de vínculo (Rank ${rank}) — quer conversar`,
          `New bond milestone (Rank ${rank}) — wants to talk`,
          `Nouveau palier de lien (Rang ${rank}) — souhaite parler`,
        ),
        suggestedKind: rank >= 2 && npc.personalArc?.stage !== 'completed' ? 'loyalty_request' : 'campfire_talk',
      });
    } else if (hasRecentDisapproval || (npc.affinity ?? 0) < 0) {
      out.push({
        npc,
        reason: pickLang(lang, 'Tensão pendente na equipe', 'Pending team tension', 'Tension en attente dans l’équipe'),
        suggestedKind: 'resolve_tension',
      });
    } else if (rank >= 2 && npc.inParty && npc.personalArc?.stage === 'locked') {
      out.push({
        npc,
        reason: pickLang(
          lang,
          'Tem algo pessoal para confiar a você',
          'Has something personal to confide in you',
          'A quelque chose de personnel à vous confier',
        ),
        suggestedKind: 'campfire_talk',
      });
    }
  }
  return out;
}
