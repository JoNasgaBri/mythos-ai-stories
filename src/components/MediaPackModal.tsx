import { useEffect, useRef, useState } from 'react';
import {
  Download,
  Image as ImageIcon,
  Link2,
  MapPin,
  Plus,
  Smile,
  Sparkles,
  Tag,
  Trash2,
  Upload,
  User,
  X,
} from 'lucide-react';
import {
  MAX_TAGS_PER_ASSET,
  parseImportedMediaPack,
  parseTagList,
} from '../engine/mediaPackEngine';
import { useI18n } from '../i18n';
import type { Campaign, MediaAsset, MediaAssetRole } from '../types/game';

async function compressImageFileToDataUrl(
  file: File,
  maxDimension = 1024,
  quality = 0.82,
): Promise<string> {
  if (file.type === 'image/gif') {
    if (file.size > 4 * 1024 * 1024) {
      throw new Error('GIF exceeds 4 MB limit.');
    }
    return new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Failed to read GIF file.'));
      reader.readAsDataURL(file);
    });
  }

  const bitmapUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Invalid image file.'));
      el.src = bitmapUrl;
    });

    const scale = Math.min(1, maxDimension / Math.max(img.width || 1, img.height || 1));
    const w = Math.max(1, Math.round(img.width * scale));
    const h = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable.');
    ctx.drawImage(img, 0, 0, w, h);

    const webp = canvas.toDataURL('image/webp', quality);
    if (webp.startsWith('data:image/webp')) {
      return webp;
    }
    return canvas.toDataURL('image/jpeg', quality);
  } finally {
    URL.revokeObjectURL(bitmapUrl);
  }
}

interface MediaPackModalProps {
  open: boolean;
  campaign: Campaign;
  onClose: () => void;
  onAddAsset: (asset: MediaAsset) => void;
  onDeleteAsset: (assetId: string) => void;
  onToggleAutoCache: (enabled: boolean) => void;
  onImportPack: (assets: MediaAsset[]) => void;
}

const QUICK_TAG_SUGGESTIONS: Record<
  MediaAssetRole,
  Array<{ pt: string; en: string; fr: string }>
> = {
  emotion: [
    { pt: 'neutro', en: 'neutral', fr: 'neutre' },
    { pt: 'sorrindo', en: 'smiling', fr: 'souriant' },
    { pt: 'sério', en: 'serious', fr: 'sérieux' },
    { pt: 'irritado', en: 'angry', fr: 'fâché' },
    { pt: 'surpreso', en: 'surprised', fr: 'surpris' },
    { pt: 'corado', en: 'blushing', fr: 'rougissant' },
    { pt: 'triste', en: 'sad', fr: 'triste' },
    { pt: 'ferido', en: 'wounded', fr: 'blessé' },
  ],
  situation: [
    { pt: 'combate', en: 'combat', fr: 'combat' },
    { pt: 'diálogo', en: 'dialogue', fr: 'dialogue' },
    { pt: 'noite', en: 'night', fr: 'nuit' },
    { pt: 'chuva', en: 'rain', fr: 'pluie' },
    { pt: 'romance', en: 'romance', fr: 'romance' },
    { pt: 'tensão', en: 'tension', fr: 'tension' },
    { pt: 'vitória', en: 'victory', fr: 'victoire' },
  ],
  background: [
    { pt: 'dia', en: 'day', fr: 'jour' },
    { pt: 'noite', en: 'night', fr: 'nuit' },
    { pt: 'chuva', en: 'rain', fr: 'pluie' },
    { pt: 'interior', en: 'interior', fr: 'intérieur' },
    { pt: 'exterior', en: 'exterior', fr: 'extérieur' },
    { pt: 'neblina', en: 'fog', fr: 'brouillard' },
  ],
};

