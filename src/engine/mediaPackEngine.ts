import type { MediaAsset, MediaAssetRole, SceneImageCue } from '../types/game.js';

export const MAX_TAGS_PER_ASSET = 7;

const SYNONYM_GROUPS: string[][] = [
  ['feliz', 'sorrindo', 'sorriso', 'alegre', 'happy', 'smiling', 'smile', 'joy', 'heureux', 'souriant', 'content'],
  ['triste', 'chorando', 'melancolico', 'sad', 'crying', 'tears', 'melancholy', 'pleurant'],
  ['bravo', 'irritado', 'raiva', 'furioso', 'zangado', 'angry', 'furious', 'mad', 'annoyed', 'colere', 'furieux', 'irrite'],
  ['surpreso', 'chocado', 'espantado', 'surprised', 'shocked', 'amazed', 'surpris', 'choque'],
  ['serio', 'frio', 'firme', 'focado', 'serious', 'cold', 'stern', 'focused', 'serieux', 'froid', 'ferme'],
  ['corado', 'timido', 'envergonhado', 'romance', 'apaixonado', 'blush', 'blushing', 'shy', 'flirty', 'rougissant', 'timide'],
  ['assustado', 'medo', 'nervoso', 'preocupado', 'tenso', 'scared', 'afraid', 'nervous', 'worried', 'tense', 'effraye', 'inquiet'],
  ['sussurrando', 'misterioso', 'desconfiado', 'whispering', 'mysterious', 'suspicious', 'chuchotant', 'mysterieux'],
  ['ferido', 'machucado', 'sangrando', 'cansado', 'wounded', 'injured', 'hurt', 'tired', 'blesse', 'fatigue'],
  ['neutro', 'calmo', 'normal', 'padrao', 'neutral', 'calm', 'default', 'neutre', 'calme'],
  ['combate', 'luta', 'batalha', 'ataque', 'combat', 'fight', 'battle', 'attack', 'bataille'],
  ['noite', 'noturno', 'escuro', 'night', 'dark', 'midnight', 'nuit', 'sombre'],
  ['dia', 'manha', 'sol', 'day', 'morning', 'sunny', 'jour', 'matin'],
  ['chuva', 'tempestade', 'neblina', 'rain', 'storm', 'fog', 'pluie', 'tempete', 'brouillard'],
];

const CANONICAL_TAG_MAP = new Map<string, string>();
for (const group of SYNONYM_GROUPS) {
  const canonical = group[0];
  for (const term of group) {
    CANONICAL_TAG_MAP.set(term, canonical);
  }
}

