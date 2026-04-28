import React, { useEffect, useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, ActivityIndicator,
  RefreshControl, TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import SimpleCalendar from '../components/SimpleCalendar';
import EventoModal from '../components/EventoModal';
import { useAuthStore } from '../store/authStore';
import { useLocalEventsStore } from '../store/localEventsStore';
import { getMisExamenes } from '../services/guaraniService';
import { getEventosCalendario, moodleEventsToCalendario } from '../services/moodleService';
import { EventoCalendario, ExamenFecha } from '../types';
import { COLORS, SHADOWS } from '../theme';
import { format, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';

export default function CalendarScreen() {
  const { guaraniCookies, moodleToken, guaraniLoggedIn } = useAuthStore();
  const { eventos: locales, cargar: cargarLocales, agregar, editar, eliminar } = useLocalEventsStore();

  const [eventosRemotos, setEventosRemotos] = useState<EventoCalendario[]>([]);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [eventoEditar, setEventoEditar] = useState<EventoCalendario | undefined>();

  useEffect(() => { cargarLocales(); }, []);

  const cargarEventos = useCallback(async () => {
    const [guaraniRes, moodleRes] = await Promise.allSettled([
      guaraniLoggedIn ? getMisExamenes(guaraniCookies) : Promise.resolve([]),
      moodleToken ? getEventosCalendario(moodleToken, 180) : Promise.resolve([]),
    ]);

    const todos: EventoCalendario[] = [];

    if (guaraniRes.status === 'fulfilled') {
      for (const ex of guaraniRes.value as ExamenFecha[]) {
        todos.push({
          id: ex.id,
          titulo: ex.materia,
          fecha: ex.fecha,
          hora: ex.hora,
          descripcion: ex.aula ? `Aula: ${ex.aula}` : undefined,
          tipo: 'examen',
          origen: 'guarani',
          color: COLORS.secondary,
        });
      }
    }

    if (moodleRes.status === 'fulfilled') {
      todos.push(...moodleEventsToCalendario(moodleRes.value as any[]));
    }

    setEventosRemotos(todos);
    setLoading(false);
    setRefreshing(false);
  }, [guaraniCookies, moodleToken, guaraniLoggedIn]);

  useEffect(() => { cargarEventos(); }, [cargarEventos]);

  const todosLosEventos = [...eventosRemotos, ...locales];

  const markedDates = todosLosEventos.reduce<Record<string, any>>((acc, ev) => {
    if (!ev.fecha) return acc;
    const dot = { key: ev.id, color: ev.color };
    if (acc[ev.fecha]) {
      acc[ev.fecha] = { ...acc[ev.fecha], dots: [...(acc[ev.fecha].dots || []), dot] };
    } else {
      acc[ev.fecha] = { dots: [dot] };
    }
    return acc;
  }, {});

  if (selectedDate) {
    markedDates[selectedDate] = {
      ...(markedDates[selectedDate] || {}),
      selected: true,
      selectedColor: COLORS.primary,
    };
  }

  const eventosDelDia = todosLosEventos
    .filter(e => e.fecha === selectedDate)
    .sort((a, b) => (a.hora || '').localeCompare(b.hora || ''));

  const formatFechaTitulo = (fecha: string) => {
    try {
      return format(parseISO(fecha), "EEEE d 'de' MMMM", { locale: es });
    } catch { return fecha; }
  };

  const abrirNuevoEvento = () => {
    setEventoEditar(undefined);
    setModalVisible(true);
  };

  const abrirEditar = (ev: EventoCalendario) => {
    if (ev.origen !== 'local') return;
    setEventoEditar(ev);
    setModalVisible(true);
  };

  return (
    <View style={styles.container}>
      <SimpleCalendar
        markedDates={markedDates}
        selectedDate={selectedDate}
        onDayPress={day => setSelectedDate(day.dateString)}
      />

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={COLORS.primary} />
        </View>
      ) : (
        <ScrollView
          style={styles.eventsList}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); cargarEventos(); }} tintColor={COLORS.primary} />}
        >
          <View style={styles.diaHeader}>
            <Text style={styles.diaTitle}>{formatFechaTitulo(selectedDate)}</Text>
          </View>

          {eventosDelDia.length === 0 ? (
            <TouchableOpacity style={styles.emptyCard} onPress={abrirNuevoEvento} activeOpacity={0.8}>
              <Ionicons name="add-circle-outline" size={32} color={COLORS.primary} />
              <Text style={styles.emptyText}>Sin eventos — tocá para agregar</Text>
            </TouchableOpacity>
          ) : (
            eventosDelDia.map(ev => (
              <EventoDetalle key={ev.id} evento={ev} onPress={() => abrirEditar(ev)} />
            ))
          )}
          <View style={{ height: 80 }} />
        </ScrollView>
      )}

      {/* FAB agregar */}
      <TouchableOpacity style={styles.fab} onPress={abrirNuevoEvento} activeOpacity={0.85}>
        <Ionicons name="add" size={28} color="#fff" />
      </TouchableOpacity>

      <EventoModal
        visible={modalVisible}
        fechaInicial={selectedDate}
        eventoEditar={eventoEditar}
        onGuardar={datos => {
          if (eventoEditar) editar(eventoEditar.id, datos);
          else agregar(datos);
        }}
        onEliminar={eventoEditar ? () => eliminar(eventoEditar.id) : undefined}
        onCerrar={() => setModalVisible(false)}
      />
    </View>
  );
}

