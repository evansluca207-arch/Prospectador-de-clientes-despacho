import React, { useEffect, useRef, useState } from 'react';
import { Check, Share2 } from 'lucide-react';
import {
  buildToolShareWhatsAppUrl,
  getShareToolPayload,
} from '../utils/publicToolShare';

interface ShareToolButtonProps {
  toolId: 'plazos' | 'defensa-sanitaria' | 'calculadoras-fiscales';
}

export const ShareToolButton: React.FC<ShareToolButtonProps> = ({ toolId }) => {
  const [canNativeShare, setCanNativeShare] = useState(false);
  const [sharedFeedback, setSharedFeedback] = useState(false);
  const fallbackLinkRef = useRef<HTMLAnchorElement | null>(null);

  useEffect(() => {
    setCanNativeShare(
      typeof navigator !== 'undefined' && typeof navigator.share === 'function'
    );
  }, []);

  const whatsappFallbackUrl = buildToolShareWhatsAppUrl();

  const handleNativeShare = async () => {
    const payload = getShareToolPayload();
    try {
      await navigator.share(payload);
      setSharedFeedback(true);
      setTimeout(() => setSharedFeedback(false), 2200);
    } catch (err: unknown) {
      if (err instanceof Error && err.name === 'AbortError') {
        return;
      }
      // Fallback cleanly to WhatsApp share link if Web Share API is blocked in embedded contexts
      setCanNativeShare(false);
      fallbackLinkRef.current?.click();
    }
  };

  const baseClasses =
    'inline-flex items-center justify-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F172A] text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-[#C5A059] hover:text-[#0F172A] dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0';

  if (!canNativeShare) {
    return (
      <a
        href={whatsappFallbackUrl}
        target="_blank"
        rel="noopener noreferrer"
        data-testid={`share-tool-btn-${toolId}`}
        aria-label="Compartir herramienta gratuita por WhatsApp"
        className={baseClasses}
      >
        <Share2 className="w-3.5 h-3.5 text-[#9A7A3A] dark:text-[#D9BA78] shrink-0" aria-hidden="true" />
        <span>Compartir herramienta</span>
      </a>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => void handleNativeShare()}
        data-testid={`share-tool-btn-${toolId}`}
        aria-label="Compartir herramienta gratuita"
        className={baseClasses}
      >
        {sharedFeedback ? (
          <>
            <Check className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" aria-hidden="true" />
            <span className="text-emerald-700 dark:text-emerald-400">Enlace compartido</span>
          </>
        ) : (
          <>
            <Share2 className="w-3.5 h-3.5 text-[#9A7A3A] dark:text-[#D9BA78] shrink-0" aria-hidden="true" />
            <span>Compartir herramienta</span>
          </>
        )}
      </button>
      <a
        ref={fallbackLinkRef}
        href={whatsappFallbackUrl}
        target="_blank"
        rel="noopener noreferrer"
        tabIndex={-1}
        aria-hidden="true"
        className="hidden"
      >
        Compartir por WhatsApp
      </a>
    </>
  );
};
