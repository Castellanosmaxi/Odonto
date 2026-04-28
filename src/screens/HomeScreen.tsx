import React, { useEffect, useState } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  ActivityIndicator, RefreshControl,
} from 'react-native';
import { useAuthStore } from '../store/authStore';
import { getHistoriaAcademica, getMisExamenes } from '../services/guaraniService';
import { getEventosCalendario, moodleEventsToCalendario } from '../services/moodleService';
import { HistoriaAcademica, EventoCalendario } from '../types';
import { COLORS, SHADOWS } from '../theme';
import { format, parseISO, isAfter } from 'date-fns';
import { es } from 'date-fns/locale';

export default function HomeScreen() {
  const { guaraniCookies, moodleToken, moodleUserId, moodleFullName, guaraniLoggedIn } = useAuthStore();
  const [historia, setHistoria] = useState<HistoriaAcademica | null>(null);
  const [proximosEventos, setProximosEventos] = useState<EventoCalendario[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const cargarDatos = async () => {
    try {
      const [hist, moodleEvts] = await Promise.allSettled([
        guaraniLoggedIn ? getHistoriaAcademica(guaraniCookies) : Promise.resolve(null),
        moodleToken ? getEventosCalendario(moodleToken) : Promise.resolve([]),
      ]);

      if (hist.status === 'fulfilled' && hist.value) setHistoria(hist.value);

      const eventos: EventoCalendario[] = [];

      if (moodleEvts.status === 'fulfilled') {
        eventos.push(...moodleEventsToCalendario(moodleEvts.value as any[]));
      }

      const hoy = new Date().toISOString().split('T')[0];
      const proximos = eventos
        .filter(e => e.fecha >= hoy)
        .sort((a, b) => a.fecha.localeCompare(b.fecha))
        .slice(0, 5);

      setProximosEventos(proximos);
    } catch (_) {}
    finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { cargarDatos(); }, []);

  const onRefresh = () => { setRefreshing(true); cargarDatos(); };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Cargando tu información académica...</Text>
      </View>
    );
  }

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Buenos días';
    if (h < 20) return 'Buenas tardes';
    return 'Buenas noches';
  };

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />}
    >
      <View style={styles.header}>
        <Text style={styles.greeting}>{greeting()} 👋</Text>
        {moodleFullName ? (
          <Text style={styles.name}>{moodleFullName}</Text>
        ) : null}
        <Text style={styles.subtitle}>Facultad de Odontología · UBA</Text>
      </View>

      {/* Stats cards */}
      {historia && (
        <View style={styles.statsRow}>
          <StatCard
            label="Promedio"
            value={historia.promedio > 0 ? historia.promedio.toFixed(2) : '-'}
            color={COLORS.primary}
            emoji="📊"
          />
          <StatCard
            label="Aprobadas"
            value={String(historia.materiasAprobadas)}
            color={COLORS.success}
            emoji="✅"
          />
          <StatCard
            label="Cursando"
            value={String(historia.materiasCursando)}
            color={COLORS.info}
            emoji="📚"
          />
        </View>
      )}

      {historia && historia.promedioConAplazos > 0 && (
        <View style={styles.promedioCard}>
          <Text style={styles.promedioLabel}>Promedio con aplazos</Text>
          <Text style={styles.promedioValue}>{historia.promedioConAplazos.toFixed(2)}</Text>
        </View>
      )}

      {/* Próximos eventos */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Próximos eventos</Text>
        {proximosEventos.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>No hay eventos próximos registrados</Text>
          </View>
        ) : (
          proximosEventos.map(evento => (
            <EventoCard key={evento.id} evento={evento} />
          ))
        )}
      </View>

      {/* Accesos rápidos */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Resumen académico</Text>
        {historia ? (
          <View style={styles.resumenCard}>
            <ResumenRow label="Materias aprobadas" value={historia.materiasAprobadas} color={COLORS.success} />
            <ResumenRow label="Materias desaprobadas" value={historia.materiasDesaprobadas} color={COLORS.danger} />
            <ResumenRow label="Cursando actualmente" value={historia.materiasCursando} color={COLORS.info} />
            <ResumenRow label="Total en historia" value={historia.materias.length} color={COLORS.text} />
          </View>
        ) : (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>No se pudo cargar el resumen de Guaraní</Text>
          </View>
        )}
      </View>

      <View style={{ height: 24 }} />
    </ScrollView>
  );
}

