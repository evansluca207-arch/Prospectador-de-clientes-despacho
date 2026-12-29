import React, { useState } from 'react';
import { Building2, MapPin, MessageCircle } from 'lucide-react';
import { buildWhatsAppUrl, FIRM_INFO } from '../config/firmConfig';

interface OfficeCardProps {
  city: string;
  address: string;
  sectors: string;
  image: string;
}

const OfficeCard: React.FC<OfficeCardProps> = ({ city, address, sectors, image }) => {
  const [imgFailed, setImgFailed] = useState(false);
  const waMsg = `Hola, deseo agendar una consulta confidencial en la sede de ${city} de ${FIRM_INFO.brandName}.`;

  return (
    <article className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col sm:flex-row items-stretch">
      <div className="sm:w-48 lg:w-56 shrink-0 bg-[#0F172A] relative min-h-[160px] sm:min-h-full">
        {!imgFailed ? (
          <img
            src={image}
            alt={`Sede ejecutiva de ${FIRM_INFO.brandName} en ${city}`}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center bg-gradient-to-br from-[#0F172A] to-slate-800 text-slate-300">
            <Building2 className="w-7 h-7 text-[#C5A059]" aria-hidden="true" />
            <span className="mt-2 font-serif text-xs text-white">{city}</span>
          </div>
        )}
      </div>

      <div className="p-5 sm:p-6 flex flex-col justify-between flex-1 gap-4">
        <div className="space-y-1.5">
          <h3 className="font-serif text-lg font-semibold text-slate-900 dark:text-slate-100">{city}</h3>
          <p className="text-xs text-slate-600 dark:text-slate-300 flex items-start gap-1.5 leading-relaxed">
            <MapPin className="w-3.5 h-3.5 text-[#9A7A3A] dark:text-[#D9BA78] shrink-0 mt-0.5" aria-hidden="true" />
            <span>{address}</span>
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 pt-1">
            Enfoque regional: <span className="text-slate-700 dark:text-slate-200">{sectors}</span>
          </p>
        </div>

        <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
          <a
            href={buildWhatsAppUrl(waMsg)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 text-xs font-semibold text-[#0F172A] dark:text-slate-100 hover:text-[#9A7A3A] dark:hover:text-[#D9BA78] transition-colors"
          >
            <MessageCircle className="w-3.5 h-3.5 text-[#C5A059]" aria-hidden="true" />
            <span>Contactar sede {city.split(',')[0]}</span>
          </a>
        </div>
      </div>
    </article>
  );
};

export const RegionalOfficesSection: React.FC = () => {
  const { villahermosa, cancun } = FIRM_INFO.offices;
  return (
    <section aria-labelledby="offices-heading" className="pt-10 border-t border-slate-200 dark:border-slate-800 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <p className="text-xs font-medium text-[#9A7A3A] dark:text-[#D9BA78]">Presencia en el Sureste</p>
          <h2
            id="offices-heading"
            className="mt-0.5 font-serif text-xl sm:text-2xl font-semibold text-slate-900 dark:text-slate-100"
          >
            Oficinas en Villahermosa y Cancún
          </h2>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Atención litigiosa y preventiva presencial o remota en Tabasco y Quintana Roo.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        <OfficeCard
          city={villahermosa.city}
          address={villahermosa.address}
          sectors={villahermosa.sectors}
          image={villahermosa.image}
        />
        <OfficeCard
          city={cancun.city}
          address={cancun.address}
          sectors={cancun.sectors}
          image={cancun.image}
        />
      </div>
    </section>
  );
};
