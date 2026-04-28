import axios from 'axios';
import { HistoriaAcademica, Cursada, ExamenFecha, Materia } from '../types';

const BASE_URL = 'https://ag.odontologia.uba.ar';

// En React Native, el stack HTTP nativo (NSURLSession en iOS, OkHttp en Android)
// gestiona las cookies automáticamente igual que un browser cuando se usa
// withCredentials: true. No hace falta manejarlas a mano.
const client = axios.create({
  baseURL: BASE_URL,
  timeout: 20000,
  withCredentials: true,
  maxRedirects: 10,
  headers: {
    'User-Agent': 'Mozilla/5.0 (Linux; Android 12) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36',
    'Accept': 'text/html,application/xhtml+xml,*/*;q=0.8',
    'Accept-Language': 'es-AR,es;q=0.9',
    'Content-Type': 'application/x-www-form-urlencoded',
    'Origin': BASE_URL,
    'Referer': `${BASE_URL}/acceso`,
  },
});

// ── Login ─────────────────────────────────────────────────────────────────────

export async function guaraniLogin(usuario: string, password: string): Promise<string> {
  const params = new URLSearchParams();
  params.append('usuario', usuario);
  params.append('password', password);
  params.append('login', 'Ingresar');

  const response = await client.post('/acceso?auth=form', params.toString(), {
    validateStatus: s => s < 500,
  });

  const body = typeof response.data === 'string' ? response.data : '';

  if (
    /El nombre de usuario es requerido|La contrase.*a es requerida|usuario.*incorrecto|clave.*incorrecta|datos incorrectos/i.test(body) ||
    (response.status === 200 && body.includes('guarani_form_login'))
  ) {
    throw new Error('Usuario o contraseña incorrectos.');
  }

  const finalUrl: string = (response.request as any)?.responseURL || '';
  const loginOk = finalUrl.includes('inicio_alumno') || body.includes('inicio_alumno');

  if (!loginOk) {
    throw new Error('No se pudo verificar el inicio de sesión. Revisá tu conexión.');
  }

  // Las cookies quedaron en el store nativo — devolvemos un marcador
  return 'session_ok';
}

// ── Fetchers ──────────────────────────────────────────────────────────────────

// URL exacta capturada desde DevTools — "Historia completa" con todos los filtros
const HISTORIA_URL =
  '/historia_academica/?checks=PromocionA,RegularidadA,RegularidadR,RegularidadU,EnCurso,ExamenA,ExamenR,ExamenU,EquivalenciaA,EquivalenciaR,AprobResA,CreditosA,&modo=materia&param_modo=&e_cu=A&e_ex=A&e_re=A';

// Request AJAX igual al que hace el frontend — respuesta: { cont: "<html tabla>" }
async function fetchAjax(rawUrl: string): Promise<string> {
  try {
    const res = await client.get(rawUrl, {
      headers: {
        'X-Requested-With': 'XMLHttpRequest',
        'Accept': 'application/json, text/javascript, */*',
        'Referer': `${BASE_URL}/inicio_alumno`,
      },
      validateStatus: s => s < 500,
    });
    if (res.status !== 200) return '';
    if (res.data?.cont)    return String(res.data.cont);
    if (res.data?.content) return String(res.data.content);
    if (typeof res.data === 'string') return res.data;
    return '';
  } catch (e) {
    console.warn('[Guaraní] fetchAjax error:', rawUrl, e);
    return '';
  }
}

async function fetchPage(url: string): Promise<string> {
  try {
    const res = await client.get(url, {
      headers: { Referer: `${BASE_URL}/inicio_alumno` },
      validateStatus: s => s < 500,
    });
    const html = typeof res.data === 'string' ? res.data : '';
    if (res.status === 200 && html && !html.includes('guarani_form_login')) return html;
    return '';
  } catch (e) {
    console.warn('[Guaraní] fetchPage error:', url, e);
    return '';
  }
}

// ── Datos académicos (el parámetro _cookies se ignora — lo maneja el stack nativo)

export async function getHistoriaAcademica(_cookies: string): Promise<HistoriaAcademica> {
  await fetchPage('/historia_academica?co=1');
  const html = await fetchAjax(HISTORIA_URL);
  if (html && html.length > 200) return parseHistoriaAcademica(html);
  const pageHtml = await fetchPage('/historia_academica');
  return parseHistoriaAcademica(extractPageletContent(pageHtml) || pageHtml);
}

export async function getMisCursadas(_cookies: string): Promise<Cursada[]> {
  const html = await fetchAjax('/cursada/?modo=materia&param_modo=');
  if (html && html.length > 100) return parseCursadas(html);
  const pageHtml = await fetchPage('/cursada');
  return parseCursadas(extractPageletContent(pageHtml) || pageHtml);
}

export async function getMisExamenes(_cookies: string): Promise<ExamenFecha[]> {
  const [examenHtml, calendarioHtml, inscripcionesHtml] = await Promise.all([
    fetchAjax('/examen/?modo=materia&param_modo='),
    fetchPage('/calendario'),
    fetchPage('/inscripciones'),
  ]);
  const combined = [
    examenHtml,
    extractPageletContent(calendarioHtml) || calendarioHtml,
    extractPageletContent(inscripcionesHtml) || inscripcionesHtml,
  ].join('\n');
  return parseExamenes(combined);
}

export async function getHorariosCursadas(_cookies: string): Promise<Cursada[]> {
  const html = await fetchPage('/horarios_cursadas');
  return parseCursadas(extractPageletContent(html) || html);
}

// ── Pagelets ──────────────────────────────────────────────────────────────────

