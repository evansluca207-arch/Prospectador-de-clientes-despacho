export const DEFAULT_UMA_2026 = 117.31;
export const DEFAULT_UMA_YEAR = 2026;

export type SanitaryEstablishmentId =
  | 'consultorio'
  | 'psicologia'
  | 'nutricion'
  | 'odontologia'
  | 'estetica'
  | 'farmacia'
  | 'laboratorio'
  | 'hospital'
  | 'insumos';

export type ChecklistAnswer = 'si' | 'no' | 'duda';

export interface SanitaryNomItem {
  code: string;
  label: string;
}

export interface SanitaryChecklistItem {
  id: string;
  question: string;
  hint: string;
  weight: number;
  riskSummary: string;
  closureRisk: boolean;
}

export interface SanitaryEstablishment {
  id: SanitaryEstablishmentId;
  name: string;
  shortName: string;
  description: string;
  authorization: {
    type:
      | 'Aviso de Funcionamiento'
      | 'Licencia Sanitaria'
      | 'Aviso o Licencia según servicio';
    detail: string;
    authority: string;
  };
  responsableSanitario: {
    required: boolean;
    label: string;
    detail: string;
  };
  publicidad: {
    requirement: string;
    riskNote: string;
  };
  rpbi: string;
  noms: SanitaryNomItem[];
  checklist: SanitaryChecklistItem[];
}

