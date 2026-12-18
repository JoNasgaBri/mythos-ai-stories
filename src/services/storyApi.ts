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
import {
  findMatchingMacroLocation,
  isSubLocationName,
  mergeSubLocationIntoParent,
  normalizeAtlasName,
} from '../engine/atlasFilter';
import { computeBondRank } from '../engine/bondSystem';
import {
  DND_CLASSES,
  DND_CONDITIONS,
  DND_XP_DELTAS,
} from '../data/dnd52Catalog';
import { getConditionText, getRelationshipLabel } from '../i18n/catalogLocalizers';
import { pickLang } from '../i18n/pure';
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
  return createDemoClashInit(campaign, opts?.requestedArchetype, settings.language ?? campaign.language);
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
        thinkingLevel: settings.geminiThinkingLevel ?? 'low',
      },
      settings,
    );
  }
  await briefDemoDelay(520);
  return demoStartStory({ ...campaign, language: settings.language ?? campaign.language });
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
        thinkingLevel: settings.geminiThinkingLevel ?? 'low',
        crisisMode,
        clashRoundContext,
      },
      settings,
      signal,
    );
  }
  await briefDemoDelay(560);
  return demoTurnStory(
    { ...campaign, language: settings.language ?? campaign.language },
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
  return demoPulseStory({ ...campaign, language: settings.language ?? campaign.language });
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
  return demoSummarizeChronicle(
    { ...campaign, language: settings.language ?? campaign.language },
    mode,
  );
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
        thinkingLevel: settings.geminiThinkingLevel ?? 'low',
      },
      settings,
    );
  }
  await briefDemoDelay(540);
  return demoGenerateEpilogue(
    { ...campaign, language: settings.language ?? campaign.language },
    outcome,
  );
}

