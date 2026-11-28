import React, { useEffect, useRef, useState } from 'react';
import {
  Compass,
  ExternalLink,
  Globe,
  Loader2,
  MapPin,
  MessageSquare,
  Navigation,
  Send,
  Trash2,
} from 'lucide-react';

interface WebSource {
  title: string;
  uri: string;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  sources?: WebSource[];
}

interface MapsPlace {
  title: string;
  uri: string;
  reviewSnippets: string[];
}

interface MapsResult {
  text: string;
  places: MapsPlace[];
  plaza: string;
}

const WELCOME_MESSAGE: ChatMessage = {
  id: 'welcome-msg',
  role: 'model',
  text: 'Bienvenido al Consultor de Orientación Jurídica Preliminar de LG Consultoría Jurídica & Administrativa. Puedo orientarte sobre plazos ante el SAT, IMSS/INFONAVIT, Secretaría de Finanzas de Tabasco, SATQ, defensa contra Lista 69-B, inmovilización de cuentas bancarias y juicios mercantiles. ¿Qué situación legal deseas analizar?',
};

const STARTER_PROMPTS = [
  '¿Cómo acreditar materialidad ante una publicación como Presunto en Lista 69-B?',
  'Me inmovilizaron cuentas bancarias por un crédito fiscal del SAT, ¿qué defensa procede?',
  '¿Cuáles son las defensas clave en un Juicio Ejecutivo Mercantil por pagaré bancario?',
  'Criterios vigentes 2026 sobre Buzón Tributario y notificación por estrados en México',
];

const MAPS_PRESETS = [
  'Oficinas de Administración Desconcentrada del SAT',
  'Sala Regional del Tribunal Federal de Justicia Administrativa (TFJA)',
  'Juzgados Mercantiles y Civiles',
  'Subdelegación del IMSS y oficinas de cobranza',
  'Oficinas recaudadoras de Secretaría de Finanzas / SATQ',
];