export const SANITARY_ESTABLISHMENTS: SanitaryEstablishment[] = [
  {
    id: 'consultorio',
    name: 'Consultorio Médico General o de Especialidad',
    shortName: 'Consultorio Médico',
    description: 'Atención médica ambulatoria sin actos quirúrgicos mayores ni internamiento.',
    authorization: {
      type: 'Aviso de Funcionamiento',
      detail: 'Alta obligatoria ante COFEPRIS / COEPRIS Q. Roo / Salud Tabasco antes de abrir.',
      authority: 'COFEPRIS · Autoridad Sanitaria Estatal',
    },
    responsableSanitario: {
      required: true,
      label: 'Obligatorio (Médico con cédula)',
      detail: 'Título y cédula profesional vigentes inscritos en el aviso correspondiente.',
    },
    publicidad: {
      requirement: 'Aviso de Publicidad obligatorio (si anuncia servicios de salud).',
      riskNote: 'Prometer curas garantizadas o usar promociones engañosas detona multas.',
    },
    rpbi: 'Generador Nivel I: contrato de recolección autorizada, bote rígido rojo y bolsa roja.',
    noms: [
      { code: 'NOM-004-SSA3-2012', label: 'Expediente clínico' },
      { code: 'NOM-005-SSA3-2010', label: 'Infraestructura y equipamiento' },
      { code: 'NOM-087-ECOL-SSA1-2002', label: 'Manejo de RPBI' },
    ],
    checklist: [
      {
        id: 'con-aviso',
        question: '¿Cuentas con Aviso de Funcionamiento vigente con el domicilio actual?',
        hint: 'El cambio de consultorio o razón social exige actualizar el trámite.',
        weight: 25,
        riskSummary: 'Operar sin Aviso de Funcionamiento actualizado',
        closureRisk: true,
      },
      {
        id: 'con-responsable',
        question: '¿Tienes designado e inscrito un Responsable Sanitario con cédula registrada?',
        hint: 'Debe exhibirse título y cédula profesional a la vista del paciente.',
        weight: 18,
        riskSummary: 'Responsable Sanitario sin acreditar o sin registro',
        closureRisk: false,
      },
      {
        id: 'con-nom004',
        question: '¿Tus expedientes clínicos cumplen NOM-004 y cuentan con consentimiento informado?',
        hint: 'Incluye historia clínica, notas de evolución firmadas y resguardo por 5 años.',
        weight: 18,
        riskSummary: 'Expedientes clínicos incompletos (NOM-004)',
        closureRisk: false,
      },
      {
        id: 'con-rpbi',
        question: '¿Tienes contrato vigente de RPBI y manifiestos de recolección al día?',
        hint: 'Aplica aunque solo realices curaciones, vacunas o inyecciones.',
        weight: 17,
        riskSummary: 'Irregularidades en contrato o bitácora de RPBI',
        closureRisk: true,
      },
      {
        id: 'con-pub',
        question: '¿Tu publicidad en redes sociales, Google o volantes tiene Aviso de Publicidad?',
        hint: 'Instagram, Facebook, TikTok y Google Ads son fiscalizados activamente.',
        weight: 12,
        riskSummary: 'Publicidad médica digital sin Aviso COFEPRIS',
        closureRisk: false,
      },
      {
        id: 'con-caducos',
        question: '¿Tienes bitácora de control de caducidad de medicamentos e insumos del botiquín?',
        hint: 'Un solo fármaco caduco en gaveta puede motivar aseguramiento y sanción.',
        weight: 10,
        riskSummary: 'Riesgo de hallazgo de insumos o medicamentos caducos',
        closureRisk: true,
      },
    ],
  },
  {
    id: 'psicologia',
    name: 'Consultorio de Psicología',
    shortName: 'Psicología',
    description:
      'Atención psicológica y psicoterapia individual, familiar o infantil ambulatoria sin prescripción farmacológica.',
    authorization: {
      type: 'Aviso de Funcionamiento',
      detail:
        'Alta gratuita ante COFEPRIS / COEPRIS Q. Roo / Salud Tabasco (DIGIPRiS) antes de iniciar consultas independientes.',
      authority: 'COFEPRIS · Autoridad Sanitaria Estatal',
    },
    responsableSanitario: {
      required: true,
      label: 'Obligatorio (Lic. en Psicología con cédula)',
      detail:
        'Título y cédula profesional vigentes a la vista del paciente; acreditar especialidad o maestría clínica si se anuncia.',
    },
    publicidad: {
      requirement:
        'Aviso de Publicidad obligatorio si anuncia psicoterapia o servicios de salud mental.',
      riskNote:
        'Prometer resultados garantizados o publicar testimonios identificables de pacientes puede motivar multas.',
    },
    rpbi: 'No aplica de forma ordinaria (sin actos invasivos ni muestras biológicas); manejo de residuos comunes según normativa local.',
    noms: [
      { code: 'NOM-004-SSA3-2012', label: 'Expediente clínico y consentimiento' },
      { code: 'NOM-005-SSA3-2010', label: 'Infraestructura y equipamiento ambulatorio' },
      { code: 'NOM-024-SSA3-2012', label: 'Expediente clínico electrónico (si aplica)' },
    ],
    checklist: [
      {
        id: 'psi-aviso',
        question: '¿Cuentas con Aviso de Funcionamiento vigente con el domicilio actual?',
        hint: 'Si rentas dentro de una clínica o centro compartido, valida que su aviso cubra tu consultorio y giro.',
        weight: 25,
        riskSummary: 'Operar consultorio de psicología sin Aviso de Funcionamiento',
        closureRisk: true,
      },
      {
        id: 'psi-cedula',
        question: '¿Exhibes título y cédula profesional de Psicología (y posgrado si lo anuncias)?',
        hint: 'Deben mantenerse vigentes y a la vista dentro del consultorio.',
        weight: 18,
        riskSummary: 'Título o cédula profesional no exhibidos o sin respaldo',
        closureRisk: false,
      },
      {
        id: 'psi-expediente',
        question: '¿Integras expedientes clínicos conforme a NOM-004 con consentimiento informado?',
        hint: 'Incluye historia clínica, notas de evolución firmadas y resguardo mínimo de 5 años.',
        weight: 18,
        riskSummary: 'Expedientes clínicos o consentimientos incompletos (NOM-004)',
        closureRisk: false,
      },
      {
        id: 'psi-privacidad',
        question: '¿Cuentas con Aviso de Privacidad integral y resguardo seguro de datos sensibles?',
        hint: 'Aplica a expedientes físicos bajo llave y plataformas digitales (NOM-024 si es electrónico).',
        weight: 15,
        riskSummary: 'Riesgo en protección de datos sensibles de salud mental',
        closureRisk: false,
      },
      {
        id: 'psi-pub',
        question: '¿Tu publicidad en redes, Google o directorios tiene Aviso de Publicidad?',
        hint: 'Evita prometer curas definitivas o usar información de pacientes sin sustento legal.',
        weight: 12,
        riskSummary: 'Publicidad de servicios psicológicos sin Aviso COFEPRIS',
        closureRisk: false,
      },
      {
        id: 'psi-infra',
        question: '¿Tu espacio garantiza privacidad acústica, ventilación y se limita a tu ámbito sin recetar fármacos?',
        hint: 'La prescripción de medicamentos o psicotrópicos está reservada exclusivamente a médicos.',
        weight: 12,
        riskSummary: 'Observaciones de infraestructura (NOM-005) o alcance profesional',
        closureRisk: false,
      },
    ],
  },
  {
    id: 'nutricion',
    name: 'Consultorio de Nutrición',
    shortName: 'Nutrición',
    description:
      'Orientación alimentaria, evaluación antropométrica, planes nutricionales y seguimiento ambulatorio.',
    authorization: {
      type: 'Aviso de Funcionamiento',
      detail:
        'Alta gratuita ante COFEPRIS / COEPRIS Q. Roo / Salud Tabasco (DIGIPRiS) para consultorio independiente.',
      authority: 'COFEPRIS · Autoridad Sanitaria Estatal',
    },
    responsableSanitario: {
      required: true,
      label: 'Obligatorio (Lic. en Nutrición con cédula)',
      detail:
        'Título y cédula profesional vigentes a la vista del paciente; acreditar especialidad si se promueve nutrición clínica o deportiva.',
    },
    publicidad: {
      requirement:
        'Aviso o Permiso de Publicidad si anuncia planes terapéuticos, control de peso o suplementos.',
      riskNote:
        'Prometer bajas de peso milagrosas o atribuir propiedades curativas a suplementos detona sanciones.',
    },
    rpbi: 'No aplica salvo pruebas rápidas capilares (glucosa/lípidos); en ese caso exige contenedor rígido de punzocortantes y contrato RPBI.',
    noms: [
      { code: 'NOM-004-SSA3-2012', label: 'Expediente clínico nutricional' },
      { code: 'NOM-005-SSA3-2010', label: 'Infraestructura y equipamiento ambulatorio' },
      { code: 'NOM-043-SSA2-2012', label: 'Orientación alimentaria y educación en salud' },
      { code: 'NOM-087-ECOL-SSA1-2002', label: 'RPBI (si usa lancetas o pruebas rápidas)' },
    ],
    checklist: [
      {
        id: 'nut-aviso',
        question: '¿Cuentas con Aviso de Funcionamiento vigente con el domicilio actual?',
        hint: 'Si compartes espacio en una clínica, verifica que el aviso registrado cubra el giro nutricional.',
        weight: 24,
        riskSummary: 'Operar consultorio de nutrición sin Aviso de Funcionamiento',
        closureRisk: true,
      },
      {
        id: 'nut-cedula',
        question: '¿Exhibes título y cédula profesional de Nutrición vigentes a la vista?',
        hint: 'Indispensable para respaldar planes nutricionales y atención a pacientes con patologías.',
        weight: 18,
        riskSummary: 'Título o cédula profesional no exhibidos o sin registro',
        closureRisk: false,
      },
      {
        id: 'nut-expediente',
        question: '¿Integras expedientes clínicos (NOM-004) con valoración, notas firmadas y consentimiento?',
        hint: 'Incluye historia dietética, antropometría, evolución y resguardo mínimo de 5 años.',
        weight: 18,
        riskSummary: 'Expedientes clínicos nutricionales incompletos (NOM-004)',
        closureRisk: false,
      },
      {
        id: 'nut-suplementos',
        question: '¿Los suplementos que recomiendas o vendes tienen etiquetado en español y evitas recetar fármacos?',
        hint: 'Vender productos milagro o prescribir medicamentos para bajar de peso implica sanción grave y clausura.',
        weight: 16,
        riskSummary: 'Riesgo crítico por suplementos irregulares o prescripción indebida',
        closureRisk: true,
      },
      {
        id: 'nut-pub',
        question: '¿Tu publicidad en redes o web tiene Aviso de Publicidad y evita promesas milagrosas?',
        hint: 'Revisa anuncios de “antes y después”, retos de pérdida de peso rápida y venta de suplementos.',
        weight: 12,
        riskSummary: 'Publicidad nutricional o de suplementos sin Aviso COFEPRIS',
        closureRisk: false,
      },
      {
        id: 'nut-rpbi',
        question: 'Si realizas pruebas capilares (glucosa/triglicéridos), ¿cumples manejo de RPBI (NOM-087)?',
        hint: 'Marca “Sí” si no utilizas lancetas ni punzocortantes en consulta.',
        weight: 12,
        riskSummary: 'Riesgo por manejo irregular de lancetas o punzocortantes (RPBI)',
        closureRisk: false,
      },
    ],
  },
  {
    id: 'odontologia',
    name: 'Consultorio Odontológico o Clínica Dental',
    shortName: 'Odontología',
    description: 'Servicios dentales, ortodoncia, endodoncia, implantes y radiología periapical.',
    authorization: {
      type: 'Aviso o Licencia según servicio',
      detail: 'Aviso de Funcionamiento general; equipos de rayos X exigen permiso adicional.',
      authority: 'COFEPRIS · Autoridad Sanitaria Estatal',
    },
    responsableSanitario: {
      required: true,
      label: 'Obligatorio (Cirujano Dentista / Odontólogo)',
      detail: 'Cédula profesional vigente y título a la vista; especialidad si se anuncia.',
    },
    publicidad: {
      requirement: 'Aviso o Permiso de Publicidad si anuncia implantes, ortodoncia o estética.',
      riskNote: 'Fotos “antes/después” y descuentos agresivos en redes suelen ser observados.',
    },
    rpbi: 'Generador obligatorio: punzocortantes, gasas con sangre, restos biológicos y residuos de amalgama.',
    noms: [
      { code: 'NOM-013-SSA2-2015', label: 'Prevención y control de enfermedades bucales' },
      { code: 'NOM-004-SSA3-2012', label: 'Expediente clínico odontológico' },
      { code: 'NOM-087-ECOL-SSA1-2002', label: 'Manejo de RPBI y control de infecciones' },
    ],
    checklist: [
      {
        id: 'odo-aviso',
        question: '¿Tu clínica dental cuenta con Aviso de Funcionamiento vigente?',
        hint: 'Verifica que coincida con todos los sillones y servicios ofrecidos.',
        weight: 22,
        riskSummary: 'Falta de Aviso de Funcionamiento actualizado',
        closureRisk: true,
      },
      {
        id: 'odo-esterilizacion',
        question: '¿Llevas bitácora de esterilización e indicadores biológicos del autoclave (NOM-013)?',
        hint: 'Es el primer documento revisado en inspecciones dentales.',
        weight: 20,
        riskSummary: 'Sin evidencia documental de esterilización (NOM-013)',
        closureRisk: true,
      },
      {
        id: 'odo-rpbi',
        question: '¿Tienes contrato vigente y manifiestos de recolección de RPBI?',
        hint: 'Incluye contenedores rígidos de punzocortantes por debajo del 80% de llenado.',
        weight: 18,
        riskSummary: 'Deficiencias en manejo o recolección de RPBI',
        closureRisk: true,
      },
      {
        id: 'odo-rayosx',
        question: '¿Tu equipo de rayos X dental cuenta con documentación y protección radiológica?',
        hint: 'Mandil plomado, collarín y señalización vigente si usas radiología.',
        weight: 15,
        riskSummary: 'Observaciones de seguridad en radiología dental',
        closureRisk: false,
      },
      {
        id: 'odo-expediente',
        question: '¿Cada paciente firma historia clínica, odontograma y consentimiento informado?',
        hint: 'Crítico en extracciones, implantes, anestesia y ortodoncia.',
        weight: 13,
        riskSummary: 'Odontogramas o consentimientos incompletos',
        closureRisk: false,
      },
      {
        id: 'odo-pub',
        question: '¿Tu publicidad de diseño de sonrisa o implantes tiene Aviso/Permiso sanitario?',
        hint: 'Evita prometer resultados definitivos o usar títulos no registrados.',
        weight: 12,
        riskSummary: 'Publicidad odontológica sin respaldo COFEPRIS',
        closureRisk: false,
      },
    ],
  },
  {
    id: 'estetica',
    name: 'Clínica de Medicina Estética o Spa Médico',
    shortName: 'Medicina Estética',
    description: 'Procedimientos invasivos o mínimamente invasivos: toxina botulínica, rellenos, láser o cirugía estética.',
    authorization: {
      type: 'Aviso o Licencia según servicio',
      detail: 'Consultas/inyectables requieren Aviso; quirófano o cirugía ambulatoria exige Licencia Sanitaria.',
      authority: 'COFEPRIS · Alta vigilancia prioritaria',
    },
    responsableSanitario: {
      required: true,
      label: 'Obligatorio (Médico titulado y acreditado)',
      detail: 'No basta diploma de curso; los actos estéticos invasivos exigen perfil médico legal.',
    },
    publicidad: {
      requirement: 'Permiso o Aviso de Publicidad estrictamente vigilado en redes sociales.',
      riskNote: 'Es el giro #1 en suspensiones digitales y clausuras en Cancún y Villahermosa.',
    },
    rpbi: 'Generador obligatorio para agujas, jeringas, cartuchos y material contaminado con sangre.',
    noms: [
      { code: 'NOM-004-SSA3-2012', label: 'Expediente clínico y consentimiento' },
      { code: 'NOM-005-SSA3-2010', label: 'Equipamiento de consultorios' },
      { code: 'NOM-016-SSA3-2012', label: 'Quirófanos (si realiza cirugías)' },
    ],
    checklist: [
      {
        id: 'est-autorizacion',
        question: '¿Tienes la autorización exacta para los procedimientos que realizas (Aviso o Licencia)?',
        hint: 'Hacer liposucción, implantes o sedación con solo Aviso conlleva clausura inmediata.',
        weight: 26,
        riskSummary: 'Procedimientos invasivos sin Licencia Sanitaria',
        closureRisk: true,
      },
      {
        id: 'est-registro',
        question: '¿Todos tus inyectables (toxina, ácido hialurónico, enzimas) tienen Registro Sanitario y factura?',
        hint: 'Productos de importación irregular generan aseguramiento y sanción grave.',
        weight: 22,
        riskSummary: 'Insumos estéticos sin trazabilidad o registro COFEPRIS',
        closureRisk: true,
      },
      {
        id: 'est-medico',
        question: '¿Quien aplica procedimientos invasivos es médico con cédula y acreditación vigente?',
        hint: 'Cosmiatras o personal no médico no pueden realizar actos invasivos.',
        weight: 18,
        riskSummary: 'Personal sin cédula habilitante para actos invasivos',
        closureRisk: true,
      },
      {
        id: 'est-pub',
        question: '¿Cuentas con Aviso o Permiso de Publicidad para anuncios en Instagram, TikTok y web?',
        hint: 'Revisa promociones de “antes y después”, precios y testimonios.',
        weight: 14,
        riskSummary: 'Alto riesgo de multa o suspensión por publicidad digital',
        closureRisk: false,
      },
      {
        id: 'est-frio',
        question: '¿Registras temperatura diaria del refrigerador para biológicos/toxinas?',
        hint: 'Bitácora de red de frío calibrada y separada de alimentos.',
        weight: 10,
        riskSummary: 'Sin control documental de red de frío',
        closureRisk: false,
      },
      {
        id: 'est-rpbi',
        question: '¿Tienes contrato vigente de RPBI y consentimientos informados firmados por sesión?',
        hint: 'Documenta lote, marca y caducidad del producto aplicado en el expediente.',
        weight: 10,
        riskSummary: 'Falta trazabilidad de lote o contrato RPBI',
        closureRisk: false,
      },
    ],
  },
  {
    id: 'farmacia',
    name: 'Farmacia, Botica o Droguería',
    shortName: 'Farmacia',
    description: 'Dispensación de medicamentos con o sin receta, biológicos o controlados.',
    authorization: {
      type: 'Aviso o Licencia según servicio',
      detail: 'Aviso para medicamentos generales; Licencia Sanitaria obligatoria si maneja controlados, psicotrópicos o biológicos.',
      authority: 'COFEPRIS · COEPRIS Q. Roo · Salud Tabasco',
    },
    responsableSanitario: {
      required: true,
      label: 'Obligatorio en farmacias con Licencia',
      detail: 'QFB, farmacéutico o médico con título y presencia/supervisión documentada.',
    },
    publicidad: {
      requirement: 'Prohibida la publicidad dirigida al público para medicamentos de fracción I a IV.',
      riskNote: 'Solo productos de libre venta (OTC) admiten publicidad bajo aviso/permiso.',
    },
    rpbi: 'Protocolo para medicamentos caducos (programa de destrucción autorizada, no basura común).',
    noms: [
      { code: 'NOM-059-SSA1-2015', label: 'Buenas prácticas de fabricación (distribución afín)' },
      { code: 'NOM-220-SSA1-2016', label: 'Instalación y operación de farmacovigilancia' },
      { code: 'FEUM / Suplemento', label: 'Requisitos de operación de farmacias' },
    ],
    checklist: [
      {
        id: 'far-licencia',
        question: '¿Tienes Licencia Sanitaria si vendes antibióticos de alta especialidad, biológicos o controlados?',
        hint: 'Vender psicotrópicos o estupefacientes con solo Aviso implica clausura y aseguramiento.',
        weight: 26,
        riskSummary: 'Operación de medicamentos controlados sin Licencia',
        closureRisk: true,
      },
      {
        id: 'far-temp',
        question: '¿Registras temperatura y humedad diaria (ambiente y refrigerador) con termohigrómetro calibrado?',
        hint: 'Las zonas cálidas y húmedas (Tabasco y Q. Roo) son revisadas con rigor.',
        weight: 18,
        riskSummary: 'Control de temperatura/humedad incompleto o sin calibrar',
        closureRisk: true,
      },
      {
        id: 'far-recetas',
        question: '¿Resguardas recetas y llevas libro electrónico/físico para antibióticos y controlados?',
        hint: 'Toda salida debe cuadrar exacto con facturas de compra y recetas retenidas.',
        weight: 18,
        riskSummary: 'Descuadre en control de antibióticos o psicotrópicos',
        closureRisk: true,
      },
      {
        id: 'far-caducos',
        question: '¿Separas medicamentos caducos en área identificada con registro para destrucción?',
        hint: 'Nunca deben permanecer mezclados en anaquel de venta.',
        weight: 16,
        riskSummary: 'Riesgo de hallazgo de caducos en anaquel',
        closureRisk: true,
      },
      {
        id: 'far-pno',
        question: '¿Cuentas con Procedimientos Normalizados de Operación (PNO) firmados y actualizados?',
        hint: 'Incluye recepción, almacenamiento, contingencias eléctricas y farmacovigilancia.',
        weight: 12,
        riskSummary: 'PNO faltantes o desactualizados',
        closureRisk: false,
      },
      {
        id: 'far-proveedores',
        question: '¿Conservas licencias/avisos sanitarios de tus proveedores y facturas con lote?',
        hint: 'Protege contra sospechas de producto falsificado o mercado gris.',
        weight: 10,
        riskSummary: 'Documentación incompleta de trazabilidad de proveedores',
        closureRisk: false,
      },
    ],
  },
  {
    id: 'laboratorio',
    name: 'Laboratorio Clínico o de Diagnóstico',
    shortName: 'Laboratorio',
    description: 'Análisis clínicos, toma de muestras sanguíneas, microbiología o imagenología.',
    authorization: {
      type: 'Aviso de Funcionamiento',
      detail: 'Aviso de Funcionamiento y de Responsable Sanitario; imagenología puede requerir licencia específica.',
      authority: 'COFEPRIS · Autoridad Sanitaria Estatal',
    },
    responsableSanitario: {
      required: true,
      label: 'Obligatorio (QFB, QC o Médico especialista)',
      detail: 'Debe contar con título y cédula acorde al área clínica y estar inscrito.',
    },
    publicidad: {
      requirement: 'Aviso de Publicidad para paquetes de estudios, check-ups y campañas digitales.',
      riskNote: 'Las promociones de diagnóstico deben incluir aviso vigente y no inducir temor.',
    },
    rpbi: 'Generador Nivel II o III: sangre, cultivos, cepas, punzocortantes y patológicos con almacén temporal.',
    noms: [
      { code: 'NOM-007-SSA3-2011', label: 'Organización y funcionamiento de laboratorios clínicos' },
      { code: 'NOM-087-ECOL-SSA1-2002', label: 'Almacenamiento y recolección RPBI' },
      { code: 'NOM-004-SSA3-2012', label: 'Resguardo de reportes y expedientes' },
    ],
    checklist: [
      {
        id: 'lab-aviso',
        question: '¿Cuentas con Aviso de Funcionamiento y Responsable Sanitario vigentes y a la vista?',
        hint: 'Incluye sucursales o módulos exclusivos de toma de muestra.',
        weight: 22,
        riskSummary: 'Sucursal o laboratorio sin Aviso/Responsable vigente',
        closureRisk: true,
      },
      {
        id: 'lab-control',
        question: '¿Participas en programas de control de calidad interno y externo (NOM-007)?',
        hint: 'Indispensable acreditar calibración y mantenimiento preventivo de equipos.',
        weight: 20,
        riskSummary: 'Sin evidencia de control de calidad o calibración',
        closureRisk: false,
      },
      {
        id: 'lab-rpbi',
        question: '¿Tienes área de almacenamiento temporal de RPBI señalizada y contrato vigente?',
        hint: 'Verifica tiempos máximos de almacenamiento según nivel de generación.',
        weight: 20,
        riskSummary: 'Riesgo crítico en almacenamiento o retiro de RPBI',
        closureRisk: true,
      },
      {
        id: 'lab-reactivos',
        question: '¿Controlas caducidades y red de frío de reactivos químicos y biológicos?',
        hint: 'Registra lote, fecha de apertura y temperatura diaria.',
        weight: 16,
        riskSummary: 'Reactivos sin trazabilidad o fuera de temperatura',
        closureRisk: true,
      },
      {
        id: 'lab-manuales',
        question: '¿Tienes manuales de toma de muestra, bioseguridad y contingencias firmados?',
        hint: 'Debe incluir protocolo de accidentes con punzocortantes.',
        weight: 12,
        riskSummary: 'Falta documentación de bioseguridad (NOM-007)',
        closureRisk: false,
      },
      {
        id: 'lab-pub',
        question: '¿Tus campañas de paquetes de laboratorio tienen Aviso de Publicidad?',
        hint: 'Aplica a lonas, espectaculares, flyers y pauta en redes.',
        weight: 10,
        riskSummary: 'Campañas de check-up sin aviso sanitario',
        closureRisk: false,
      },
    ],
  },
  {
    id: 'hospital',
    name: 'Clínica con Quirófano u Hospital',
    shortName: 'Clínica / Hospital',
    description: 'Servicios médicos con actos quirúrgicos, obstétricos, urgencias u hospitalización.',
    authorization: {
      type: 'Licencia Sanitaria',
      detail: 'Licencia Sanitaria obligatoria previa a operación (y licencias adicionales para farmacia hospitalaria / rayos X / banco de sangre).',
      authority: 'COFEPRIS Federal',
    },
    responsableSanitario: {
      required: true,
      label: 'Obligatorio (Médico titulado inscrito)',
      detail: 'Responsable Sanitario ante COFEPRIS + comités hospitalarios obligatorios.',
    },
    publicidad: {
      requirement: 'Permiso/Aviso de Publicidad obligatorio para servicios médicos y especialidades.',
      riskNote: 'Las referencias a cirugías, urgencias o turismo médico requieren precisión normativa.',
    },
    rpbi: 'Generador Nivel III: almacén temporal techado/restringido, báscula, bitácoras y recolección frecuente.',
    noms: [
      { code: 'NOM-016-SSA3-2012', label: 'Infraestructura de hospitales y atención ambulatoria' },
      { code: 'NOM-004-SSA3-2012', label: 'Integración del expediente clínico' },
      { code: 'NOM-087-ECOL-SSA1-2002', label: 'Gestión integral de RPBI' },
    ],
    checklist: [
      {
        id: 'hos-licencia',
        question: '¿Cuentas con Licencia Sanitaria vigente que cubra quirófanos y hospitalización?',
        hint: 'Las ampliaciones de camas o quirófanos requieren modificación de licencia.',
        weight: 28,
        riskSummary: 'Quirófano u hospitalización sin Licencia Sanitaria exacta',
        closureRisk: true,
      },
      {
        id: 'hos-comites',
        question: '¿Tienes integrados y sesionando los comités obligatorios (Expediente, Calidad, IAAS)?',
        hint: 'Con actas firmadas de sesiones recientes y responsable de vigilancia.',
        weight: 16,
        riskSummary: 'Comités hospitalarios inactivos o sin actas',
        closureRisk: false,
      },
      {
        id: 'hos-rpbi',
        question: '¿Tu almacén temporal RPBI cumple NOM-087 y recolección de acuerdo con nivel III?',
        hint: 'Incluye refrigeración si almacenas patológicos y registro de peso.',
        weight: 18,
        riskSummary: 'Riesgo de suspensión por almacén o manifiestos RPBI',
        closureRisk: true,
      },
      {
        id: 'hos-farmacia',
        question: '¿La farmacia intrahospitalaria y el carro rojo cuentan con control estricto de caducos y lotes?',
        hint: 'Cualquier medicamento vencido en área crítica es observación grave.',
        weight: 16,
        riskSummary: 'Hallazgos críticos en carro rojo o farmacia hospitalaria',
        closureRisk: true,
      },
      {
        id: 'hos-infra',
        question: '¿Cuentas con bitácoras de mantenimiento de planta de luz, gases medicinales y autoclaves?',
        hint: 'Acredita continuidad de soporte vital ante inspecciones NOM-016.',
        weight: 12,
        riskSummary: 'Mantenimiento de gases/equipos críticos sin evidencia',
        closureRisk: false,
      },
      {
        id: 'hos-expediente',
        question: '¿Todos los egresos cuentan con nota quirúrgica, anestésica y consentimientos completos?',
        hint: 'Reduce contingencia sanitaria y de responsabilidad médica.',
        weight: 10,
        riskSummary: 'Expedientes quirúrgicos incompletos',
        closureRisk: false,
      },
    ],
  },
  {
    id: 'insumos',
    name: 'Distribuidora de Insumos o Dispositivos Médicos',
    shortName: 'Insumos / Dispositivos',
    description: 'Almacenes de acondicionamiento, distribución o comercialización de equipos e insumos para la salud.',
    authorization: {
      type: 'Aviso de Funcionamiento',
      detail: 'Aviso de Funcionamiento de almacén/distribuidora (Licencia si almacena medicamentos controlados o biológicos).',
      authority: 'COFEPRIS · Comisión de Autorización Sanitaria',
    },
    responsableSanitario: {
      required: true,
      label: 'Obligatorio según clase de insumo',
      detail: 'Exigible en almacenes de medicamentos, biológicos y dispositivos médicos regulados.',
    },
    publicidad: {
      requirement: 'Permiso de Publicidad si anuncia dispositivos o equipos dirigidos al público.',
      riskNote: 'No se pueden atribuir propiedades terapéuticas fuera del registro sanitario.',
    },
    rpbi: 'Generalmente no aplica salvo devoluciones contaminadas o áreas de servicio técnico.',
    noms: [
      { code: 'NOM-241-SSA1-2021', label: 'Buenas prácticas de fabricación de dispositivos médicos' },
      { code: 'NOM-137-SSA1-2008', label: 'Etiquetado de dispositivos médicos en español' },
      { code: 'NOM-240-SSA1-2012', label: 'Tecnovigilancia' },
    ],
    checklist: [
      {
        id: 'ins-aviso',
        question: '¿Tu bodega y razón social cuentan con Aviso o Licencia Sanitaria acorde al giro?',
        hint: 'Domicilio de almacenamiento y oficina deben coincidir con el registro.',
        weight: 24,
        riskSummary: 'Almacén operando sin autorización sanitaria vigente',
        closureRisk: true,
      },
      {
        id: 'ins-registros',
        question: '¿Todos los dispositivos e insumos cuentan con Registro Sanitario vigente y etiquetado en español?',
        hint: 'Sin etiqueta NOM-137 o registro vigente procede aseguramiento total.',
        weight: 24,
        riskSummary: 'Productos sin Registro Sanitario o sin etiqueta en español',
        closureRisk: true,
      },
      {
        id: 'ins-mapeo',
        question: '¿Tienes mapeo de temperatura/humedad del almacén y equipos calibrados?',
        hint: 'Incluye transporte refrigerado si distribuyes reactivos o biológicos.',
        weight: 16,
        riskSummary: 'Falta evidencia de control térmico en almacenaje',
        closureRisk: false,
      },
      {
        id: 'ins-tecno',
        question: '¿Cuentas con unidad y registro de Tecnovigilancia o Farmacovigilancia?',
        hint: 'Obligatorio para reportar incidentes adversos ante COFEPRIS.',
        weight: 14,
        riskSummary: 'Incumplimiento en unidad de tecno/farmacovigilancia',
        closureRisk: false,
      },
      {
        id: 'ins-pno',
        question: '¿Tus PNO cubren recepción, cuarentena, devoluciones y retiro de mercado (recall)?',
        hint: 'Área física delimitada para producto en cuarentena o rechazado.',
        weight: 12,
        riskSummary: 'PNO o delimitación física de cuarentena faltantes',
        closureRisk: false,
      },
      {
        id: 'ins-facturas',
        question: '¿Conservas trazabilidad completa de lotes entre proveedor, bodega y cliente final?',
        hint: 'Permite responder rápidamente requerimientos sanitarios.',
        weight: 10,
        riskSummary: 'Trazabilidad de lotes incompleta',
        closureRisk: false,
      },
    ],
  },
];