function StatCard({ label, value, color, emoji }: { label: string; value: string; color: string; emoji: string }) {
  return (
    <View style={[styles.statCard, SHADOWS.sm]}>
      <Text style={styles.statEmoji}>{emoji}</Text>
      <Text style={[styles.statValue, { color }]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function EventoCard({ evento }: { evento: EventoCalendario }) {
  const fecha = evento.fecha ? parseISO(evento.fecha) : null;
  const fechaStr = fecha ? format(fecha, "d 'de' MMMM", { locale: es }) : evento.fecha;

  return (
    <View style={[styles.eventoCard, SHADOWS.sm]}>
      <View style={[styles.eventoDot, { backgroundColor: evento.color }]} />
      <View style={styles.eventoInfo}>
        <Text style={styles.eventoTitulo} numberOfLines={2}>{evento.titulo}</Text>
        <Text style={styles.eventoFecha}>
          {fechaStr}{evento.hora ? ` · ${evento.hora}` : ''}
          {' · '}{evento.origen === 'moodle' ? 'Campus' : 'Guaraní'}
        </Text>
      </View>
    </View>
  );
}

function ResumenRow({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <View style={styles.resumenRow}>
      <Text style={styles.resumenLabel}>{label}</Text>
      <Text style={[styles.resumenValue, { color }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.background },
  loadingText: { marginTop: 12, color: COLORS.textSecondary },
  header: { backgroundColor: COLORS.primary, padding: 24, paddingTop: 56, paddingBottom: 32 },
  greeting: { fontSize: 22, fontWeight: '700', color: '#fff' },
  name: { fontSize: 16, color: 'rgba(255,255,255,0.85)', marginTop: 2 },
  subtitle: { fontSize: 12, color: 'rgba(255,255,255,0.65)', marginTop: 2 },
  statsRow: { flexDirection: 'row', padding: 16, gap: 12, marginTop: -16 },
  statCard: {
    flex: 1,
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 14,
    alignItems: 'center',
  },
  statEmoji: { fontSize: 22, marginBottom: 6 },
  statValue: { fontSize: 22, fontWeight: '800' },
  statLabel: { fontSize: 11, color: COLORS.textSecondary, marginTop: 2, textAlign: 'center' },
  promedioCard: {
    marginHorizontal: 16,
    backgroundColor: COLORS.card,
    borderRadius: 12,
    padding: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
    ...SHADOWS.sm,
  },
  promedioLabel: { fontSize: 14, color: COLORS.textSecondary },
  promedioValue: { fontSize: 20, fontWeight: '700', color: COLORS.text },
  section: { paddingHorizontal: 16, marginTop: 16 },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: COLORS.text, marginBottom: 10 },
  eventoCard: {
    backgroundColor: COLORS.card,
    borderRadius: 12,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  eventoDot: { width: 10, height: 10, borderRadius: 5, marginRight: 12 },
  eventoInfo: { flex: 1 },
  eventoTitulo: { fontSize: 14, fontWeight: '600', color: COLORS.text },
  eventoFecha: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  emptyCard: {
    backgroundColor: COLORS.card,
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    ...SHADOWS.sm,
  },
  emptyText: { color: COLORS.textSecondary, fontSize: 13 },
  resumenCard: { backgroundColor: COLORS.card, borderRadius: 12, overflow: 'hidden', ...SHADOWS.sm },
  resumenRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  resumenLabel: { fontSize: 14, color: COLORS.text },
  resumenValue: { fontSize: 16, fontWeight: '700' },
});
