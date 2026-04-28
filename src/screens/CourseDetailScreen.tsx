import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, ActivityIndicator,
  TouchableOpacity, Linking, RefreshControl,
} from 'react-native';
import { MoodleCourse } from '../types';
import { getActividadesCurso, getEventosCalendario, moodleEventsToCalendario } from '../services/moodleService';
import { useAuthStore } from '../store/authStore';
import * as SecureStore from 'expo-secure-store';
import { COLORS, SHADOWS } from '../theme';
import { Ionicons } from '@expo/vector-icons';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import MoodleWebView from '../components/MoodleWebView';

// Tipos que abren el browser externo (evaluaciones interactivas)
const ABRE_EXTERNO = new Set(['quiz', 'scorm', 'lesson']);

interface Props {
  course: MoodleCourse;
  onBack: () => void;
}

interface Actividad {
  id: number;
  name: string;
  modname: string;
  url?: string;
  description?: string;
  completiondata?: any;
  dates?: { label: string; timestamp: number }[];
}

interface Seccion {
  id: number;
  name: string;
  summary: string;
  modules: Actividad[];
}

const ICONOS_MOD: Record<string, keyof typeof Ionicons.glyphMap> = {
  assign:   'document-text-outline',
  quiz:     'help-circle-outline',
  forum:    'chatbubbles-outline',
  resource: 'document-outline',
  url:      'link-outline',
  page:     'reader-outline',
  folder:   'folder-outline',
  label:    'text-outline',
  choice:   'checkmark-circle-outline',
  feedback: 'star-outline',
  workshop: 'people-outline',
  zoom:     'videocam-outline',
};

