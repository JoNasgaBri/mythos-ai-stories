import {
  demoForgeWorld,
  demoGenerateEpilogue,
  demoPulseStory,
  demoStartStory,
  demoSummarizeChronicle,
  demoTurnStory,
} from '../engine/demoEngine';
import {
  generateDemoPortraitArt,
  generateDemoSceneArt,
} from '../engine/demoArtwork';
import {
  createDemoClashInit,
} from '../engine/clashSystem';
import {
  createStarterOperationsForCampaign,
  createStarterRecruitsForCampaign,
} from '../engine/orgSystem';
import { enrichItemDefaults } from '../engine/itemSystem';
import { computeBondRank } from '../engine/bondSystem';
import {
  DND_CLASSES,
  DND_CONDITIONS,
  DND_XP_DELTAS,
} from '../data/dnd52Catalog';
import {
  applyDndDamageWithTempHp,
  applyDndTempHpGain,
  computeClassResourcesForLevel,
  computeMaxHpForRuleset,
  computeNpcArmorClass,
  computeNpcMaxHpForRuleset,
  computeSpellSlotsForClass,
  getDifficultyBalance,
  getMaxInspirationForRuleset,
  getXpDeltaForRuleset,
} from '../engine/dnd52Rules';
import {
  ATTRIBUTE_KEYS,
  defaultAffinityFromStance,
  defaultNpcAttributes,
  deriveRelationshipFromAffinity,
  getAsiPointsForLevel,
  getEffectiveAttributes,
  getProficiencyBonus,
  inferEquipSlotFromCategory,
  inferItemStorage,
  inferNpcAssistAttribute,
  inferSkillAttribute,
  MAX_LEVEL,
  RELATIONSHIP_META,
  syncSkillLevels,
} from '../engine/rpgSystem';
import type {
  AiStateChanges,
  AppSettings,
  Campaign,
  CanonFact,
  CharacterAttributes,
  ClashArchetype,
  ClashInitResponse,
  CraftRequest,
  CraftResponse,
  DiceRollResult,
  EpilogueResponse,
  FactionRecord,
  ForgeWorldRequest,
  ForgedWorldBlueprint,
  IllustrationResponse,
  InventoryItem,
  ItemRarity,
  JournalSummaryResponse,
  LanguageId,
  LocationRecord,
  MapGeocodeResponse,
  NpcRecord,
  OrgOperation,
  OrgOperationOutcomeGrade,
  OrgOperationReportResponse,
  OrgOperationsResponse,
  OrgRecruitsResponse,
  PlayerState,
  Quest,
  SkillProgress,
  SpeechResponse,
  StateDelta,
  StoryEntry,
  StoryTurnResponse,
  TalentRecord,
  WorldCodex,
  WorldConfig,
  WorldEventCategory,
  WorldEventResponse,
  WorldRumorsResponse,
  WorldThemeId,
} from '../types/game';

export interface ApiHealthStatus {
  ok: boolean;
  hasServerKey: boolean;
  defaultModel: string;
}

export async function fetchApiHealth(): Promise<ApiHealthStatus> {
  try {
    const res = await fetch('/api/health');
    if (!res.ok) throw new Error('Health check failed');
    return (await res.json()) as ApiHealthStatus;
  } catch {
    return { ok: false, hasServerKey: false, defaultModel: 'gemini-3.8-flash' };
  }
}

export function shouldUseGemini(
  settings: AppSettings,
  health: ApiHealthStatus,
): boolean {
  if (settings.forceDemoMode) return false;
  return Boolean(settings.geminiApiKey.trim()) || health.hasServerKey;
}

async function postJson<T>(
  url: string,
  body: unknown,
  settings: AppSettings,
  signal?: AbortSignal,
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (settings.geminiApiKey.trim()) {
    headers['x-gemini-api-key'] = settings.geminiApiKey.trim();
  }
  const response = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
    signal,
  });
  if (!response.ok) {
    const errBody = (await response.json().catch(() => ({}))) as {
      error?: string;
      code?: string;
    };
    throw new Error(errBody.error || `API request failed (${response.status})`);
  }
  return (await response.json()) as T;
}

function briefDemoDelay(ms = 480): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Strips large base64 data URLs (scene art, portraits, cover) and keeps only
 * the recent entry window before POSTing to serverless API routes.
 * Prevents HTTP 413 Payload Too Large on Vercel (4.5 MB limit) and makes mobile turns instant.
 */
function stripHeavyMediaForApi(campaign: Campaign): Campaign {
  return {
    ...campaign,
    coverImageUrl: undefined,
    mapMeta: campaign.mapMeta
      ? { ...campaign.mapMeta, customArtMapUrl: undefined }
      : undefined,
    player: {
      ...campaign.player,
      portraitUrl: undefined,
    },
    codex: {
      ...campaign.codex,
      npcs: campaign.codex.npcs.map((n) => ({
        ...n,
        portraitUrl: undefined,
      })),
    },
    entries: campaign.entries.slice(-20).map((e) => ({
      ...e,
      imageUrl: undefined,
      beats: undefined,
    })),
    activeClash: campaign.activeClash
      ? {
          ...campaign.activeClash,
          roundLog: campaign.activeClash.roundLog.slice(-6),
        }
      : null,
  };
}

export async function requestClashInit(
  campaign: Campaign,
  settings: AppSettings,
  health: ApiHealthStatus,
  opts?: {
    requestedArchetype?: ClashArchetype;
    customPremise?: string;
  },
): Promise<ClashInitResponse> {
  if (shouldUseGemini(settings, health)) {
    try {
      const res = await postJson<ClashInitResponse>(
        '/api/story/clash-init',
        {
          campaign: stripHeavyMediaForApi(campaign),
          requestedArchetype: opts?.requestedArchetype,
          customPremise: opts?.customPremise,
        },
        settings,
      );
      if (Array.isArray(res.enemies) && res.enemies.length > 0) {
        return res;
      }
    } catch {
      // Fall back cleanly to deterministic thematic Demo generator
    }
  }
  await briefDemoDelay(320);
  return createDemoClashInit(campaign, opts?.requestedArchetype);
}

export async function requestStoryStart(
  campaign: Campaign,
  settings: AppSettings,
  health: ApiHealthStatus,
): Promise<StoryTurnResponse> {
  if (shouldUseGemini(settings, health)) {
    return postJson<StoryTurnResponse>(
      '/api/story/start',
      {
        campaign: stripHeavyMediaForApi(campaign),
        responseLength: settings.responseLength,
        narrationPrefs: {
          responseLength: settings.responseLength,
          narrativeStyle: settings.narrativeStyle,
          narrativePerspective: settings.narrativePerspective,
          customAiInstructions: settings.customAiInstructions,
        },
        model: settings.geminiModel,
      },
      settings,
    );
  }
  await briefDemoDelay(520);
  return demoStartStory(campaign);
}

export async function requestStoryTurn(
  campaign: Campaign,
  action: string,
  diceRoll: DiceRollResult | undefined,
  settings: AppSettings,
  health: ApiHealthStatus,
  crisisMode?: 'survival_test' | 'breaking_point',
  signal?: AbortSignal,
  clashRoundContext?: string,
): Promise<StoryTurnResponse> {
  if (shouldUseGemini(settings, health)) {
    return postJson<StoryTurnResponse>(
      '/api/story/turn',
      {
        campaign: stripHeavyMediaForApi(campaign),
        action,
        diceRoll,
        responseLength: settings.responseLength,
        narrationPrefs: {
          responseLength: settings.responseLength,
          narrativeStyle: settings.narrativeStyle,
          narrativePerspective: settings.narrativePerspective,
          customAiInstructions: settings.customAiInstructions,
        },
        model: settings.geminiModel,
        crisisMode,
        clashRoundContext,
      },
      settings,
      signal,
    );
  }
  await briefDemoDelay(560);
  return demoTurnStory(
    campaign,
    action,
    diceRoll,
    settings.responseLength,
    crisisMode,
    clashRoundContext,
  );
}

export async function requestLivingWorldPulse(
  campaign: Campaign,
  settings: AppSettings,
  health: ApiHealthStatus,
  signal?: AbortSignal,
): Promise<StoryTurnResponse> {
  if (shouldUseGemini(settings, health)) {
    return postJson<StoryTurnResponse>(
      '/api/story/pulse',
      { campaign: stripHeavyMediaForApi(campaign) },
      settings,
      signal,
    );
  }
  await briefDemoDelay(400);
  return demoPulseStory(campaign);
}

export async function requestJournalSummary(
  campaign: Campaign,
  mode: 'chapter' | 'arc_compression',
  settings: AppSettings,
  health: ApiHealthStatus,
): Promise<JournalSummaryResponse> {
  if (shouldUseGemini(settings, health)) {
    return postJson<JournalSummaryResponse>(
      '/api/story/summarize',
      { campaign: stripHeavyMediaForApi(campaign), mode },
      settings,
    );
  }
  await briefDemoDelay(320);
  return demoSummarizeChronicle(campaign, mode);
}

export async function requestCampaignEpilogue(
  campaign: Campaign,
  outcome: 'fallen' | 'victory',
  settings: AppSettings,
  health: ApiHealthStatus,
): Promise<EpilogueResponse> {
  if (shouldUseGemini(settings, health)) {
    return postJson<EpilogueResponse>(
      '/api/story/epilogue',
      {
        campaign: stripHeavyMediaForApi(campaign),
        outcome,
        model: settings.geminiModel,
      },
      settings,
    );
  }
  await briefDemoDelay(540);
  return demoGenerateEpilogue(campaign, outcome);
}

