export interface GuaraniCredentials {
  usuario: string;
  clave: string;
}

export interface MoodleCredentials {
  username: string;
  password: string;
}

export interface AuthState {
  guaraniLoggedIn: boolean;
  moodleLoggedIn: boolean;
  guaraniCookies: string;
  moodleToken: string;
  moodleUserId: number;
  credentials: {
    guarani: GuaraniCredentials;
    moodle: MoodleCredentials;
  };
}

export interface Materia {
  id: string;
  nombre: string;
  codigo: string;
  estado: 'aprobada' | 'desaprobada' | 'cursando' | 'libre' | 'pendiente';
  nota?: number;
  anio?: number;
  periodo?: string;
  fechaExamen?: string;
}

export interface HistoriaAcademica {
  materias: Materia[];
  promedio: number;
  promedioConAplazos: number;
  materiasAprobadas: number;
  materiasDesaprobadas: number;
  materiasCursando: number;
}

export interface Cursada {
  id: string;
  nombre: string;
  codigo: string;
  docente?: string;
  horario?: string;
  aula?: string;
  diasHorario?: HorarioDia[];
}

export interface HorarioDia {
  dia: string;
  horaInicio: string;
  horaFin: string;
  aula: string;
}

export interface ExamenFecha {
  id: string;
  materia: string;
  fecha: string;
  hora: string;
  aula: string;
  tipo: 'parcial' | 'final' | 'recuperatorio' | 'otro';
  origen: 'guarani' | 'moodle';
}

export interface EventoCalendario {
  id: string;
  titulo: string;
  fecha: string;
  hora?: string;
  descripcion?: string;
  tipo: 'examen' | 'entrega' | 'clase' | 'evento';
  origen: 'guarani' | 'moodle' | 'local';
  color: string;
}

export interface MoodleCourse {
  id: number;
  fullname: string;
  shortname: string;
  summary: string;
  courseimage?: string;
  progress?: number;
  lastaccess?: number;
}

export interface MoodleEvent {
  id: number;
  name: string;
  description: string;
  timestart: number;
  timeduration: number;
  courseid?: number;
  coursename?: string;
  eventtype: string;
  url: string;
}
