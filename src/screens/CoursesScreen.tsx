import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, ActivityIndicator,
  TouchableOpacity, RefreshControl,
} from 'react-native';
import { useAuthStore } from '../store/authStore';
import { getMisCursadas } from '../services/guaraniService';
import { getMisCursos } from '../services/moodleService';
import { Cursada, MoodleCourse } from '../types';
import { COLORS, SHADOWS } from '../theme';
import CourseDetailScreen from './CourseDetailScreen';

export default function CoursesScreen() {
  const { guaraniCookies, moodleToken, moodleUserId, guaraniLoggedIn, moodleLoggedIn } = useAuthStore();
  const [cursadas, setCursadas] = useState<Cursada[]>([]);
  const [cursosMoodle, setCursosMoodle] = useState<MoodleCourse[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [tab, setTab] = useState<'guarani' | 'campus'>('guarani');
  const [cursoSeleccionado, setCursoSeleccionado] = useState<MoodleCourse | null>(null);

  const cargar = async () => {
    const [curGuarani, curMoodle] = await Promise.allSettled([
      guaraniLoggedIn ? getMisCursadas(guaraniCookies) : Promise.resolve([]),
      moodleLoggedIn ? getMisCursos(moodleToken, moodleUserId) : Promise.resolve([]),
    ]);
    if (curGuarani.status === 'fulfilled') setCursadas(curGuarani.value as Cursada[]);
    if (curMoodle.status === 'fulfilled') setCursosMoodle(curMoodle.value as MoodleCourse[]);
    setLoading(false);
    setRefreshing(false);
  };

  useEffect(() => { cargar(); }, []);

  // Si hay un curso seleccionado, mostrar el detalle
  if (cursoSeleccionado) {
    return (
      <CourseDetailScreen
        course={cursoSeleccionado}
        onBack={() => setCursoSeleccionado(null)}
      />
    );
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Cargando materias...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.tabBar}>
        <TouchableOpacity
          style={[styles.tab, tab === 'guarani' && styles.tabActive]}
          onPress={() => setTab('guarani')}
        >
          <Text style={[styles.tabText, tab === 'guarani' && styles.tabTextActive]}>
            Guaraní ({cursadas.length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, tab === 'campus' && styles.tabActive]}
          onPress={() => setTab('campus')}
        >
          <Text style={[styles.tabText, tab === 'campus' && styles.tabTextActive]}>
            Campus ({cursosMoodle.length})
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); cargar(); }} tintColor={COLORS.primary} />}
      >
        {tab === 'guarani' ? (
          cursadas.length === 0 ? (
            <EmptyState mensaje="No hay cursadas activas en Guaraní" />
          ) : (
            cursadas.map(c => <CursadaCard key={c.id} cursada={c} />)
          )
        ) : (
          cursosMoodle.length === 0 ? (
            <EmptyState mensaje={moodleLoggedIn ? 'No hay cursos en el Campus' : 'No iniciaste sesión en el Campus'} />
          ) : (
            cursosMoodle.map(c => (
              <MoodleCourseCard
                key={c.id}
                course={c}
                onPress={() => setCursoSeleccionado(c)}
              />
            ))
          )
        )}
        <View style={{ height: 24 }} />
      </ScrollView>
    </View>
  );
}

function CursadaCard({ cursada }: { cursada: Cursada }) {
  return (
    <View style={[styles.card, SHADOWS.sm]}>
      <Text style={styles.cardCodigo}>{cursada.codigo}</Text>
      <Text style={styles.cardNombre}>{cursada.nombre}</Text>
      {cursada.docente ? (
        <View style={styles.infoRow}>
          <Text style={styles.infoIcon}>👨‍🏫</Text>
          <Text style={styles.infoText}>{cursada.docente}</Text>
        </View>
      ) : null}
      {cursada.horario ? (
        <View style={styles.infoRow}>
          <Text style={styles.infoIcon}>🕐</Text>
          <Text style={styles.infoText}>{cursada.horario}</Text>
        </View>
      ) : null}
    </View>
  );
}

function MoodleCourseCard({ course, onPress }: { course: MoodleCourse; onPress: () => void }) {
  return (
    <TouchableOpacity style={[styles.card, SHADOWS.sm]} onPress={onPress} activeOpacity={0.85}>
      <View style={styles.cardHeaderRow}>
        <Text style={styles.cardCodigo}>{course.shortname}</Text>
        <Text style={styles.verDetalle}>Ver detalle →</Text>
      </View>
      <Text style={styles.cardNombre}>{course.fullname}</Text>
      {course.summary ? (
        <Text style={styles.summaryText} numberOfLines={2}>{course.summary}</Text>
      ) : null}
      {course.progress !== undefined && course.progress !== null && (
        <View style={styles.progressContainer}>
          <View style={styles.progressBar}>
            <View style={[styles.progressFill, { width: `${course.progress}%` as any }]} />
          </View>
          <Text style={styles.progressText}>{Math.round(course.progress)}% completado</Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

function EmptyState({ mensaje }: { mensaje: string }) {
  return (
    <View style={styles.emptyCard}>
      <Text style={styles.emptyIcon}>📚</Text>
      <Text style={styles.emptyText}>{mensaje}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { marginTop: 12, color: COLORS.textSecondary },
  tabBar: {
    flexDirection: 'row', backgroundColor: COLORS.card,
    borderBottomWidth: 1, borderBottomColor: COLORS.border,
  },
  tab: { flex: 1, paddingVertical: 14, alignItems: 'center' },
  tabActive: { borderBottomWidth: 2, borderBottomColor: COLORS.primary },
  tabText: { fontSize: 14, fontWeight: '600', color: COLORS.textSecondary },
  tabTextActive: { color: COLORS.primary },
  scroll: { flex: 1, padding: 16 },
  card: { backgroundColor: COLORS.card, borderRadius: 14, padding: 16, marginBottom: 12 },
  cardHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  cardCodigo: { fontSize: 11, fontWeight: '700', color: COLORS.textSecondary, textTransform: 'uppercase', marginBottom: 4 },
  verDetalle: { fontSize: 11, fontWeight: '600', color: COLORS.primary },
  cardNombre: { fontSize: 16, fontWeight: '700', color: COLORS.text, marginBottom: 8 },
  infoRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
  infoIcon: { fontSize: 13, marginRight: 6 },
  infoText: { fontSize: 13, color: COLORS.textSecondary },
  summaryText: { fontSize: 13, color: COLORS.textSecondary, marginBottom: 10 },
  progressContainer: { marginTop: 4 },
  progressBar: { height: 5, backgroundColor: COLORS.border, borderRadius: 3, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: COLORS.primary, borderRadius: 3 },
  progressText: { fontSize: 11, color: COLORS.textSecondary, marginTop: 4 },
  emptyCard: { backgroundColor: COLORS.card, borderRadius: 12, padding: 32, alignItems: 'center', marginTop: 16 },
  emptyIcon: { fontSize: 40, marginBottom: 12 },
  emptyText: { fontSize: 14, color: COLORS.textSecondary, textAlign: 'center' },
});
