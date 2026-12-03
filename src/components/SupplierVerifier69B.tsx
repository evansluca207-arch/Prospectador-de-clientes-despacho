import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertOctagon,
  CheckCircle2,
  ExternalLink,
  FileSpreadsheet,
  Globe,
  Loader2,
  MessageCircle,
  RotateCcw,
  Search,
  ShieldAlert,
  Upload,
} from 'lucide-react';
import {
  DEMO_69B_RECORDS,
  isHighRisk69BStatus,
  parseSAT69BCSV,
  Record69B,
  search69BRecords,
  Status69B,
} from '../utils/csv69bParser';
import { runLegalSearchWithGemini } from '../services/geminiClient';
import { build69BStrategyWhatsAppUrl } from '../utils/publicToolShare';
import { ShareToolButton } from './ShareToolButton';

type DataSourceMode = 'json_live' | 'csv_local' | 'demo';

interface LiveSearchResult {
  text: string;
  sources: Array<{ title: string; uri: string }>;
}

function getStatusVisuals(status: Status69B) {
  switch (status) {
    case 'Definitivo':
      return {
        textColor: 'text-red-700',
        borderSurface: 'border-red-200 bg-red-50/50',
        icon: AlertOctagon,
        riskLabel: 'Riesgo Fiscal Crítico (EFOS Definitivo)',
      };
    case 'Presunto':
      return {
        textColor: 'text-amber-800',
        borderSurface: 'border-amber-200 bg-amber-50/50',
        icon: ShieldAlert,
        riskLabel: 'Alerta Preventiva Alta (EFOS Presunto)',
      };
    case 'Desvirtuado':
      return {
        textColor: 'text-emerald-800',
        borderSurface: 'border-emerald-200 bg-emerald-50/40',
        icon: CheckCircle2,
        riskLabel: 'Presunción desvirtuada ante el SAT',
      };
    case 'Sentencia Favorable':
      return {
        textColor: 'text-emerald-800',
        borderSurface: 'border-emerald-200 bg-emerald-50/40',
        icon: CheckCircle2,
        riskLabel: 'Resolución judicial favorable',
      };
  }
}

