import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  FileDown,
  Globe,
  Loader2,
  Lock,
  LogOut,
  Mail,
  MapPin,
  MessageCircle,
  Play,
  RefreshCw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Upload,
} from 'lucide-react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth } from '../lib/firebase';
import {
  saveRadarProspectToCloud,
  subscribeUserRadarProspects,
  updateRadarProspectStatusInCloud,
} from '../services/radarFirestore';
import {
  isDocumentOrImageFile,
  isStructuredImportFile,
  prepareDocumentForAnalysis,
} from '../utils/documentImport';
import {
  buildCourtesyMailtoUrl,
  buildCourtesyOutreachMessage,
  buildFirstContactWhatsAppUrl,
  buildGoogleInvestigateUrl,
  buildGoogleMapsSearchUrl,
  computeRadarKpis,
  DEMO_RADAR_PROSPECTS,
  filterRadarProspects,
  getProspectUrgency,
  isProspectImpugnable,
  LEAD_STATUSES,
  LeadStatus,
  mergeProspectLists,
  parseRadarImport,
  RADAR_FUENTES,
  RADAR_IMPORTED_PROSPECTS_STORAGE_KEY,
  RADAR_NOTES_STORAGE_KEY,
  RADAR_PLAZAS,
  RADAR_STATUS_STORAGE_KEY,
  RadarFuente,
  RadarPlaza,
  RadarProspect,
  RadarUrgency,
  splitTextWithSafeLinks,
} from '../utils/radarData';
import { exportRadarProspectsToPdf } from '../utils/radarPdfExport';

interface PrivateRadarPanelProps {
  isOpen: boolean;
  onClose: () => void;
}

function readStoredMap<T extends string>(key: string): Record<string, T> {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, T>;
  } catch {
    return {};
  }
}

function writeStoredMap<T extends string>(key: string, map: Record<string, T>) {
  try {
    localStorage.setItem(key, JSON.stringify(map));
  } catch {
    // Ignore storage quota issues
  }
}

function readStoredImportedProspects(): RadarProspect[] {
  try {
    const raw = localStorage.getItem(RADAR_IMPORTED_PROSPECTS_STORAGE_KEY);
    if (!raw) return [];
    return parseRadarImport(raw, 'imported_documents.json');
  } catch {
    return [];
  }
}

function writeStoredImportedProspects(prospects: RadarProspect[]) {
  try {
    localStorage.setItem(RADAR_IMPORTED_PROSPECTS_STORAGE_KEY, JSON.stringify(prospects));
  } catch {
    // Ignore storage quota issues
  }
}

function getUrgencyBadgeStyle(urgency: RadarUrgency): {
  classes: string;
  label: string;
} {
  if (urgency === 'Alta') {
    return {
      classes:
        'bg-red-50 text-red-700 border border-red-200 dark:bg-red-950/35 dark:text-red-300 dark:border-red-900/60',
      label: 'Urgencia Alta',
    };
  }
  if (urgency === 'Media') {
    return {
      classes:
        'bg-amber-50 text-amber-800 border border-amber-200 dark:bg-amber-950/35 dark:text-amber-300 dark:border-amber-900/60',
      label: 'Urgencia Media',
    };
  }
  return {
    classes:
      'bg-emerald-50 text-emerald-800 border border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-300 dark:border-emerald-900/60',
    label: 'Preventivo',
  };
}

function getProceduralStageBadgeClasses(impugnable: boolean): string {
  if (impugnable) {
    return 'bg-emerald-50 text-emerald-900 border border-emerald-300 dark:bg-emerald-950/30 dark:text-emerald-300 dark:border-emerald-900/60';
  }
  return 'bg-slate-100 text-slate-700 border border-slate-200 dark:bg-slate-800/80 dark:text-slate-300 dark:border-slate-700';
}

const DetailTextWithLinks: React.FC<{ text: string }> = ({ text }) => {
  const parts = splitTextWithSafeLinks(text);
  return (
    <>
      {parts.map((part, idx) =>
        part.type === 'link' ? (
          <a
            key={`${part.href}-${idx}`}
            href={part.href}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="radar-detail-link"
            className="text-[#0F172A] dark:text-slate-100 underline decoration-[#C5A059] underline-offset-2 hover:text-[#9A7A3A] dark:hover:text-[#D9BA78] font-medium break-all"
          >
            {part.label}
            <ExternalLink
              className="inline-block w-3 h-3 ml-1 -mt-0.5 text-[#9A7A3A] dark:text-[#D9BA78] align-middle"
              aria-hidden="true"
            />
          </a>
        ) : (
          <React.Fragment key={idx}>{part.value}</React.Fragment>
        )
      )}
    </>
  );
};