export async function requestForgeWorld(
  request: ForgeWorldRequest,
  settings: AppSettings,
  health: ApiHealthStatus,
): Promise<ForgedWorldBlueprint> {
  if (shouldUseGemini(settings, health)) {
    return postJson<ForgedWorldBlueprint>(
      '/api/story/forge',
      { request, model: settings.geminiModel },
      settings,
    );
  }
  await briefDemoDelay(520);
  return demoForgeWorld(request);
}

export async function requestWorldEvent(
  campaign: Campaign,
  settings: AppSettings,
  health: ApiHealthStatus,
  options?: {
    lastActionText?: string;
    suggestedCategory?: WorldEventCategory;
    triggerReason?: string;
  },
): Promise<WorldEventResponse> {
  if (shouldUseGemini(settings, health)) {
    return postJson<WorldEventResponse>(
      '/api/story/event',
      {
        campaign: stripHeavyMediaForApi(campaign),
        lastActionText: options?.lastActionText,
        suggestedCategory: options?.suggestedCategory,
        triggerReason: options?.triggerReason,
      },
      settings,
    );
  }
  await briefDemoDelay(440);
  const companion = campaign.codex.npcs.find((n) => n.inParty && n.status === 'alive');
  const category = options?.suggestedCategory ?? 'dilemma';
  const loc = campaign.currentLocation || 'sua região';
  return {
    title:
      category === 'opportunity'
        ? 'Carga Abandonada na Rota Lateral'
        : category === 'base'
          ? 'Batida Inesperada no Portão'
          : 'Sinal de Emergência Próximo',
    category,
    urgency: category === 'crisis' ? 'urgent' : 'medium',
    description: `Enquanto a rotina avança em ${loc}, um imprevisto quebra o silêncio: um veículo civil parado na estrada secundária pisca os faróis intermitentemente enquanto alguém pede ajuda por suprimentos médicos e informações sobre bloqueios na região.`,
    companionReaction: companion
      ? {
          speaker: companion.name,
          quote:
            'Pode ser uma oportunidade de ganhar um aliado confiável... ou uma armadilha para descobrir onde ficamos. Como você quer jogar essa?',
        }
      : undefined,
    choices: [
      {
        label: 'Ajudar oferecendo suprimentos e ouvir o que sabem',
        consequenceHint: '-1 Remédio · +10 Afinidade · Nova informação',
        intent: 'diplomatic',
        risk: 'low',
        requiresRoll: false,
        attribute: 'cha',
        supplyDeltas: { meds: -1 },
        affinityDelta: companion ? 10 : undefined,
        targetNpcName: companion?.name,
        tensionDelta: -5,
        narrativeHook:
          'Decido ajudar os viajantes oferecendo um kit médico da base e conversando para descobrir o que viram nas estradas.',
      },
      {
        label: 'Negociar à distância trocando informação por abrigo breve',
        consequenceHint: 'Teste d20 (CAR) · Preserva segredo da base',
        intent: 'diplomatic',
        risk: 'medium',
        requiresRoll: true,
        attribute: 'cha',
        supplyDeltas: { materials: 2 },
        narrativeHook:
          'Mantenho distância segura e negocio com firmeza, oferecendo ajuda limitada apenas em troca de peças e informações verificáveis.',
      },
      {
        label: 'Manter silêncio total e reforçar a vigilância do perímetro',
        consequenceHint: '+5 Defesa · +6 Tensão · Segurança máxima',
        intent: 'stealth',
        risk: 'safe',
        requiresRoll: false,
        attribute: 'wis',
        defenseDelta: 5,
        tensionDelta: 6,
        narrativeHook:
          'Apago qualquer sinal visível, mantenho silêncio absoluto e reforço a vigilância até o veículo seguir caminho.',
      },
    ],
    engineUsed: 'demo',
  };
}

export async function requestWorldRumors(
  campaign: Campaign,
  settings: AppSettings,
  health: ApiHealthStatus,
): Promise<WorldRumorsResponse> {
  if (shouldUseGemini(settings, health)) {
    return postJson<WorldRumorsResponse>(
      '/api/story/rumors',
      { campaign: stripHeavyMediaForApi(campaign) },
      settings,
    );
  }
  await briefDemoDelay(420);
  const theme = campaign.world.primaryTheme;
  const channelByTheme: Record<WorldThemeId, { name: string; sub: string; src: string }> = {
    zombies: {
      name: 'Frequência 104.7 FM & Rede Local',
      sub: 'Sinal intermitente · Monitorando boletins civis',
      src: 'Boletim de Emergência',
    },
    apocalyptic: {
      name: 'Onda Curta & Rádio dos Comboios',
      sub: 'Estática moderada · Transmissões da região',
      src: 'Operador da Estrada',
    },
    cyberpunk: {
      name: 'Feed da Darknet & Rede Urbana',
      sub: 'Canal criptografado · Sinais da cidade',
      src: 'Broker Anônimo',
    },
    mystery: {
      name: 'Edição Extra & Boletim Policial',
      sub: 'Recortes do dia · Rumores da cidade',
      src: 'Gazeta Local',
    },
    fantasy: {
      name: 'Quadro da Taverna & Pergaminhos',
      sub: 'Contratos recentes e boatos de viajantes',
      src: 'Estalajadeiro',
    },
  };
  const ch = channelByTheme[theme] ?? channelByTheme.fantasy;
  const loc = campaign.currentLocation || 'Setor Central';
  return {
    channelName: ch.name,
    channelSubtitle: ch.sub,
    items: [
      {
        headline: `Movimentação incomum perto de ${loc}`,
        source: ch.src,
        body: `Testemunhas relatam comboios fechados e racionamento discreto de suprimentos nas últimas horas. Nenhuma autoridade confirmou o motivo oficial.`,
        locationHint: loc,
        urgency: 'urgent',
        hookAction: `Investigar os relatos de movimentação incomum perto de ${loc} e descobrir o que está sendo escondido.`,
        questTitle: `Sinal em ${loc}`,
      },
      {
        headline: 'Estoque privado disponível para troca rápida',
        source: 'Canal Comunitário',
        body: 'Um comerciante local está liquidando ferramentas, peças reforçadas e mantimentos antes de deixar a região.',
        locationHint: 'Distrito Comercial',
        urgency: 'medium',
        hookAction: 'Ir até o comerciante no Distrito Comercial para negociar peças, suprimentos e informações.',
        questTitle: 'Liquidação de Suprimentos',
      },
      {
        headline: 'Rumor sobre abrigo reforçado fora da rota principal',
        source: 'Viajante de Passagem',
        body: 'Comentários discretos falam de um ponto elevado com gerador próprio e boa visibilidade das estradas.',
        locationHint: 'Colinas do Norte',
        urgency: 'low',
        hookAction: 'Buscar informações sobre o abrigo reforçado nas Colinas do Norte e verificar sua localização no mapa.',
        questTitle: 'Rota das Colinas',
      },
    ],
    engineUsed: 'demo',
  };
}

const RARITY_UPGRADE_STEP: Record<ItemRarity, ItemRarity> = {
  common: 'uncommon',
  uncommon: 'rare',
  rare: 'epic',
  epic: 'legendary',
  legendary: 'legendary',
};

export async function requestCraftUpgrade(
  campaign: Campaign,
  request: CraftRequest,
  settings: AppSettings,
  health: ApiHealthStatus,
): Promise<CraftResponse> {
  if (shouldUseGemini(settings, health)) {
    return postJson<CraftResponse>(
      '/api/story/craft',
      { campaign: stripHeavyMediaForApi(campaign), request },
      settings,
    );
  }
  await briefDemoDelay(480);
  if (request.targetKind === 'vehicle') {
    const veh = (campaign.stronghold?.vehicles ?? []).find((v) => v.id === request.targetId);
    const baseName = veh?.name ?? 'Veículo';
    const idea = request.blueprintIdea?.trim();
    return {
      success: true,
      narrativeLog: `Na oficina da base, você aplicou ${request.materialsSpent} materiais para reforçar ${baseName}${idea ? ` (${idea})` : ''}, elevando sua resistência estrutural e confiabilidade em estrada.`,
      upgradedVehicle: {
        name: baseName.includes('Reforçad') || baseName.includes('Blindad')
          ? baseName
          : `${baseName} (Reforçado)`,
        kind: veh?.kind ?? 'Veículo',
        conditionGain: 25,
        fuelGain: 10,
        note: idea
          ? `Modificação da oficina: ${idea}. Chassi e proteção reforçados.`
          : 'Blindagem leve, suspensão revisada e compartimento otimizado na oficina.',
      },
      xpGain: 40,
      engineUsed: 'demo',
    };
  }

  const item = campaign.player.inventory.find((i) => i.id === request.targetId);
  const nextRarity = RARITY_UPGRADE_STEP[item?.rarity ?? 'common'];
  const idea = request.blueprintIdea?.trim();
  return {
    success: true,
    narrativeLog: `Você trabalhou com precisão na bancada combinando ${item?.name ?? 'o equipamento'} com ${request.materialsSpent} materiais${idea ? ` para ${idea}` : ''}, criando uma versão aprimorada.`,
    upgradedItem: {
      name: item?.name.includes('Aprimorad')
        ? item.name
        : `${item?.name ?? 'Equipamento'} (Aprimorado)`,
      category: item?.category ?? 'tool',
      rarity: nextRarity,
      note: idea
        ? `Customizado na bancada: ${idea}.`
        : 'Reforçado e calibrado na bancada da base.',
      equipSlot: item?.equipSlot ?? 'utility',
      bonuses: {
        ...(item?.bonuses ?? {}),
        dex: ((item?.bonuses?.dex ?? 0) + 1),
      },
    },
    xpGain: 35,
    engineUsed: 'demo',
  };
}