export const LegalAIConsultant: React.FC = () => {
  const [subTab, setSubTab] = useState<'chat' | 'maps'>('chat');

  // Chat state (multi-turn history)
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME_MESSAGE]);
  const [chatInput, setChatInput] = useState('');
  const [useSearch, setUseSearch] = useState(true);
  const [fastMode, setFastMode] = useState(false);
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const threadEndRef = useRef<HTMLDivElement | null>(null);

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

      const res = await fetch('/api/gemini/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: apiMessages,
          useSearch: fastMode ? false : useSearch,
          mode: fastMode ? 'fast' : 'standard',
        }),
      });
      const data = (await res.json()) as {
        text?: string;
        sources?: WebSource[];
        error?: string;
      };
      if (!res.ok) {
        throw new Error(data.error || 'Error al obtener respuesta del consultor.');
      }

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
      const res = await fetch('/api/gemini/maps', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: q,
          plaza: mapsPlaza,
          lat: userCoords?.lat,
          lng: userCoords?.lng,
        }),
      });
      const data = (await res.json()) as MapsResult & { error?: string };
      if (!res.ok) {
        throw new Error(data.error || 'No fue posible consultar Google Maps.');
      }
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
          <p className="text-xs font-medium text-[#9A7A3A]">
            04. Orientación Preliminar y Sedes · Google Search &amp; Google Maps
          </p>
          <h2
            id="ai-consultant-heading"
            className="mt-1 font-serif text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight"
          >
            Consultor Jurídico IA y Directorio de Autoridades
          </h2>
        </div>

        {/* Control segmentado entre Chat y Localizador de Sedes */}
        <div
          role="tablist"
          aria-label="Herramientas de orientación IA"
          className="inline-flex p-1 rounded-lg bg-slate-100 border border-slate-200 self-start sm:self-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'chat'}
            onClick={() => setSubTab('chat')}
            className={`inline-flex items-center gap-2 min-h-[40px] px-4 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
              subTab === 'chat'
                ? 'bg-[#0F172A] text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
            Consultor Legal (Chat)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'maps'}
            onClick={() => setSubTab('maps')}
            className={`inline-flex items-center gap-2 min-h-[40px] px-4 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
              subTab === 'maps'
                ? 'bg-[#0F172A] text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
            Sedes y Tribunales (Maps)
          </button>
        </div>
      </div>

      {subTab === 'chat' ? (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
          {/* Barra superior de configuración de búsqueda */}
          <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-4 text-xs">
              <label className="inline-flex items-center gap-2 text-slate-700 font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={useSearch && !fastMode}
                  onChange={(e) => {
                    setUseSearch(e.target.checked);
                    if (e.target.checked) setFastMode(false);
                  }}
                  className="rounded border-slate-300 text-[#0F172A] focus:ring-[#C5A059]"
                />
                <Globe className="w-3.5 h-3.5 text-[#9A7A3A]" aria-hidden="true" />
                <span>Respaldar con Google Search (DOF / SAT vigente)</span>
              </label>

              <label className="inline-flex items-center gap-2 text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={fastMode}
                  onChange={(e) => {
                    setFastMode(e.target.checked);
                    if (e.target.checked) setUseSearch(false);
                  }}
                  className="rounded border-slate-300 text-[#0F172A] focus:ring-[#C5A059]"
                />
                <span>Modo respuesta rápida</span>
              </label>
            </div>

            {messages.length > 1 && (
              <button
                type="button"
                onClick={() => {
                  setMessages([WELCOME_MESSAGE]);
                  setChatError(null);
                }}
                className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-900"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                Limpiar hilo
              </button>
            )}
          </div>

          {/* Hilo desplazable de conversación */}
          <div
            data-testid="chat-thread"
            className="p-5 sm:p-6 space-y-5 min-h-[340px] max-h-[460px] overflow-y-auto bg-white"
          >
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[88%] sm:max-w-[78%] rounded-xl px-4 py-3.5 text-sm leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-[#0F172A] text-white'
                      : 'bg-slate-50 border border-slate-200 text-slate-800'
                  }`}
                >
                  <p className="text-[11px] font-medium mb-1 opacity-70">
                    {msg.role === 'user' ? 'Tu consulta' : 'Orientación Jurídica · LG Consultoría Jurídica & Administrativa'}
                  </p>
                  <div className="whitespace-pre-line">{msg.text}</div>

                  {msg.sources && msg.sources.length > 0 && (
                    <div className="mt-3 pt-2.5 border-t border-slate-200 space-y-1">
                      <p className="text-[11px] font-medium text-slate-500">
                        Fuentes verificadas (Google Search):
                      </p>
                      <ul className="space-y-1">
                        {msg.sources.slice(0, 4).map((src) => (
                          <li key={src.uri}>
                            <a
                              href={src.uri}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 text-xs text-[#0F172A] underline decoration-[#C5A059] hover:text-[#9A7A3A]"
                            >
                              <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                              <span className="truncate max-w-xs sm:max-w-md">{src.title}</span>
                            </a>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            ))}

            {chatLoading && (
              <div className="flex justify-start">
                <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600 inline-flex items-center gap-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#9A7A3A]" aria-hidden="true" />
                  <span>Analizando fundamento legal y criterios vigentes...</span>
                </div>
              </div>
            )}

            {chatError && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700"
              >
                {chatError}
              </div>
            )}
            <div ref={threadEndRef} />
          </div>

          {/* Consultas rápidas sugeridas */}
          {messages.length <= 1 && (
            <div className="px-5 py-3 border-t border-slate-100 bg-slate-50/50">
              <p className="text-[11px] font-medium text-slate-500 mb-2">
                Consultas frecuentes para iniciar:
              </p>
              <div className="flex flex-wrap gap-2">
                {STARTER_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void sendChatMessage(prompt)}
                    className="text-left text-xs px-3 py-2 rounded-lg border border-slate-200 bg-white text-slate-700 hover:border-[#C5A059] hover:text-slate-900 transition-colors"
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
            className="p-4 border-t border-slate-200 bg-white flex items-center gap-3"
          >
            <label htmlFor="legal-chat-input" className="sr-only">
              Escribe tu consulta fiscal, mercantil o bancaria
            </label>
            <input
              id="legal-chat-input"
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Escribe tu duda sobre plazos, SAT, IMSS, embargo bancario o 69-B..."
              className="flex-1 min-h-[46px] rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#C5A059]/40"
            />
            <button
              type="submit"
              disabled={chatLoading || chatInput.trim().length === 0}
              className="inline-flex items-center justify-center gap-2 min-h-[46px] px-5 py-2.5 rounded-lg bg-[#0F172A] text-white text-sm font-semibold hover:bg-slate-800 transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <Send className="w-4 h-4 text-[#C5A059]" aria-hidden="true" />
              <span className="hidden sm:inline">Consultar</span>
            </button>
          </form>
        </div>
      ) : (
        /* Sub-vista B: Localizador de Autoridades y Tribunales con Google Maps Grounding */
        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-100">
            <div className="space-y-1">
              <h3 className="text-base font-semibold text-slate-900">
                Ubicación en tiempo real de Autoridades Fiscales y Tribunales (Google Maps)
              </h3>
              <p className="text-xs text-slate-500">
                Encuentra direcciones actualizadas, referencias y enlaces directos a Google Maps en Villahermosa y Cancún.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div
                role="group"
                aria-label="Seleccionar plaza para Google Maps"
                className="inline-flex p-1 rounded-lg bg-slate-100 border border-slate-200"
              >
                <button
                  type="button"
                  onClick={() => setMapsPlaza('villahermosa')}
                  aria-pressed={mapsPlaza === 'villahermosa'}
                  className={`min-h-[38px] px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                    mapsPlaza === 'villahermosa'
                      ? 'bg-[#0F172A] text-white'
                      : 'text-slate-600 hover:text-slate-900'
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
                      ? 'bg-[#0F172A] text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Cancún
                </button>
              </div>

              <button
                type="button"
                onClick={handleRequestLocation}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
              >
                <Navigation className="w-3.5 h-3.5 text-[#9A7A3A]" aria-hidden="true" />
                Usar mi ubicación
              </button>
            </div>
          </div>

          {geoMessage && <p className="text-xs text-slate-600">{geoMessage}</p>}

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
              className="flex-1 min-h-[46px] rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#C5A059]/40"
            />
            <button
              type="submit"
              disabled={mapsLoading || mapsQuery.trim().length < 3}
              className="inline-flex items-center justify-center gap-2 min-h-[46px] px-5 py-2.5 rounded-lg bg-[#0F172A] text-white text-sm font-semibold hover:bg-slate-800 transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              {mapsLoading ? (
                <Loader2 className="w-4 h-4 animate-spin text-[#C5A059]" aria-hidden="true" />
              ) : (
                <Compass className="w-4 h-4 text-[#C5A059]" aria-hidden="true" />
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
                className="min-h-[36px] px-3 py-1.5 rounded-md border border-slate-200 bg-slate-50 text-xs text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors"
              >
                {preset}
              </button>
            ))}
          </div>

          {mapsError && (
            <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-xs text-red-700">
              {mapsError}
            </div>
          )}

          {mapsResult && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-2">
              <div className="lg:col-span-7 rounded-lg border border-slate-200 bg-slate-50/70 p-5 space-y-2">
                <p className="text-xs font-semibold text-slate-900">
                  Información de sedes en {mapsResult.plaza}
                </p>
                <div className="text-sm text-slate-700 whitespace-pre-line leading-relaxed">
                  {mapsResult.text}
                </div>
              </div>

              <div className="lg:col-span-5 rounded-lg border border-slate-200 bg-white p-5 space-y-3">
                <h4 className="text-xs font-semibold text-slate-900 flex items-center gap-2">
                  <MapPin className="w-3.5 h-3.5 text-[#9A7A3A]" aria-hidden="true" />
                  Enlaces verificados en Google Maps
                </h4>
                {mapsResult.places.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    Consulta el detalle adjunto o refina el nombre de la autoridad para ver fichas directas de Google Maps.
                  </p>
                ) : (
                  <ul className="divide-y divide-slate-100">
                    {mapsResult.places.map((place) => (
                      <li key={place.uri} className="py-3 first:pt-0 last:pb-0 space-y-1.5">
                        <a
                          href={place.uri}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F172A] hover:text-[#9A7A3A] underline decoration-[#C5A059] underline-offset-2"
                        >
                          <span>{place.title}</span>
                          <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        </a>
                        {place.reviewSnippets.map((snippet, idx) => (
                          <p key={idx} className="text-xs text-slate-600 leading-relaxed">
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
