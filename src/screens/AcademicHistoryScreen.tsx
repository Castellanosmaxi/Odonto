import React, { useEffect, useState, useMemo } from 'react';
import {
  View, Text, StyleSheet, FlatList, ActivityIndicator,
  TouchableOpacity, TextInput, RefreshControl,
} from 'react-native';
import { useAuthStore } from '../store/authStore';
import { getHistoriaAcademica } from '../services/guaraniService';
import { HistoriaAcademica, Materia } from '../types';
import { COLORS, SHADOWS } from '../theme';

type Filtro = 'todas' | 'aprobada' | 'desaprobada' | 'cursando';

export default function AcademicHistoryScreen() {
  const { guaraniCookies, guaraniLoggedIn } = useAuthStore();
  const [historia, setHistoria] = useState<HistoriaAcademica | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filtro, setFiltro] = useState<Filtro>('todas');
  const [busqueda, setBusqueda] = useState('');

  const cargar = async () => {
    if (!guaraniLoggedIn) { setLoading(false); return; }
    try {
      const data = await getHistoriaAcademica(guaraniCookies);
      setHistoria(data);
    } catch (_) {}
    finally { setLoading(false); setRefreshing(false); }
  };

  useEffect(() => { cargar(); }, []);

  const materiasFiltradas = useMemo(() => {
    if (!historia) return [];
    return historia.materias.filter(m => {
      const matchFiltro = filtro === 'todas' || m.estado === filtro;
      const matchBusqueda = !busqueda || m.nombre.toLowerCase().includes(busqueda.toLowerCase());
      return matchFiltro && matchBusqueda;
    });
  }, [historia, filtro, busqueda]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Cargando historia académica...</Text>
      </View>
    );
  }

  if (!guaraniLoggedIn || !historia) {
    return (
      <View style={styles.center}>
        <Text style={styles.emptyIcon}>📋</Text>
        <Text style={styles.emptyTitle}>Sin datos de Guaraní</Text>
        <Text style={styles.emptyText}>Iniciá sesión con tus credenciales de Guaraní para ver tu historia académica.</Text>
      </View>
    );
  }

  const FILTROS: { key: Filtro; label: string; color: string }[] = [
    { key: 'todas', label: 'Todas', color: COLORS.text },
    { key: 'aprobada', label: 'Aprobadas', color: COLORS.success },
    { key: 'desaprobada', label: 'Desaprobadas', color: COLORS.danger },
    { key: 'cursando', label: 'Cursando', color: COLORS.info },
  ];

  return (
    <View style={styles.container}>
      {/* Resumen top */}
      <View style={styles.resumenBar}>
        <MiniStat label="Promedio" value={historia.promedio > 0 ? historia.promedio.toFixed(2) : '-'} />
        <View style={styles.divider} />
        <MiniStat label="Aprobadas" value={String(historia.materiasAprobadas)} />
        <View style={styles.divider} />
        <MiniStat label="Desap." value={String(historia.materiasDesaprobadas)} />
        <View style={styles.divider} />
        <MiniStat label="Cursando" value={String(historia.materiasCursando)} />
      </View>

      {/* Buscador */}
      <View style={styles.searchBox}>
        <TextInput
          style={styles.searchInput}
          placeholder="Buscar materia..."
          placeholderTextColor={COLORS.placeholder}
          value={busqueda}
          onChangeText={setBusqueda}
        />
      </View>

      {/* Filtros */}
      <View style={styles.filtrosRow}>
        {FILTROS.map(f => (
          <TouchableOpacity
            key={f.key}
            style={[styles.filtroChip, filtro === f.key && { backgroundColor: f.color }]}
            onPress={() => setFiltro(f.key)}
          >
            <Text style={[styles.filtroText, filtro === f.key && { color: '#fff' }]}>
              {f.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.count}>{materiasFiltradas.length} materias</Text>

      <FlatList
        data={materiasFiltradas}
        keyExtractor={item => item.id}
        renderItem={({ item }) => <MateriaCard materia={item} />}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); cargar(); }} tintColor={COLORS.primary} />}
        ListEmptyComponent={
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>No hay materias con este filtro</Text>
          </View>
        }
      />
    </View>
  );
}

