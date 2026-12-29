import React from 'react';
import { X } from 'lucide-react';

interface LegalNoticeModalProps {
  mode: 'privacy' | 'disclaimer' | null;
  onClose: () => void;
}

export const LegalNoticeModal: React.FC<LegalNoticeModalProps> = ({ mode, onClose }) => {
  if (!mode) return null;

  const isPrivacy = mode === 'privacy';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-4"
    >
      <div className="w-full max-w-lg rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-700 p-6 sm:p-8 shadow-2xl space-y-4">
        <div className="flex items-start justify-between gap-4">
          <h2
            id="legal-modal-title"
            className="font-serif text-xl font-semibold text-slate-900 dark:text-slate-100"
          >
            {isPrivacy
              ? 'Aviso de Privacidad Simplificado'
              : 'Deslinde de Responsabilidad Legal'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar aviso legal"
            className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {isPrivacy ? (
          <div className="space-y-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            <p>
              <strong className="text-slate-900 dark:text-white">LG Consultoría Jurídica &amp; Administrativa</strong>, con sedes en Villahermosa, Tabasco y Cancún, Quintana Roo, respeta plenamente la privacidad de los empresarios que consultan esta plataforma conforme a la Ley Federal de Protección de Datos Personales en Posesión de los Particulares (LFPDPPP).
            </p>
            <p>
              Las herramientas públicas de esta aplicación (Calculadora de Plazos Fatales, Módulo de Defensa Sanitaria y Calculadora Fiscal y Financiera MX) son <strong className="text-slate-900 dark:text-white">100% anónimas</strong>. No requieren registro, no solicitan documentos privados y procesan tus consultas únicamente dentro de la memoria local de tu navegador.
            </p>
            <p>
              Cuando decides iniciar una conversación por WhatsApp o solicitar orientación jurídica, los datos que voluntariamente compartas se utilizarán exclusivamente para atender tu consulta legal y quedan sujetos al secreto profesional.
            </p>
          </div>
        ) : (
          <div className="space-y-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            <p>
              Los resultados generados por la Calculadora de Plazos Fatales, el Módulo de Defensa Sanitaria (autodiagnóstico, matriz de obligaciones, estimador de multas en UMAs y protocolo de crisis), la Calculadora Fiscal y Financiera MX y el Consultor Jurídico IA tienen carácter estrictamente <strong className="text-slate-900 dark:text-white">orientativo e informativo</strong>.
            </p>
            <p>
              El cómputo definitivo de plazos procesales depende de la modalidad exacta de notificación (personal, Buzón Tributario, estrados o correo certificado), acuerdos particulares de suspensión de labores publicados por el SAT, TFJA, Poder Judicial Federal o Tribunales Estatales de Tabasco y Quintana Roo, así como del contenido íntegro de la resolución o demanda.
            </p>
            <p>
              El uso de esta aplicación no constituye asesoría jurídica formal ni establece relación abogado–cliente, y en ningún caso sustituye la revisión directa del expediente físico o electrónico por un abogado especialista.
            </p>
          </div>
        )}

        <div className="pt-2 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-5 py-2 rounded-lg bg-[#0F172A] text-white dark:bg-[#C5A059] dark:text-[#0F172A] text-sm font-medium hover:bg-slate-800 dark:hover:bg-[#D5B26B] transition-colors"
          >
            Entendido
          </button>
        </div>
      </div>
    </div>
  );
};