export interface SanitaryRiskEvaluation {
  establishment: SanitaryEstablishment;
  score: number;
  maxScore: number;
  compliancePercent: number;
  level: 'pendiente' | 'bajo' | 'medio' | 'alto';
  label: string;
  summary: string;
  redFlags: SanitaryChecklistItem[];
  closureAlert: boolean;
  answeredCount: number;
  totalQuestions: number;
}

export function evaluateSanitaryRisk(
  establishmentId: SanitaryEstablishmentId,
  answers: Record<string, ChecklistAnswer | undefined>
): SanitaryRiskEvaluation {
  const establishment =
    SANITARY_ESTABLISHMENTS.find((e) => e.id === establishmentId) ??
    SANITARY_ESTABLISHMENTS[0];

  const maxScore = establishment.checklist.reduce((sum, item) => sum + item.weight, 0);
  let score = 0;
  let answeredCount = 0;
  const redFlags: SanitaryChecklistItem[] = [];
  let closureAlert = false;

  for (const item of establishment.checklist) {
    const answer = answers[item.id];
    if (answer) {
      answeredCount += 1;
    }

    if (answer === 'si') {
      score += item.weight;
    } else if (answer === 'duda') {
      score += Math.round(item.weight * 0.4);
      redFlags.push(item);
      if (item.closureRisk) {
        closureAlert = true;
      }
    } else if (answer === 'no') {
      redFlags.push(item);
      if (item.closureRisk) {
        closureAlert = true;
      }
    }
  }

  // Sort red flags by closureRisk first, then highest weight
  redFlags.sort((a, b) => {
    if (a.closureRisk !== b.closureRisk) return a.closureRisk ? -1 : 1;
    return b.weight - a.weight;
  });

  const compliancePercent = maxScore > 0 ? Math.round((score / maxScore) * 100) : 0;

  let level: 'pendiente' | 'bajo' | 'medio' | 'alto';
  let label: string;
  let summary: string;

  if (answeredCount === 0) {
    level = 'pendiente';
    label = 'Pendiente de evaluar';
    summary =
      'Responde al menos un punto del checklist para calcular tu semáforo preventivo ante COFEPRIS / Autoridad Estatal.';
  } else if (closureAlert || (answeredCount === establishment.checklist.length && compliancePercent < 55)) {
    level = 'alto';
    label = 'Semáforo Rojo · Riesgo Alto de Sanción o Clausura';
    summary =
      'Se detectaron omisiones críticas en puntos prioritarios de verificación sanitaria. Conviene corregir y blindar documentalmente antes de una visita.';
  } else if (answeredCount < establishment.checklist.length) {
    level = 'medio';
    label = 'Diagnóstico en progreso';
    summary =
      'Responde todos los puntos del checklist para obtener una evaluación precisa de riesgo ante COFEPRIS / Autoridad Estatal.';
  } else if (redFlags.length > 0 || compliancePercent < 85) {
    level = 'medio';
    label = 'Semáforo Amarillo · Vulnerabilidades Moderadas';
    summary =
      'Tienes bases de cumplimiento, pero existen brechas que pueden derivar en actas de observación o multas administrativas en UMAs.';
  } else {
    level = 'bajo';
    label = 'Semáforo Verde · Cumplimiento Sólido';
    summary =
      'Tu respuesta indica un nivel preventivo sólido. Mantén actualizados avisos, bitácoras y evidencia ante eventuales visitas de vigilancia.';
  }

  return {
    establishment,
    score,
    maxScore,
    compliancePercent,
    level,
    label,
    summary,
    redFlags,
    closureAlert,
    answeredCount,
    totalQuestions: establishment.checklist.length,
  };
}