export default function CourseDetailScreen({ course, onBack }: Props) {
  const { moodleToken } = useAuthStore();
  const [secciones, setSecciones] = useState<Seccion[]>([]);
  const [proximasEntregas, setProximasEntregas] = useState<{ titulo: string; fecha: string; hora: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [seccionAbierta, setSeccionAbierta] = useState<number | null>(0);
  const [webViewUrl, setWebViewUrl] = useState<string | null>(null);
  const [webViewTitle, setWebViewTitle] = useState('');
  const [moodleUser, setMoodleUser] = useState('');
  const [moodlePass, setMoodlePass] = useState('');

  useEffect(() => {
    SecureStore.getItemAsync('moodle_user').then(u => setMoodleUser(u || ''));
    SecureStore.getItemAsync('moodle_pass').then(p => setMoodlePass(p || ''));
  }, []);

  const cargar = async () => {
    try {
      const [contenido, eventos] = await Promise.allSettled([
        getActividadesCurso(moodleToken, course.id),
        getEventosCalendario(moodleToken, 90),
      ]);

      if (contenido.status === 'fulfilled') {
        const secs: Seccion[] = (contenido.value || []).map((s: any) => ({
          id: s.id,
          name: s.name || `Sección ${s.section}`,
          summary: stripHtml(s.summary || ''),
          modules: (s.modules || []).map((m: any) => ({
            id: m.id,
            name: m.name,
            modname: m.modname,
            url: m.url,
            description: stripHtml(m.description || ''),
            dates: m.dates || [],
          })),
        }));
        setSecciones(secs);
      }

      if (eventos.status === 'fulfilled') {
        const calendarioEventos = moodleEventsToCalendario(eventos.value as any[]);
        const delCurso = calendarioEventos
          .filter(e =>
            e.fecha >= new Date().toISOString().split('T')[0]
          )
          .slice(0, 8)
          .map(e => ({ titulo: e.titulo, fecha: e.fecha, hora: e.hora || '' }));
        setProximasEntregas(delCurso);
      }
    } catch (_) {}
    finally { setLoading(false); setRefreshing(false); }
  };

  useEffect(() => { cargar(); }, []);

  const campusUrl = `https://campusgrado.odontologia.uba.ar/course/view.php?id=${course.id}`;

  const abrirActividad = (mod: Actividad) => {
    if (!mod.url) return;
    if (ABRE_EXTERNO.has(mod.modname)) {
      // Evaluaciones → browser externo
      Linking.openURL(mod.url);
    } else {
      // Todo lo demás → WebView interno
      setWebViewTitle(mod.name);
      setWebViewUrl(mod.url);
    }
  };

  // Si hay una URL abierta, mostrar el WebView
  if (webViewUrl) {
    return (
      <MoodleWebView
        url={webViewUrl}
        title={webViewTitle}
        moodleUser={moodleUser}
        moodlePass={moodlePass}
        onClose={() => setWebViewUrl(null)}
      />
    );
  }

  return (
    <View style={styles.container}>
      {/* Header con botón volver */}
      <View style={styles.courseHeader}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn} activeOpacity={0.7}>
          <Ionicons name="arrow-back" size={22} color={COLORS.primary} />
          <Text style={styles.backText}>Volver</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => Linking.openURL(campusUrl)} style={styles.campusBtn}>
          <Text style={styles.campusBtnText}>Abrir en Campus</Text>
          <Ionicons name="open-outline" size={14} color={COLORS.primary} />
        </TouchableOpacity>
      </View>

      <View style={styles.courseTitle}>
        <Text style={styles.shortname}>{course.shortname}</Text>
        <Text style={styles.fullname}>{course.fullname}</Text>
        {course.progress !== undefined && course.progress !== null && (
          <View style={styles.progressRow}>
            <View style={styles.progressBar}>
              <View style={[styles.progressFill, { width: `${course.progress}%` as any }]} />
            </View>
            <Text style={styles.progressText}>{Math.round(course.progress)}% completado</Text>
          </View>
        )}
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={COLORS.primary} />
          <Text style={styles.loadingText}>Cargando contenido del curso...</Text>
        </View>
      ) : (
        <ScrollView
          style={styles.scroll}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); cargar(); }} tintColor={COLORS.primary} />}
        >
          {/* Próximas fechas */}
          {proximasEntregas.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>📅 Próximas fechas</Text>
              {proximasEntregas.map((e, i) => (
                <View key={i} style={[styles.fechaCard, SHADOWS.sm]}>
                  <View style={styles.fechaDot} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.fechaNombre} numberOfLines={2}>{e.titulo}</Text>
                    <Text style={styles.fechaFecha}>
                      {formatFecha(e.fecha)}{e.hora ? ` · ${e.hora}` : ''}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          )}

          {/* Secciones y actividades */}
          {secciones.filter(s => s.modules.length > 0 || s.summary).map((sec, idx) => (
            <View key={sec.id} style={styles.section}>
              <TouchableOpacity
                style={styles.seccionHeader}
                onPress={() => setSeccionAbierta(seccionAbierta === idx ? null : idx)}
                activeOpacity={0.8}
              >
                <Text style={styles.sectionTitle} numberOfLines={2}>{sec.name}</Text>
                <Ionicons
                  name={seccionAbierta === idx ? 'chevron-up' : 'chevron-down'}
                  size={18}
                  color={COLORS.textSecondary}
                />
              </TouchableOpacity>

              {sec.summary ? (
                <Text style={styles.seccionSummary}>{sec.summary}</Text>
              ) : null}

              {seccionAbierta === idx && sec.modules.map(mod => (
                <ActividadRow key={mod.id} actividad={mod} onPress={() => abrirActividad(mod)} />
              ))}
            </View>
          ))}

          {secciones.length === 0 && (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>No se encontró contenido para este curso.</Text>
              <TouchableOpacity onPress={() => Linking.openURL(campusUrl)} style={styles.openButton}>
                <Text style={styles.openButtonText}>Abrir en Campus</Text>
              </TouchableOpacity>
            </View>
          )}

          <View style={{ height: 32 }} />
        </ScrollView>
      )}
    </View>
  );
}

function ActividadRow({ actividad, onPress }: { actividad: Actividad; onPress: () => void }) {
  const icono = ICONOS_MOD[actividad.modname] || 'ellipse-outline';
  const tieneEnlace = !!actividad.url;
  const esEvaluacion = ABRE_EXTERNO.has(actividad.modname);

  const modLabel: Record<string, string> = {
    assign: 'Tarea', quiz: 'Cuestionario', forum: 'Foro', resource: 'Archivo',
    url: 'Enlace', page: 'Página', folder: 'Carpeta', label: 'Etiqueta',
    choice: 'Elección', feedback: 'Encuesta', workshop: 'Taller', zoom: 'Zoom',
  };

  return (
    <TouchableOpacity
      style={[styles.actividadRow, SHADOWS.sm]}
      onPress={tieneEnlace ? onPress : undefined}
      activeOpacity={tieneEnlace ? 0.75 : 1}
    >
      <View style={[styles.actividadIconBox, { backgroundColor: colorPorMod(actividad.modname) + '20' }]}>
        <Ionicons name={icono} size={18} color={colorPorMod(actividad.modname)} />
      </View>
      <View style={styles.actividadInfo}>
        <Text style={styles.actividadNombre} numberOfLines={2}>{actividad.name}</Text>
        <View style={styles.actividadTipoRow}>
          <Text style={styles.actividadTipo}>{modLabel[actividad.modname] || actividad.modname}</Text>
          {esEvaluacion && tieneEnlace && (
            <View style={styles.externoBadge}>
              <Ionicons name="open-outline" size={10} color={COLORS.warning} />
              <Text style={styles.externoText}>Abre en browser</Text>
            </View>
          )}
        </View>
        {actividad.dates?.map((d, i) => (
          <Text key={i} style={styles.actividadFecha}>
            {d.label}: {formatFecha(new Date(d.timestamp * 1000).toISOString().split('T')[0])}
          </Text>
        ))}
      </View>
      {tieneEnlace && (
        <Ionicons
          name={esEvaluacion ? 'open-outline' : 'chevron-forward'}
          size={16}
          color={COLORS.textSecondary}
        />
      )}
    </TouchableOpacity>
  );
}