export const PrivateRadarPanel: React.FC<PrivateRadarPanelProps> = ({
  isOpen,
  onClose,
}) => {
  const [unlocked, setUnlocked] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [sessionPin, setSessionPin] = useState('');
  const [pinError, setPinError] = useState('');
  const [verifyingPin, setVerifyingPin] = useState(false);
  const [triggeringRadar, setTriggeringRadar] = useState(false);

  const [baseProspects, setBaseProspects] = useState<RadarProspect[]>(DEMO_RADAR_PROSPECTS);
  const [importedProspects, setImportedProspects] = useState<RadarProspect[]>(() =>
    readStoredImportedProspects()
  );
  const [cloudProspects, setCloudProspects] = useState<RadarProspect[] | null>(null);
  const [dataSourceLabel, setDataSourceLabel] = useState<string>(
    'Modo demostración · listo para /data/radar_prospectos.json'
  );
  const [statusMap, setStatusMap] = useState<Record<string, LeadStatus>>(() =>
    readStoredMap<LeadStatus>(RADAR_STATUS_STORAGE_KEY)
  );
  const [notesMap, setNotesMap] = useState<Record<string, string>>(() =>
    readStoredMap<string>(RADAR_NOTES_STORAGE_KEY)
  );

  // Filters & compact disclosure
  const [plazaFilter, setPlazaFilter] = useState<'Todas' | RadarPlaza>('Todas');
  const [fuenteFilter, setFuenteFilter] = useState<'Todas' | RadarFuente>('Todas');
  const [estadoFilter, setEstadoFilter] = useState<'Todos' | LeadStatus>('Todos');
  const [onlyImpugnable, setOnlyImpugnable] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);

  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [actionFeedback, setActionFeedback] = useState<{
    type: 'info' | 'success' | 'error';
    text: string;
  } | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [analyzingDoc, setAnalyzingDoc] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);

  // Optional Firestore listener if already signed in
  const [user, setUser] = useState<User | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Lock background page scroll while full-screen panel is active
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      if (!currentUser) {
        setCloudProspects(null);
      }
    });
    return () => unsub();
  }, []);

  const fetchExternalRadar = useCallback(async (manualTrigger: boolean) => {
    setRefreshing(true);
    if (manualTrigger) {
      setActionFeedback(null);
    }
    try {
      const url = `/data/radar_prospectos.json?t=${Date.now()}`;
      const res = await fetch(url, {
        cache: 'no-store',
        headers: {
          Accept: 'application/json',
          'Cache-Control': 'no-cache',
        },
      });
      const ct = res.headers.get('content-type') || '';
      if (res.ok && ct.includes('application/json')) {
        const text = await res.text();
        const parsed = parseRadarImport(text, 'radar_prospectos.json');
        const timeStr = new Date().toLocaleTimeString('es-MX', {
          hour: '2-digit',
          minute: '2-digit',
        });
        if (parsed.length > 0) {
          setBaseProspects(parsed);
          setDataSourceLabel(`Actualizado desde /data/radar_prospectos.json (${timeStr})`);
          if (manualTrigger) {
            setActionFeedback({
              type: 'info',
              text: `Radar actualizado: ${parsed.length} prospectos cargados a las ${timeStr}.`,
            });
          }
        } else if (manualTrigger) {
          setActionFeedback({
            type: 'info',
            text: `Consulta fresca completada (${timeStr}): /data/radar_prospectos.json aún no contiene registros publicados; se mantienen los datos actuales.`,
          });
        }
      } else if (manualTrigger) {
        setActionFeedback({
          type: 'error',
          text: 'No se recibió una respuesta JSON válida desde /data/radar_prospectos.json.',
        });
      }
    } catch {
      if (manualTrigger) {
        setActionFeedback({
          type: 'error',
          text: 'Error de red al consultar /data/radar_prospectos.json. Verifica la conexión.',
        });
      }
    } finally {
      setRefreshing(false);
    }
  }, []);

  // Auto-load fresh /data/radar_prospectos.json when panel is unlocked
  useEffect(() => {
    if (!unlocked) return;
    void fetchExternalRadar(false);
  }, [unlocked, fetchExternalRadar]);

  // Subscribe to Firestore when unlocked AND authenticated
  useEffect(() => {
    if (!unlocked || !user) return;
    const unsub = subscribeUserRadarProspects(
      user.uid,
      (docs) => {
        setCloudProspects(docs);
      },
      (err) => {
        setActionFeedback({ type: 'error', text: err.message });
      }
    );
    return () => unsub();
  }, [unlocked, user]);

  // Merge AI-analyzed imported cards at top + feed prospects + localStorage statuses
  const mergedProspects = useMemo(() => {
    const source =
      cloudProspects && cloudProspects.length > 0 ? cloudProspects : baseProspects;
    const combined = mergeProspectLists(importedProspects, source);
    return combined.map((p) => ({
      ...p,
      estado: statusMap[p.id] ?? p.estado,
    }));
  }, [importedProspects, cloudProspects, baseProspects, statusMap]);

  const kpis = useMemo(() => computeRadarKpis(mergedProspects), [mergedProspects]);

  const impugnableCount = useMemo(
    () => mergedProspects.filter((p) => isProspectImpugnable(p)).length,
    [mergedProspects]
  );

  const activeFilterCount =
    (plazaFilter !== 'Todas' ? 1 : 0) +
    (fuenteFilter !== 'Todas' ? 1 : 0) +
    (estadoFilter !== 'Todos' ? 1 : 0);

  const filteredProspects = useMemo(
    () =>
      filterRadarProspects(mergedProspects, {
        plaza: plazaFilter,
        fuente: fuenteFilter,
        estado: estadoFilter,
        onlyImpugnable,
        search: searchQuery,
      }),
    [mergedProspects, plazaFilter, fuenteFilter, estadoFilter, onlyImpugnable, searchQuery]
  );

  if (!isOpen) return null;

  const handlePinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedPin = pinInput.trim();
    if (!cleanedPin) {
      setPinError('Ingresa tu PIN de acceso.');
      return;
    }
    if (verifyingPin) return;
    setVerifyingPin(true);
    setPinError('');
    try {
      const response = await fetch('/api/verify-radar-pin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin: cleanedPin }),
      });
      const payload = (await response.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
      } | null;

      if (response.ok && payload?.ok) {
        setUnlocked(true);
        setSessionPin(cleanedPin);
        setPinError('');
        setPinInput('');
      } else {
        setPinError(
          payload?.error || 'PIN incorrecto. Verifica la clave de acceso del despacho.'
        );
      }
    } catch {
      setPinError('No fue posible validar el PIN en el servidor. Verifica tu conexión.');
    } finally {
      setVerifyingPin(false);
    }
  };

  const handleTriggerRadar = async () => {
    if (triggeringRadar) return;
    setTriggeringRadar(true);
    setActionFeedback(null);
    try {
      const response = await fetch('/api/trigger-radar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin: sessionPin }),
      });

      let payload: { ok?: boolean; error?: string } | null = null;
      const contentType = response.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        try {
          payload = (await response.json()) as { ok?: boolean; error?: string };
        } catch {
          payload = null;
        }
      }

      if (!response.ok || !payload?.ok) {
        setActionFeedback({
          type: 'error',
          text:
            payload?.error ||
            'No fue posible iniciar el Radar en GitHub Actions. Verifica la configuración del servidor.',
        });
        return;
      }

      setActionFeedback({
        type: 'success',
        text: "Radar iniciado en GitHub Actions. En 2 a 3 minutos toca 'Actualizar Radar' para ver los nuevos prospectos.",
      });
    } catch {
      setActionFeedback({
        type: 'error',
        text: 'No se pudo conectar con /api/trigger-radar. Verifica tu conexión e intenta de nuevo.',
      });
    } finally {
      setTriggeringRadar(false);
    }
  };

  const handleStatusChange = async (prospect: RadarProspect, nextStatus: LeadStatus) => {
    const nextMap = { ...statusMap, [prospect.id]: nextStatus };
    setStatusMap(nextMap);
    writeStoredMap(RADAR_STATUS_STORAGE_KEY, nextMap);

    if (user && cloudProspects?.some((cp) => cp.id === prospect.id)) {
      try {
        await updateRadarProspectStatusInCloud(user.uid, prospect.id, nextStatus);
      } catch {
        setActionFeedback({
          type: 'error',
          text: 'Estado guardado localmente; no se pudo actualizar en la nube.',
        });
      }
    }
  };

  const handleNoteChange = (prospectId: string, value: string) => {
    const nextNotes = { ...notesMap, [prospectId]: value };
    setNotesMap(nextNotes);
    writeStoredMap(RADAR_NOTES_STORAGE_KEY, nextNotes);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setActionFeedback(null);

    try {
      if (isDocumentOrImageFile(file)) {
        setAnalyzingDoc(true);
        const prepared = await prepareDocumentForAnalysis(file);

        const response = await fetch('/api/analizar-documento', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            pin: sessionPin,
            mimeType: prepared.mimeType,
            base64Data: prepared.base64Data,
            nombreArchivo: prepared.nombreArchivo,
          }),
        });

        let payload: { ok?: boolean; prospectos?: unknown[]; error?: string } | null = null;
        const ct = response.headers.get('content-type') || '';
        if (ct.includes('application/json')) {
          try {
            payload = (await response.json()) as {
              ok?: boolean;
              prospectos?: unknown[];
              error?: string;
            };
          } catch {
            payload = null;
          }
        }

        if (!response.ok || !payload?.ok) {
          setActionFeedback({
            type: 'error',
            text:
              payload?.error ||
              'No fue posible analizar el documento. Verifica que no exceda 3.8 MB e intenta nuevamente.',
          });
          return;
        }

        const rawList = Array.isArray(payload.prospectos) ? payload.prospectos : [];
        const parsed = parseRadarImport(JSON.stringify(rawList), `${file.name}.json`);

        if (parsed.length === 0) {
          setActionFeedback({
            type: 'info',
            text: `Análisis completado (${file.name}): no se detectaron actos fiscales o administrativos impugnables.`,
          });
          return;
        }

        setImportedProspects((prev) => {
          const next = mergeProspectLists(parsed, prev);
          writeStoredImportedProspects(next);
          return next;
        });

        const compressionNote = prepared.compressed ? ' (imagen optimizada)' : '';
        const successText =
          parsed.length === 1
            ? `Se detectó 1 acto impugnable en ${file.name}${compressionNote}. Agregado al inicio del panel y guardado localmente.`
            : `Se detectaron ${parsed.length} actos impugnables en ${file.name}${compressionNote}. Agregados al inicio del panel y guardados localmente.`;
        setActionFeedback({
          type: 'success',
          text: successText,
        });

        if (user) {
          for (const item of parsed.slice(0, 30)) {
            await saveRadarProspectToCloud(user.uid, item);
          }
        }
        return;
      }

      if (!isStructuredImportFile(file)) {
        setActionFeedback({
          type: 'error',
          text: 'Formato no soportado. Usa PDF, PNG, JPG, WEBP, JSON o CSV.',
        });
        return;
      }

      const text = await file.text();
      const parsed = parseRadarImport(text, file.name);
      if (parsed.length === 0) {
        setActionFeedback({
          type: 'error',
          text: 'No se encontraron prospectos válidos en el archivo.',
        });
        return;
      }
      setBaseProspects(parsed);
      setDataSourceLabel(`Importado manualmente: ${file.name}`);
      setActionFeedback({
        type: 'info',
        text: `${parsed.length} prospectos cargados correctamente desde ${file.name}.`,
      });

      if (user) {
        for (const item of parsed.slice(0, 50)) {
          await saveRadarProspectToCloud(user.uid, item);
        }
      }
    } catch (err: unknown) {
      const message =
        err instanceof Error && err.message
          ? err.message
          : 'Error al procesar el archivo seleccionado. Verifica su formato y tamaño.';
      setActionFeedback({
        type: 'error',
        text: message,
      });
    } finally {
      setAnalyzingDoc(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleClearImportedDocuments = () => {
    setImportedProspects([]);
    writeStoredImportedProspects([]);
    setActionFeedback({
      type: 'info',
      text: 'Se limpiaron las tarjetas guardadas de documentos analizados.',
    });
  };

  const handleExportPdf = () => {
    if (filteredProspects.length === 0) {
      setActionFeedback({
        type: 'error',
        text: 'No hay prospectos filtrados para exportar a PDF.',
      });
      return;
    }

    setExportingPdf(true);
    try {
      const { filename, count } = exportRadarProspectsToPdf({
        prospects: filteredProspects,
        notesMap,
        filters: {
          plaza: plazaFilter,
          fuente: fuenteFilter,
          estado: estadoFilter,
          onlyImpugnable,
          search: searchQuery,
        },
        dataSourceLabel,
      });
      setActionFeedback({
        type: 'info',
        text: `Reporte PDF generado: ${filename} (${count} ${count === 1 ? 'prospecto filtrado' : 'prospectos filtrados'}).`,
      });
    } catch {
      setActionFeedback({
        type: 'error',
        text: 'No se pudo generar el reporte PDF. Intenta de nuevo.',
      });
    } finally {
      setExportingPdf(false);
    }
  };

  const handleCopyCourtesyMessage = async (prospect: RadarProspect) => {
    const { clipboardText } = buildCourtesyOutreachMessage(prospect);
    try {
      await navigator.clipboard.writeText(clipboardText);
      setCopiedId(prospect.id);
      setActionFeedback({
        type: 'info',
        text: `Mensaje de cortesía técnica copiado al portapapeles para ${prospect.razonSocial}.`,
      });
      setTimeout(() => setCopiedId((curr) => (curr === prospect.id ? null : curr)), 2200);
    } catch {
      setActionFeedback({
        type: 'error',
        text: 'No se pudo copiar automáticamente al portapapeles. Usa WhatsApp para ver el mensaje prellenado.',
      });
    }
  };

  const clearFilters = () => {
    setPlazaFilter('Todas');
    setFuenteFilter('Todas');
    setEstadoFilter('Todos');
    setOnlyImpugnable(false);
    setSearchQuery('');
  };

  // Pantalla completa también para desbloqueo por PIN (sin ventana flotante borrosa)
  if (!unlocked) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="radar-modal-title"
        className="fixed inset-0 z-50 w-screen h-screen overflow-y-auto bg-slate-50 dark:bg-[#090F1D] flex flex-col"
      >
        <header className="sticky top-0 z-20 bg-[#0F172A] text-white border-b border-slate-800 px-4 sm:px-6 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <Lock className="w-4 h-4 text-[#C5A059] shrink-0" aria-hidden="true" />
            <span className="font-serif text-base sm:text-lg font-semibold truncate">
              Radar Fiscal Tabasco &amp; Q. Roo
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-700 text-xs font-medium text-slate-200 hover:bg-slate-800 hover:text-white transition-colors whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Salir</span>
          </button>
        </header>

        <div className="flex-1 flex items-center justify-center p-4 sm:p-6">
          <div className="w-full max-w-md rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-[#0F172A] dark:bg-[#1E293B] border border-transparent dark:border-slate-700 flex items-center justify-center shrink-0">
                <Lock className="w-4 h-4 text-[#C5A059]" aria-hidden="true" />
              </div>
              <div>
                <h2
                  id="radar-modal-title"
                  className="font-serif text-lg font-semibold text-slate-900 dark:text-slate-100"
                >
                  Acceso Privado del Despacho
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  LG Consultoría Jurídica &amp; Administrativa
                </p>
              </div>
            </div>

            <form onSubmit={handlePinSubmit} className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="radar-pin-input"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  PIN de socios autorizado
                </label>
                <input
                  id="radar-pin-input"
                  type="password"
                  inputMode="numeric"
                  autoFocus
                  value={pinInput}
                  onChange={(e) => {
                    setPinInput(e.target.value);
                    setPinError('');
                  }}
                  placeholder="Ingresa tu PIN de acceso"
                  className="mt-2 w-full min-h-[46px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1220] px-3.5 py-2.5 font-mono text-base tracking-widest text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-[#0F172A] dark:focus:border-[#C5A059] focus:outline-none focus:ring-2 focus:ring-[#C5A059]/40"
                />
                {pinError && (
                  <p role="alert" className="mt-2 text-xs text-red-600 dark:text-red-400 font-medium">
                    {pinError}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-3 pt-1">
                <button
                  type="submit"
                  disabled={verifyingPin}
                  className="flex-1 min-h-[46px] rounded-lg bg-[#0F172A] text-white dark:bg-[#C5A059] dark:text-[#0F172A] text-sm font-semibold hover:bg-slate-800 dark:hover:bg-[#D5B26B] transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {verifyingPin ? 'Verificando...' : 'Desbloquear Radar'}
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[46px] px-4 rounded-lg border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="radar-modal-title"
      data-testid="radar-fullscreen-panel"
      className="fixed inset-0 z-50 w-screen h-screen overflow-y-auto bg-slate-50 dark:bg-[#090F1D]"
    >
      {/* Encabezado fijo (sticky top-0) compacto y ejecutivo */}
      <header className="sticky top-0 z-20 bg-[#0F172A] text-white border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center justify-between gap-3 min-w-0">
            <div className="min-w-0">
              <h2
                id="radar-modal-title"
                className="font-serif text-base sm:text-xl font-semibold text-white truncate"
              >
                Radar Fiscal Tabasco &amp; Q. Roo
              </h2>
              <p className="text-[11px] text-slate-300 truncate">{dataSourceLabel}</p>
            </div>

            {/* Botón Salir compacto visible en esquina superior en móvil */}
            <button
              type="button"
              onClick={onClose}
              aria-label="Salir del Radar Fiscal"
              className="sm:hidden inline-flex items-center gap-1.5 min-h-[36px] px-2.5 py-1.5 rounded-lg border border-slate-700 bg-slate-800/80 text-xs font-medium text-slate-200 hover:bg-slate-700 whitespace-nowrap shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Salir</span>
            </button>
          </div>

          {/* Barra de acciones del encabezado */}
          <div className="grid grid-cols-2 sm:flex sm:items-center gap-1.5 sm:gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,.csv,.pdf,.png,.jpg,.jpeg,.webp"
              onChange={(e) => void handleImportFile(e)}
              aria-label="Importar PDF, captura de pantalla, JSON o CSV de prospectos"
              data-testid="radar-import-input"
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={analyzingDoc}
              data-testid="radar-import-btn"
              title="Importar PDF/captura de Estrados o Periódico Oficial (IA) o archivo JSON/CSV"
              className="inline-flex items-center justify-center gap-1 sm:gap-1.5 min-h-[36px] px-2.5 sm:px-3 py-1.5 rounded-lg border border-slate-600 bg-slate-800 text-[11px] sm:text-xs font-medium text-white hover:bg-slate-700 transition-colors disabled:opacity-65 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
            >
              {analyzingDoc ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#C5A059] shrink-0" aria-hidden="true" />
              ) : (
                <Upload className="w-3.5 h-3.5 text-[#C5A059] shrink-0" aria-hidden="true" />
              )}
              <span>{analyzingDoc ? 'Analizando...' : 'Importar'}</span>
            </button>

            <button
              type="button"
              onClick={handleExportPdf}
              disabled={exportingPdf || filteredProspects.length === 0}
              data-testid="radar-export-pdf-btn"
              aria-label="Exportar prospectos filtrados a PDF"
              title={
                filteredProspects.length === 0
                  ? 'No hay prospectos filtrados para exportar'
                  : 'Descargar reporte PDF de los prospectos filtrados'
              }
              className="inline-flex items-center justify-center gap-1 sm:gap-1.5 min-h-[36px] px-2.5 sm:px-3 py-1.5 rounded-lg border border-slate-600 bg-slate-800 text-[11px] sm:text-xs font-medium text-white hover:bg-slate-700 transition-colors disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
            >
              <FileDown className="w-3.5 h-3.5 text-[#C5A059] shrink-0" aria-hidden="true" />
              <span>{exportingPdf ? 'Generando...' : 'Exportar PDF'}</span>
            </button>

            <button
              type="button"
              onClick={() => void handleTriggerRadar()}
              disabled={triggeringRadar}
              data-testid="radar-trigger-btn"
              title="Ejecuta manualmente el workflow radar_diario.yml en GitHub Actions"
              className="inline-flex items-center justify-center gap-1 sm:gap-1.5 min-h-[36px] px-2.5 sm:px-3 py-1.5 rounded-lg border border-[#C5A059] bg-slate-900 text-[#F4E3BC] text-[11px] sm:text-xs font-semibold hover:bg-slate-800 transition-colors disabled:opacity-65 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
            >
              {triggeringRadar ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#C5A059] shrink-0" aria-hidden="true" />
              ) : (
                <Play className="w-3.5 h-3.5 text-[#C5A059] shrink-0" aria-hidden="true" />
              )}
              <span>{triggeringRadar ? 'Iniciando Radar...' : 'Ejecutar Radar ahora'}</span>
            </button>

            <button
              type="button"
              onClick={() => void fetchExternalRadar(true)}
              disabled={refreshing}
              data-testid="radar-refresh-btn"
              className="inline-flex items-center justify-center gap-1 sm:gap-1.5 min-h-[36px] px-2.5 sm:px-3 py-1.5 rounded-lg bg-[#C5A059] text-[#0F172A] text-[11px] sm:text-xs font-semibold hover:bg-[#D5B26B] transition-colors disabled:opacity-70 whitespace-nowrap shrink-0"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 shrink-0 ${refreshing ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>{refreshing ? 'Actualizando...' : 'Actualizar Radar'}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Salir del Radar Fiscal"
              className="hidden sm:inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-700 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Salir</span>
            </button>
          </div>
        </div>
      </header>

      {/* Contenido principal compacto: KPIs + Buscador + Filtros + Prospectos inmediatamente visibles */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-5 space-y-4">
        {/* 3 mini-tarjetas KPI compactas */}
        <div
          data-testid="radar-kpi-bar"
          className="grid grid-cols-3 gap-2.5 sm:gap-4"
        >
          <div className="rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 px-3 py-2.5 sm:px-4 sm:py-3">
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">Total</p>
            <p
              data-testid="radar-kpi-total"
              className="mt-0.5 font-mono tabular-nums text-xl sm:text-2xl font-semibold text-[#0F172A] dark:text-slate-100"
            >
              {kpis.total}
            </p>
          </div>

          <div className="rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 px-3 py-2.5 sm:px-4 sm:py-3">
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">Urgencia Alta</p>
            <p
              data-testid="radar-kpi-high-urgency"
              className="mt-0.5 font-mono tabular-nums text-xl sm:text-2xl font-semibold text-red-700 dark:text-red-400"
            >
              {kpis.highUrgency}
            </p>
          </div>

          <div className="rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 px-3 py-2.5 sm:px-4 sm:py-3">
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">Contactados</p>
            <p
              data-testid="radar-kpi-contacted"
              className="mt-0.5 font-mono tabular-nums text-xl sm:text-2xl font-semibold text-emerald-700 dark:text-emerald-400"
            >
              {kpis.contacted}
            </p>
          </div>
        </div>

        {/* Buscador siempre visible + Botón colapsable "Filtros" */}
        <div className="space-y-2.5">
          <div className="flex items-center gap-2">
            <div className="relative flex-1 min-w-0">
              <Search
                className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Buscar prospecto por RFC, razón social o detalle"
                placeholder="Buscar por RFC, empresa o detalle..."
                className="w-full min-h-[42px] pl-9 pr-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1220] text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-[#0F172A] dark:focus:border-[#C5A059] focus:outline-none focus:ring-2 focus:ring-[#C5A059]/40"
              />
            </div>

            <button
              type="button"
              aria-expanded={filtersOpen}
              aria-controls="radar-filters-drawer"
              onClick={() => setFiltersOpen((prev) => !prev)}
              className={`inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3.5 py-2 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                filtersOpen || activeFilterCount > 0
                  ? 'border-[#0F172A] bg-[#0F172A] text-white dark:border-[#C5A059] dark:bg-[#1E293B] dark:text-slate-100'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-[#0F172A] dark:text-slate-200 dark:hover:bg-slate-800'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#C5A059]" aria-hidden="true" />
              <span>
                Filtros{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
              </span>
            </button>
          </div>

          {filtersOpen && (
            <div
              id="radar-filters-drawer"
              className="rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-3 grid grid-cols-1 sm:grid-cols-3 gap-2.5"
            >
              <div>
                <label
                  htmlFor="radar-filter-plaza"
                  className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1"
                >
                  Plaza
                </label>
                <select
                  id="radar-filter-plaza"
                  value={plazaFilter}
                  onChange={(e) => setPlazaFilter(e.target.value as 'Todas' | RadarPlaza)}
                  className="w-full min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1220] px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:border-[#0F172A] dark:focus:border-[#C5A059] focus:outline-none"
                >
                  <option value="Todas">Todas las plazas</option>
                  {RADAR_PLAZAS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="radar-filter-fuente"
                  className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1"
                >
                  Fuente
                </label>
                <select
                  id="radar-filter-fuente"
                  value={fuenteFilter}
                  onChange={(e) => setFuenteFilter(e.target.value as 'Todas' | RadarFuente)}
                  className="w-full min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1220] px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:border-[#0F172A] dark:focus:border-[#C5A059] focus:outline-none"
                >
                  <option value="Todas">Todas las fuentes</option>
                  {RADAR_FUENTES.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="radar-filter-estado"
                  className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1"
                >
                  Estado
                </label>
                <select
                  id="radar-filter-estado"
                  value={estadoFilter}
                  onChange={(e) => setEstadoFilter(e.target.value as 'Todos' | LeadStatus)}
                  className="w-full min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1220] px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:border-[#0F172A] dark:focus:border-[#C5A059] focus:outline-none"
                >
                  <option value="Todos">Todos los estados</option>
                  {LEAD_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {/* Interruptor destacado: Solo Impugnables (No firmes) */}
          <div className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] px-3.5 py-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className={`w-8 h-8 rounded-md flex items-center justify-center shrink-0 border transition-colors ${
                  onlyImpugnable
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-800 dark:bg-emerald-950/35 dark:border-emerald-900/60 dark:text-emerald-300'
                    : 'bg-slate-50 border-slate-200 text-[#9A7A3A] dark:bg-slate-800/80 dark:border-slate-700 dark:text-[#D9BA78]'
                }`}
              >
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-semibold text-[#0F172A] dark:text-slate-100 leading-tight">
                  Solo Impugnables (No firmes)
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {impugnableCount} con defensa viable · 69-B Presuntos, Estrados y DOF / Periódicos Oficiales
                </p>
              </div>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={onlyImpugnable}
              aria-label="Solo Impugnables (No firmes)"
              data-testid="radar-only-impugnable-toggle"
              onClick={() => setOnlyImpugnable((prev) => !prev)}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors focus:outline-none focus:ring-2 focus:ring-[#C5A059]/60 ${
                onlyImpugnable
                  ? 'bg-emerald-600 border-emerald-700'
                  : 'bg-slate-200 border-slate-300 hover:bg-slate-300 dark:bg-slate-700 dark:border-slate-600 dark:hover:bg-slate-600'
              }`}
            >
              <span
                aria-hidden="true"
                className={`pointer-events-none inline-block h-4 w-4 rounded-full bg-white shadow-sm transition-transform ${
                  onlyImpugnable ? 'translate-x-5' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
        </div>

        {/* Feedback de recarga / importación */}
        {actionFeedback && (
          <div
            role="status"
            data-testid="radar-action-feedback"
            className={`rounded-lg border px-4 py-2.5 text-xs flex items-center justify-between gap-3 ${
              actionFeedback.type === 'error'
                ? 'border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/35 dark:text-red-300'
                : actionFeedback.type === 'success'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800 font-medium dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-300'
                  : 'border-slate-200 bg-white text-slate-700 dark:border-slate-800 dark:bg-[#0F172A] dark:text-slate-200'
            }`}
          >
            <span>{actionFeedback.text}</span>
            <button
              type="button"
              onClick={() => setActionFeedback(null)}
              className="text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white font-medium shrink-0"
            >
              Ocultar
            </button>
          </div>
        )}

        {/* Contador compacto de resultados */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span>
            Mostrando{' '}
            <strong className="font-mono tabular-nums text-slate-800 dark:text-slate-100">
              {filteredProspects.length}
            </strong>{' '}
            de{' '}
            <strong className="font-mono tabular-nums text-slate-800 dark:text-slate-100">
              {mergedProspects.length}
            </strong>{' '}
            prospectos
            {importedProspects.length > 0 && (
              <span className="ml-1.5 text-emerald-700 dark:text-emerald-400 font-medium">
                ({importedProspects.length} de documentos IA)
              </span>
            )}
          </span>
          <div className="flex items-center gap-3">
            {importedProspects.length > 0 && (
              <button
                type="button"
                onClick={handleClearImportedDocuments}
                className="text-slate-500 dark:text-slate-400 hover:text-red-700 dark:hover:text-red-400 font-medium"
              >
                Limpiar importados
              </button>
            )}
            {(activeFilterCount > 0 || onlyImpugnable || searchQuery.trim().length > 0) && (
              <button
                type="button"
                onClick={clearFilters}
                className="text-[#9A7A3A] dark:text-[#D9BA78] hover:text-[#0F172A] dark:hover:text-white font-semibold"
              >
                Limpiar filtros
              </button>
            )}
          </div>
        </div>

        {/* Lista vacía */}
        {filteredProspects.length === 0 ? (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-10 text-center space-y-2">
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              No hay prospectos que coincidan con los filtros actuales
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Ajusta la búsqueda o limpia los filtros para ver todos los registros del Radar.
            </p>
          </div>
        ) : (
          <>
            {/* VISTA MÓVIL (md:hidden): Tarjetas verticales limpias sin scroll lateral */}
            <div data-testid="radar-mobile-cards" className="md:hidden space-y-3 pb-8">
              {filteredProspects.map((p) => {
                const urgency = getProspectUrgency(p);
                const urgencyBadge = getUrgencyBadgeStyle(urgency);
                const impugnable = isProspectImpugnable(p);
                const etapaProcesal = p.etapa_procesal?.trim();
                const noteValue = notesMap[p.id] ?? '';

                return (
                  <article
                    key={p.id}
                    data-testid={`radar-card-${p.id}`}
                    className="rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-4 space-y-3.5"
                  >
                    {/* Arriba: Nombre en negritas, RFC debajo e insignias (Urgencia + Fuente + Etapa Procesal) */}
                    <div className="space-y-2">
                      <div>
                        <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 leading-snug break-words">
                          {p.razonSocial}
                        </h3>
                        <p className="mt-0.5 font-mono text-xs text-slate-500 dark:text-slate-400">
                          {p.rfc}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold ${urgencyBadge.classes}`}
                        >
                          {urgencyBadge.label}
                        </span>
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-[#0F172A]/5 text-[#0F172A] border border-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700">
                          {p.fuente}
                        </span>
                        {etapaProcesal && (
                          <span
                            data-testid="radar-etapa-badge"
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold ${getProceduralStageBadgeClasses(impugnable)}`}
                          >
                            {impugnable && (
                              <ShieldCheck className="w-3 h-3 shrink-0 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
                            )}
                            <span>{etapaProcesal}</span>
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Centro: Plaza, fecha de detección y texto completo del detalle */}
                    <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 space-y-1.5 text-xs">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-slate-600 dark:text-slate-400">
                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                          {p.plaza}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                          Detectado: {p.fechaDeteccion}
                        </span>
                      </div>
                      <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                        <DetailTextWithLinks text={p.detalle} />
                      </p>
                    </div>

                    {/* Seguimiento: Selector de estatus + Notas privadas (auto-guardado localStorage) */}
                    <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                      <div>
                        <label
                          htmlFor={`mobile-status-${p.id}`}
                          className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1"
                        >
                          Estatus de seguimiento
                        </label>
                        <select
                          id={`mobile-status-${p.id}`}
                          value={p.estado}
                          onChange={(e) =>
                            void handleStatusChange(p, e.target.value as LeadStatus)
                          }
                          className="w-full min-h-[42px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1220] px-3 py-2 text-xs font-semibold text-slate-900 dark:text-slate-100 focus:border-[#0F172A] dark:focus:border-[#C5A059] focus:outline-none focus:ring-2 focus:ring-[#C5A059]/40"
                        >
                          {LEAD_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor={`mobile-note-${p.id}`}
                          className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1"
                        >
                          Notas privadas
                        </label>
                        <textarea
                          id={`mobile-note-${p.id}`}
                          rows={2}
                          value={noteValue}
                          onChange={(e) => handleNoteChange(p.id, e.target.value)}
                          placeholder="Escribe seguimiento, nombre de contacto o fecha de llamada..."
                          className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50/60 dark:bg-[#0B1220] px-3 py-2 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-[#0B1220] focus:border-[#0F172A] dark:focus:border-[#C5A059] focus:outline-none focus:ring-2 focus:ring-[#C5A059]/40 resize-none"
                        />
                      </div>
                    </div>

                    {/* Abajo: Cuadrícula 2x2 de botones táctiles (WhatsApp, Correo, Investigar, Maps) */}
                    {(() => {
                      const mailtoUrl = buildCourtesyMailtoUrl(p);
                      return (
                        <div className="pt-1 grid grid-cols-2 gap-2">
                          <a
                            href={buildFirstContactWhatsAppUrl(p)}
                            target="_blank"
                            rel="noopener noreferrer"
                            title={
                              p.telefono
                                ? 'Abrir WhatsApp con mensaje de cortesía técnica'
                                : 'Abrir WhatsApp con texto listo para elegir contacto'
                            }
                            className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0F172A] dark:bg-[#C5A059] px-2.5 py-2 text-xs font-semibold text-white dark:text-[#0F172A] hover:bg-slate-800 dark:hover:bg-[#D5B26B] transition-colors whitespace-nowrap"
                          >
                            <MessageCircle
                              className="w-3.5 h-3.5 text-[#C5A059] dark:text-[#0F172A] shrink-0"
                              aria-hidden="true"
                            />
                            <span>WhatsApp</span>
                          </a>

                          {mailtoUrl ? (
                            <a
                              href={mailtoUrl}
                              aria-label={`Enviar correo de cortesía a ${p.razonSocial}`}
                              title={`Redactar correo de cortesía para ${p.correo}`}
                              className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800/80 px-2.5 py-2 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors whitespace-nowrap"
                            >
                              <Mail
                                className="w-3.5 h-3.5 text-[#9A7A3A] dark:text-[#D9BA78] shrink-0"
                                aria-hidden="true"
                              />
                              <span>Correo</span>
                            </a>
                          ) : (
                            <button
                              type="button"
                              onClick={() => void handleCopyCourtesyMessage(p)}
                              aria-label={`Copiar mensaje de cortesía para ${p.razonSocial}`}
                              title="Sin correo registrado: copiar mensaje de cortesía al portapapeles"
                              className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800/80 px-2.5 py-2 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors whitespace-nowrap"
                            >
                              {copiedId === p.id ? (
                                <>
                                  <Check
                                    className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0"
                                    aria-hidden="true"
                                  />
                                  <span className="text-emerald-700 dark:text-emerald-400">Copiado</span>
                                </>
                              ) : (
                                <>
                                  <Copy
                                    className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 shrink-0"
                                    aria-hidden="true"
                                  />
                                  <span>Correo</span>
                                </>
                              )}
                            </button>
                          )}

                          <a
                            href={buildGoogleInvestigateUrl(p)}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Investigar contacto de ${p.razonSocial} en Google`}
                            data-testid="radar-investigate-btn"
                            className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800/80 px-2.5 py-2 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors whitespace-nowrap"
                          >
                            <Globe
                              className="w-3.5 h-3.5 text-[#0F172A] dark:text-slate-200 shrink-0"
                              aria-hidden="true"
                            />
                            <span>Investigar</span>
                          </a>

                          <a
                            href={buildGoogleMapsSearchUrl(p)}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Buscar ${p.razonSocial} en Google Maps`}
                            className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800/80 px-2.5 py-2 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors whitespace-nowrap"
                          >
                            <MapPin
                              className="w-3.5 h-3.5 text-[#9A7A3A] dark:text-[#D9BA78] shrink-0"
                              aria-hidden="true"
                            />
                            <span>Maps</span>
                          </a>
                        </div>
                      );
                    })()}
                  </article>
                );
              })}
            </div>

            {/* VISTA ESCRITORIO (hidden md:block): Tabla completa en pantalla completa */}
            <div
              data-testid="radar-desktop-table"
              className="hidden md:block rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] overflow-x-auto"
            >
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    <th className="py-3 px-5">Empresa / RFC y Detalle</th>
                    <th className="py-3 px-4">Plaza, Fuente y Urgencia</th>
                    <th className="py-3 px-4">Seguimiento y Notas Privadas</th>
                    <th className="py-3 px-5 text-right">Acciones Rápidas</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                  {filteredProspects.map((p) => {
                    const urgency = getProspectUrgency(p);
                    const urgencyBadge = getUrgencyBadgeStyle(urgency);
                    const impugnable = isProspectImpugnable(p);
                    const etapaProcesal = p.etapa_procesal?.trim();
                    const noteValue = notesMap[p.id] ?? '';

                    return (
                      <tr key={p.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition-colors">
                        <td className="py-3.5 px-5 align-top max-w-md">
                          <div className="font-bold text-slate-900 dark:text-slate-100">{p.razonSocial}</div>
                          <div className="mt-0.5 font-mono text-[11px] text-slate-500 dark:text-slate-400">{p.rfc}</div>
                          {etapaProcesal && (
                            <div className="mt-1.5">
                              <span
                                data-testid="radar-etapa-badge"
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold ${getProceduralStageBadgeClasses(impugnable)}`}
                              >
                                {impugnable && (
                                  <ShieldCheck className="w-3 h-3 shrink-0 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
                                )}
                                <span>{etapaProcesal}</span>
                              </span>
                            </div>
                          )}
                          <p className="mt-1.5 text-slate-600 dark:text-slate-300 leading-relaxed">
                            <DetailTextWithLinks text={p.detalle} />
                          </p>
                        </td>

                        <td className="py-3.5 px-4 align-top whitespace-nowrap">
                          <div className="font-semibold text-slate-900 dark:text-slate-100">{p.plaza}</div>
                          <div className="mt-1.5 flex flex-col items-start gap-1">
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold ${urgencyBadge.classes}`}
                            >
                              {urgencyBadge.label}
                            </span>
                            <span className="text-[#9A7A3A] dark:text-[#D9BA78] font-semibold">{p.fuente}</span>
                          </div>
                          <div className="mt-1.5 font-mono tabular-nums text-[11px] text-slate-500 dark:text-slate-400">
                            Detectado: {p.fechaDeteccion}
                          </div>
                        </td>

                        <td className="py-3.5 px-4 align-top min-w-[230px]">
                          <div className="space-y-2">
                            <select
                              aria-label={`Estado del prospecto ${p.razonSocial}`}
                              value={p.estado}
                              onChange={(e) =>
                                void handleStatusChange(p, e.target.value as LeadStatus)
                              }
                              className="w-full min-h-[36px] rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1220] px-2.5 py-1.5 text-xs font-semibold text-slate-900 dark:text-slate-100 focus:border-[#0F172A] dark:focus:border-[#C5A059] focus:outline-none"
                            >
                              {LEAD_STATUSES.map((st) => (
                                <option key={st} value={st}>
                                  {st}
                                </option>
                              ))}
                            </select>

                            <input
                              type="text"
                              aria-label={`Notas privadas para ${p.razonSocial}`}
                              value={noteValue}
                              onChange={(e) => handleNoteChange(p.id, e.target.value)}
                              placeholder="Notas privadas..."
                              className="w-full min-h-[34px] rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-[#0B1220] px-2.5 py-1 text-xs text-slate-800 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-[#0B1220] focus:border-[#0F172A] dark:focus:border-[#C5A059] focus:outline-none"
                            />
                          </div>
                        </td>

                        <td className="py-3.5 px-5 align-top">
                          {(() => {
                            const mailtoUrl = buildCourtesyMailtoUrl(p);
                            return (
                              <div className="grid grid-cols-2 gap-1.5 min-w-[216px]">
                                <a
                                  href={buildFirstContactWhatsAppUrl(p)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  title={
                                    p.telefono
                                      ? 'Abrir WhatsApp con mensaje de cortesía técnica'
                                      : 'Abrir WhatsApp con texto listo para elegir contacto'
                                  }
                                  className="inline-flex items-center justify-center gap-1.5 min-h-[34px] px-2.5 py-1.5 rounded-md bg-[#0F172A] dark:bg-[#C5A059] text-white dark:text-[#0F172A] font-semibold hover:bg-slate-800 dark:hover:bg-[#D5B26B] whitespace-nowrap"
                                >
                                  <MessageCircle
                                    className="w-3.5 h-3.5 text-[#C5A059] dark:text-[#0F172A] shrink-0"
                                    aria-hidden="true"
                                  />
                                  <span>WhatsApp</span>
                                </a>

                                {mailtoUrl ? (
                                  <a
                                    href={mailtoUrl}
                                    aria-label={`Enviar correo de cortesía a ${p.razonSocial}`}
                                    title={`Redactar correo de cortesía para ${p.correo}`}
                                    className="inline-flex items-center justify-center gap-1.5 min-h-[34px] px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 font-medium hover:bg-slate-100 dark:hover:bg-slate-700 whitespace-nowrap"
                                  >
                                    <Mail
                                      className="w-3.5 h-3.5 text-[#9A7A3A] dark:text-[#D9BA78] shrink-0"
                                      aria-hidden="true"
                                    />
                                    <span>Correo</span>
                                  </a>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => void handleCopyCourtesyMessage(p)}
                                    aria-label={`Copiar mensaje de cortesía para ${p.razonSocial}`}
                                    title="Sin correo registrado: copiar mensaje de cortesía al portapapeles"
                                    className="inline-flex items-center justify-center gap-1.5 min-h-[34px] px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 font-medium hover:bg-slate-100 dark:hover:bg-slate-700 whitespace-nowrap"
                                  >
                                    {copiedId === p.id ? (
                                      <>
                                        <Check
                                          className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0"
                                          aria-hidden="true"
                                        />
                                        <span className="text-emerald-700 dark:text-emerald-400">Copiado</span>
                                      </>
                                    ) : (
                                      <>
                                        <Copy className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                        <span>Correo</span>
                                      </>
                                    )}
                                  </button>
                                )}

                                <a
                                  href={buildGoogleInvestigateUrl(p)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  aria-label={`Investigar contacto de ${p.razonSocial} en Google`}
                                  data-testid="radar-investigate-btn"
                                  className="inline-flex items-center justify-center gap-1.5 min-h-[34px] px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 font-medium hover:bg-slate-100 dark:hover:bg-slate-700 whitespace-nowrap"
                                >
                                  <Globe
                                    className="w-3.5 h-3.5 text-[#0F172A] dark:text-slate-200 shrink-0"
                                    aria-hidden="true"
                                  />
                                  <span>Investigar</span>
                                </a>

                                <a
                                  href={buildGoogleMapsSearchUrl(p)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  aria-label={`Buscar ${p.razonSocial} en Google Maps`}
                                  className="inline-flex items-center justify-center gap-1.5 min-h-[34px] px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 font-medium hover:bg-slate-100 dark:hover:bg-slate-700 whitespace-nowrap"
                                >
                                  <MapPin
                                    className="w-3.5 h-3.5 text-[#9A7A3A] dark:text-[#D9BA78] shrink-0"
                                    aria-hidden="true"
                                  />
                                  <span>Maps</span>
                                </a>
                              </div>
                            );
                          })()}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