export interface SanitaryFineInfraction {
  id: string;
  title: string;
  article: string;
  minUma: number;
  maxUma: number;
  severity: 'Media' | 'Alta' | 'Crítica';
  closureRisk: boolean;
  example: string;
}

export const SANITARY_FINE_INFRACTIONS: SanitaryFineInfraction[] = [
  {
    id: 'sin_aviso_funcionamiento',
    title: 'Operar sin Aviso de Funcionamiento o sin actualizar domicilio',
    article: 'Art. 419 LGS',
    minUma: 200,
    maxUma: 2000,
    severity: 'Media',
    closureRisk: true,
    example: 'Consultorios, laboratorios o almacenes sin alta vigente ante COFEPRIS / estatal.',
  },
  {
    id: 'publicidad_sin_permiso',
    title: 'Publicidad médica o estética sin Aviso/Permiso COFEPRIS',
    article: 'Art. 419 / 422 LGS',
    minUma: 200,
    maxUma: 2000,
    severity: 'Media',
    closureRisk: false,
    example: 'Anuncios en Instagram, TikTok, Google o volantes con promociones o resultados garantizados.',
  },
  {
    id: 'expediente_clinico_nom004',
    title: 'Expediente clínico incompleto o sin consentimiento informado',
    article: 'Art. 419 / 420 LGS',
    minUma: 500,
    maxUma: 2000,
    severity: 'Media',
    closureRisk: false,
    example: 'Notas sin firma, falta historia clínica o ausencia de resguardo mínimo de 5 años.',
  },
  {
    id: 'sin_responsable_sanitario',
    title: 'Ausencia o falta de registro de Responsable Sanitario',
    article: 'Art. 420 LGS',
    minUma: 2000,
    maxUma: 6000,
    severity: 'Alta',
    closureRisk: false,
    example: 'No acreditar título/cédula del responsable o no reportar sustitución a tiempo.',
  },
  {
    id: 'rpbi_manejo_irregular',
    title: 'Manejo irregular de RPBI o sin contrato de recolección',
    article: 'Art. 420 LGS',
    minUma: 2000,
    maxUma: 6000,
    severity: 'Alta',
    closureRisk: true,
    example: 'Desechar punzocortantes en basura común, contenedores llenos o falta de manifiestos.',
  },
  {
    id: 'sin_licencia_sanitaria',
    title: 'Actos quirúrgicos, controlados o biológicos sin Licencia Sanitaria',
    article: 'Art. 421 LGS',
    minUma: 6000,
    maxUma: 12000,
    severity: 'Crítica',
    closureRisk: true,
    example: 'Quirófano, clínica estética invasiva o farmacia con psicotrópicos operando solo con Aviso.',
  },
  {
    id: 'medicamentos_caducos_controlados',
    title: 'Medicamentos caducos, sin registro o descontrol de psicotrópicos',
    article: 'Art. 421 LGS',
    minUma: 6000,
    maxUma: 12000,
    severity: 'Crítica',
    closureRisk: true,
    example: 'Insumos sin etiqueta en español, red de frío rota o recetas de controlados faltantes.',
  },
  {
    id: 'no_prevista_lgs',
    title: 'Otras infracciones a la LGS o reglamentos (supuesto general)',
    article: 'Art. 422 LGS',
    minUma: 500,
    maxUma: 16000,
    severity: 'Alta',
    closureRisk: false,
    example: 'Desacatos administrativos o incumplimientos normativos no listados en Arts. 419–421.',
  },
];