function EventoDetalle({ evento, onPress }: { evento: EventoCalendario; onPress: () => void }) {
  const tipoLabel: Record<string, string> = {
    examen: 'Evaluación', entrega: 'Entrega', clase: 'Clase', evento: 'Otro',
  };
  const origenLabel: Record<string, string> = {
    moodle: 'Campus', guarani: 'Guaraní', local: 'Personal',
  };
  const esLocal = evento.origen === 'local';

  return (
    <TouchableOpacity
      style={[styles.eventoCard, SHADOWS.sm]}
      onPress={onPress}
      activeOpacity={esLocal ? 0.75 : 1}
    >
      <View style={[styles.eventoBar, { backgroundColor: evento.color }]} />
      <View style={styles.eventoContent}>
        <View style={styles.eventoHeader}>
          <Text style={styles.eventoTipo}>{tipoLabel[evento.tipo] || evento.tipo}</Text>
          <View style={styles.origenRow}>
            <Text style={styles.eventoOrigen}>{origenLabel[evento.origen] || evento.origen}</Text>
            {esLocal && <Ionicons name="pencil-outline" size={12} color={COLORS.primary} style={{ marginLeft: 4 }} />}
          </View>
        </View>
        <Text style={styles.eventoTitulo}>{evento.titulo}</Text>
        {evento.hora ? <Text style={styles.eventoHora}>🕐 {evento.hora}</Text> : null}
        {evento.descripcion ? <Text style={styles.eventoDesc}>{evento.descripcion}</Text> : null}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  eventsList: { flex: 1, paddingHorizontal: 16 },
  diaHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginVertical: 12 },
  diaTitle: { fontSize: 16, fontWeight: '700', color: COLORS.text, textTransform: 'capitalize', flex: 1 },
  eventoCard: {
    backgroundColor: COLORS.card, borderRadius: 12,
    flexDirection: 'row', marginBottom: 10, overflow: 'hidden',
  },
  eventoBar: { width: 5 },
  eventoContent: { flex: 1, padding: 14 },
  eventoHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  eventoTipo: {
    fontSize: 11, fontWeight: '700', color: COLORS.textSecondary,
    textTransform: 'uppercase', letterSpacing: 0.5,
  },
  origenRow: { flexDirection: 'row', alignItems: 'center' },
  eventoOrigen: { fontSize: 11, color: COLORS.textSecondary },
  eventoTitulo: { fontSize: 15, fontWeight: '600', color: COLORS.text },
  eventoHora: { fontSize: 13, color: COLORS.textSecondary, marginTop: 4 },
  eventoDesc: { fontSize: 12, color: COLORS.textSecondary, marginTop: 4 },
  emptyCard: {
    backgroundColor: COLORS.card, borderRadius: 12, padding: 28,
    alignItems: 'center', gap: 10, ...SHADOWS.sm,
  },
  emptyText: { color: COLORS.textSecondary, fontSize: 13 },
  fab: {
    position: 'absolute', bottom: 20, right: 20,
    width: 56, height: 56, borderRadius: 28,
    backgroundColor: COLORS.primary,
    justifyContent: 'center', alignItems: 'center',
    ...SHADOWS.md,
  },
});
