// Plan de Estudios - Odontología UBA
// Fuente: http://odontologia.uba.ar/?page_id=14648
// Este archivo se puede actualizar con el plan real

export interface Materiaplan {
  id: string;
  nombre: string;
  anio: number;
  cuatrimestre: 1 | 2 | 'anual';
  correlativas: string[];   // ids de materias requeridas
  cargaHoraria?: number;    // horas totales
  tipo?: 'obligatoria' | 'optativa';
}

// ─────────────────────────────────────────────────────────────────
// PLAN PROVISIONAL — reemplazar con el plan real de la facultad
// ─────────────────────────────────────────────────────────────────
export const PLAN_ESTUDIOS: Materiaplan[] = [
  // 1° AÑO
  { id: '1A1', nombre: 'Biología Celular e Histología General',     anio: 1, cuatrimestre: 1, correlativas: [] },
  { id: '1A2', nombre: 'Química Biológica General',                  anio: 1, cuatrimestre: 1, correlativas: [] },
  { id: '1A3', nombre: 'Anatomía',                                   anio: 1, cuatrimestre: 1, correlativas: [] },
  { id: '1B1', nombre: 'Histología y Embriología Especial',          anio: 1, cuatrimestre: 2, correlativas: ['1A1'] },
  { id: '1B2', nombre: 'Bioquímica',                                  anio: 1, cuatrimestre: 2, correlativas: ['1A2'] },
  { id: '1B3', nombre: 'Fisiología General',                         anio: 1, cuatrimestre: 2, correlativas: ['1A1', '1A2'] },

  // 2° AÑO
  { id: '2A1', nombre: 'Anatomía Cefálica',                          anio: 2, cuatrimestre: 1, correlativas: ['1A3'] },
  { id: '2A2', nombre: 'Microbiología y Parasitología',              anio: 2, cuatrimestre: 1, correlativas: ['1A1', '1A2'] },
  { id: '2A3', nombre: 'Fisiología Especial',                        anio: 2, cuatrimestre: 1, correlativas: ['1B3'] },
  { id: '2B1', nombre: 'Patología General y Estomatológica',         anio: 2, cuatrimestre: 2, correlativas: ['1B1', '1B2', '2A2'] },
  { id: '2B2', nombre: 'Farmacología General y Aplicada',            anio: 2, cuatrimestre: 2, correlativas: ['1B2', '1B3'] },
  { id: '2B3', nombre: 'Materiales Dentales',                        anio: 2, cuatrimestre: 2, correlativas: ['1A2'] },

  // 3° AÑO
  { id: '3A1', nombre: 'Clínica de Odontología Integral Adultos I',  anio: 3, cuatrimestre: 1, correlativas: ['2A1', '2B1', '2B2', '2B3'] },
  { id: '3A2', nombre: 'Cirugía y Anestesiología I',                 anio: 3, cuatrimestre: 1, correlativas: ['2A1', '2A2', '2B2'] },
  { id: '3A3', nombre: 'Radiología',                                 anio: 3, cuatrimestre: 1, correlativas: ['2A1'] },
  { id: '3B1', nombre: 'Clínica de Odontología Integral Adultos II', anio: 3, cuatrimestre: 2, correlativas: ['3A1'] },
  { id: '3B2', nombre: 'Cirugía y Anestesiología II',                anio: 3, cuatrimestre: 2, correlativas: ['3A2'] },
  { id: '3B3', nombre: 'Periodoncia I',                              anio: 3, cuatrimestre: 2, correlativas: ['3A1'] },

  // 4° AÑO
  { id: '4A1', nombre: 'Clínica de Prótesis I',                      anio: 4, cuatrimestre: 1, correlativas: ['3B1', '3B3'] },
  { id: '4A2', nombre: 'Clínica de Ortodoncia I',                    anio: 4, cuatrimestre: 1, correlativas: ['3B1'] },
  { id: '4A3', nombre: 'Odontología Preventiva y Social',            anio: 4, cuatrimestre: 1, correlativas: ['3A1'] },
  { id: '4B1', nombre: 'Clínica de Prótesis II',                     anio: 4, cuatrimestre: 2, correlativas: ['4A1'] },
  { id: '4B2', nombre: 'Clínica de Ortodoncia II',                   anio: 4, cuatrimestre: 2, correlativas: ['4A2'] },
  { id: '4B3', nombre: 'Periodoncia II',                             anio: 4, cuatrimestre: 2, correlativas: ['3B3'] },

  // 5° AÑO
  { id: '5A1', nombre: 'Clínica Integrada del Adulto I',             anio: 5, cuatrimestre: 1, correlativas: ['4A1', '4A3', '3B2'] },
  { id: '5A2', nombre: 'Odontología Infanto Juvenil',                anio: 5, cuatrimestre: 1, correlativas: ['4A3'] },
  { id: '5A3', nombre: 'Psicología y Bioética',                      anio: 5, cuatrimestre: 1, correlativas: ['4A3'] },
  { id: '5B1', nombre: 'Clínica Integrada del Adulto II',            anio: 5, cuatrimestre: 2, correlativas: ['5A1'] },
  { id: '5B2', nombre: 'Práctica Final Obligatoria',                 anio: 5, cuatrimestre: 2, correlativas: ['5A1', '5A2', '5A3'] },
  { id: '5B3', nombre: 'Gestión en Salud Bucal',                     anio: 5, cuatrimestre: 2, correlativas: ['5A3'] },
];

export const TOTAL_ANIOS = 5;
export const MATERIAS_POR_ANIO = (anio: number) =>
  PLAN_ESTUDIOS.filter(m => m.anio === anio);