export interface SanitaryFineEstimate {
  items: SanitaryFineInfraction[];
  umaValue: number;
  multiplier: 1 | 2;
  totalMinUma: number;
  totalMaxUma: number;
  totalMinMxn: number;
  totalMaxMxn: number;
  hasClosureRisk: boolean;
  maxSeverity: 'Ninguna' | 'Media' | 'Alta' | 'Crítica';
}

export function calculateSanitaryFines(
  selectedIds: string[],
  rawUmaValue: number = DEFAULT_UMA_2026,
  isRecidivist: boolean = false
): SanitaryFineEstimate {
  const safeUma =
    Number.isFinite(rawUmaValue) && rawUmaValue > 0 ? rawUmaValue : DEFAULT_UMA_2026;
  const multiplier: 1 | 2 = isRecidivist ? 2 : 1;
  const selectedSet = new Set(selectedIds);
  const items = SANITARY_FINE_INFRACTIONS.filter((inf) => selectedSet.has(inf.id));

  const baseMinUma = items.reduce((sum, item) => sum + item.minUma, 0);
  const baseMaxUma = items.reduce((sum, item) => sum + item.maxUma, 0);

  const totalMinUma = baseMinUma * multiplier;
  const totalMaxUma = baseMaxUma * multiplier;
  const totalMinMxn = Math.round(totalMinUma * safeUma * 100) / 100;
  const totalMaxMxn = Math.round(totalMaxUma * safeUma * 100) / 100;
  const hasClosureRisk = items.some((i) => i.closureRisk);

  let maxSeverity: SanitaryFineEstimate['maxSeverity'] = 'Ninguna';
  if (items.some((i) => i.severity === 'Crítica')) {
    maxSeverity = 'Crítica';
  } else if (items.some((i) => i.severity === 'Alta')) {
    maxSeverity = 'Alta';
  } else if (items.length > 0) {
    maxSeverity = 'Media';
  }

  return {
    items,
    umaValue: safeUma,
    multiplier,
    totalMinUma,
    totalMaxUma,
    totalMinMxn,
    totalMaxMxn,
    hasClosureRisk,
    maxSeverity,
  };
}