function colorPorMod(mod: string): string {
  const colores: Record<string, string> = {
    assign: COLORS.warning, quiz: COLORS.danger, forum: COLORS.info,
    resource: COLORS.textSecondary, url: COLORS.primary, page: COLORS.accent,
    zoom: '#2D8CFF',
  };
  return colores[mod] || COLORS.textSecondary;
}

function formatFecha(iso: string): string {
  try {
    const [y, m, d] = iso.split('-');
    const date = new Date(Number(y), Number(m) - 1, Number(d));
    return format(date, "d 'de' MMM", { locale: es });
  } catch { return iso; }
}

function stripHtml(html: string): string {
  return html.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').trim();
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  courseHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 10,
    backgroundColor: COLORS.card, borderBottomWidth: 1, borderBottomColor: COLORS.border,
  },
  backBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  backText: { color: COLORS.primary, fontSize: 15, fontWeight: '600' },
  campusBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  campusBtnText: { color: COLORS.primary, fontSize: 13 },
  courseTitle: {
    backgroundColor: COLORS.primary, padding: 20, paddingBottom: 24,
  },
  shortname: { fontSize: 12, color: 'rgba(255,255,255,0.7)', fontWeight: '600', marginBottom: 4 },
  fullname: { fontSize: 18, fontWeight: '800', color: '#fff', lineHeight: 24 },
  progressRow: { marginTop: 12 },
  progressBar: {
    height: 5, backgroundColor: 'rgba(255,255,255,0.3)', borderRadius: 3, overflow: 'hidden',
  },
  progressFill: { height: '100%', backgroundColor: '#fff', borderRadius: 3 },
  progressText: { fontSize: 11, color: 'rgba(255,255,255,0.8)', marginTop: 4 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingVertical: 40 },
  loadingText: { marginTop: 12, color: COLORS.textSecondary, fontSize: 13 },
  scroll: { flex: 1 },
  section: {
    backgroundColor: COLORS.card, marginHorizontal: 16, marginTop: 12,
    borderRadius: 14, overflow: 'hidden', ...SHADOWS.sm,
  },
  seccionHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    padding: 14,
  },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: COLORS.text, flex: 1, marginRight: 8 },
  seccionSummary: { fontSize: 13, color: COLORS.textSecondary, paddingHorizontal: 14, paddingBottom: 10 },
  actividadRow: {
    flexDirection: 'row', alignItems: 'center', padding: 12,
    borderTopWidth: 1, borderTopColor: COLORS.border,
  },
  actividadIconBox: {
    width: 36, height: 36, borderRadius: 10,
    alignItems: 'center', justifyContent: 'center', marginRight: 12,
  },
  actividadInfo: { flex: 1 },
  actividadNombre: { fontSize: 14, fontWeight: '600', color: COLORS.text },
  actividadTipoRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
  actividadTipo: { fontSize: 11, color: COLORS.textSecondary },
  actividadFecha: { fontSize: 11, color: COLORS.warning, marginTop: 2 },
  externoBadge: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  externoText: { fontSize: 10, color: COLORS.warning },
  fechaCard: {
    flexDirection: 'row', alignItems: 'center', padding: 12,
    borderTopWidth: 1, borderTopColor: COLORS.border,
  },
  fechaDot: {
    width: 8, height: 8, borderRadius: 4,
    backgroundColor: COLORS.danger, marginRight: 12,
  },
  fechaNombre: { fontSize: 14, fontWeight: '600', color: COLORS.text },
  fechaFecha: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  emptyCard: {
    margin: 16, backgroundColor: COLORS.card, borderRadius: 14,
    padding: 32, alignItems: 'center', ...SHADOWS.sm,
  },
  emptyText: { color: COLORS.textSecondary, fontSize: 14, textAlign: 'center', marginBottom: 16 },
  openButton: {
    backgroundColor: COLORS.primary, borderRadius: 10, paddingHorizontal: 20, paddingVertical: 10,
  },
  openButtonText: { color: '#fff', fontWeight: '700', fontSize: 14 },
});
