import React, { useState } from 'react';
import { ArrowUpRight, Building2, MapPin, MessageCircle } from 'lucide-react';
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
    <article className="editorial-sheet overflow-hidden flex flex-col sm:flex-row items-stretch transition-colors hover:border-[#C5A059]/70 dark:hover:border-[#C5A059]/50">
      <div className="sm:w-52 lg:w-60 shrink-0 bg-[#0B1220] relative min-h-[180px] sm:min-h-full overflow-hidden">
        {!imgFailed ? (
          <img
            src={image}
            alt={`Sede ejecutiva de ${FIRM_INFO.brandName} en ${city}`}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-5 text-center bg-gradient-to-br from-[#0B1220] to-slate-800 text-slate-300">
            <Building2 className="w-7 h-7 text-[#C5A059]" aria-hidden="true" />
            <span className="mt-2 font-serif text-sm text-white">{city}</span>
          </div>
        )}
      </div>

      <div className="p-6 sm:p-7 flex flex-col justify-between flex-1 gap-5">
        <div className="space-y-2.5">
          <h3 className="font-serif text-xl font-medium text-[#111827] dark:text-[#F3F0E8] tracking-[-0.01em]">
            {city}
          </h3>
          <p className="text-[13.5px] text-slate-700 dark:text-slate-300 flex items-start gap-2 leading-relaxed">
            <MapPin
              className="w-4 h-4 text-[#856526] dark:text-[#D8B978] shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <span>{address}</span>
          </p>
          <p className="text-[13px] text-slate-500 dark:text-slate-400 leading-relaxed pt-0.5">
            Enfoque regional:{' '}
            <span className="text-slate-700 dark:text-slate-200">{sectors}</span>
          </p>
        </div>

        <div className="pt-4 border-t border-[#ECE7DC] dark:border-slate-800">
          <a
            href={buildWhatsAppUrl(waMsg)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 text-[13.5px] font-semibold text-[#111827] dark:text-[#F3F0E8] hover:text-[#7B5D22] dark:hover:text-[#D8B978] transition-colors group"
          >
            <MessageCircle className="w-4 h-4 text-[#C5A059]" aria-hidden="true" />
            <span>Contactar sede {city.split(',')[0]}</span>
            <ArrowUpRight
              className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#C5A059] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              aria-hidden="true"
            />
          </a>
        </div>
      </div>
    </article>
  );
};

export const RegionalOfficesSection: React.FC = () => {
  const { villahermosa, cancun } = FIRM_INFO.offices;
  return (
    <section
      aria-labelledby="offices-heading"
      className="pt-12 border-t border-[#E4DFD4] dark:border-slate-800 space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-[12.5px] font-medium text-[#856526] dark:text-[#D8B978] tracking-[0.02em]">
            Presencia en el Sureste
          </p>
          <h2
            id="offices-heading"
            className="mt-1 font-serif text-2xl sm:text-[1.75rem] font-medium text-[#111827] dark:text-[#F3F0E8] tracking-[-0.015em]"
          >
            Oficinas en Villahermosa y Cancún
          </h2>
        </div>
        <p className="text-[13.5px] text-slate-600 dark:text-slate-400">
          Atención litigiosa y preventiva presencial o remota en Tabasco y Quintana Roo.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-7 items-stretch">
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
