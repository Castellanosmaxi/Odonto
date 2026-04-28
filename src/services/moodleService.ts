import axios from 'axios';
import { MoodleCourse, MoodleEvent, EventoCalendario } from '../types';

const BASE_URL = 'https://campusgrado.odontologia.uba.ar';
const WS_URL = `${BASE_URL}/webservice/rest/server.php`;

const client = axios.create({
  baseURL: BASE_URL,
  timeout: 15000,
  headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
});

export interface MoodleSession {
  token: string;
  userId: number;
  fullName: string;
  siteUrl: string;
}

export async function moodleLogin(username: string, password: string): Promise<MoodleSession> {
  const params = new URLSearchParams();
  params.append('username', username);
  params.append('password', password);
  params.append('service', 'moodle_mobile_app');

  const tokenRes = await client.post('/login/token.php', params.toString());

  if (tokenRes.data.error) {
    throw new Error(tokenRes.data.error || 'Error al iniciar sesión en el Campus.');
  }

  const token: string = tokenRes.data.token;

  const siteInfo = await wsCall(token, 'core_webservice_get_site_info', {});

  return {
    token,
    userId: siteInfo.userid,
    fullName: siteInfo.fullname,
    siteUrl: siteInfo.siteurl,
  };
}

async function wsCall(token: string, wsfunction: string, params: Record<string, any>) {
  const body = new URLSearchParams();
  body.append('wstoken', token);
  body.append('wsfunction', wsfunction);
  body.append('moodlewsrestformat', 'json');

  for (const [k, v] of Object.entries(params)) {
    body.append(k, String(v));
  }

  const response = await client.post(WS_URL, body.toString());

  if (response.data?.exception) {
    throw new Error(response.data.message || response.data.exception);
  }

  return response.data;
}

export async function getMisCursos(token: string, userId: number): Promise<MoodleCourse[]> {
  const data = await wsCall(token, 'core_enrol_get_users_courses', { userid: userId });
  return (data || []).map((c: any) => ({
    id: c.id,
    fullname: c.fullname,
    shortname: c.shortname,
    summary: stripHtml(c.summary || ''),
    progress: c.progress,
    lastaccess: c.lastaccess,
    courseimage: c.courseimage,
  }));
}

export async function getEventosCalendario(
  token: string,
  diasAdelante = 90
): Promise<MoodleEvent[]> {
  const ahora = Math.floor(Date.now() / 1000);
  const hasta = ahora + diasAdelante * 86400;

  const data = await wsCall(token, 'core_calendar_get_action_events_by_timesort', {
    timesortfrom: ahora,
    timesortto: hasta,
    limitnum: 50,
  });

  const events: any[] = data?.events || [];

  return events.map((e: any) => ({
    id: e.id,
    name: e.name,
    description: stripHtml(e.description || ''),
    timestart: e.timestart,
    timeduration: e.timeduration,
    courseid: e.course?.id,
    coursename: e.course?.fullname,
    eventtype: e.eventtype,
    url: e.url,
  }));
}

export async function getActividadesCurso(token: string, courseId: number) {
  const data = await wsCall(token, 'core_course_get_contents', { courseid: courseId });
  return data || [];
}

export async function getCalendarioMes(
  token: string,
  year: number,
  month: number
): Promise<MoodleEvent[]> {
  const data = await wsCall(token, 'core_calendar_get_calendar_monthly_view', {
    year,
    month,
  });

  const weeks: any[] = data?.weeks || [];
  const events: MoodleEvent[] = [];

  for (const week of weeks) {
    for (const day of week.days || []) {
      for (const event of day.events || []) {
        events.push({
          id: event.id,
          name: event.name,
          description: stripHtml(event.description || ''),
          timestart: event.timestart || 0,
          timeduration: event.timeduration || 0,
          courseid: event.course?.id,
          coursename: event.course?.fullname,
          eventtype: event.eventtype,
          url: event.url || '',
        });
      }
    }
  }

  return events;
}

export function moodleEventsToCalendario(events: MoodleEvent[]): EventoCalendario[] {
  return events.map(e => {
    const fecha = new Date(e.timestart * 1000);
    const fechaStr = fecha.toISOString().split('T')[0];
    const hora = fecha.toTimeString().slice(0, 5);

    let tipo: EventoCalendario['tipo'] = 'evento';
    const nameLower = e.name.toLowerCase();
    if (nameLower.includes('parcial') || nameLower.includes('examen') || nameLower.includes('final')) {
      tipo = 'examen';
    } else if (nameLower.includes('entrega') || nameLower.includes('tarea')) {
      tipo = 'entrega';
    }

    return {
      id: `moodle-${e.id}`,
      titulo: e.name,
      fecha: fechaStr,
      hora,
      descripcion: e.description,
      tipo,
      origen: 'moodle',
      color: colorPorTipo(tipo),
    };
  });
}

function colorPorTipo(tipo: EventoCalendario['tipo']): string {
  switch (tipo) {
    case 'examen': return '#E53935';
    case 'entrega': return '#FB8C00';
    case 'clase': return '#1E88E5';
    default: return '#43A047';
  }
}

function stripHtml(html: string): string {
  return html.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').trim();
}
