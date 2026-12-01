import {
  Activity,
  Award,
  Camera,
  Check,
  Gift,
  Heart,
  MapPin,
  MessageSquare,
  Network,
  Pencil,
  Ruler,
  Shield,
  Sparkles,
  Sword,
  ThumbsDown,
  ThumbsUp,
  TrendingUp,
  User,
  UserMinus,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  BOND_RANK_META,
  computeBondRank,
  derivePeerRelations,
  getNextBondRankInfo,
  inferEffectiveRomanceStatus,
  resolveBondPassive,
  resolveCompanionPersonalArc,
  ROMANCE_STATUS_META,
} from '../engine/bondSystem';
import {
  computeNpcCombatProfile,
  getXpDeltaForRuleset,
  isDndRuleset,
} from '../engine/dnd52Rules';
import {
  ATTRIBUTE_KEYS,
  ATTRIBUTE_META,
  defaultNpcAttributes,
  formatModifier,
  getAttributeModifier,
  MAX_LEVEL,
  MAX_PARTY_SIZE,
  NATURAL_ATTRIBUTE_CAP,
  RARITY_META,
  RELATIONSHIP_META,
} from '../engine/rpgSystem';
import type {
  AttributeId,
  BondRank,
  Campaign,
  CampInteractionKind,
  CharacterAttributes,
  InventoryItem,
  LanguageId,
  NpcRecord,
  RelationshipTier,
  RomanceStatus,
} from '../types/game';

interface RelationshipsModalProps {
  open: boolean;
  campaign: Campaign;
  language: LanguageId;
  initialNpcId?: string | null;
  generatingNpcPortraitId?: string | null;
  onClose: () => void;
  onTogglePartyMember: (npcId: string) => void;
  onGenerateNpcPortrait: (npcId: string) => void;
  onUpdateNpcProfile: (npcId: string, patch: Partial<NpcRecord>) => void;
  onGiftItemToNpc: (npcId: string, itemId: string) => void;
  onTalkToNpc: (npc: NpcRecord) => void;
  onSpendQualityTime: (npc: NpcRecord) => void;
  onBondInteraction?: (
    npcId: string,
    kind: CampInteractionKind,
    options?: { narrate?: boolean },
  ) => void;
  onSetRomanceStatus?: (npcId: string, status: RomanceStatus) => void;
  onAdvancePersonalArc?: (npcId: string) => void;
  onSpendCompanionAttributePoint?: (npcId: string, attr: AttributeId) => void;
  onAwardCompanionXp?: (npcId: string, amount: number) => void;
  onSyncCompanionLevel?: (npcId: string) => void;
  onEquipItemToNpc?: (npcId: string, itemId: string) => void;
  onUnequipItemFromNpc?: (npcId: string, gearItemId: string) => void;
}

const RELATIONSHIP_ORDER: RelationshipTier[] = [
  'enemy',
  'rival',
  'stranger',
  'acquaintance',
  'friend',
  'close',
  'romance',
  'partner',
];