function MateriaCard({ materia }: { materia: Materia }) {
  const estadoColor: Record<string, string> = {
    aprobada: COLORS.success,
    desaprobada: COLORS.danger,
    cursando: COLORS.info,
    libre: COLORS.textSecondary,
    pendiente: COLORS.warning,
  };
  const estadoLabel: Record<string, string> = {
    aprobada: 'Aprobada',
    desaprobada: 'Desaprobada',
    cursando: 'Cursando',
    libre: 'Libre',
    pendiente: 'Pendiente',
  };
  const color = estadoColor[materia.estado] || COLORS.textSecondary;

  return (
    <View style={[styles.card, SHADOWS.sm]}>
      <View style={styles.cardLeft}>
        <Text style={styles.cardNombre} numberOfLines={2}>{materia.nombre}</Text>
        <Text style={styles.cardCodigo}>Cód. {materia.codigo}</Text>
        {materia.periodo ? <Text style={styles.cardPeriodo}>{materia.periodo}</Text> : null}
      </View>
      <View style={styles.cardRight}>
        {materia.nota !== undefined && (
          <Text style={[styles.cardNota, { color }]}>{materia.nota}</Text>
        )}
        <View style={[styles.estadoBadge, { backgroundColor: color + '22' }]}>
          <Text style={[styles.estadoText, { color }]}>{estadoLabel[materia.estado]}</Text>
        </View>
      </View>
    </View>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.miniStat}>
      <Text style={styles.miniStatValue}>{value}</Text>
      <Text style={styles.miniStatLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32 },
  loadingText: { marginTop: 12, color: COLORS.textSecondary },
  resumenBar: {
    flexDirection: 'row',
    backgroundColor: COLORS.card,
    paddingVertical: 14,
    paddingHorizontal: 8,
    justifyContent: 'space-around',
    ...SHADOWS.sm,
  },
  miniStat: { alignItems: 'center' },
  miniStatValue: { fontSize: 20, fontWeight: '800', color: COLORS.text },
  miniStatLabel: { fontSize: 11, color: COLORS.textSecondary, marginTop: 2 },
  divider: { width: 1, backgroundColor: COLORS.border },
  searchBox: { padding: 12, paddingBottom: 4 },
  searchInput: {
    backgroundColor: COLORS.card,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
    color: COLORS.text,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  filtrosRow: { flexDirection: 'row', paddingHorizontal: 12, paddingVertical: 8, gap: 8 },
  filtroChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  filtroText: { fontSize: 12, fontWeight: '600', color: COLORS.textSecondary },
  count: { paddingHorizontal: 16, fontSize: 12, color: COLORS.textSecondary, marginBottom: 4 },
  list: { paddingHorizontal: 16, paddingBottom: 24 },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 12,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  cardLeft: { flex: 1, marginRight: 12 },
  cardNombre: { fontSize: 14, fontWeight: '600', color: COLORS.text },
  cardCodigo: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  cardPeriodo: { fontSize: 12, color: COLORS.textSecondary },
  cardRight: { alignItems: 'flex-end' },
  cardNota: { fontSize: 24, fontWeight: '800', marginBottom: 4 },
  estadoBadge: { borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 },
  estadoText: { fontSize: 11, fontWeight: '700' },
  emptyIcon: { fontSize: 48, marginBottom: 12 },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: COLORS.text, marginBottom: 8 },
  emptyText: { fontSize: 13, color: COLORS.textSecondary, textAlign: 'center' },
  emptyCard: {
    backgroundColor: COLORS.card, borderRadius: 12, padding: 24, alignItems: 'center',
  },
});