export async function requestSceneIllustration(
  campaign: Campaign,
  entry: StoryEntry,
  settings: AppSettings,
  health: ApiHealthStatus,
): Promise<IllustrationResponse> {
  const title = entry.sceneTitle || campaign.world.title;
  const location = entry.location || campaign.currentLocation;

  if (shouldUseGemini(settings, health)) {
    return postJson<IllustrationResponse>(
      '/api/story/illustrate',
      {
        kind: 'scene',
        theme: campaign.world.primaryTheme,
        worldTitle: campaign.world.title,
        era: campaign.world.era,
        creativePrompt: campaign.world.creativePrompt,
        location,
        sceneTitle: title,
        sceneText: entry.text,
      },
      settings,
    );
  }

  await briefDemoDelay(420);
  return {
    dataUrl: generateDemoSceneArt(
      campaign.world.primaryTheme,
      title,
      location,
      entry.mood || campaign.currentMood,
    ),
    caption: `${location} · ${title}`,
    engineUsed: 'demo',
  };
}

interface RealWorldPreset {
  keywords: string[];
  label: string;
  centerLat: number;
  centerLng: number;
  zoom: number;
  districts: Array<{ keywords: string[]; region: string; lat: number; lng: number }>;
}

const REAL_WORLD_PRESETS: RealWorldPreset[] = [
  {
    keywords: ['miami', 'redland', 'brickell', 'homestead', 'krome', 'everglades', 'flórida', 'florida'],
    label: 'Miami & Redland, Flórida, EUA',
    centerLat: 25.645,
    centerLng: -80.345,
    zoom: 11,
    districts: [
      { keywords: ['redland', 'chácara', 'chacara', 'galpão', 'galpao', 'pomar', 'granja', 'horta', 'tatame', 'vigia', 'estufa', 'bancada', 'suíte', 'suite', 'quarto', 'cozinha', 'pátio', 'patio', 'alojamento'], region: 'Redland', lat: 25.5681, lng: -80.4912 },
      { keywords: ['krome', 'vicinal', 'rural', 'canais'], region: 'Corredor Krome Ave', lat: 25.5585, lng: -80.4785 },
      { keywords: ['homestead', 'supercenter', 'home depot', 'armaria'], region: 'Homestead', lat: 25.4687, lng: -80.4776 },
      { keywords: ['brickell', 'apartamento', 'bistrô', 'bistro', 'café', 'cafe', 'avenida'], region: 'Brickell', lat: 25.7617, lng: -80.1918 },
      { keywords: ['downtown', 'porto', 'bayside', 'centro'], region: 'Downtown Miami', lat: 25.7743, lng: -80.1937 },
      { keywords: ['coral gables', 'coconut grove'], region: 'Coral Gables', lat: 25.7215, lng: -80.2684 },
      { keywords: ['wynwood', 'little havana'], region: 'Wynwood', lat: 25.8042, lng: -80.1989 },
      { keywords: ['miami beach', 'south beach', 'praia'], region: 'Miami Beach', lat: 25.7907, lng: -80.1300 },
      { keywords: ['everglades', 'pântano', 'pantano'], region: 'Everglades', lat: 25.7459, lng: -80.5550 },
    ],
  },
  {
    keywords: ['são paulo', 'sao paulo', 'paulista', 'pinheiros', 'vila madalena', 'interlagos'],
    label: 'São Paulo, Brasil',
    centerLat: -23.5505,
    centerLng: -46.6333,
    zoom: 12,
    districts: [
      { keywords: ['paulista', 'bela vista'], region: 'Av. Paulista', lat: -23.5614, lng: -46.6559 },
      { keywords: ['pinheiros', 'vila madalena'], region: 'Pinheiros', lat: -23.5615, lng: -46.6908 },
      { keywords: ['centro', 'sé', 'república'], region: 'Centro Histórico', lat: -23.5505, lng: -46.6333 },
    ],
  },
  {
    keywords: ['rio de janeiro', 'copacabana', 'ipanema', 'botafogo', 'lapa'],
    label: 'Rio de Janeiro, Brasil',
    centerLat: -22.9068,
    centerLng: -43.1729,
    zoom: 12,
    districts: [
      { keywords: ['copacabana', 'ipanema'], region: 'Zona Sul', lat: -22.9711, lng: -43.1822 },
      { keywords: ['lapa', 'centro'], region: 'Centro / Lapa', lat: -22.9129, lng: -43.1803 },
    ],
  },
  {
    keywords: ['new york', 'nova york', 'manhattan', 'brooklyn', 'queens', 'bronx'],
    label: 'Nova York, EUA',
    centerLat: 40.7128,
    centerLng: -74.006,
    zoom: 12,
    districts: [
      { keywords: ['manhattan', 'times square', 'soho', 'central park'], region: 'Manhattan', lat: 40.758, lng: -73.9855 },
      { keywords: ['brooklyn', 'williamsburg'], region: 'Brooklyn', lat: 40.6782, lng: -73.9442 },
    ],
  },
  {
    keywords: ['tokyo', 'tóquio', 'toquio', 'shibuya', 'shinjuku', 'akihabara'],
    label: 'Tóquio, Japão',
    centerLat: 35.6762,
    centerLng: 139.6503,
    zoom: 12,
    districts: [
      { keywords: ['shibuya'], region: 'Shibuya', lat: 35.6595, lng: 139.7004 },
      { keywords: ['shinjuku'], region: 'Shinjuku', lat: 35.6938, lng: 139.7034 },
      { keywords: ['akihabara'], region: 'Akihabara', lat: 35.7023, lng: 139.7745 },
    ],
  },
  {
    keywords: ['london', 'londres', 'soho', 'westminster', 'camden', 'thames'],
    label: 'Londres, Reino Unido',
    centerLat: 51.5072,
    centerLng: -0.1276,
    zoom: 12,
    districts: [
      { keywords: ['westminster', 'soho'], region: 'Westminster', lat: 51.4975, lng: -0.1357 },
      { keywords: ['camden'], region: 'Camden', lat: 51.539, lng: -0.1426 },
    ],
  },
  {
    keywords: ['paris', 'montmartre', 'seine', 'sena', 'louvre'],
    label: 'Paris, França',
    centerLat: 48.8566,
    centerLng: 2.3522,
    zoom: 12,
    districts: [
      { keywords: ['montmartre'], region: 'Montmartre', lat: 48.8867, lng: 2.3431 },
    ],
  },
  {
    keywords: ['lisboa', 'lisbon', 'alfama', 'chiado'],
    label: 'Lisboa, Portugal',
    centerLat: 38.7223,
    centerLng: -9.1393,
    zoom: 12,
    districts: [],
  },
];

export async function requestMapGeocode(
  campaign: Campaign,
  settings: AppSettings,
  health: ApiHealthStatus,
): Promise<MapGeocodeResponse> {
  if (shouldUseGemini(settings, health)) {
    return postJson<MapGeocodeResponse>(
      '/api/story/map-geo',
      { campaign: stripHeavyMediaForApi(campaign) },
      settings,
    );
  }

  await briefDemoDelay(450);
  const haystack = [
    campaign.world.title,
    campaign.world.era,
    campaign.world.premise,
    campaign.world.history,
    campaign.currentLocation,
    ...campaign.codex.locations.slice(0, 20).map((l) => l.name),
  ]
    .join(' ')
    .toLowerCase();

  const preset = REAL_WORLD_PRESETS.find((p) =>
    p.keywords.some((kw) => haystack.includes(kw)),
  );

  if (!preset) {
    return {
      isRealWorld: false,
      realWorldRegion: campaign.world.title,
      locations: campaign.codex.locations.map((loc) => {
        const commaPart = loc.name.split(',')[1]?.trim();
        return {
          id: loc.id,
          region: loc.region || commaPart || 'Região Central',
        };
      }),
      engineUsed: 'demo',
    };
  }

  const placed: Array<{ lat: number; lng: number }> = [];
  const locations = campaign.codex.locations.map((loc, idx) => {
    const low = `${loc.name} ${loc.description}`.toLowerCase();
    const matchedDistrict = preset.districts.find((d) =>
      d.keywords.some((kw) => low.includes(kw)),
    );
    const baseLat = matchedDistrict?.lat ?? preset.centerLat;
    const baseLng = matchedDistrict?.lng ?? preset.centerLng;
    const region =
      matchedDistrict?.region ||
      loc.region ||
      loc.name.split(',')[1]?.trim() ||
      preset.label.split(',')[0];

    let lat = baseLat;
    let lng = baseLng;
    let step = 0;
    while (
      placed.some(
        (p) => Math.abs(p.lat - lat) < 0.0012 && Math.abs(p.lng - lng) < 0.0012,
      ) &&
      step < 60
    ) {
      step += 1;
      const r = 0.0016 * Math.sqrt(step + idx * 0.05);
      const a = step * 2.399963229728653;
      lat = baseLat + Math.sin(a) * r;
      lng = baseLng + Math.cos(a) * r;
    }
    placed.push({ lat, lng });

    return {
      id: loc.id,
      region,
      lat: Number(lat.toFixed(6)),
      lng: Number(lng.toFixed(6)),
    };
  });

  return {
    isRealWorld: true,
    realWorldRegion: preset.label,
    centerLat: preset.centerLat,
    centerLng: preset.centerLng,
    defaultZoom: preset.zoom,
    locations,
    engineUsed: 'demo',
  };
}