export type CrisisScenarioId = 'verificacion' | 'clausura';

export interface CrisisStep {
  id: string;
  badge: string;
  title: string;
  detail: string;
  warning?: string;
}

export const CRISIS_PROTOCOL_STEPS: Record<CrisisScenarioId, CrisisStep[]> = {
  verificacion: [
    {
      id: 'ver-1',
      badge: 'Minuto 1',
      title: 'Exige la Orden de Verificación escrita y credencial vigente',
      detail:
        'Antes de permitir el acceso, verifica nombre exacto del establecimiento o persona, domicilio correcto, objeto y alcance de la visita, firma de autoridad competente y credencial oficial del verificador (Art. 399 LGS / Art. 63 LFPA).',
      warning: 'No permitas revisiones basadas únicamente en llamadas o avisos verbales.',
    },
    {
      id: 'ver-2',
      badge: 'Paso 2',
      title: 'Designa dos testigos de asistencia de tu confianza',
      detail:
        'La ley te concede el derecho de nombrar dos testigos presentes durante todo el recorrido. Si no los designas tú, los nombrará el verificador; prioriza personal administrativo o colegas presentes.',
    },
    {
      id: 'ver-3',
      badge: 'Paso 3',
      title: 'Acompaña el recorrido y entrega solo lo solicitado en la orden',
      detail:
        'Mantén calma y trato profesional. No entregues documentos que excedan el objeto de la orden ni firmes hojas en blanco o anexos sin revisar.',
    },
    {
      id: 'ver-4',
      badge: 'Paso 4',
      title: 'Cuida tus declaraciones durante la entrevista',
      detail:
        'No hagas suposiciones ni reconozcas infracciones técnicas en el momento. Si un documento está en trámite o en archivo externo, indícalo así de forma precisa.',
    },
    {
      id: 'ver-5',
      badge: 'Paso 5',
      title: 'Asienta observaciones e inconformidades en el propio acta',
      detail:
        'Antes de cerrar el acta, solicita el uso de la voz para manifestar aclaraciones, irregularidades en la visita o el estado real de documentos exhibidos.',
    },
    {
      id: 'ver-6',
      badge: 'Cierre',
      title: 'Exige copia legible del acta completa y firma solo si corresponde',
      detail:
        'Verifica que las copias sean legibles, con hora de cierre, sellos y firmas de testigos. Desde el día hábil siguiente inicia el conteo para ofrecer pruebas.',
    },
  ],
  clausura: [
    {
      id: 'cla-1',
      badge: 'Urgente',
      title: 'NUNCA rompas, cubras ni alteres sellos de suspensión o clausura',
      detail:
        'Desacatar una medida de seguridad sanitaria puede derivar en arresto hasta por 36 horas, duplicación de sanciones y responsabilidad penal (quebrantamiento de sellos).',
      warning: 'Si necesitas retirar expedientes o medicamentos perecederos, solicita autorización expresa por escrito.',
    },
    {
      id: 'cla-2',
      badge: 'Primeras 24 h',
      title: 'Resguarda la orden, el acta circunstanciada y fotos de los sellos',
      detail:
        'Identifica con exactitud qué autoridad impuso la medida (COFEPRIS federal, COEPRIS Quintana Roo o Dirección de Protección contra Riesgos Sanitarios de Tabasco), número de expediente y causal invocada.',
    },
    {
      id: 'cla-3',
      badge: '5 días hábiles',
      title: 'Presenta escrito de manifestaciones y pruebas (Art. 432 LGS)',
      detail:
        'Tienes un plazo breve de 5 días hábiles posteriores al acta de verificación para aportar pruebas, subsanar observaciones documentales y defender la proporcionalidad de la medida.',
    },
    {
      id: 'cla-4',
      badge: '15 días hábiles',
      title: 'Evalúa Recurso de Revisión o Juicio de Amparo Indirecto',
      detail:
        'Si existe falta de fundamentación, incompetencia de la autoridad o exceso en la clausura/aseguramiento, puede promoverse suspensión mediante amparo indirecto o recurso de revisión administrativo.',
    },
    {
      id: 'cla-5',
      badge: '30 días hábiles',
      title: 'Juicio Contencioso Administrativo contra resolución o multa',
      detail:
        'Una vez emitida la resolución sancionadora o multa en UMAs, procede impugnarla en juicio de nulidad ante el TFJA o el Tribunal Administrativo Estatal correspondiente.',
    },
  ],
};

export function formatMxnCurrency(amount: number): string {
  return new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatUmaNumber(amount: number): string {
  return new Intl.NumberFormat('es-MX', {
    maximumFractionDigits: 0,
  }).format(amount);
}
