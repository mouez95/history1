import { ArrowLeft, ArrowRight, Check, Languages, Monitor, Moon, Settings, Sun } from 'lucide-react';
import { copy, type Lang } from '../utils/i18n';

export type ThemeMode = 'light' | 'dark';

interface SettingsPageProps {
  lang: Lang;
  onChangeLang: (lang: Lang) => void;
  theme: ThemeMode;
  onChangeTheme: (theme: ThemeMode) => void;
  onBackToMain: () => void;
}

export function SettingsPage({
  lang,
  onChangeLang,
  theme,
  onChangeTheme,
  onBackToMain,
}: SettingsPageProps) {
  const t = copy[lang];

  return (
    <section className="space-y-7">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 max-w-3xl">
          <div className="w-11 h-11 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/70 flex items-center justify-center text-emerald-700 dark:text-emerald-400 shrink-0">
            <Settings className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-zinc-100 [text-wrap:balance]">
              {t.settingsPageTitle}
            </h1>
            <p className="text-sm text-slate-600 dark:text-zinc-400 mt-1 leading-relaxed">
              {t.settingsPageSubtitle}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onBackToMain}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-zinc-200 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 hover:bg-slate-50 dark:hover:bg-zinc-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          {lang === 'ar' ? (
            <ArrowRight className="w-3.5 h-3.5" />
          ) : (
            <ArrowLeft className="w-3.5 h-3.5" />
          )}
          <span>{t.backToDashboard}</span>
        </button>
      </div>

      {/* 2 Settings Cards: Language (Arabic/French) + Screen Theme (White/Black) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* 1. Language Card */}
        <div className="bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl p-5 sm:p-6 space-y-5">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 flex items-center justify-center text-emerald-700 dark:text-emerald-400 shrink-0">
              <Languages className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-zinc-100">
                {t.settingsLangTitle}
              </h2>
              <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1 leading-relaxed">
                {t.settingsLangDesc}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => onChangeLang('ar')}
              className={`p-4 rounded-xl border text-start transition-colors flex items-center justify-between gap-3 ${
                lang === 'ar'
                  ? 'bg-emerald-700 text-white border-emerald-700'
                  : 'bg-slate-50 dark:bg-zinc-900 text-slate-900 dark:text-zinc-100 border-slate-200 dark:border-zinc-800 hover:bg-slate-100 dark:hover:bg-zinc-800'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 ${
                    lang === 'ar'
                      ? 'bg-emerald-800 text-white'
                      : 'bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-700 text-slate-800 dark:text-zinc-200'
                  }`}
                >
                  ع
                </span>
                <div className="min-w-0">
                  <div className="text-sm font-bold truncate">{t.langArabic}</div>
                  {lang === 'ar' && (
                    <div className="text-[11px] text-emerald-100">{t.activeLabel}</div>
                  )}
                </div>
              </div>
              {lang === 'ar' && <Check className="w-4 h-4 shrink-0 text-white" />}
            </button>

            <button
              type="button"
              onClick={() => onChangeLang('fr')}
              className={`p-4 rounded-xl border text-start transition-colors flex items-center justify-between gap-3 ${
                lang === 'fr'
                  ? 'bg-emerald-700 text-white border-emerald-700'
                  : 'bg-slate-50 dark:bg-zinc-900 text-slate-900 dark:text-zinc-100 border-slate-200 dark:border-zinc-800 hover:bg-slate-100 dark:hover:bg-zinc-800'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className={`w-8 h-8 rounded-lg flex items-center justify-center font-mono text-xs font-bold shrink-0 ${
                    lang === 'fr'
                      ? 'bg-emerald-800 text-white'
                      : 'bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-700 text-slate-800 dark:text-zinc-200'
                  }`}
                >
                  FR
                </span>
                <div className="min-w-0">
                  <div className="text-sm font-bold truncate">{t.langFrench}</div>
                  {lang === 'fr' && (
                    <div className="text-[11px] text-emerald-100">{t.activeLabel}</div>
                  )}
                </div>
              </div>
              {lang === 'fr' && <Check className="w-4 h-4 shrink-0 text-white" />}
            </button>
          </div>
        </div>

        {/* 2. Screen & App Page Color (White vs Black) Card */}
        <div className="bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl p-5 sm:p-6 space-y-5">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 flex items-center justify-center text-emerald-700 dark:text-emerald-400 shrink-0">
              <Monitor className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-zinc-100">
                {t.settingsThemeTitle}
              </h2>
              <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1 leading-relaxed">
                {t.settingsThemeDesc}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* White Page Option */}
            <button
              type="button"
              onClick={() => onChangeTheme('light')}
              className={`p-4 rounded-xl border text-start transition-colors flex flex-col gap-3 ${
                theme === 'light'
                  ? 'bg-emerald-700 text-white border-emerald-700'
                  : 'bg-slate-50 dark:bg-zinc-900 text-slate-900 dark:text-zinc-100 border-slate-200 dark:border-zinc-800 hover:bg-slate-100 dark:hover:bg-zinc-800'
              }`}
            >
              <div className="w-full h-12 rounded-lg bg-white border border-slate-200 p-2 flex flex-col justify-between">
                <div className="h-1.5 w-12 rounded bg-slate-800" />
                <div className="flex gap-1.5">
                  <div className="h-2 w-8 rounded bg-emerald-600" />
                  <div className="h-2 flex-1 rounded bg-slate-200" />
                </div>
              </div>
              <div className="flex items-center justify-between gap-2 w-full">
                <div className="flex items-center gap-2 min-w-0">
                  <Sun className="w-4 h-4 shrink-0" />
                  <span className="text-sm font-bold truncate">{t.themeLight}</span>
                </div>
                {theme === 'light' && <Check className="w-4 h-4 shrink-0" />}
              </div>
            </button>

            {/* Black Page Option */}
            <button
              type="button"
              onClick={() => onChangeTheme('dark')}
              className={`p-4 rounded-xl border text-start transition-colors flex flex-col gap-3 ${
                theme === 'dark'
                  ? 'bg-emerald-700 text-white border-emerald-700'
                  : 'bg-slate-50 dark:bg-zinc-900 text-slate-900 dark:text-zinc-100 border-slate-200 dark:border-zinc-800 hover:bg-slate-100 dark:hover:bg-zinc-800'
              }`}
            >
              <div className="w-full h-12 rounded-lg bg-black border border-zinc-700 p-2 flex flex-col justify-between">
                <div className="h-1.5 w-12 rounded bg-zinc-200" />
                <div className="flex gap-1.5">
                  <div className="h-2 w-8 rounded bg-emerald-500" />
                  <div className="h-2 flex-1 rounded bg-zinc-800" />
                </div>
              </div>
              <div className="flex items-center justify-between gap-2 w-full">
                <div className="flex items-center gap-2 min-w-0">
                  <Moon className="w-4 h-4 shrink-0" />
                  <span className="text-sm font-bold truncate">{t.themeDark}</span>
                </div>
                {theme === 'dark' && <Check className="w-4 h-4 shrink-0" />}
              </div>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