export async function requestForgeWorld(
  request: ForgeWorldRequest,
  settings: AppSettings,
  health: ApiHealthStatus,
): Promise<ForgedWorldBlueprint> {
  if (shouldUseGemini(settings, health)) {
    return postJson<ForgedWorldBlueprint>(
      '/api/story/forge',
      { request, model: settings.geminiModel, thinkingLevel: settings.geminiThinkingLevel ?? 'low' },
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
  const lang = settings.language ?? campaign.language;
  const companion = campaign.codex.npcs.find((n) => n.inParty && n.status === 'alive');
  const category = options?.suggestedCategory ?? 'dilemma';
  const loc = campaign.currentLocation || pickLang(lang, 'sua região', 'your area', 'votre secteur');
  return {
    title:
      category === 'opportunity'
        ? pickLang(lang, 'Carga Abandonada na Rota Lateral', 'Abandoned Cargo on Side Route', 'Cargaison Abandonnée sur la Voie Annexe')
        : category === 'base'
          ? pickLang(lang, 'Batida Inesperada no Portão', 'Unexpected Knock at the Gate', 'Coups Inattendus au Portail')
          : pickLang(lang, 'Sinal de Emergência Próximo', 'Nearby Distress Signal', 'Signal de Détresse Proche'),
    category,
    urgency: category === 'crisis' ? 'urgent' : 'medium',
    description: pickLang(
      lang,
      `Enquanto a rotina avança em ${loc}, um imprevisto quebra o silêncio: um veículo civil parado na estrada secundária pisca os faróis intermitentemente enquanto alguém pede ajuda por suprimentos médicos e informações sobre bloqueios na região.`,
      `As routine holds in ${loc}, an unexpected flash breaks the stillness: a civilian vehicle stopped on the side road flickers its headlights while someone calls out for medical supplies and roadblock intel.`,
      `Tandis que la routine suit son cours à ${loc}, un imprévu brise le silence : un véhicule civil arrêté sur la route secondaire fait clignoter ses phares tandis qu’on réclame des soins médicaux et des infos sur les barrages.`,
    ),
    companionReaction: companion
      ? {
          speaker: companion.name,
          quote: pickLang(
            lang,
            'Pode ser uma oportunidade de ganhar um aliado confiável... ou uma armadilha para descobrir onde ficamos. Como você quer jogar essa?',
            'Could be a chance to gain a reliable ally… or a trap to locate our base. How do you want to play this?',
            'C’est peut-être l’occasion de gagner un allié fiable… ou un piège pour repérer notre refuge. Comment voulez-vous jouer ça ?',
          ),
        }
      : undefined,
    choices: [
      {
        label: pickLang(
          lang,
          'Ajudar oferecendo suprimentos e ouvir o que sabem',
          'Help with supplies and hear what they saw',
          'Aider avec des vivres et écouter leurs informations',
        ),
        consequenceHint: pickLang(
          lang,
          '-1 Remédio · +10 Afinidade · Nova informação',
          '-1 Meds · +10 Affinity · New intel',
          '-1 Médicament · +10 Affinité · Nouvelle info',
        ),
        intent: 'diplomatic',
        risk: 'low',
        requiresRoll: false,
        attribute: 'cha',
        supplyDeltas: { meds: -1 },
        affinityDelta: companion ? 10 : undefined,
        targetNpcName: companion?.name,
        tensionDelta: -5,
        narrativeHook: pickLang(
          lang,
          'Decido ajudar os viajantes oferecendo um kit médico da base e conversando para descobrir o que viram nas estradas.',
          'I step forward with a spare medkit from base and talk carefully to learn what they spotted on the roads.',
          'Je décide d’aider les voyageurs avec une trousse médicale de la base et d’écouter ce qu’ils ont vu sur les routes.',
        ),
      },
      {
        label: pickLang(
          lang,
          'Negociar à distância trocando informação por abrigo breve',
          'Negotiate from cover trading info for brief shelter',
          'Négocier à distance contre informations et bref abri',
        ),
        consequenceHint: pickLang(
          lang,
          'Teste d20 (CAR) · Preserva segredo da base',
          'd20 Check (CHA) · Protects base secrecy',
          'Test d20 (CHA) · Préserve le secret de la base',
        ),
        intent: 'diplomatic',
        risk: 'medium',
        requiresRoll: true,
        attribute: 'cha',
        supplyDeltas: { materials: 2 },
        narrativeHook: pickLang(
          lang,
          'Mantenho distância segura e negocio com firmeza, oferecendo ajuda limitada apenas em troca de peças e informações verificáveis.',
          'I keep safe cover and negotiate firmly, trading limited aid only for spare parts and verifiable intel.',
          'Je garde une distance sûre et négocie fermement, n’offrant une aide limitée qu’en échange de pièces et d’infos vérifiables.',
        ),
      },
      {
        label: pickLang(
          lang,
          'Manter silêncio total e reforçar a vigilância do perímetro',
          'Keep radio silence and tighten perimeter watch',
          'Garder le silence total et renforcer la veille',
        ),
        consequenceHint: pickLang(
          lang,
          '+5 Defesa · +6 Tensão · Segurança máxima',
          '+5 Defense · +6 Tension · Maximum security',
          '+5 Défense · +6 Tension · Sécurité maximale',
        ),
        intent: 'stealth',
        risk: 'safe',
        requiresRoll: false,
        attribute: 'wis',
        defenseDelta: 5,
        tensionDelta: 6,
        narrativeHook: pickLang(
          lang,
          'Apago qualquer sinal visível, mantenho silêncio absoluto e reforço a vigilância até o veículo seguir caminho.',
          'I kill every visible light, hold strict silence, and tighten watch until the vehicle moves on.',
          'J’éteins tout signal visible, garde un silence absolu et renforce la garde jusqu’au départ du véhicule.',
        ),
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
  const lang = settings.language ?? campaign.language;
  const theme = campaign.world.primaryTheme;
  const channelByTheme: Record<WorldThemeId, { name: string; sub: string; src: string }> = {
    zombies: {
      name: pickLang(lang, 'Frequência 104.7 FM & Rede Local', 'Frequency 104.7 FM & Local Mesh', 'Fréquence 104.7 FM & Réseau Local'),
      sub: pickLang(lang, 'Sinal intermitente · Monitorando boletins civis', 'Intermittent signal · Monitoring civil bulletins', 'Signal intermittent · Veille des bulletins civils'),
      src: pickLang(lang, 'Boletim de Emergência', 'Emergency Bulletin', 'Bulletin d’Urgence'),
    },
    apocalyptic: {
      name: pickLang(lang, 'Onda Curta & Rádio dos Comboios', 'Shortwave & Convoy Radio', 'Ondes Courtes & Radio des Convois'),
      sub: pickLang(lang, 'Estática moderada · Transmissões da região', 'Moderate static · Regional broadcasts', 'Friture modérée · Émissions régionales'),
      src: pickLang(lang, 'Operador da Estrada', 'Highway Operator', 'Opérateur Routier'),
    },
    cyberpunk: {
      name: pickLang(lang, 'Feed da Darknet & Rede Urbana', 'Darknet Feed & City Grid', 'Flux Darknet & Réseau Urbain'),
      sub: pickLang(lang, 'Canal criptografado · Sinais da cidade', 'Encrypted channel · City chatter', 'Canal chiffré · Signaux de la ville'),
      src: pickLang(lang, 'Broker Anônimo', 'Anonymous Broker', 'Courtier Anonyme'),
    },
    mystery: {
      name: pickLang(lang, 'Edição Extra & Boletim Policial', 'Late Edition & Police Wire', 'Édition Spéciale & Fil Police'),
      sub: pickLang(lang, 'Recortes do dia · Rumores da cidade', 'Today’s clippings · City rumors', 'Brèves du jour · Rumeurs de la ville'),
      src: pickLang(lang, 'Gazeta Local', 'Local Gazette', 'Gazette Locale'),
    },
    fantasy: {
      name: pickLang(lang, 'Quadro da Taverna & Pergaminhos', 'Tavern Board & Scrolls', 'Tableau de Taverne & Parchemins'),
      sub: pickLang(lang, 'Contratos recentes e boatos de viajantes', 'Recent contracts and traveler rumors', 'Contrats récents et rumeurs de voyageurs'),
      src: pickLang(lang, 'Estalajadeiro', 'Innkeeper', 'Aubergiste'),
    },
  };
  const ch = channelByTheme[theme] ?? channelByTheme.fantasy;
  const loc = campaign.currentLocation || pickLang(lang, 'Setor Central', 'Central Sector', 'Secteur Central');
  const commercialLoc = pickLang(lang, 'Distrito Comercial', 'Market District', 'Quartier Commerçant');
  const northHillsLoc = pickLang(lang, 'Colinas do Norte', 'Northern Hills', 'Collines du Nord');
  return {
    channelName: ch.name,
    channelSubtitle: ch.sub,
    items: [
      {
        headline: pickLang(lang, `Movimentação incomum perto de ${loc}`, `Unusual activity near ${loc}`, `Mouvements inhabituels près de ${loc}`),
        source: ch.src,
        body: pickLang(
          lang,
          `Testemunhas relatam comboios fechados e racionamento discreto de suprimentos nas últimas horas. Nenhuma autoridade confirmou o motivo oficial.`,
          `Witnesses report closed convoys and quiet supply rationing over the past few hours. Authorities haven’t given any official reason.`,
          `Des témoins signalent des convois fermés et un rationnement discret ces dernières heures sans explication officielle.`,
        ),
        locationHint: loc,
        urgency: 'urgent',
        hookAction: pickLang(
          lang,
          `Investigar os relatos de movimentação incomum perto de ${loc} e descobrir o que está sendo escondido.`,
          `Investigate reports of unusual activity near ${loc} and uncover what is being hidden.`,
          `Enquêter sur les mouvements inhabituels près de ${loc} et découvrir ce qu’on y dissimule.`,
        ),
        questTitle: pickLang(lang, `Sinal em ${loc}`, `Signal in ${loc}`, `Signal à ${loc}`),
      },
      {
        headline: pickLang(lang, 'Estoque privado disponível para troca rápida', 'Private stockpile open for quick barter', 'Stock privé disponible pour échange rapide'),
        source: pickLang(lang, 'Canal Comunitário', 'Community Wire', 'Canal Communautaire'),
        body: pickLang(
          lang,
          'Um comerciante local está liquidando ferramentas, peças reforçadas e mantimentos antes de deixar a região.',
          'A local trader is clearing out tools, reinforced parts, and rations before leaving the sector.',
          'Un marchand local liquide outils, pièces renforcées et vivres avant de quitter la région.',
        ),
        locationHint: commercialLoc,
        urgency: 'medium',
        hookAction: pickLang(
          lang,
          'Ir até o comerciante no Distrito Comercial para negociar peças, suprimentos e informações.',
          'Visit the trader in the Market District to barter for parts, supplies, and intel.',
          'Rejoindre le marchand au Quartier Commerçant pour négocier pièces, vivres et infos.',
        ),
        questTitle: pickLang(lang, 'Liquidação de Suprimentos', 'Supply Clearance', 'Liquidation de Vivres'),
      },
      {
        headline: pickLang(lang, 'Rumor sobre abrigo reforçado fora da rota principal', 'Rumor of a reinforced shelter off the main road', 'Rumeur d’un abri renforcé hors axe principal'),
        source: pickLang(lang, 'Viajante de Passagem', 'Passing Traveler', 'Voyageur de Passage'),
        body: pickLang(
          lang,
          'Comentários discretos falam de um ponto elevado com gerador próprio e boa visibilidade das estradas.',
          'Quiet whispers mention high ground with an intact generator and clean sightlines over nearby roads.',
          'Des murmures évoquent un point haut doté d’un générateur intact et d’une vue dégagée sur les routes.',
        ),
        locationHint: northHillsLoc,
        urgency: 'low',
        hookAction: pickLang(
          lang,
          'Buscar informações sobre o abrigo reforçado nas Colinas do Norte e verificar sua localização no mapa.',
          'Follow leads on the reinforced shelter in the Northern Hills and check its spot on the map.',
          'Chercher des pistes sur l’abri des Collines du Nord et le localiser sur la carte.',
        ),
        questTitle: pickLang(lang, 'Rota das Colinas', 'Northern Hills Route', 'Route des Collines'),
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
  const lang = settings.language ?? campaign.language;
  if (request.targetKind === 'vehicle') {
    const veh = (campaign.stronghold?.vehicles ?? []).find((v) => v.id === request.targetId);
    const baseName = veh?.name ?? pickLang(lang, 'Veículo', 'Vehicle', 'Véhicule');
    const idea = request.blueprintIdea?.trim();
    const tagged = /reforçad|blindad|reinforced|armored|renforcé|blindé/i.test(baseName);
    return {
      success: true,
      narrativeLog: pickLang(
        lang,
        `Na oficina da base, você aplicou ${request.materialsSpent} materiais para reforçar ${baseName}${idea ? ` (${idea})` : ''}, elevando sua resistência estrutural e confiabilidade em estrada.`,
        `In the base garage, you spent ${request.materialsSpent} materials reinforcing ${baseName}${idea ? ` (${idea})` : ''}, boosting structural durability and road reliability.`,
        `À l’atelier de la base, vous avez utilisé ${request.materialsSpent} matériaux pour renforcer ${baseName}${idea ? ` (${idea})` : ''}, augmentant sa solidité.`,
      ),
      upgradedVehicle: {
        name: tagged
          ? baseName
          : `${baseName} (${pickLang(lang, 'Reforçado', 'Reinforced', 'Renforcé')})`,
        kind: veh?.kind ?? pickLang(lang, 'Veículo', 'Vehicle', 'Véhicule'),
        conditionGain: 25,
        fuelGain: 10,
        note: idea
          ? pickLang(
              lang,
              `Modificação da oficina: ${idea}. Chassi e proteção reforçados.`,
              `Garage mod: ${idea}. Reinforced chassis and plating.`,
              `Modif d’atelier : ${idea}. Châssis et protection renforcés.`,
            )
          : pickLang(
              lang,
              'Blindagem leve, suspensão revisada e compartimento otimizado na oficina.',
              'Light armor plating, tuned suspension, and optimized storage at the garage.',
              'Blindage léger, suspension révisée et soute optimisée à l’atelier.',
            ),
      },
      xpGain: 40,
      engineUsed: 'demo',
    };
  }

  const item = campaign.player.inventory.find((i) => i.id === request.targetId);
  const nextRarity = RARITY_UPGRADE_STEP[item?.rarity ?? 'common'];
  const idea = request.blueprintIdea?.trim();
  const baseItemName = item?.name ?? pickLang(lang, 'Equipamento', 'Gear', 'Équipement');
  const upgradedAlready = /aprimorad|upgraded|amélioré/i.test(baseItemName);
  return {
    success: true,
    narrativeLog: pickLang(
      lang,
      `Você trabalhou com precisão na bancada combinando ${baseItemName} com ${request.materialsSpent} materiais${idea ? ` para ${idea}` : ''}, criando uma versão aprimorada.`,
      `At the workbench, you combined ${baseItemName} with ${request.materialsSpent} materials${idea ? ` to ${idea}` : ''}, forging an upgraded version.`,
      `À l’établi, vous avez combiné ${baseItemName} avec ${request.materialsSpent} matériaux${idea ? ` pour ${idea}` : ''}, créant une version améliorée.`,
    ),
    upgradedItem: {
      name: upgradedAlready
        ? baseItemName
        : `${baseItemName} (${pickLang(lang, 'Aprimorado', 'Upgraded', 'Amélioré')})`,
      category: item?.category ?? 'tool',
      rarity: nextRarity,
      note: idea
        ? pickLang(lang, `Customizado na bancada: ${idea}.`, `Workbench mod: ${idea}.`, `Modifié à l’établi : ${idea}.`)
        : pickLang(lang, 'Reforçado e calibrado na bancada da base.', 'Reinforced and calibrated at the base workbench.', 'Renforcé et calibré à l’établi de la base.'),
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
  const lang = settings.language ?? campaign.language;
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
          region: loc.region || commaPart || pickLang(lang, 'Região Central', 'Central Region', 'Région Centrale'),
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
  const lang = settings.language ?? campaign.language;
  return {
    dataUrl: generateDemoSceneArt(
      campaign.world.primaryTheme,
      `${pickLang(lang, 'Atlas de', 'Atlas of', 'Atlas de')} ${campaign.world.title}`,
      campaign.currentLocation,
      campaign.currentMood,
    ),
    caption: `${pickLang(lang, 'Atlas Ilustrado', 'Illustrated Atlas', 'Atlas Illustré')} · ${campaign.world.title}`,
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
    candidates: createStarterRecruitsForCampaign(campaign, settings.language ?? campaign.language).map(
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
    operations: createStarterOperationsForCampaign(campaign, settings.language ?? campaign.language).map(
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
  const lang = settings.language ?? campaign.language;
  const squadStr = params.squadNames.join(', ') || pickLang(lang, 'A equipe', 'The squad', 'L’escouade');
  const vehiclePart = params.vehicleName
    ? ` ${pickLang(lang, 'utilizando', 'using', 'à bord de')} ${params.vehicleName}`
    : '';
  const outcomeDesc =
    params.outcomeGrade === 'critical'
      ? pickLang(
          lang,
          'executou a operação com precisão cirúrgica, superando as expectativas e trazendo bônus extras',
          'executed the operation with surgical precision, exceeding expectations and securing extra gains',
          'a exécuté l’opération avec une précision chirurgicale, dépassant les attentes avec des gains bonus',
        )
      : params.outcomeGrade === 'success'
        ? pickLang(
            lang,
            `cumpriu todos os objetivos em ${params.operation.targetLocationName} sem comprometer a base`,
            `completed all objectives in ${params.operation.targetLocationName} without exposing the base`,
            `a rempli tous les objectifs à ${params.operation.targetLocationName} sans exposer la base`,
          )
        : params.outcomeGrade === 'partial'
          ? pickLang(
              lang,
              'concluiu parte da missão sob pressão, precisando recuar antes de limpar todo o perímetro',
              'completed part of the mission under pressure before pulling back from the perimeter',
              'a accompli une partie de la mission sous pression avant de se replier du périmètre',
            )
          : pickLang(
              lang,
              `encontrou forte resistência inesperada em ${params.operation.targetLocationName} e precisou abortar a extração`,
              `ran into heavy unexpected resistance in ${params.operation.targetLocationName} and had to abort extraction`,
              `a rencontré une forte résistance imprévue à ${params.operation.targetLocationName} et dû interrompre l’extraction`,
            );
  const casualtyLine = params.capturedName
    ? pickLang(
        lang,
        ` No caos da retirada, ${params.capturedName} foi separado(a) do grupo e capturado(a) — uma operação de resgate imediata já foi aberta no Quadro de Operações.`,
        ` In the chaos of the retreat, ${params.capturedName} was cut off and captured — an immediate Rescue operation is now open on the Operations Board.`,
        ` Dans le chaos du repli, ${params.capturedName} a été isolé(e) et capturé(e) — une mission de Sauvetage est désormais ouverte au Tableau des Opérations.`,
      )
    : params.injuredName
      ? pickLang(
          lang,
          ` ${params.injuredName} retornou com ferimentos e foi encaminhado(a) à Enfermaria.`,
          ` ${params.injuredName} returned wounded and was admitted to the Infirmary.`,
          ` ${params.injuredName} est revenu(e) blessé(e) et a été admis(e) à l’Infirmerie.`,
        )
      : '';

  return {
    narrativeReport: pickLang(
      lang,
      `${squadStr} seguiu para ${params.operation.targetLocationName}${vehiclePart} para cumprir "${params.operation.title}". O esquadrão ${outcomeDesc}.${casualtyLine}`,
      `${squadStr} deployed to ${params.operation.targetLocationName}${vehiclePart} for "${params.operation.title}". The squad ${outcomeDesc}.${casualtyLine}`,
      `${squadStr} s’est déployé vers ${params.operation.targetLocationName}${vehiclePart} pour « ${params.operation.title} ». L’escouade ${outcomeDesc}.${casualtyLine}`,
    ),
    squadQuote: params.squadNames[0]
      ? {
          speaker: params.squadNames[0],
          text:
            params.outcomeGrade === 'disaster'
              ? pickLang(lang, 'Deu tudo errado lá dentro. Precisamos reagrupar agora.', 'Everything went sideways in there. We need to regroup now.', 'Tout a dérapé là-bas. Il faut se regrouper vite.')
              : pickLang(lang, 'Missão cumprida. O material já está sendo descarregado na base.', 'Mission complete. Gear is already being unloaded back at base.', 'Mission accomplie. Le matériel est déjà déchargé à la base.'),
        }
      : undefined,
    canonFact: `${pickLang(lang, 'Operação', 'Operation', 'Opération')} "${params.operation.title}" (${params.operation.targetLocationName}): ${params.outcomeGrade} (${squadStr}).`,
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
    lang?: LanguageId;
  },
): {
  nextPlayer: PlayerState;
  deltas: StateDelta[];
  worldIdentityPatch?: Partial<Pick<WorldConfig, 'title' | 'era' | 'premise'>>;
} {
  if (!changes) {
    return { nextPlayer: player, deltas: [] };
  }

  const lang: LanguageId = options?.lang ?? 'pt-BR';
  const ruleset = options?.ruleset ?? (player.dnd ? 'dnd5e_2024' : 'mythos_legacy');
  const difficulty = options?.difficulty ?? 'normal';
  const isDnd = ruleset === 'dnd5e_2024';
  const maxInsp = getMaxInspirationForRuleset(ruleset);
  const hpWord = isDnd ? pickLang(lang, 'PV', 'HP', 'PV') : pickLang(lang, 'Vigor', 'Vigor', 'Vigueur');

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

      const perks: string[] = [`+${hpBump} ${pickLang(lang, `${hpWord} Máx`, `Max ${hpWord}`, `${hpWord} Max`)}`];
      if (nextProf > prevProf) perks.push(`${pickLang(lang, 'BP', 'PB', 'BM')} +${nextProf}`);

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
          perks.push(pickLang(lang, 'Subclasse!', 'Subclass!', 'Sous-classe !'));
        }
        if (cls?.asiLevels.includes(level) && level < 19) {
          nextDnd.pendingAsiOrFeat = (nextDnd.pendingAsiOrFeat ?? 0) + 1;
          perks.push(pickLang(lang, 'ASI ou Talento!', 'ASI or Feat!', 'ASI ou Don !'));
        }
        if (level === 19) {
          nextDnd.pendingEpicBoon = true;
          perks.push(pickLang(lang, 'Dádiva Épica!', 'Epic Boon!', 'Don Épique !'));
        }
      } else {
        const asiGain = getAsiPointsForLevel(level);
        attributePoints += asiGain;
        if (asiGain > 0) perks.unshift(`+${asiGain} ASI`);
      }

      deltas.push({
        kind: 'level',
        label: `${pickLang(lang, 'Nível', 'Level', 'Niveau')} ${level}! (${perks.join(' · ')})`,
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
        const sourceNote =
          changes.permanentAttributeBonus.source?.trim() ||
          pickLang(lang, 'Marco de História', 'Story Milestone', 'Jalon d’Histoire');
        deltas.push({
          kind: 'level',
          label: `✨ ${pickLang(lang, 'Bônus Permanente', 'Permanent Bonus', 'Bonus Permanent')}: +${applied} ${attr.toUpperCase()} (${sourceNote})`,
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
        label: `+${nextTemp} ${pickLang(lang, 'PV Temporários', 'Temp HP', 'PV Temporaires')}`,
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
            label: `${DND_CONDITIONS[c].icon} ${getConditionText(c, lang).label}`,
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
              label: `${pickLang(lang, 'Curado:', 'Cured:', 'Soigné :')} ${getConditionText(c, lang).label}`,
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
          label: `${pickLang(lang, 'Exaustão Nv.', 'Exhaustion Lv.', 'Épuisement Niv.')}${nextDnd.exhaustion}/6`,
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
        label: `${diff > 0 ? '+' : ''}${diff}% ${pickLang(lang, 'Tensão', 'Tension', 'Tension')}`,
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
        label: isDnd
          ? pickLang(lang, '★ Inspiração Heroica!', '★ Heroic Inspiration!', '★ Inspiration Héroïque !')
          : `+${inspiration - prev} ${pickLang(lang, 'Inspiração ✦', 'Inspiration ✦', 'Inspiration ✦')}`,
        positive: true,
      });
    }
  }

  // Currency / resources
  const currency = {
    amount: player.currency?.amount ?? 0,
    label: changes.currencyLabel?.trim() || player.currency?.label || pickLang(lang, 'Ouro', 'Gold', 'Or'),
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
        deltas.push({ kind: 'trait', label: `${pickLang(lang, 'Traço', 'Trait', 'Trait')}: ${t}`, positive: true });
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
        deltas.push({ kind: 'skill', label: `+ ${pickLang(lang, 'Habilidade:', 'Skill:', 'Compétence :')} ${clean} ${pickLang(lang, 'Nv.', 'Lv.', 'Niv.')}1`, positive: true });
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
          label: `${pickLang(lang, 'Nova Habilidade:', 'New Skill:', 'Nouvelle Compétence :')} ${cleanName} ${pickLang(lang, 'Nv.', 'Lv.', 'Niv.')}1`,
          positive: true,
        });
      }
      if (tr.levelUp && target.level < 5) {
        target.level += 1;
        target.xp = 0;
        deltas.push({
          kind: 'skill',
          label: `${target.name} → ${pickLang(lang, 'Nv.', 'Lv.', 'Niv.')}${target.level}!`,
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
            label: `${target.name} → ${pickLang(lang, 'Nv.', 'Lv.', 'Niv.')}${target.level}!`,
            positive: true,
          });
        } else {
          deltas.push({
            kind: 'skill',
            label: `${pickLang(lang, 'Treino', 'Training', 'Entraînement')}: ${target.name} (+${gain}%)`,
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
          description:
            tal.description?.trim() ||
            pickLang(lang, 'Talento despertado na sua jornada.', 'Talent awakened along your journey.', 'Talent éveillé durant votre périple.'),
          unlockedTurn: turn,
        });
        deltas.push({
          kind: 'talent',
          label: `${pickLang(lang, 'Talento', 'Talent', 'Talent')}: ${tal.name.trim()}`,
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
        deltas.push({ kind: 'quest', label: `${pickLang(lang, 'Objetivo', 'Objective', 'Objectif')}: ${q.title}`, positive: true });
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
        deltas.push({ kind: 'quest', label: `${pickLang(lang, 'Concluído', 'Completed', 'Terminé')}: ${target.title}`, positive: true });
        if (inspiration < maxInsp) {
          inspiration += 1;
          deltas.push({
            kind: 'inspiration',
            label: isDnd
              ? pickLang(lang, '★ Inspiração Heroica (Objetivo)', '★ Heroic Inspiration (Objective)', '★ Inspiration Héroïque (Objectif)')
              : pickLang(lang, '+1 Inspiração ✦ (Objetivo)', '+1 Inspiration ✦ (Objective)', '+1 Inspiration ✦ (Objectif)'),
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
        deltas.push({ kind: 'quest', label: `${pickLang(lang, 'Falhou', 'Failed', 'Échoué')}: ${target.title}`, positive: false });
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
  lang: LanguageId = 'pt-BR',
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
            label: `✨ ${pickLang(lang, 'Vínculo com', 'Bond with', 'Lien avec')} ${existing.name}: Rank ${nextRank}!`,
            positive: true,
          });
        }
        existing.lastSeenLocation = currentLocation;

        if (rawNpc.relationship && rawNpc.relationship !== prevRel) {
          const relLabel = getRelationshipLabel(rawNpc.relationship, lang) || RELATIONSHIP_META[rawNpc.relationship].label;
          deltas.push({
            kind: 'bond',
            label: `${existing.name}: ${relLabel}`,
            positive:
              rawNpc.relationship !== 'enemy' && rawNpc.relationship !== 'rival',
          });
        } else if (deltaAff !== 0) {
          deltas.push({
            kind: 'bond',
            label: `${pickLang(lang, 'Vínculo', 'Bond', 'Lien')} ${existing.name}: ${deltaAff > 0 ? '+' : ''}${deltaAff}`,
            positive: deltaAff > 0,
          });
        } else if (stanceChanged || rawNpc.status === 'dead' || rawNpc.status === 'missing') {
          deltas.push({
            kind: 'npc',
            label: `${existing.name}: ${rawNpc.status === 'dead' ? pickLang(lang, 'Morto', 'Dead', 'Mort') : existing.stance}`,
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
        const defaultNpcRole = pickLang(lang, 'Habitante', 'Local', 'Habitant');
        const maxHp = computeNpcMaxHpForRuleset(ruleset, {
          level: npcLevel,
          attributes: attrs,
          role: rawNpc.role || defaultNpcRole,
        });
        const npcAc = computeNpcArmorClass({
          attributes: attrs,
          role: rawNpc.role || defaultNpcRole,
        });

        const created: NpcRecord = {
          id: `npc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          name: rawNpc.name,
          role: rawNpc.role || defaultNpcRole,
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
          label: `${pickLang(lang, 'Novo NPC:', 'New NPC:', 'Nouveau PNJ :')} ${created.name}`,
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
            label: `✨ ${pickLang(lang, 'Vínculo com', 'Bond with', 'Lien avec')} ${target.name}: Rank ${nextRank}!`,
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
              ? pickLang(lang, 'Aprovou sua atitude na cena.', 'Approved your action in the scene.', 'A approuvé votre attitude dans la scène.')
              : pickLang(lang, 'Desaprovou sua escolha na cena.', 'Disapproved your choice in the scene.', 'A désapprouvé votre choix dans la scène.')),
          approved: reaction.approved,
        });
        target.bondMemories = memories.slice(0, 15);
      }
      deltas.push({
        kind: 'bond',
        label: reaction.approved
          ? `${reaction.name} ${pickLang(lang, 'aprovou ♥', 'approves ♥', 'approuve ♥')}`
          : `${reaction.name} ${pickLang(lang, 'desaprovou', 'disapproves', 'désapprouve')}`,
        positive: reaction.approved,
      });
    }
  }

  const explicitLoc = changes?.discoverLocation?.name?.trim() || '';
  const locName = explicitLoc || currentLocation.trim();
  if (locName) {
    const activeLocations = locations.filter((l) => !l.archived);
    const parentLoc = findMatchingMacroLocation(locations, locName, currentLocation);

    if (parentLoc) {
      const parentIdx = locations.findIndex((l) => l.id === parentLoc.id);
      const isExactParent =
        normalizeAtlasName(parentLoc.name) === normalizeAtlasName(locName);

      if (isExactParent) {
        parentLoc.visitCount += 1;
        if (changes?.discoverLocation?.description) {
          parentLoc.description = changes.discoverLocation.description;
        }
        if (changes?.discoverLocation?.danger) {
          parentLoc.danger = changes.discoverLocation.danger;
        }
        if (changes?.discoverLocation?.kind) {
          parentLoc.kind = changes.discoverLocation.kind;
        }
        if (changes?.discoverLocation?.status) {
          const prevStatus = parentLoc.status;
          parentLoc.status = changes.discoverLocation.status;
          if (prevStatus !== 'cleared' && parentLoc.status === 'cleared') {
            deltas.push({
              kind: 'location',
              label: `${pickLang(lang, 'Local Limpo:', 'Cleared:', 'Zone Nettoyée :')} ${parentLoc.name}`,
              positive: true,
            });
          }
        }
        if (typeof changes?.discoverLocation?.recommendedLevel === 'number') {
          parentLoc.recommendedLevel = changes.discoverLocation.recommendedLevel;
        }
        if (changes?.discoverLocation?.region?.trim()) {
          parentLoc.region = changes.discoverLocation.region.trim();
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
          parentLoc.lat = changes.discoverLocation.lat;
          parentLoc.lng = changes.discoverLocation.lng;
        }
      } else if (parentIdx >= 0) {
        locations[parentIdx] = mergeSubLocationIntoParent(parentLoc, locName, 1);
      }
    } else if (
      (Boolean(explicitLoc) && !isSubLocationName(locName)) ||
      activeLocations.length === 0
    ) {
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
            ? `${pickLang(lang, 'Dungeon Descoberta:', 'Dungeon Discovered:', 'Donjon Découvert :')} ${locName}`
            : kind === 'secret'
              ? `${pickLang(lang, 'Local Secreto:', 'Secret Location:', 'Lieu Secret :')} ${locName}`
              : `${pickLang(lang, 'Local:', 'Location:', 'Lieu :')} ${locName}`,
        positive: true,
      });
    } else if (isSubLocationName(locName) && activeLocations.length > 0) {
      const fallbackIdx = locations.findIndex((l) => l.id === activeLocations[0].id);
      if (fallbackIdx >= 0) {
        locations[fallbackIdx] = mergeSubLocationIntoParent(
          locations[fallbackIdx],
          locName,
          1,
        );
      }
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
          label: `${pickLang(lang, 'Facção:', 'Faction:', 'Faction :')} ${created.name}`,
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
          label: pickLang(lang, 'Fato registrado na memória da IA', 'Canon fact pinned to AI memory', 'Fait gravé dans la mémoire de l’IA'),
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
