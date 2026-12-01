import type {
  AttributeId,
  BondRank,
  CampInteractionKind,
  CompanionPersonalArc,
  NpcPeerRelation,
  NpcRecord,
  RomanceStatus,
  WorldThemeId,
} from '../types/game';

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

export function getNextBondRankInfo(npc: NpcRecord): {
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
    blockerHint = `Conclua a Missão de Lealdade para desbloquear o Rank ${nextRank}!`;
  }
  return { currentRank, nextRank, progressPct, blockerHint };
}

export function resolveBondPassive(npc: NpcRecord): {
  name: string;
  description: string;
} {
  if (npc.bondPassiveLabel?.trim()) {
    return {
      name: npc.bondPassiveLabel.trim(),
      description: 'Passiva pessoal desbloqueada no Rank 3 (Confidente).',
    };
  }
  const attr: AttributeId = npc.assistAttribute ?? 'wis';
  switch (attr) {
    case 'str':
      return {
        name: 'Vanguarda Protetora',
        description: '+2 de dano físico nos ataques coordenados e interceptação tática.',
      };
    case 'dex':
      return {
        name: 'Sombra Sincronizada',
        description: '+2 de Iniciativa para o protagonista enquanto estiver no grupo ativo.',
      };
    case 'con':
      return {
        name: 'Muralha Leal',
        description: 'Concede +4 PV Temporários ao grupo após Descansos Curtos.',
      };
    case 'int':
      return {
        name: 'Olhar Analítico',
        description: '+1 em testes de Investigação/Arcanismo e fraquezas reveladas.',
      };
    case 'cha':
      return {
        name: 'Presença Inspiradora',
        description: '+1 em persuasão/duelos sociais e −15% custos diplomáticos.',
      };
    case 'wis':
    default:
      return {
        name: 'Sentinela Vigilante',
        description: '+2 em Percepção Passiva contra emboscadas e eventos hostis.',
      };
  }
}

export function resolveCompanionPersonalArc(
  npc: NpcRecord,
  theme: WorldThemeId = 'fantasy',
): CompanionPersonalArc {
  if (npc.personalArc) return npc.personalArc;
  const firstName = npc.name.split(/\s+/)[0] || npc.name;
  const role = npc.role || 'Aliado';
  const loc = npc.lastSeenLocation || 'fronteira';

  const arcByTheme: Record<
    WorldThemeId,
    { title: string; secretHint: string; rewardTrait: string }
  > = {
    fantasy: {
      title: `O Juramento Inacabado de ${firstName}`,
      secretHint: `${firstName} (${role}) guarda uma dívida antiga ligada aos acontecimentos próximos a ${loc}.`,
      rewardTrait: `Juramento de ${firstName}`,
    },
    cyberpunk: {
      title: `Contrato Fantasma: ${firstName}`,
      secretHint: `Existe um arquivo criptografado sobre o passado de ${firstName} antes de ${loc}.`,
      rewardTrait: `Protocolo Leal (${firstName})`,
    },
    mystery: {
      title: `O Dossiê Oculto de ${firstName}`,
      secretHint: `${firstName} esconde uma testemunha ou pista pessoal que explica sua cautela em ${loc}.`,
      rewardTrait: `Confiança Plena (${firstName})`,
    },
    zombies: {
      title: `Sobreviventes de ${firstName}`,
      secretHint: `${firstName} ainda procura notícias de quem ficou para trás antes de chegar a ${loc}.`,
      rewardTrait: `Irmandade de Sobrevivência`,
    },
    apocalyptic: {
      title: `Cinzas do Passado: ${firstName}`,
      secretHint: `${firstName} carrega uma relíquia ou promessa de antes do colapso perto de ${loc}.`,
      rewardTrait: `Pacto das Cinzas`,
    },
  };

  const preset = arcByTheme[theme] ?? arcByTheme.fantasy;
  const rank = computeBondRank(npc);
  return {
    stage: rank >= 2 ? 'secret_known' : 'locked',
    title: preset.title,
    secretHint: preset.secretHint,
    questTitle: `Lealdade (${firstName}): ${preset.title}`,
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

export function computePartyBondBonuses(npcs: NpcRecord[] = []): PartyBondBonuses {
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
      activePerkLabels.push(`${npc.name.split(' ')[0]} R${rank}: ${resolveBondPassive(npc).name}`);
    }
    if (rank >= 4) hasRank4 = true;
    if (rank >= 5 && !npc.sacrificeShieldUsed && !sacrificeGuardian) {
      sacrificeGuardian = npc;
    }
  }

  const saveBonus = Math.min(2, rank2PlusCount);
  if (saveBonus > 0) {
    activePerkLabels.unshift(`Vínculo Grupo: +${saveBonus} Salvaguardas`);
  }
  if (hasRank4) {
    activePerkLabels.push('Elo R4+: Combo +1d8 & +1 Inspiração');
  }
  if (sacrificeGuardian) {
    activePerkLabels.push(`R5 Escudo (${sacrificeGuardian.name.split(' ')[0]})`);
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

export function derivePeerRelations(npcs: NpcRecord[]): PeerWebEdge[] {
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
          label: 'Hostilidade',
          color: toneColor.rival,
        });
      } else if (
        (/(ca[oó]tic|impuls|implac[aá]vel|frio)/.test(textA) &&
          /(emp[aá]tic|honest|protetor|bondos)/.test(textB)) ||
        (/(ca[oó]tic|impuls|implac[aá]vel|frio)/.test(textB) &&
          /(emp[aá]tic|honest|protetor|bondos)/.test(textA))
      ) {
        seenPairs.add(key);
        edges.push({
          sourceId: a.id,
          targetId: b.id,
          tone: 'tension',
          label: 'Atrito de Valores',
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
          label: a.inParty && b.inParty ? 'Ombro a Ombro' : 'Mesma Divisão',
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
        reason: `Novo marco de vínculo (Rank ${rank}) — quer conversar`,
        suggestedKind: rank >= 2 && npc.personalArc?.stage !== 'completed' ? 'loyalty_request' : 'campfire_talk',
      });
    } else if (hasRecentDisapproval || (npc.affinity ?? 0) < 0) {
      out.push({
        npc,
        reason: 'Tensão pendente na equipe',
        suggestedKind: 'resolve_tension',
      });
    } else if (rank >= 2 && npc.inParty && npc.personalArc?.stage === 'locked') {
      out.push({
        npc,
        reason: 'Tem algo pessoal para confiar a você',
        suggestedKind: 'campfire_talk',
      });
    }
  }
  return out;
}
