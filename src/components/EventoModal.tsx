import React, { useState, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  Modal, ScrollView, Alert, KeyboardAvoidingView, Platform,
} from 'react-native';
import { EventoCalendario } from '../types';
import { COLORS, SHADOWS } from '../theme';
import { Ionicons } from '@expo/vector-icons';

interface Props {
  visible: boolean;
  fechaInicial?: string;
  eventoEditar?: EventoCalendario;
  onGuardar: (datos: Omit<EventoCalendario, 'id' | 'origen' | 'color'>) => void;
  onEliminar?: () => void;
  onCerrar: () => void;
}

type TipoEvento = EventoCalendario['tipo'];

const TIPOS: { value: TipoEvento; label: string; emoji: string; color: string }[] = [
  { value: 'examen',  label: 'Evaluación', emoji: '📝', color: COLORS.danger },
  { value: 'entrega', label: 'Entrega',    emoji: '📤', color: COLORS.warning },
  { value: 'clase',   label: 'Clase',      emoji: '📚', color: COLORS.info },
  { value: 'evento',  label: 'Otro',       emoji: '📌', color: COLORS.accent },
];

export default function EventoModal({ visible, fechaInicial, eventoEditar, onGuardar, onEliminar, onCerrar }: Props) {
  const [titulo, setTitulo] = useState('');
  const [fecha, setFecha] = useState('');
  const [hora, setHora] = useState('');
  const [tipo, setTipo] = useState<TipoEvento>('examen');
  const [descripcion, setDescripcion] = useState('');

  useEffect(() => {
    if (visible) {
      if (eventoEditar) {
        setTitulo(eventoEditar.titulo);
        setFecha(eventoEditar.fecha);
        setHora(eventoEditar.hora || '');
        setTipo(eventoEditar.tipo);
        setDescripcion(eventoEditar.descripcion || '');
      } else {
        setTitulo('');
        setFecha(fechaInicial || '');
        setHora('');
        setTipo('examen');
        setDescripcion('');
      }
    }
  }, [visible, eventoEditar, fechaInicial]);

  const handleGuardar = () => {
    if (!titulo.trim()) {
      Alert.alert('Campo requerido', 'Ingresá un título para el evento.');
      return;
    }
    if (!fecha || !/^\d{4}-\d{2}-\d{2}$/.test(fecha)) {
      Alert.alert('Fecha inválida', 'Formato: AAAA-MM-DD (ej: 2025-06-15)');
      return;
    }
    if (hora && !/^\d{2}:\d{2}$/.test(hora)) {
      Alert.alert('Hora inválida', 'Formato: HH:MM (ej: 14:30)');
      return;
    }
    onGuardar({ titulo: titulo.trim(), fecha, hora: hora || undefined, tipo, descripcion: descripcion.trim() || undefined });
    onCerrar();
  };

  const handleEliminar = () => {
    Alert.alert(
      'Eliminar evento',
      `¿Eliminás "${titulo}"?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Eliminar', style: 'destructive', onPress: () => { onEliminar?.(); onCerrar(); } },
      ]
    );
  };

  const esEdicion = !!eventoEditar;

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onCerrar}>
      <KeyboardAvoidingView style={styles.overlay} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.sheet}>
          {/* Handle */}
          <View style={styles.handle} />

          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.headerTitle}>{esEdicion ? 'Editar evento' : 'Nuevo evento'}</Text>
            <TouchableOpacity onPress={onCerrar} style={styles.closeBtn}>
              <Ionicons name="close" size={22} color={COLORS.textSecondary} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.body} keyboardShouldPersistTaps="handled">
            {/* Tipo */}
            <Text style={styles.label}>Tipo</Text>
            <View style={styles.tiposRow}>
              {TIPOS.map(t => (
                <TouchableOpacity
                  key={t.value}
                  style={[styles.tipoChip, tipo === t.value && { backgroundColor: t.color }]}
                  onPress={() => setTipo(t.value)}
                >
                  <Text style={styles.tipoEmoji}>{t.emoji}</Text>
                  <Text style={[styles.tipoLabel, tipo === t.value && { color: '#fff' }]}>
                    {t.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Título */}
            <Text style={styles.label}>Título *</Text>
            <TextInput
              style={styles.input}
              placeholder="Ej: Parcial de Anatomía"
              placeholderTextColor={COLORS.placeholder}
              value={titulo}
              onChangeText={setTitulo}
            />

            {/* Fecha y hora */}
            <View style={styles.row}>
              <View style={styles.flex1}>
                <Text style={styles.label}>Fecha * (AAAA-MM-DD)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="2025-06-15"
                  placeholderTextColor={COLORS.placeholder}
                  value={fecha}
                  onChangeText={setFecha}
                  keyboardType="numeric"
                  maxLength={10}
                />
              </View>
              <View style={[styles.flex1, { marginLeft: 10 }]}>
                <Text style={styles.label}>Hora (HH:MM)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="14:30"
                  placeholderTextColor={COLORS.placeholder}
                  value={hora}
                  onChangeText={setHora}
                  keyboardType="numeric"
                  maxLength={5}
                />
              </View>
            </View>

            {/* Descripción */}
            <Text style={styles.label}>Descripción (opcional)</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Aula, temas, notas..."
              placeholderTextColor={COLORS.placeholder}
              value={descripcion}
              onChangeText={setDescripcion}
              multiline
              numberOfLines={3}
            />

            {/* Botones */}
            <TouchableOpacity style={styles.saveBtn} onPress={handleGuardar}>
              <Ionicons name="checkmark-circle-outline" size={18} color="#fff" />
              <Text style={styles.saveBtnText}>{esEdicion ? 'Guardar cambios' : 'Agregar evento'}</Text>
            </TouchableOpacity>

            {esEdicion && onEliminar && (
              <TouchableOpacity style={styles.deleteBtn} onPress={handleEliminar}>
                <Ionicons name="trash-outline" size={16} color={COLORS.danger} />
                <Text style={styles.deleteBtnText}>Eliminar evento</Text>
              </TouchableOpacity>
            )}

            <View style={{ height: 24 }} />
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  sheet: {
    backgroundColor: COLORS.card,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '90%',
    ...SHADOWS.md,
  },
  handle: {
    width: 36, height: 4, borderRadius: 2,
    backgroundColor: COLORS.border,
    alignSelf: 'center', marginTop: 10, marginBottom: 4,
  },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 20, paddingVertical: 14,
    borderBottomWidth: 1, borderBottomColor: COLORS.border,
  },
  headerTitle: { fontSize: 17, fontWeight: '700', color: COLORS.text },
  closeBtn: { padding: 4 },
  body: { paddingHorizontal: 20, paddingTop: 16 },
  label: { fontSize: 13, fontWeight: '600', color: COLORS.textSecondary, marginBottom: 6, marginTop: 12 },
  tiposRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  tipoChip: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20,
    backgroundColor: COLORS.background,
    borderWidth: 1, borderColor: COLORS.border,
  },
  tipoEmoji: { fontSize: 14 },
  tipoLabel: { fontSize: 12, fontWeight: '600', color: COLORS.textSecondary },
  input: {
    backgroundColor: COLORS.background,
    borderRadius: 10, borderWidth: 1, borderColor: COLORS.border,
    paddingHorizontal: 14, paddingVertical: 11,
    fontSize: 15, color: COLORS.text,
  },
  textArea: { height: 80, textAlignVertical: 'top' },
  row: { flexDirection: 'row' },
  flex1: { flex: 1 },
  saveBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    backgroundColor: COLORS.primary, borderRadius: 12,
    paddingVertical: 14, marginTop: 20,
  },
  saveBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  deleteBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    paddingVertical: 12, marginTop: 10,
  },
  deleteBtnText: { color: COLORS.danger, fontSize: 14, fontWeight: '600' },
});
