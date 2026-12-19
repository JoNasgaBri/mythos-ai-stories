import {
  Compass,
  Cpu,
  Download,
  Globe,
  KeyRound,
  Sliders,
  Smartphone,
  Sparkles,
  Type,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { DIFFICULTIES, READER_FONT_OPTIONS } from '../data/presets';
import { pickLang, useI18n } from '../i18n';
import type { PwaState } from '../hooks/usePwaInstall';
import type { ApiHealthStatus } from '../services/storyApi';
import type {
  AppSettings,
  BackgroundStyleId,
  DifficultyId,
  GeminiModelId,
  GeminiThinkingLevel,
  LanguageId,
  NarrativePerspective,
  NarrativeStyle,
  ResponseLength,
} from '../types/game';

const getLengthOptions = (
  lang: LanguageId,
): Array<{ id: ResponseLength; label: string; hint: string }> => [
  { id: 'short', label: pickLang(lang, 'Direta', 'Brief', 'Concis'), hint: pickLang(lang, '1–2 parágrafos', '1–2 paragraphs', '1–2 paragraphes') },
  { id: 'normal', label: pickLang(lang, 'Equilibrada', 'Balanced', 'Équilibrée'), hint: pickLang(lang, '2–3 parágrafos', '2–3 paragraphs', '2–3 paragraphes') },
  { id: 'literary', label: pickLang(lang, 'Literária', 'Literary', 'Littéraire'), hint: pickLang(lang, '3–4 parágrafos', '3–4 paragraphs', '3–4 paragraphes') },
  { id: 'epic', label: pickLang(lang, 'Épica', 'Epic', 'Épique'), hint: pickLang(lang, '4–6 parágrafos', '4–6 paragraphs', '4–6 paragraphes') },
];

const getStyleOptions = (
  lang: LanguageId,
): Array<{ id: NarrativeStyle; label: string; desc: string }> => [
  {
    id: 'balanced',
    label: pickLang(lang, 'Equilibrado', 'Balanced', 'Équilibré'),
    desc: pickLang(lang, 'Ação, diálogos e descrição na medida.', 'Action, dialogue, and description in balance.', 'Action, dialogues et description équilibrés.'),
  },
  {
    id: 'dialogue',
    label: pickLang(lang, 'Diálogos & Vínculos', 'Dialogue & Bonds', 'Dialogues & Liens'),
    desc: pickLang(lang, 'Mais conversas, química e NPCs vivos.', 'More conversation, chemistry, and living NPCs.', 'Plus de conversations, alchimie et PNJ vivants.'),
  },
  {
    id: 'cinematic',
    label: pickLang(lang, 'Cinematográfico', 'Cinematic', 'Cinématographique'),
    desc: pickLang(lang, 'Atmosfera densa, ritmo de livro/série.', 'Dense atmosphere with novel/TV drama pacing.', 'Atmosphère dense au rythme roman/série.'),
  },
  {
    id: 'tactical',
    label: pickLang(lang, 'RPG Tático', 'Tactical RPG', 'JDR Tactique'),
    desc: pickLang(lang, 'Detalhes de preparo, itens e consequências.', 'Details on prep, gear, and sharp consequences.', 'Détails sur préparation, objets et conséquences.'),
  },
];

const getPerspectiveOptions = (
  lang: LanguageId,
): Array<{ id: NarrativePerspective; label: string }> => [
  { id: 'adaptive', label: pickLang(lang, 'Adaptativa', 'Adaptive', 'Adaptative') },
  { id: 'second', label: pickLang(lang, '2ª Pessoa (Você)', '2nd Person (You)', '2e Personne (Vous)') },
  { id: 'third', label: pickLang(lang, '3ª Pessoa', '3rd Person', '3e Personne') },
];

const getCustomPromptPresets = (lang: LanguageId) => [
  {
    label: pickLang(lang, 'Diálogos Longos', 'Rich Dialogue', 'Dialogues Riches'),
    text: pickLang(
      lang,
      'Escreva cenas desenvolvidas com diálogos naturais entre os personagens usando falas diretas. Deixe os NPCs terem personalidade forte e reações detalhadas.',
      'Write rich scenes with natural spoken dialogue between characters using direct lines. Give NPCs strong personalities and detailed reactions.',
      'Écrivez des scènes riches avec des dialogues naturels directs entre les personnages, donnant aux PNJ une forte personnalité et des réactions détaillées.',
    ),
  },
  {
    label: pickLang(lang, 'Realismo & Preparo', 'Realism & Logistics', 'Réalisme & Logistique'),
    text: pickLang(
      lang,
      'Mantenha tom pé no chão e realista: detalhe finanças, logística, suprimentos, rotas e consequências reais das escolhas sem apressar os eventos.',
      'Keep a grounded, realistic tone: detail finances, logistics, supplies, routes, and real consequences without rushing events.',
      'Gardez un ton réaliste et ancré : détaillez finances, logistique, provisions, itinéraires et vraies conséquences sans précipiter les événements.',
    ),
  },
  {
    label: pickLang(lang, 'Estilo Livro Épico', 'Epic Novel Style', 'Style Roman Épique'),
    text: pickLang(
      lang,
      'Use prosa rica estilo romance literário, explorando pensamentos, subtexto emocional, cheiros, luz e tensão crescente em cada parágrafo.',
      'Use rich literary prose exploring inner thoughts, emotional subtext, sensory details, lighting, and rising tension in every paragraph.',
      'Employez une prose littéraire riche explorant pensées, sous-texte émotionnel, détails sensoriels, lumière et tension croissante.',
    ),
  },
];

interface SettingsDrawerProps {
  open: boolean;
  initialTab?: 'ai' | 'game' | 'reading';
  settings: AppSettings;
  apiHealth: ApiHealthStatus;
  pwa?: PwaState;
  onOpenIosInstallGuide?: () => void;
  onStartInteractiveTour?: () => void;
  onClose: () => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onChangeCampaignDifficulty?: (difficulty: DifficultyId) => void;
}

export function SettingsDrawer({
  open,
  initialTab = 'game',
  settings,
  apiHealth,
  pwa,
  onOpenIosInstallGuide,
  onStartInteractiveTour,
  onClose,
  onUpdateSettings,
  onChangeCampaignDifficulty,
}: SettingsDrawerProps) {
  const { tr } = useI18n();
  const [tab, setTab] = useState<'ai' | 'game' | 'reading'>(initialTab);
  const [showKey, setShowKey] = useState(false);

  const lengthOptions = getLengthOptions(settings.language);
  const styleOptions = getStyleOptions(settings.language);
  const perspectiveOptions = getPerspectiveOptions(settings.language);
  const customPromptPresets = getCustomPromptPresets(settings.language);

  useEffect(() => {
    if (open) {
      setTab(initialTab);
    }
  }, [open, initialTab]);

  if (!open) return null;

  const hasLocalKey = Boolean(settings.geminiApiKey.trim());
  const connectionLabel = settings.forceDemoMode
    ? tr('Modo Demo Forçado (Offline)', 'Forced Demo Mode (Offline)', 'Mode Démo Forcé (Hors ligne)')
    : hasLocalKey
      ? tr('Chave Gemini Local Conectada', 'Local Gemini Key Connected', 'Clé Gemini Locale Connectée')
      : apiHealth.hasServerKey
        ? tr('Chave do Servidor (.env) Ativa', 'Server Key (.env) Active', 'Clé Serveur (.env) Active')
        : tr('Modo Demo Imersivo (Sem Chave)', 'Immersive Demo Mode (No Key)', 'Mode Démo Immersif (Sans Clé)');

  return (
    <div className="animate-backdrop-in fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm">
      <div
        className="fixed inset-0"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className="animate-drawer-right relative z-10 flex h-full w-full max-w-md flex-col border-l border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-[var(--shadow-elevated)]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-4">
          <div>
            <h2 className="font-display text-lg font-semibold tracking-wide text-[var(--text-primary)]">
              {tr('Ajustes do Motor & Leitura', 'Engine & Reading Settings', 'Réglages Moteur & Lecture')}
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              {tr('Controle IA, dificuldade em tempo real e tipografia.', 'Control AI, live difficulty, and typography.', 'Contrôlez l’IA, la difficulté et la typographie.')}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[var(--border-subtle)] p-1.5 text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Section Tabs */}
        <div className="grid grid-cols-3 gap-1 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/40 p-2">
          <button
            type="button"
            onClick={() => setTab('game')}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-medium transition ${
              tab === 'game'
                ? 'bg-[var(--accent-soft)] text-[var(--accent)] border border-[var(--border-strong)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Sliders className="h-3.5 w-3.5" />
            {tr('Jogo', 'Game', 'Jeu')}
          </button>
          <button
            type="button"
            onClick={() => setTab('reading')}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-medium transition ${
              tab === 'reading'
                ? 'bg-[var(--accent-soft)] text-[var(--accent)] border border-[var(--border-strong)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Type className="h-3.5 w-3.5" />
            {tr('Leitura', 'Reading', 'Lecture')}
          </button>
          <button
            type="button"
            onClick={() => setTab('ai')}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-medium transition ${
              tab === 'ai'
                ? 'bg-[var(--accent-soft)] text-[var(--accent)] border border-[var(--border-strong)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Cpu className="h-3.5 w-3.5" />
            {tr('Gemini IA', 'Gemini AI', 'Gemini IA')}
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 space-y-6 overflow-y-auto p-5">
          {tab === 'game' ? (
            <>
              <div>
                <label className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  <Globe className="h-3.5 w-3.5 text-[var(--accent)]" />
                  {tr('Idioma da Crônica', 'Chronicle & UI Language', 'Langue du Jeu & Chronique')}
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'pt-BR', label: 'Português' },
                      { id: 'en', label: 'English' },
                      { id: 'fr', label: 'Français' },
                    ] as Array<{ id: LanguageId; label: string }>
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onUpdateSettings({ language: item.id })}
                      className={`rounded-xl border px-3 py-2 text-xs font-medium transition ${
                        settings.language === item.id
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  {tr('Dificuldade & Rigor do Destino', 'Difficulty & Fate Severity', 'Difficulté & Sévérité du Destin')}
                </label>
                <div className="space-y-2">
                  {DIFFICULTIES.map((diff) => {
                    const active = settings.difficulty === diff.id;
                    return (
                      <button
                        key={diff.id}
                        type="button"
                        onClick={() => {
                          onUpdateSettings({ difficulty: diff.id });
                          onChangeCampaignDifficulty?.(diff.id);
                        }}
                        className={`w-full rounded-xl border p-3 text-left transition ${
                          active
                            ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[var(--border-strong)]'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-semibold text-[var(--text-primary)]">
                            {diff.label[settings.language]}
                          </span>
                          <span className="font-mono-tech rounded-md bg-[var(--bg-canvas)]/60 px-2 py-0.5 text-[11px] text-[var(--accent)]">
                            {diff.subtitle[settings.language]}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-[var(--text-muted)]">
                          {diff.philosophy[settings.language]}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                    {tr('Extensão da Narração', 'Narration Length', 'Longueur de Narration')}
                  </label>
                  <button
                    type="button"
                    onClick={() => setTab('ai')}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--accent)] hover:underline"
                  >
                    <Sparkles className="h-3 w-3" />
                    {tr('Personalizar IA', 'Customize AI', 'Personnaliser IA')}
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {lengthOptions.map((len) => (
                    <button
                      key={len.id}
                      type="button"
                      onClick={() => onUpdateSettings({ responseLength: len.id })}
                      className={`rounded-xl border px-3 py-2 text-left transition ${
                        settings.responseLength === len.id
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      <div className="text-xs font-semibold">{len.label}</div>
                      <div className="text-[10px] opacity-80">{len.hint}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4">
                <div>
                  <div className="text-sm font-medium text-[var(--text-primary)]">
                    {tr('Diretor de Eventos (AI Storyteller)', 'Event Director (AI Storyteller)', 'Directeur d’Événements (Storyteller)')}
                  </div>
                  <p className="text-xs text-[var(--text-muted)]">
                    {tr(
                      'Gera dilemas inesperados após suas decisões com cooldown de respiro (estilo RimWorld / WebSim).',
                      'Generates unexpected dilemmas after decisions with breathing cooldown (RimWorld / WebSim style).',
                      'Génère des dilemmes imprévus après vos décisions avec temps de répit.',
                    )}
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {(
                    [
                      { id: 'balanced', label: tr('Equilibrado', 'Balanced', 'Équilibré'), hint: tr('A cada 4–6 turnos', 'Every 4–6 turns', 'Tous les 4–6 tours') },
                      { id: 'slow', label: tr('Lento & Épico', 'Slow & Epic', 'Lent & Épique'), hint: tr('Longa calma + marcos', 'Long calm + milestones', 'Long calme + jalons') },
                      { id: 'chaotic', label: tr('Imprevisível', 'Unpredictable', 'Imprévisible'), hint: tr('Surpresas caóticas', 'Chaotic surprises', 'Surprises chaotiques') },
                      { id: 'manual', label: tr('Manual', 'Manual', 'Manuel'), hint: tr('Só ao clicar em ⚡', 'Only on ⚡ click', 'Seulement via ⚡') },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onUpdateSettings({ storytellerProfile: opt.id })}
                      className={`rounded-xl border px-2.5 py-2 text-left transition ${
                        (settings.storytellerProfile ?? 'balanced') === opt.id
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      <div className="text-xs font-semibold">{opt.label}</div>
                      <div className="text-[10px] opacity-80">{opt.hint}</div>
                    </button>
                  ))}
                </div>
                <p className="text-[10px] text-[var(--text-muted)]">
                  {tr(
                    'Quando um evento dispara, ele aparece direto no chat da história e exige que você escolha uma das decisões para continuar.',
                    'When an event triggers, it appears directly in the story feed and requires your choice to continue.',
                    'Lorsqu’un événement se déclenche, il apparaît dans le récit et exige un choix pour continuer.',
                  )}
                </p>
              </div>

              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-medium text-[var(--text-primary)]">
                      {tr('Nomes Clássicos de D&D 5.2 em Todos os Mundos', 'Classic D&D 5.2 Names in All Worlds', 'Noms Classiques D&D 5.2 Partout')}
                    </div>
                    <p className="text-xs text-[var(--text-muted)]">
                      {tr(
                        'Desligado (padrão): adapta nomes ao gênero (ex.: Netrunner, Hacking, Medkit). Ligado: exibe sempre os termos clássicos (Mago, Arcanismo, Poção).',
                        'Off (default): adapts names to genre (e.g., Netrunner, Hacking, Medkit). On: always shows classic fantasy names (Wizard, Arcana, Potion).',
                        'Désactivé (défaut) : adapte au genre (Netrunner, Medtech). Activé : affiche toujours les noms classiques (Magicien, Arcanes).',
                      )}
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={Boolean(settings.useClassicDndNames)}
                    onChange={(e) =>
                      onUpdateSettings({ useClassicDndNames: e.target.checked })
                    }
                    className="h-4 w-4 shrink-0 accent-[var(--accent)]"
                  />
                </div>
              </div>

              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-sm font-medium text-[var(--text-primary)]">
                      {tr('Pulso de Mundo Vivo', 'Living World Pulse', 'Pouls du Monde Vivant')}
                    </div>
                    <p className="text-xs text-[var(--text-muted)]">
                      {tr(
                        'O mundo avança sozinho se você hesitar por tempo demais.',
                        'The world advances on its own if you linger too long.',
                        'Le monde progresse de lui-même si vous hésitez trop longtemps.',
                      )}
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.livingWorldEnabled}
                    onChange={(e) =>
                      onUpdateSettings({ livingWorldEnabled: e.target.checked })
                    }
                    className="h-4 w-4 accent-[var(--accent)]"
                  />
                </div>
                {settings.livingWorldEnabled ? (
                  <div className="mt-4">
                    <div className="mb-1 flex justify-between text-xs text-[var(--text-secondary)]">
                      <span>{tr('Cadência', 'Interval', 'Cadence')}</span>
                      <span className="font-mono-tech text-[var(--accent)]">
                        {settings.livingWorldSeconds}s
                      </span>
                    </div>
                    <input
                      type="range"
                      min={30}
                      max={120}
                      step={15}
                      value={settings.livingWorldSeconds}
                      onChange={(e) =>
                        onUpdateSettings({ livingWorldSeconds: Number(e.target.value) })
                      }
                      className="w-full accent-[var(--accent)]"
                    />
                  </div>
                ) : null}
              </div>

              {/* App Instalável (PWA) & Tour Interativo */}
              <div className="space-y-2.5 border-t border-[var(--border-subtle)] pt-4">
                <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  {tr('Aplicativo & Tutorial Guiado', 'App & Guided Tutorial', 'Application & Tutoriel Guidé')}
                </label>

                {onStartInteractiveTour ? (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onStartInteractiveTour();
                    }}
                    className="flex w-full items-center justify-between gap-3 rounded-xl border border-[#a78bfa]/40 bg-[#a78bfa]/10 px-3.5 py-2.5 text-left transition hover:border-[#a78bfa] hover:brightness-110"
                  >
                    <div className="flex items-center gap-2.5">
                      <Compass className="h-4 w-4 shrink-0 text-[#c4b5fd]" />
                      <div>
                        <div className="text-xs font-semibold text-[var(--text-primary)]">
                          {tr('Iniciar Tour Interativo (9 passos)', 'Start Interactive Tour (9 steps)', 'Lancer la Visite Guidée (9 étapes)')}
                        </div>
                        <div className="text-[11px] text-[var(--text-muted)]">
                          {tr('Destaques ao vivo sobre os botões reais da tela.', 'Live highlights over the real interface controls.', 'Mise en avant en direct des commandes à l’écran.')}
                        </div>
                      </div>
                    </div>
                  </button>
                ) : null}

                {pwa ? (
                  <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <Smartphone className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[var(--text-primary)]">
                          {pwa.isStandalone
                            ? tr('App Instalado (Modo Tela Cheia)', 'App Installed (Full Screen)', 'App Installée (Plein Écran)')
                            : tr('Instalar MYTHOS como App (PWA)', 'Install MYTHOS as App (PWA)', 'Installer MYTHOS en App (PWA)')}
                        </div>
                        <div className="text-[11px] text-[var(--text-muted)]">
                          {pwa.isStandalone
                            ? tr('Leitura offline ativa para crônicas, Codex e Docs.', 'Offline reading active for chronicles, Codex & Docs.', 'Lecture hors ligne active pour chroniques, Codex et Docs.')
                            : tr('Ícone na tela inicial + modo leitura offline.', 'Home screen icon + offline reading mode.', 'Icône d’accueil + lecture hors ligne.')}
                        </div>
                      </div>
                    </div>
                    {!pwa.isStandalone && (pwa.canPromptInstall || pwa.isIosSafari) ? (
                      <button
                        type="button"
                        onClick={() => {
                          void pwa.promptInstall().then((res) => {
                            if (res === 'ios_guide') {
                              onClose();
                              onOpenIosInstallGuide?.();
                            }
                          });
                        }}
                        className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[var(--accent)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--accent-contrast)] transition hover:brightness-110"
                      >
                        <Download className="h-3 w-3" />
                        <span>{tr('Instalar', 'Install', 'Installer')}</span>
                      </button>
                    ) : null}
                  </div>
                ) : null}
              </div>
            </>
          ) : null}

          {tab === 'reading' ? (
            <>
              <div>
                <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  {tr('Superfície de Leitura', 'Reading Surface', 'Surface de Lecture')}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => onUpdateSettings({ colorMode: 'dark' })}
                    className={`rounded-xl border p-3 text-left transition ${
                      settings.colorMode === 'dark'
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]'
                    }`}
                  >
                    <div className="text-sm font-semibold">{tr('Escuro Atmosférico', 'Atmospheric Dark', 'Sombre Atmosphérique')}</div>
                    <div className="text-xs text-[var(--text-muted)]">
                      {tr('Imersão noturna com brilho sutil', 'Night immersion with subtle glow', 'Immersion nocturne avec lueur douce')}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateSettings({ colorMode: 'light' })}
                    className={`rounded-xl border p-3 text-left transition ${
                      settings.colorMode === 'light'
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]'
                    }`}
                  >
                    <div className="text-sm font-semibold">{tr('Papel Editorial', 'Editorial Paper', 'Papier Éditorial')}</div>
                    <div className="text-xs text-[var(--text-muted)]">
                      {tr('Leitura limpa estilo livro impresso', 'Crisp printed-book reading', 'Lecture claire façon livre imprimé')}
                    </div>
                  </button>
                </div>
              </div>

              <div>
                <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  {tr('Fundo Animado (Luz Líquida / Aurora UI)', 'Animated Backdrop (Liquid Light / Aurora UI)', 'Arrière-plan Animé (Lumière Liquide / Aurora)')}
                </label>
                <div className="space-y-2">
                  {(
                    [
                      {
                        id: 'aurora_gemini' as BackgroundStyleId,
                        title: tr('Aurora Gemini (Luz Líquida)', 'Gemini Aurora (Liquid Light)', 'Aurore Gemini (Lumière Liquide)'),
                        desc: tr(
                          'Shader WebGL fluido em azul, roxo e ciano reativo ao mouse, sincronizado com o Sistema Áureo.',
                          'Fluid WebGL blue, violet & cyan shader reacting to cursor, synced with the Aureus System.',
                          'Shader WebGL fluide bleu, violet & cyan réactif au curseur, synchronisé avec le Système Doré.',
                        ),
                      },
                      {
                        id: 'aurora_aureus' as BackgroundStyleId,
                        title: tr('Aurora Áurea (Camaleão do Mundo)', 'Aureus Aurora (World Chameleon)', 'Aurore Dorée (Caméléon du Monde)'),
                        desc: tr(
                          'Luz líquida em ouro antigo, âmbar e violeta adaptada às cores do tema atual da campanha.',
                          'Liquid light in antique gold, amber & violet tuned to your active world theme.',
                          'Lumière liquide or antique, ambre & violet adaptée au thème actuel du monde.',
                        ),
                      },
                      {
                        id: 'classic' as BackgroundStyleId,
                        title: tr('Clássico Editorial', 'Classic Editorial', 'Classique Éditorial'),
                        desc: tr(
                          'Gradiente atmosférico estático minimalista com foco total em leitura e economia máxima de GPU.',
                          'Minimalist static ambient gradient focused on pure reading and zero GPU load.',
                          'Dégradé statique minimaliste axé sur la lecture pure et économie GPU maximale.',
                        ),
                      },
                    ]
                  ).map((bg) => {
                    const currentBg = settings.backgroundStyle ?? 'aurora_gemini';
                    const active = currentBg === bg.id;
                    return (
                      <button
                        key={bg.id}
                        type="button"
                        onClick={() => onUpdateSettings({ backgroundStyle: bg.id })}
                        className={`w-full rounded-xl border p-3 text-left transition ${
                          active
                            ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[var(--border-strong)]'
                        }`}
                      >
                        <div className="text-sm font-semibold text-[var(--text-primary)]">
                          {bg.title}
                        </div>
                        <div className="mt-0.5 text-xs text-[var(--text-muted)]">
                          {bg.desc}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  {tr('Tipografia da História', 'Story Typography', 'Typographie du Récit')}
                </label>
                <div className="space-y-2">
                  {READER_FONT_OPTIONS.map((font) => (
                    <button
                      key={font.value}
                      type="button"
                      onClick={() => onUpdateSettings({ readerFont: font.value })}
                      style={{ fontFamily: font.value }}
                      className={`w-full rounded-xl border px-3.5 py-2.5 text-left text-sm transition ${
                        settings.readerFont === font.value
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                      }`}
                    >
                      {font.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  {tr('Estilo de Diálogo & Mensagens', 'Dialogue & Message Style', 'Style des Dialogues & Messages')}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => onUpdateSettings({ dialogueStyle: 'bubbles' })}
                    className={`rounded-xl border p-3 text-left transition ${
                      (settings.dialogueStyle ?? 'bubbles') === 'bubbles'
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                    }`}
                  >
                    <div className="text-xs font-semibold">{tr('Balões & Mensagens', 'Bubbles & Messages', 'Bulles & Messages')}</div>
                    <p className="mt-0.5 text-[10px] opacity-80">
                      {tr('Falas com retrato/nome e cards de WhatsApp/Rádio.', 'Speech cards with portrait/name & Radio/Chat.', 'Dialogues avec portrait et cartes Radio/SMS.')}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateSettings({ dialogueStyle: 'classic' })}
                    className={`rounded-xl border p-3 text-left transition ${
                      settings.dialogueStyle === 'classic'
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                    }`}
                  >
                    <div className="text-xs font-semibold">{tr('Livro Clássico', 'Classic Novel', 'Roman Classique')}</div>
                    <p className="mt-0.5 text-[10px] opacity-80">
                      {tr('Texto corrido literário sem balões de fala.', 'Flowing literary prose without speech bubbles.', 'Prose littéraire continue sans bulles.')}
                    </p>
                  </button>
                </div>
              </div>

              <div>
                <div className="mb-2 flex justify-between text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  <span>{tr('Tamanho do Texto', 'Text Size', 'Taille du Texte')}</span>
                  <span className="font-mono-tech text-[var(--accent)]">
                    {settings.readerFontSize}px
                  </span>
                </div>
                <input
                  type="range"
                  min={15}
                  max={22}
                  step={1}
                  value={settings.readerFontSize}
                  onChange={(e) =>
                    onUpdateSettings({ readerFontSize: Number(e.target.value) })
                  }
                  className="w-full accent-[var(--accent)]"
                />
              </div>

              <div className="space-y-3 border-t border-[var(--border-subtle)] pt-4">
                <div className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5">
                  <div>
                    <div className="text-sm font-medium text-[var(--text-primary)]">
                      {tr('Animação de Dado d20', 'd20 Dice Animation', 'Animation du Dé d20')}
                    </div>
                    <p className="text-xs text-[var(--text-muted)]">
                      {tr('Exibe o d20 girando na tela durante testes de risco.', 'Shows rolling 3D-style d20 during risky checks.', 'Affiche le dé d20 à l’écran lors des tests.')}
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.diceAnimations}
                    onChange={(e) =>
                      onUpdateSettings({ diceAnimations: e.target.checked })
                    }
                    className="h-4 w-4 accent-[var(--accent)]"
                  />
                </div>

                <div className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5">
                  <div>
                    <div className="text-sm font-medium text-[var(--text-primary)]">
                      {tr('Auto-ilustrar Novos Locais & Capítulos', 'Auto-illustrate New Places & Chapters', 'Auto-illustrer Lieux & Chapitres')}
                    </div>
                    <p className="text-xs text-[var(--text-muted)]">
                      {tr(
                        'Gera arte automática quando você entra em um local inédito (usa Nano Banana 2.1 se Gemini ativo).',
                        'Automatically generates scene art when entering a new place (uses Nano Banana 2.1 when Gemini is active).',
                        'Génère une illustration automatique à la découverte d’un lieu.',
                      )}
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.autoIllustrateScenes}
                    onChange={(e) =>
                      onUpdateSettings({ autoIllustrateScenes: e.target.checked })
                    }
                    className="h-4 w-4 accent-[var(--accent)]"
                  />
                </div>

                <div className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5">
                  <div>
                    <div className="text-sm font-medium text-[var(--text-primary)]">
                      {tr('Efeitos Visuais de Clima & Horário', 'Weather & Time-of-Day Effects', 'Effets Visuels Météo & Heure')}
                    </div>
                    <p className="text-xs text-[var(--text-muted)]">
                      {tr('Chuva sutil, neblina, neve e tom de luz do dia/noite no fundo da tela.', 'Subtle rain, fog, snow, and day/night lighting in background.', 'Pluie, brouillard, neige et lumière jour/nuit en arrière-plan.')}
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.weatherEffectsEnabled}
                    onChange={(e) =>
                      onUpdateSettings({ weatherEffectsEnabled: e.target.checked })
                    }
                    className="h-4 w-4 accent-[var(--accent)]"
                  />
                </div>

                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-sm font-medium text-[var(--text-primary)]">
                        {tr('Som Ambiente Procedural', 'Procedural Ambient Audio', 'Ambiance Sonore Procédurale')}
                      </div>
                      <p className="text-xs text-[var(--text-muted)]">
                        {tr('Trilha sonora sutil sintetizada no navegador de acordo com o tema do mundo.', 'Subtle procedural soundscape synthesized in-browser to match the world theme.', 'Bande-son subtile synthétisée selon le thème du monde.')}
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={settings.ambientSoundEnabled}
                      onChange={(e) =>
                        onUpdateSettings({ ambientSoundEnabled: e.target.checked })
                      }
                      className="h-4 w-4 accent-[var(--accent)]"
                    />
                  </div>
                  {settings.ambientSoundEnabled ? (
                    <div className="mt-3">
                      <div className="mb-1 flex justify-between text-xs text-[var(--text-secondary)]">
                        <span>{tr('Volume do Ambiente', 'Ambient Volume', 'Volume Ambiance')}</span>
                        <span className="font-mono-tech text-[var(--accent)]">
                          {Math.round(settings.ambientVolume * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={5}
                        max={100}
                        step={5}
                        value={Math.round(settings.ambientVolume * 100)}
                        onChange={(e) =>
                          onUpdateSettings({
                            ambientVolume: Number(e.target.value) / 100,
                          })
                        }
                        className="w-full accent-[var(--accent)]"
                      />
                    </div>
                  ) : null}
                </div>
              </div>
            </>
          ) : null}

          {tab === 'ai' ? (
            <>
              <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--accent-soft)] p-4">
                <div className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
                  {tr('Status do Motor', 'Engine Status', 'État du Moteur')}
                </div>
                <div className="mt-1 text-sm font-semibold text-[var(--text-primary)]">
                  {connectionLabel}
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {tr(
                    'Sem chave configurada, o MYTHOS roda o Modo Demo Imersivo localmente para testar mundos, dados, inventário e temas. Conecte sua chave Gemini para geração infinita real.',
                    'Without an API key, MYTHOS runs Immersive Demo Mode locally so you can test worlds, dice, inventory, and themes. Connect your Gemini key for live endless generation.',
                    'Sans clé configurée, MYTHOS fonctionne en Mode Démo Immersif local. Connectez votre clé Gemini pour la génération infinie.',
                  )}
                </p>
              </div>

              <div>
                <label className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  <KeyRound className="h-3.5 w-3.5 text-[var(--accent)]" />
                  {tr('Chave Gemini API (Opcional no navegador)', 'Gemini API Key (Optional in browser)', 'Clé API Gemini (Optionnelle)')}
                </label>
                <div className="flex gap-2">
                  <input
                    type={showKey ? 'text' : 'password'}
                    value={settings.geminiApiKey}
                    onChange={(e) =>
                      onUpdateSettings({ geminiApiKey: e.target.value })
                    }
                    placeholder="AIza..."
                    className="font-mono-tech w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowKey((s) => !s)}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-xs text-[var(--text-secondary)] hover:border-[var(--border-strong)]"
                  >
                    {showKey ? tr('Ocultar', 'Hide', 'Masquer') : tr('Ver', 'Show', 'Voir')}
                  </button>
                </div>
                <p className="mt-1.5 text-[11px] text-[var(--text-muted)]">
                  {tr(
                    'Fica salva apenas no seu localStorage e é encaminhada pelo bridge local /api/story/*. Em produção, prefira GEMINI_API_KEY no .env.',
                    'Stored only in your browser localStorage and routed via /api/story/*. In production, prefer GEMINI_API_KEY in .env.',
                    'Stockée uniquement dans votre localStorage et routée via /api/story/*. En production, préférez GEMINI_API_KEY dans .env.',
                  )}
                </p>
              </div>

              <div>
                <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  {tr('Modelo Narrativo Principal', 'Primary Narrative Model', 'Modèle Narratif Principal')}
                </label>
                <div className="space-y-2">
                  {(
                    [
                      {
                        id: 'gemini-3.8-flash' as GeminiModelId,
                        name: 'Gemini 3.8 Flash',
                        badge: tr('Padrão Rápido', 'Fast Default', 'Défaut Rapide'),
                        badgeAccent: true,
                        price: '$0.75 / $3.75 · 1M',
                        desc: tr(
                          'Ágil e barato até 31/12/2026 ($1.50/$7.50 após). Ideal para turnos rápidos.',
                          'Fast and affordable through Dec 31, 2026 ($1.50/$7.50 after). Great for quick turns.',
                          'Rapide et abordable jusqu’au 31/12/2026 ($1.50/$7.50 ensuite). Idéal pour des tours rapides.',
                        ),
                      },
                      {
                        id: 'gemini-helium' as GeminiModelId,
                        name: 'Gemini Helium',
                        badge: tr('Novo · -40% Tokens', 'New · -40% Tokens', 'Nouveau · -40% Jetons'),
                        badgeAccent: true,
                        price: '$1.50 / $7.50 · 1M',
                        desc: tr(
                          'Sucessor do Hydrogen: mais inteligente que o Flash e economiza ~40% dos tokens de saída/raciocínio.',
                          'Successor to Hydrogen: smarter than Flash and cuts ~40% of output/thinking tokens.',
                          'Successeur d’Hydrogen : plus intelligent que Flash avec ~40% de jetons de sortie en moins.',
                        ),
                      },
                      {
                        id: 'gemini-4-neon' as GeminiModelId,
                        name: 'Gemini 4 Neon',
                        badge: tr('Melhor RPG & Diálogo', 'Best RPG & Dialogue', 'Meilleur JDR & Dialogue'),
                        badgeAccent: false,
                        price: '$3.00 / $15.00 · 1M',
                        desc: tr(
                          'Salto nítido em subtexto, personalidade dos companheiros, memória e tramas de longo prazo.',
                          'Noticeable leap in subtext, companion personality, memory, and long-term intrigue.',
                          'Bond net en sous-texte, personnalité des compagnons, mémoire et intrigues longues.',
                        ),
                      },
                      {
                        id: 'gemini-4-carbon' as GeminiModelId,
                        name: 'Gemini 4 Carbon',
                        badge: tr('Máximo Raciocínio (ex-Argon)', 'Max Reasoning (ex-Argon)', 'Raisonnement Max (ex-Argon)'),
                        badgeAccent: false,
                        price: '$4.00 / $20.00 · 1M',
                        desc: tr(
                          'Modelo mais profundo e deliberado para mistérios complexos, política e decisões táticas pesadas.',
                          'Deepest, most deliberate model for intricate mysteries, politics, and heavy tactical stakes.',
                          'Modèle le plus profond pour mystères complexes, politique et enjeux tactiques élevés.',
                        ),
                      },
                      {
                        id: 'gemini-3.5-flash-lite' as GeminiModelId,
                        name: 'Gemini 3.5 Flash-Lite',
                        badge: tr('Ultra Econômico', 'Ultra Budget', 'Ultra Économique'),
                        badgeAccent: false,
                        price: '$0.30 / $2.50 · 1M',
                        desc: tr(
                          'Menor custo por turno para jogar à vontade com cenas mais leves e diretas.',
                          'Lowest cost per turn for casual high-volume play with lighter scenes.',
                          'Coût minimal par tour pour jouer abondamment avec des scènes plus légères.',
                        ),
                      },
                    ]
                  ).map((item) => {
                    const active = settings.geminiModel === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onUpdateSettings({ geminiModel: item.id })}
                        className={`w-full rounded-xl border p-3 text-left transition ${
                          active
                            ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[var(--border-strong)]'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <span className="text-sm font-semibold text-[var(--text-primary)]">
                            {item.name}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono-tech rounded bg-[var(--bg-canvas)]/70 px-1.5 py-0.5 text-[10px] text-[var(--text-muted)]">
                              {item.price}
                            </span>
                            <span
                              className={`rounded bg-[var(--bg-canvas)]/70 px-2 py-0.5 text-[10px] ${
                                item.badgeAccent || active
                                  ? 'text-[var(--accent)]'
                                  : 'text-[var(--text-secondary)]'
                              }`}
                            >
                              {item.badge}
                            </span>
                          </div>
                        </div>
                        <p className="mt-1 text-xs text-[var(--text-muted)]">
                          {item.desc}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Thinking / Reasoning Level */}
              <div>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <label className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                    {tr('Nível de Raciocínio (Thinking)', 'Reasoning Level (Thinking)', 'Niveau de Raisonnement (Thinking)')}
                  </label>
                  <span className="font-mono-tech text-[10px] text-[var(--text-muted)]">
                    {settings.geminiThinkingLevel ?? 'low'}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                  {(
                    [
                      {
                        id: 'minimal' as GeminiThinkingLevel,
                        label: tr('Mínimo', 'Minimal', 'Minimal'),
                        hint: tr('Mais rápido', 'Fastest', 'Plus rapide'),
                      },
                      {
                        id: 'low' as GeminiThinkingLevel,
                        label: tr('Baixo', 'Low', 'Bas'),
                        hint: tr('Recomendado', 'Recommended', 'Recommandé'),
                      },
                      {
                        id: 'medium' as GeminiThinkingLevel,
                        label: tr('Médio', 'Medium', 'Moyen'),
                        hint: tr('+ Coerência', '+ Coherence', '+ Cohérence'),
                      },
                      {
                        id: 'high' as GeminiThinkingLevel,
                        label: tr('Alto', 'High', 'Élevé'),
                        hint: tr('Profundo/Caro', 'Deep/Costly', 'Profond/Coûteux'),
                      },
                    ]
                  ).map((lvl) => {
                    const currentLevel = settings.geminiThinkingLevel ?? 'low';
                    const active = currentLevel === lvl.id;
                    return (
                      <button
                        key={lvl.id}
                        type="button"
                        onClick={() => onUpdateSettings({ geminiThinkingLevel: lvl.id })}
                        className={`rounded-xl border px-2.5 py-2 text-left transition ${
                          active
                            ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                        }`}
                      >
                        <div className="text-xs font-semibold">{lvl.label}</div>
                        <div className="text-[10px] opacity-75">{lvl.hint}</div>
                      </button>
                    );
                  })}
                </div>
                <p className="mt-1.5 text-[11px] leading-snug text-[var(--text-muted)]">
                  {tr(
                    'Tokens de raciocínio são cobrados na tarifa de saída. Use Baixo ou Médio no chat.',
                    'Thinking tokens are billed at the output rate. Use Low or Medium for live chat.',
                    'Les jetons de réflexion sont facturés au tarif de sortie. Privilégiez Bas ou Moyen.',
                  )}
                  {(settings.geminiThinkingLevel ?? 'low') === 'minimal' &&
                  (settings.geminiModel === 'gemini-4-neon' ||
                    settings.geminiModel === 'gemini-4-carbon')
                    ? ` ${tr(
                        '(Neon e Carbon usam Baixo como mínimo automático.)',
                        '(Neon and Carbon automatically use Low as their minimum.)',
                        '(Neon et Carbon utilisent Bas comme minimum automatique.)',
                      )}`
                    : ''}
                </p>
              </div>

              {/* Full AI Response Customization */}
              <div className="space-y-4 border-t border-[var(--border-subtle)] pt-4">
                <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
                  <Sparkles className="h-3.5 w-3.5" />
                  {tr('Personalização das Respostas da IA', 'AI Response Customization', 'Personnalisation des Réponses IA')}
                </div>

                <div>
                  <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                    {tr('Tamanho das Respostas', 'Response Length', 'Taille des Réponses')}
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {lengthOptions.map((len) => (
                      <button
                        key={len.id}
                        type="button"
                        onClick={() => onUpdateSettings({ responseLength: len.id })}
                        className={`rounded-xl border px-3 py-2 text-left transition ${
                          settings.responseLength === len.id
                            ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                        }`}
                      >
                        <div className="text-xs font-semibold">{len.label}</div>
                        <div className="text-[10px] opacity-80">{len.hint}</div>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                    {tr('Estilo & Foco da Narração', 'Narration Style & Focus', 'Style & Axe de Narration')}
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {styleOptions.map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => onUpdateSettings({ narrativeStyle: st.id })}
                        className={`rounded-xl border px-3 py-2 text-left transition ${
                          settings.narrativeStyle === st.id
                            ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[var(--border-strong)]'
                        }`}
                      >
                        <div
                          className={`text-xs font-semibold ${
                            settings.narrativeStyle === st.id
                              ? 'text-[var(--accent)]'
                              : 'text-[var(--text-primary)]'
                          }`}
                        >
                          {st.label}
                        </div>
                        <div className="mt-0.5 text-[10px] leading-snug text-[var(--text-muted)]">
                          {st.desc}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                    {tr('Perspectiva Narrativa', 'Narrative Perspective', 'Perspective Narrative')}
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {perspectiveOptions.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() =>
                          onUpdateSettings({ narrativePerspective: p.id })
                        }
                        className={`rounded-xl border px-2 py-2 text-[11px] font-medium transition ${
                          settings.narrativePerspective === p.id
                            ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                      {tr('Instruções Personalizadas do Mestre IA', 'Custom AI GM Instructions', 'Instructions Libres au MJ IA')}
                    </label>
                    {settings.customAiInstructions.trim() ? (
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateSettings({ customAiInstructions: '' })
                        }
                        className="text-[10px] text-[var(--text-muted)] hover:text-[var(--danger)]"
                      >
                        {tr('Limpar', 'Clear', 'Effacer')}
                      </button>
                    ) : null}
                  </div>
                  <textarea
                    rows={4}
                    value={settings.customAiInstructions}
                    onChange={(e) =>
                      onUpdateSettings({ customAiInstructions: e.target.value })
                    }
                    placeholder={tr(
                      'Ex: Escreva respostas longas e detalhadas, dê bastante diálogo aos personagens, não apresse a história e descreva o ambiente com realismo...',
                      'E.g.: Write rich detailed scenes, focus on character dialogue, never rush events, and ground environments in realism...',
                      'Ex. : Écrivez des scènes détaillées avec de vrais dialogues, ne précipitez pas l’intrigue et décrivez les lieux avec réalisme...',
                    )}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-xs leading-relaxed text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none focus:border-[var(--accent)]"
                  />
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {customPromptPresets.map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() =>
                          onUpdateSettings({
                            customAiInstructions: settings.customAiInstructions.trim()
                              ? `${settings.customAiInstructions.trim()}\n${preset.text}`
                              : preset.text,
                          })
                        }
                        className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 px-2 py-1 text-[10px] font-medium text-[var(--text-secondary)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
                      >
                        + {preset.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4">
                <div>
                  <div className="text-sm font-medium">{tr('Forçar Modo Demo', 'Force Demo Mode', 'Forcer Mode Démo')}</div>
                  <p className="text-xs text-[var(--text-muted)]">
                    {tr('Útil para testar sem consumir tokens da sua chave.', 'Useful for testing without spending API tokens.', 'Utile pour tester sans consommer vos jetons.')}
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={settings.forceDemoMode}
                  onChange={(e) =>
                    onUpdateSettings({ forceDemoMode: e.target.checked })
                  }
                  className="h-4 w-4 accent-[var(--accent)]"
                />
              </div>
            </>
          ) : null}
        </div>
      </aside>
    </div>
  );
}
