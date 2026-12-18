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
import {
  getBondRankText,
  getRarityLabel,
  getRelationshipLabel,
  getRomanceText,
} from '../i18n/catalogLocalizers';
import { pickLang } from '../i18n/pure';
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
  onOpenPartyBuild?: (npcId: string) => void;
  onOpenNpcRespec?: (npcId: string) => void;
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
  onOpenPartyBuild,
  onOpenNpcRespec,
}: RelationshipsModalProps) {
  const t = (pt: string, en: string, fr: string) => pickLang(language, pt, en, fr);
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
                  title={t('Quer conversar na pausa/fogueira', 'Wants to talk at rest/campfire', 'Souhaite parler au repos / feu de camp')}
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
                {getRelationshipLabel(npc.relationship ?? 'stranger', language)}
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
      aria-label={t('Companheiros e Relacionamentos', 'Companions & Relationships', 'Compagnons & Relations')}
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
                {t('Companheiros & Relacionamentos', 'Companions & Relationships', 'Compagnons & Relations')}
              </h2>
              <p className="text-[11px] text-[var(--text-muted)]">
                {t('Grupo ativo:', 'Active party:', 'Groupe actif :')} {partyNpcs.length}/{MAX_PARTY_SIZE} · {sortedNpcs.length}{' '}
                {sortedNpcs.length === 1
                  ? t('pessoa conhecida', 'known person', 'personne connue')
                  : t('pessoas conhecidas', 'known people', 'personnes connues')}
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
                <span>{t('Fichas', 'Sheets', 'Fiches')}</span>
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
                <span>{t('Teia SVG', 'Relationship Web', 'Réseau SVG')}</span>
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
              {t('Nenhum personagem encontrado ainda', 'No characters met yet', 'Aucun personnage rencontré pour le moment')}
            </h3>
            <p className="mt-1 max-w-sm text-xs text-[var(--text-secondary)]">
              {t(
                'Conforme você conhece pessoas, faz aliados ou inicia romances na história, as fichas BG3 completas, atributos e vínculos aparecem aqui.',
                'As you meet people, recruit allies, or spark romances in the story, full BG3 sheets, attributes, and bonds appear here.',
                'À mesure que vous rencontrez des gens, recrutez des alliés ou nouez des romances, les fiches BG3 complètes et liens s’affichent ici.',
              )}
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
            const peerEdges = derivePeerRelations(webNpcs, language);

            return (
              <div className="relative flex flex-1 flex-col overflow-hidden bg-[var(--bg-canvas)]">
                <svg
                  viewBox="0 0 800 440"
                  className="flex-1"
                  role="img"
                  aria-label={t('Teia interativa de vínculos e relacionamentos', 'Interactive bond and relationship web', 'Toile interactive des liens et relations')}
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
                            {getRelationshipLabel(npc.relationship ?? 'stranger', language)} ({(npc.affinity ?? 0) >= 0 ? '+' : ''}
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
                      {t('VOCÊ', 'YOU', 'VOUS')}
                    </text>
                  </g>
                </svg>
                <div className="flex flex-wrap items-center justify-center gap-3 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-5 py-2.5 text-[11px] text-[var(--text-secondary)]">
                  <span>{t('Clique em um aliado para abrir a Ficha & Elo R1–R5.', 'Click an ally to open their Sheet & Bond R1–R5.', 'Cliquez sur un allié pour ouvrir sa fiche et lien R1–R5.')}</span>
                  <span className="inline-flex items-center gap-1 text-[#22c55e]">
                    ● {t('Camaradagem NPC×NPC', 'NPC×NPC Camaraderie', 'Camaraderie PNJ×PNJ')}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[#f59e0b]">
                    ● {t('Atrito / Rivalidade', 'Friction / Rivalry', 'Friction / Rivalité')}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[#ec4899]">
                    ● {t('Ciúme / Triângulo', 'Jealousy / Triangle', 'Jalousie / Triangle')}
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
                    {t('No Seu Grupo', 'In Your Party', 'Dans votre groupe')} ({partyNpcs.length}/{MAX_PARTY_SIZE})
                  </h3>
                  <div className="space-y-2">{partyNpcs.map(renderNpcRow)}</div>
                </div>
              ) : null}

              {otherNpcs.length > 0 ? (
                <div>
                  <h3 className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    {t('Conhecidos & Vínculos', 'Acquaintances & Bonds', 'Connaissances & Liens')} ({otherNpcs.length})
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
                const rankText = getBondRankText(bondRank, language);
                const rankInfo = getNextBondRankInfo(selectedNpc, language);
                const romanceStatus = inferEffectiveRomanceStatus(selectedNpc);
                const romMeta = ROMANCE_STATUS_META[romanceStatus];
                const romText = getRomanceText(romanceStatus, language);
                const bondPassive = resolveBondPassive(selectedNpc, language);
                const personalArc = resolveCompanionPersonalArc(
                  selectedNpc,
                  campaign.world.primaryTheme,
                  language,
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
                                  ? t('Gerando...', 'Generating...', 'Génération...')
                                  : selectedNpc.portraitUrl
                                    ? t('Novo Retrato', 'New Portrait', 'Nouveau portrait')
                                    : t('Retrato', 'Portrait', 'Portrait')}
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
                                  R{bondRank} · {rankText.title}
                                </span>
                                <span
                                  className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                                  style={{ color: rel.color, backgroundColor: rel.bg }}
                                >
                                  {getRelationshipLabel(selectedNpc.relationship ?? 'stranger', language)}
                                </span>
                                {romanceStatus !== 'none' ? (
                                  <span
                                    className="rounded-full px-2 py-0.5 text-[10px] font-bold"
                                    style={{ color: romMeta.color, backgroundColor: romMeta.bg }}
                                  >
                                    ♥ {romText.label}
                                  </span>
                                ) : null}
                                {selectedNpc.inParty ? (
                                  <span className="rounded-full bg-[var(--success)]/15 px-2 py-0.5 text-[10px] font-bold text-[var(--success)]">
                                    {t('NO GRUPO', 'IN PARTY', 'DANS LE GROUPE')}
                                  </span>
                                ) : null}
                              </div>
                              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                                {selectedNpc.role}
                                {selectedNpc.currentMood
                                  ? ` · ${t('Humor:', 'Mood:', 'Humeur :')} ${selectedNpc.currentMood}`
                                  : ''}
                              </p>
                            </div>

                            {!isEnded ? (
                              <div className="flex flex-wrap items-center gap-1.5">
                                {onOpenNpcRespec && isDndRuleset(campaign) ? (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      onClose();
                                      onOpenNpcRespec(selectedNpc.id);
                                    }}
                                    className="inline-flex items-center gap-1 rounded-xl border border-amber-400/50 bg-amber-500/15 px-2.5 py-1.5 text-[11px] font-semibold text-amber-200 transition hover:brightness-110"
                                  >
                                    <Sparkles className="h-3 w-3" />
                                    <span>{t('Respec Oficial', 'Official Respec', 'Respec Officiel')}</span>
                                  </button>
                                ) : null}
                                {onOpenPartyBuild ? (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      onOpenPartyBuild(selectedNpc.id);
                                      onClose();
                                    }}
                                    className="inline-flex items-center gap-1 rounded-xl border border-[var(--accent)]/45 bg-[var(--accent-soft)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--accent)] transition hover:brightness-110"
                                  >
                                    <Sword className="h-3 w-3" />
                                    <span>{t('Build & Itens', 'Build & Gear', 'Build & Équipement')}</span>
                                  </button>
                                ) : null}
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
                                  <span>{isEditing ? t('Fechar', 'Close', 'Fermer') : t('Editar Ficha', 'Edit Sheet', 'Éditer fiche')}</span>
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
                                        <span>{t('Remover', 'Remove', 'Retirer')}</span>
                                      </>
                                    ) : (
                                      <>
                                        <UserPlus className="h-3 w-3" />
                                        <span>{t('Chamar p/ Grupo', 'Invite to Party', 'Inviter au groupe')}</span>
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
                              {t('Idade:', 'Age:', 'Âge :')}{' '}
                              <strong>
                                {selectedNpc.age ? `${selectedNpc.age} ${t('anos', 'yrs', 'ans')}` : t('Não definida', 'Unset', 'Non défini')}
                              </strong>
                            </span>
                            <span className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-[var(--text-primary)]">
                              <Ruler className="h-3 w-3 text-[var(--accent)]" />
                              {t('Altura:', 'Height:', 'Taille :')}{' '}
                              <strong>{selectedNpc.height || t('Não definida', 'Unset', 'Non définie')}</strong>
                            </span>
                            <span className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-[var(--success)]">
                              <Shield className="h-3 w-3" />
                              {t('Vantagem 2×d20:', 'Advantage 2×d20:', 'Avantage 2×d20 :')}{' '}
                              <strong>
                                {ATTRIBUTE_META[assistAttr].short[language]}
                              </strong>
                            </span>
                            {campaign.ruleset === 'dnd5e_2024' ? (
                              <span className="font-mono-tech inline-flex items-center gap-1 rounded-lg border border-sky-400/35 bg-sky-500/12 px-2.5 py-1 text-sky-300">
                                {selectedNpc.vigor ?? 10}/{selectedNpc.maxVigor ?? 10} {t('PV', 'HP', 'PV')} · {t('CA', 'AC', 'CA')} {selectedNpc.armorClass ?? 12}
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
                                {t('Afinidade & Vínculo', 'Affinity & Bond', 'Affinité & Lien')}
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
                            {t('Personalizar Ficha & Atributos (salva na memória da IA!)', 'Customize Sheet & Attributes (saved to AI memory!)', 'Personnaliser la fiche & attributs (sauvé en mémoire IA !)')}
                          </div>
                          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
                            <div>
                              <label className="mb-1 block text-[10px] text-[var(--text-muted)]">
                                {t('Nível (1–20)', 'Level (1–20)', 'Niveau (1–20)')}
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
                                {t('Idade', 'Age', 'Âge')}
                              </label>
                              <input
                                type="number"
                                value={draftAge}
                                onChange={(e) => setDraftAge(e.target.value)}
                                placeholder={t('Ex: 26', 'e.g., 26', 'Ex. : 26')}
                                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                              />
                            </div>
                            <div>
                              <label className="mb-1 block text-[10px] text-[var(--text-muted)]">
                                {t('Altura', 'Height', 'Taille')}
                              </label>
                              <input
                                type="text"
                                value={draftHeight}
                                onChange={(e) => setDraftHeight(e.target.value)}
                                placeholder={t('Ex: 1,90m', 'e.g., 6ft 3in', 'Ex. : 1,90m')}
                                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                              />
                            </div>
                            <div>
                              <label className="mb-1 block text-[10px] text-[var(--text-muted)]">
                                {t('Auxílio (Vantagem)', 'Assist (Advantage)', 'Soutien (Avantage)')}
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
                                {t('Relacionamento', 'Relationship', 'Relation')}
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
                                    {getRelationshipLabel(r, language)}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>

                          {/* Editable 6-Attribute BG3 Grid */}
                          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
                            <div className="mb-2 flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                              <span>{t('Atributos do Companheiro (6–20) · PV & CA recalculam ao salvar', 'Companion Attributes (6–20) · HP & AC recalculate on save', 'Attributs du compagnon (6–20) · PV & CA recalculés à la sauvegarde')}</span>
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
                                {t('Papel / Ocupação', 'Role / Occupation', 'Rôle / Occupation')}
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
                                {t('Humor Atual', 'Current Mood', 'Humeur actuelle')}
                              </label>
                              <input
                                type="text"
                                value={draftMood}
                                onChange={(e) => setDraftMood(e.target.value)}
                                placeholder={t('Ex: Apaixonada, Firme, Cautelosa', 'e.g., Affectionate, Steady, Cautious', 'Ex. : Éprise, Déterminée, Prudente')}
                                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                              />
                            </div>
                          </div>

                          <div>
                            <label className="mb-1 block text-[10px] text-[var(--text-muted)]">
                              {t('Aparência Física (usada no Retrato IA!)', 'Physical Appearance (used for AI Portrait!)', 'Apparence physique (utilisée pour le portrait IA !)')}
                            </label>
                            <textarea
                              rows={2}
                              value={draftAppearance}
                              onChange={(e) => setDraftAppearance(e.target.value)}
                              placeholder={t(
                                'Ex: Mulher de 1,90m, cabelos escuros longos, olhar intenso, estilo casual esportivo...',
                                'e.g., 6ft 3in woman, long dark hair, intense gaze, sporty casual style...',
                                'Ex. : Femme d’1,90 m, longs cheveux noirs, regard intense, style sportif décontracté...',
                              )}
                              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                            />
                          </div>

                          <div>
                            <label className="mb-1 block text-[10px] text-[var(--text-muted)]">
                              {t('Personalidade', 'Personality', 'Personnalité')}
                            </label>
                            <input
                              type="text"
                              value={draftPersonality}
                              onChange={(e) => setDraftPersonality(e.target.value)}
                              placeholder={t(
                                'Ex: Protetora, inteligente, bem-humorada sob pressão...',
                                'e.g., Protective, sharp-witted, wry under pressure...',
                                'Ex. : Protectrice, vive d’esprit, drôle sous pression...',
                              )}
                              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                            />
                          </div>

                          <div className="grid gap-2.5 sm:grid-cols-2">
                            <div>
                              <label className="mb-1 block text-[10px] text-[var(--text-muted)]">
                                {t('Habilidades (separadas por vírgula)', 'Skills (comma-separated)', 'Compétences (séparées par des virgules)')}
                              </label>
                              <input
                                type="text"
                                value={draftSkills}
                                onChange={(e) => setDraftSkills(e.target.value)}
                                placeholder={t('Ex: Primeiros Socorros, Persuasão, Direção', 'e.g., First Aid, Persuasion, Driving', 'Ex. : Premiers secours, Persuasion, Conduite')}
                                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                              />
                            </div>
                            <div>
                              <label className="mb-1 block text-[10px] text-[var(--text-muted)]">
                                {t('Traços (separados por vírgula)', 'Traits (comma-separated)', 'Traits (séparés par des virgules)')}
                              </label>
                              <input
                                type="text"
                                value={draftTraits}
                                onChange={(e) => setDraftTraits(e.target.value)}
                                placeholder={t('Ex: Leal, Observadora, Corajosa', 'e.g., Loyal, Observant, Brave', 'Ex. : Loyale, Observatrice, Courageuse')}
                                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                              />
                            </div>
                            <div>
                              <label className="mb-1 block text-[10px] text-[var(--text-muted)]">
                                {t('Gosta de (aprovação)', 'Likes (approval)', 'Aime (approbation)')}
                              </label>
                              <input
                                type="text"
                                value={draftLikes}
                                onChange={(e) => setDraftLikes(e.target.value)}
                                placeholder={t('Ex: Honestidade, Proteger inocentes', 'e.g., Honesty, Protecting innocents', 'Ex. : Honnêteté, Protéger les innocents')}
                                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                              />
                            </div>
                            <div>
                              <label className="mb-1 block text-[10px] text-[var(--text-muted)]">
                                {t('Não gosta de (desaprovação)', 'Dislikes (disapproval)', 'N’aime pas (désapprobation)')}
                              </label>
                              <input
                                type="text"
                                value={draftDislikes}
                                onChange={(e) => setDraftDislikes(e.target.value)}
                                placeholder={t('Ex: Mentiras, Imprudência', 'e.g., Lies, Recklessness', 'Ex. : Mensonges, Imprudence')}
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
                              {t('Cancelar', 'Cancel', 'Annuler')}
                            </button>
                            <button
                              type="button"
                              onClick={saveEdit}
                              className="inline-flex items-center gap-1 rounded-xl bg-[var(--accent)] px-3.5 py-1.5 text-xs font-semibold text-[#111]"
                            >
                              <Check className="h-3.5 w-3.5" />
                              {t('Salvar Ficha', 'Save Sheet', 'Enregistrer')}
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
                            <span>{t('Conversar', 'Talk', 'Parler')}</span>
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
                                <span>{t('Fogueira', 'Campfire', 'Feu de camp')}</span>
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  onBondInteraction(selectedNpc.id, 'spar_train', { narrate: false })
                                }
                                className="inline-flex items-center gap-1.5 rounded-xl border border-[#60a5fa]/50 bg-[#60a5fa]/12 px-3 py-2 text-xs font-semibold text-[#60a5fa] transition hover:bg-[#60a5fa]/20"
                              >
                                <Sword className="h-3.5 w-3.5" />
                                <span>{t('Treino em Dupla (+120 XP)', 'Spar Training (+120 XP)', 'Entraînement (+120 XP)')}</span>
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
                                  <span>{t('Resolver Tensão', 'Resolve Tension', 'Apaiser tension')}</span>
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
                                  ? t('Momento a Dois ♥', 'Quality Time ♥', 'Moment à deux ♥')
                                  : t('Romance ♥', 'Romance ♥', 'Romance ♥')}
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
                            <span>{t('Presentear Item', 'Gift Item', 'Offrir un objet')}</span>
                          </button>
                        </div>
                      ) : null}

                      {/* Gift Picker Tray */}
                      {giftPickerOpen && giftableItems.length > 0 ? (
                        <div className="mt-3 rounded-xl border border-[#fbbf24]/40 bg-[var(--bg-surface)] p-3">
                          <div className="mb-2 flex items-center justify-between text-[11px] font-semibold text-[#fbbf24]">
                            <span>{t(`Escolha um item para presentear ${selectedNpc.name}:`, `Choose an item to gift ${selectedNpc.name}:`, `Choisissez un objet à offrir à ${selectedNpc.name} :`)}</span>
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
                                  ({getRarityLabel(it.rarity ?? 'common', language)})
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
                              {t('Elo de Lealdade', 'Loyalty Bond', 'Lien de loyauté')} · {t('Rank', 'Rank', 'Rang')} {bondRank}/5 ({rankText.title})
                            </span>
                          </div>
                          <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                            {rankInfo.nextRank
                              ? `${t('Próximo:', 'Next:', 'Suivant :')} R${rankInfo.nextRank} (${getBondRankText(rankInfo.nextRank, language).title}) — ${rankInfo.blockerHint ?? t('Pronto', 'Ready', 'Prêt')}`
                              : t('Elo máximo alcançado — todas as vantagens desbloqueadas!', 'Maximum bond reached — all perks unlocked!', 'Lien maximal atteint — tous les avantages débloqués !')}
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
                          const rkLoc = getBondRankText(rk, language);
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
                                {rkLoc.perkTitle}
                              </div>
                              <div className="mt-0.5 text-[9px] leading-snug text-[var(--text-muted)]">
                                {rkLoc.perkSummary}
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* Rank 3 Exclusive Bond Passive & Rank 5 Shield Status */}
                      <div className="mt-3 grid gap-2 sm:grid-cols-2">
                        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-[11px]">
                          <div className="flex items-center justify-between font-semibold text-[var(--text-primary)]">
                            <span>{t('Passiva Exclusiva (R3)', 'Exclusive Passive (R3)', 'Passif exclusif (R3)')} · {bondPassive.name}</span>
                            <span className="text-[9px] font-bold text-[var(--accent)]">
                              {bondRank >= 3 ? t('ATIVA', 'ACTIVE', 'ACTIF') : t('Rank 3', 'Rank 3', 'Rang 3')}
                            </span>
                          </div>
                          <p className="mt-0.5 text-[10px] text-[var(--text-muted)]">
                            {bondRank >= 3
                              ? bondPassive.description
                              : `${bondPassive.description} (${t('Desbloqueia em Rank 3 · Afinidade +50', 'Unlocks at Rank 3 · Affinity +50', 'Débloqué au Rang 3 · Affinité +50')})`}
                          </p>
                        </div>

                        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-[11px]">
                          <div className="flex items-center justify-between font-semibold text-[var(--text-primary)]">
                            <span>{t('Escudo de Sacrifício (R5)', 'Sacrifice Shield (R5)', 'Bouclier du sacrifice (R5)')}</span>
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
                                ? t('Rank 5', 'Rank 5', 'Rang 5')
                                : selectedNpc.sacrificeShieldUsed
                                  ? t('Usado hoje', 'Used today', 'Utilisé ce jour')
                                  : t('Pronto', 'Ready', 'Prêt')}
                            </span>
                          </div>
                          <p className="mt-0.5 text-[10px] text-[var(--text-muted)]">
                            {t(
                              'Intercepta um golpe fatal de 0 PV em combate, deixando você com 1 PV + Temp HP.',
                              'Intercepts a fatal 0 HP blow in combat, leaving you with 1 HP + Temp HP.',
                              'Intercepte un coup fatal à 0 PV au combat, vous laissant à 1 PV + PV temp.',
                            )}
                          </p>
                        </div>
                      </div>

                      {/* Explicit Romance Axis Selector */}
                      {selectedNpc.status === 'alive' && !isEnded && onSetRomanceStatus ? (
                        <div className="mt-3 border-t border-[var(--border-subtle)] pt-3">
                          <div className="mb-1.5 flex items-center justify-between text-[10px]">
                            <span className="font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                              {t('Eixo Romântico (independente da Amizade)', 'Romance Axis (independent of Friendship)', 'Axe romantique (indépendant de l’amitié)')}
                            </span>
                            <span style={{ color: romMeta.color }} className="font-semibold">
                              {romText.hint}
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {(
                              ['none', 'flirt', 'dating', 'exclusive', 'open', 'broken'] as RomanceStatus[]
                            ).map((st) => {
                              const meta = ROMANCE_STATUS_META[st];
                              const stText = getRomanceText(st, language);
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
                                  {stText.label}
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
                              {t('Arco Pessoal de Lealdade', 'Personal Loyalty Arc', 'Arc personnel de loyauté')} · {personalArc.title}
                            </h4>
                          </div>
                          <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                            {bondRank >= 2 || personalArc.stage !== 'locked'
                              ? personalArc.secretHint
                              : t(
                                  'Alcance Rank 2 (Afinidade +25) ou converse na fogueira para revelar o dilema pessoal deste aliado.',
                                  'Reach Rank 2 (+25 Affinity) or talk at camp to reveal this ally’s personal dilemma.',
                                  'Atteignez le Rang 2 (Affinité +25) ou parlez au camp pour révéler le dilemme personnel de cet allié.',
                                )}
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
                            ? t('Arco Concluído ✓', 'Arc Completed ✓', 'Arc terminé ✓')
                            : personalArc.stage === 'quest_active'
                              ? t('Missão Ativa', 'Active Quest', 'Quête active')
                              : personalArc.stage === 'secret_known'
                                ? t('Segredo Descoberto', 'Secret Uncovered', 'Secret découvert')
                                : t('Bloqueado (R2)', 'Locked (R2)', 'Verrouillé (R2)')}
                        </span>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-2.5">
                        <span className="text-[11px] text-[var(--text-muted)]">
                          {t('Recompensa:', 'Reward:', 'Récompense :')}{' '}
                          <strong className="text-[var(--text-primary)]">
                            {personalArc.rewardTrait ?? t(`Elo de ${selectedNpc.name}`, `${selectedNpc.name}'s Bond`, `Lien de ${selectedNpc.name}`)}
                          </strong>{' '}
                          · {t('+15 Afinidade · +200 XP · Desbloqueia Ranks 4–5', '+15 Affinity · +200 XP · Unlocks Ranks 4–5', '+15 Affinité · +200 XP · Débloque Rangs 4–5')}
                        </span>

                        {selectedNpc.status === 'alive' && !isEnded && onAdvancePersonalArc ? (
                          personalArc.stage === 'locked' || personalArc.stage === 'secret_known' ? (
                            <button
                              type="button"
                              onClick={() => onAdvancePersonalArc(selectedNpc.id)}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-[#a78bfa]/55 bg-[#a78bfa]/15 px-3 py-1.5 text-xs font-semibold text-[#c4b5fd] transition hover:bg-[#a78bfa]/25"
                            >
                              <Sparkles className="h-3.5 w-3.5" />
                              <span>{t('Iniciar Missão de Lealdade', 'Start Loyalty Quest', 'Lancer la quête de loyauté')}</span>
                            </button>
                          ) : personalArc.stage === 'quest_active' ? (
                            <button
                              type="button"
                              onClick={() => onAdvancePersonalArc(selectedNpc.id)}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-[#22c55e]/55 bg-[#22c55e]/15 px-3 py-1.5 text-xs font-semibold text-[#4ade80] transition hover:bg-[#22c55e]/25"
                            >
                              <Check className="h-3.5 w-3.5" />
                              <span>{t('Concluir Arco (+15 Afin. · +200 XP)', 'Complete Arc (+15 Affin. · +200 XP)', 'Terminer l’arc (+15 Aff. · +200 XP)')}</span>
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
                              {t('Aparência & Presença', 'Appearance & Presence', 'Apparence & Présence')}
                            </div>
                            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                              {selectedNpc.appearance}
                            </p>
                          </div>
                        ) : null}
                        {(selectedNpc.personality || selectedNpc.notes) ? (
                          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5">
                            <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--accent)]">
                              {t('Personalidade & Notas', 'Personality & Notes', 'Personnalité & Notes')}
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
                              {t('Status BG3 · Nível', 'BG3 Status · Level', 'Statut BG3 · Niveau')} {npcLevel}
                              {npcLevel < MAX_LEVEL ? (
                                <span className="font-mono-tech rounded bg-[var(--bg-surface)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--text-secondary)]">
                                  {npcXp}/{npcNextXp} XP
                                </span>
                              ) : (
                                <span className="rounded bg-[#fbbf24]/20 px-1.5 py-0.5 text-[10px] font-bold text-[#fbbf24]">
                                  {t('MÁXIMO', 'MAX', 'MAX')}
                                </span>
                              )}
                            </span>

                            <div className="flex flex-wrap items-center gap-1.5">
                              {!isEnded && onAwardCompanionXp && npcLevel < MAX_LEVEL ? (
                                <button
                                  type="button"
                                  onClick={() => onAwardCompanionXp(selectedNpc.id, 150)}
                                  title={t('Concede +150 XP de treinamento tático ao companheiro', 'Grants +150 tactical training XP to companion', 'Confère +150 XP d’entraînement tactique au compagnon')}
                                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--accent)] transition hover:brightness-110"
                                >
                                  <TrendingUp className="h-3 w-3" />
                                  <span>{t('+150 XP Treino', '+150 XP Training', '+150 XP Entraîn.')}</span>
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
                                  <span>{t(`Igualar Nv.${campaign.player.level}`, `Match Lv.${campaign.player.level}`, `Aligner Nv.${campaign.player.level}`)}</span>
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
                              {t('PV', 'HP', 'PV')} {npcVigor}/{combatProf.maxHp}
                            </span>
                            <span className="font-mono-tech inline-flex items-center gap-1 rounded-lg border border-sky-400/35 bg-sky-500/12 px-2 py-1 font-semibold text-sky-300">
                              <Shield className="h-3 w-3" />
                              {t('CA', 'AC', 'CA')} {combatProf.ac}
                            </span>
                            <span className="font-mono-tech inline-flex items-center gap-1 rounded-lg border border-amber-400/35 bg-amber-500/12 px-2 py-1 font-semibold text-amber-300">
                              <Sword className="h-3 w-3" />
                              {t('Acerto', 'To Hit', 'Toucher')} +{combatProf.attackBonus} · {combatProf.damageDice}
                            </span>
                            <span className="font-mono-tech inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 text-[var(--text-secondary)]">
                              {t('Prof.', 'Prof.', 'Maîtr.')} +{combatProf.pb}
                            </span>
                          </div>

                          {freePts > 0 && !isEnded ? (
                            <div className="mb-3 flex items-center justify-between rounded-xl border border-[#fbbf24]/55 bg-[#fbbf24]/15 px-3 py-2 text-xs font-semibold text-[#fbbf24]">
                              <span>{t('✨ Pontos de Atributo (ASI) disponíveis para evoluir!', '✨ Attribute Points (ASI) available to allocate!', '✨ Points d’attribut (ASI) disponibles !')}</span>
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
                                {t('Equipamento do Companheiro', 'Companion Gear', 'Équipement du compagnon')} ({npcGear.length})
                              </span>
                              <div className="flex flex-wrap items-center gap-1.5">
                                {onOpenPartyBuild ? (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      onClose();
                                      onOpenPartyBuild(selectedNpc.id);
                                    }}
                                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--accent)] bg-[var(--accent-soft)] px-2.5 py-1 text-[10px] font-semibold text-[var(--accent)] transition hover:brightness-110"
                                  >
                                    <Shield className="h-3 w-3" />
                                    <span>{t('Abrir Paper Doll & Inventário', 'Open Paper Doll & Pack', 'Ouvrir Paper Doll & Sac')}</span>
                                  </button>
                                ) : null}
                                {!isEnded && onEquipItemToNpc && playerEquipable.length > 0 ? (
                                  <button
                                    type="button"
                                    onClick={() => setEquipPickerOpen((v) => !v)}
                                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2 py-1 text-[10px] font-semibold text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                                  >
                                    <Sword className="h-3 w-3" />
                                    <span>{equipPickerOpen ? t('Fechar Mochila', 'Close Pack', 'Fermer le sac') : t('Equipar Rápido', 'Quick Equip', 'Équiper vite')}</span>
                                  </button>
                                ) : null}
                              </div>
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
                                        {t('CA', 'AC', 'CA')} {g.dndStats.armorBaseAc}
                                      </span>
                                    ) : null}
                                    {g.dndStats?.acBonus ? (
                                      <span className="font-mono-tech text-[9px] text-sky-300">
                                        +{g.dndStats.acBonus} {t('CA', 'AC', 'CA')}
                                      </span>
                                    ) : null}
                                    {!isEnded && onUnequipItemFromNpc ? (
                                      <button
                                        type="button"
                                        onClick={() => onUnequipItemFromNpc(selectedNpc.id, g.id)}
                                        title={t('Devolver para a mochila', 'Return to pack', 'Renvoyer dans le sac')}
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
                                {t(
                                  `Usando equipamento padrão de ${selectedNpc.role}. Equipe armas, armaduras ou acessórios da sua mochila para turbinar os status na Arena.`,
                                  `Using default gear for ${selectedNpc.role}. Equip weapons, armor, or accessories from your pack to boost Arena stats.`,
                                  `Utilise l’équipement standard de ${selectedNpc.role}. Équipez armes, armures ou accessoires depuis le sac pour booster ses stats.`,
                                )}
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
                                {t('Habilidades', 'Skills', 'Compétences')}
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
                                    {t(
                                      'Clique em Editar Ficha ou interaja para revelar habilidades.',
                                      'Click Edit Sheet or interact to reveal skills.',
                                      'Cliquez sur Éditer fiche ou interagissez pour révéler les compétences.',
                                    )}
                                  </span>
                                )}
                              </div>
                            </div>

                            <div>
                              <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                                {t('Traços & Preferências', 'Traits & Preferences', 'Traits & Préférences')}
                              </div>
                              <div className="flex flex-wrap gap-1.5">
                                {(selectedNpc.traits ?? []).map((tr) => (
                                  <span
                                    key={tr}
                                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 text-[11px] text-[var(--text-secondary)]"
                                  >
                                    {tr}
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
                        {t('Memórias & Histórico do Vínculo', 'Bond Memories & History', 'Souvenirs & Historique du lien')} (
                        {(selectedNpc.bondMemories ?? []).length})
                      </div>
                      {(selectedNpc.bondMemories ?? []).length === 0 ? (
                        <p className="text-xs text-[var(--text-muted)]">
                          {t(
                            `Momentos marcantes, aprovações e presentes com ${selectedNpc.name} ficarão registrados aqui.`,
                            `Key moments, approvals, and gifts with ${selectedNpc.name} will be logged here.`,
                            `Les moments marquants, approbations et cadeaux avec ${selectedNpc.name} seront consignés ici.`,
                          )}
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