export function MediaPackModal({
  open,
  campaign,
  onClose,
  onAddAsset,
  onDeleteAsset,
  onToggleAutoCache,
  onImportPack,
}: MediaPackModalProps) {
  const { tr } = useI18n();
  const [role, setRole] = useState<MediaAssetRole>('emotion');
  const [subject, setSubject] = useState(
    () => campaign.codex.npcs[0]?.name || campaign.player.name,
  );
  const [tagsText, setTagsText] = useState('sorrindo');
  const [caption, setCaption] = useState('');
  const [inputMode, setInputMode] = useState<'upload' | 'url'>('upload');
  const [urlValue, setUrlValue] = useState('');
  const [previewDataUrl, setPreviewDataUrl] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [filterRole, setFilterRole] = useState<'all' | MediaAssetRole>('all');

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const importJsonRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const assets = campaign.mediaAssets ?? [];
  const autoCacheEnabled = campaign.mediaPackAutoCacheAi !== false;

  const subjectSuggestions =
    role === 'background'
      ? [
          campaign.currentLocation,
          ...campaign.codex.locations.map((l) => l.name),
        ].filter((v, i, arr) => Boolean(v?.trim()) && arr.indexOf(v) === i)
      : [
          ...campaign.codex.npcs.map((n) => n.name),
          campaign.player.name,
          ...(role === 'situation' ? [campaign.currentLocation] : []),
        ].filter((v, i, arr) => Boolean(v?.trim()) && arr.indexOf(v) === i);

  const parsedTags = parseTagList(tagsText);
  const activePreviewUrl = inputMode === 'upload' ? previewDataUrl : urlValue.trim();

  const handleFilePick = async (file: File | undefined) => {
    if (!file) return;
    setErrorMsg('');
    setBusy(true);
    try {
      const dataUrl = await compressImageFileToDataUrl(
        file,
        role === 'emotion' ? 512 : 1024,
        0.82,
      );
      setPreviewDataUrl(dataUrl);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : tr('Falha ao processar imagem.', 'Failed to process image.', 'Échec du traitement de l’image.'),
      );
    } finally {
      setBusy(false);
    }
  };

  const handleAddTagChip = (tag: string) => {
    const current = parseTagList(tagsText);
    if (current.some((t) => t.toLowerCase() === tag.toLowerCase())) return;
    const next = [...current, tag].slice(0, MAX_TAGS_PER_ASSET);
    setTagsText(next.join(', '));
  };

  const handleSubmitAsset = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const finalUrl = activePreviewUrl;
    if (!finalUrl) {
      setErrorMsg(
        tr(
          'Selecione um arquivo de imagem ou informe uma URL válida.',
          'Select an image file or enter a valid URL.',
          'Sélectionnez un fichier image ou saisissez une URL valide.',
        ),
      );
      return;
    }
    if (
      inputMode === 'url' &&
      !finalUrl.startsWith('https://') &&
      !finalUrl.startsWith('http://') &&
      !finalUrl.startsWith('data:image/')
    ) {
      setErrorMsg(
        tr(
          'A URL deve começar com https:// ou http://.',
          'URL must start with https:// or http://.',
          'L’URL doit commencer par https:// ou http://.',
        ),
      );
      return;
    }
    const cleanSubject = subject.trim() || campaign.currentLocation;
    const finalTags =
      parsedTags.length > 0
        ? parsedTags
        : [role === 'emotion' ? 'neutro' : cleanSubject.toLowerCase()];

    onAddAsset({
      id: `media_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      role,
      subject: cleanSubject,
      tags: finalTags,
      caption: caption.trim() || undefined,
      url: finalUrl,
      source: inputMode === 'upload' ? 'upload' : 'url',
      createdAt: Date.now(),
    });

    setPreviewDataUrl('');
    setUrlValue('');
    setCaption('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleExportJson = () => {
    const blob = new Blob(
      [
        JSON.stringify(
          {
            world: campaign.world.title,
            exportedAt: new Date().toISOString(),
            assets,
          },
          null,
          2,
        ),
      ],
      { type: 'application/json' },
    );
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${campaign.world.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-media-pack.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const handleImportJsonFile = async (file: File | undefined) => {
    if (!file) return;
    setErrorMsg('');
    try {
      const raw = await file.text();
      const imported = parseImportedMediaPack(raw);
      if (imported.length === 0) {
        setErrorMsg(
          tr(
            'Nenhuma imagem válida encontrada no JSON.',
            'No valid assets found in JSON.',
            'Aucune image valide trouvée dans le JSON.',
          ),
        );
        return;
      }
      onImportPack(imported);
    } catch {
      setErrorMsg(
        tr('JSON inválido para pacote de mídia.', 'Invalid media pack JSON.', 'JSON de pack média invalide.'),
      );
    } finally {
      if (importJsonRef.current) importJsonRef.current.value = '';
    }
  };

  const filteredAssets =
    filterRole === 'all' ? assets : assets.filter((a) => a.role === filterRole);

  const roleBadgeLabel = (r: MediaAssetRole) =>
    r === 'emotion'
      ? tr('Expressão', 'Emotion', 'Expression')
      : r === 'situation'
        ? tr('Cena', 'Situation', 'Scène')
        : tr('Cenário', 'Background', 'Décor');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-2 sm:p-4 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[92dvh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-[var(--shadow-elevated)]">
        {/* Header */}
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] px-5 py-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <ImageIcon className="h-5 w-5 text-[var(--accent)]" />
              <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                {tr(
                  'Galeria de Mídia & Tags (Estilo StoryEngine)',
                  'Media Pack & Tags (StoryEngine Style)',
                  'Galerie Média & Tags (Style StoryEngine)',
                )}
              </h2>
              <span className="font-mono-tech rounded-full border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-2 py-0.5 text-[11px] font-bold text-[var(--accent)]">
                {assets.length}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">
              {tr(
                'Envie retratos de expressão, cenas e cenários com tags: a IA escolhe a imagem certa sem custo de geração por turno.',
                'Upload emotion portraits, scenes, and backgrounds with tags: the AI picks matching visuals with zero per-turn image cost.',
                'Importez portraits d’expression, scènes et décors avec tags : l’IA choisit le visuel adapté sans coût par tour.',
              )}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExportJson}
              disabled={assets.length === 0}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition hover:border-[var(--accent)] disabled:opacity-45"
            >
              <Download className="h-3.5 w-3.5" />
              <span>{tr('Exportar', 'Export', 'Exporter')}</span>
            </button>
            <button
              type="button"
              onClick={() => importJsonRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition hover:border-[var(--accent)]"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>{tr('Importar JSON', 'Import JSON', 'Importer JSON')}</span>
            </button>
            <input
              ref={importJsonRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => void handleImportJsonFile(e.target.files?.[0])}
            />
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2 text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--text-primary)]"
              aria-label={tr('Fechar', 'Close', 'Fermer')}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Body */}
        <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 overflow-y-auto p-4 sm:p-5 lg:grid-cols-[360px_1fr]">
          {/* Left Form: Add Asset */}
          <form
            onSubmit={handleSubmitAsset}
            className="flex flex-col gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
                {tr('Adicionar Imagem por Tag', 'Add Tagged Image', 'Ajouter une Image Taguée')}
              </span>
            </div>

            {/* Role Selector */}
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: 'emotion', Icon: Smile, label: tr('Expressão', 'Emotion', 'Expression') },
                  { id: 'situation', Icon: Sparkles, label: tr('Cena', 'Situation', 'Scène') },
                  { id: 'background', Icon: MapPin, label: tr('Cenário', 'Background', 'Décor') },
                ] as const
              ).map(({ id, Icon, label }) => {
                const active = role === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setRole(id)}
                    className={`flex flex-col items-center gap-1 rounded-xl border px-2 py-2 text-[11px] font-semibold transition ${
                      active
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>

            {/* Upload vs External URL */}
            <div className="flex gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1 text-xs">
              <button
                type="button"
                onClick={() => setInputMode('upload')}
                className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 font-medium transition ${
                  inputMode === 'upload'
                    ? 'bg-[var(--accent)] text-[var(--accent-contrast)]'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                <Upload className="h-3.5 w-3.5" />
                <span>{tr('Upload', 'Upload', 'Fichier')}</span>
              </button>
              <button
                type="button"
                onClick={() => setInputMode('url')}
                className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 font-medium transition ${
                  inputMode === 'url'
                    ? 'bg-[var(--accent)] text-[var(--accent-contrast)]'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                <Link2 className="h-3.5 w-3.5" />
                <span>{tr('URL Externa', 'External URL', 'URL Externe')}</span>
              </button>
            </div>

            {inputMode === 'upload' ? (
              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
                  className="hidden"
                  onChange={(e) => void handleFilePick(e.target.files?.[0])}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={busy}
                  className="flex w-full flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-4 text-xs text-[var(--text-secondary)] transition hover:border-[var(--accent)]"
                >
                  <Upload className="h-4 w-4 text-[var(--accent)]" />
                  <span>
                    {busy
                      ? tr('Otimizando...', 'Optimizing...', 'Optimisation...')
                      : tr('Clique para enviar PNG, JPG, WebP ou GIF', 'Click to upload PNG, JPG, WebP, or GIF', 'Cliquez pour importer PNG, JPG, WebP ou GIF')}
                  </span>
                </button>
              </div>
            ) : (
              <input
                type="url"
                value={urlValue}
                onChange={(e) => setUrlValue(e.target.value)}
                placeholder="https://exemplo.com/imagem.webp"
                className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
              />
            )}

            {activePreviewUrl ? (
              <div className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-black/40">
                <img
                  src={activePreviewUrl}
                  alt="Preview"
                  className={`w-full object-cover ${role === 'emotion' ? 'h-32 object-top' : 'h-28'}`}
                />
              </div>
            ) : null}

            {/* Subject */}
            <div>
              <label className="mb-1 flex items-center gap-1 text-[11px] font-medium text-[var(--text-secondary)]">
                <User className="h-3 w-3 text-[var(--accent)]" />
                <span>
                  {role === 'background'
                    ? tr('Local / Cenário', 'Location / Setting', 'Lieu / Décor')
                    : tr('Personagem / Assunto', 'Character / Subject', 'Personnage / Sujet')}
                </span>
              </label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder={
                  role === 'background'
                    ? campaign.currentLocation
                    : campaign.codex.npcs[0]?.name || campaign.player.name
                }
                className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
              />
              {subjectSuggestions.length > 0 ? (
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {subjectSuggestions.slice(0, 6).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setSubject(s)}
                      className={`rounded-full border px-2 py-0.5 text-[10px] transition ${
                        subject.trim() === s
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>

            {/* Tags (up to 7) */}
            <div>
              <div className="mb-1 flex items-center justify-between text-[11px]">
                <label className="flex items-center gap-1 font-medium text-[var(--text-secondary)]">
                  <Tag className="h-3 w-3 text-[var(--accent)]" />
                  <span>{tr('Tags (separadas por vírgula)', 'Tags (comma-separated)', 'Tags (séparés par virgule)')}</span>
                </label>
                <span className="font-mono-tech text-[10px] text-[var(--text-muted)]">
                  {parsedTags.length}/{MAX_TAGS_PER_ASSET}
                </span>
              </div>
              <input
                type="text"
                value={tagsText}
                onChange={(e) => setTagsText(e.target.value)}
                placeholder="sorrindo, feliz, dia"
                className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
              />
              <div className="mt-1.5 flex flex-wrap gap-1">
                {QUICK_TAG_SUGGESTIONS[role].map((item) => {
                  const tagLabel = tr(item.pt, item.en, item.fr);
                  return (
                    <button
                      key={item.en}
                      type="button"
                      onClick={() => handleAddTagChip(tagLabel)}
                      className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 text-[10px] text-[var(--text-muted)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                    >
                      + {tagLabel}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Optional Caption */}
            <input
              type="text"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder={tr('Legenda opcional da imagem...', 'Optional caption...', 'Légende optionnelle...')}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
            />

            {errorMsg ? (
              <p className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                {errorMsg}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={!activePreviewUrl || busy}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-xs font-semibold text-[var(--accent-contrast)] transition hover:brightness-110 disabled:opacity-45"
            >
              <Plus className="h-4 w-4" />
              <span>{tr('Salvar no Pacote da História', 'Save to Story Media Pack', 'Enregistrer dans la Galerie')}</span>
            </button>

            {/* Hybrid Auto-Cache Toggle */}
            <label className="mt-1 flex cursor-pointer items-start gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 text-xs">
              <input
                type="checkbox"
                checked={autoCacheEnabled}
                onChange={(e) => onToggleAutoCache(e.target.checked)}
                className="mt-0.5 accent-[var(--accent)]"
              />
              <span>
                <strong className="block text-[var(--text-primary)]">
                  {tr(
                    'Modo Híbrido: Auto-salvar artes da IA',
                    'Hybrid Mode: Auto-cache AI art',
                    'Mode Hybride : Auto-sauvegarder l’art IA',
                  )}
                </strong>
                <span className="text-[11px] text-[var(--text-muted)]">
                  {tr(
                    'Quando gerar uma cena com o Gemini, salva automaticamente aqui com tags do local e clima para reutilizar depois.',
                    'When generating a scene with Gemini, automatically save it here with location & mood tags to reuse later.',
                    'Lorsqu’une scène est générée via Gemini, l’enregistre ici avec ses tags pour réutilisation.',
                  )}
                </span>
              </span>
            </label>
          </form>

          {/* Right Panel: Filter + Visual Gallery */}
          <div className="flex min-w-0 flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'all', label: tr('Todos', 'All', 'Tous') },
                    { id: 'emotion', label: tr('Expressões', 'Emotions', 'Expressions') },
                    { id: 'situation', label: tr('Cenas', 'Situations', 'Scènes') },
                    { id: 'background', label: tr('Cenários', 'Backgrounds', 'Décors') },
                  ] as const
                ).map((tab) => {
                  const count =
                    tab.id === 'all'
                      ? assets.length
                      : assets.filter((a) => a.role === tab.id).length;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setFilterRole(tab.id)}
                      className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                        filterRole === tab.id
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                      }`}
                    >
                      {tab.label} ({count})
                    </button>
                  );
                })}
              </div>
            </div>

            {filteredAssets.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 p-8 text-center">
                <ImageIcon className="mb-2 h-8 w-8 text-[var(--text-muted)] opacity-60" />
                <p className="text-sm font-medium text-[var(--text-primary)]">
                  {tr(
                    'Nenhuma imagem cadastrada neste filtro',
                    'No images registered in this filter',
                    'Aucune image enregistrée dans ce filtre',
                  )}
                </p>
                <p className="mt-1 max-w-md text-xs text-[var(--text-muted)]">
                  {tr(
                    'Envie expressões de personagens (ex.: Elena · sorrindo / séria) ou cenas e cenários. Nas próximas falas e turnos a IA seleciona tudo automaticamente pelas tags!',
                    'Upload character expressions (e.g., Elena · smiling / serious) or scenes & backgrounds. On upcoming lines and turns, the AI selects them automatically via tags!',
                    'Importez des expressions de personnages ou des scènes/décors. Aux prochains tours, l’IA sélectionnera automatiquement par tags !',
                  )}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {filteredAssets.map((asset) => (
                  <div
                    key={asset.id}
                    className="group overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] transition hover:border-[var(--border-strong)]"
                  >
                    <div className="relative aspect-video bg-black/40">
                      <img
                        src={asset.url}
                        alt={asset.caption || asset.subject}
                        className={`h-full w-full object-cover ${
                          asset.role === 'emotion' ? 'object-top' : 'object-center'
                        }`}
                      />
                      <span className="absolute top-2 left-2 rounded-full bg-black/65 px-2 py-0.5 text-[10px] font-semibold text-white backdrop-blur-sm">
                        {roleBadgeLabel(asset.role)}
                      </span>
                      <span className="absolute top-2 right-2 rounded-full bg-black/65 px-2 py-0.5 text-[10px] text-white/85 backdrop-blur-sm">
                        {asset.source === 'ai_cached'
                          ? 'IA Cache'
                          : asset.source === 'url'
                            ? 'URL'
                            : 'Upload'}
                      </span>
                    </div>

                    <div className="p-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="truncate text-xs font-bold text-[var(--text-primary)]">
                            {asset.subject}
                          </div>
                          {asset.caption ? (
                            <div className="truncate text-[11px] text-[var(--text-muted)]">
                              {asset.caption}
                            </div>
                          ) : null}
                        </div>
                        <button
                          type="button"
                          onClick={() => onDeleteAsset(asset.id)}
                          className="shrink-0 rounded-lg p-1 text-[var(--text-muted)] transition hover:bg-rose-500/15 hover:text-rose-400"
                          title={tr('Remover imagem', 'Remove image', 'Supprimer l’image')}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="mt-2 flex flex-wrap gap-1">
                        {asset.tags.map((tg) => (
                          <span
                            key={tg}
                            className="rounded-md bg-[var(--bg-surface)] px-1.5 py-0.5 text-[10px] text-[var(--text-secondary)]"
                          >
                            #{tg}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
