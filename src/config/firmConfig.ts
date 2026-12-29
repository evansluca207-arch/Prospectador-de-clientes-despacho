/**
 * Configuración global editable del despacho LG Consultoría Jurídica & Administrativa.
 * Modifica WHATSAPP_NUMBER y los periodos vacacionales según las publicaciones del DOF/RMF.
 * El PIN del Radar Privado se valida exclusivamente en el servidor mediante ADMIN_PIN.
 */

export const WHATSAPP_NUMBER = '529842623261';

export const FIRM_INFO = {
  brandName: 'LG Consultoría Jurídica & Administrativa',
  fullTitle: 'LG Consultoría Jurídica & Administrativa',
  specialties: 'Derecho Fiscal, Administrativo, Mercantil, Civil y Defensa Sanitaria',
  email: 'contacto@lgconsultoria.mx',
  logoUrl: '/assets/aistudio/LG_logo_transparente_maestro_0374dfc9.png',
  offices: {
    villahermosa: {
      id: 'villahermosa' as const,
      city: 'Villahermosa, Tabasco',
      shortName: 'Villahermosa',
      address: 'Av. Paseo Tabasco 1203, Piso 8, Col. Lindavista, C.P. 86050',
      sectors: 'Sector energético, contratistas, logística y comercio',
      lat: 17.9895,
      lng: -92.9475,
      image: '/src/assets/images/office_villahermosa_1795844321227.jpg',
    },
    cancun: {
      id: 'cancun' as const,
      city: 'Cancún, Quintana Roo',
      shortName: 'Cancún',
      address: 'Av. Bonampak Km 4.5, Torre Corporativa, Zona Hotelera / Puerto Cancún, C.P. 77500',
      sectors: 'Hotelería, turismo, desarrollos inmobiliarios y servicios náuticos',
      lat: 21.1619,
      lng: -86.8515,
      image: '/src/assets/images/office_cancun_1795844319986.jpg',
    },
  },
  heroImage: '/src/assets/images/hero_legal_architecture_1795844318080.jpg',
} as const;

export interface VacationPeriod {
  label: string;
  start: string; // YYYY-MM-DD (inclusive)
  end: string;   // YYYY-MM-DD (inclusive)
}

/**
 * Periodos vacacionales y días inhábiles adicionales configurables (RMF / SAT / TFJA / PJF).
 * Se pueden agregar o ajustar cada ejercicio fiscal sin modificar el motor de cálculo.
 */
export const CONFIGURABLE_VACATION_PERIODS: VacationPeriod[] = [
  {
    label: 'Semana Santa (Jueves y Viernes Santo 2025)',
    start: '2025-04-17',
    end: '2025-04-18',
  },
  {
    label: 'Primer periodo general de vacaciones SAT / TFJA 2025',
    start: '2025-07-17',
    end: '2025-07-31',
  },
  {
    label: 'Segundo periodo general de vacaciones SAT / TFJA 2025',
    start: '2025-12-22',
    end: '2025-12-31',
  },
  {
    label: 'Semana Santa (Jueves y Viernes Santo 2026)',
    start: '2026-04-02',
    end: '2026-04-03',
  },
  {
    label: 'Primer periodo general de vacaciones SAT / TFJA 2026',
    start: '2026-07-20',
    end: '2026-07-31',
  },
  {
    label: 'Segundo periodo general de vacaciones SAT / TFJA 2026',
    start: '2026-12-21',
    end: '2026-12-31',
  },
  {
    label: 'Semana Santa (Jueves y Viernes Santo 2027)',
    start: '2027-03-25',
    end: '2027-03-26',
  },
  // Periodos vacacionales generales SAT / TFJA 2027: agregar fechas exactas en cuanto se publiquen en DOF / RMF 2027.
];

export function buildWhatsAppUrl(message: string, phoneNumber: string = WHATSAPP_NUMBER): string {
  const cleanPhone = phoneNumber.replace(/[^\d]/g, '');
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
}
