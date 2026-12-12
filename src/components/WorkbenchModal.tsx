import {
  CheckCircle2,
  Hammer,
  Package,
  Search,
  Shield,
  Sparkles,
  Truck,
  Wrench,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  ATTRIBUTE_META,
  RARITY_META,
} from '../engine/rpgSystem';
import { getRarityLabel } from '../i18n/catalogLocalizers';
import { pickLang } from '../i18n/pure';
import type {
  AttributeId,
  Campaign,
  CraftRequest,
  CraftResponse,
  LanguageId,
  WorldThemeId,
} from '../types/game';

interface WorkbenchModalProps {
  open: boolean;
  campaign: Campaign;
  language: LanguageId;
  isCrafting: boolean;
  lastResult: CraftResponse | null;
  onClearResult: () => void;
  onClose: () => void;
  onExecuteCraft: (request: CraftRequest) => void;
}

const IDEA_PRESETS: Record<
  WorldThemeId,
  { item: string[]; vehicle: string[] }
> = {
  zombies: {
    item: [
      'Instalar supressor & mira tática',
      'Reforçar empunhadura e lâmina',
      'Adicionar placas balísticas leves',
      'Montar kit de trauma aprimorado',
    ],
    vehicle: [
      'Instalar chapas e grades nas janelas',
      'Reforçar para-choque dianteiro com correntes',
      'Adaptar tanque auxiliar de combustível',
      'Silenciar escapamento para deslocamento furtivo',
    ],
  },
  apocalyptic: {
    item: [
      'Reforçar arma com aço temperado',
      'Adaptar filtro avançado e vedação',
      'Calibrar mira de longo alcance',
    ],
    vehicle: [
      'Blindar cabine e pneus reforçados',
      'Instalar grade frontal quebra-barricadas',
      'Melhorar eficiência do motor',
    ],
  },
  cyberpunk: {
    item: [
      'Overclock de chip e mira inteligente',
      'Adicionar revestimento anti-scanner',
      'Integrar módulo empunhadura háptica',
    ],
    vehicle: [
      'Blindagem de fibra de carbono',
      'Injeção turbo e modo furtivo',
    ],
  },
  mystery: {
    item: [
      'Ajustar mecanismo de precisão',
      'Esconder compartimento secreto',
      'Reforçar estojo e lentes de análise',
    ],
    vehicle: [
      'Revisão completa e chassi reforçado',
      'Compartimento oculto no porta-malas',
    ],
  },
  fantasy: {
    item: [
      'Forjar lâmina com runas protetoras',
      'Reforçar armadura com placas nobres',
      'Imbuir acessório com energia arcana',
    ],
    vehicle: [
      'Reforçar sela/carruagem com ferragens rúnicas',
      'Adicionar proteção lateral e alforjes extras',
    ],
  },
};

