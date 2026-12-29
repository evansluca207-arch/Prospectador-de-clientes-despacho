import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Compass,
  Copy,
  ExternalLink,
  Globe,
  Loader2,
  MapPin,
  MessageSquare,
  Navigation,
  Send,
  Trash2,
} from 'lucide-react';
import {
  MapsPlace,
  searchLegalMapsWithGemini,
  sendLegalChatWithGemini,
  WebSource,
} from '../services/geminiClient';
import {
  CHAT_FONT_SIZE_OPTIONS,
  CHAT_FONT_SIZE_STORAGE_KEY,
  ChatFontSizeKey,
  markdownToPlainText,
} from '../utils/legalMarkdown';
import { LegalMarkdown } from './LegalMarkdown';

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  sources?: WebSource[];
}

interface MapsResult {
  text: string;
  places: MapsPlace[];
  plaza: string;
}

const WELCOME_MESSAGE: ChatMessage = {
  id: 'welcome-msg',
  role: 'model',
  text: 'Bienvenido al Consultor de Orientación Jurídica Preliminar de LG Consultoría Jurídica & Administrativa. Puedo orientarte sobre plazos ante el SAT, IMSS/INFONAVIT, Secretaría de Finanzas de Tabasco, SATQ, Defensa Sanitaria (COFEPRIS, clausuras, avisos, licencias y multas sanitarias) y juicios mercantiles. ¿Qué situación legal deseas analizar?',
};

const STARTER_PROMPTS = [
  '¿Qué trámites COFEPRIS necesito para una clínica de medicina estética y su publicidad?',
  'Me inmovilizaron cuentas bancarias por un crédito fiscal del SAT, ¿qué defensa procede?',
  'COFEPRIS levantó un acta de verificación o clausura sanitaria, ¿qué plazo y defensa aplican?',
  'Criterios vigentes 2026 sobre Buzón Tributario y notificación por estrados en México',
];

const MAPS_PRESETS = [
  'Oficinas de Administración Desconcentrada del SAT',
  'Sala Regional del Tribunal Federal de Justicia Administrativa (TFJA)',
  'Juzgados Mercantiles y Civiles',
  'Subdelegación del IMSS y oficinas de cobranza',
  'Oficinas recaudadoras de Secretaría de Finanzas / SATQ',
];

function readStoredFontSize(): ChatFontSizeKey {
  try {
    const saved = localStorage.getItem(CHAT_FONT_SIZE_STORAGE_KEY);
    if (saved === 'normal' || saved === 'comfortable' || saved === 'large') {
      return saved;
    }
  } catch {
    // Ignore storage errors
  }
  return 'comfortable';
}