export function normalizeMediaToken(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s_-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function canonicalizeTag(raw: string): string {
  const norm = normalizeMediaToken(raw);
  if (!norm) return '';
  return CANONICAL_TAG_MAP.get(norm) ?? norm;
}

export function parseTagList(raw: string | string[]): string[] {
  const parts = Array.isArray(raw) ? raw : raw.split(/[,;#|\n]+/);
  const seen = new Set<string>();
  const out: string[] = [];
  for (const p of parts) {
    const clean = p.trim();
    const norm = normalizeMediaToken(clean);
    if (!norm || seen.has(norm)) continue;
    seen.add(norm);
    out.push(clean);
    if (out.length >= MAX_TAGS_PER_ASSET) break;
  }
  return out;
}

function subjectMatches(assetSubject: string, querySubject?: string): number {
  const a = normalizeMediaToken(assetSubject);
  const q = normalizeMediaToken(querySubject ?? '');
  if (!a || !q) return 0;
  if (a === q) return 4;
  if (a.includes(q) || q.includes(a)) return 3;
  const aFirst = a.split(' ')[0];
  const qFirst = q.split(' ')[0];
  if (aFirst.length >= 3 && aFirst === qFirst) return 2;
  return 0;
}

function tokenizeQuery(text?: string): string[] {
  if (!text) return [];
  const norm = normalizeMediaToken(text);
  if (!norm) return [];
  const words = norm.split(/\s+/).filter((w) => w.length >= 2);
  const out = new Set<string>([norm, canonicalizeTag(norm)]);
  for (const w of words) {
    out.add(w);
    out.add(canonicalizeTag(w));
  }
  return [...out];
}

export function matchEmotionAsset(
  assets: MediaAsset[] | undefined,
  speakerName?: string,
  emotionText?: string,
): MediaAsset | null {
  if (!assets?.length || !speakerName?.trim()) return null;

  const emotionAssets = assets.filter((a) => a.role === 'emotion');
  if (emotionAssets.length === 0) return null;

  const queryTokens = new Set(tokenizeQuery(emotionText));
  let best: { asset: MediaAsset; score: number } | null = null;

  for (const asset of emotionAssets) {
    const subjScore = subjectMatches(asset.subject, speakerName);
    if (subjScore === 0) continue;

    let tagScore = 0;
    const assetTags = asset.tags.map((t) => normalizeMediaToken(t));
    const assetCanonical = asset.tags.map((t) => canonicalizeTag(t));

    if (queryTokens.size > 0) {
      for (let i = 0; i < assetTags.length; i++) {
        if (queryTokens.has(assetTags[i]) || queryTokens.has(assetCanonical[i])) {
          tagScore += 5;
        }
      }
    }

    const isNeutral = assetCanonical.includes('neutro');
    const totalScore = subjScore + tagScore + (tagScore === 0 && isNeutral ? 1 : 0);

    if (tagScore === 0 && !isNeutral) continue;

    if (!best || totalScore > best.score) {
      best = { asset, score: totalScore };
    }
  }

  return best?.asset ?? null;
}

export interface SceneAssetMatchResult {
  asset: MediaAsset;
  score: number;
  matchedTags: string[];
}

export function matchSceneAsset(
  assets: MediaAsset[] | undefined,
  params: {
    imageCue?: SceneImageCue | null;
    location?: string;
    mood?: string;
    sceneTitle?: string;
    activeSpeakers?: string[];
    recentAssetIds?: string[];
  },
): SceneAssetMatchResult | null {
  if (!assets?.length) return null;

  const sceneAssets = assets.filter(
    (a) => a.role === 'situation' || a.role === 'background',
  );
  if (sceneAssets.length === 0) return null;

  const cue = params.imageCue ?? null;
  const cueTagTokens = new Set<string>();
  for (const t of cue?.tags ?? []) {
    for (const tok of tokenizeQuery(t)) cueTagTokens.add(tok);
  }

  const contextTokens = new Set<string>([
    ...tokenizeQuery(params.location),
    ...tokenizeQuery(params.mood),
    ...tokenizeQuery(params.sceneTitle),
  ]);

  const recentSet = new Set(params.recentAssetIds ?? []);
  const lastAssetId = params.recentAssetIds?.[params.recentAssetIds.length - 1];

  let best: SceneAssetMatchResult | null = null;

  for (const asset of sceneAssets) {
    let score = 0;
    const matchedTags: string[] = [];

    if (cue?.role && asset.role === cue.role) {
      score += 2;
    }

    if (cue?.subject) {
      const sScore = subjectMatches(asset.subject, cue.subject);
      if (sScore > 0) score += sScore * 2.5;
    }
    if (asset.role === 'background' && params.location) {
      const locScore = subjectMatches(asset.subject, params.location);
      if (locScore > 0) score += locScore * 2.5;
    }
    if (asset.role === 'situation' && params.activeSpeakers?.length) {
      let bestSpk = 0;
      for (const spk of params.activeSpeakers) {
        bestSpk = Math.max(bestSpk, subjectMatches(asset.subject, spk));
      }
      if (bestSpk > 0) score += bestSpk * 1.5;
    }

    for (const rawTag of asset.tags) {
      const norm = normalizeMediaToken(rawTag);
      const canon = canonicalizeTag(rawTag);
      if (cueTagTokens.has(norm) || cueTagTokens.has(canon)) {
        score += 5;
        matchedTags.push(rawTag);
      } else if (contextTokens.has(norm) || contextTokens.has(canon)) {
        score += 2.2;
        matchedTags.push(rawTag);
      }
    }

    if (score < 4.5) continue;

    if (asset.role === 'situation' && asset.id === lastAssetId) {
      score -= 3;
    } else if (asset.role === 'situation' && recentSet.has(asset.id)) {
      score -= 1;
    }

    if (score < 4) continue;

    if (!best || score > best.score) {
      best = { asset, score, matchedTags };
    }
  }

  return best;
}

export function buildMediaCatalogPromptSummary(
  assets: MediaAsset[] | undefined,
): {
  emotionTagsByCharacter: Record<string, string[]>;
  sceneAssets: Array<{
    role: 'situation' | 'background';
    subject: string;
    tags: string[];
    caption?: string;
  }>;
} | null {
  if (!assets?.length) return null;

  const emotionMap: Record<string, Set<string>> = {};
  const sceneAssets: Array<{
    role: 'situation' | 'background';
    subject: string;
    tags: string[];
    caption?: string;
  }> = [];

  for (const a of assets) {
    if (a.role === 'emotion') {
      const key = a.subject.trim() || 'Character';
      if (!emotionMap[key]) emotionMap[key] = new Set<string>();
      for (const t of a.tags) emotionMap[key].add(t);
    } else if (sceneAssets.length < 40) {
      sceneAssets.push({
        role: a.role,
        subject: a.subject,
        tags: a.tags.slice(0, MAX_TAGS_PER_ASSET),
        ...(a.caption ? { caption: a.caption.slice(0, 80) } : {}),
      });
    }
  }

  const emotionTagsByCharacter: Record<string, string[]> = {};
  for (const [charName, tagSet] of Object.entries(emotionMap)) {
    emotionTagsByCharacter[charName] = [...tagSet].slice(0, 12);
  }

  return {
    emotionTagsByCharacter,
    sceneAssets,
  };
}

export function parseImportedMediaPack(rawJson: string): MediaAsset[] {
  const parsed = JSON.parse(rawJson) as unknown;
  const list = Array.isArray(parsed)
    ? parsed
    : parsed && typeof parsed === 'object' && Array.isArray((parsed as { assets?: unknown[] }).assets)
      ? (parsed as { assets: unknown[] }).assets
      : null;
  if (!list) throw new Error('Invalid media pack JSON.');

  const validRoles = new Set<MediaAssetRole>(['emotion', 'situation', 'background']);
  const out: MediaAsset[] = [];

  for (const item of list) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Partial<MediaAsset>;
    if (!rec.url || typeof rec.url !== 'string') continue;
    const trimmedUrl = rec.url.trim();
    if (!trimmedUrl.startsWith('https://') && !trimmedUrl.startsWith('http://') && !trimmedUrl.startsWith('data:image/')) {
      continue;
    }
    const role: MediaAssetRole = validRoles.has(rec.role as MediaAssetRole)
      ? (rec.role as MediaAssetRole)
      : 'situation';
    out.push({
      id: rec.id || `media_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      role,
      subject: typeof rec.subject === 'string' && rec.subject.trim() ? rec.subject.trim() : 'Scene',
      tags: parseTagList(Array.isArray(rec.tags) ? rec.tags : []),
      caption: typeof rec.caption === 'string' && rec.caption.trim() ? rec.caption.trim() : undefined,
      url: trimmedUrl,
      source: rec.source === 'upload' || rec.source === 'ai_cached' ? rec.source : 'url',
      createdAt: typeof rec.createdAt === 'number' ? rec.createdAt : Date.now(),
    });
  }

  return out;
}