export async function requestFictionalMapArt(
  campaign: Campaign,
  settings: AppSettings,
  health: ApiHealthStatus,
): Promise<IllustrationResponse> {
  const regionSummary = Array.from(
    new Set(
      campaign.codex.locations
        .map((l) => l.region || l.name)
        .filter(Boolean),
    ),
  )
    .slice(0, 14)
    .join(', ');

  const mapBrief = `${campaign.world.premise.slice(0, 200)} Regions and landmarks: ${regionSummary || campaign.currentLocation}.`;

  if (shouldUseGemini(settings, health)) {
    return postJson<IllustrationResponse>(
      '/api/story/illustrate',
      {
        kind: 'map',
        theme: campaign.world.primaryTheme,
        worldTitle: campaign.world.title,
        era: campaign.world.era,
        creativePrompt: campaign.world.creativePrompt,
        location: campaign.currentLocation,
        sceneTitle: `Atlas de ${campaign.world.title}`,
        sceneText: mapBrief,
      },
      settings,
    );
  }

  await briefDemoDelay(450);
  return {
    dataUrl: generateDemoSceneArt(
      campaign.world.primaryTheme,
      `Atlas de ${campaign.world.title}`,
      campaign.currentLocation,
      campaign.currentMood,
    ),
    caption: `Atlas Ilustrado · ${campaign.world.title}`,
    engineUsed: 'demo',
  };
}

export async function requestOrgRecruits(
  campaign: Campaign,
  settings: AppSettings,
  health: ApiHealthStatus,
): Promise<OrgRecruitsResponse> {
  if (shouldUseGemini(settings, health)) {
    return postJson<OrgRecruitsResponse>(
      '/api/story/org-recruits',
      { campaign: stripHeavyMediaForApi(campaign) },
      settings,
    );
  }
  await briefDemoDelay(420);
  return {
    candidates: createStarterRecruitsForCampaign(campaign).map(
      ({ id: _id, ...rest }) => rest,
    ),
    engineUsed: 'demo',
  };
}

export async function requestOrgOperations(
  campaign: Campaign,
  settings: AppSettings,
  health: ApiHealthStatus,
): Promise<OrgOperationsResponse> {
  if (shouldUseGemini(settings, health)) {
    return postJson<OrgOperationsResponse>(
      '/api/story/org-ops',
      { campaign: stripHeavyMediaForApi(campaign) },
      settings,
    );
  }
  await briefDemoDelay(420);
  return {
    operations: createStarterOperationsForCampaign(campaign).map(
      ({
        id: _id,
        status: _status,
        assignedNpcIds: _a,
        assignedVehicleId: _v,
        hoursRemaining: _hr,
        turnsRemaining: _tr,
        startedTurn: _st,
        outcomeGrade: _og,
        outcomeRollSummary: _or,
        outcomeLog: _ol,
        ...rest
      }) => rest,
    ),
    engineUsed: 'demo',
  };
}

export async function requestOrgOperationReport(
  campaign: Campaign,
  params: {
    operation: OrgOperation;
    outcomeGrade: OrgOperationOutcomeGrade;
    rollSummary: string;
    squadNames: string[];
    vehicleName?: string;
    injuredName?: string;
    capturedName?: string;
  },
  settings: AppSettings,
  health: ApiHealthStatus,
): Promise<OrgOperationReportResponse> {
  if (shouldUseGemini(settings, health)) {
    return postJson<OrgOperationReportResponse>(
      '/api/story/org-report',
      {
        campaign: stripHeavyMediaForApi(campaign),
        ...params,
      },
      settings,
    );
  }
  await briefDemoDelay(420);
  const squadStr = params.squadNames.join(', ') || 'A equipe';
  const vehiclePart = params.vehicleName
    ? ` utilizando ${params.vehicleName}`
    : '';
  const outcomeDesc =
    params.outcomeGrade === 'critical'
      ? `executou a operação com precisão cirúrgica, superando as expectativas e trazendo bônus extras`
      : params.outcomeGrade === 'success'
        ? `cumpriu todos os objetivos em ${params.operation.targetLocationName} sem comprometer a base`
        : params.outcomeGrade === 'partial'
          ? `concluiu parte da missão sob pressão, precisando recuar antes de limpar todo o perímetro`
          : `encontrou forte resistência inesperada em ${params.operation.targetLocationName} e precisou abortar a extração`;
  const casualtyLine = params.capturedName
    ? ` No caos da retirada, ${params.capturedName} foi separado(a) do grupo e capturado(a) — uma operação de resgate imediata já foi aberta no Quadro de Operações.`
    : params.injuredName
      ? ` ${params.injuredName} retornou com ferimentos e foi encaminhado(a) à Enfermaria.`
      : '';

  return {
    narrativeReport: `${squadStr} seguiu para ${params.operation.targetLocationName}${vehiclePart} para cumprir "${params.operation.title}". O esquadrão ${outcomeDesc}.${casualtyLine}`,
    squadQuote: params.squadNames[0]
      ? {
          speaker: params.squadNames[0],
          text:
            params.outcomeGrade === 'disaster'
              ? 'Deu tudo errado lá dentro. Precisamos reagrupar agora.'
              : 'Missão cumprida. O material já está sendo descarregado na base.',
        }
      : undefined,
    canonFact: `Operação "${params.operation.title}" (${params.operation.targetLocationName}): ${params.outcomeGrade} com ${squadStr}.`,
    engineUsed: 'demo',
  };
}

export async function requestPortraitIllustration(
  world: Pick<WorldConfig, 'title' | 'primaryTheme' | 'era' | 'creativePrompt'>,
  player: Pick<PlayerState, 'name' | 'occupation' | 'traits'> & {
    equippedItems?: string[];
  },
  settings: AppSettings,
  health: ApiHealthStatus,
): Promise<IllustrationResponse> {
  if (shouldUseGemini(settings, health)) {
    return postJson<IllustrationResponse>(
      '/api/story/illustrate',
      {
        kind: 'portrait',
        theme: world.primaryTheme,
        worldTitle: world.title,
        era: world.era,
        creativePrompt: world.creativePrompt,
        characterName: player.name,
        characterOccupation: player.occupation,
        characterTraits: player.traits,
        equippedItems: player.equippedItems,
      },
      settings,
    );
  }

  await briefDemoDelay(380);
  return {
    dataUrl: generateDemoPortraitArt(
      world.primaryTheme,
      player.name,
      player.occupation,
    ),
    caption: `${player.name} · ${player.occupation}`,
    engineUsed: 'demo',
  };
}

export async function requestNpcPortrait(
  world: Pick<WorldConfig, 'title' | 'primaryTheme' | 'era' | 'creativePrompt'>,
  npc: Pick<
    NpcRecord,
    'name' | 'role' | 'notes' | 'age' | 'height' | 'appearance' | 'personality'
  >,
  settings: AppSettings,
  health: ApiHealthStatus,
): Promise<IllustrationResponse> {
  if (shouldUseGemini(settings, health)) {
    const visualTraits = [
      npc.age ? `Age ${npc.age}` : '',
      npc.height ? `Height ${npc.height}` : '',
      npc.appearance?.trim() || '',
      npc.personality?.trim() ? `Expression/vibe: ${npc.personality.trim()}` : '',
      npc.notes ? npc.notes.slice(0, 140) : '',
    ].filter(Boolean);

    return postJson<IllustrationResponse>(
      '/api/story/illustrate',
      {
        kind: 'portrait',
        theme: world.primaryTheme,
        worldTitle: world.title,
        era: world.era,
        creativePrompt: world.creativePrompt,
        characterName: npc.name,
        characterOccupation: npc.role,
        characterTraits: visualTraits,
      },
      settings,
    );
  }

  await briefDemoDelay(320);
  return {
    dataUrl: generateDemoPortraitArt(world.primaryTheme, npc.name, npc.role),
    caption: `${npc.name} · ${npc.role}`,
    engineUsed: 'demo',
  };
}

const speechAudioCache = new Map<string, string>();

export async function requestSceneSpeech(
  entryId: string,
  text: string,
  language: LanguageId,
  theme: WorldThemeId,
  settings: AppSettings,
  health: ApiHealthStatus,
): Promise<SpeechResponse | null> {
  const cacheKey = `${entryId}_${language}_${theme}`;
  const cached = speechAudioCache.get(cacheKey);
  if (cached) {
    return { dataUrl: cached, mimeType: 'audio/wav', engineUsed: 'gemini' };
  }

  if (shouldUseGemini(settings, health)) {
    const res = await postJson<SpeechResponse>(
      '/api/story/speak',
      { text, language, theme },
      settings,
    );
    if (res.dataUrl) {
      speechAudioCache.set(cacheKey, res.dataUrl);
    }
    return res;
  }

  return null;
}