export const LegalAIConsultant: React.FC = () => {
  const [subTab, setSubTab] = useState<'chat' | 'maps'>('chat');

  // Chat state (multi-turn history)
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME_MESSAGE]);
  const [chatInput, setChatInput] = useState('');
  const [useSearch, setUseSearch] = useState(true);
  const [fastMode, setFastMode] = useState(false);
  const [fontSize, setFontSize] = useState<ChatFontSizeKey>(readStoredFontSize);
  const [copiedMsgId, setCopiedMsgId] = useState<string | null>(null);
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const threadEndRef = useRef<HTMLDivElement | null>(null);

  const activeFontOption =
    CHAT_FONT_SIZE_OPTIONS.find((opt) => opt.key === fontSize) ??
    CHAT_FONT_SIZE_OPTIONS[1];

  const handleFontSizeChange = (nextSize: ChatFontSizeKey) => {
    setFontSize(nextSize);
    try {
      localStorage.setItem(CHAT_FONT_SIZE_STORAGE_KEY, nextSize);
    } catch {
      // Ignore storage quota issues
    }
  };

  const handleCopyAdvisorMessage = async (msg: ChatMessage) => {
    try {
      await navigator.clipboard.writeText(markdownToPlainText(msg.text));
      setCopiedMsgId(msg.id);
      setTimeout(() => {
        setCopiedMsgId((curr) => (curr === msg.id ? null : curr));
      }, 2000);
    } catch {
      // Ignore clipboard permission denial
    }
  };

  // Maps Grounding state
  const [mapsPlaza, setMapsPlaza] = useState<'villahermosa' | 'cancun'>('villahermosa');
  const [mapsQuery, setMapsQuery] = useState('Oficinas de Administración Desconcentrada del SAT');
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [geoMessage, setGeoMessage] = useState<string>('');
  const [mapsLoading, setMapsLoading] = useState(false);
  const [mapsError, setMapsError] = useState<string | null>(null);
  const [mapsResult, setMapsResult] = useState<MapsResult | null>(null);

  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages, chatLoading]);

  const sendChatMessage = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || chatLoading) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setChatInput('');
    setChatError(null);
    setChatLoading(true);

    try {
      const apiMessages = nextHistory
        .filter((m) => m.id !== 'welcome-msg')
        .map((m) => ({ role: m.role, text: m.text }));

      const data = await sendLegalChatWithGemini({
        messages: apiMessages,
        useSearch: fastMode ? false : useSearch,
        mode: fastMode ? 'fast' : 'standard',
      });

      const modelMsg: ChatMessage = {
        id: `model-${Date.now()}`,
        role: 'model',
        text: data.text || 'Sin respuesta disponible.',
        sources: data.sources ?? [],
      };
      setMessages((prev) => [...prev, modelMsg]);
    } catch (err) {
      setChatError(
        err instanceof Error ? err.message : 'Error de comunicación con el asistente.'
      );
    } finally {
      setChatLoading(false);
    }
  };

  const handleRequestLocation = () => {
    if (!('geolocation' in navigator)) {
      setGeoMessage('Tu navegador no admite geolocalización.');
      return;
    }
    setGeoMessage('Obteniendo ubicación...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setGeoMessage('Ubicación GPS activa para búsquedas cercanas.');
      },
      () => {
        setGeoMessage('No se autorizó ubicación; se usará el centro de la plaza seleccionada.');
      },
      { timeout: 6000 }
    );
  };

  const handleMapsSearch = async (queryOverride?: string) => {
    const q = (queryOverride ?? mapsQuery).trim();
    if (q.length < 3 || mapsLoading) return;
    if (queryOverride) setMapsQuery(queryOverride);

    setMapsLoading(true);
    setMapsError(null);
    try {
      const data = await searchLegalMapsWithGemini({
        query: q,
        plaza: mapsPlaza,
        lat: userCoords?.lat,
        lng: userCoords?.lng,
      });
      setMapsResult({
        text: data.text,
        places: data.places ?? [],
        plaza: data.plaza,
      });
    } catch (err) {
      setMapsError(
        err instanceof Error ? err.message : 'Error al ubicar sedes en Google Maps.'
      );
    } finally {
      setMapsLoading(false);
    }
  };

  return (
    <section aria-labelledby="ai-consultant-heading" className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#9A7A3A] dark:text-[#D9BA78]">
            04. Orientación Preliminar y Sedes · Google Search &amp; Google Maps
          </p>
          <h2
            id="ai-consultant-heading"
            className="mt-1 font-serif text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-slate-100 tracking-tight"
          >
            Consultor Jurídico IA y Directorio de Autoridades
          </h2>
        </div>

        {/* Control segmentado entre Chat y Localizador de Sedes */}
        <div
          role="tablist"
          aria-label="Herramientas de orientación IA"
          className="grid grid-cols-2 sm:inline-flex w-full sm:w-auto p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
        >
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'chat'}
            onClick={() => setSubTab('chat')}
            className={`inline-flex items-center justify-center gap-1.5 sm:gap-2 min-h-[40px] px-2.5 sm:px-4 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
              subTab === 'chat'
                ? 'bg-[#0F172A] dark:bg-[#1E293B] text-white dark:ring-1 dark:ring-[#C5A059]/50'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Consultor Legal</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'maps'}
            onClick={() => setSubTab('maps')}
            className={`inline-flex items-center justify-center gap-1.5 sm:gap-2 min-h-[40px] px-2.5 sm:px-4 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
              subTab === 'maps'
                ? 'bg-[#0F172A] dark:bg-[#1E293B] text-white dark:ring-1 dark:ring-[#C5A059]/50'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Sedes y Maps</span>
          </button>
        </div>
      </div>

      {subTab === 'chat' ? (
        <div className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col">
          {/* Barra superior de configuración de búsqueda y tamaño de letra */}
          <div className="px-4 sm:px-5 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/80 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
              <label className="inline-flex items-center gap-2 text-slate-700 dark:text-slate-200 font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={useSearch && !fastMode}
                  onChange={(e) => {
                    setUseSearch(e.target.checked);
                    if (e.target.checked) setFastMode(false);
                  }}
                  className="rounded border-slate-300 dark:border-slate-600 text-[#0F172A] focus:ring-[#C5A059]"
                />
                <Globe className="w-3.5 h-3.5 text-[#9A7A3A] dark:text-[#D9BA78]" aria-hidden="true" />
                <span>Respaldar con Google Search (DOF / SAT vigente)</span>
              </label>

              <label className="inline-flex items-center gap-2 text-slate-600 dark:text-slate-400 cursor-pointer">
                <input
                  type="checkbox"
                  checked={fastMode}
                  onChange={(e) => {
                    setFastMode(e.target.checked);
                    if (e.target.checked) setUseSearch(false);
                  }}
                  className="rounded border-slate-300 dark:border-slate-600 text-[#0F172A] focus:ring-[#C5A059]"
                />
                <span>Modo respuesta rápida</span>
              </label>
            </div>

            <div className="flex items-center gap-2.5 ml-auto">
              {/* Control compacto de tamaño de letra (A- / A / A+) */}
              <div
                role="group"
                aria-label="Tamaño de letra de las respuestas"
                data-testid="chat-font-size-controls"
                className="inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1220] p-0.5"
              >
                {CHAT_FONT_SIZE_OPTIONS.map((opt) => {
                  const isActive = fontSize === opt.key;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => handleFontSizeChange(opt.key)}
                      aria-pressed={isActive}
                      aria-label={`Tamaño de letra ${opt.description}`}
                      title={opt.description}
                      data-testid={`font-size-${opt.key}`}
                      className={`min-h-[30px] min-w-[32px] px-2 rounded-md text-xs font-semibold transition-colors ${
                        isActive
                          ? 'bg-[#0F172A] dark:bg-[#C5A059] text-white dark:text-[#0F172A]'
                          : 'text-slate-600 dark:text-slate-300 hover:text-[#0F172A] dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              {messages.length > 1 && (
                <button
                  type="button"
                  onClick={() => {
                    setMessages([WELCOME_MESSAGE]);
                    setChatError(null);
                  }}
                  className="inline-flex items-center gap-1.5 min-h-[32px] px-2.5 rounded-md text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Limpiar hilo</span>
                </button>
              )}
            </div>
          </div>

          {/* Hilo desplazable de conversación */}
          <div
            data-testid="chat-thread"
            className="p-4 sm:p-6 space-y-5 min-h-[360px] max-h-[540px] overflow-y-auto bg-slate-50/50 dark:bg-[#0B1220]/70"
          >
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {msg.role === 'user' ? (
                  <div
                    className={`max-w-[90%] sm:max-w-[78%] rounded-xl px-4 py-3.5 bg-[#0F172A] dark:bg-[#1E293B] border border-transparent dark:border-slate-700 text-white shadow-xs ${activeFontOption.bodyClass}`}
                  >
                    <p className="text-[11px] font-medium mb-1.5 text-slate-300">
                      Tu consulta
                    </p>
                    <div className="whitespace-pre-line">{msg.text}</div>
                  </div>
                ) : (
                  <article
                    data-testid="advisor-message-bubble"
                    className="w-full sm:max-w-[88%] rounded-xl rounded-l-md bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 border-l-4 border-l-[#C5A059] px-5 py-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
                  >
                    <div className="flex items-center justify-between gap-2 pb-2.5 mb-3 border-b border-slate-100 dark:border-slate-800">
                      <p className="text-[11px] font-semibold tracking-wide text-[#9A7A3A] dark:text-[#D9BA78]">
                        Dictamen Preliminar · LG Consultoría Jurídica &amp; Administrativa
                      </p>
                    </div>

                    <LegalMarkdown content={msg.text} fontSize={fontSize} />

                    {msg.sources && msg.sources.length > 0 && (
                      <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
                        <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                          Fuentes verificadas (Google Search):
                        </p>
                        <ul className="space-y-1">
                          {msg.sources.slice(0, 4).map((src) => (
                            <li key={src.uri}>
                              <a
                                href={src.uri}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 text-xs text-[#0F172A] dark:text-slate-100 underline decoration-[#C5A059] hover:text-[#9A7A3A] dark:hover:text-[#D9BA78]"
                              >
                                <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                                <span className="truncate max-w-xs sm:max-w-md">{src.title}</span>
                              </a>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Pie discreto con botón Copiar respuesta */}
                    <div className="mt-4 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end">
                      <button
                        type="button"
                        onClick={() => void handleCopyAdvisorMessage(msg)}
                        aria-label="Copiar respuesta del asesor"
                        className="inline-flex items-center gap-1.5 min-h-[32px] px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/80 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-[#0F172A] dark:hover:text-white transition-colors"
                      >
                        {copiedMsgId === msg.id ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
                            <span className="text-emerald-700 dark:text-emerald-400">Copiado</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5 text-[#9A7A3A] dark:text-[#D9BA78]" aria-hidden="true" />
                            <span>Copiar respuesta</span>
                          </>
                        )}
                      </button>
                    </div>
                  </article>
                )}
              </div>
            ))}

            {chatLoading && (
              <div className="flex justify-start">
                <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 px-4 py-3 text-xs text-slate-600 dark:text-slate-300 inline-flex items-center gap-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#9A7A3A] dark:text-[#D9BA78]" aria-hidden="true" />
                  <span>Analizando fundamento legal y criterios vigentes...</span>
                </div>
              </div>
            )}

            {chatError && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-xs text-red-700 dark:text-red-300"
              >
                {chatError}
              </div>
            )}
            <div ref={threadEndRef} />
          </div>

          {/* Consultas rápidas sugeridas */}
          {messages.length <= 1 && (
            <div className="px-5 py-3 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/60">
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-2">
                Consultas frecuentes para iniciar:
              </p>
              <div className="flex flex-wrap gap-2">
                {STARTER_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void sendChatMessage(prompt)}
                    className="text-left text-xs px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1220] text-slate-700 dark:text-slate-200 hover:border-[#C5A059] hover:text-slate-900 dark:hover:text-white transition-colors"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Formulario de envío */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendChatMessage(chatInput);
            }}
            className="p-4 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] flex items-center gap-3"
          >
            <label htmlFor="legal-chat-input" className="sr-only">
              Escribe tu consulta fiscal, mercantil o de defensa sanitaria
            </label>
            <input
              id="legal-chat-input"
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Escribe tu duda sobre plazos, SAT, IMSS, COFEPRIS o defensa sanitaria..."
              className="flex-1 min-h-[46px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1220] px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-[#0F172A] dark:focus:border-[#C5A059] focus:outline-none focus:ring-2 focus:ring-[#C5A059]/40"
            />
            <button
              type="submit"
              disabled={chatLoading || chatInput.trim().length === 0}
              className="inline-flex items-center justify-center gap-2 min-h-[46px] px-5 py-2.5 rounded-lg bg-[#0F172A] dark:bg-[#C5A059] text-white dark:text-[#0F172A] text-sm font-semibold hover:bg-slate-800 dark:hover:bg-[#D5B26B] transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <Send className="w-4 h-4 text-[#C5A059] dark:text-[#0F172A]" aria-hidden="true" />
              <span className="hidden sm:inline">Consultar</span>
            </button>
          </form>
        </div>
      ) : (
        /* Sub-vista B: Localizador de Autoridades y Tribunales con Google Maps Grounding */
        <div className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-100 dark:border-slate-800">
            <div className="space-y-1">
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Ubicación en tiempo real de Autoridades Fiscales y Tribunales (Google Maps)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Encuentra direcciones actualizadas, referencias y enlaces directos a Google Maps en Villahermosa y Cancún.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div
                role="group"
                aria-label="Seleccionar plaza para Google Maps"
                className="inline-flex p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
              >
                <button
                  type="button"
                  onClick={() => setMapsPlaza('villahermosa')}
                  aria-pressed={mapsPlaza === 'villahermosa'}
                  className={`min-h-[38px] px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                    mapsPlaza === 'villahermosa'
                      ? 'bg-[#0F172A] dark:bg-[#C5A059] text-white dark:text-[#0F172A]'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Villahermosa
                </button>
                <button
                  type="button"
                  onClick={() => setMapsPlaza('cancun')}
                  aria-pressed={mapsPlaza === 'cancun'}
                  className={`min-h-[38px] px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                    mapsPlaza === 'cancun'
                      ? 'bg-[#0F172A] dark:bg-[#C5A059] text-white dark:text-[#0F172A]'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Cancún
                </button>
              </div>

              <button
                type="button"
                onClick={handleRequestLocation}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 whitespace-nowrap"
              >
                <Navigation className="w-3.5 h-3.5 text-[#9A7A3A] dark:text-[#D9BA78]" aria-hidden="true" />
                Usar mi ubicación
              </button>
            </div>
          </div>

          {geoMessage && <p className="text-xs text-slate-600 dark:text-slate-300">{geoMessage}</p>}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleMapsSearch();
            }}
            className="flex flex-col sm:flex-row gap-3"
          >
            <label htmlFor="maps-query-input" className="sr-only">
              Buscar sede judicial o autoridad fiscal
            </label>
            <input
              id="maps-query-input"
              type="text"
              value={mapsQuery}
              onChange={(e) => setMapsQuery(e.target.value)}
              placeholder="Ej. Oficinas del SAT, Sala Regional TFJA, Juzgados Mercantiles..."
              className="flex-1 min-h-[46px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1220] px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-[#0F172A] dark:focus:border-[#C5A059] focus:outline-none focus:ring-2 focus:ring-[#C5A059]/40"
            />
            <button
              type="submit"
              disabled={mapsLoading || mapsQuery.trim().length < 3}
              className="inline-flex items-center justify-center gap-2 min-h-[46px] px-5 py-2.5 rounded-lg bg-[#0F172A] dark:bg-[#C5A059] text-white dark:text-[#0F172A] text-sm font-semibold hover:bg-slate-800 dark:hover:bg-[#D5B26B] transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              {mapsLoading ? (
                <Loader2 className="w-4 h-4 animate-spin text-[#C5A059] dark:text-[#0F172A]" aria-hidden="true" />
              ) : (
                <Compass className="w-4 h-4 text-[#C5A059] dark:text-[#0F172A]" aria-hidden="true" />
              )}
              <span>Buscar en Google Maps</span>
            </button>
          </form>

          <div className="flex flex-wrap gap-2">
            {MAPS_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => void handleMapsSearch(preset)}
                className="min-h-[36px] px-3 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-white transition-colors"
              >
                {preset}
              </button>
            ))}
          </div>

          {mapsError && (
            <div role="alert" className="rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 p-4 text-xs text-red-700 dark:text-red-300">
              {mapsError}
            </div>
          )}

          {mapsResult && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-2">
              <div className="lg:col-span-7 rounded-lg border border-slate-200 dark:border-slate-800 border-l-4 border-l-[#C5A059] bg-white dark:bg-[#0B1220] p-5 space-y-3">
                <p className="text-xs font-semibold text-[#9A7A3A] dark:text-[#D9BA78]">
                  Información de sedes en {mapsResult.plaza}
                </p>
                <LegalMarkdown content={mapsResult.text} fontSize={fontSize} />
              </div>

              <div className="lg:col-span-5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1220] p-5 space-y-3">
                <h4 className="text-xs font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                  <MapPin className="w-3.5 h-3.5 text-[#9A7A3A] dark:text-[#D9BA78]" aria-hidden="true" />
                  Enlaces verificados en Google Maps
                </h4>
                {mapsResult.places.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Consulta el detalle adjunto o refina el nombre de la autoridad para ver fichas directas de Google Maps.
                  </p>
                ) : (
                  <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                    {mapsResult.places.map((place) => (
                      <li key={place.uri} className="py-3 first:pt-0 last:pb-0 space-y-1.5">
                        <a
                          href={place.uri}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F172A] dark:text-slate-100 hover:text-[#9A7A3A] dark:hover:text-[#D9BA78] underline decoration-[#C5A059] underline-offset-2"
                        >
                          <span>{place.title}</span>
                          <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        </a>
                        {place.reviewSnippets.map((snippet, idx) => (
                          <p key={idx} className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                            “{snippet}”
                          </p>
                        ))}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