export function RelationshipsModal({
  open,
  campaign,
  language,
  initialNpcId,
  generatingNpcPortraitId,
  onClose,
  onTogglePartyMember,
  onGenerateNpcPortrait,
  onUpdateNpcProfile,
  onGiftItemToNpc,
  onTalkToNpc,
  onSpendQualityTime,
  onBondInteraction,
  onSetRomanceStatus,
  onAdvancePersonalArc,
  onSpendCompanionAttributePoint,
  onAwardCompanionXp,
  onSyncCompanionLevel,
  onEquipItemToNpc,
  onUnequipItemFromNpc,
}: RelationshipsModalProps) {
  const [viewMode, setViewMode] = useState<'sheets' | 'web'>('sheets');
  const [selectedId, setSelectedId] = useState<string | null>(
    initialNpcId ?? null,
  );
  const [isEditing, setIsEditing] = useState(false);
  const [giftPickerOpen, setGiftPickerOpen] = useState(false);
  const [equipPickerOpen, setEquipPickerOpen] = useState(false);

  // Edit form drafts
  const [draftAge, setDraftAge] = useState('');
  const [draftHeight, setDraftHeight] = useState('');
  const [draftRole, setDraftRole] = useState('');
  const [draftMood, setDraftMood] = useState('');
  const [draftAppearance, setDraftAppearance] = useState('');
  const [draftPersonality, setDraftPersonality] = useState('');
  const [draftAssistAttr, setDraftAssistAttr] = useState<AttributeId>('cha');
  const [draftRelationship, setDraftRelationship] =
    useState<RelationshipTier>('friend');
  const [draftLevel, setDraftLevel] = useState<number>(1);
  const [draftAttributes, setDraftAttributes] = useState<CharacterAttributes>({
    str: 10,
    dex: 10,
    con: 10,
    int: 10,
    wis: 10,
    cha: 10,
  });
  const [draftSkills, setDraftSkills] = useState('');
  const [draftTraits, setDraftTraits] = useState('');
  const [draftLikes, setDraftLikes] = useState('');
  const [draftDislikes, setDraftDislikes] = useState('');

  useEffect(() => {
    if (!open) return;
    if (initialNpcId) setSelectedId(initialNpcId);
    setIsEditing(false);
    setGiftPickerOpen(false);
    setEquipPickerOpen(false);
  }, [open, initialNpcId]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const sortedNpcs = useMemo(() => {
    return [...campaign.codex.npcs].sort((a, b) => {
      if (Boolean(a.inParty) !== Boolean(b.inParty)) {
        return a.inParty ? -1 : 1;
      }
      return (b.affinity ?? 0) - (a.affinity ?? 0);
    });
  }, [campaign.codex.npcs]);

  const partyNpcs = sortedNpcs.filter((n) => n.inParty && n.status === 'alive');
  const otherNpcs = sortedNpcs.filter(
    (n) => !(n.inParty && n.status === 'alive'),
  );

  const selectedNpc =
    sortedNpcs.find((n) => n.id === selectedId) ?? sortedNpcs[0] ?? null;

  const startEdit = (npc: NpcRecord) => {
    const assist = npc.assistAttribute ?? 'wis';
    setDraftAge(npc.age ? String(npc.age) : '');
    setDraftHeight(npc.height ?? '');
    setDraftRole(npc.role ?? '');
    setDraftMood(npc.currentMood ?? '');
    setDraftAppearance(npc.appearance ?? '');
    setDraftPersonality(npc.personality ?? '');
    setDraftAssistAttr(assist);
    setDraftRelationship(npc.relationship ?? 'friend');
    setDraftLevel(npc.level ?? 1);
    setDraftAttributes({
      ...(npc.attributes ?? defaultNpcAttributes(assist)),
    });
    setDraftSkills((npc.skills ?? []).join(', '));
    setDraftTraits((npc.traits ?? []).join(', '));
    setDraftLikes((npc.likes ?? []).join(', '));
    setDraftDislikes((npc.dislikes ?? []).join(', '));
    setIsEditing(true);
  };

  const saveEdit = () => {
    if (!selectedNpc) return;
    const parseCsv = (raw: string) =>
      raw
        .split(/[,;]+/)
        .map((x) => x.trim())
        .filter(Boolean);
    const parsedAge = Number(draftAge);
    onUpdateNpcProfile(selectedNpc.id, {
      age:
        Number.isFinite(parsedAge) && parsedAge >= 14 && parsedAge <= 999
          ? Math.round(parsedAge)
          : undefined,
      height: draftHeight.trim() || undefined,
      role: draftRole.trim() || selectedNpc.role,
      currentMood: draftMood.trim() || undefined,
      appearance: draftAppearance.trim() || undefined,
      personality: draftPersonality.trim() || undefined,
      assistAttribute: draftAssistAttr,
      relationship: draftRelationship,
      level: Math.max(1, Math.min(MAX_LEVEL, Math.round(draftLevel || 1))),
      attributes: draftAttributes,
      skills: parseCsv(draftSkills),
      traits: parseCsv(draftTraits),
      likes: parseCsv(draftLikes),
      dislikes: parseCsv(draftDislikes),
    });
    setIsEditing(false);
  };

  if (!open) return null;

  const isEnded =
    campaign.status === 'ended_fallen' || campaign.status === 'ended_victory';

  const giftableItems: InventoryItem[] = campaign.player.inventory.filter(
    (i) => !i.equipped,
  );

  const renderNpcRow = (npc: NpcRecord) => {
    const active = selectedNpc?.id === npc.id;
    const rel =
      RELATIONSHIP_META[npc.relationship ?? 'stranger'] ??
      RELATIONSHIP_META.stranger;
    const rank = computeBondRank(npc);
    const rankMeta = BOND_RANK_META[rank];
    const attrShort =
      ATTRIBUTE_META[npc.assistAttribute ?? 'wis'].short[language];
    return (
      <button
        key={npc.id}
        type="button"
        onClick={() => {
          setSelectedId(npc.id);
          setIsEditing(false);
          setGiftPickerOpen(false);
        }}
        className={`flex w-full items-center gap-2.5 rounded-2xl border p-2.5 text-left transition ${
          active
            ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
            : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[var(--border-strong)]'
        }`}
      >
        {npc.portraitUrl ? (
          <img
            src={npc.portraitUrl}
            alt={npc.name}
            className="h-10 w-10 shrink-0 rounded-xl border border-[var(--border-strong)] object-cover"
          />
        ) : (
          <span className="font-display flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] text-xs font-bold text-[var(--accent)]">
            {npc.name.slice(0, 2).toUpperCase()}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-1">
            <div className="flex min-w-0 items-center gap-1">
              <span className="truncate text-xs font-semibold text-[var(--text-primary)]">
                {npc.name}
              </span>
              {npc.wantsCampTalk ? (
                <span
                  title="Quer conversar na pausa/fogueira"
                  className="font-mono-tech shrink-0 rounded bg-[#f59e0b]/20 px-1 text-[9px] font-extrabold text-[#fbbf24]"
                >
                  !
                </span>
              ) : null}
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <span
                className="font-mono-tech rounded px-1 py-0.5 text-[9px] font-bold"
                style={{ color: rankMeta.color, backgroundColor: rankMeta.bg }}
              >
                R{rank}
              </span>
              <span
                className="rounded px-1.5 py-0.5 text-[9px] font-semibold"
                style={{ color: rel.color, backgroundColor: rel.bg }}
              >
                {rel.label}
              </span>
            </div>
          </div>
          <div className="mt-0.5 flex items-center gap-1.5 text-[10px] text-[var(--text-muted)]">
            <span className="truncate">{npc.role}</span>
            <span>·</span>
            <span className="font-mono-tech shrink-0 text-[var(--success)]">
              {attrShort}
            </span>
          </div>
        </div>
      </button>
    );
  };

  return (
    <div
      className="animate-backdrop-in fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-2.5 backdrop-blur-md sm:p-5"
      onClick={onClose}
      role="dialog"
      aria-label="Companheiros e Relacionamentos"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-modal-spring flex h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-[var(--shadow-elevated)]"
      >
        {/* Header */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2.5 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/60 px-4 py-3 sm:px-5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-2xl border border-[var(--border-strong)] bg-[#f472b6]/15 text-[#f472b6]">
              <Heart className="h-4 w-4" />
            </span>
            <div>
              <h2 className="font-display text-sm font-semibold tracking-wide text-[var(--text-primary)] sm:text-base">
                Companheiros & Relacionamentos
              </h2>
              <p className="text-[11px] text-[var(--text-muted)]">
                Grupo ativo: {partyNpcs.length}/{MAX_PARTY_SIZE} · {sortedNpcs.length}{' '}
                {sortedNpcs.length === 1 ? 'pessoa conhecida' : 'pessoas conhecidas'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('sheets')}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition ${
                  viewMode === 'sheets'
                    ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                <Users className="h-3.5 w-3.5" />
                <span>Fichas</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('web')}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition ${
                  viewMode === 'web'
                    ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                <Network className="h-3.5 w-3.5" />
                <span>Teia SVG</span>
              </button>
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

        {/* Body */}
        {sortedNpcs.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
            <Users className="mb-3 h-10 w-10 text-[var(--text-muted)] opacity-45" />
            <h3 className="font-display text-base font-semibold text-[var(--text-primary)]">
              Nenhum personagem encontrado ainda
            </h3>
            <p className="mt-1 max-w-sm text-xs text-[var(--text-secondary)]">
              Conforme você conhece pessoas, faz aliados ou inicia romances na história, as fichas BG3 completas, atributos e vínculos aparecem aqui.
            </p>
          </div>
        ) : viewMode === 'web' ? (
          /* INTERACTIVE SVG RELATIONSHIP WEB (HERO + NPC-TO-NPC PEER RELATIONS) */
          (() => {
            const webNpcs = sortedNpcs.slice(0, 12);
            const nodePositions = new Map<string, { x: number; y: number }>();
            webNpcs.forEach((npc, idx) => {
              const count = Math.max(1, webNpcs.length);
              const angle = (idx / count) * Math.PI * 2 - Math.PI / 2;
              const isClose =
                npc.inParty ||
                npc.relationship === 'romance' ||
                npc.relationship === 'partner' ||
                npc.relationship === 'close';
              const rx = isClose ? 135 : 225;
              const ry = isClose ? 110 : 168;
              nodePositions.set(npc.id, {
                x: Math.round(400 + Math.cos(angle) * rx),
                y: Math.round(220 + Math.sin(angle) * ry),
              });
            });
            const peerEdges = derivePeerRelations(webNpcs);

            return (
              <div className="relative flex flex-1 flex-col overflow-hidden bg-[var(--bg-canvas)]">
                <svg
                  viewBox="0 0 800 440"
                  className="flex-1"
                  role="img"
                  aria-label="Teia interativa de vínculos e relacionamentos"
                >
                  <defs>
                    <radialGradient id="bondGlow" cx="50%" cy="50%" r="55%">
                      <stop offset="0%" stopColor="#f472b6" stopOpacity="0.14" />
                      <stop offset="100%" stopColor="var(--bg-canvas)" stopOpacity="0" />
                    </radialGradient>
                  </defs>
                  <rect width="800" height="440" fill="url(#bondGlow)" />

                  {/* Concentric affinity rings */}
                  <circle
                    cx="400"
                    cy="220"
                    r="115"
                    fill="none"
                    stroke="#f472b6"
                    strokeOpacity="0.2"
                    strokeDasharray="4 4"
                  />
                  <circle
                    cx="400"
                    cy="220"
                    r="185"
                    fill="none"
                    stroke="var(--border-strong)"
                    strokeOpacity="0.25"
                    strokeDasharray="6 6"
                  />

                  {/* NPC <-> NPC Peer Relation Edges */}
                  {peerEdges.map((edge, idx) => {
                    const pA = nodePositions.get(edge.sourceId);
                    const pB = nodePositions.get(edge.targetId);
                    if (!pA || !pB) return null;
                    const mx = Math.round((pA.x + pB.x) / 2);
                    const my = Math.round((pA.y + pB.y) / 2);
                    return (
                      <g key={`${edge.sourceId}_${edge.targetId}_${idx}`}>
                        <line
                          x1={pA.x}
                          y1={pA.y}
                          x2={pB.x}
                          y2={pB.y}
                          stroke={edge.color}
                          strokeWidth={edge.tone === 'tension' || edge.tone === 'rival' ? '2' : '1.4'}
                          strokeDasharray="4 3"
                          strokeOpacity="0.58"
                        />
                        <rect
                          x={mx - 36}
                          y={my - 8}
                          width="72"
                          height="15"
                          rx="5"
                          fill="var(--bg-surface)"
                          fillOpacity="0.88"
                          stroke={edge.color}
                          strokeOpacity="0.45"
                        />
                        <text
                          x={mx}
                          y={my + 2.5}
                          textAnchor="middle"
                          fill={edge.color}
                          fontSize="8.5"
                          fontWeight="600"
                        >
                          {edge.label.length > 13 ? `${edge.label.slice(0, 12)}…` : edge.label}
                        </text>
                      </g>
                    );
                  })}

                  {/* Hero <-> NPC Edges & NPC Nodes */}
                  {webNpcs.map((npc) => {
                    const pos = nodePositions.get(npc.id);
                    if (!pos) return null;
                    const { x, y } = pos;
                    const rel =
                      RELATIONSHIP_META[npc.relationship ?? 'stranger'] ??
                      RELATIONSHIP_META.stranger;
                    const rank = computeBondRank(npc);
                    const rankMeta = BOND_RANK_META[rank];
                    const isHostile =
                      npc.relationship === 'enemy' || npc.relationship === 'rival';

                    return (
                      <g key={npc.id}>
                        <line
                          x1="400"
                          y1="220"
                          x2={x}
                          y2={y}
                          stroke={rel.color}
                          strokeWidth={npc.inParty ? '2.6' : '1.6'}
                          strokeDasharray={isHostile ? '5 4' : 'none'}
                          strokeOpacity="0.7"
                        />
                        <g
                          transform={`translate(${x}, ${y})`}
                          onClick={() => {
                            setSelectedId(npc.id);
                            setViewMode('sheets');
                          }}
                          className="cursor-pointer"
                        >
                          <circle
                            r={npc.inParty ? 22 : 17}
                            fill="var(--bg-surface)"
                            stroke={rel.color}
                            strokeWidth={npc.inParty ? '3' : '2'}
                          />
                          <text
                            textAnchor="middle"
                            y="4"
                            fill="var(--text-primary)"
                            fontSize="11"
                            fontWeight="700"
                          >
                            {npc.name.slice(0, 2).toUpperCase()}
                          </text>
                          {/* Rank Pill inside top-right corner of node */}
                          <circle
                            cx={npc.inParty ? 18 : 14}
                            cy={npc.inParty ? -16 : -13}
                            r="9"
                            fill="var(--bg-surface)"
                            stroke={rankMeta.color}
                            strokeWidth="1.4"
                          />
                          <text
                            x={npc.inParty ? 18 : 14}
                            y={npc.inParty ? -13 : -10}
                            textAnchor="middle"
                            fill={rankMeta.color}
                            fontSize="8"
                            fontWeight="800"
                          >
                            R{rank}
                          </text>
                          <rect
                            x="-58"
                            y="24"
                            width="116"
                            height="20"
                            rx="6"
                            fill="var(--bg-surface)"
                            stroke="var(--border-subtle)"
                          />
                          <text
                            textAnchor="middle"
                            y="37"
                            fill="var(--text-primary)"
                            fontSize="10"
                            fontWeight="600"
                          >
                            {npc.name.length > 16
                              ? `${npc.name.slice(0, 15)}…`
                              : npc.name}
                          </text>
                          <text
                            textAnchor="middle"
                            y="-27"
                            fill={rel.color}
                            fontSize="9.5"
                            fontWeight="700"
                          >
                            {rel.label} ({(npc.affinity ?? 0) >= 0 ? '+' : ''}
                            {npc.affinity ?? 0})
                          </text>
                        </g>
                      </g>
                    );
                  })}

                  {/* Center Protagonist Hub */}
                  <g transform="translate(400, 220)">
                    <circle
                      r="34"
                      fill="var(--accent-soft)"
                      stroke="var(--accent)"
                      strokeWidth="3"
                    />
                    <text
                      textAnchor="middle"
                      y="3"
                      fill="var(--text-primary)"
                      fontSize="11"
                      fontWeight="700"
                    >
                      {campaign.player.name.slice(0, 10)}
                    </text>
                    <text
                      textAnchor="middle"
                      y="16"
                      fill="var(--accent)"
                      fontSize="9"
                      fontWeight="600"
                    >
                      VOCÊ
                    </text>
                  </g>
                </svg>
                <div className="flex flex-wrap items-center justify-center gap-3 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-5 py-2.5 text-[11px] text-[var(--text-secondary)]">
                  <span>Clique em um aliado para abrir a Ficha &amp; Elo R1–R5.</span>
                  <span className="inline-flex items-center gap-1 text-[#22c55e]">
                    ● Camaradagem NPC×NPC
                  </span>
                  <span className="inline-flex items-center gap-1 text-[#f59e0b]">
                    ● Atrito / Rivalidade
                  </span>
                  <span className="inline-flex items-center gap-1 text-[#ec4899]">
                    ● Ciúme / Triângulo
                  </span>
                </div>
              </div>
            );
          })()
        ) : (
          /* FULL BG3 COMPANION SHEETS & RELATIONSHIPS SPLIT VIEW */
          <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 overflow-hidden p-3.5 sm:p-5 md:grid-cols-12">
            {/* Left Roster Column */}
            <div className="min-h-0 space-y-4 overflow-y-auto pr-1 md:col-span-4">
              {partyNpcs.length > 0 ? (
                <div>
                  <h3 className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-[var(--success)]">
                    No Seu Grupo ({partyNpcs.length}/{MAX_PARTY_SIZE})
                  </h3>
                  <div className="space-y-2">{partyNpcs.map(renderNpcRow)}</div>
                </div>
              ) : null}

              {otherNpcs.length > 0 ? (
                <div>
                  <h3 className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    Conhecidos & Vínculos ({otherNpcs.length})
                  </h3>
                  <div className="space-y-2">{otherNpcs.map(renderNpcRow)}</div>
                </div>
              ) : null}
            </div>

            {/* Right Companion Detail Sheet */}
            {selectedNpc ? (
              (() => {
                const rel =
                  RELATIONSHIP_META[selectedNpc.relationship ?? 'stranger'] ??
                  RELATIONSHIP_META.stranger;
                const affinity = selectedNpc.affinity ?? 0;
                const affPct = Math.max(
                  0,
                  Math.min(100, Math.round(((affinity + 100) / 200) * 100)),
                );
                const bondRank = computeBondRank(selectedNpc);
                const rankMeta = BOND_RANK_META[bondRank];
                const rankInfo = getNextBondRankInfo(selectedNpc);
                const romanceStatus = inferEffectiveRomanceStatus(selectedNpc);
                const romMeta = ROMANCE_STATUS_META[romanceStatus];
                const bondPassive = resolveBondPassive(selectedNpc);
                const personalArc = resolveCompanionPersonalArc(
                  selectedNpc,
                  campaign.world.primaryTheme,
                );
                const assistAttr = selectedNpc.assistAttribute ?? 'wis';
                const attrs =
                  selectedNpc.attributes ?? defaultNpcAttributes(assistAttr);
                const npcVigor = selectedNpc.vigor ?? selectedNpc.maxVigor ?? 100;
                const canDate =
                  selectedNpc.status === 'alive' &&
                  (affinity >= 30 ||
                    romanceStatus !== 'none' ||
                    selectedNpc.relationship === 'romance' ||
                    selectedNpc.relationship === 'partner' ||
                    selectedNpc.relationship === 'close');

                return (
                  <div className="min-h-0 space-y-4 overflow-y-auto pr-1 md:col-span-8">
                    {/* Hero Card */}
                    <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-4">
                      <div className="flex flex-col gap-4 sm:flex-row">
                        {/* Portrait */}
                        <div className="flex shrink-0 flex-col items-center gap-2">
                          <div className="relative h-28 w-24 overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-md">
                            {selectedNpc.portraitUrl ? (
                              <img
                                src={selectedNpc.portraitUrl}
                                alt={selectedNpc.name}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full flex-col items-center justify-center text-[var(--accent)]">
                                <User className="h-9 w-9 opacity-60" />
                              </div>
                            )}
                          </div>
                          {!isEnded ? (
                            <button
                              type="button"
                              disabled={Boolean(generatingNpcPortraitId)}
                              onClick={() => onGenerateNpcPortrait(selectedNpc.id)}
                              className="inline-flex w-full items-center justify-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 text-[10px] font-semibold text-[var(--accent)] transition hover:border-[var(--accent)] disabled:opacity-45"
                            >
                              <Camera
                                className={`h-3 w-3 ${
                                  generatingNpcPortraitId === selectedNpc.id
                                    ? 'animate-spin'
                                    : ''
                                }`}
                              />
                              <span>
                                {generatingNpcPortraitId === selectedNpc.id
                                  ? 'Gerando...'
                                  : selectedNpc.portraitUrl
                                    ? 'Novo Retrato'
                                    : 'Retrato'}
                              </span>
                            </button>
                          ) : null}
                        </div>

                        {/* Identity + Biometrics */}
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                              <div className="flex flex-wrap items-center gap-1.5">
                                <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">
                                  {selectedNpc.name}
                                </h3>
                                <span
                                  className="font-mono-tech rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                                  style={{ color: rankMeta.color, backgroundColor: rankMeta.bg }}
                                >
                                  R{bondRank} · {rankMeta.title}
                                </span>
                                <span
                                  className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                                  style={{ color: rel.color, backgroundColor: rel.bg }}
                                >
                                  {rel.label}
                                </span>
                                {romanceStatus !== 'none' ? (
                                  <span
                                    className="rounded-full px-2 py-0.5 text-[10px] font-bold"
                                    style={{ color: romMeta.color, backgroundColor: romMeta.bg }}
                                  >
                                    ♥ {romMeta.label}
                                  </span>
                                ) : null}
                                {selectedNpc.inParty ? (
                                  <span className="rounded-full bg-[var(--success)]/15 px-2 py-0.5 text-[10px] font-bold text-[var(--success)]">
                                    NO GRUPO
                                  </span>
                                ) : null}
                              </div>
                              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                                {selectedNpc.role}
                                {selectedNpc.currentMood
                                  ? ` · Humor: ${selectedNpc.currentMood}`
                                  : ''}
                              </p>
                            </div>

                            {!isEnded ? (
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() =>
                                    isEditing
                                      ? setIsEditing(false)
                                      : startEdit(selectedNpc)
                                  }
                                  className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                                >
                                  <Pencil className="h-3 w-3" />
                                  <span>{isEditing ? 'Fechar' : 'Editar Ficha'}</span>
                                </button>
                                {selectedNpc.status === 'alive' ? (
                                  <button
                                    type="button"
                                    disabled={
                                      !selectedNpc.inParty &&
                                      partyNpcs.length >= MAX_PARTY_SIZE
                                    }
                                    onClick={() =>
                                      onTogglePartyMember(selectedNpc.id)
                                    }
                                    className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-[11px] font-semibold transition disabled:opacity-40 ${
                                      selectedNpc.inParty
                                        ? 'border-[var(--success)]/45 bg-[var(--success)]/12 text-[var(--success)]'
                                        : 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent)]'
                                    }`}
                                  >
                                    {selectedNpc.inParty ? (
                                      <>
                                        <UserMinus className="h-3 w-3" />
                                        <span>Remover</span>
                                      </>
                                    ) : (
                                      <>
                                        <UserPlus className="h-3 w-3" />
                                        <span>Chamar p/ Grupo</span>
                                      </>
                                    )}
                                  </button>
                                ) : null}
                              </div>
                            ) : null}
                          </div>

                          {/* Biometric Pills: Age, Height, Location, Assist Advantage */}
                          <div className="mt-3 flex flex-wrap gap-1.5 text-[11px]">
                            <span className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-[var(--text-primary)]">
                              <User className="h-3 w-3 text-[var(--accent)]" />
                              Idade:{' '}
                              <strong>
                                {selectedNpc.age ? `${selectedNpc.age} anos` : 'Não definida'}
                              </strong>
                            </span>
                            <span className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-[var(--text-primary)]">
                              <Ruler className="h-3 w-3 text-[var(--accent)]" />
                              Altura:{' '}
                              <strong>{selectedNpc.height || 'Não definida'}</strong>
                            </span>
                            <span className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-[var(--success)]">
                              <Shield className="h-3 w-3" />
                              Vantagem 2×d20:{' '}
                              <strong>
                                {ATTRIBUTE_META[assistAttr].short[language]}
                              </strong>
                            </span>
                            {campaign.ruleset === 'dnd5e_2024' ? (
                              <span className="font-mono-tech inline-flex items-center gap-1 rounded-lg border border-sky-400/35 bg-sky-500/12 px-2.5 py-1 text-sky-300">
                                {selectedNpc.vigor ?? 10}/{selectedNpc.maxVigor ?? 10} PV · CA {selectedNpc.armorClass ?? 12}
                              </span>
                            ) : null}
                            <span className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-[var(--text-secondary)]">
                              <MapPin className="h-3 w-3 text-[var(--accent)]" />
                              {selectedNpc.lastSeenLocation}
                            </span>
                          </div>

                          {/* Affinity Heart Bar */}
                          <div className="mt-3">
                            <div className="mb-1 flex items-center justify-between text-[11px]">
                              <span className="inline-flex items-center gap-1 font-semibold" style={{ color: rel.color }}>
                                <Heart className="h-3 w-3" />
                                Afinidade & Vínculo
                              </span>
                              <span className="font-mono-tech font-bold" style={{ color: rel.color }}>
                                {affinity > 0 ? `+${affinity}` : affinity} / 100
                              </span>
                            </div>
                            <div className="h-2 overflow-hidden rounded-full bg-[var(--bg-canvas)]">
                              <div
                                className="h-full rounded-full transition-all duration-500"
                                style={{
                                  width: `${affPct}%`,
                                  backgroundColor: rel.color,
                                }}
                              />
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Inline Profile Editor */}
                      {isEditing ? (
                        <div className="mt-4 space-y-3 border-t border-[var(--border-subtle)] pt-4">
                          <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent)]">
                            Personalizar Ficha & Atributos (salva na memória da IA!)
                          </div>
                          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
                            <div>
                              <label className="mb-1 block text-[10px] text-[var(--text-muted)]">
                                Nível (1–20)
                              </label>
                              <input
                                type="number"
                                min={1}
                                max={MAX_LEVEL}
                                value={draftLevel}
                                onChange={(e) =>
                                  setDraftLevel(
                                    Math.max(1, Math.min(MAX_LEVEL, Number(e.target.value) || 1)),
                                  )
                                }
                                className="font-mono-tech w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-bold text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                              />
                            </div>
                            <div>
                              <label className="mb-1 block text-[10px] text-[var(--text-muted)]">
                                Idade
                              </label>
                              <input
                                type="number"
                                value={draftAge}
                                onChange={(e) => setDraftAge(e.target.value)}
                                placeholder="Ex: 26"
                                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                              />
                            </div>
                            <div>
                              <label className="mb-1 block text-[10px] text-[var(--text-muted)]">
                                Altura
                              </label>
                              <input
                                type="text"
                                value={draftHeight}
                                onChange={(e) => setDraftHeight(e.target.value)}
                                placeholder="Ex: 1,90m"
                                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                              />
                            </div>
                            <div>
                              <label className="mb-1 block text-[10px] text-[var(--text-muted)]">
                                Auxílio (Vantagem)
                              </label>
                              <select
                                value={draftAssistAttr}
                                onChange={(e) =>
                                  setDraftAssistAttr(e.target.value as AttributeId)
                                }
                                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                              >
                                {ATTRIBUTE_KEYS.map((k) => (
                                  <option key={k} value={k}>
                                    {ATTRIBUTE_META[k].full[language]}
                                  </option>
                                ))}
                              </select>
                            </div>
                            <div>
                              <label className="mb-1 block text-[10px] text-[var(--text-muted)]">
                                Relacionamento
                              </label>
                              <select
                                value={draftRelationship}
                                onChange={(e) =>
                                  setDraftRelationship(
                                    e.target.value as RelationshipTier,
                                  )
                                }
                                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                              >
                                {RELATIONSHIP_ORDER.map((r) => (
                                  <option key={r} value={r}>
                                    {RELATIONSHIP_META[r].label}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>

                          {/* Editable 6-Attribute BG3 Grid */}
                          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
                            <div className="mb-2 flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                              <span>Atributos do Companheiro (6–20) · PV & CA recalculam ao salvar</span>
                            </div>
                            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
                              {ATTRIBUTE_KEYS.map((k) => {
                                const val = draftAttributes[k] ?? 10;
                                const mod = getAttributeModifier(val);
                                return (
                                  <div
                                    key={k}
                                    className="flex flex-col items-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1.5"
                                  >
                                    <span className="text-[10px] font-bold text-[var(--text-muted)]">
                                      {ATTRIBUTE_META[k].short[language]} ({formatModifier(mod)})
                                    </span>
                                    <div className="mt-1 flex items-center gap-1.5">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setDraftAttributes((prev) => ({
                                            ...prev,
                                            [k]: Math.max(6, (prev[k] ?? 10) - 1),
                                          }))
                                        }
                                        className="flex h-5 w-5 items-center justify-center rounded bg-[var(--bg-elevated)] text-xs font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                                      >
                                        −
                                      </button>
                                      <span className="font-mono-tech w-6 text-center text-xs font-bold text-[var(--text-primary)]">
                                        {val}
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setDraftAttributes((prev) => ({
                                            ...prev,
                                            [k]: Math.min(NATURAL_ATTRIBUTE_CAP, (prev[k] ?? 10) + 1),
                                          }))
                                        }
                                        className="flex h-5 w-5 items-center justify-center rounded bg-[var(--bg-elevated)] text-xs font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                                      >
                                        +
                                      </button>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>

                          <div className="grid gap-2.5 sm:grid-cols-2">
                            <div>
                              <label className="mb-1 block text-[10px] text-[var(--text-muted)]">
                                Papel / Ocupação
                              </label>
                              <input
                                type="text"
                                value={draftRole}
                                onChange={(e) => setDraftRole(e.target.value)}
                                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                              />
                            </div>
                            <div>
                              <label className="mb-1 block text-[10px] text-[var(--text-muted)]">
                                Humor Atual
                              </label>
                              <input
                                type="text"
                                value={draftMood}
                                onChange={(e) => setDraftMood(e.target.value)}
                                placeholder="Ex: Apaixonada, Firme, Cautelosa"
                                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                              />
                            </div>
                          </div>

                          <div>
                            <label className="mb-1 block text-[10px] text-[var(--text-muted)]">
                              Aparência Física (usada no Retrato IA!)
                            </label>
                            <textarea
                              rows={2}
                              value={draftAppearance}
                              onChange={(e) => setDraftAppearance(e.target.value)}
                              placeholder="Ex: Mulher de 1,90m, cabelos escuros longos, olhar intenso, estilo casual esportivo..."
                              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                            />
                          </div>

                          <div>
                            <label className="mb-1 block text-[10px] text-[var(--text-muted)]">
                              Personalidade
                            </label>
                            <input
                              type="text"
                              value={draftPersonality}
                              onChange={(e) => setDraftPersonality(e.target.value)}
                              placeholder="Ex: Protetora, inteligente, bem-humorada sob pressão..."
                              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                            />
                          </div>

                          <div className="grid gap-2.5 sm:grid-cols-2">
                            <div>
                              <label className="mb-1 block text-[10px] text-[var(--text-muted)]">
                                Habilidades (separadas por vírgula)
                              </label>
                              <input
                                type="text"
                                value={draftSkills}
                                onChange={(e) => setDraftSkills(e.target.value)}
                                placeholder="Ex: Primeiros Socorros, Persuasão, Direção"
                                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                              />
                            </div>
                            <div>
                              <label className="mb-1 block text-[10px] text-[var(--text-muted)]">
                                Traços (separados por vírgula)
                              </label>
                              <input
                                type="text"
                                value={draftTraits}
                                onChange={(e) => setDraftTraits(e.target.value)}
                                placeholder="Ex: Leal, Observadora, Corajosa"
                                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                              />
                            </div>
                            <div>
                              <label className="mb-1 block text-[10px] text-[var(--text-muted)]">
                                Gosta de (aprovação)
                              </label>
                              <input
                                type="text"
                                value={draftLikes}
                                onChange={(e) => setDraftLikes(e.target.value)}
                                placeholder="Ex: Honestidade, Proteger inocentes"
                                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                              />
                            </div>
                            <div>
                              <label className="mb-1 block text-[10px] text-[var(--text-muted)]">
                                Não gosta de (desaprovação)
                              </label>
                              <input
                                type="text"
                                value={draftDislikes}
                                onChange={(e) => setDraftDislikes(e.target.value)}
                                placeholder="Ex: Mentiras, Imprudência"
                                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                              />
                            </div>
                          </div>

                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setIsEditing(false)}
                              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs text-[var(--text-secondary)]"
                            >
                              Cancelar
                            </button>
                            <button
                              type="button"
                              onClick={saveEdit}
                              className="inline-flex items-center gap-1 rounded-xl bg-[var(--accent)] px-3.5 py-1.5 text-xs font-semibold text-[#111]"
                            >
                              <Check className="h-3.5 w-3.5" />
                              Salvar Ficha
                            </button>
                          </div>
                        </div>
                      ) : null}

                      {/* Relationship Action Buttons */}
                      {selectedNpc.status === 'alive' && !isEnded && !isEditing ? (
                        <div className="mt-4 flex flex-wrap gap-2 border-t border-[var(--border-subtle)] pt-3">
                          <button
                            type="button"
                            onClick={() => {
                              onTalkToNpc(selectedNpc);
                              onClose();
                            }}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-3.5 py-2 text-xs font-semibold text-[#111] transition hover:brightness-110"
                          >
                            <MessageSquare className="h-3.5 w-3.5" />
                            <span>Conversar</span>
                          </button>

                          {onBondInteraction ? (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  onBondInteraction(selectedNpc.id, 'campfire_talk', { narrate: true });
                                  onClose();
                                }}
                                className="inline-flex items-center gap-1.5 rounded-xl border border-[#fb923c]/50 bg-[#fb923c]/12 px-3 py-2 text-xs font-semibold text-[#fb923c] transition hover:bg-[#fb923c]/20"
                              >
                                <Sparkles className="h-3.5 w-3.5" />
                                <span>Fogueira</span>
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  onBondInteraction(selectedNpc.id, 'spar_train', { narrate: false })
                                }
                                className="inline-flex items-center gap-1.5 rounded-xl border border-[#60a5fa]/50 bg-[#60a5fa]/12 px-3 py-2 text-xs font-semibold text-[#60a5fa] transition hover:bg-[#60a5fa]/20"
                              >
                                <Sword className="h-3.5 w-3.5" />
                                <span>Treino em Dupla (+120 XP)</span>
                              </button>

                              {affinity < 15 || selectedNpc.wantsCampTalk ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onBondInteraction(selectedNpc.id, 'resolve_tension', { narrate: false })
                                  }
                                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#22c55e]/50 bg-[#22c55e]/12 px-3 py-2 text-xs font-semibold text-[#22c55e] transition hover:bg-[#22c55e]/20"
                                >
                                  <Shield className="h-3.5 w-3.5" />
                                  <span>Resolver Tensão</span>
                                </button>
                              ) : null}
                            </>
                          ) : null}

                          {canDate ? (
                            <button
                              type="button"
                              onClick={() => {
                                onSpendQualityTime(selectedNpc);
                                onClose();
                              }}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-[#f472b6]/55 bg-[#f472b6]/15 px-3.5 py-2 text-xs font-semibold text-[#f472b6] transition hover:bg-[#f472b6]/25"
                            >
                              <Heart className="h-3.5 w-3.5" />
                              <span>
                                {romanceStatus !== 'none' && romanceStatus !== 'broken'
                                  ? 'Momento a Dois ♥'
                                  : 'Romance ♥'}
                              </span>
                            </button>
                          ) : null}

                          <button
                            type="button"
                            disabled={giftableItems.length === 0}
                            onClick={() => setGiftPickerOpen((v) => !v)}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] transition hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:opacity-40"
                          >
                            <Gift className="h-3.5 w-3.5 text-[#fbbf24]" />
                            <span>Presentear Item</span>
                          </button>
                        </div>
                      ) : null}

                      {/* Gift Picker Tray */}
                      {giftPickerOpen && giftableItems.length > 0 ? (
                        <div className="mt-3 rounded-xl border border-[#fbbf24]/40 bg-[var(--bg-surface)] p-3">
                          <div className="mb-2 flex items-center justify-between text-[11px] font-semibold text-[#fbbf24]">
                            <span>Escolha um item para presentear {selectedNpc.name}:</span>
                            <button
                              type="button"
                              onClick={() => setGiftPickerOpen(false)}
                              className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <div className="flex max-h-32 flex-wrap gap-1.5 overflow-y-auto">
                            {giftableItems.map((it) => (
                              <button
                                key={it.id}
                                type="button"
                                onClick={() => {
                                  onGiftItemToNpc(selectedNpc.id, it.id);
                                  setGiftPickerOpen(false);
                                }}
                                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 text-[11px] text-[var(--text-primary)] transition hover:border-[#fbbf24] hover:text-[#fbbf24]"
                              >
                                {it.name}{' '}
                                <span
                                  className="text-[9px]"
                                  style={{
                                    color: RARITY_META[it.rarity ?? 'common'].color,
                                  }}
                                >
                                  ({RARITY_META[it.rarity ?? 'common'].label})
                                </span>
                              </button>
                            ))}
                          </div>
                        </div>
                      ) : null}
                    </div>

                    {/* Dual-Axis Bond Rank (1-5) & Explicit Romance Selector */}
                    <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2 text-xs font-bold text-[var(--text-primary)]">
                            <Award className="h-3.5 w-3.5" style={{ color: rankMeta.color }} />
                            <span>
                              Elo de Lealdade · Rank {bondRank}/5 ({rankMeta.title})
                            </span>
                          </div>
                          <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                            {rankInfo.nextRank
                              ? `Próximo: R${rankInfo.nextRank} (${BOND_RANK_META[rankInfo.nextRank].title}) — ${rankInfo.blockerHint ?? 'Pronto'}`
                              : 'Elo máximo alcançado — todas as vantagens desbloqueadas!'}
                          </p>
                        </div>
                        <span
                          className="font-mono-tech rounded-lg px-2 py-0.5 text-[11px] font-bold"
                          style={{ color: rankMeta.color, backgroundColor: rankMeta.bg }}
                        >
                          {rankInfo.progressPct}%
                        </span>
                      </div>

                      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[var(--bg-canvas)]">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{ width: `${rankInfo.progressPct}%`, backgroundColor: rankMeta.color }}
                        />
                      </div>

                      {/* 5-Tier Perks Strip */}
                      <div className="mt-3 grid grid-cols-1 gap-1.5 sm:grid-cols-5">
                        {([1, 2, 3, 4, 5] as BondRank[]).map((rk) => {
                          const meta = BOND_RANK_META[rk];
                          const unlocked = rk <= bondRank;
                          return (
                            <div
                              key={rk}
                              className={`rounded-xl border p-2 transition ${
                                unlocked
                                  ? 'border-[var(--border-strong)] bg-[var(--bg-surface)]'
                                  : 'border-dashed border-[var(--border-subtle)] bg-[var(--bg-canvas)]/45 opacity-60'
                              }`}
                            >
                              <div className="flex items-center justify-between text-[10px] font-bold">
                                <span style={{ color: unlocked ? meta.color : 'var(--text-muted)' }}>
                                  R{rk}
                                </span>
                                <span className="text-[9px] text-[var(--text-muted)]">
                                  {unlocked ? '✓' : `🔒 ${meta.minAffinity}+`}
                                </span>
                              </div>
                              <div className="mt-0.5 text-[10px] font-semibold leading-tight text-[var(--text-primary)]">
                                {meta.perkTitle}
                              </div>
                              <div className="mt-0.5 text-[9px] leading-snug text-[var(--text-muted)]">
                                {meta.perkSummary}
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* Rank 3 Exclusive Bond Passive & Rank 5 Shield Status */}
                      <div className="mt-3 grid gap-2 sm:grid-cols-2">
                        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-[11px]">
                          <div className="flex items-center justify-between font-semibold text-[var(--text-primary)]">
                            <span>Passiva Exclusiva (R3) · {bondPassive.name}</span>
                            <span className="text-[9px] font-bold text-[var(--accent)]">
                              {bondRank >= 3 ? 'ATIVA' : 'Rank 3'}
                            </span>
                          </div>
                          <p className="mt-0.5 text-[10px] text-[var(--text-muted)]">
                            {bondRank >= 3
                              ? bondPassive.description
                              : `${bondPassive.description} (Desbloqueia em Rank 3 · Afinidade +50)`}
                          </p>
                        </div>

                        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-[11px]">
                          <div className="flex items-center justify-between font-semibold text-[var(--text-primary)]">
                            <span>Escudo de Sacrifício (R5)</span>
                            <span
                              className={`text-[9px] font-bold ${
                                bondRank < 5
                                  ? 'text-[var(--text-muted)]'
                                  : selectedNpc.sacrificeShieldUsed
                                    ? 'text-[var(--warning)]'
                                    : 'text-[var(--success)]'
                              }`}
                            >
                              {bondRank < 5
                                ? 'Rank 5'
                                : selectedNpc.sacrificeShieldUsed
                                  ? 'Usado hoje'
                                  : 'Pronto'}
                            </span>
                          </div>
                          <p className="mt-0.5 text-[10px] text-[var(--text-muted)]">
                            Intercepta um golpe fatal de 0 PV em combate, deixando você com 1 PV + Temp HP.
                          </p>
                        </div>
                      </div>

                      {/* Explicit Romance Axis Selector */}
                      {selectedNpc.status === 'alive' && !isEnded && onSetRomanceStatus ? (
                        <div className="mt-3 border-t border-[var(--border-subtle)] pt-3">
                          <div className="mb-1.5 flex items-center justify-between text-[10px]">
                            <span className="font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                              Eixo Romântico (independente da Amizade)
                            </span>
                            <span style={{ color: romMeta.color }} className="font-semibold">
                              {romMeta.hint}
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {(
                              ['none', 'flirt', 'dating', 'exclusive', 'open', 'broken'] as RomanceStatus[]
                            ).map((st) => {
                              const meta = ROMANCE_STATUS_META[st];
                              const isActive = romanceStatus === st;
                              return (
                                <button
                                  key={st}
                                  type="button"
                                  onClick={() => onSetRomanceStatus(selectedNpc.id, st)}
                                  style={
                                    isActive
                                      ? { color: meta.color, backgroundColor: meta.bg, borderColor: meta.color }
                                      : undefined
                                  }
                                  className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                                    isActive
                                      ? ''
                                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                                  }`}
                                >
                                  {meta.label}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ) : null}
                    </div>

                    {/* 3-Act Personal Loyalty Arc */}
                    <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <Sparkles className="h-3.5 w-3.5 text-[#a78bfa]" />
                            <h4 className="text-xs font-bold text-[var(--text-primary)]">
                              Arco Pessoal de Lealdade · {personalArc.title}
                            </h4>
                          </div>
                          <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                            {bondRank >= 2 || personalArc.stage !== 'locked'
                              ? personalArc.secretHint
                              : 'Alcance Rank 2 (Afinidade +25) ou converse na fogueira para revelar o dilema pessoal deste aliado.'}
                          </p>
                        </div>
                        <span
                          className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                            personalArc.stage === 'completed'
                              ? 'bg-[#22c55e]/15 text-[#22c55e]'
                              : personalArc.stage === 'quest_active'
                                ? 'bg-[#f59e0b]/15 text-[#f59e0b]'
                                : personalArc.stage === 'secret_known'
                                  ? 'bg-[#a78bfa]/15 text-[#a78bfa]'
                                  : 'bg-[var(--bg-surface)] text-[var(--text-muted)]'
                          }`}
                        >
                          {personalArc.stage === 'completed'
                            ? 'Arco Concluído ✓'
                            : personalArc.stage === 'quest_active'
                              ? 'Missão Ativa'
                              : personalArc.stage === 'secret_known'
                                ? 'Segredo Descoberto'
                                : 'Bloqueado (R2)'}
                        </span>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-2.5">
                        <span className="text-[11px] text-[var(--text-muted)]">
                          Recompensa:{' '}
                          <strong className="text-[var(--text-primary)]">
                            {personalArc.rewardTrait ?? `Elo de ${selectedNpc.name}`}
                          </strong>{' '}
                          · +15 Afinidade · +200 XP · Desbloqueia Ranks 4–5
                        </span>

                        {selectedNpc.status === 'alive' && !isEnded && onAdvancePersonalArc ? (
                          personalArc.stage === 'locked' || personalArc.stage === 'secret_known' ? (
                            <button
                              type="button"
                              onClick={() => onAdvancePersonalArc(selectedNpc.id)}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-[#a78bfa]/55 bg-[#a78bfa]/15 px-3 py-1.5 text-xs font-semibold text-[#c4b5fd] transition hover:bg-[#a78bfa]/25"
                            >
                              <Sparkles className="h-3.5 w-3.5" />
                              <span>Iniciar Missão de Lealdade</span>
                            </button>
                          ) : personalArc.stage === 'quest_active' ? (
                            <button
                              type="button"
                              onClick={() => onAdvancePersonalArc(selectedNpc.id)}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-[#22c55e]/55 bg-[#22c55e]/15 px-3 py-1.5 text-xs font-semibold text-[#4ade80] transition hover:bg-[#22c55e]/25"
                            >
                              <Check className="h-3.5 w-3.5" />
                              <span>Concluir Arco (+15 Afin. · +200 XP)</span>
                            </button>
                          ) : null
                        ) : null}
                      </div>
                    </div>

                    {/* Appearance, Personality & Notes */}
                    {(selectedNpc.appearance ||
                      selectedNpc.personality ||
                      selectedNpc.notes) ? (
                      <div className="grid gap-3 sm:grid-cols-2">
                        {selectedNpc.appearance ? (
                          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5">
                            <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--accent)]">
                              Aparência & Presença
                            </div>
                            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                              {selectedNpc.appearance}
                            </p>
                          </div>
                        ) : null}
                        {(selectedNpc.personality || selectedNpc.notes) ? (
                          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5">
                            <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--accent)]">
                              Personalidade & Notas
                            </div>
                            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                              {selectedNpc.personality || selectedNpc.notes}
                            </p>
                          </div>
                        ) : null}
                      </div>
                    ) : null}

                    {/* BG3 Companion Stats, XP Leveling, ASI & Equipment */}
                    {(() => {
                      const ruleset = isDndRuleset(campaign) ? 'dnd5e_2024' : 'mythos_legacy';
                      const combatProf = computeNpcCombatProfile(
                        selectedNpc,
                        ruleset,
                        campaign.difficulty,
                      );
                      const npcLevel = combatProf.level;
                      const npcXp = selectedNpc.xp ?? 0;
                      const npcNextXp =
                        selectedNpc.xpToNextLevel ?? getXpDeltaForRuleset(npcLevel, ruleset);
                      const npcXpPct =
                        npcLevel >= MAX_LEVEL
                          ? 100
                          : Math.max(0, Math.min(100, Math.round((npcXp / Math.max(1, npcNextXp)) * 100)));
                      const freePts = selectedNpc.attributePoints ?? 0;
                      const npcGear = selectedNpc.equippedItems ?? [];
                      const playerEquipable = campaign.player.inventory.filter(
                        (i) => Boolean(i.equipSlot) && i.storage !== 'vehicle',
                      );

                      return (
                        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4">
                          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
                              <Sparkles className="h-3.5 w-3.5" />
                              Status BG3 · Nível {npcLevel}
                              {npcLevel < MAX_LEVEL ? (
                                <span className="font-mono-tech rounded bg-[var(--bg-surface)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--text-secondary)]">
                                  {npcXp}/{npcNextXp} XP
                                </span>
                              ) : (
                                <span className="rounded bg-[#fbbf24]/20 px-1.5 py-0.5 text-[10px] font-bold text-[#fbbf24]">
                                  MÁXIMO
                                </span>
                              )}
                            </span>

                            <div className="flex flex-wrap items-center gap-1.5">
                              {!isEnded && onAwardCompanionXp && npcLevel < MAX_LEVEL ? (
                                <button
                                  type="button"
                                  onClick={() => onAwardCompanionXp(selectedNpc.id, 150)}
                                  title="Concede +150 XP de treinamento tático ao companheiro"
                                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--accent)] transition hover:brightness-110"
                                >
                                  <TrendingUp className="h-3 w-3" />
                                  <span>+150 XP Treino</span>
                                </button>
                              ) : null}
                              {!isEnded &&
                              onSyncCompanionLevel &&
                              npcLevel < campaign.player.level ? (
                                <button
                                  type="button"
                                  onClick={() => onSyncCompanionLevel(selectedNpc.id)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-sky-400/45 bg-sky-500/15 px-2 py-0.5 text-[10px] font-semibold text-sky-300 transition hover:brightness-110"
                                >
                                  <Award className="h-3 w-3" />
                                  <span>Igualar Nv.{campaign.player.level}</span>
                                </button>
                              ) : null}
                            </div>
                          </div>

                          {/* XP Bar */}
                          <div className="mb-3 h-2 overflow-hidden rounded-full bg-[var(--bg-canvas)]">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-[var(--accent)] to-[#fbbf24] transition-all duration-500"
                              style={{ width: `${npcXpPct}%` }}
                            />
                          </div>

                          {/* Live Derived Combat Stats */}
                          <div className="mb-3 flex flex-wrap gap-1.5 text-[11px]">
                            <span className="font-mono-tech inline-flex items-center gap-1 rounded-lg border border-[var(--success)]/35 bg-[var(--success)]/10 px-2 py-1 font-semibold text-[var(--success)]">
                              <Activity className="h-3 w-3" />
                              PV {npcVigor}/{combatProf.maxHp}
                            </span>
                            <span className="font-mono-tech inline-flex items-center gap-1 rounded-lg border border-sky-400/35 bg-sky-500/12 px-2 py-1 font-semibold text-sky-300">
                              <Shield className="h-3 w-3" />
                              CA {combatProf.ac}
                            </span>
                            <span className="font-mono-tech inline-flex items-center gap-1 rounded-lg border border-amber-400/35 bg-amber-500/12 px-2 py-1 font-semibold text-amber-300">
                              <Sword className="h-3 w-3" />
                              Acerto +{combatProf.attackBonus} · {combatProf.damageDice}
                            </span>
                            <span className="font-mono-tech inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 text-[var(--text-secondary)]">
                              Prof. +{combatProf.pb}
                            </span>
                          </div>

                          {freePts > 0 && !isEnded ? (
                            <div className="mb-3 flex items-center justify-between rounded-xl border border-[#fbbf24]/55 bg-[#fbbf24]/15 px-3 py-2 text-xs font-semibold text-[#fbbf24]">
                              <span>✨ Pontos de Atributo (ASI) disponíveis para evoluir!</span>
                              <span className="font-mono-tech">+{freePts} pts</span>
                            </div>
                          ) : null}

                          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                            {ATTRIBUTE_KEYS.map((k) => {
                              const effVal = combatProf.effectiveAttrs[k] ?? attrs[k] ?? 10;
                              const baseVal = attrs[k] ?? 10;
                              const mod = getAttributeModifier(effVal);
                              const isAssist = k === assistAttr;
                              const canSpend =
                                freePts > 0 &&
                                baseVal < NATURAL_ATTRIBUTE_CAP &&
                                !isEnded &&
                                Boolean(onSpendCompanionAttributePoint);
                              return (
                                <div
                                  key={k}
                                  className={`flex flex-col items-center rounded-xl border px-2 py-2 text-center ${
                                    isAssist
                                      ? 'border-[var(--success)]/60 bg-[var(--success)]/10'
                                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]'
                                  }`}
                                >
                                  <span className="text-[10px] font-bold text-[var(--text-muted)]">
                                    {ATTRIBUTE_META[k].short[language]}
                                  </span>
                                  <span className="font-display text-base font-bold text-[var(--text-primary)]">
                                    {formatModifier(mod)}
                                  </span>
                                  <span className="font-mono-tech text-[10px] text-[var(--text-secondary)]">
                                    {effVal}
                                    {effVal > baseVal ? (
                                      <span className="ml-0.5 text-[var(--success)]">
                                        (+{effVal - baseVal})
                                      </span>
                                    ) : null}
                                  </span>
                                  {canSpend ? (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        onSpendCompanionAttributePoint?.(selectedNpc.id, k)
                                      }
                                      className="mt-1 w-full rounded-md bg-[#fbbf24] py-0.5 text-[10px] font-bold text-[#111] hover:brightness-110"
                                    >
                                      +1
                                    </button>
                                  ) : null}
                                </div>
                              );
                            })}
                          </div>

                          {/* Companion Gear Management */}
                          <div className="mt-3.5 border-t border-[var(--border-subtle)] pt-3">
                            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                              <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                                Equipamento do Companheiro ({npcGear.length})
                              </span>
                              {!isEnded && onEquipItemToNpc && playerEquipable.length > 0 ? (
                                <button
                                  type="button"
                                  onClick={() => setEquipPickerOpen((v) => !v)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2 py-1 text-[10px] font-semibold text-[var(--accent)] hover:border-[var(--accent)]"
                                >
                                  <Sword className="h-3 w-3" />
                                  <span>{equipPickerOpen ? 'Fechar Mochila' : 'Equipar da Mochila'}</span>
                                </button>
                              ) : null}
                            </div>

                            {npcGear.length > 0 ? (
                              <div className="flex flex-wrap gap-1.5">
                                {npcGear.map((g) => (
                                  <div
                                    key={g.id}
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] text-[var(--text-primary)]"
                                  >
                                    <span
                                      className="font-semibold"
                                      style={{ color: RARITY_META[g.rarity ?? 'common'].color }}
                                    >
                                      {g.name}
                                    </span>
                                    {g.dndStats?.weaponDice ? (
                                      <span className="font-mono-tech text-[9px] text-amber-300">
                                        {g.dndStats.weaponDice}
                                      </span>
                                    ) : null}
                                    {g.dndStats?.armorBaseAc ? (
                                      <span className="font-mono-tech text-[9px] text-sky-300">
                                        CA {g.dndStats.armorBaseAc}
                                      </span>
                                    ) : null}
                                    {g.dndStats?.acBonus ? (
                                      <span className="font-mono-tech text-[9px] text-sky-300">
                                        +{g.dndStats.acBonus} CA
                                      </span>
                                    ) : null}
                                    {!isEnded && onUnequipItemFromNpc ? (
                                      <button
                                        type="button"
                                        onClick={() => onUnequipItemFromNpc(selectedNpc.id, g.id)}
                                        title="Devolver para a mochila"
                                        className="ml-0.5 text-[var(--text-muted)] hover:text-[var(--danger)]"
                                      >
                                        <X className="h-3 w-3" />
                                      </button>
                                    ) : null}
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <p className="text-[11px] text-[var(--text-muted)]">
                                Usando equipamento padrão de {selectedNpc.role}. Equipe armas, armaduras ou acessórios da sua mochila para turbinar os status na Arena.
                              </p>
                            )}

                            {equipPickerOpen && playerEquipable.length > 0 && onEquipItemToNpc ? (
                              <div className="mt-2 flex max-h-28 flex-wrap gap-1.5 overflow-y-auto rounded-xl border border-[var(--accent)]/35 bg-[var(--bg-surface)] p-2">
                                {playerEquipable.map((it) => (
                                  <button
                                    key={it.id}
                                    type="button"
                                    onClick={() => {
                                      onEquipItemToNpc(selectedNpc.id, it.id);
                                      setEquipPickerOpen(false);
                                    }}
                                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 text-[10px] font-medium text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                                  >
                                    + {it.name}
                                  </button>
                                ))}
                              </div>
                            ) : null}
                          </div>

                          <div className="mt-3.5 grid gap-3 border-t border-[var(--border-subtle)] pt-3 sm:grid-cols-2">
                            <div>
                              <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                                Habilidades
                              </div>
                              <div className="flex flex-wrap gap-1.5">
                                {(selectedNpc.skills ?? []).length > 0 ? (
                                  selectedNpc.skills!.map((sk) => (
                                    <span
                                      key={sk}
                                      className="rounded-lg border border-[var(--accent)]/35 bg-[var(--accent-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--accent)]"
                                    >
                                      {sk}
                                    </span>
                                  ))
                                ) : (
                                  <span className="text-[11px] text-[var(--text-muted)]">
                                    Clique em <strong>Editar Ficha</strong> ou interaja para revelar habilidades.
                                  </span>
                                )}
                              </div>
                            </div>

                            <div>
                              <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                                Traços & Preferências
                              </div>
                              <div className="flex flex-wrap gap-1.5">
                                {(selectedNpc.traits ?? []).map((t) => (
                                  <span
                                    key={t}
                                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 text-[11px] text-[var(--text-secondary)]"
                                  >
                                    {t}
                                  </span>
                                ))}
                                {(selectedNpc.likes ?? []).map((l) => (
                                  <span
                                    key={l}
                                    className="inline-flex items-center gap-1 rounded-lg bg-[var(--success)]/12 px-2 py-0.5 text-[10px] font-medium text-[var(--success)]"
                                  >
                                    <ThumbsUp className="h-2.5 w-2.5" />
                                    {l}
                                  </span>
                                ))}
                                {(selectedNpc.dislikes ?? []).map((d) => (
                                  <span
                                    key={d}
                                    className="inline-flex items-center gap-1 rounded-lg bg-[var(--danger)]/12 px-2 py-0.5 text-[10px] font-medium text-[var(--danger)]"
                                  >
                                    <ThumbsDown className="h-2.5 w-2.5" />
                                    {d}
                                  </span>
                                ))}
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })()}

                    {/* Bond Memories Timeline */}
                    <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4">
                      <div className="mb-2.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                        Memórias & Histórico do Vínculo (
                        {(selectedNpc.bondMemories ?? []).length})
                      </div>
                      {(selectedNpc.bondMemories ?? []).length === 0 ? (
                        <p className="text-xs text-[var(--text-muted)]">
                          Momentos marcantes, aprovações e presentes com {selectedNpc.name} ficarão registrados aqui.
                        </p>
                      ) : (
                        <div className="space-y-2">
                          {selectedNpc.bondMemories!.map((mem, i) => (
                            <div
                              key={i}
                              className="flex items-start justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs"
                            >
                              <span className="text-[var(--text-primary)]">
                                {mem.approved === true ? '♥ ' : mem.approved === false ? '✕ ' : '• '}
                                {mem.text}
                              </span>
                              <span className="font-mono-tech shrink-0 text-[10px] text-[var(--text-muted)]">
                                T{mem.turn}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })()
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
}
