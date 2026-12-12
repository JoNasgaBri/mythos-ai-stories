import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Car,
  CheckCircle2,
  Coins,
  Compass,
  Crown,
  Dices,
  Flag,
  Flame,
  GitBranch,
  Handshake,
  Heart,
  Loader2,
  MapPin,
  MessageSquare,
  Pencil,
  Plus,
  RefreshCw,
  ScrollText,
  Send,
  Shield,
  Sparkles,
  Swords,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  computeDivisionSummary,
  computeOrgTierFromRenown,
  estimateOperationSuccess,
  evaluateRosterChemistry,
  FACTION_HIERARCHY_STYLE_META,
  FACTION_TREATY_META,
  getDefaultArchetypeForTheme,
  getEffectiveRankTitle,
  getMemberDuty,
  getOrgMembers,
  getOrgRailLabelForTheme,
  ORG_ARCHETYPE_META,
  ORG_DIVISION_META,
  ORG_HIERARCHY_STRUCTURE_META,
  ORG_OPERATION_KIND_META,
  ORG_OUTPOST_SPECIALTY_META,
  ORG_RANK_META,
  ORG_RANK_ORDER,
  resolveFactionHierarchy,
  resolveOrgHierarchy,
} from '../engine/orgSystem';
import {
  ATTRIBUTE_META,
  defaultBaseSuppliesForTheme,
  getSupplyMetaForTheme,
} from '../engine/rpgSystem';
import { fmtNumberForLang, pickLang } from '../i18n/pure';
import {
  getFactionHierarchyText,
  getFactionTreatyText,
  getOrgArchetypeText,
  getOrgDivisionText,
  getOrgOpKindText,
  getOrgOutpostText,
  getOrgPolicyText,
  getOrgRankText,
  getOrgStructureText,
} from '../i18n/catalogLocalizers';
import type {
  Campaign,
  FactionHierarchyStyle,
  FactionRecord,
  FactionStanding,
  FactionTreaty,
  LanguageId,
  LocationRecord,
  OrganizationArchetype,
  OrgDivisionId,
  OrgHierarchyConfig,
  OrgHierarchyStructure,
  OrgOperation,
  OrgOutpostSpecialty,
  OrgPolicies,
  OrgRank,
  OrgRecruitCandidate,
} from '../types/game';

interface OrganizationModalProps {
  open: boolean;
  campaign: Campaign;
  language: LanguageId;
  isBusy: boolean;
  isLoadingRecruits: boolean;
  isLoadingOps: boolean;
  resolvingOpId: string | null;
  lastReportBanner: {
    opTitle: string;
    grade: string;
    rollSummary: string;
    narrativeReport: string;
    squadQuote?: { speaker: string; text: string };
  } | null;
  onClearReportBanner: () => void;
  onClose: () => void;
  onFoundOrganization: (payload: {
    name: string;
    motto: string;
    archetype: OrganizationArchetype;
    founderNpcIds: string[];
  }) => void;
  onUpdatePolicies: (patch: Partial<OrgPolicies>) => void;
  onAssignDivision: (npcId: string, division: OrgDivisionId) => void;
  onPromoteDemoteMember?: (npcId: string, direction: 'promote' | 'demote') => void;
  onUpdateOrgHierarchy?: (patch: Partial<OrgHierarchyConfig>) => void;
  onInviteNpc: (npcId: string, division: OrgDivisionId) => void;
  onDismissMember: (npcId: string) => void;
  onRefreshRecruits: () => void;
  onHireCandidate: (candidate: OrgRecruitCandidate) => void;
  onRefreshOperations: () => void;
  onDispatchSquad: (
    opId: string,
    npcIds: string[],
    vehicleId?: string,
  ) => void;
  onResolveOperation: (opId: string) => void;
  onPlayOperationInChat: (op: OrgOperation) => void;
  onClaimOutpost: (loc: LocationRecord, specialty: OrgOutpostSpecialty) => void;
  onReleaseOutpost: (outpostId: string) => void;
  onSetFactionTreaty: (factionId: string, treaty: FactionTreaty) => void;
  onUpdateFactionHierarchy?: (factionId: string, patch: Partial<FactionRecord>) => void;
  onCreateFaction?: (draft: Omit<FactionRecord, 'id'>) => void;
  onNegotiateFactionInChat: (faction: FactionRecord) => void;
}

type OrgTabId =
  | 'overview'
  | 'hierarchy'
  | 'roster'
  | 'operations'
  | 'outposts'
  | 'diplomacy';

const ALL_HIERARCHY_STRUCTURES: OrgHierarchyStructure[] = [
  'pyramidal',
  'council',
  'cells',
  'meritocracy',
  'feudal',
];

const ALL_FACTION_STYLES: FactionHierarchyStyle[] = [
  'guild',
  'military',
  'monarchy',
  'council',
  'syndicate',
  'corporate',
  'cult',
];

const ALL_ARCHETYPES: OrganizationArchetype[] = [
  'mercenary',
  'community',
  'guild',
  'syndicate',
  'militia',
  'caravan',
];

const ALL_DIVISIONS: OrgDivisionId[] = [
  'security',
  'intel',
  'logistics',
  'medical',
  'diplomacy',
  'reserve',
];

const ALL_OUTPOST_SPECIALTIES: OrgOutpostSpecialty[] = [
  'food',
  'fuel',
  'materials',
  'meds',
  'intel',
  'income',
];

const DUTY_BADGE = {
  available: { pt: 'Na Base', en: 'At Base', fr: 'À la Base', color: '#4ade80' },
  in_party: { pt: 'Com Você', en: 'In Party', fr: 'Avec Vous', color: '#38bdf8' },
  on_mission: { pt: 'Em Missão', en: 'On Mission', fr: 'En Mission', color: '#fbbf24' },
  injured: { pt: 'Ferido', en: 'Injured', fr: 'Blessé', color: '#f472b6' },
  captured: { pt: 'Capturado!', en: 'Captured!', fr: 'Capturé !', color: '#f87171' },
} as const;

const DIFF_LABEL = {
  low: { pt: 'Baixa', en: 'Low', fr: 'Faible', color: '#4ade80' },
  medium: { pt: 'Média', en: 'Medium', fr: 'Moyenne', color: '#fbbf24' },
  high: { pt: 'Alta', en: 'High', fr: 'Élevée', color: '#fb923c' },
  extreme: { pt: 'Extrema', en: 'Extreme', fr: 'Extrême', color: '#f87171' },
} as const;