export const SupplierVerifier69B: React.FC = () => {
  const [records, setRecords] = useState<Record69B[]>(DEMO_69B_RECORDS);
  const [sourceMode, setSourceMode] = useState<DataSourceMode>('demo');
  const [loadedFileName, setLoadedFileName] = useState<string>('');
  const [query, setQuery] = useState<string>('');
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [loadingJson, setLoadingJson] = useState<boolean>(true);

  const [liveSearching, setLiveSearching] = useState(false);
  const [liveError, setLiveError] = useState<string | null>(null);
  const [liveResult, setLiveResult] = useState<LiveSearchResult | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Intenta cargar /data/lista_69b.json (alimentado por script externo de Python)
  useEffect(() => {
    let active = true;
    async function loadExternalJson() {
      try {
        const response = await fetch('/data/lista_69b.json', {
          headers: { Accept: 'application/json' },
        });
        const contentType = response.headers.get('content-type') || '';
        if (response.ok && contentType.includes('application/json')) {
          const data = (await response.json()) as unknown;
          if (active && Array.isArray(data) && data.length > 0) {
            const valid = data.filter(
              (item): item is Record69B =>
                typeof item === 'object' &&
                item !== null &&
                typeof (item as Record69B).rfc === 'string' &&
                typeof (item as Record69B).razonSocial === 'string'
            );
            if (valid.length > 0) {
              setRecords(valid);
              setSourceMode('json_live');
              setLoadingJson(false);
              return;
            }
          }
        }
      } catch {
        // Silenciosamente usa el set de demostración etiquetado
      }
      if (active) {
        setSourceMode('demo');
        setLoadingJson(false);
      }
    }
    void loadExternalJson();
    return () => {
      active = false;
    };
  }, []);

  const results = useMemo(() => search69BRecords(records, query), [records, query]);

  const handleCSVUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);

    try {
      const buffer = await file.arrayBuffer();
      // El CSV oficial del SAT suele venir en UTF-8 o Windows-1252/ISO-8859-1
      let text = new TextDecoder('utf-8').decode(buffer);
      if (text.includes('')) {
        text = new TextDecoder('iso-8859-1').decode(buffer);
      }
      const parsed = parseSAT69BCSV(text);
      if (parsed.length === 0) {
        setUploadError(
          'No se detectaron registros válidos con RFC y Razón Social en el archivo CSV seleccionado.'
        );
        return;
      }
      setRecords(parsed);
      setSourceMode('csv_local');
      setLoadedFileName(file.name);
      setLiveResult(null);
    } catch {
      setUploadError('No fue posible leer el archivo CSV. Verifica que sea un listado oficial del SAT.');
    } finally {
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleResetToDemo = () => {
    setRecords(DEMO_69B_RECORDS);
    setSourceMode('demo');
    setLoadedFileName('');
    setUploadError(null);
    setLiveResult(null);
  };

  const handleLiveDofSearch = async () => {
    if (query.trim().length < 3) return;
    setLiveSearching(true);
    setLiveError(null);
    try {
      const data = await runLegalSearchWithGemini({
        query: `Verifica si el contribuyente o RFC "${query.trim()}" aparece en publicaciones oficiales del Artículo 69-B del CFF (lista negra SAT / DOF presuntos o definitivos).`,
      });
      setLiveResult({ text: data.text, sources: data.sources ?? [] });
    } catch (err) {
      setLiveError(
        err instanceof Error ? err.message : 'No fue posible consultar fuentes públicas.'
      );
    } finally {
      setLiveSearching(false);
    }
  };

  return (
    <section aria-labelledby="verifier-heading" className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-[#9A7A3A]">
            02. Prevención Fiscal · Procesamiento 100% Local y Anónimo
          </p>
          <h2
            id="verifier-heading"
            className="mt-1 font-serif text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight"
          >
            Verificador Rápido de Proveedores 69-B (SAT)
          </h2>
        </div>
        <div className="flex flex-col sm:items-end gap-2.5 max-w-md">
          <p className="text-xs text-slate-500 sm:text-right">
            Consulta instantánea por RFC o Razón Social para detectar EFOS antes de deducir facturas o acreditar IVA.
          </p>
          <ShareToolButton toolId="verificador-69b" />
        </div>
      </div>

      {/* Barra de fuente de datos + carga local de CSV */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-100">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <FileSpreadsheet className="w-4 h-4 text-[#9A7A3A] shrink-0" aria-hidden="true" />
              {sourceMode === 'json_live' ? (
                <span className="font-semibold text-emerald-800">
                  Base sincronizada desde /data/lista_69b.json
                </span>
              ) : sourceMode === 'csv_local' ? (
                <span className="font-semibold text-slate-900">
                  CSV oficial cargado localmente: {loadedFileName}
                </span>
              ) : (
                <span className="font-semibold text-amber-800">
                  Modo Demostración — Carga el CSV oficial del SAT o conecta el script Python
                </span>
              )}
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span className="font-mono tabular-nums text-slate-600">
                {loadingJson ? 'Verificando fuente...' : `${records.length.toLocaleString('es-MX')} registros indexados`}
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Tu archivo CSV oficial del SAT se procesa exclusivamente en la memoria de tu navegador; nunca se envía a servidores externos.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,.txt"
              onChange={(e) => void handleCSVUpload(e)}
              aria-label="Cargar archivo CSV oficial del SAT 69-B"
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 min-h-[42px] px-4 py-2 rounded-lg bg-[#0F172A] text-white text-xs font-medium hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5 text-[#C5A059]" aria-hidden="true" />
              Cargar CSV oficial del SAT
            </button>
            {sourceMode === 'csv_local' && (
              <button
                type="button"
                onClick={handleResetToDemo}
                className="inline-flex items-center gap-1.5 min-h-[42px] px-3 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                Volver a demo
              </button>
            )}
          </div>
        </div>

        {uploadError && (
          <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
            {uploadError}
          </div>
        )}

        {/* Buscador instantáneo */}
        <div>
          <label
            htmlFor="search-69b-input"
            className="block text-sm font-semibold text-slate-900"
          >
            Buscar proveedor por RFC o Razón Social
          </label>
          <div className="mt-2 relative">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="search-69b-input"
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setLiveResult(null);
                setLiveError(null);
              }}
              placeholder="Ej. CSE180412AB9 o Comercializadora Energética..."
              className="w-full min-h-[48px] pl-10 pr-4 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#C5A059]/40"
            />
          </div>

          {sourceMode === 'demo' && (
            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
              <span className="text-slate-500">Pruebas rápidas (demo):</span>
              {[
                { label: 'CSE180412AB9 (Definitivo)', val: 'CSE180412AB9' },
                { label: 'IMP200903KL4 (Presunto)', val: 'IMP200903KL4' },
                { label: 'ING160811RT5 (Desvirtuado)', val: 'ING160811RT5' },
              ].map((sample) => (
                <button
                  key={sample.val}
                  type="button"
                  onClick={() => setQuery(sample.val)}
                  className="min-h-[34px] px-2.5 py-1 rounded-md border border-slate-200 bg-slate-50 font-mono text-[11px] text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                >
                  {sample.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Resultados */}
        <div className="pt-2">
          {query.trim().length < 2 ? (
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-6 text-center">
              <p className="text-sm font-medium text-slate-800">
                Ingresa al menos 2 caracteres del RFC o nombre del proveedor
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Verificaremos al instante si figura como Presunto, Definitivo, Desvirtuado o con Sentencia Favorable.
              </p>
            </div>
          ) : results.length === 0 ? (
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-6 space-y-4">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    Sin coincidencias para “{query.trim()}” en el listado cargado
                  </h3>
                  <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                    El RFC o Razón Social consultado no aparece en los {records.length.toLocaleString('es-MX')} registros locales activos.
                    {sourceMode === 'demo'
                      ? ' Recuerda cargar el CSV completo oficial del SAT o verificar en publicaciones recientes del DOF.'
                      : ' Se recomienda resguardar la evidencia de consulta y contrato de materialidad.'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => void handleLiveDofSearch()}
                  disabled={liveSearching}
                  className="inline-flex items-center gap-2 min-h-[42px] px-4 py-2 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-800 hover:bg-slate-100 transition-colors disabled:opacity-60"
                >
                  {liveSearching ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Globe className="w-3.5 h-3.5 text-[#9A7A3A]" aria-hidden="true" />
                  )}
                  Buscar publicación 69-B en DOF / SAT (Google Search)
                </button>
              </div>

              {liveError && (
                <p role="alert" className="text-xs text-red-700 font-medium">
                  {liveError}
                </p>
              )}

              {liveResult && (
                <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-2.5">
                  <p className="text-xs font-semibold text-slate-900">
                    Resultado en fuentes públicas (Google Search)
                  </p>
                  <p className="text-xs text-slate-700 whitespace-pre-line leading-relaxed">
                    {liveResult.text}
                  </p>
                  {liveResult.sources.length > 0 && (
                    <ul className="pt-2 border-t border-slate-100 space-y-1">
                      {liveResult.sources.slice(0, 4).map((s) => (
                        <li key={s.uri}>
                          <a
                            href={s.uri}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 text-xs text-[#0F172A] underline decoration-[#C5A059] hover:text-[#9A7A3A]"
                          >
                            <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                            <span>{s.title}</span>
                          </a>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-xs text-slate-500 font-mono tabular-nums">
                {results.length} {results.length === 1 ? 'coincidencia localizada' : 'coincidencias localizadas'}
              </p>

              {results.slice(0, 25).map((rec) => {
                const visuals = getStatusVisuals(rec.estatus);
                const highRisk = isHighRisk69BStatus(rec.estatus);
                const strategyStatus =
                  rec.estatus === 'Presunto' || rec.estatus === 'Definitivo'
                    ? rec.estatus
                    : null;

                return (
                  <article
                    key={`${rec.rfc}-${rec.numeroOficio}`}
                    className={`rounded-xl border p-5 space-y-4 ${visuals.borderSurface}`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-mono font-semibold text-slate-900">
                            {rec.rfc}
                          </span>
                          <span aria-hidden="true" className="text-slate-400">·</span>
                          <span className={`inline-flex items-center gap-1.5 font-semibold ${visuals.textColor}`}>
                            <visuals.icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            {rec.estatus}
                          </span>
                          {rec.entidad && (
                            <>
                              <span aria-hidden="true" className="text-slate-400">·</span>
                              <span className="text-slate-600">{rec.entidad}</span>
                            </>
                          )}
                        </div>
                        <h3 className="text-base font-semibold text-slate-900">
                          {rec.razonSocial}
                        </h3>
                      </div>

                      <div className="text-xs text-slate-600 sm:text-right font-mono tabular-nums shrink-0">
                        <div>Oficio: {rec.numeroOficio}</div>
                        <div className="mt-0.5 text-slate-500">
                          Publicación: {rec.fechaPublicacion}
                        </div>
                      </div>
                    </div>

                    {highRisk && strategyStatus ? (
                      <div className="rounded-lg bg-white border border-red-200/80 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="space-y-1">
                          <p className="text-xs font-semibold text-red-700">
                            {visuals.riskLabel} — Riesgo de rechazo de deducciones e IVA
                          </p>
                          <p className="text-xs text-slate-600 leading-relaxed">
                            Las operaciones facturadas por este proveedor pueden quedar sin efectos fiscales (Art. 69-B CFF). Como receptor (EDOS) cuentas con un plazo legal acotado de 30 días tras la publicación definitiva para acreditar la materialidad real o autocorregirte sin perder tu CSD.
                          </p>
                        </div>
                        <a
                          href={build69BStrategyWhatsAppUrl(strategyStatus)}
                          target="_blank"
                          rel="noopener noreferrer"
                          data-testid="verifier-69b-whatsapp-cta"
                          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-lg bg-[#0F172A] text-white text-xs font-semibold hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
                        >
                          <MessageCircle className="w-3.5 h-3.5 text-[#C5A059]" aria-hidden="true" />
                          <span>Consultar estrategia por WhatsApp</span>
                        </a>
                      </div>
                    ) : (
                      <p className="text-xs text-emerald-800">
                        {visuals.riskLabel}. Se recomienda conservar copia del oficio favorable y la evidencia documental de la operación en tu contabilidad.
                      </p>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
