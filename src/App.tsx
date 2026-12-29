import React, { useEffect, useState } from 'react';
import {
  Calculator,
  Landmark,
  Lock,
  MessageCircle,
  MessageSquareText,
  Moon,
  ShieldPlus,
  Sun,
} from 'lucide-react';
import { buildWhatsAppUrl, FIRM_INFO } from './config/firmConfig';
import {
  applyThemeToDocument,
  persistTheme,
  readInitialClientTheme,
  ThemeMode,
  toggleThemeMode,
} from './utils/theme';
import { DeadlineCalculator } from './components/DeadlineCalculator';
import { FiscalFinancialCalculator } from './components/FiscalFinancialCalculator';
import { LegalAIConsultant } from './components/LegalAIConsultant';
import { LegalNoticeModal } from './components/LegalNoticeModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PrivateRadarPanel } from './components/PrivateRadarPanel';
import { PWAInstallButton } from './components/PWAInstallButton';
import { RegionalOfficesSection } from './components/RegionalOfficesSection';
import { SanitaryDefenseModule } from './components/SanitaryDefenseModule';

type ModuleTab = 'plazos' | 'sanitaria' | 'calculadoras' | 'consultor';

const NAV_ITEMS: Array<{
  id: ModuleTab;
  label: string;
  mobileLabel: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: 'plazos', label: 'Plazos Fatales', mobileLabel: 'Plazos', icon: Calculator },
  {
    id: 'sanitaria',
    label: 'Defensa Sanitaria',
    mobileLabel: 'Sanitaria',
    icon: ShieldPlus,
  },
  {
    id: 'calculadoras',
    label: 'Calculadoras Fiscales y Financieras',
    mobileLabel: 'Calculadoras',
    icon: Landmark,
  },
  { id: 'consultor', label: 'Consultor IA', mobileLabel: 'Asesor IA', icon: MessageSquareText },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<ModuleTab>('plazos');
  const [radarOpen, setRadarOpen] = useState(false);
  const [legalModal, setLegalModal] = useState<'privacy' | 'disclaimer' | null>(null);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [logoImgFailed, setLogoImgFailed] = useState(false);
  const [theme, setTheme] = useState<ThemeMode>(() => readInitialClientTheme());

  useEffect(() => {
    applyThemeToDocument(theme);
  }, [theme]);

  const handleToggleTheme = () => {
    setTheme((prev) => {
      const next = toggleThemeMode(prev);
      persistTheme(next);
      return next;
    });
  };

  const isDark = theme === 'dark';

  const generalWhatsappUrl = buildWhatsAppUrl(
    'Hola, solicito asesoría jurídica confidencial con el despacho LG Consultoría Jurídica & Administrativa (Derecho Fiscal, Mercantil y Defensa Sanitaria).'
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F4EF] text-[#111827] dark:bg-[#090E19] dark:text-[#F3F0E8] pb-[74px] lg:pb-0 transition-colors duration-200">
      {/* Top Bar Contract: estrictamente 3 zonas con gap-8, 1 fila limpia */}
      <header className="sticky top-0 z-30 h-14 sm:h-[68px] bg-[#0B1220]/96 dark:bg-[#070B14]/96 backdrop-blur-md border-b border-white/[0.08]">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-10 flex items-center justify-between gap-3 sm:gap-8">
          {/* Zona 1: Logotipo oficial del despacho */}
          <a
            href="#inicio"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('plazos');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            aria-label={FIRM_INFO.brandName}
            className="flex items-center shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C5A059] rounded"
          >
            {!logoImgFailed ? (
              <img
                src={FIRM_INFO.logoUrl}
                alt={FIRM_INFO.brandName}
                referrerPolicy="no-referrer"
                onError={() => setLogoImgFailed(true)}
                className="h-8 sm:h-10 w-auto max-w-[195px] sm:max-w-[260px] object-contain"
              />
            ) : (
              <span className="font-serif text-base sm:text-lg font-semibold tracking-tight text-white whitespace-nowrap">
                {FIRM_INFO.brandName}
              </span>
            )}
          </a>

          {/* Zona 2: 4 enlaces de navegación concisos de una sola línea */}
          <nav
            aria-label="Navegación principal"
            className="hidden lg:flex items-center gap-7 text-[13.5px] font-medium tracking-[0.005em]"
          >
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`py-2 border-b-[1.5px] transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'border-[#C5A059] text-[#F7F5F0]'
                      : 'border-transparent text-slate-300/90 hover:text-white hover:border-slate-500/70'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zona 3: selector de tema + acción principal */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={handleToggleTheme}
              aria-pressed={isDark}
              aria-label={isDark ? 'Activar modo claro' : 'Activar modo oscuro'}
              title={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
              data-testid="theme-toggle-btn"
              className="inline-flex items-center justify-center w-10 h-10 rounded-md border border-white/15 bg-white/[0.04] text-slate-200 hover:bg-white/[0.1] hover:border-[#C5A059]/60 hover:text-white transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C5A059] shrink-0"
            >
              {isDark ? (
                <Sun className="w-[17px] h-[17px] text-[#D8B978]" aria-hidden="true" />
              ) : (
                <Moon className="w-[17px] h-[17px] text-[#D8B978]" aria-hidden="true" />
              )}
            </button>

            <a
              href={generalWhatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 min-h-[40px] px-3.5 sm:px-4 py-2 rounded-md bg-[#C5A059] text-[#0B1220] text-[13px] font-semibold tracking-[0.005em] hover:bg-[#D5B26B] transition-colors whitespace-nowrap shrink-0"
            >
              <MessageCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">Asesoría WhatsApp</span>
              <span className="sm:hidden">WhatsApp</span>
            </a>
          </div>
        </div>
      </header>

      {/* Compact Executive Hero con fotografía arquitectónica y scrim medido */}
      <section
        id="inicio"
        className="relative bg-[#0B1220] text-[#F7F5F0] border-b border-white/[0.08] overflow-hidden"
      >
        {!heroImgFailed && (
          <img
            src={FIRM_INFO.heroImage}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            onError={() => setHeroImgFailed(true)}
            className="absolute inset-0 w-full h-full object-cover opacity-30"
          />
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#090E19]/96 via-[#0B1220]/86 to-[#0B1220]/70"
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-10 sm:py-14">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
            <div className="max-w-3xl space-y-4">
              <div className="flex items-center gap-3 text-[12.5px] font-medium text-[#D8B978] tracking-[0.02em]">
                <span aria-hidden="true" className="hidden sm:block w-7 h-px bg-[#C5A059]/75 shrink-0" />
                <p>
                  Villahermosa, Tabasco · Cancún, Quintana Roo · Derecho Fiscal, Administrativo, Mercantil y Defensa Sanitaria
                </p>
              </div>
              <h1 className="font-serif text-[clamp(2rem,3.8vw,3.15rem)] font-medium text-white leading-[1.12] tracking-[-0.018em]">
                Defensa fiscal y corporativa con precisión en cada plazo fatal
              </h1>
              <p className="text-[15px] text-slate-300/95 leading-[1.68] max-w-2xl">
                Herramientas públicas 100% anónimas y sin registro para empresarios y sector salud del Sureste: calcula vencimientos ante SAT, IMSS, Finanzas Tabasco, SATQ, COFEPRIS y Juzgados Mercantiles, evalúa riesgos y multas sanitarias y proyecta impuestos, recargos e intereses moratorios.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <PWAInstallButton />
            </div>
          </div>
        </div>
      </section>

      {/* Main Workspace */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-10 py-10 sm:py-14 space-y-16">
        {activeTab === 'plazos' && <DeadlineCalculator />}
        {activeTab === 'sanitaria' && (
          <SanitaryDefenseModule onNavigateToDeadlines={() => setActiveTab('plazos')} />
        )}
        {activeTab === 'calculadoras' && <FiscalFinancialCalculator />}
        {activeTab === 'consultor' && <LegalAIConsultant />}

        <RegionalOfficesSection />
      </main>

      {/* Footer sobrio con Aviso de Privacidad, Deslinde Legal y candado discreto del Panel Privado */}
      <footer className="bg-[#EFECE4]/70 border-t border-[#E4DFD4] dark:bg-[#070B14] dark:border-slate-800/90 mt-16 transition-colors duration-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-10 space-y-6">
          <div className="text-[13px] text-slate-600 dark:text-slate-400 leading-[1.65] max-w-4xl">
            <strong className="font-semibold text-[#111827] dark:text-slate-200">
              Deslinde de Responsabilidad Legal:
            </strong>{' '}
            Los cálculos de plazos hábiles, resultados del módulo de Defensa Sanitaria (autodiagnóstico y multas en UMAs), estimaciones fiscales y financieras y orientaciones automatizadas de esta plataforma son estrictamente orientativos y no sustituyen la determinación contable ni la revisión formal del expediente por un abogado especialista.
          </div>

          <div className="pt-5 border-t border-[#DFD9CC] dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-[13px] text-slate-600 dark:text-slate-400">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <span className="font-serif font-semibold text-slate-800 dark:text-slate-100">
                {FIRM_INFO.fullTitle}
              </span>
              <span aria-hidden="true">·</span>
              <span>Villahermosa y Cancún</span>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => setLegalModal('privacy')}
                className="underline decoration-slate-300 dark:decoration-slate-600 hover:text-slate-900 dark:hover:text-white transition-colors"
              >
                Aviso de Privacidad
              </button>
              <button
                type="button"
                onClick={() => setLegalModal('disclaimer')}
                className="underline decoration-slate-300 dark:decoration-slate-600 hover:text-slate-900 dark:hover:text-white transition-colors"
              >
                Deslinde Legal Completo
              </button>
            </div>

            <div className="flex items-center gap-3">
              <span>© {new Date().getFullYear()} {FIRM_INFO.brandName}</span>
              <button
                type="button"
                onClick={() => setRadarOpen(true)}
                aria-label="Acceso privado del despacho (Radar Fiscal)"
                title="Panel Privado del Despacho"
                className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-slate-400 hover:text-[#0F172A] dark:hover:text-[#D9BA78] hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <Lock className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </footer>

      {/* Navegación móvil fija en zona de pulgar (58px + 56px header = 114px <= 15% cap) */}
      <nav
        aria-label="Navegación móvil"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-[60px] bg-[#FAF8F4]/96 dark:bg-[#0B1220]/96 backdrop-blur-md border-t border-[#E4DFD4] dark:border-slate-800 grid grid-cols-4 items-center px-1"
      >
        {NAV_ITEMS.map((item) => {
          const active = activeTab === item.id;
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveTab(item.id);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              aria-label={item.label}
              aria-current={active ? 'page' : undefined}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors ${
                active
                  ? 'text-[#0F172A] dark:text-white font-semibold'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon
                className={`w-5 h-5 ${
                  active
                    ? 'text-[#9A7A3A] dark:text-[#D9BA78]'
                    : 'text-slate-400 dark:text-slate-500'
                }`}
              />
              <span className="text-[10px] tracking-tight whitespace-nowrap">
                {item.mobileLabel}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Indicador Offline PWA */}
      <OfflineIndicator />

      {/* Modales privados y legales */}
      <PrivateRadarPanel isOpen={radarOpen} onClose={() => setRadarOpen(false)} />
      <LegalNoticeModal mode={legalModal} onClose={() => setLegalModal(null)} />
    </div>
  );
}