export function OrganizationModal({
  open,
  campaign,
  language,
  isBusy,
  isLoadingRecruits,
  isLoadingOps,
  resolvingOpId,
  lastReportBanner,
  onClearReportBanner,
  onClose,
  onFoundOrganization,
  onUpdatePolicies,
  onAssignDivision,
  onPromoteDemoteMember,
  onUpdateOrgHierarchy,
  onInviteNpc,
  onDismissMember,
  onRefreshRecruits,
  onHireCandidate,
  onRefreshOperations,
  onDispatchSquad,
  onResolveOperation,
  onPlayOperationInChat,
  onClaimOutpost,
  onReleaseOutpost,
  onSetFactionTreaty,
  onUpdateFactionHierarchy,
  onCreateFaction,
  onNegotiateFactionInChat,
}: OrganizationModalProps) {
  const t = (pt: string, en: string, fr: string) => pickLang(language, pt, en, fr);
  const standingLabel = (st: FactionStanding) =>
    st === 'allied'
      ? t('Aliada', 'Allied', 'Alliée')
      : st === 'wary'
        ? t('Cautelosa', 'Wary', 'Méfiante')
        : st === 'hostile'
          ? t('Hostil', 'Hostile', 'Hostile')
          : t('Neutra', 'Neutral', 'Neutre');

  const org = campaign.organization;
  const currencyLabel = campaign.player.currency?.label ?? t('Ouro', 'Gold', 'Or');
  const currencyAmount = campaign.player.currency?.amount ?? 0;
  const supplyMeta = getSupplyMetaForTheme(campaign.world.primaryTheme, language);
  const supplies =
    campaign.stronghold?.supplies ??
    defaultBaseSuppliesForTheme(campaign.world.primaryTheme);
  const vehicles = campaign.stronghold?.vehicles ?? [];

  // Founding wizard local state
  const defaultArch = getDefaultArchetypeForTheme(campaign.world.primaryTheme);
  const locOrigin = campaign.currentLocation.split(',')[0] || campaign.world.title;
  const [draftName, setDraftName] = useState(
    language === 'en'
      ? `Vanguard of ${locOrigin}`
      : language === 'fr'
        ? `Avant-Garde de ${locOrigin}`
        : `Vanguarda de ${locOrigin}`,
  );
  const [draftMotto, setDraftMotto] = useState(
    t(
      'Unidos sob qualquer tempestade.',
      'United through any storm.',
      'Unis sous toute tempête.',
    ),
  );
  const [draftArchetype, setDraftArchetype] =
    useState<OrganizationArchetype>(defaultArch);
  const [founderIds, setFounderIds] = useState<string[]>(() =>
    campaign.codex.npcs
      .filter((n) => n.status === 'alive' && (n.inParty || n.stance === 'ally'))
      .slice(0, 4)
      .map((n) => n.id),
  );

  // Active dashboard state
  const [activeTab, setActiveTab] = useState<OrgTabId>('overview');
  const [selectedOpId, setSelectedOpId] = useState<string | null>(null);
  const [squadSelection, setSquadSelection] = useState<string[]>([]);
  const [selectedVehicleId, setSelectedVehicleId] = useState<string>('');
  const [outpostSpecByLoc, setOutpostSpecByLoc] = useState<
    Record<string, OrgOutpostSpecialty>
  >({});
  const [showRankTitlesEditor, setShowRankTitlesEditor] = useState(false);

  // Faction hierarchy & creation UI state
  const [showNewFactionForm, setShowNewFactionForm] = useState(false);
  const [newFacName, setNewFacName] = useState('');
  const [newFacDesc, setNewFacDesc] = useState('');
  const [newFacInfluence, setNewFacInfluence] = useState(() =>
    t('Regional', 'Regional', 'Régionale'),
  );
  const [newFacStyle, setNewFacStyle] = useState<FactionHierarchyStyle>('guild');
  const [newFacLeader, setNewFacLeader] = useState('');
  const [newFacStanding, setNewFacStanding] = useState<FactionStanding>('neutral');
  const [editingFactionId, setEditingFactionId] = useState<string | null>(null);
  const [editFacStyle, setEditFacStyle] = useState<FactionHierarchyStyle>('guild');
  const [editFacLeaderName, setEditFacLeaderName] = useState('');
  const [editFacLeaderTitle, setEditFacLeaderTitle] = useState('');
  const [editFacRanksCsv, setEditFacRanksCsv] = useState('');
  const [editFacNotes, setEditFacNotes] = useState('');

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const orgMembers = useMemo(
    () => getOrgMembers(campaign.codex.npcs),
    [campaign.codex.npcs],
  );

  const nonMemberAllies = useMemo(
    () =>
      campaign.codex.npcs.filter(
        (n) => !n.orgMember && n.status === 'alive' && n.stance !== 'hostile',
      ),
    [campaign.codex.npcs],
  );

  const divisionSummary = useMemo(
    () =>
      org
        ? computeDivisionSummary(org, campaign.codex.npcs, campaign.codex.factions)
        : null,
    [org, campaign.codex.npcs, campaign.codex.factions],
  );

  const chemistry = useMemo(
    () => (org ? evaluateRosterChemistry(org, campaign.codex.npcs, language) : null),
    [org, campaign.codex.npcs, language],
  );

  const tierInfo = useMemo(
    () => computeOrgTierFromRenown(org?.renown ?? 0),
    [org?.renown],
  );

  const dispatchableMembers = useMemo(
    () =>
      orgMembers.filter((m) => {
        const duty = getMemberDuty(m);
        return duty === 'available' || duty === 'in_party';
      }),
    [orgMembers],
  );

  const selectedOp = useMemo(
    () => org?.operations.find((o) => o.id === selectedOpId) ?? null,
    [org?.operations, selectedOpId],
  );

  const squadNpcs = useMemo(
    () => orgMembers.filter((m) => squadSelection.includes(m.id)),
    [orgMembers, squadSelection],
  );

  const selectedVehicle = useMemo(
    () => vehicles.find((v) => v.id === selectedVehicleId) ?? null,
    [vehicles, selectedVehicleId],
  );

  const opEstimate = useMemo(() => {
    if (!org || !selectedOp) return null;
    return estimateOperationSuccess(
      selectedOp,
      org,
      squadNpcs,
      selectedVehicle,
      campaign.codex.factions,
      language,
    );
  }, [org, selectedOp, squadNpcs, selectedVehicle, campaign.codex.factions, language]);

  if (!open) return null;

  const readyOpsCount =
    org?.operations.filter((o) => o.status === 'ready_to_claim').length ?? 0;
  const activeOpsCount =
    org?.operations.filter((o) => o.status === 'active').length ?? 0;
  const capturedCount = orgMembers.filter(
    (m) => getMemberDuty(m) === 'captured',
  ).length;

  const toggleFounder = (id: string) => {
    setFounderIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const toggleSquadMember = (id: string) => {
    setSquadSelection((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 3) return [...prev.slice(1), id];
      return [...prev, id];
    });
  };

  const claimedLocIds = new Set((org?.outposts ?? []).map((o) => o.locationId));

  return (
    <div
      className="animate-backdrop-in fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-md sm:items-center sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={t('Comando da Organização', 'Organization Command', 'Commandement de l’Organisation')}
    >
      <div
        className="animate-modal-spring flex h-[94dvh] w-full max-w-6xl flex-col overflow-hidden rounded-t-3xl border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-2xl sm:h-[90vh] sm:rounded-3xl"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/80 px-4 py-3 sm:px-5">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--accent)]/40 bg-[var(--accent-soft)] text-[var(--accent)]">
              <Crown className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="truncate font-display text-sm font-semibold text-[var(--text-primary)] sm:text-base">
                {org
                  ? org.name
                  : `${t('Fundar', 'Found', 'Fonder')} ${getOrgRailLabelForTheme(campaign.world.primaryTheme, language)}`}
              </h2>
              <p className="truncate text-[11px] text-[var(--text-muted)]">
                {org
                  ? `${getOrgArchetypeText(org.archetype, language).label} · ${t('Tier', 'Tier', 'Rang')} ${tierInfo.tier} · ${orgMembers.length} ${t('membros', 'members', 'membres')}`
                  : t(
                      'Organize aliados, contrate mercenários, despache esquadrões e controle territórios',
                      'Organize allies, hire mercenaries, dispatch squads, and control territories',
                      'Organisez vos alliés, recrutez des mercenaires, déployez des escouades et contrôlez des territoires',
                    )}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <span className="hidden items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1 text-xs font-semibold text-[#fbbf24] sm:inline-flex">
              <Coins className="h-3.5 w-3.5" />
              <span>
                {fmtNumberForLang(currencyAmount, language)} {currencyLabel}
              </span>
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label={t('Fechar Organização', 'Close Organization', 'Fermer l’Organisation')}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-subtle)] text-[var(--text-muted)] transition hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* FOUNDING WIZARD (1-Screen Quick Setup when no org exists yet) */}
        {!org ? (
          <div className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6">
            <div className="mx-auto max-w-3xl space-y-5">
              <div className="rounded-2xl border border-[var(--accent)]/35 bg-[var(--accent-soft)]/35 p-4">
                <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                  {t('Crie sua própria', 'Create your own', 'Créez votre propre')}{' '}
                  <strong className="text-[var(--text-primary)]">
                    {t(
                      'Guilda, Companhia Mercenária, Comunidade ou Sindicato',
                      'Guild, Mercenary Company, Community, or Syndicate',
                      'Guilde, Compagnie Mercenaire, Communauté ou Syndicat',
                    )}
                  </strong>
                  {t(
                    '. Recrute especialistas, aloque divisões na base, reivindique postos avançados no Atlas e envie esquadrões autônomos em operações paralelas enquanto vive sua história.',
                    '. Recruit specialists, assign base divisions, claim outposts across the Atlas, and dispatch autonomous squads on side operations while you play your story.',
                    '. Recrutez des spécialistes, assignez des divisions à la base, revendiquez des avant-postes sur l’Atlas et envoyez des escouades autonomes en missions parallèles.',
                  )}
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-[var(--text-secondary)]">
                    {t('Nome da Organização', 'Organization Name', 'Nom de l’Organisation')}
                  </span>
                  <input
                    type="text"
                    value={draftName}
                    onChange={(e) => setDraftName(e.target.value)}
                    placeholder={t(
                      'Ex.: Vanguarda de Redland, Companhia Cinza...',
                      'e.g. Redland Vanguard, Grey Company...',
                      'Ex. : Avant-Garde de Redland, Compagnie Grise...',
                    )}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-[16px] text-[var(--text-primary)] outline-none focus:border-[var(--accent)] sm:text-sm"
                  />
                </label>
                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-[var(--text-secondary)]">
                    {t('Lema ou Doutrina', 'Motto or Doctrine', 'Devise ou Doctrine')}
                  </span>
                  <input
                    type="text"
                    value={draftMotto}
                    onChange={(e) => setDraftMotto(e.target.value)}
                    placeholder={t(
                      'Ex.: Ninguém fica para trás.',
                      'e.g. No one gets left behind.',
                      'Ex. : Personne n’est laissé pour compte.',
                    )}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-[16px] text-[var(--text-primary)] outline-none focus:border-[var(--accent)] sm:text-sm"
                  />
                </label>
              </div>

              <div>
                <span className="mb-2 block text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  {t('Escolha o Tipo / Arquétipo', 'Choose Type / Archetype', 'Choisissez le Type / Archétype')}
                </span>
                <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  {ALL_ARCHETYPES.map((arch) => {
                    const metaColor = ORG_ARCHETYPE_META[arch].color;
                    const archText = getOrgArchetypeText(arch, language);
                    const selected = draftArchetype === arch;
                    return (
                      <button
                        key={arch}
                        type="button"
                        onClick={() => setDraftArchetype(arch)}
                        className={`rounded-2xl border p-3.5 text-left transition ${
                          selected
                            ? 'border-[var(--accent)] bg-[var(--accent-soft)]/60 shadow-md'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 hover:border-[var(--border-strong)]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className="font-display text-xs font-bold"
                            style={{ color: metaColor }}
                          >
                            {archText.label}
                          </span>
                          {selected ? (
                            <CheckCircle2 className="h-4 w-4 text-[var(--accent)]" />
                          ) : null}
                        </div>
                        <p className="mt-1 text-[11px] leading-snug text-[var(--text-secondary)]">
                          {archText.tagline}
                        </p>
                        <p className="mt-2 rounded-lg bg-[var(--bg-canvas)]/70 px-2 py-1 text-[10px] font-medium text-[var(--text-primary)]">
                          {archText.bonusLabel}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {campaign.codex.npcs.filter((n) => n.status === 'alive').length >
              0 ? (
                <div>
                  <span className="mb-2 block text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    {t(
                      'Membros Fundadores (Aliados Já Conhecidos)',
                      'Founding Members (Known Allies)',
                      'Membres Fondateurs (Alliés Connus)',
                    )}
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {campaign.codex.npcs
                      .filter(
                        (n) => n.status === 'alive' && n.stance !== 'hostile',
                      )
                      .slice(0, 10)
                      .map((npc) => {
                        const checked = founderIds.includes(npc.id);
                        return (
                          <button
                            key={npc.id}
                            type="button"
                            onClick={() => toggleFounder(npc.id)}
                            className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition ${
                              checked
                                ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                                : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                            }`}
                          >
                            <span>{npc.name}</span>
                            <span className="text-[10px] opacity-70">
                              {npc.role}
                            </span>
                          </button>
                        );
                      })}
                  </div>
                </div>
              ) : null}

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  disabled={!draftName.trim()}
                  onClick={() =>
                    onFoundOrganization({
                      name: draftName.trim(),
                      motto:
                        draftMotto.trim() ||
                        t(
                          'Força, lealdade e propósito.',
                          'Strength, loyalty, and purpose.',
                          'Force, loyauté et dessein.',
                        ),
                      archetype: draftArchetype,
                      founderNpcIds: founderIds,
                    })
                  }
                  className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-3 text-sm font-semibold text-[#111] shadow-lg transition hover:brightness-110 disabled:opacity-45"
                >
                  <Crown className="h-4 w-4" />
                  <span>{t('Fundar Organização', 'Found Organization', 'Fonder l’Organisation')}</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* 6-Tab Horizontal Scrollable Bar (Mobile-First) */}
            <div className="no-scrollbar flex flex-nowrap items-center gap-1.5 overflow-x-auto border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 sm:px-5">
              {(
                [
                  { id: 'overview', label: t('Comando & Leis', 'Command & Laws', 'Commandement & Lois'), icon: Crown },
                  { id: 'hierarchy', label: t('Hierarquia', 'Hierarchy', 'Hiérarchie'), icon: GitBranch },
                  {
                    id: 'roster',
                    label: `${t('Membros', 'Members', 'Membres')} (${orgMembers.length})`,
                    icon: Users,
                    badge: capturedCount > 0 ? capturedCount : undefined,
                  },
                  {
                    id: 'operations',
                    label: t('Esquadrões & Ops', 'Squads & Ops', 'Escouades & Ops'),
                    icon: Swords,
                    badge:
                      readyOpsCount > 0
                        ? readyOpsCount
                        : activeOpsCount > 0
                          ? activeOpsCount
                          : undefined,
                  },
                  {
                    id: 'outposts',
                    label: `${t('Postos', 'Outposts', 'Avant-Postes')} (${org.outposts.length})`,
                    icon: MapPin,
                  },
                  {
                    id: 'diplomacy',
                    label: `${t('Facções', 'Factions', 'Factions')} (${campaign.codex.factions.length})`,
                    icon: Handshake,
                  },
                ] as Array<{
                  id: OrgTabId;
                  label: string;
                  icon: typeof Crown;
                  badge?: number;
                }>
              ).map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition ${
                      active
                        ? 'bg-[var(--accent)] font-semibold text-[#111] shadow-sm'
                        : 'border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/60 text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{tab.label}</span>
                    {tab.badge ? (
                      <span
                        className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold ${
                          active
                            ? 'bg-black/20 text-[#111]'
                            : 'bg-[#fbbf24]/20 text-[#fbbf24]'
                        }`}
                      >
                        {tab.badge}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>

            {/* After-Action Report Banner */}
            {lastReportBanner ? (
              <div className="border-b border-[var(--accent)]/40 bg-[var(--accent-soft)]/40 px-4 py-3 sm:px-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <ScrollText className="h-4 w-4 text-[var(--accent)]" />
                      <span className="font-display text-xs font-bold uppercase tracking-wider text-[var(--accent)]">
                        {t('Relatório de Operação', 'Operation Report', 'Rapport d’Opération')} · {lastReportBanner.opTitle}
                      </span>
                      <span className="font-mono-tech rounded-md bg-[var(--bg-surface)] px-2 py-0.5 text-[10px] font-semibold text-[var(--text-primary)]">
                        {lastReportBanner.rollSummary}
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-[var(--text-primary)]">
                      {lastReportBanner.narrativeReport}
                    </p>
                    {lastReportBanner.squadQuote ? (
                      <p className="text-xs italic text-[var(--text-secondary)]">
                        <strong className="not-italic text-[var(--accent)]">
                          {lastReportBanner.squadQuote.speaker}:
                        </strong>{' '}
                        “{lastReportBanner.squadQuote.text}”
                      </p>
                    ) : null}
                  </div>
                  <button
                    type="button"
                    onClick={onClearReportBanner}
                    className="rounded-lg p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ) : null}

            {/* Tab Viewport */}
            <div className="flex-1 overflow-y-auto overscroll-contain p-3.5 sm:p-5">
              {/* TAB 1B: HIERARCHY & CHAIN OF COMMAND */}
              {activeTab === 'hierarchy' ? (
                (() => {
                  const hier = resolveOrgHierarchy(org);
                  const structColor = ORG_HIERARCHY_STRUCTURE_META[hier.structure].color;
                  const structText = getOrgStructureText(hier.structure, language);
                  const groupedRanks: Array<{ rank: OrgRank; members: typeof orgMembers }> = (
                    ['commander', 'lieutenant', 'specialist', 'member', 'recruit', 'hired_merc'] as OrgRank[]
                  ).map((rk) => ({
                    rank: rk,
                    members: orgMembers.filter((m) => (m.orgRank ?? 'member') === rk),
                  }));

                  return (
                    <div className="space-y-5">
                      {/* Governance Model Selector */}
                      <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <h3 className="font-display text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
                              {t('Estrutura de Poder & Governança', 'Power Structure & Governance', 'Structure de Pouvoir & Gouvernance')}
                            </h3>
                            <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                              {t(
                                'Escolha o modelo hierárquico da sua organização — altera bônus de operação, moral e manutenção.',
                                'Choose your organization’s hierarchy model — alters operation bonuses, morale, and upkeep.',
                                'Choisissez le modèle hiérarchique de votre organisation — modifie les bonus d’opération, le moral et l’entretien.',
                              )}
                            </p>
                          </div>
                          <span
                            className="rounded-full px-2.5 py-1 text-[10px] font-bold"
                            style={{
                              backgroundColor: `${structColor}20`,
                              color: structColor,
                            }}
                          >
                            {t('Ativo:', 'Active:', 'Actif :')} {structText.short}
                          </span>
                        </div>

                        <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                          {ALL_HIERARCHY_STRUCTURES.map((st) => {
                            const smColor = ORG_HIERARCHY_STRUCTURE_META[st].color;
                            const smText = getOrgStructureText(st, language);
                            const isCur = hier.structure === st;
                            return (
                              <button
                                key={st}
                                type="button"
                                onClick={() => onUpdateOrgHierarchy?.({ structure: st })}
                                className={`rounded-xl border p-3 text-left transition ${
                                  isCur
                                    ? 'border-[var(--accent)] bg-[var(--accent-soft)]/60 shadow-sm'
                                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]'
                                }`}
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span
                                    className="font-display text-xs font-bold"
                                    style={{ color: smColor }}
                                  >
                                    {smText.label}
                                  </span>
                                  {isCur ? (
                                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
                                  ) : null}
                                </div>
                                <p className="mt-1 text-[10px] leading-snug text-[var(--text-secondary)]">
                                  {smText.bonusSummary}
                                </p>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Chain of Command Pyramid / Tiers */}
                      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4">
                        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <h3 className="font-display text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
                              {t('Cadeia de Comando & Patentes', 'Chain of Command & Ranks', 'Chaîne de Commandement & Grades')}
                            </h3>
                            <p className="text-[11px] text-[var(--text-muted)]">
                              {t(
                                'Promova oficiais para desbloquear bônus de esquadrão (+1 a +3) e ampliar o poder das divisões.',
                                'Promote officers to unlock squad bonuses (+1 to +3) and expand division power.',
                                'Promeut des officiers pour débloquer des bonus d’escouade (+1 à +3) et accroître la puissance des divisions.',
                              )}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setShowRankTitlesEditor((v) => !v)}
                            className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--accent)] hover:bg-[var(--accent-soft)]"
                          >
                            <Pencil className="h-3 w-3" />
                            <span>
                              {showRankTitlesEditor
                                ? t('Fechar Títulos', 'Close Titles', 'Fermer les Titres')
                                : t('Personalizar Títulos', 'Customize Titles', 'Personnaliser les Titres')}
                            </span>
                          </button>
                        </div>

                        {showRankTitlesEditor ? (
                          <div className="mb-4 grid gap-2 rounded-xl border border-[var(--accent)]/40 bg-[var(--bg-surface)] p-3 sm:grid-cols-2 lg:grid-cols-4">
                            {ORG_RANK_ORDER.map((rk) => (
                              <label key={rk} className="block">
                                <span className="text-[10px] font-semibold text-[var(--text-muted)]">
                                  {t('Patente', 'Rank', 'Grade')} ({getOrgRankText(rk, language).defaultLabel})
                                </span>
                                <input
                                  type="text"
                                  value={hier.rankTitles?.[rk] ?? getEffectiveRankTitle(org, rk, undefined, language)}
                                  onChange={(e) =>
                                    onUpdateOrgHierarchy?.({
                                      rankTitles: { [rk]: e.target.value },
                                    })
                                  }
                                  className="mt-0.5 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                                />
                              </label>
                            ))}
                          </div>
                        ) : null}

                        {/* Supreme Leader Node */}
                        <div className="mb-3 rounded-xl border border-[#fbbf24]/50 bg-[#fbbf24]/10 p-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2.5">
                              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#fbbf24]/25 text-[#fbbf24]">
                                <Crown className="h-4 w-4" />
                              </span>
                              <div>
                                <div className="flex items-center gap-2">
                                  <span className="font-display text-sm font-bold text-[var(--text-primary)]">
                                    {campaign.player.name}
                                  </span>
                                  <span className="rounded-full bg-[#fbbf24]/20 px-2 py-0.5 text-[10px] font-bold text-[#fbbf24]">
                                    {getEffectiveRankTitle(org, 'leader', undefined, language)}
                                  </span>
                                </div>
                                <p className="text-[10px] text-[var(--text-secondary)]">
                                  {t('Topo da Hierarquia', 'Top of Hierarchy', 'Sommet de la Hiérarchie')} · {t('Nv.', 'Lv.', 'Niv.')}{campaign.player.level} · {t('Comando Supremo', 'Supreme Command', 'Commandement Suprême')}
                                </p>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Escalões Inferiores */}
                        <div className="space-y-2.5">
                          {groupedRanks.map(({ rank, members: rankMembers }) => {
                            const rMeta = ORG_RANK_META[rank];
                            const rText = getOrgRankText(rank, language);
                            const title = getEffectiveRankTitle(org, rank, undefined, language);
                            return (
                              <div
                                key={rank}
                                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3"
                              >
                                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                                  <div className="flex items-center gap-2">
                                    <span
                                      className="rounded-md px-2 py-0.5 text-[10px] font-bold uppercase"
                                      style={{
                                        backgroundColor: `${rMeta.color}20`,
                                        color: rMeta.color,
                                      }}
                                    >
                                      {title}
                                    </span>
                                    <span className="text-[10px] text-[var(--text-muted)]">
                                      {rText.description}
                                    </span>
                                  </div>
                                  <span className="font-mono-tech text-[10px] text-[var(--text-secondary)]">
                                    {rankMembers.length} {t('memb.', 'memb.', 'memb.')}
                                  </span>
                                </div>

                                {rankMembers.length === 0 ? (
                                  <p className="text-[11px] italic text-[var(--text-muted)]">
                                    {t(
                                      'Nenhum integrante nesta patente ainda.',
                                      'No members at this rank yet.',
                                      'Aucun membre à ce grade pour le moment.',
                                    )}
                                  </p>
                                ) : (
                                  <div className="flex flex-wrap gap-2">
                                    {rankMembers.map((m) => (
                                      <div
                                        key={m.id}
                                        className="flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs"
                                      >
                                        <div>
                                          <span className="font-semibold text-[var(--text-primary)]">
                                            {m.name}
                                          </span>
                                          <span className="ml-1.5 text-[10px] text-[var(--text-muted)]">
                                            {t('Nv.', 'Lv.', 'Niv.')}{m.level ?? 1} · {getOrgDivisionText(m.orgDivision ?? 'reserve', language).short}
                                          </span>
                                        </div>
                                        {onPromoteDemoteMember ? (
                                          <div className="flex items-center gap-1">
                                            <button
                                              type="button"
                                              disabled={rank === 'commander'}
                                              onClick={() => onPromoteDemoteMember(m.id, 'promote')}
                                              title={t('Promover patente', 'Promote rank', 'Promouvoir le grade')}
                                              className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1 text-[var(--success)] hover:border-[var(--success)] disabled:opacity-30"
                                            >
                                              <ArrowUp className="h-3 w-3" />
                                            </button>
                                            <button
                                              type="button"
                                              disabled={rank === 'recruit'}
                                              onClick={() => onPromoteDemoteMember(m.id, 'demote')}
                                              title={t('Rebaixar patente', 'Demote rank', 'Rétrograder le grade')}
                                              className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1 text-[var(--warning)] hover:border-[var(--warning)] disabled:opacity-30"
                                            >
                                              <ArrowDown className="h-3 w-3" />
                                            </button>
                                          </div>
                                        ) : null}
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* Division Commanders */}
                      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4">
                        <h3 className="font-display text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
                          {t(
                            'Chefes de Divisão (+35% Poder na Divisão)',
                            'Division Chiefs (+35% Division Power)',
                            'Chefs de Division (+35 % Puissance de Division)',
                          )}
                        </h3>
                        <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                          {t(
                            'Nomeie um comandante responsável por cada setor estratégico.',
                            'Appoint a commander in charge of each strategic sector.',
                            'Nommez un commandant responsable de chaque secteur stratégique.',
                          )}
                        </p>
                        <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                          {ALL_DIVISIONS.filter((d) => d !== 'reserve').map((div) => {
                            const dMeta = ORG_DIVISION_META[div];
                            const dText = getOrgDivisionText(div, language);
                            const currentLeaderId = hier.divisionLeaders?.[div] ?? '';
                            return (
                              <div
                                key={div}
                                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5"
                              >
                                <div
                                  className="text-[11px] font-bold"
                                  style={{ color: dMeta.color }}
                                >
                                  {dText.label}
                                </div>
                                <select
                                  value={currentLeaderId}
                                  onChange={(e) =>
                                    onUpdateOrgHierarchy?.({
                                      divisionLeaders: { [div]: e.target.value || undefined },
                                    })
                                  }
                                  className="mt-1.5 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-2 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                                >
                                  <option value="">{t('Sem chefe nomeado', 'No chief appointed', 'Aucun chef nommé')}</option>
                                  {orgMembers.map((m) => (
                                    <option key={m.id} value={m.id}>
                                      {m.name} ({getEffectiveRankTitle(org, m.orgRank ?? 'member', undefined, language)})
                                    </option>
                                  ))}
                                </select>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  );
                })()
              ) : null}

              {/* TAB 1: OVERVIEW & POLICIES */}
              {activeTab === 'overview' && divisionSummary && chemistry ? (
                <div className="space-y-4">
                  {/* Top KPI Metrics Grid */}
                  <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
                    <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5">
                      <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                        <span>{t('Renome & Tier', 'Renown & Tier', 'Renommée & Rang')}</span>
                        <Crown className="h-3.5 w-3.5 text-[#fbbf24]" />
                      </div>
                      <div className="mt-1 flex items-baseline gap-2">
                        <span className="font-display text-xl font-bold text-[var(--text-primary)]">
                          {t('Tier', 'Tier', 'Rang')} {tierInfo.tier}
                        </span>
                        <span className="text-[11px] text-[var(--text-muted)]">
                          {org.renown}/{tierInfo.nextThreshold}
                        </span>
                      </div>
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-canvas)]">
                        <div
                          className="h-full rounded-full bg-[#fbbf24]"
                          style={{ width: `${tierInfo.progressPct}%` }}
                        />
                      </div>
                    </div>

                    <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5">
                      <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                        <span>{t('Moral Coletiva', 'Collective Morale', 'Moral Collectif')}</span>
                        <Heart className="h-3.5 w-3.5 text-[#4ade80]" />
                      </div>
                      <div className="mt-1 flex items-baseline gap-2">
                        <span className="font-display text-xl font-bold text-[var(--text-primary)]">
                          {org.morale}%
                        </span>
                        <span className="text-[11px] text-[var(--text-muted)]">
                          {org.morale >= 75
                            ? t('Inspirada', 'Inspired', 'Inspiré')
                            : org.morale >= 45
                              ? t('Estável', 'Steady', 'Stable')
                              : t('Crítica', 'Critical', 'Critique')}
                        </span>
                      </div>
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-canvas)]">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${org.morale}%`,
                            backgroundColor:
                              org.morale >= 65
                                ? '#4ade80'
                                : org.morale >= 40
                                  ? '#fbbf24'
                                  : '#f87171',
                          }}
                        />
                      </div>
                    </div>

                    <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5">
                      <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                        <span>{t('Notoriedade (Heat)', 'Notoriety (Heat)', 'Notoriété (Heat)')}</span>
                        <Flame className="h-3.5 w-3.5 text-[#f87171]" />
                      </div>
                      <div className="mt-1 flex items-baseline gap-2">
                        <span className="font-display text-xl font-bold text-[var(--text-primary)]">
                          {org.heat}%
                        </span>
                        <span className="text-[11px] text-[var(--text-muted)]">
                          -{divisionSummary.dailyHeatCooling}/{t('dia', 'day', 'jour')}
                        </span>
                      </div>
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-canvas)]">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${org.heat}%`,
                            backgroundColor:
                              org.heat >= 70
                                ? '#f87171'
                                : org.heat >= 40
                                  ? '#fbbf24'
                                  : '#38bdf8',
                          }}
                        />
                      </div>
                    </div>

                    <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5">
                      <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                        <span>{t('Defesa & Cura', 'Defense & Healing', 'Défense & Soins')}</span>
                        <Shield className="h-3.5 w-3.5 text-[var(--accent)]" />
                      </div>
                      <div className="mt-1 flex items-baseline gap-2">
                        <span className="font-display text-xl font-bold text-[var(--accent)]">
                          +{divisionSummary.defenseBonus}
                        </span>
                        <span className="text-[11px] text-[var(--text-muted)]">
                          {t('Defesa', 'Defense', 'Défense')}
                        </span>
                      </div>
                      <p className="mt-1.5 text-[10px] text-[var(--text-secondary)]">
                        {t(
                          `Enfermaria cura ${divisionSummary.healingRateHoursPerDay}h/dia`,
                          `Infirmary heals ${divisionSummary.healingRateHoursPerDay}h/day`,
                          `Infirmerie soigne ${divisionSummary.healingRateHoursPerDay}h/jour`,
                        )}
                      </p>
                    </div>
                  </div>

                  {/* Daily Balance & Chemistry */}
                  <div className="grid gap-3 lg:grid-cols-2">
                    <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 p-4">
                      <h3 className="font-display text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
                        {t('Balanço Diário (Virada do Dia)', 'Daily Balance (Day Turn)', 'Bilan Quotidien (Changement de Jour)')}
                      </h3>
                      <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                        “{org.motto}” · {getOrgArchetypeText(org.archetype, language).bonusLabel}
                      </p>

                      <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                        <div className="rounded-xl border border-[var(--success)]/30 bg-[var(--success)]/10 p-2.5">
                          <div className="text-[10px] font-semibold uppercase text-[var(--success)]">
                            {t('Produção / Dia', 'Production / Day', 'Production / Jour')}
                          </div>
                          <ul className="mt-1 space-y-0.5 text-[11px] text-[var(--text-primary)]">
                            {divisionSummary.dailyYieldCurrency > 0 ? (
                              <li>
                                +{divisionSummary.dailyYieldCurrency}{' '}
                                {currencyLabel}
                              </li>
                            ) : null}
                            {(
                              Object.entries(
                                divisionSummary.dailyYieldSupplies,
                              ) as Array<[keyof typeof supplyMeta, number]>
                            )
                              .filter(([, val]) => val > 0)
                              .map(([k, val]) => (
                                <li key={k}>
                                  +{val} {supplyMeta[k].label}
                                </li>
                              ))}
                            {divisionSummary.dailyYieldCurrency === 0 &&
                            Object.values(
                              divisionSummary.dailyYieldSupplies,
                            ).every((v) => !v) ? (
                              <li className="text-[var(--text-muted)]">
                                {t(
                                  'Aloque membros em divisões ou reivindique postos.',
                                  'Assign members to divisions or claim outposts.',
                                  'Assignez des membres aux divisions ou revendiquez des avant-postes.',
                                )}
                              </li>
                            ) : null}
                          </ul>
                        </div>

                        <div className="rounded-xl border border-[var(--warning)]/30 bg-[var(--warning)]/10 p-2.5">
                          <div className="text-[10px] font-semibold uppercase text-[var(--warning)]">
                            {t('Consumo / Dia', 'Upkeep / Day', 'Consommation / Jour')}
                          </div>
                          <ul className="mt-1 space-y-0.5 text-[11px] text-[var(--text-primary)]">
                            <li>
                              -{divisionSummary.dailyFoodConsumption}{' '}
                              {supplyMeta.food.label} ({t('estoque', 'stock', 'réserve')}: {supplies.food})
                            </li>
                            <li>
                              -{divisionSummary.dailyWagesTotal} {currencyLabel}{' '}
                              {t('em salários', 'in wages', 'en salaires')}
                            </li>
                          </ul>
                        </div>
                      </div>
                    </div>

                    <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 p-4">
                      <h3 className="font-display text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
                        {t('Química & Clima Interno da Equipe', 'Team Chemistry & Internal Climate', 'Chimie & Climat Interne de l’Équipe')}
                      </h3>
                      <div className="mt-2.5 space-y-1.5 text-xs">
                        {chemistry.synergies.map((syn, i) => (
                          <div
                            key={`syn_${i}`}
                            className="flex items-start gap-2 rounded-xl bg-[var(--success)]/10 px-2.5 py-1.5 text-[11px] text-[var(--success)]"
                          >
                            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                            <span>{syn}</span>
                          </div>
                        ))}
                        {chemistry.tensions.map((ten, i) => (
                          <div
                            key={`ten_${i}`}
                            className="flex items-start gap-2 rounded-xl bg-[var(--warning)]/10 px-2.5 py-1.5 text-[11px] text-[var(--warning)]"
                          >
                            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                            <span>{ten}</span>
                          </div>
                        ))}
                        {chemistry.synergies.length === 0 &&
                        chemistry.tensions.length === 0 ? (
                          <p className="text-[11px] text-[var(--text-muted)]">
                            {t(
                              'Recrute ou convide aliados para ativar sinergias de equipe.',
                              'Recruit or invite allies to unlock team synergies.',
                              'Recrutez ou invitez des alliés pour activer les synergies d’équipe.',
                            )}
                          </p>
                        ) : null}
                      </div>
                    </div>
                  </div>

                  {/* Internal Policies / Doctrines */}
                  <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 p-4">
                    <h3 className="font-display text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
                      {t('Leis Internas & Doutrinas', 'Internal Laws & Doctrines', 'Lois Internes & Doctrines')}
                    </h3>
                    <div className="mt-3 grid gap-3 md:grid-cols-3">
                      {(
                        [
                          {
                            key: 'rations' as const,
                            title: t('Política de Rações', 'Rations Policy', 'Politique des Rations'),
                            options: ['generous', 'standard', 'strict'] as const,
                          },
                          {
                            key: 'conduct' as const,
                            title: t('Código de Conduta', 'Code of Conduct', 'Code de Conduite'),
                            options: ['merciful', 'pragmatic', 'ruthless'] as const,
                          },
                          {
                            key: 'recruitment' as const,
                            title: t('Regra de Recrutamento', 'Recruitment Rule', 'Règle de Recrutement'),
                            options: ['open', 'selective', 'contract'] as const,
                          },
                        ] as const
                      ).map((group) => (
                        <div
                          key={group.key}
                          className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3"
                        >
                          <div className="text-[11px] font-semibold text-[var(--text-primary)]">
                            {group.title}
                          </div>
                          <div className="mt-2 flex flex-wrap gap-1">
                            {group.options.map((opt) => {
                              const current = org.policies[group.key] === opt;
                              const meta = getOrgPolicyText(group.key, opt, language);
                              return (
                                <button
                                  key={opt}
                                  type="button"
                                  onClick={() =>
                                    onUpdatePolicies({ [group.key]: opt })
                                  }
                                  className={`rounded-lg px-2 py-1 text-[11px] font-medium transition ${
                                    current
                                      ? 'bg-[var(--accent)] font-semibold text-[#111]'
                                      : 'bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                                  }`}
                                >
                                  {meta.label}
                                </button>
                              );
                            })}
                          </div>
                          <p className="mt-2 text-[10px] leading-snug text-[var(--text-muted)]">
                            {getOrgPolicyText(group.key, org.policies[group.key], language).hint}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Organization Chronicle Log */}
                  {org.historyLog.length > 0 ? (
                    <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 p-4">
                      <h3 className="font-display text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                        {t('Registro Recente da Organização', 'Recent Organization Log', 'Journal Récent de l’Organisation')}
                      </h3>
                      <div className="mt-2 space-y-1.5">
                        {org.historyLog.slice(0, 6).map((item) => (
                          <div
                            key={item.id}
                            className="flex items-start justify-between gap-2 border-b border-[var(--border-subtle)]/50 pb-1.5 text-xs last:border-0"
                          >
                            <span className="text-[var(--text-secondary)]">
                              {item.text}
                            </span>
                            <span className="shrink-0 font-mono-tech text-[10px] text-[var(--text-muted)]">
                              {t('D', 'D', 'J')}{item.day}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : null}
                </div>
              ) : null}

              {/* TAB 2: ROSTER, DIVISIONS & MERCENARY RECRUITMENT */}
              {activeTab === 'roster' && divisionSummary ? (
                <div className="space-y-5">
                  {/* Divisions Strip */}
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
                    {ALL_DIVISIONS.filter((d) => d !== 'reserve').map((div) => {
                      const meta = ORG_DIVISION_META[div];
                      const divText = getOrgDivisionText(div, language);
                      const stats = divisionSummary.byDivision[div];
                      return (
                        <div
                          key={div}
                          className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2.5"
                        >
                          <div className="flex items-center justify-between">
                            <span
                              className="text-[11px] font-bold"
                              style={{ color: meta.color }}
                            >
                              {divText.short}
                            </span>
                            <span className="font-mono-tech rounded bg-[var(--bg-canvas)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--text-primary)]">
                              {t('Nv.', 'Lv.', 'Niv.')}{stats.level}
                            </span>
                          </div>
                          <p className="mt-1 text-[10px] leading-tight text-[var(--text-muted)]">
                            {stats.members.length} {t('memb.', 'memb.', 'memb.')} · {t('Poder', 'Power', 'Puissance')} {stats.power}
                          </p>
                        </div>
                      );
                    })}
                  </div>

                  {/* Active Roster */}
                  <div>
                    <h3 className="mb-2.5 font-display text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
                      {t('Membros da Organização', 'Organization Members', 'Membres de l’Organisation')} ({orgMembers.length})
                    </h3>
                    {orgMembers.length === 0 ? (
                      <p className="rounded-xl border border-dashed border-[var(--border-subtle)] p-4 text-xs text-[var(--text-muted)]">
                        {t(
                          'Nenhum membro recrutado ainda. Convide aliados conhecidos ou contrate especialistas abaixo!',
                          'No members recruited yet. Invite known allies or hire specialists below!',
                          'Aucun membre recruté pour l’instant. Invitez des alliés connus ou engagez des spécialistes ci-dessous !',
                        )}
                      </p>
                    ) : (
                      <div className="grid gap-2.5 md:grid-cols-2">
                        {orgMembers.map((member) => {
                          const duty = getMemberDuty(member);
                          const dutyMeta = DUTY_BADGE[duty];
                          const dutyLabel = pickLang(language, dutyMeta.pt, dutyMeta.en, dutyMeta.fr);
                          const div = member.orgDivision ?? 'reserve';
                          const curRank = member.orgRank ?? 'member';
                          const rankMeta = ORG_RANK_META[curRank];
                          const rankTitle = getEffectiveRankTitle(
                            org,
                            curRank,
                            member.orgRankTitle,
                            language,
                          );
                          const isDivLeader =
                            resolveOrgHierarchy(org).divisionLeaders?.[div] === member.id;
                          return (
                            <div
                              key={member.id}
                              className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span className="font-display text-sm font-semibold text-[var(--text-primary)]">
                                      {member.name}
                                    </span>
                                    <span
                                      className="rounded-full px-2 py-0.5 text-[10px] font-semibold"
                                      style={{
                                        backgroundColor: `${dutyMeta.color}20`,
                                        color: dutyMeta.color,
                                      }}
                                    >
                                      {dutyLabel}
                                      {duty === 'injured' && member.recoveryHoursLeft
                                        ? ` (${member.recoveryHoursLeft}h)`
                                        : ''}
                                    </span>
                                    <span
                                      className="rounded px-1.5 py-0.5 text-[10px] font-semibold"
                                      style={{
                                        backgroundColor: `${rankMeta.color}20`,
                                        color: rankMeta.color,
                                      }}
                                    >
                                      {rankTitle}
                                      {rankMeta.opBonus > 0 ? ` (+${rankMeta.opBonus} Op)` : ''}
                                    </span>
                                    {isDivLeader ? (
                                      <span className="rounded bg-[#fbbf24]/20 px-1.5 py-0.5 text-[9px] font-bold text-[#fbbf24]">
                                        {t('Chefe de Divisão', 'Division Chief', 'Chef de Division')}
                                      </span>
                                    ) : null}
                                  </div>
                                  <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                                    {member.role} · {t('Nv.', 'Lv.', 'Niv.')}{member.level ?? 1}
                                    {(member.dailyWage ?? 0) > 0
                                      ? ` · ${member.dailyWage} ${currencyLabel}/${t('dia', 'day', 'jour')}`
                                      : ` · ${t('Voluntário', 'Volunteer', 'Volontaire')}`}
                                  </p>
                                </div>

                                <div className="flex items-center gap-1">
                                  {onPromoteDemoteMember ? (
                                    <>
                                      <button
                                        type="button"
                                        disabled={curRank === 'commander' || curRank === 'leader'}
                                        onClick={() => onPromoteDemoteMember(member.id, 'promote')}
                                        title={t('Promover patente', 'Promote rank', 'Promouvoir le grade')}
                                        className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1 text-[var(--success)] hover:border-[var(--success)] disabled:opacity-30"
                                      >
                                        <ArrowUp className="h-3 w-3" />
                                      </button>
                                      <button
                                        type="button"
                                        disabled={curRank === 'recruit' || curRank === 'leader'}
                                        onClick={() => onPromoteDemoteMember(member.id, 'demote')}
                                        title={t('Rebaixar patente', 'Demote rank', 'Rétrograder le grade')}
                                        className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1 text-[var(--warning)] hover:border-[var(--warning)] disabled:opacity-30"
                                      >
                                        <ArrowDown className="h-3 w-3" />
                                      </button>
                                    </>
                                  ) : null}
                                  <button
                                    type="button"
                                    onClick={() => onDismissMember(member.id)}
                                    title={t('Dispensar da organização', 'Dismiss from organization', 'Renvoyer de l’organisation')}
                                    className="rounded-lg p-1 text-[var(--text-muted)] hover:text-[var(--danger)]"
                                  >
                                    <X className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </div>

                              {member.injuryNote ? (
                                <p className="mt-1.5 text-[11px] text-[#f472b6]">
                                  ⚠ {member.injuryNote}
                                </p>
                              ) : null}

                              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                                <div className="flex flex-wrap gap-1 font-mono-tech text-[10px] text-[var(--text-muted)]">
                                  {member.attributes
                                    ? (
                                        ['str', 'dex', 'con', 'int', 'wis', 'cha'] as const
                                      ).map((a) => (
                                        <span
                                          key={a}
                                          className="rounded bg-[var(--bg-canvas)] px-1.5 py-0.5"
                                        >
                                          {ATTRIBUTE_META[a].short[language]}{' '}
                                          {member.attributes![a]}
                                        </span>
                                      ))
                                    : null}
                                </div>

                                <select
                                  value={div}
                                  onChange={(e) =>
                                    onAssignDivision(
                                      member.id,
                                      e.target.value as OrgDivisionId,
                                    )
                                  }
                                  className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2 py-1 text-xs font-medium text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                                >
                                  {ALL_DIVISIONS.map((d) => (
                                    <option key={d} value={d}>
                                      {t('Divisão:', 'Division:', 'Division :')} {getOrgDivisionText(d, language).short}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Invite Known Story NPCs */}
                  {nonMemberAllies.length > 0 ? (
                    <div>
                      <h3 className="mb-2 font-display text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                        {t(
                          'Convidar Aliados Já Conhecidos na História',
                          'Invite Known Story Allies',
                          'Inviter des Alliés Connus de l’Histoire',
                        )}
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {nonMemberAllies.slice(0, 10).map((npc) => (
                          <button
                            key={npc.id}
                            type="button"
                            onClick={() => onInviteNpc(npc.id, 'security')}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] transition hover:border-[var(--accent)] hover:bg-[var(--accent-soft)]"
                          >
                            <UserPlus className="h-3.5 w-3.5 text-[var(--accent)]" />
                            <span>{npc.name}</span>
                            <span className="text-[10px] text-[var(--text-muted)]">
                              ({npc.role})
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : null}

                  {/* Mercenary / Specialist Recruitment Board (AI) */}
                  <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-canvas)]/45 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="font-display text-xs font-semibold uppercase tracking-wider text-[#fbbf24]">
                          {t(
                            'Quadro de Mercenários & Candidatos',
                            'Mercenary & Specialist Board',
                            'Tableau des Mercenaires & Candidats',
                          )}
                        </h3>
                        <p className="text-[11px] text-[var(--text-muted)]">
                          {t(
                            'Especialistas disponíveis na região — atenção ao custo, salário diário e defeito de cada um.',
                            'Available local specialists — watch their hiring cost, daily wage, and visible flaw.',
                            'Spécialistes disponibles dans la région — surveillez le coût, le salaire journalier et le défaut de chacun.',
                          )}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={isLoadingRecruits}
                        onClick={onRefreshRecruits}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--accent)]/45 bg-[var(--accent-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--accent)] transition hover:brightness-110 disabled:opacity-55"
                      >
                        {isLoadingRecruits ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <RefreshCw className="h-3.5 w-3.5" />
                        )}
                        <span>
                          {isLoadingRecruits
                            ? t('Procurando...', 'Searching...', 'Recherche...')
                            : t('Buscar Candidatos (IA)', 'Find Candidates (AI)', 'Chercher des Candidats (IA)')}
                        </span>
                      </button>
                    </div>

                    <div className="mt-3 grid gap-3 lg:grid-cols-3">
                      {org.recruitPool.map((cand) => {
                        const discountedCost =
                          org.policies.recruitment === 'open'
                            ? Math.round(cand.hireCost * 0.75)
                            : cand.hireCost;
                        const canAfford = currencyAmount >= discountedCost;
                        const divMeta =
                          ORG_DIVISION_META[cand.recommendedDivision];
                        const divText = getOrgDivisionText(cand.recommendedDivision, language);
                        return (
                          <div
                            key={cand.id}
                            className="flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5"
                          >
                            <div>
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <h4 className="font-display text-sm font-semibold text-[var(--text-primary)]">
                                    {cand.name}
                                  </h4>
                                  <p className="text-[11px] text-[var(--text-secondary)]">
                                    {cand.role}
                                  </p>
                                </div>
                                <span
                                  className="rounded-md px-2 py-0.5 text-[10px] font-semibold"
                                  style={{
                                    backgroundColor: `${divMeta.color}20`,
                                    color: divMeta.color,
                                  }}
                                >
                                  {divText.short}
                                </span>
                              </div>

                              <p className="mt-2 text-xs italic leading-relaxed text-[var(--text-secondary)]">
                                “{cand.pitch}”
                              </p>

                              <div className="mt-2.5 flex flex-wrap gap-1 font-mono-tech text-[10px] text-[var(--text-muted)]">
                                {(
                                  ['str', 'dex', 'con', 'int', 'wis', 'cha'] as const
                                ).map((a) => (
                                  <span
                                    key={a}
                                    className="rounded bg-[var(--bg-canvas)] px-1.5 py-0.5"
                                  >
                                    {ATTRIBUTE_META[a].short[language]}{' '}
                                    {cand.attributes[a]}
                                  </span>
                                ))}
                              </div>

                              <div className="mt-2 flex flex-wrap gap-1">
                                {cand.skills.map((sk) => (
                                  <span
                                    key={sk}
                                    className="rounded-md bg-[var(--bg-surface)] px-1.5 py-0.5 text-[10px] text-[var(--text-secondary)]"
                                  >
                                    {sk}
                                  </span>
                                ))}
                              </div>

                              <p className="mt-2 text-[10px] text-[var(--warning)]">
                                ⚠ {cand.visibleFlaw}
                              </p>
                            </div>

                            <div className="mt-3 flex items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-2.5">
                              <div className="text-[11px]">
                                <div className="font-semibold text-[#fbbf24]">
                                  {discountedCost} {currencyLabel}
                                </div>
                                <div className="text-[10px] text-[var(--text-muted)]">
                                  {cand.dailyWage > 0
                                    ? `+${cand.dailyWage}/${t('dia', 'day', 'jour')}`
                                    : t('Sem salário fixo', 'No fixed wage', 'Sans salaire fixe')}
                                </div>
                              </div>
                              <button
                                type="button"
                                disabled={!canAfford}
                                onClick={() => onHireCandidate(cand)}
                                className="inline-flex items-center gap-1 rounded-xl bg-[var(--accent)] px-3 py-1.5 text-xs font-semibold text-[#111] transition hover:brightness-110 disabled:opacity-40"
                              >
                                <Plus className="h-3.5 w-3.5" />
                                <span>{t('Recrutar', 'Hire', 'Recruter')}</span>
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ) : null}

              {/* TAB 3: SQUAD OPERATIONS (WAR TABLE) */}
              {activeTab === 'operations' ? (
                <div className="space-y-5">
                  {/* Active & Ready-to-Claim Operations */}
                  {org.operations.some(
                    (o) => o.status === 'active' || o.status === 'ready_to_claim',
                  ) ? (
                    <div className="space-y-2.5">
                      <h3 className="font-display text-xs font-semibold uppercase tracking-wider text-[#fbbf24]">
                        {t('Operações em Campo', 'Field Operations', 'Opérations sur le Terrain')}
                      </h3>
                      <div className="grid gap-2.5 md:grid-cols-2">
                        {org.operations
                          .filter(
                            (o) =>
                              o.status === 'active' ||
                              o.status === 'ready_to_claim',
                          )
                          .map((op) => {
                            const isReady = op.status === 'ready_to_claim';
                            const squadNames = (op.assignedNpcIds ?? [])
                              .map(
                                (id) =>
                                  campaign.codex.npcs.find((n) => n.id === id)
                                    ?.name,
                              )
                              .filter(Boolean);
                            const veh = vehicles.find(
                              (v) => v.id === op.assignedVehicleId,
                            );
                            return (
                              <div
                                key={op.id}
                                className={`rounded-2xl border p-3.5 ${
                                  isReady
                                    ? 'border-[var(--accent)] bg-[var(--accent-soft)]/35 shadow-md'
                                    : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]'
                                }`}
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <div>
                                    <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--accent)]">
                                      {getOrgOpKindText(op.kind, language).label}
                                    </span>
                                    <h4 className="font-display text-sm font-semibold text-[var(--text-primary)]">
                                      {op.title}
                                    </h4>
                                    <p className="text-[11px] text-[var(--text-muted)]">
                                      {t('Alvo:', 'Target:', 'Cible :')} {op.targetLocationName} · {t('Esquadrão:', 'Squad:', 'Escouade :')}{' '}
                                      {squadNames.join(', ') || t('Equipe', 'Team', 'Équipe')}
                                      {veh ? ` · 🚗 ${veh.name}` : ''}
                                    </p>
                                  </div>
                                  {isReady ? (
                                    <button
                                      type="button"
                                      disabled={resolvingOpId === op.id}
                                      onClick={() => onResolveOperation(op.id)}
                                      className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[var(--accent)] px-3 py-2 text-xs font-semibold text-[#111] shadow transition hover:brightness-110 disabled:opacity-60"
                                    >
                                      {resolvingOpId === op.id ? (
                                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                      ) : (
                                        <ScrollText className="h-3.5 w-3.5" />
                                      )}
                                      <span>{t('Abrir Relatório', 'Open Report', 'Ouvrir le Rapport')}</span>
                                    </button>
                                  ) : (
                                    <span className="shrink-0 rounded-full border border-[#fbbf24]/40 bg-[#fbbf24]/15 px-2.5 py-1 font-mono-tech text-[10px] font-semibold text-[#fbbf24]">
                                      {op.hoursRemaining ?? op.durationHours}h ·{' '}
                                      {op.turnsRemaining ?? op.durationTurns}t
                                    </span>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                      </div>
                    </div>
                  ) : null}

                  {/* Available Contracts & War Table */}
                  <div>
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="font-display text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
                          {t(
                            'Quadro de Contratos & Operações (War Table)',
                            'Contracts & Operations Board (War Table)',
                            'Tableau des Contrats & Opérations (War Table)',
                          )}
                        </h3>
                        <p className="text-[11px] text-[var(--text-muted)]">
                          {t(
                            'Delegue para um esquadrão autônomo ou assuma o controle pessoalmente no chat!',
                            'Delegate to an autonomous squad or take command personally in chat!',
                            'Déléguez à une escouade autonome ou prenez le commandement vous-même dans le chat !',
                          )}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={isLoadingOps}
                        onClick={onRefreshOperations}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--accent)]/45 bg-[var(--accent-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--accent)] transition hover:brightness-110 disabled:opacity-55"
                      >
                        {isLoadingOps ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Sparkles className="h-3.5 w-3.5" />
                        )}
                        <span>
                          {isLoadingOps
                            ? t('Buscando...', 'Searching...', 'Recherche...')
                            : t('Novos Contratos (IA)', 'New Contracts (AI)', 'Nouveaux Contrats (IA)')}
                        </span>
                      </button>
                    </div>

                    <div className="grid gap-3 md:grid-cols-2">
                      {org.operations
                        .filter((o) => o.status === 'available')
                        .map((op) => {
                          const kindMeta = ORG_OPERATION_KIND_META[op.kind];
                          const kindText = getOrgOpKindText(op.kind, language);
                          const diffMeta = DIFF_LABEL[op.difficulty];
                          const diffLabel = pickLang(language, diffMeta.pt, diffMeta.en, diffMeta.fr);
                          const isSelected = selectedOpId === op.id;

                          return (
                            <div
                              key={op.id}
                              className={`flex flex-col justify-between rounded-2xl border p-3.5 transition ${
                                isSelected
                                  ? 'border-[var(--accent)] bg-[var(--accent-soft)]/30 shadow-md'
                                  : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]'
                              }`}
                            >
                              <div>
                                <div className="flex flex-wrap items-center justify-between gap-1.5">
                                  <span
                                    className="rounded-md px-2 py-0.5 text-[10px] font-bold uppercase"
                                    style={{
                                      backgroundColor: `${kindMeta.color}20`,
                                      color: kindMeta.color,
                                    }}
                                  >
                                    {kindText.short}
                                  </span>
                                  <div className="flex items-center gap-1.5 text-[10px]">
                                    <span
                                      className="font-semibold"
                                      style={{ color: diffMeta.color }}
                                    >
                                      {t('Risco', 'Risk', 'Risque')} {diffLabel}
                                    </span>
                                    <span className="text-[var(--text-muted)]">
                                      · {op.durationHours}h / {op.durationTurns}t
                                    </span>
                                  </div>
                                </div>

                                <h4 className="mt-1.5 font-display text-sm font-semibold text-[var(--text-primary)]">
                                  {op.title}
                                </h4>
                                <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                                  {op.briefing}
                                </p>

                                <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[10px]">
                                  <span className="inline-flex items-center gap-1 rounded bg-[var(--bg-canvas)] px-2 py-0.5 text-[var(--text-secondary)]">
                                    <MapPin className="h-3 w-3 text-[var(--accent)]" />
                                    {op.targetLocationName}
                                  </span>
                                  {op.recommendedAttributes.map((a) => (
                                    <span
                                      key={a}
                                      className="font-mono-tech rounded bg-[var(--bg-canvas)] px-1.5 py-0.5 font-semibold text-[var(--text-primary)]"
                                    >
                                      {ATTRIBUTE_META[a].short[language]}
                                    </span>
                                  ))}
                                  <span className="rounded bg-[var(--success)]/12 px-2 py-0.5 font-medium text-[var(--success)]">
                                    {op.rewardSummary}
                                  </span>
                                </div>
                              </div>

                              <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[var(--border-subtle)] pt-2.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedOpId(isSelected ? null : op.id);
                                    setSquadSelection([]);
                                    setSelectedVehicleId('');
                                  }}
                                  className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                                    isSelected
                                      ? 'bg-[var(--accent)] text-[#111]'
                                      : 'border border-[var(--accent)]/50 bg-[var(--accent-soft)] text-[var(--accent)] hover:brightness-110'
                                  }`}
                                >
                                  <Send className="h-3.5 w-3.5" />
                                  <span>
                                    {isSelected
                                      ? t('Fechar Montagem', 'Close Setup', 'Fermer')
                                      : t('Montar Esquadrão', 'Assemble Squad', 'Former l’Escouade')}
                                  </span>
                                </button>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => {
                                    onPlayOperationInChat(op);
                                    onClose();
                                  }}
                                  className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] transition hover:border-[var(--accent)] disabled:opacity-45"
                                >
                                  <Compass className="h-3.5 w-3.5 text-[var(--accent)]" />
                                  <span>{t('Jogar no Chat', 'Play in Chat', 'Jouer dans le Chat')}</span>
                                </button>
                              </div>

                              {/* Inline Squad Dispatcher Panel */}
                              {isSelected && opEstimate ? (
                                <div className="mt-3 space-y-3 rounded-xl border border-[var(--accent)]/40 bg-[var(--bg-surface)] p-3">
                                  <div>
                                    <span className="text-[11px] font-semibold text-[var(--text-primary)]">
                                      1. {t('Selecione 1 a 3 Operadores', 'Select 1 to 3 Operators', 'Sélectionnez 1 à 3 Opérateurs')} (
                                      {squadSelection.length}/3):
                                    </span>
                                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                                      {dispatchableMembers.length === 0 ? (
                                        <span className="text-[11px] text-[var(--warning)]">
                                          {t(
                                            'Nenhum membro disponível. Recrute ou convide aliados na aba Membros!',
                                            'No members available. Recruit or invite allies in the Members tab!',
                                            'Aucun membre disponible. Recrutez ou invitez des alliés dans l’onglet Membres !',
                                          )}
                                        </span>
                                      ) : (
                                        dispatchableMembers.map((m) => {
                                          const picked = squadSelection.includes(
                                            m.id,
                                          );
                                          return (
                                            <button
                                              key={m.id}
                                              type="button"
                                              onClick={() =>
                                                toggleSquadMember(m.id)
                                              }
                                              className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                                                picked
                                                  ? 'border-[var(--accent)] bg-[var(--accent)] font-semibold text-[#111]'
                                                  : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]'
                                              }`}
                                            >
                                              {m.name}
                                            </button>
                                          );
                                        })
                                      )}
                                    </div>
                                  </div>

                                  {vehicles.length > 0 ? (
                                    <div>
                                      <span className="text-[11px] font-semibold text-[var(--text-primary)]">
                                        2. {t('Veículo de Apoio (Opcional)', 'Support Vehicle (Optional)', 'Véhicule d’Appui (Optionnel)')}:
                                      </span>
                                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                                        <button
                                          type="button"
                                          onClick={() => setSelectedVehicleId('')}
                                          className={`rounded-lg border px-2.5 py-1 text-xs ${
                                            !selectedVehicleId
                                              ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                                              : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-muted)]'
                                          }`}
                                        >
                                          {t('A pé', 'On foot', 'À pied')}
                                        </button>
                                        {vehicles.map((v) => (
                                          <button
                                            key={v.id}
                                            type="button"
                                            onClick={() =>
                                              setSelectedVehicleId(v.id)
                                            }
                                            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs ${
                                              selectedVehicleId === v.id
                                                ? 'border-[var(--accent)] bg-[var(--accent-soft)] font-semibold text-[var(--accent)]'
                                                : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]'
                                            }`}
                                          >
                                            <Car className="h-3 w-3" />
                                            <span>
                                              {v.name} ({v.fuel}%)
                                            </span>
                                          </button>
                                        ))}
                                      </div>
                                    </div>
                                  ) : null}

                                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[var(--bg-canvas)] px-3 py-2 text-xs">
                                    <div className="flex items-center gap-2">
                                      <Dices className="h-4 w-4 text-[var(--accent)]" />
                                      <span className="font-semibold text-[var(--text-primary)]">
                                        {t('Chance:', 'Odds:', 'Chances :')}{' '}
                                        <span
                                          style={{
                                            color: opEstimate.ratingColor,
                                          }}
                                        >
                                          {opEstimate.chancePct}% (
                                          {opEstimate.ratingLabel})
                                        </span>
                                      </span>
                                    </div>
                                    <span className="font-mono-tech text-[10px] text-[var(--text-muted)]">
                                      {t('DC', 'DC', 'DD')} {opEstimate.dc} · +{opEstimate.squadBonus} ·{' '}
                                      {opEstimate.effectiveHours}h /{' '}
                                      {opEstimate.effectiveTurns}t
                                    </span>
                                  </div>

                                  <button
                                    type="button"
                                    disabled={squadSelection.length === 0}
                                    onClick={() => {
                                      onDispatchSquad(
                                        op.id,
                                        squadSelection,
                                        selectedVehicleId || undefined,
                                      );
                                      setSelectedOpId(null);
                                      setSquadSelection([]);
                                      setSelectedVehicleId('');
                                    }}
                                    className="w-full rounded-xl bg-[var(--accent)] py-2.5 text-xs font-bold text-[#111] shadow transition hover:brightness-110 disabled:opacity-40"
                                  >
                                    {t('Despachar Esquadrão Agora', 'Dispatch Squad Now', 'Déployer l’Escouade')}
                                  </button>
                                </div>
                              ) : null}
                            </div>
                          );
                        })}
                    </div>
                  </div>
                </div>
              ) : null}

              {/* TAB 4: TERRITORIES & OUTPOSTS */}
              {activeTab === 'outposts' ? (
                <div className="space-y-5">
                  <div>
                    <h3 className="mb-2.5 font-display text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
                      {t('Postos Avançados Controlados', 'Controlled Outposts', 'Avant-Postes Contrôlés')} ({org.outposts.length})
                    </h3>
                    {org.outposts.length === 0 ? (
                      <p className="rounded-xl border border-dashed border-[var(--border-subtle)] p-4 text-xs text-[var(--text-muted)]">
                        {t(
                          'Reivindique locais descobertos no seu Atlas abaixo para gerar recursos passivos diários e expandir seu território!',
                          'Claim discovered Atlas locations below to generate daily passive resources and expand your territory!',
                          'Revendiquez des lieux découverts dans votre Atlas ci-dessous pour générer des ressources quotidiennes et étendre votre territoire !',
                        )}
                      </p>
                    ) : (
                      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                        {org.outposts.map((post) => {
                          const meta =
                            ORG_OUTPOST_SPECIALTY_META[post.specialty];
                          const postText = getOrgOutpostText(post.specialty, language);
                          return (
                            <div
                              key={post.id}
                              className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <span
                                    className="text-[10px] font-bold uppercase"
                                    style={{ color: meta.color }}
                                  >
                                    {postText.label}
                                  </span>
                                  <h4 className="font-display text-sm font-semibold text-[var(--text-primary)]">
                                    {post.locationName}
                                  </h4>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => onReleaseOutpost(post.id)}
                                  title={t('Abandonar posto avançado', 'Abandon outpost', 'Abandonner l’avant-poste')}
                                  className="rounded-lg p-1 text-[var(--text-muted)] hover:text-[var(--danger)]"
                                >
                                  <X className="h-3.5 w-3.5" />
                                </button>
                              </div>
                              <p className="mt-2 text-xs font-medium text-[var(--success)]">
                                +{post.dailyYield} {postText.yieldLabel} · +
                                {post.defenseBonus} {t('Defesa', 'Defense', 'Défense')}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <div>
                    <h3 className="mb-2.5 font-display text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                      {t('Locais do Atlas Disponíveis para Reivindicar', 'Atlas Locations Available to Claim', 'Lieux de l’Atlas Disponibles à Revendiquer')}
                    </h3>
                    <div className="grid gap-2.5 md:grid-cols-2">
                      {campaign.codex.locations
                        .filter((l) => !claimedLocIds.has(l.id))
                        .slice(0, 14)
                        .map((loc) => {
                          const chosenSpec =
                            outpostSpecByLoc[loc.id] ?? 'food';
                          const specMeta =
                            ORG_OUTPOST_SPECIALTY_META[chosenSpec];
                          const canAfford =
                            supplies.materials >= specMeta.claimCostMaterials &&
                            currencyAmount >= specMeta.claimCostCurrency;

                          return (
                            <div
                              key={loc.id}
                              className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/75 p-3.5"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <h4 className="truncate font-display text-sm font-semibold text-[var(--text-primary)]">
                                    {loc.name}
                                  </h4>
                                  <p className="text-[11px] text-[var(--text-muted)]">
                                    {loc.region || t('Território Descoberto', 'Discovered Territory', 'Territoire Découvert')} ·{' '}
                                    {t('Risco', 'Risk', 'Risque')} {loc.danger}
                                  </p>
                                </div>
                                <select
                                  value={chosenSpec}
                                  onChange={(e) =>
                                    setOutpostSpecByLoc((prev) => ({
                                      ...prev,
                                      [loc.id]: e.target
                                        .value as OrgOutpostSpecialty,
                                    }))
                                  }
                                  className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2 py-1 text-xs text-[var(--text-primary)]"
                                >
                                  {ALL_OUTPOST_SPECIALTIES.map((sp) => (
                                    <option key={sp} value={sp}>
                                      {getOrgOutpostText(sp, language).label}
                                    </option>
                                  ))}
                                </select>
                              </div>

                              <div className="mt-3 flex items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-2.5 text-[11px]">
                                <span className="text-[var(--text-secondary)]">
                                  {t('Custo:', 'Cost:', 'Coût :')} {specMeta.claimCostMaterials} {t('Mat.', 'Mat.', 'Mat.')} +{' '}
                                  {specMeta.claimCostCurrency} {currencyLabel}
                                </span>
                                <button
                                  type="button"
                                  disabled={!canAfford}
                                  onClick={() => onClaimOutpost(loc, chosenSpec)}
                                  className="inline-flex items-center gap-1 rounded-xl bg-[var(--accent)] px-3 py-1.5 text-xs font-semibold text-[#111] transition hover:brightness-110 disabled:opacity-40"
                                >
                                  <Flag className="h-3.5 w-3.5" />
                                  <span>{t('Reivindicar', 'Claim', 'Revendiquer')}</span>
                                </button>
                              </div>
                            </div>
                          );
                        })}
                    </div>
                  </div>
                </div>
              ) : null}

              {/* TAB 5: DIPLOMACY & FACTIONS HIERARCHY */}
              {activeTab === 'diplomacy' ? (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs text-[var(--text-muted)]">
                      {t(
                        'Gerencie tratados, hierarquias internas, liderança e sua patente dentro de cada facção do mundo.',
                        'Manage treaties, internal hierarchies, leadership, and your rank within each faction in the world.',
                        'Gérez les traités, hiérarchies internes, dirigeants et votre rang au sein de chaque faction du monde.',
                      )}
                    </p>
                    {onCreateFaction ? (
                      <button
                        type="button"
                        onClick={() => setShowNewFactionForm((v) => !v)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--accent)]/50 bg-[var(--accent-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--accent)] hover:brightness-110"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>
                          {showNewFactionForm
                            ? t('Cancelar', 'Cancel', 'Annuler')
                            : t('Nova Facção', 'New Faction', 'Nouvelle Faction')}
                        </span>
                      </button>
                    ) : null}
                  </div>

                  {showNewFactionForm && onCreateFaction ? (
                    <div className="rounded-2xl border border-[var(--accent)]/45 bg-[var(--bg-elevated)] p-4">
                      <h4 className="font-display text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
                        {t('Registrar Nova Facção no Mundo', 'Register New World Faction', 'Enregistrer une Nouvelle Faction')}
                      </h4>
                      <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                        <input
                          type="text"
                          value={newFacName}
                          onChange={(e) => setNewFacName(e.target.value)}
                          placeholder={t(
                            'Nome da facção (ex.: Ordem da Aurora)',
                            'Faction name (e.g. Order of the Dawn)',
                            'Nom de la faction (ex. : Ordre de l’Aurore)',
                          )}
                          className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                        />
                        <select
                          value={newFacStyle}
                          onChange={(e) => setNewFacStyle(e.target.value as FactionHierarchyStyle)}
                          className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                        >
                          {ALL_FACTION_STYLES.map((st) => (
                            <option key={st} value={st}>
                              {t('Hierarquia:', 'Hierarchy:', 'Hiérarchie :')} {getFactionHierarchyText(st, language).label}
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          value={newFacLeader}
                          onChange={(e) => setNewFacLeader(e.target.value)}
                          placeholder={t('Nome do(a) Líder (opcional)', 'Leader name (optional)', 'Nom du dirigeant (optionnel)')}
                          className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                        />
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="text"
                            value={newFacInfluence}
                            onChange={(e) => setNewFacInfluence(e.target.value)}
                            placeholder={t('Influência', 'Influence', 'Influence')}
                            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                          />
                          <select
                            value={newFacStanding}
                            onChange={(e) => setNewFacStanding(e.target.value as FactionStanding)}
                            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                          >
                            <option value="neutral">{t('Neutra', 'Neutral', 'Neutre')}</option>
                            <option value="allied">{t('Aliada', 'Allied', 'Alliée')}</option>
                            <option value="wary">{t('Cautelosa', 'Wary', 'Méfiante')}</option>
                            <option value="hostile">{t('Hostil', 'Hostile', 'Hostile')}</option>
                          </select>
                        </div>
                      </div>
                      <textarea
                        rows={2}
                        value={newFacDesc}
                        onChange={(e) => setNewFacDesc(e.target.value)}
                        placeholder={t(
                          'Objetivos, leis e atuação desta facção...',
                          'Goals, laws, and activities of this faction...',
                          'Objectifs, lois et actions de cette faction...',
                        )}
                        className="mt-2.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                      />
                      <div className="mt-2.5 flex justify-end gap-2">
                        <button
                          type="button"
                          disabled={!newFacName.trim()}
                          onClick={() => {
                            onCreateFaction({
                              name: newFacName.trim(),
                              description:
                                newFacDesc.trim() ||
                                t(
                                  'Nova força política na região.',
                                  'New political force in the region.',
                                  'Nouvelle force politique dans la région.',
                                ),
                              standing: newFacStanding,
                              influence:
                                newFacInfluence.trim() ||
                                t('Regional', 'Regional', 'Régionale'),
                              hierarchyStyle: newFacStyle,
                              leaderName: newFacLeader.trim() || undefined,
                            });
                            setNewFacName('');
                            setNewFacDesc('');
                            setNewFacLeader('');
                            setShowNewFactionForm(false);
                          }}
                          className="rounded-xl bg-[var(--accent)] px-4 py-1.5 text-xs font-bold text-[#111] disabled:opacity-45"
                        >
                          {t('Criar Facção', 'Create Faction', 'Créer la Faction')}
                        </button>
                      </div>
                    </div>
                  ) : null}

                  {campaign.codex.factions.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] p-6 text-center text-xs text-[var(--text-muted)]">
                      {t(
                        'Nenhuma outra facção registrada ainda. Crie uma acima ou avance na história para encontrá-las.',
                        'No other factions recorded yet. Create one above or advance the story to encounter them.',
                        'Aucune autre faction enregistrée pour le moment. Créez-en une ci-dessus ou progressez dans l’histoire pour les rencontrer.',
                      )}
                    </div>
                  ) : (
                    <div className="grid gap-3 md:grid-cols-2">
                      {campaign.codex.factions.map((fac) => {
                        const treaty = fac.treaty ?? 'none';
                        const treatyMeta = FACTION_TREATY_META[treaty];
                        const treatyText = getFactionTreatyText(treaty, language);
                        const hier = resolveFactionHierarchy(
                          fac,
                          campaign.world.primaryTheme,
                          language,
                        );
                        const styleMeta = FACTION_HIERARCHY_STYLE_META[hier.style];
                        const styleText = getFactionHierarchyText(hier.style, language);
                        const isEditingFac = editingFactionId === fac.id;
                        const playerRankTitle =
                          hier.playerRankIndex >= 0 ? hier.ranks[hier.playerRankIndex] : null;

                        return (
                          <div
                            key={fac.id}
                            className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <h4 className="font-display text-sm font-semibold text-[var(--text-primary)]">
                                    {fac.name}
                                  </h4>
                                  <span
                                    className="rounded px-1.5 py-0.5 text-[9px] font-bold"
                                    style={{
                                      backgroundColor: `${styleMeta.color}20`,
                                      color: styleMeta.color,
                                    }}
                                  >
                                    {styleText.label}
                                  </span>
                                </div>
                                <p className="text-[11px] text-[var(--text-muted)]">
                                  {t('Influência:', 'Influence:', 'Influence :')} {fac.influence} · {t('Postura:', 'Standing:', 'Posture :')} {standingLabel(fac.standing)}
                                </p>
                                <p className="mt-0.5 text-[11px] text-[var(--accent)]">
                                  {t('Líder', 'Leader', 'Dirigeant')} ({hier.leaderTitle}): <strong className="text-[var(--text-primary)]">{hier.leaderName}</strong>
                                </p>
                              </div>
                              <div className="flex shrink-0 flex-col items-end gap-1">
                                <span
                                  className="rounded-full px-2.5 py-0.5 text-[10px] font-semibold"
                                  style={{
                                    backgroundColor: `${treatyMeta.color}20`,
                                    color: treatyMeta.color,
                                  }}
                                >
                                  {treatyText.label}
                                </span>
                                {onUpdateFactionHierarchy ? (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (isEditingFac) {
                                        setEditingFactionId(null);
                                      } else {
                                        setEditingFactionId(fac.id);
                                        setEditFacStyle(hier.style);
                                        setEditFacLeaderName(fac.leaderName ?? '');
                                        setEditFacLeaderTitle(hier.leaderTitle);
                                        setEditFacRanksCsv(hier.ranks.join(', '));
                                        setEditFacNotes(fac.hierarchyNotes ?? '');
                                      }
                                    }}
                                    className="inline-flex items-center gap-1 text-[10px] font-semibold text-[var(--text-secondary)] hover:text-[var(--accent)]"
                                  >
                                    <Pencil className="h-2.5 w-2.5" />
                                    <span>
                                      {isEditingFac
                                        ? t('Fechar', 'Close', 'Fermer')
                                        : t('Editar Hierarquia', 'Edit Hierarchy', 'Éditer la Hiérarchie')}
                                    </span>
                                  </button>
                                ) : null}
                              </div>
                            </div>

                            {fac.description ? (
                              <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                                {fac.description}
                              </p>
                            ) : null}

                            {/* Interactive Rank Ladder & Protagonist Standing inside Faction */}
                            <div className="mt-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5">
                              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-[10px]">
                                <span className="font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                                  {t('Escada Hierárquica · Sua Patente:', 'Rank Ladder · Your Rank:', 'Échelle Hiérarchique · Votre Rang :')}{' '}
                                  <strong className="text-[#fbbf24]">
                                    {playerRankTitle ?? t('Externo (Sem Patente)', 'Outsider (Unranked)', 'Externe (Sans Rang)')}
                                  </strong>
                                </span>
                                {onUpdateFactionHierarchy ? (
                                  <div className="flex items-center gap-1">
                                    <button
                                      type="button"
                                      disabled={hier.playerRankIndex < 0}
                                      onClick={() =>
                                        onUpdateFactionHierarchy(fac.id, {
                                          playerRankIndex: Math.max(-1, hier.playerRankIndex - 1),
                                        })
                                      }
                                      title={t('Reduzir patente na facção', 'Lower faction rank', 'Réduire le rang dans la faction')}
                                      className="rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-35"
                                    >
                                      ↓
                                    </button>
                                    <button
                                      type="button"
                                      disabled={hier.playerRankIndex >= hier.ranks.length - 1}
                                      onClick={() =>
                                        onUpdateFactionHierarchy(fac.id, {
                                          playerRankIndex: Math.min(
                                            hier.ranks.length - 1,
                                            hier.playerRankIndex + 1,
                                          ),
                                        })
                                      }
                                      title={t('Promover patente na facção', 'Promote faction rank', 'Promouvoir le rang dans la faction')}
                                      className="rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--success)] hover:border-[var(--success)] disabled:opacity-35"
                                    >
                                      ↑ {t('Promover', 'Promote', 'Promouvoir')}
                                    </button>
                                  </div>
                                ) : null}
                              </div>

                              <div className="flex flex-wrap items-center gap-1">
                                {hier.ranks.map((rk, rIdx) => {
                                  const isMe = rIdx === hier.playerRankIndex;
                                  return (
                                    <button
                                      key={`${fac.id}_rk_${rIdx}`}
                                      type="button"
                                      onClick={() =>
                                        onUpdateFactionHierarchy?.(fac.id, {
                                          playerRankIndex: isMe ? -1 : rIdx,
                                        })
                                      }
                                      title={t('Clique para definir sua patente na facção', 'Click to set your faction rank', 'Cliquez pour définir votre rang')}
                                      className={`rounded-md px-2 py-0.5 text-[10px] font-medium transition ${
                                        isMe
                                          ? 'bg-[#fbbf24] font-bold text-[#111] shadow-sm'
                                          : 'bg-[var(--bg-canvas)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                                      }`}
                                    >
                                      {rIdx + 1}. {rk}
                                    </button>
                                  );
                                })}
                              </div>
                              {fac.hierarchyNotes ? (
                                <p className="mt-1.5 text-[10px] italic text-[var(--text-muted)]">
                                  {fac.hierarchyNotes}
                                </p>
                              ) : null}
                            </div>

                            {isEditingFac && onUpdateFactionHierarchy ? (
                              <div className="mt-2.5 space-y-2 rounded-xl border border-[var(--accent)]/40 bg-[var(--bg-surface)] p-3 text-xs">
                                <div className="grid grid-cols-2 gap-2">
                                  <select
                                    value={editFacStyle}
                                    onChange={(e) => {
                                      const nextSt = e.target.value as FactionHierarchyStyle;
                                      const nextHierText = getFactionHierarchyText(nextSt, language);
                                      setEditFacStyle(nextSt);
                                      setEditFacLeaderTitle(nextHierText.defaultLeaderTitle);
                                      setEditFacRanksCsv(nextHierText.defaultRanks.join(', '));
                                    }}
                                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1 text-[11px] text-[var(--text-primary)]"
                                  >
                                    {ALL_FACTION_STYLES.map((st) => (
                                      <option key={st} value={st}>
                                        {getFactionHierarchyText(st, language).label}
                                      </option>
                                    ))}
                                  </select>
                                  <input
                                    type="text"
                                    value={editFacLeaderTitle}
                                    onChange={(e) => setEditFacLeaderTitle(e.target.value)}
                                    placeholder={t('Título do Líder', 'Leader Title', 'Titre du Dirigeant')}
                                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1 text-[11px] text-[var(--text-primary)]"
                                  />
                                </div>
                                <input
                                  type="text"
                                  value={editFacLeaderName}
                                  onChange={(e) => setEditFacLeaderName(e.target.value)}
                                  placeholder={t('Nome do(a) Líder', 'Leader Name', 'Nom du Dirigeant')}
                                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1 text-[11px] text-[var(--text-primary)]"
                                />
                                <input
                                  type="text"
                                  value={editFacRanksCsv}
                                  onChange={(e) => setEditFacRanksCsv(e.target.value)}
                                  placeholder={t(
                                    'Patentes do menor ao maior (separadas por vírgula)',
                                    'Ranks lowest to highest (comma-separated)',
                                    'Grades du plus bas au plus haut (séparés par des virgules)',
                                  )}
                                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1 text-[11px] text-[var(--text-primary)]"
                                />
                                <input
                                  type="text"
                                  value={editFacNotes}
                                  onChange={(e) => setEditFacNotes(e.target.value)}
                                  placeholder={t(
                                    'Notas de hierarquia / conselho...',
                                    'Hierarchy / council notes...',
                                    'Notes de hiérarchie / conseil...',
                                  )}
                                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1 text-[11px] text-[var(--text-primary)]"
                                />
                                <div className="flex justify-end">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const parsedRanks = editFacRanksCsv
                                        .split(/[,;]+/)
                                        .map((s) => s.trim())
                                        .filter(Boolean);
                                      onUpdateFactionHierarchy(fac.id, {
                                        hierarchyStyle: editFacStyle,
                                        leaderTitle: editFacLeaderTitle.trim() || undefined,
                                        leaderName: editFacLeaderName.trim() || undefined,
                                        ranks: parsedRanks.length > 0 ? parsedRanks : undefined,
                                        hierarchyNotes: editFacNotes.trim() || undefined,
                                      });
                                      setEditingFactionId(null);
                                    }}
                                    className="rounded-lg bg-[var(--accent)] px-3 py-1 text-[11px] font-bold text-[#111]"
                                  >
                                    {t('Salvar Hierarquia', 'Save Hierarchy', 'Enregistrer la Hiérarchie')}
                                  </button>
                                </div>
                              </div>
                            ) : null}

                            <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-[var(--border-subtle)] pt-3">
                              {(
                                [
                                  'non_aggression',
                                  'trade_pact',
                                  'alliance',
                                  'war',
                                ] as FactionTreaty[]
                              ).map((tr) => {
                                const active = treaty === tr;
                                return (
                                  <button
                                    key={tr}
                                    type="button"
                                    onClick={() =>
                                      onSetFactionTreaty(
                                        fac.id,
                                        active ? 'none' : tr,
                                      )
                                    }
                                    className={`rounded-lg border px-2 py-1 text-[10px] font-semibold transition ${
                                      active
                                        ? 'border-[var(--accent)] bg-[var(--accent)] text-[#111]'
                                        : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                                    }`}
                                  >
                                    {getFactionTreatyText(tr, language).label}
                                  </button>
                                );
                              })}

                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => {
                                  onNegotiateFactionInChat(fac);
                                  onClose();
                                }}
                                className="ml-auto inline-flex items-center gap-1 rounded-lg border border-[var(--accent)]/45 bg-[var(--accent-soft)] px-2.5 py-1 text-[10px] font-semibold text-[var(--accent)]"
                              >
                                <MessageSquare className="h-3 w-3" />
                                <span>{t('Negociar no Chat', 'Negotiate in Chat', 'Négocier dans le Chat')}</span>
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              ) : null}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
