import {
  Bell,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Cloud,
  CloudFog,
  CloudLightning,
  CloudRain,
  Clock,
  FastForward,
  Flame,
  Plus,
  Shield,
  Snowflake,
  Sparkles,
  Sun,
  Trash2,
  Wind,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  advanceClockByMinutes,
  derivePeriodFromHour,
  formatClockTime,
  WEATHER_KEYS,
  WEATHER_META,
  WORLD_PERIOD_META,
} from '../engine/rpgSystem';
import { getTimeAdvanceMeta } from '../i18n/catalogLocalizers';
import { pickLang } from '../i18n/pure';
import type {
  CalendarReminder,
  Campaign,
  LanguageId,
  TimeAdvanceMode,
  WeatherType,
  WorldClock,
} from '../types/game';

interface ClockWeatherPopoverProps {
  open: boolean;
  clock: WorldClock;
  campaign?: Campaign;
  language: LanguageId;
  onClose: () => void;
  onUpdateClock: (nextClock: WorldClock, toastMessage?: string) => void;
}

export const WEATHER_ICON: Record<WeatherType, typeof Sun> = {
  clear: Sun,
  cloudy: Cloud,
  rain: CloudRain,
  storm: CloudLightning,
  fog: CloudFog,
  heatwave: Flame,
  snow: Snowflake,
  ash: Wind,
};

const FIXED_STEPS = [
  { minutes: 10, label: '+10m' },
  { minutes: 15, label: '+15m' },
  { minutes: 30, label: '+30m' },
  { minutes: 60, label: '+1h' },
  { minutes: 120, label: '+2h' },
];