export function applyStateChanges(
  player: PlayerState,
  changes: AiStateChanges | undefined,
  turn = 0,
  options?: {
    hasTrainingStation?: boolean;
    ruleset?: Campaign['ruleset'];
    difficulty?: Campaign['difficulty'];
  },
): {
  nextPlayer: PlayerState;
  deltas: StateDelta[];
  worldIdentityPatch?: Partial<Pick<WorldConfig, 'title' | 'era' | 'premise'>>;
} {
  if (!changes) {
    return { nextPlayer: player, deltas: [] };
  }

  const ruleset = options?.ruleset ?? (player.dnd ? 'dnd5e_2024' : 'mythos_legacy');
  const difficulty = options?.difficulty ?? 'normal';
  const isDnd = ruleset === 'dnd5e_2024';
  const maxInsp = getMaxInspirationForRuleset(ruleset);
  const hpWord = isDnd ? 'PV' : 'Vigor';

  const deltas: StateDelta[] = [];
  let name = player.name;
  let age = player.age;
  let occupation = player.occupation;
  let worldIdentityPatch:
    | Partial<Pick<WorldConfig, 'title' | 'era' | 'premise'>>
    | undefined;

  if (changes.updateIdentity) {
    const id = changes.updateIdentity;
    if (id.name?.trim()) name = id.name.trim();
    if (typeof id.age === 'number' && id.age >= 14 && id.age <= 999) {
      age = Math.round(id.age);
    }
    if (id.occupation?.trim()) occupation = id.occupation.trim();
    if (id.worldTitle?.trim() || id.worldEra?.trim() || id.worldPremise?.trim()) {
      worldIdentityPatch = {};
      if (id.worldTitle?.trim()) worldIdentityPatch.title = id.worldTitle.trim();
      if (id.worldEra?.trim()) worldIdentityPatch.era = id.worldEra.trim();
      if (id.worldPremise?.trim()) worldIdentityPatch.premise = id.worldPremise.trim();
    }
  }

  let level = player.level ?? 1;
  let xp = player.xp ?? 0;
  let xpToNextLevel = player.xpToNextLevel ?? getXpDeltaForRuleset(level, ruleset);
  let attributePoints = player.attributePoints ?? 0;
  let maxVigor = player.maxVigor;
  let vigor = player.vigor;
  let tension = player.tension;
  const nextAttributes: CharacterAttributes = { ...player.attributes };
  let inspiration =
    typeof player.inspiration === 'number'
      ? Math.max(0, Math.min(maxInsp, player.inspiration))
      : 1;
  let nextDnd = player.dnd
    ? {
        ...player.dnd,
        conditions: [...player.dnd.conditions],
        classResources: player.dnd.classResources.map((r) => ({ ...r })),
        spellSlots: {
          ...player.dnd.spellSlots,
          tiers: Object.fromEntries(
            Object.entries(player.dnd.spellSlots.tiers ?? {}).map(([k, v]) => [k, { ...v }]),
          ),
        },
        deathSaves: { ...player.dnd.deathSaves },
        ...(player.dnd.storyAttributeBoons
          ? { storyAttributeBoons: { ...player.dnd.storyAttributeBoons } }
          : {}),
      }
    : undefined;

  const inventory: InventoryItem[] = player.inventory.map((i) => ({ ...i }));
  if (Array.isArray(changes.addItems)) {
    for (const item of changes.addItems) {
      if (!item?.name) continue;
      const qty = Math.max(1, item.quantity ?? 1);
      const existing = inventory.find(
        (x) => x.name.toLowerCase() === item.name.toLowerCase(),
      );
      if (existing) {
        existing.quantity += qty;
        if (item.rarity && !existing.rarity) existing.rarity = item.rarity;
        if (item.bonuses && !existing.bonuses) existing.bonuses = item.bonuses;
        if (item.dndStats && !existing.dndStats) existing.dndStats = item.dndStats;
      } else {
        const category = item.category ?? 'misc';
        inventory.push(
          enrichItemDefaults({
            id: `item_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            name: item.name,
            category,
            quantity: qty,
            note: item.note,
            rarity: item.rarity ?? 'common',
            storage:
              item.storage ?? inferItemStorage(item.name, category, qty),
            equipSlot:
              item.equipSlot ?? inferEquipSlotFromCategory(category, item.name),
            equipped: false,
            bonuses: item.bonuses,
            dndStats:
              item.dndStats ??
              (isDnd && category === 'consumable' ? { healDice: '2d4+2' } : undefined),
          }),
        );
      }
      deltas.push({
        kind: 'item_add',
        label: `+ ${item.name}${qty > 1 ? ` (x${qty})` : ''}`,
        positive: true,
      });
    }
  }

  if (Array.isArray(changes.removeItems)) {
    for (const itemName of changes.removeItems) {
      const idx = inventory.findIndex(
        (x) => x.name.toLowerCase() === itemName.toLowerCase(),
      );
      if (idx >= 0) {
        if (inventory[idx].quantity > 1) {
          inventory[idx].quantity -= 1;
        } else {
          inventory.splice(idx, 1);
        }
        deltas.push({
          kind: 'item_remove',
          label: `- ${itemName}`,
          positive: false,
        });
      }
    }
  }

  // XP & automatic Level Up progression (official 2024 D&D 5.2 table + BG3 Difficulty XP Multiplier + Subclass/ASI/Boon triggers)
  if (typeof changes.xpGain === 'number' && changes.xpGain > 0) {
    const xpMult = getDifficultyBalance(difficulty).xpMult;
    const xpCap = isDnd
      ? Math.max(400, (DND_XP_DELTAS[Math.max(0, Math.min(19, level - 1))] ?? 300) * 2)
      : 400;
    const baseGained = Math.min(xpCap, Math.round(changes.xpGain));
    const gained = Math.max(1, Math.round(baseGained * xpMult));
    xp += gained;
    deltas.push({
      kind: 'xp',
      label:
        xpMult > 1
          ? `+${gained} XP (+${Math.round((xpMult - 1) * 100)}%)`
          : `+${gained} XP`,
      positive: true,
    });

    while (xp >= xpToNextLevel && level < MAX_LEVEL) {
      const prevProf = getProficiencyBonus(level);
      xp -= xpToNextLevel;
      level += 1;
      xpToNextLevel = getXpDeltaForRuleset(level, ruleset);
      const nextProf = getProficiencyBonus(level);

      const prevMax = maxVigor;
      const nextMax = computeMaxHpForRuleset(
        ruleset,
        {
          level,
          attributes: nextAttributes,
          inventory,
          dnd: nextDnd,
        },
        difficulty,
      );
      maxVigor = Math.max(maxVigor, nextMax);
      const hpBump = Math.max(1, maxVigor - prevMax);
      vigor = Math.min(maxVigor, vigor + (isDnd ? hpBump : 12));

      const perks: string[] = [`+${hpBump} ${hpWord} Máx`];
      if (nextProf > prevProf) perks.push(`BP +${nextProf}`);

      if (isDnd && nextDnd) {
        const cls = DND_CLASSES[nextDnd.classId];
        nextDnd.hitDiceRemaining = Math.min(level, nextDnd.hitDiceRemaining + 1);
        nextDnd.spellSlots = computeSpellSlotsForClass(
          nextDnd.classId,
          level,
          nextDnd.spellSlots,
        );
        const effAttrs = getEffectiveAttributes({ ...player, attributes: nextAttributes, inventory });
        nextDnd.classResources = computeClassResourcesForLevel(
          nextDnd.classId,
          level,
          effAttrs,
          nextDnd.classResources,
          nextDnd.featIds,
        );
        if (level === 3 && !nextDnd.subclassId) {
          nextDnd.pendingSubclassChoice = true;
          perks.push('Subclasse!');
        }
        if (cls?.asiLevels.includes(level) && level < 19) {
          nextDnd.pendingAsiOrFeat = (nextDnd.pendingAsiOrFeat ?? 0) + 1;
          perks.push('ASI ou Talento!');
        }
        if (level === 19) {
          nextDnd.pendingEpicBoon = true;
          perks.push('Dádiva Épica!');
        }
      } else {
        const asiGain = getAsiPointsForLevel(level);
        attributePoints += asiGain;
        if (asiGain > 0) perks.unshift(`+${asiGain} ASI`);
      }

      deltas.push({
        kind: 'level',
        label: `Nível ${level}! (${perks.join(' · ')})`,
        positive: true,
      });
    }
    if (level >= MAX_LEVEL) {
      xp = Math.min(xp, xpToNextLevel);
    }
  }

  // Rare BG3-style permanent story attribute bonus (cap 24, preserved across Respec)
  if (changes.permanentAttributeBonus?.attribute && changes.permanentAttributeBonus.amount > 0) {
    const attr = changes.permanentAttributeBonus.attribute;
    if (ATTRIBUTE_KEYS.includes(attr)) {
      const reqAmt = Math.min(2, Math.max(1, Math.round(changes.permanentAttributeBonus.amount)));
      const curVal = nextAttributes[attr] ?? 10;
      const nextVal = Math.min(24, curVal + reqAmt);
      const applied = nextVal - curVal;
      if (applied > 0) {
        nextAttributes[attr] = nextVal;
        if (nextDnd) {
          nextDnd.storyAttributeBoons = {
            ...(nextDnd.storyAttributeBoons ?? {}),
            [attr]: (nextDnd.storyAttributeBoons?.[attr] ?? 0) + applied,
          };
        }
        if (attr === 'con' || isDnd) {
          const recalculatedMax = computeMaxHpForRuleset(
            ruleset,
            { level, attributes: nextAttributes, inventory, dnd: nextDnd },
            difficulty,
          );
          if (recalculatedMax > maxVigor) {
            const hpDiff = recalculatedMax - maxVigor;
            maxVigor = recalculatedMax;
            vigor = Math.min(maxVigor, vigor + hpDiff);
          }
        }
        const sourceNote = changes.permanentAttributeBonus.source?.trim() || 'Marco de História';
        deltas.push({
          kind: 'level',
          label: `✨ Bônus Permanente: +${applied} ${attr.toUpperCase()} (${sourceNote})`,
          positive: true,
        });
      }
    }
  }

  // D&D 5.2 Temporary HP gain (never stacks; takes higher)
  if (isDnd && nextDnd && typeof changes.tempHpGain === 'number' && changes.tempHpGain > 0) {
    const nextTemp = applyDndTempHpGain(nextDnd.tempHp, changes.tempHpGain);
    if (nextTemp > nextDnd.tempHp) {
      nextDnd.tempHp = nextTemp;
      deltas.push({
        kind: 'vigor',
        label: `+${nextTemp} PV Temporários`,
        positive: true,
      });
    }
  }

  // HP / Vigor delta (in 5.2, route damage through tempHp + clamp narrative damage to avoid AI 100-scale one-shots!)
  if (typeof changes.vigorDelta === 'number' && changes.vigorDelta !== 0) {
    let delta = Math.round(changes.vigorDelta);
    if (isDnd && delta < 0) {
      const maxNarrativeHit = Math.max(4, Math.ceil(maxVigor * 0.5));
      delta = Math.max(-maxNarrativeHit, delta);
    }
    const prev = vigor;
    if (isDnd && nextDnd && delta < 0) {
      const dmgRes = applyDndDamageWithTempHp(vigor, nextDnd.tempHp, Math.abs(delta));
      vigor = dmgRes.nextHp;
      nextDnd.tempHp = dmgRes.nextTempHp;
      const absorbedNote = dmgRes.absorbed > 0 ? ` (${dmgRes.absorbed} abs.)` : '';
      if (dmgRes.hpLost > 0 || dmgRes.absorbed > 0) {
        deltas.push({
          kind: 'vigor',
          label: `-${dmgRes.hpLost} ${hpWord}${absorbedNote}`,
          positive: false,
        });
      }
    } else {
      vigor = Math.max(0, Math.min(maxVigor, vigor + delta));
      const diff = vigor - prev;
      if (diff !== 0) {
        deltas.push({
          kind: 'vigor',
          label: `${diff > 0 ? '+' : ''}${diff} ${hpWord}`,
          positive: diff > 0,
        });
      }
    }
    if (isDnd && nextDnd && vigor > 0 && prev <= 0) {
      nextDnd.deathSaves = { successes: 0, failures: 0, stabilized: false };
      nextDnd.conditions = nextDnd.conditions.filter((c) => c !== 'unconscious');
    }
  }

  // D&D 5.2 Conditions, Exhaustion & Spell Slot Delta
  if (isDnd && nextDnd) {
    if (Array.isArray(changes.conditionsAdd)) {
      for (const c of changes.conditionsAdd) {
        if (DND_CONDITIONS[c] && !nextDnd.conditions.includes(c)) {
          nextDnd.conditions.push(c);
          deltas.push({
            kind: 'crisis',
            label: `${DND_CONDITIONS[c].icon} ${DND_CONDITIONS[c].label}`,
            positive: false,
          });
        }
      }
    }
    if (Array.isArray(changes.conditionsRemove)) {
      for (const c of changes.conditionsRemove) {
        if (nextDnd.conditions.includes(c)) {
          nextDnd.conditions = nextDnd.conditions.filter((x) => x !== c);
          if (DND_CONDITIONS[c]) {
            deltas.push({
              kind: 'vigor',
              label: `Curado: ${DND_CONDITIONS[c].label}`,
              positive: true,
            });
          }
        }
      }
    }
    if (typeof changes.exhaustionDelta === 'number' && changes.exhaustionDelta !== 0) {
      const prevEx = nextDnd.exhaustion;
      nextDnd.exhaustion = Math.max(0, Math.min(6, prevEx + Math.round(changes.exhaustionDelta)));
      if (nextDnd.exhaustion !== prevEx) {
        deltas.push({
          kind: 'crisis',
          label: `Exaustão Nv.${nextDnd.exhaustion}/6`,
          positive: nextDnd.exhaustion < prevEx,
        });
      }
    }
    if (changes.spellSlotsDelta && typeof changes.spellSlotsDelta.level === 'number') {
      const lv = Math.max(1, Math.min(9, Math.round(changes.spellSlotsDelta.level)));
      const d = Math.round(changes.spellSlotsDelta.delta || 0);
      if (d !== 0) {
        if (nextDnd.spellSlots.pactMax && (nextDnd.spellSlots.pactSlotLevel ?? 1) === lv) {
          nextDnd.spellSlots.pactCurrent = Math.max(
            0,
            Math.min(nextDnd.spellSlots.pactMax, (nextDnd.spellSlots.pactCurrent ?? 0) + d),
          );
        } else if (nextDnd.spellSlots.tiers[lv]) {
          const tier = nextDnd.spellSlots.tiers[lv];
          nextDnd.spellSlots.tiers[lv] = {
            ...tier,
            current: Math.max(0, Math.min(tier.max, tier.current + d)),
          };
        }
      }
    }
  }

  if (typeof changes.tensionDelta === 'number' && changes.tensionDelta !== 0) {
    const prev = tension;
    tension = Math.max(0, Math.min(100, tension + changes.tensionDelta));
    const diff = tension - prev;
    if (diff !== 0) {
      deltas.push({
        kind: 'tension',
        label: `${diff > 0 ? '+' : ''}${diff}% Tensão`,
        positive: diff < 0,
      });
    }
  }

  if (typeof changes.inspirationGain === 'number' && changes.inspirationGain > 0) {
    const prev = inspiration;
    inspiration = Math.min(maxInsp, inspiration + Math.round(changes.inspirationGain));
    if (inspiration > prev) {
      deltas.push({
        kind: 'inspiration',
        label: isDnd ? '★ Inspiração Heroica!' : `+${inspiration - prev} Inspiração ✦`,
        positive: true,
      });
    }
  }

  // Currency / resources
  const currency = {
    amount: player.currency?.amount ?? 0,
    label: changes.currencyLabel?.trim() || player.currency?.label || 'Ouro',
  };
  if (typeof changes.currencyDelta === 'number' && changes.currencyDelta !== 0) {
    const deltaAmt = Math.round(changes.currencyDelta);
    currency.amount = Math.max(0, currency.amount + deltaAmt);
    deltas.push({
      kind: 'currency',
      label: `${deltaAmt > 0 ? '+' : ''}${deltaAmt} ${currency.label}`,
      positive: deltaAmt > 0,
    });
  }

  const traits = [...player.traits];
  if (Array.isArray(changes.addTraits)) {
    for (const t of changes.addTraits) {
      if (t && !traits.some((existing) => existing.toLowerCase() === t.toLowerCase())) {
        traits.push(t);
        deltas.push({ kind: 'trait', label: `Traço: ${t}`, positive: true });
      }
    }
  }

  // Skills & Skill Training (BG3 leveled skills)
  const skillLevels: SkillProgress[] = syncSkillLevels(
    player.skills,
    player.skillLevels,
  ).map((s) => ({ ...s }));

  if (Array.isArray(changes.addSkills)) {
    for (const s of changes.addSkills) {
      const clean = s?.trim();
      if (
        clean &&
        !skillLevels.some((ex) => ex.name.toLowerCase() === clean.toLowerCase())
      ) {
        skillLevels.push({
          name: clean,
          level: 1,
          attribute: inferSkillAttribute(clean),
          xp: 0,
        });
        deltas.push({ kind: 'skill', label: `+ Habilidade: ${clean} Nv.1`, positive: true });
      }
    }
  }

  if (Array.isArray(changes.skillTraining)) {
    for (const tr of changes.skillTraining) {
      const cleanName = tr?.name?.trim();
      if (!cleanName) continue;
      let target = skillLevels.find(
        (s) => s.name.toLowerCase() === cleanName.toLowerCase(),
      );
      if (!target) {
        target = {
          name: cleanName,
          level: 1,
          attribute: tr.attribute ?? inferSkillAttribute(cleanName),
          xp: 0,
        };
        skillLevels.push(target);
        deltas.push({
          kind: 'skill',
          label: `Nova Habilidade: ${cleanName} Nv.1`,
          positive: true,
        });
      }
      if (tr.levelUp && target.level < 5) {
        target.level += 1;
        target.xp = 0;
        deltas.push({
          kind: 'skill',
          label: `${target.name} evoluiu para Nv.${target.level}!`,
          positive: true,
        });
      } else {
        const rawGain = Math.max(15, Math.min(100, Math.round(tr.xpGain ?? 40)));
        const gain = options?.hasTrainingStation
          ? Math.min(100, Math.round(rawGain * 1.25))
          : rawGain;
        target.xp += gain;
        if (target.xp >= 100 && target.level < 5) {
          target.level += 1;
          target.xp = target.xp - 100;
          deltas.push({
            kind: 'skill',
            label: `${target.name} evoluiu para Nv.${target.level}!`,
            positive: true,
          });
        } else {
          deltas.push({
            kind: 'skill',
            label: `Treino: ${target.name} (+${gain}% prog.)`,
            positive: true,
          });
        }
      }
    }
  }

  const skills = skillLevels.map((s) => s.name);

  // Talents
  const talents: TalentRecord[] = Array.isArray(player.talents)
    ? player.talents.map((t) => ({ ...t }))
    : [];
  if (Array.isArray(changes.addTalents)) {
    for (const tal of changes.addTalents) {
      if (!tal?.name?.trim()) continue;
      if (!talents.some((ex) => ex.name.toLowerCase() === tal.name.trim().toLowerCase())) {
        talents.push({
          id: `tal_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          name: tal.name.trim(),
          description: tal.description?.trim() || 'Talento despertado na sua jornada.',
          unlockedTurn: turn,
        });
        deltas.push({
          kind: 'talent',
          label: `Talento: ${tal.name.trim()}`,
          positive: true,
        });
      }
    }
  }

  const quests: Quest[] = player.quests.map((q) => ({ ...q }));
  if (Array.isArray(changes.addQuests)) {
    for (const q of changes.addQuests) {
      if (!q?.title) continue;
      if (!quests.some((existing) => existing.title.toLowerCase() === q.title.toLowerCase())) {
        quests.unshift({
          id: `quest_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          title: q.title,
          description: q.description || '',
          status: 'active',
          primary: q.primary,
        });
        deltas.push({ kind: 'quest', label: `Objetivo: ${q.title}`, positive: true });
      }
    }
  }

  if (Array.isArray(changes.completeQuests)) {
    for (const title of changes.completeQuests) {
      const target = quests.find(
        (q) => q.status === 'active' && q.title.toLowerCase().includes(title.toLowerCase()),
      );
      if (target) {
        target.status = 'completed';
        deltas.push({ kind: 'quest', label: `Concluído: ${target.title}`, positive: true });
        if (inspiration < maxInsp) {
          inspiration += 1;
          deltas.push({
            kind: 'inspiration',
            label: isDnd ? '★ Inspiração Heroica (Objetivo)' : '+1 Inspiração ✦ (Objetivo)',
            positive: true,
          });
        }
      }
    }
  }

  if (Array.isArray(changes.failQuests)) {
    for (const title of changes.failQuests) {
      const target = quests.find(
        (q) => q.status === 'active' && q.title.toLowerCase().includes(title.toLowerCase()),
      );
      if (target) {
        target.status = 'failed';
        deltas.push({ kind: 'quest', label: `Falhou: ${target.title}`, positive: false });
      }
    }
  }

  return {
    nextPlayer: {
      ...player,
      name,
      age,
      occupation,
      level,
      xp,
      xpToNextLevel,
      attributePoints,
      attributes: nextAttributes,
      vigor,
      maxVigor,
      tension,
      inspiration,
      traits,
      skills,
      skillLevels,
      talents,
      currency,
      inventory,
      quests,
      ...(nextDnd ? { dnd: nextDnd } : {}),
    },
    deltas,
    worldIdentityPatch,
  };
}

export function applyCodexChanges(
  codex: WorldCodex,
  currentLocation: string,
  turn: number,
  changes: AiStateChanges | undefined,
  ruleset?: Campaign['ruleset'],
): { nextCodex: WorldCodex; deltas: StateDelta[] } {
  const npcs: NpcRecord[] = codex.npcs.map((n) => ({ ...n }));
  const locations: LocationRecord[] = codex.locations.map((l) => ({ ...l }));
  const factions: FactionRecord[] = codex.factions.map((f) => ({ ...f }));
  const canonFacts: CanonFact[] = codex.canonFacts.map((c) => ({ ...c }));
  const deltas: StateDelta[] = [];

  if (Array.isArray(changes?.upsertNpcs)) {
    for (const rawNpc of changes.upsertNpcs) {
      if (!rawNpc?.name) continue;
      const existing = npcs.find(
        (n) => n.name.toLowerCase() === rawNpc.name.toLowerCase(),
      );
      if (existing) {
        const stanceChanged = rawNpc.stance && rawNpc.stance !== existing.stance;
        const prevRel = existing.relationship;
        const prevAffinity =
          typeof existing.affinity === 'number'
            ? existing.affinity
            : defaultAffinityFromStance(existing.stance);

        if (rawNpc.role) existing.role = rawNpc.role;
        if (rawNpc.stance) existing.stance = rawNpc.stance;
        if (rawNpc.status) existing.status = rawNpc.status;
        if (rawNpc.notes) existing.notes = rawNpc.notes;
        if (rawNpc.assistAttribute) existing.assistAttribute = rawNpc.assistAttribute;
        if (rawNpc.assistSpecialty) existing.assistSpecialty = rawNpc.assistSpecialty;
        if (typeof rawNpc.age === 'number' && rawNpc.age >= 14 && rawNpc.age <= 999) {
          existing.age = Math.round(rawNpc.age);
        }
        if (rawNpc.height?.trim()) existing.height = rawNpc.height.trim();
        if (rawNpc.appearance?.trim()) existing.appearance = rawNpc.appearance.trim();
        if (rawNpc.personality?.trim()) existing.personality = rawNpc.personality.trim();
        if (rawNpc.currentMood?.trim()) existing.currentMood = rawNpc.currentMood.trim();
        if (rawNpc.attributes) {
          const baseA =
            existing.attributes ??
            defaultNpcAttributes(existing.assistAttribute ?? 'wis');
          existing.attributes = {
            str: rawNpc.attributes.str ?? baseA.str,
            dex: rawNpc.attributes.dex ?? baseA.dex,
            con: rawNpc.attributes.con ?? baseA.con,
            int: rawNpc.attributes.int ?? baseA.int,
            wis: rawNpc.attributes.wis ?? baseA.wis,
            cha: rawNpc.attributes.cha ?? baseA.cha,
          };
        }
        if (Array.isArray(rawNpc.skills) && rawNpc.skills.length > 0) {
          const merged = new Set(existing.skills ?? []);
          for (const s of rawNpc.skills) if (s?.trim()) merged.add(s.trim());
          existing.skills = Array.from(merged);
        }
        if (Array.isArray(rawNpc.traits) && rawNpc.traits.length > 0) {
          const merged = new Set(existing.traits ?? []);
          for (const t of rawNpc.traits) if (t?.trim()) merged.add(t.trim());
          existing.traits = Array.from(merged);
        }
        if (Array.isArray(rawNpc.likes) && rawNpc.likes.length > 0) {
          const merged = new Set(existing.likes ?? []);
          for (const l of rawNpc.likes) if (l?.trim()) merged.add(l.trim());
          existing.likes = Array.from(merged);
        }
        if (Array.isArray(rawNpc.dislikes) && rawNpc.dislikes.length > 0) {
          const merged = new Set(existing.dislikes ?? []);
          for (const d of rawNpc.dislikes) if (d?.trim()) merged.add(d.trim());
          existing.dislikes = Array.from(merged);
        }
        if (rawNpc.bondMemory?.trim()) {
          const memories = [...(existing.bondMemories ?? [])];
          memories.unshift({
            turn,
            text: rawNpc.bondMemory.trim(),
            approved: (rawNpc.affinityDelta ?? 0) >= 0,
          });
          existing.bondMemories = memories.slice(0, 15);
        }

        const deltaAff =
          typeof rawNpc.affinityDelta === 'number'
            ? Math.max(-40, Math.min(40, Math.round(rawNpc.affinityDelta)))
            : 0;
        const prevRank = computeBondRank(existing);
        const nextAffinity = Math.max(-100, Math.min(100, prevAffinity + deltaAff));
        existing.affinity = nextAffinity;
        if (rawNpc.romanceStatus) existing.romanceStatus = rawNpc.romanceStatus;
        if (rawNpc.bondPassiveLabel?.trim()) existing.bondPassiveLabel = rawNpc.bondPassiveLabel.trim();
        if (typeof rawNpc.wantsCampTalk === 'boolean') existing.wantsCampTalk = rawNpc.wantsCampTalk;
        if (rawNpc.secretHint?.trim() && existing.personalArc) {
          existing.personalArc = {
            ...existing.personalArc,
            secretHint: rawNpc.secretHint.trim(),
          };
        }
        // Keep dual-axis separation: only switch to romance/partner explicitly, never by accident
        const allowAutoRel =
          rawNpc.relationship &&
          rawNpc.relationship !== 'romance' &&
          rawNpc.relationship !== 'partner'
            ? rawNpc.relationship
            : existing.relationship === 'romance' || existing.relationship === 'partner'
              ? existing.relationship
              : undefined;
        existing.relationship =
          rawNpc.relationship ??
          deriveRelationshipFromAffinity(nextAffinity, allowAutoRel);
        const nextRank = computeBondRank(existing);
        existing.bondRank = nextRank;
        if (nextRank > prevRank) {
          existing.wantsCampTalk = true;
          deltas.push({
            kind: 'bond',
            label: `✨ Vínculo com ${existing.name}: Rank ${nextRank}!`,
            positive: true,
          });
        }
        existing.lastSeenLocation = currentLocation;

        if (rawNpc.relationship && rawNpc.relationship !== prevRel) {
          const relMeta = RELATIONSHIP_META[rawNpc.relationship];
          deltas.push({
            kind: 'bond',
            label: `${existing.name}: ${relMeta.label}`,
            positive:
              rawNpc.relationship !== 'enemy' && rawNpc.relationship !== 'rival',
          });
        } else if (deltaAff !== 0) {
          deltas.push({
            kind: 'bond',
            label: `Vínculo ${existing.name}: ${deltaAff > 0 ? '+' : ''}${deltaAff}`,
            positive: deltaAff > 0,
          });
        } else if (stanceChanged || rawNpc.status === 'dead' || rawNpc.status === 'missing') {
          deltas.push({
            kind: 'npc',
            label: `${existing.name}: ${rawNpc.status === 'dead' ? 'Morto' : existing.stance}`,
            positive: existing.stance === 'ally',
          });
        }
      } else {
        const stance = rawNpc.stance || 'neutral';
        const baseAff = defaultAffinityFromStance(stance);
        const deltaAff =
          typeof rawNpc.affinityDelta === 'number' ? Math.round(rawNpc.affinityDelta) : 0;
        const affinity = Math.max(-100, Math.min(100, baseAff + deltaAff));
        const relationship =
          rawNpc.relationship ?? deriveRelationshipFromAffinity(affinity);

        const assistAttr =
          rawNpc.assistAttribute ??
          inferNpcAssistAttribute(rawNpc.role || '', rawNpc.notes || '');
        const baseAttrs = defaultNpcAttributes(assistAttr);
        const attrs = rawNpc.attributes
          ? {
              str: rawNpc.attributes.str ?? baseAttrs.str,
              dex: rawNpc.attributes.dex ?? baseAttrs.dex,
              con: rawNpc.attributes.con ?? baseAttrs.con,
              int: rawNpc.attributes.int ?? baseAttrs.int,
              wis: rawNpc.attributes.wis ?? baseAttrs.wis,
              cha: rawNpc.attributes.cha ?? baseAttrs.cha,
            }
          : baseAttrs;
        const npcLevel = 1;
        const maxHp = computeNpcMaxHpForRuleset(ruleset, {
          level: npcLevel,
          attributes: attrs,
          role: rawNpc.role || 'Habitante',
        });
        const npcAc = computeNpcArmorClass({
          attributes: attrs,
          role: rawNpc.role || 'Habitante',
        });

        const created: NpcRecord = {
          id: `npc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          name: rawNpc.name,
          role: rawNpc.role || 'Habitante',
          stance,
          status: rawNpc.status || 'alive',
          affinity,
          relationship,
          inParty: false,
          assistAttribute: assistAttr,
          assistSpecialty: rawNpc.assistSpecialty,
          age:
            typeof rawNpc.age === 'number' && rawNpc.age >= 14 && rawNpc.age <= 999
              ? Math.round(rawNpc.age)
              : undefined,
          height: rawNpc.height?.trim() || undefined,
          appearance: rawNpc.appearance?.trim() || undefined,
          personality: rawNpc.personality?.trim() || undefined,
          currentMood: rawNpc.currentMood?.trim() || undefined,
          level: npcLevel,
          xp: 0,
          xpToNextLevel: getXpDeltaForRuleset(npcLevel, ruleset),
          attributePoints: 0,
          vigor: maxHp,
          maxVigor: maxHp,
          armorClass: npcAc,
          equippedItems: [],
          attributes: attrs,
          skills: Array.isArray(rawNpc.skills)
            ? rawNpc.skills.map((s) => s.trim()).filter(Boolean)
            : [],
          traits: Array.isArray(rawNpc.traits)
            ? rawNpc.traits.map((t) => t.trim()).filter(Boolean)
            : [],
          likes: Array.isArray(rawNpc.likes)
            ? rawNpc.likes.map((l) => l.trim()).filter(Boolean)
            : [],
          dislikes: Array.isArray(rawNpc.dislikes)
            ? rawNpc.dislikes.map((d) => d.trim()).filter(Boolean)
            : [],
          bondMemories: rawNpc.bondMemory?.trim()
            ? [{ turn, text: rawNpc.bondMemory.trim(), approved: true }]
            : [],
          lastSeenLocation: currentLocation,
          notes: rawNpc.notes || '',
          firstMetTurn: turn,
        };
        npcs.unshift(created);
        deltas.push({
          kind: 'npc',
          label: `Novo NPC: ${created.name}`,
          positive: created.stance !== 'hostile',
        });
      }
    }
  }

  // BG3-style companion approval / disapproval reactions
  if (Array.isArray(changes?.companionReactions)) {
    for (const reaction of changes.companionReactions) {
      if (!reaction?.name) continue;
      const target = npcs.find(
        (n) => n.name.toLowerCase() === reaction.name.toLowerCase(),
      );
      if (target) {
        const shift = reaction.approved ? 8 : -8;
        const prevRank = computeBondRank(target);
        const nextAff = Math.max(-100, Math.min(100, (target.affinity ?? 0) + shift));
        target.affinity = nextAff;
        target.relationship = deriveRelationshipFromAffinity(
          nextAff,
          target.relationship,
        );
        const nextRank = computeBondRank(target);
        target.bondRank = nextRank;
        if (nextRank > prevRank) {
          target.wantsCampTalk = true;
          deltas.push({
            kind: 'bond',
            label: `✨ Vínculo com ${target.name}: Rank ${nextRank}!`,
            positive: true,
          });
        } else if (!reaction.approved) {
          target.wantsCampTalk = true;
        }
        const memories = [...(target.bondMemories ?? [])];
        memories.unshift({
          turn,
          text:
            reaction.reason?.trim() ||
            (reaction.approved
              ? 'Aprovou sua atitude na cena.'
              : 'Desaprovou sua escolha na cena.'),
          approved: reaction.approved,
        });
        target.bondMemories = memories.slice(0, 15);
      }
      deltas.push({
        kind: 'bond',
        label: reaction.approved
          ? `${reaction.name} aprovou ♥`
          : `${reaction.name} desaprovou`,
        positive: reaction.approved,
      });
    }
  }

  const locName = changes?.discoverLocation?.name?.trim() || currentLocation.trim();
  if (locName) {
    const existingLoc = locations.find(
      (l) => l.name.toLowerCase() === locName.toLowerCase(),
    );
    if (existingLoc) {
      existingLoc.visitCount += 1;
      if (changes?.discoverLocation?.description) {
        existingLoc.description = changes.discoverLocation.description;
      }
      if (changes?.discoverLocation?.danger) {
        existingLoc.danger = changes.discoverLocation.danger;
      }
      if (changes?.discoverLocation?.kind) {
        existingLoc.kind = changes.discoverLocation.kind;
      }
      if (changes?.discoverLocation?.status) {
        const prevStatus = existingLoc.status;
        existingLoc.status = changes.discoverLocation.status;
        if (prevStatus !== 'cleared' && existingLoc.status === 'cleared') {
          deltas.push({
            kind: 'location',
            label: `Local Limpo: ${existingLoc.name}`,
            positive: true,
          });
        }
      }
      if (typeof changes?.discoverLocation?.recommendedLevel === 'number') {
        existingLoc.recommendedLevel = changes.discoverLocation.recommendedLevel;
      }
      if (changes?.discoverLocation?.region?.trim()) {
        existingLoc.region = changes.discoverLocation.region.trim();
      }
      if (
        typeof changes?.discoverLocation?.lat === 'number' &&
        Number.isFinite(changes.discoverLocation.lat) &&
        changes.discoverLocation.lat >= -90 &&
        changes.discoverLocation.lat <= 90 &&
        typeof changes?.discoverLocation?.lng === 'number' &&
        Number.isFinite(changes.discoverLocation.lng) &&
        changes.discoverLocation.lng >= -180 &&
        changes.discoverLocation.lng <= 180
      ) {
        existingLoc.lat = changes.discoverLocation.lat;
        existingLoc.lng = changes.discoverLocation.lng;
      }
    } else {
      const kind = changes?.discoverLocation?.kind || 'city';
      const hasValidCoords =
        typeof changes?.discoverLocation?.lat === 'number' &&
        Number.isFinite(changes.discoverLocation.lat) &&
        changes.discoverLocation.lat >= -90 &&
        changes.discoverLocation.lat <= 90 &&
        typeof changes?.discoverLocation?.lng === 'number' &&
        Number.isFinite(changes.discoverLocation.lng) &&
        changes.discoverLocation.lng >= -180 &&
        changes.discoverLocation.lng <= 180;
      locations.unshift({
        id: `loc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        name: locName,
        description: changes?.discoverLocation?.description || '',
        danger: changes?.discoverLocation?.danger || 'tense',
        kind,
        status: changes?.discoverLocation?.status || 'explored',
        recommendedLevel: changes?.discoverLocation?.recommendedLevel,
        region: changes?.discoverLocation?.region?.trim() || undefined,
        lat: hasValidCoords ? changes?.discoverLocation?.lat : undefined,
        lng: hasValidCoords ? changes?.discoverLocation?.lng : undefined,
        visitCount: 1,
        firstVisitedTurn: turn,
      });
      deltas.push({
        kind: 'location',
        label:
          kind === 'dungeon'
            ? `Dungeon Descoberta: ${locName}`
            : kind === 'secret'
              ? `Local Secreto: ${locName}`
              : `Local: ${locName}`,
        positive: true,
      });
    }
  }

  if (Array.isArray(changes?.upsertFactions)) {
    for (const rawFac of changes.upsertFactions) {
      if (!rawFac?.name) continue;
      const existing = factions.find(
        (f) => f.name.toLowerCase() === rawFac.name.toLowerCase(),
      );
      if (existing) {
        const standingChanged = rawFac.standing && rawFac.standing !== existing.standing;
        if (rawFac.description) existing.description = rawFac.description;
        if (rawFac.standing) existing.standing = rawFac.standing;
        if (rawFac.influence) existing.influence = rawFac.influence;
        if (standingChanged) {
          deltas.push({
            kind: 'faction',
            label: `${existing.name}: ${existing.standing}`,
            positive: existing.standing === 'allied',
          });
        }
      } else {
        const created: FactionRecord = {
          id: `fac_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          name: rawFac.name,
          description: rawFac.description || '',
          standing: rawFac.standing || 'neutral',
          influence: rawFac.influence || 'Regional',
        };
        factions.push(created);
        deltas.push({
          kind: 'faction',
          label: `Facção: ${created.name}`,
          positive: created.standing !== 'hostile',
        });
      }
    }
  }

  if (Array.isArray(changes?.addCanonFacts)) {
    for (const rawFact of changes.addCanonFacts) {
      const text = rawFact?.trim();
      if (!text) continue;
      if (!canonFacts.some((f) => f.text.toLowerCase() === text.toLowerCase())) {
        canonFacts.push({
          id: `fact_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          text,
          turn,
        });
        deltas.push({
          kind: 'memory',
          label: 'Fato registrado na memória da IA',
          positive: true,
        });
      }
    }
  }

  return {
    nextCodex: { npcs, locations, factions, canonFacts },
    deltas,
  };
}