function extractPageletContent(html: string): string {
  const results: string[] = [];
  const blockRegex = /on_arrival\(\s*\{([\s\S]*?)\}\s*\)/g;
  let block;
  while ((block = blockRegex.exec(html)) !== null) {
    const body = block[1];
    const contentMatch = body.match(/"content"\s*:\s*"((?:[^"\\]|\\.)*)"/);
    if (contentMatch) {
      results.push(
        contentMatch[1]
          .replace(/\\"/g, '"')
          .replace(/\\n/g, '\n')
          .replace(/\\r/g, '')
          .replace(/\\t/g, ' ')
          .replace(/\\\//g, '/')
      );
    }
  }
  return results.join('\n');
}

// ── Parsers ───────────────────────────────────────────────────────────────────

function parseHistoriaAcademica(html: string): HistoriaAcademica {
  const materias: Materia[] = [];
  let promedio = 0;
  let promedioConAplazos = 0;

  const rowRegex = /<tr[^>]*>([\s\S]*?)<\/tr>/gi;
  const cellRegex = /<td[^>]*>([\s\S]*?)<\/td>/gi;
  const rows = html.match(rowRegex) || [];

  for (const row of rows) {
    const cells: string[] = [];
    let m;
    while ((m = cellRegex.exec(row)) !== null) cells.push(stripHtml(m[1]).trim());
    cellRegex.lastIndex = 0;

    if (cells.length >= 2 && cells[0] && !/código|materia|estado|acción/i.test(cells[0])) {
      const nota = parseFloat(cells[3] || cells[2] || '');
      materias.push({
        id: cells[0],
        codigo: cells[0],
        nombre: cells[1] || 'Sin nombre',
        estado: determinarEstado(cells[2] || '', nota),
        nota: isNaN(nota) ? undefined : nota,
        periodo: cells[4],
      });
    }
  }

  const m1 = html.match(/promedio[^:]*:\s*([\d,.]+)/i);
  if (m1) promedio = parseFloat(m1[1].replace(',', '.'));
  const m2 = html.match(/con aplazos[^:]*:\s*([\d,.]+)/i);
  if (m2) promedioConAplazos = parseFloat(m2[1].replace(',', '.'));

  if (!promedio) {
    const notas = materias.filter(m => m.nota).map(m => m.nota as number);
    if (notas.length) promedio = notas.reduce((a, b) => a + b, 0) / notas.length;
  }

  return {
    materias,
    promedio: Math.round(promedio * 100) / 100,
    promedioConAplazos: Math.round(promedioConAplazos * 100) / 100,
    materiasAprobadas:  materias.filter(m => m.estado === 'aprobada').length,
    materiasDesaprobadas: materias.filter(m => m.estado === 'desaprobada').length,
    materiasCursando:   materias.filter(m => m.estado === 'cursando').length,
  };
}

function parseCursadas(html: string): Cursada[] {
  const cursadas: Cursada[] = [];
  const rowRegex = /<tr[^>]*>([\s\S]*?)<\/tr>/gi;
  const cellRegex = /<td[^>]*>([\s\S]*?)<\/td>/gi;
  const rows = html.match(rowRegex) || [];
  for (const row of rows) {
    const cells: string[] = [];
    let m;
    while ((m = cellRegex.exec(row)) !== null) cells.push(stripHtml(m[1]).trim());
    cellRegex.lastIndex = 0;
    if (cells.length >= 2 && cells[0] && !/código|materia|cursada/i.test(cells[0])) {
      cursadas.push({ id: cells[0], codigo: cells[0], nombre: cells[1] || 'Sin nombre', docente: cells[2], horario: cells[3] });
    }
  }
  return cursadas;
}

function parseExamenes(html: string): ExamenFecha[] {
  const examenes: ExamenFecha[] = [];
  const rowRegex = /<tr[^>]*>([\s\S]*?)<\/tr>/gi;
  const cellRegex = /<td[^>]*>([\s\S]*?)<\/td>/gi;
  const rows = html.match(rowRegex) || [];
  for (const row of rows) {
    const cells: string[] = [];
    let m;
    while ((m = cellRegex.exec(row)) !== null) cells.push(stripHtml(m[1]).trim());
    cellRegex.lastIndex = 0;
    const fechaCell = cells.find(c => /\d{2}\/\d{2}\/\d{4}/.test(c));
    if (fechaCell && cells.length >= 2) {
      const [d, mo, y] = fechaCell.split('/');
      examenes.push({
        id: `guarani-${cells[0]}-${fechaCell}`,
        materia: cells[0],
        fecha: `${y}-${mo}-${d}`,
        hora: cells.find(c => /^\d{2}:\d{2}/.test(c)) || '',
        aula: cells[cells.length - 1] || '',
        tipo: 'final',
        origen: 'guarani',
      });
    }
  }
  return examenes;
}

function determinarEstado(texto: string, nota: number): Materia['estado'] {
  const t = texto.toLowerCase();
  if (t.includes('aprobado') || t.includes('aprobada') || t.includes('promocion')) return 'aprobada';
  if (t.includes('desaprobado') || t.includes('aplazado') || t.includes('aplazo'))  return 'desaprobada';
  if (t.includes('cursando') || t.includes('en curso') || t.includes('encurso'))    return 'cursando';
  if (t.includes('libre') || t.includes('ausente'))                                 return 'libre';
  if (!isNaN(nota) && nota > 0) return nota >= 4 ? 'aprobada' : 'desaprobada';
  return 'pendiente';
}

function stripHtml(html: string): string {
  return html
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&#\d+;/g, '').trim();
}