export function WorkbenchModal({
  open,
  campaign,
  language,
  isCrafting,
  lastResult,
  onClearResult,
  onClose,
  onExecuteCraft,
}: WorkbenchModalProps) {
  const [targetKind, setTargetKind] = useState<'item' | 'vehicle'>('item');
  const [targetId, setTargetId] = useState<string>('');
  const [secondaryItemId, setSecondaryItemId] = useState<string>('');
  const [materialsSpent, setMaterialsSpent] = useState<number>(3);
  const [blueprintIdea, setBlueprintIdea] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const availableMaterials = campaign.stronghold?.supplies?.materials ?? 0;
  const vehicles = campaign.stronghold?.vehicles ?? [];
  const hasWorkshop = Boolean(
    campaign.stronghold?.upgrades.some((u) => u.id === 'workshop'),
  );

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return campaign.player.inventory.filter((item) => {
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        (item.note ?? '').toLowerCase().includes(q)
      );
    });
  }, [campaign.player.inventory, searchQuery]);

  if (!open) return null;

  const selectedItem =
    targetKind === 'item'
      ? campaign.player.inventory.find((i) => i.id === targetId) ??
        filteredItems[0]
      : undefined;
  const selectedVehicle =
    targetKind === 'vehicle'
      ? vehicles.find((v) => v.id === targetId) ?? vehicles[0]
      : undefined;

  const resolvedTargetId =
    targetKind === 'item' ? selectedItem?.id ?? '' : selectedVehicle?.id ?? '';

  const effectiveMaterials = Math.min(materialsSpent, availableMaterials);
  const secondaryOptions = campaign.player.inventory.filter(
    (i) => i.id !== resolvedTargetId,
  );

  const canCraft =
    Boolean(resolvedTargetId) &&
    !isCrafting &&
    (effectiveMaterials > 0 || Boolean(secondaryItemId));

  const t = (pt: string, en: string, fr: string) => pickLang(language, pt, en, fr);
  const localizedIdeaPresets: Record<
    WorldThemeId,
    { item: string[]; vehicle: string[] }
  > = {
    zombies: {
      item: [
        t('Instalar supressor & mira tática', 'Install suppressor & tactical sight', 'Installer silencieux & viseur tactique'),
        t('Reforçar empunhadura e lâmina', 'Reinforce grip and blade', 'Renforcer la poignée et la lame'),
        t('Adicionar placas balísticas leves', 'Add light ballistic plates', 'Ajouter des plaques balistiques légères'),
        t('Montar kit de trauma aprimorado', 'Assemble upgraded trauma kit', 'Monter un kit de traumatologie amélioré'),
      ],
      vehicle: [
        t('Instalar chapas e grades nas janelas', 'Install plates & grilles on windows', 'Installer plaques et grilles aux vitres'),
        t('Reforçar para-choque dianteiro com correntes', 'Reinforce front bumper with chains', 'Renforcer le pare-chocs avec des chaînes'),
        t('Adaptar tanque auxiliar de combustível', 'Fit auxiliary fuel tank', 'Adapter un réservoir auxiliaire'),
        t('Silenciar escapamento para deslocamento furtivo', 'Silence exhaust for stealth travel', 'Assourdir l’échappement pour la discrétion'),
      ],
    },
    apocalyptic: {
      item: [
        t('Reforçar arma com aço temperado', 'Reinforce weapon with tempered steel', 'Renforcer l’arme en acier trempé'),
        t('Adaptar filtro avançado e vedação', 'Fit advanced filter & sealing', 'Adapter un filtre avancé et étanche'),
        t('Calibrar mira de longo alcance', 'Calibrate long-range scope', 'Calibrer une lunette longue portée'),
      ],
      vehicle: [
        t('Blindar cabine e pneus reforçados', 'Armor cabin & reinforce tires', 'Blinder la cabine et renforcer les pneus'),
        t('Instalar grade frontal quebra-barricadas', 'Install barricade-breaker ram grille', 'Installer un pare-buffle brise-barricades'),
        t('Melhorar eficiência do motor', 'Improve engine efficiency', 'Améliorer le rendement du moteur'),
      ],
    },
    cyberpunk: {
      item: [
        t('Overclock de chip e mira inteligente', 'Overclock chip & smart sight', 'Overclock de puce & visée intelligente'),
        t('Adicionar revestimento anti-scanner', 'Add anti-scanner coating', 'Ajouter un revêtement anti-scanner'),
        t('Integrar módulo empunhadura háptica', 'Integrate haptic grip module', 'Intégrer un module de poignée haptique'),
      ],
      vehicle: [
        t('Blindagem de fibra de carbono', 'Carbon-fiber armoring', 'Blindage en fibre de carbone'),
        t('Injeção turbo e modo furtivo', 'Turbo injection & stealth mode', 'Injection turbo & mode furtif'),
      ],
    },
    mystery: {
      item: [
        t('Ajustar mecanismo de precisão', 'Tune precision mechanism', 'Régler le mécanisme de précision'),
        t('Esconder compartimento secreto', 'Hide secret compartment', 'Dissimuler un compartiment secret'),
        t('Reforçar estojo e lentes de análise', 'Reinforce case & forensic lenses', 'Renforcer l’étui et les lentilles d’analyse'),
      ],
      vehicle: [
        t('Revisão completa e chassi reforçado', 'Full overhaul & reinforced chassis', 'Révision complète & châssis renforcé'),
        t('Compartimento oculto no porta-malas', 'Hidden compartment in trunk', 'Compartiment caché dans le coffre'),
      ],
    },
    fantasy: {
      item: [
        t('Forjar lâmina com runas protetoras', 'Forge blade with ward runes', 'Forger la lame avec des runes protectrices'),
        t('Reforçar armadura com placas nobres', 'Reinforce armor with noble plates', 'Renforcer l’armure avec des plaques nobles'),
        t('Imbuir acessório com energia arcana', 'Imbue accessory with arcane energy', 'Imprégner l’accessoire d’énergie arcanique'),
      ],
      vehicle: [
        t('Reforçar sela/carruagem com ferragens rúnicas', 'Reinforce saddle/carriage with runed iron', 'Renforcer selle/calèche avec ferrures runiques'),
        t('Adicionar proteção lateral e alforjes extras', 'Add side armor & extra saddlebags', 'Ajouter protection latérale et sacoches'),
      ],
    },
  };
  const presets =
    localizedIdeaPresets[campaign.world.primaryTheme] ?? IDEA_PRESETS.zombies;
  const activePresets =
    targetKind === 'vehicle' ? presets.vehicle : presets.item;

  const handleForge = () => {
    if (!canCraft) return;
    onClearResult();
    onExecuteCraft({
      targetKind,
      targetId: resolvedTargetId,
      secondaryItemId: secondaryItemId || undefined,
      materialsSpent: effectiveMaterials,
      blueprintIdea: blueprintIdea.trim() || undefined,
    });
  };

  return (
    <div
      onClick={onClose}
      className="animate-backdrop-in fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-2.5 sm:p-4 backdrop-blur-md"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-modal-spring flex h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-2xl"
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-3.5 sm:px-5">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--border-strong)] bg-[#fb923c]/15 text-[#fb923c]">
              <Hammer className="h-5 w-5" />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
                  {t('Bancada de Crafting & Oficina', 'Crafting Workbench & Workshop', 'Établi de fabrication & Atelier')}
                </h2>
                {hasWorkshop ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-[var(--success)]/45 bg-[var(--success)]/12 px-2 py-0.5 text-[10px] font-semibold text-[var(--success)]">
                    <Wrench className="h-2.5 w-2.5" />
                    {t('Oficina Ativa', 'Workshop Active', 'Atelier actif')}
                  </span>
                ) : null}
              </div>
              <p className="text-[11px] text-[var(--text-muted)]">
                {t(
                  'Combine itens, componentes e Materiais da Base para criar melhorias reais',
                  'Combine items, parts, and Base Materials to forge real upgrades',
                  'Combinez objets, composants et matériaux de base pour créer de vraies améliorations',
                )}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[#fb923c]">
              <Package className="h-3.5 w-3.5" />
              {t('Materiais:', 'Materials:', 'Matériaux :')} <span className="font-mono-tech">{availableMaterials}</span>
            </span>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[var(--border-subtle)] p-1.5 text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Mode Tabs */}
        <div className="flex items-center gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 px-4 py-2.5 sm:px-5">
          <button
            type="button"
            onClick={() => {
              setTargetKind('item');
              setTargetId('');
              setSecondaryItemId('');
            }}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
              targetKind === 'item'
                ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
            }`}
          >
            <Shield className="h-3.5 w-3.5" />
            {t('Itens & Equipamentos', 'Items & Gear', 'Objets & Équipement')} ({campaign.player.inventory.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setTargetKind('vehicle');
              setTargetId('');
              setSecondaryItemId('');
            }}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
              targetKind === 'vehicle'
                ? 'border-[#38bdf8] bg-[#38bdf8]/15 text-[#38bdf8]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
            }`}
          >
            <Truck className="h-3.5 w-3.5" />
            {t('Frota & Veículos', 'Fleet & Vehicles', 'Flotte & Véhicules')} ({vehicles.length})
          </button>
        </div>

        {/* Content Grid */}
        <div className="grid flex-1 grid-cols-1 overflow-hidden lg:grid-cols-[310px_1fr]">
          {/* Left: Target Picker */}
          <div className="flex flex-col overflow-hidden border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/40 p-3.5 lg:border-r lg:border-b-0">
            <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              {t('1. Escolha o Alvo', '1. Choose Target', '1. Choisir la cible')}
            </div>

            {targetKind === 'item' ? (
              <>
                <div className="relative mb-2.5">
                  <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={t('Buscar item...', 'Search item...', 'Rechercher un objet...')}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-1.5 pr-3 pl-8 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>
                <div className="flex-1 space-y-1.5 overflow-y-auto pr-1">
                  {filteredItems.map((item) => {
                    const active = item.id === resolvedTargetId;
                    const rar = RARITY_META[item.rarity ?? 'common'];
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setTargetId(item.id);
                          if (secondaryItemId === item.id) setSecondaryItemId('');
                        }}
                        className={`w-full rounded-xl border p-2.5 text-left transition ${
                          active
                            ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-xs font-semibold text-[var(--text-primary)]">
                            {item.name}
                          </span>
                          <span
                            className="shrink-0 text-[9px] font-bold uppercase"
                            style={{ color: rar.color }}
                          >
                            {getRarityLabel(item.rarity ?? 'common', language)}
                          </span>
                        </div>
                        {item.note ? (
                          <p className="mt-0.5 truncate text-[10px] text-[var(--text-muted)]">
                            {item.note}
                          </p>
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </>
            ) : (
              <div className="flex-1 space-y-2 overflow-y-auto">
                {vehicles.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-[var(--border-subtle)] p-4 text-center text-xs text-[var(--text-muted)]">
                    {t(
                      'Nenhum veículo na Garagem ainda. Use Auto-Organizar no Inventário se tiver um veículo na mochila.',
                      'No vehicles in the Garage yet. Use Auto-Sort in Inventory if you have a vehicle in your pack.',
                      'Aucun véhicule au garage pour l’instant. Utilisez le tri automatique si vous en avez un dans le sac.',
                    )}
                  </div>
                ) : (
                  vehicles.map((veh) => {
                    const active = veh.id === resolvedTargetId;
                    return (
                      <button
                        key={veh.id}
                        type="button"
                        onClick={() => setTargetId(veh.id)}
                        className={`w-full rounded-xl border p-3 text-left transition ${
                          active
                            ? 'border-[#38bdf8] bg-[#38bdf8]/12'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-xs font-semibold text-[var(--text-primary)]">
                            {veh.name}
                          </span>
                          <span className="rounded bg-[var(--bg-elevated)] px-1.5 py-0.5 text-[10px] text-[var(--text-muted)]">
                            {veh.kind}
                          </span>
                        </div>
                        <div className="mt-1.5 flex items-center gap-3 text-[10px] text-[var(--text-secondary)]">
                          <span>{t('Integridade:', 'Integrity:', 'Intégrité :')} {veh.condition}%</span>
                          <span>{t('Combustível:', 'Fuel:', 'Carburant :')} {veh.fuel}%</span>
                        </div>
                        {veh.note ? (
                          <p className="mt-1 line-clamp-2 text-[10px] text-[var(--text-muted)]">
                            {veh.note}
                          </p>
                        ) : null}
                      </button>
                    );
                  })
                )}
              </div>
            )}
          </div>

          {/* Right: Crafting Station */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-5">
            {lastResult ? (
              <div className="mb-4 rounded-2xl border border-[var(--success)]/50 bg-[var(--success)]/10 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-[var(--success)]">
                    <CheckCircle2 className="h-4 w-4" />
                    {t(`Projeto Concluído (+${lastResult.xpGain} XP)`, `Project Completed (+${lastResult.xpGain} XP)`, `Projet terminé (+${lastResult.xpGain} XP)`)}
                  </div>
                  <button
                    type="button"
                    onClick={onClearResult}
                    className="text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  >
                    {t('Fechar aviso', 'Dismiss', 'Fermer')}
                  </button>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-primary)]">
                  {lastResult.narrativeLog}
                </p>
                {lastResult.upgradedItem ? (
                  <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11px]">
                    <span className="font-semibold text-[var(--accent)]">
                      {lastResult.upgradedItem.name}
                    </span>
                    <span
                      className="rounded px-1.5 py-0.5 text-[10px] font-bold uppercase"
                      style={{
                        color: RARITY_META[lastResult.upgradedItem.rarity].color,
                        backgroundColor: 'var(--bg-surface)',
                      }}
                    >
                      {getRarityLabel(lastResult.upgradedItem.rarity, language)}
                    </span>
                    {lastResult.upgradedItem.bonuses
                      ? Object.entries(lastResult.upgradedItem.bonuses)
                          .filter(([, v]) => Boolean(v))
                          .map(([k, v]) => (
                            <span
                              key={k}
                              className="font-mono-tech rounded bg-[var(--bg-surface)] px-1.5 py-0.5 text-[10px] text-[var(--success)]"
                            >
                              {k === 'maxVigor'
                                ? `+${v} ${t('Vigor Máx', 'Max Vigor', 'Vigueur max')}`
                                : `+${v} ${ATTRIBUTE_META[k as AttributeId]?.short[language] ?? k.toUpperCase()}`}
                            </span>
                          ))
                      : null}
                  </div>
                ) : null}
                {lastResult.upgradedVehicle ? (
                  <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11px]">
                    <span className="font-semibold text-[#38bdf8]">
                      {lastResult.upgradedVehicle.name}
                    </span>
                    <span className="rounded bg-[var(--bg-surface)] px-1.5 py-0.5 text-[10px] text-[var(--success)]">
                      +{lastResult.upgradedVehicle.conditionGain}% {t('Integridade', 'Integrity', 'Intégrité')}
                    </span>
                    {lastResult.upgradedVehicle.fuelGain > 0 ? (
                      <span className="rounded bg-[var(--bg-surface)] px-1.5 py-0.5 text-[10px] text-[#38bdf8]">
                        +{lastResult.upgradedVehicle.fuelGain}% {t('Combustível', 'Fuel', 'Carburant')}
                      </span>
                    ) : null}
                  </div>
                ) : null}
              </div>
            ) : null}

            <div className="space-y-4">
              {/* Target Preview */}
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  {t('Alvo Selecionado', 'Selected Target', 'Cible sélectionnée')}
                </div>
                {targetKind === 'item' && selectedItem ? (
                  <div className="mt-1">
                    <div className="font-display text-sm font-semibold text-[var(--text-primary)]">
                      {selectedItem.name}
                    </div>
                    <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                      {selectedItem.note || t('Equipamento padrão pronto para modificação na bancada.', 'Standard gear ready for workbench modification.', 'Équipement standard prêt pour modification sur l’établi.')}
                    </p>
                  </div>
                ) : targetKind === 'vehicle' && selectedVehicle ? (
                  <div className="mt-1">
                    <div className="font-display text-sm font-semibold text-[#38bdf8]">
                      {selectedVehicle.name} ({selectedVehicle.kind})
                    </div>
                    <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                      {selectedVehicle.note || t('Veículo da frota pronto para blindagem, revisão ou customização.', 'Fleet vehicle ready for armoring, tune-up, or customization.', 'Véhicule prêt pour blindage, révision ou personnalisation.')}
                    </p>
                  </div>
                ) : (
                  <p className="mt-1 text-xs text-[var(--text-muted)]">
                    {t('Selecione um item ou veículo na coluna à esquerda.', 'Select an item or vehicle from the left column.', 'Sélectionnez un objet ou véhicule dans la colonne de gauche.')}
                  </p>
                )}
              </div>

              {/* Optional Secondary Component */}
              <div>
                <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  {t('2. Combinar com Outro Item (Opcional — será consumido)', '2. Combine with Another Item (Optional — will be consumed)', '2. Combiner avec un autre objet (Optionnel — sera consommé)')}
                </label>
                <select
                  value={secondaryItemId}
                  onChange={(e) => setSecondaryItemId(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                >
                  <option value="">{t('Nenhum item secundário (apenas Materiais da Base)', 'No secondary item (Base Materials only)', 'Aucun objet secondaire (Matériaux de base uniquement)')}</option>
                  {secondaryOptions.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name} (x{item.quantity})
                    </option>
                  ))}
                </select>
              </div>

              {/* Materials Investment */}
              <div>
                <div className="mb-1.5 flex items-center justify-between text-[11px]">
                  <span className="font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    {t('3. Materiais da Base a Investir', '3. Base Materials to Invest', '3. Matériaux de base à investir')}
                  </span>
                  <span className="font-mono-tech font-semibold text-[#fb923c]">
                    {effectiveMaterials} / {availableMaterials} {t('disponíveis', 'available', 'disponibles')}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {[0, 1, 3, 5, 8].map((qty) => {
                    const disabled = qty > availableMaterials;
                    const active = effectiveMaterials === qty;
                    return (
                      <button
                        key={qty}
                        type="button"
                        disabled={disabled}
                        onClick={() => setMaterialsSpent(qty)}
                        className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition disabled:opacity-35 ${
                          active
                            ? 'border-[#fb923c] bg-[#fb923c]/18 text-[#fb923c]'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                        }`}
                      >
                        {qty === 0 ? t('0 (Só combinação)', '0 (Combine only)', '0 (Combinaison seule)') : `${qty} ${t('Materiais', 'Materials', 'Matériaux')}`}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Creative Idea */}
              <div>
                <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  {t('4. Qual melhoria você quer criar? (Opcional)', '4. What upgrade do you want to craft? (Optional)', '4. Quelle amélioration créer ? (Optionnel)')}
                </label>
                <textarea
                  rows={2}
                  value={blueprintIdea}
                  onChange={(e) => setBlueprintIdea(e.target.value)}
                  placeholder={t(
                    'Ex.: Soldar chapas e correntes na caminhonete, instalar supressor na pistola, reforçar colete...',
                    'e.g., Weld armor plates onto pickup, attach pistol suppressor, reinforce vest...',
                    'Ex. : Souder des plaques sur le pick-up, monter un silencieux, renforcer le gilet...',
                  )}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
                />
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {activePresets.map((idea) => (
                    <button
                      key={idea}
                      type="button"
                      onClick={() => setBlueprintIdea(idea)}
                      className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1 text-[10px] text-[var(--text-secondary)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
                    >
                      + {idea}
                    </button>
                  ))}
                </div>
              </div>

              {/* Submit CTA */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4">
                <p className="text-[11px] text-[var(--text-muted)]">
                  {availableMaterials === 0 && !secondaryItemId
                    ? t('Você precisa de pelo menos 1 Material na Base ou 1 item secundário.', 'You need at least 1 Base Material or 1 secondary item.', 'Il faut au moins 1 matériau de base ou 1 objet secondaire.')
                    : t('A IA valida a coerência no universo e gera bônus e descrição permanentes.', 'The AI validates universe consistency and generates permanent bonuses & description.', 'L’IA valide la cohérence de l’univers et génère des bonus et une description permanents.')}
                </p>
                <button
                  type="button"
                  disabled={!canCraft}
                  onClick={handleForge}
                  className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-xs font-semibold text-[var(--accent-ink)] transition hover:brightness-110 disabled:opacity-40"
                >
                  <Sparkles
                    className={`h-4 w-4 ${isCrafting ? 'animate-spin' : ''}`}
                  />
                  {isCrafting
                    ? t('Trabalhando na Bancada...', 'Working at Workbench...', 'Travail à l’établi...')
                    : targetKind === 'vehicle'
                      ? t('Modificar Veículo', 'Modify Vehicle', 'Modifier le véhicule')
                      : t('Forjar / Aprimorar Item', 'Forge / Upgrade Item', 'Forger / Améliorer l’objet')}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