export function ClockWeatherPopover({
  open,
  clock,
  campaign,
  language,
  onClose,
  onUpdateClock,
}: ClockWeatherPopoverProps) {
  const [activeTab, setActiveTab] = useState<'clock' | 'calendar'>('clock');
  const [selectedDay, setSelectedDay] = useState(clock.day);
  const [pageIndex, setPageIndex] = useState(Math.max(0, Math.floor((clock.day - 1) / 30)));
  const [newReminderText, setNewReminderText] = useState('');

  const [day, setDay] = useState(clock.day);
  const [hour, setHour] = useState(clock.hour ?? 8);
  const [minute, setMinute] = useState(clock.minute ?? 30);
  const [dateLabel, setDateLabel] = useState(clock.dateLabel ?? '');
  const [weatherType, setWeatherType] = useState<WeatherType>(
    clock.weatherType ?? 'cloudy',
  );
  const [advanceMode, setAdvanceMode] = useState<TimeAdvanceMode>(
    clock.advanceMode ?? 'ai_auto',
  );
  const [fixedStepMinutes, setFixedStepMinutes] = useState(
    clock.fixedStepMinutes ?? 15,
  );
  const [countdownLabel, setCountdownLabel] = useState(
    clock.countdown?.label ?? '',
  );
  const [countdownDays, setCountdownDays] = useState(
    clock.countdown?.daysLeft ?? 7,
  );

  useEffect(() => {
    if (!open) return;
    setDay(clock.day);
    setSelectedDay(clock.day);
    setPageIndex(Math.max(0, Math.floor((clock.day - 1) / 30)));
    setHour(clock.hour ?? 8);
    setMinute(clock.minute ?? 30);
    setDateLabel(clock.dateLabel ?? '');
    setWeatherType(clock.weatherType ?? 'cloudy');
    setAdvanceMode(clock.advanceMode ?? 'ai_auto');
    setFixedStepMinutes(clock.fixedStepMinutes ?? 15);
    setCountdownLabel(clock.countdown?.label ?? '');
    setCountdownDays(clock.countdown?.daysLeft ?? 7);
  }, [open, clock]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const reminders = clock.reminders ?? [];

  type CalendarEntryKind = 'event' | 'stronghold' | 'countdown' | 'reminder' | 'turn';
  interface CalendarDayEntry {
    kind: CalendarEntryKind;
    title: string;
    detail?: string;
    reminderId?: string;
    completed?: boolean;
  }

  const dayEntriesMap = useMemo(() => {
    const map = new Map<number, CalendarDayEntry[]>();
    const pushEntry = (targetDay: number, entry: CalendarDayEntry) => {
      const safeD = Math.max(1, Math.round(targetDay));
      const existing = map.get(safeD) ?? [];
      existing.push(entry);
      map.set(safeD, existing);
    };

    if (campaign?.activeWorldEvent?.dayTriggered) {
      pushEntry(campaign.activeWorldEvent.dayTriggered, {
        kind: 'event',
        title: campaign.activeWorldEvent.title,
        detail: campaign.activeWorldEvent.description,
      });
    }

    for (const ev of campaign?.eventHistory ?? []) {
      if (typeof ev.day === 'number') {
        pushEntry(ev.day, {
          kind: 'event',
          title: ev.title,
          detail: ev.chosenSummary,
        });
      }
    }

    if (campaign?.stronghold?.dailyReport && campaign.stronghold.lastDailyTickDay) {
      pushEntry(campaign.stronghold.lastDailyTickDay, {
        kind: 'stronghold',
        title: campaign.stronghold.name,
        detail: campaign.stronghold.dailyReport,
      });
    }

    if (clock.countdown?.label?.trim()) {
      const targetDay = clock.day + Math.max(0, clock.countdown.daysLeft);
      pushEntry(targetDay, {
        kind: 'countdown',
        title: clock.countdown.label,
        detail: pickLang(
          language,
          clock.countdown.daysLeft === 0
            ? 'Prazo vence hoje'
            : `Faltam ${clock.countdown.daysLeft} dia(s)`,
          clock.countdown.daysLeft === 0
            ? 'Deadline today'
            : `${clock.countdown.daysLeft} day(s) remaining`,
          clock.countdown.daysLeft === 0
            ? 'Échéance aujourd’hui'
            : `${clock.countdown.daysLeft} jour(s) restant(s)`,
        ),
      });
    }

    for (const rem of reminders) {
      pushEntry(rem.day, {
        kind: 'reminder',
        title: rem.label,
        reminderId: rem.id,
        completed: rem.completed,
      });
    }

    const seenTurnKeys = new Set<string>();
    for (const entry of campaign?.entries ?? []) {
      if (entry.role !== 'narrator') continue;
      const d = typeof entry.day === 'number' ? entry.day : undefined;
      if (!d) continue;
      const label = entry.sceneTitle?.trim() || entry.location?.trim();
      if (!label) continue;
      const dedupKey = `${d}::${label.toLowerCase()}`;
      if (seenTurnKeys.has(dedupKey)) continue;
      seenTurnKeys.add(dedupKey);
      pushEntry(d, {
        kind: 'turn',
        title: label,
        detail: entry.location && entry.sceneTitle ? entry.location : undefined,
      });
    }

    return map;
  }, [campaign, clock.countdown, clock.day, reminders, language]);

  if (!open) return null;

  const t = (pt: string, en: string, fr: string) => pickLang(language, pt, en, fr);
  const period = derivePeriodFromHour(hour);
  const weatherMeta = WEATHER_META[weatherType];
  const ActiveWeatherIcon = WEATHER_ICON[weatherType];

  const startDay = pageIndex * 30 + 1;
  const calendarDays = Array.from({ length: 30 }, (_, idx) => startDay + idx);
  const selectedDayEntries = dayEntriesMap.get(selectedDay) ?? [];

  const handleAddReminder = () => {
    const label = newReminderText.trim();
    if (!label) return;
    const nextReminder: CalendarReminder = {
      id: `rem_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      day: selectedDay,
      label,
      completed: false,
    };
    const nextClock: WorldClock = {
      ...clock,
      reminders: [...reminders, nextReminder],
    };
    setNewReminderText('');
    onUpdateClock(
      nextClock,
      `📅 ${t('Lembrete salvo para o Dia', 'Reminder saved for Day', 'Rappel enregistré pour le Jour')} ${selectedDay}: ${label}`,
    );
  };

  const handleToggleReminder = (remId: string) => {
    const nextReminders = reminders.map((r) =>
      r.id === remId ? { ...r, completed: !r.completed } : r,
    );
    onUpdateClock({ ...clock, reminders: nextReminders });
  };

  const handleDeleteReminder = (remId: string) => {
    const nextReminders = reminders.filter((r) => r.id !== remId);
    onUpdateClock({ ...clock, reminders: nextReminders });
  };

  const handleApply = () => {
    const safeDay = Math.max(1, Math.round(Number(day) || 1));
    const safeHour = Math.max(0, Math.min(23, Math.round(Number(hour) || 0)));
    const safeMinute = Math.max(0, Math.min(59, Math.round(Number(minute) || 0)));
    const trimmedCountdown = countdownLabel.trim();

    const next: WorldClock = {
      ...clock,
      day: safeDay,
      hour: safeHour,
      minute: safeMinute,
      dateLabel: dateLabel.trim() || undefined,
      period: derivePeriodFromHour(safeHour),
      weatherType,
      weather: WEATHER_META[weatherType].label[language],
      advanceMode,
      fixedStepMinutes,
      reminders: clock.reminders,
      countdown: trimmedCountdown
        ? {
            label: trimmedCountdown,
            daysLeft: Math.max(0, Math.round(Number(countdownDays) || 0)),
          }
        : undefined,
    };

    onUpdateClock(
      next,
      `${t('Relógio atualizado: Dia', 'Clock updated: Day', 'Horloge mise à jour : Jour')} ${next.day} · ${formatClockTime(safeHour, safeMinute)} (${next.weather})`,
    );
    onClose();
  };

  const handleQuickAdvance = (minutesToAdd: number, label: string) => {
    const next = advanceClockByMinutes(
      {
        ...clock,
        day,
        hour,
        minute,
        dateLabel: dateLabel.trim() || undefined,
        weatherType,
        weather: WEATHER_META[weatherType].label[language],
        advanceMode,
        fixedStepMinutes,
      },
      minutesToAdd,
      { lang: language },
    );
    onUpdateClock(
      next,
      `${t('Tempo avançado', 'Time advanced', 'Temps avancé')} (${label}): ${t('Dia', 'Day', 'Jour')} ${next.day} · ${formatClockTime(next.hour, next.minute)}`,
    );
  };

  return (
    <div
      className="animate-backdrop-in fixed inset-0 z-50 flex items-start justify-center bg-black/55 p-4 pt-14 backdrop-blur-sm sm:pt-16"
      onClick={onClose}
      role="dialog"
      aria-label={t('Personalizar Relógio e Clima', 'Customize Clock & Weather', 'Personnaliser l’Horloge et la Météo')}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-island-drop w-full max-w-lg overflow-hidden rounded-3xl border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-[var(--shadow-elevated)]"
      >
        {/* Header + Tabs */}
        <div className="border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/55 px-5 pt-3.5 pb-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-strong)] bg-[var(--accent-soft)] text-[var(--accent)]">
                {activeTab === 'calendar' ? (
                  <Calendar className="h-4 w-4" />
                ) : (
                  <Clock className="h-4 w-4" />
                )}
              </span>
              <div>
                <h2 className="font-display text-sm font-semibold tracking-wide text-[var(--text-primary)]">
                  {activeTab === 'calendar'
                    ? t('Calendário da Crônica', 'Campaign Calendar', 'Calendrier de la Chronique')
                    : t('Relógio, Ritmo & Clima do Mundo', 'World Clock, Pace & Weather', 'Horloge, Rythme & Météo du Monde')}
                </h2>
                <p className="text-[11px] text-[var(--text-muted)]">
                  {t('Dia', 'Day', 'Jour')} {clock.day} · {formatClockTime(hour, minute)} ({WORLD_PERIOD_META[period].label[language]}) ·{' '}
                  {weatherMeta.label[language]}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[var(--border-subtle)] p-1.5 text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-3 flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-1">
            <button
              type="button"
              onClick={() => setActiveTab('clock')}
              className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                activeTab === 'clock'
                  ? 'bg-[var(--accent)] text-[#111] font-semibold shadow-sm'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Clock className="h-3.5 w-3.5" />
              <span>{t('Relógio & Clima', 'Clock & Weather', 'Horloge & Météo')}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('calendar')}
              className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                activeTab === 'calendar'
                  ? 'bg-[var(--accent)] text-[#111] font-semibold shadow-sm'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Calendar className="h-3.5 w-3.5" />
              <span>{t('Calendário', 'Calendar', 'Calendrier')}</span>
              {reminders.filter((r) => !r.completed && r.day >= clock.day).length > 0 ? (
                <span className="rounded-full bg-black/20 px-1.5 py-0.5 text-[10px] font-semibold">
                  {reminders.filter((r) => !r.completed && r.day >= clock.day).length}
                </span>
              ) : null}
            </button>
          </div>
        </div>

        {/* Body */}
        {activeTab === 'calendar' ? (
          <div className="max-h-[75vh] space-y-4 overflow-y-auto p-5">
            {/* Calendar Range Nav */}
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                disabled={pageIndex === 0}
                onClick={() => setPageIndex((p) => Math.max(0, p - 1))}
                className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                <span>{t('Ant.', 'Prev', 'Préc.')}</span>
              </button>

              <div className="flex items-center gap-2">
                <span className="font-mono-tech text-xs font-semibold text-[var(--text-primary)]">
                  {t('Dias', 'Days', 'Jours')} {startDay}–{startDay + 29}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedDay(clock.day);
                    setPageIndex(Math.max(0, Math.floor((clock.day - 1) / 30)));
                  }}
                  className="rounded-full border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-2.5 py-0.5 text-[10px] font-semibold text-[var(--accent)] transition hover:brightness-110"
                >
                  {t('Hoje', 'Today', 'Aujourd’hui')} ({t('Dia', 'Day', 'Jour')} {clock.day})
                </button>
              </div>

              <button
                type="button"
                onClick={() => setPageIndex((p) => p + 1)}
                className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs text-[var(--text-secondary)] transition hover:border-[var(--border-strong)]"
              >
                <span>{t('Próx.', 'Next', 'Suiv.')}</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* 6x5 Day Grid */}
            <div className="grid grid-cols-6 gap-1.5">
              {calendarDays.map((d) => {
                const entries = dayEntriesMap.get(d) ?? [];
                const isToday = d === clock.day;
                const isSelected = d === selectedDay;
                const isPast = d < clock.day;
                const hasEvent = entries.some((e) => e.kind === 'event');
                const hasCountdown = entries.some((e) => e.kind === 'countdown');
                const hasBase = entries.some((e) => e.kind === 'stronghold');
                const hasReminder = entries.some((e) => e.kind === 'reminder');
                const hasTurn = entries.some((e) => e.kind === 'turn');

                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setSelectedDay(d)}
                    className={`relative flex flex-col items-center justify-between rounded-xl border px-1.5 py-2 transition ${
                      isSelected
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] shadow-sm'
                        : isToday
                          ? 'border-[var(--accent)]/55 bg-[var(--bg-elevated)]'
                          : isPast
                            ? 'border-[var(--border-subtle)] bg-[var(--bg-canvas)]/45 opacity-80 hover:opacity-100'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <span
                      className={`font-mono-tech text-xs font-semibold ${
                        isToday || isSelected
                          ? 'text-[var(--accent)]'
                          : 'text-[var(--text-primary)]'
                      }`}
                    >
                      {d}
                    </span>
                    <div className="mt-1 flex h-2 items-center gap-0.5">
                      {hasTurn ? <span className="h-1.5 w-1.5 rounded-full bg-[var(--text-secondary)]" /> : null}
                      {hasEvent ? <span className="h-1.5 w-1.5 rounded-full bg-amber-400" /> : null}
                      {hasBase ? <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> : null}
                      {hasCountdown ? <span className="h-1.5 w-1.5 rounded-full bg-rose-400" /> : null}
                      {hasReminder ? <span className="h-1.5 w-1.5 rounded-full bg-sky-400" /> : null}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Legend */}
            <div className="flex flex-wrap items-center gap-3 px-1 text-[10px] text-[var(--text-muted)]">
              <span className="inline-flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-[var(--text-secondary)]" /> {t('Cenas', 'Scenes', 'Scènes')}</span>
              <span className="inline-flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-amber-400" /> {t('Eventos', 'Events', 'Événements')}</span>
              <span className="inline-flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> {t('Refúgio', 'Stronghold', 'Refuge')}</span>
              <span className="inline-flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-rose-400" /> {t('Prazo', 'Deadline', 'Échéance')}</span>
              <span className="inline-flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-sky-400" /> {t('Lembretes', 'Reminders', 'Rappels')}</span>
            </div>

            {/* Selected Day Inspector */}
            <div className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-xs font-semibold text-[var(--text-primary)]">
                    {t('Registro do Dia', 'Log for Day', 'Journal du Jour')} {selectedDay}
                    {selectedDay === clock.day && clock.dateLabel ? ` · ${clock.dateLabel}` : ''}
                  </h3>
                  <p className="text-[10px] text-[var(--text-muted)]">
                    {selectedDay === clock.day
                      ? t('Dia atual da campanha', 'Current campaign day', 'Jour actuel de la campagne')
                      : selectedDay < clock.day
                        ? t('Dia passado', 'Past day', 'Jour passé')
                        : `${t('Em', 'In', 'Dans')} ${selectedDay - clock.day} ${t('dia(s)', 'day(s)', 'jour(s)')}`}
                  </p>
                </div>
              </div>

              {selectedDayEntries.length === 0 ? (
                <p className="rounded-xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-canvas)]/45 px-3 py-2.5 text-[11px] text-[var(--text-muted)]">
                  {t(
                    'Nenhum marco registrado neste dia ainda. Adicione um lembrete abaixo.',
                    'No records logged for this day yet. Add a reminder below.',
                    'Aucun événement enregistré ce jour-ci. Ajoutez un rappel ci-dessous.',
                  )}
                </p>
              ) : (
                <div className="max-h-40 space-y-1.5 overflow-y-auto pr-1">
                  {selectedDayEntries.map((item, idx) => (
                    <div
                      key={`${item.kind}_${idx}`}
                      className="flex items-start justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-2 text-xs"
                    >
                      <div className="flex min-w-0 items-start gap-2">
                        <span className="mt-0.5 shrink-0 text-[var(--accent)]">
                          {item.kind === 'stronghold' ? (
                            <Shield className="h-3.5 w-3.5 text-emerald-400" />
                          ) : item.kind === 'reminder' ? (
                            <Bell className="h-3.5 w-3.5 text-sky-400" />
                          ) : item.kind === 'countdown' || item.kind === 'event' ? (
                            <Sparkles className="h-3.5 w-3.5 text-amber-400" />
                          ) : (
                            <Calendar className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                          )}
                        </span>
                        <div className="min-w-0">
                          <div
                            className={`font-medium ${
                              item.completed
                                ? 'line-through text-[var(--text-muted)]'
                                : 'text-[var(--text-primary)]'
                            }`}
                          >
                            {item.title}
                          </div>
                          {item.detail ? (
                            <div className="mt-0.5 text-[10px] leading-snug text-[var(--text-secondary)]">
                              {item.detail}
                            </div>
                          ) : null}
                        </div>
                      </div>

                      {item.kind === 'reminder' && item.reminderId ? (
                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleToggleReminder(item.reminderId!)}
                            title={t('Concluir lembrete', 'Toggle complete', 'Marquer comme fait')}
                            className={`rounded-lg border p-1 transition ${
                              item.completed
                                ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-400'
                                : 'border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                            }`}
                          >
                            <Check className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteReminder(item.reminderId!)}
                            title={t('Remover lembrete', 'Delete reminder', 'Supprimer le rappel')}
                            className="rounded-lg border border-[var(--border-subtle)] p-1 text-[var(--text-muted)] transition hover:border-[var(--danger)]/50 hover:text-[var(--danger)]"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      ) : null}
                    </div>
                  ))}
                </div>
              )}

              {/* Quick Add Reminder */}
              <div className="flex gap-2 pt-1">
                <input
                  type="text"
                  value={newReminderText}
                  onChange={(e) => setNewReminderText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddReminder();
                    }
                  }}
                  placeholder={t(
                    `Novo lembrete para o Dia ${selectedDay}...`,
                    `New reminder for Day ${selectedDay}...`,
                    `Nouveau rappel pour le Jour ${selectedDay}...`,
                  )}
                  className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none focus:border-[var(--accent)]"
                />
                <button
                  type="button"
                  onClick={handleAddReminder}
                  disabled={!newReminderText.trim()}
                  className="inline-flex items-center gap-1 rounded-xl bg-[var(--accent)] px-3 py-1.5 text-xs font-semibold text-[#111] transition hover:brightness-110 disabled:opacity-45"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>{t('Adicionar', 'Add', 'Ajouter')}</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="max-h-[75vh] space-y-5 overflow-y-auto p-5">
          {/* Quick Time Skip */}
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5">
            <div className="mb-2 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                <FastForward className="h-3.5 w-3.5 text-[var(--accent)]" />
                {t('Avanço Rápido', 'Quick Advance', 'Avance Rapide')}
              </span>
              <span className="font-mono-tech text-xs font-semibold text-[var(--accent)]">
                {formatClockTime(hour, minute)}
              </span>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {[
                { mins: 15, label: '+15 min' },
                { mins: 60, label: t('+1 hora', '+1 hour', '+1 heure') },
                { mins: 180, label: t('+3 horas', '+3 hours', '+3 heures') },
                { mins: 360, label: t('+6 horas', '+6 hours', '+6 heures') },
              ].map((btn) => (
                <button
                  key={btn.label}
                  type="button"
                  onClick={() => handleQuickAdvance(btn.mins, btn.label)}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-1.5 text-xs font-medium text-[var(--text-primary)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
                >
                  {btn.label}
                </button>
              ))}
            </div>
          </div>

          {/* Time Advance Mode */}
          <div>
            <label className="mb-2 block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              {t('Como o Tempo Avança nos Turnos', 'How Time Advances Per Turn', 'Progression du Temps par Tour')}
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['ai_auto', 'fixed_step', 'manual'] as TimeAdvanceMode[]).map(
                (mode) => {
                  const modeMeta = getTimeAdvanceMeta(mode, language);
                  return (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setAdvanceMode(mode)}
                      className={`rounded-xl border p-2.5 text-left transition ${
                        advanceMode === mode
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      <div
                        className={`text-xs font-semibold ${
                          advanceMode === mode
                            ? 'text-[var(--accent)]'
                            : 'text-[var(--text-primary)]'
                        }`}
                      >
                        {modeMeta.label}
                      </div>
                      <div className="mt-0.5 text-[10px] leading-snug text-[var(--text-muted)]">
                        {modeMeta.desc}
                      </div>
                    </button>
                  );
                },
              )}
            </div>

            {advanceMode === 'fixed_step' ? (
              <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] text-[var(--text-secondary)]">
                  {t('Avançar por turno:', 'Advance per turn:', 'Avancer par tour :')}
                </span>
                {FIXED_STEPS.map((st) => (
                  <button
                    key={st.minutes}
                    type="button"
                    onClick={() => setFixedStepMinutes(st.minutes)}
                    className={`font-mono-tech rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                      fixedStepMinutes === st.minutes
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          {/* Custom Day, Hour, Minute & Date Label */}
          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                {t('Dia', 'Day', 'Jour')}
              </label>
              <input
                type="number"
                min={1}
                max={9999}
                value={day}
                onChange={(e) => setDay(Number(e.target.value))}
                className="font-mono-tech w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                {t('Hora (0–23)', 'Hour (0–23)', 'Heure (0–23)')}
              </label>
              <input
                type="number"
                min={0}
                max={23}
                value={hour}
                onChange={(e) =>
                  setHour(Math.max(0, Math.min(23, Number(e.target.value) || 0)))
                }
                className="font-mono-tech w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                {t('Minuto (0–59)', 'Minute (0–59)', 'Minute (0–59)')}
              </label>
              <input
                type="number"
                min={0}
                max={59}
                step={5}
                value={minute}
                onChange={(e) =>
                  setMinute(Math.max(0, Math.min(59, Number(e.target.value) || 0)))
                }
                className="font-mono-tech w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              {t('Calendário / Data Personalizada (opcional)', 'Custom Calendar / Date (optional)', 'Calendrier / Date Personnalisée (optionnel)')}
            </label>
            <input
              type="text"
              value={dateLabel}
              onChange={(e) => setDateLabel(e.target.value)}
              placeholder={t(
                'Ex: 14 de Outubro, 2026 · ou · Lua Minguante, Ano 412',
                'e.g. October 14, 2026 · or · Waning Moon, Year 412',
                'Ex. : 14 octobre 2026 · ou · Lune Décroissante, An 412',
              )}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none focus:border-[var(--accent)]"
            />
          </div>

          {/* Weather Selector */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                {t('Clima Atual', 'Current Weather', 'Météo Actuelle')}
              </label>
              <span
                className="inline-flex items-center gap-1 text-[11px] font-medium"
                style={{ color: weatherMeta.color }}
              >
                <ActiveWeatherIcon className="h-3.5 w-3.5" />
                {weatherMeta.label[language]}
              </span>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {WEATHER_KEYS.map((wt) => {
                const meta = WEATHER_META[wt];
                const Icon = WEATHER_ICON[wt];
                const active = weatherType === wt;
                return (
                  <button
                    key={wt}
                    type="button"
                    onClick={() => setWeatherType(wt)}
                    className={`flex flex-col items-center gap-1 rounded-xl border px-2 py-2 text-center transition ${
                      active
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <Icon
                      className="h-4 w-4"
                      style={{ color: active ? meta.color : 'var(--text-secondary)' }}
                    />
                    <span className="truncate text-[10px] font-medium text-[var(--text-primary)]">
                      {meta.label[language]}
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="mt-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/55 px-3 py-2 text-[11px] text-[var(--text-secondary)]">
              <strong style={{ color: weatherMeta.color }}>{t('Efeito no RPG:', 'RPG Effect:', 'Effet JDR :')}</strong>{' '}
              {weatherMeta.effectHint[language]}
            </p>
          </div>

          {/* Optional Event Countdown */}
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5">
            <label className="mb-2 block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              {t('Contagem Regressiva de Evento (Opcional)', 'Event Countdown (Optional)', 'Compte à Rebours d’Événement (Optionnel)')}
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={countdownLabel}
                onChange={(e) => setCountdownLabel(e.target.value)}
                placeholder={t(
                  'Ex: Início do Surto / Eclipse / Chegada da Frota',
                  'e.g. Outbreak Start / Eclipse / Fleet Arrival',
                  'Ex. : Début de l’Épidémie / Éclipse / Arrivée de la Flotte',
                )}
                className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none focus:border-[var(--accent)]"
              />
              <input
                type="number"
                min={0}
                max={999}
                value={countdownDays}
                onChange={(e) => setCountdownDays(Number(e.target.value))}
                title={t('Dias restantes', 'Days remaining', 'Jours restants')}
                className="font-mono-tech w-20 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-2 text-center text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
              />
            </div>
            <p className="mt-1.5 text-[10px] text-[var(--text-muted)]">
              {t('Deixe em branco para ocultar a contagem regressiva.', 'Leave blank to hide countdown.', 'Laissez vide pour masquer le compte à rebours.')}
            </p>
          </div>
          </div>
        )}

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-canvas)]/50 px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            {activeTab === 'calendar'
              ? t('Fechar', 'Close', 'Fermer')
              : t('Cancelar', 'Cancel', 'Annuler')}
          </button>
          {activeTab === 'clock' ? (
            <button
              type="button"
              onClick={handleApply}
              className="rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[#111] shadow transition hover:brightness-110"
            >
              {t('Salvar Relógio & Clima', 'Save Clock & Weather', 'Enregistrer Horloge & Météo')}
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
