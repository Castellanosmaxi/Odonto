import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Modal, TextInput, Alert, KeyboardAvoidingView, Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { PLAN_ESTUDIOS, MATERIAS_POR_ANIO, Materiaplan } from '../data/planEstudios';
import { usePlanStore, EstadoMateria, ProgresMateria } from '../store/planStore';
import { COLORS, SHADOWS } from '../theme';

const ANIOS = [1, 2, 3, 4, 5];

const ESTADO_CONFIG: Record<EstadoMateria, { label: string; color: string; icon: string }> = {
  pendiente:   { label: 'Pendiente',   color: COLORS.textSecondary, icon: 'ellipse-outline' },
  cursando:    { label: 'Cursando',    color: COLORS.info,          icon: 'time-outline' },
  aprobada:    { label: 'Aprobada',    color: COLORS.success,       icon: 'checkmark-circle' },
  desaprobada: { label: 'Desaprobada', color: COLORS.danger,        icon: 'close-circle' },
};

export default function PlanScreen() {
  const { progreso, cargar, actualizarMateria, incrementarVeces, resetMateria, getMateria } = usePlanStore();
  const [anioAbierto, setAnioAbierto] = useState<number>(1);
  const [materiaModal, setMateriaModal] = useState<Materiaplan | null>(null);

  useEffect(() => { cargar(); }, []);

  // Stats globales
  const totalMaterias = PLAN_ESTUDIOS.length;
  const aprobadas = PLAN_ESTUDIOS.filter(m => getMateria(m.id).estado === 'aprobada').length;
  const cursando  = PLAN_ESTUDIOS.filter(m => getMateria(m.id).estado === 'cursando').length;
  const pct = Math.round((aprobadas / totalMaterias) * 100);

  // Promedio de notas aprobadas
  const notasAprobadas = PLAN_ESTUDIOS
    .map(m => getMateria(m.id))
    .filter(p => p.estado === 'aprobada' && p.nota)
    .map(p => p.nota as number);
  const promedio = notasAprobadas.length
    ? (notasAprobadas.reduce((a, b) => a + b, 0) / notasAprobadas.length).toFixed(2)
    : '—';

  return (
    <View style={styles.container}>
      {/* Resumen top */}
      <View style={styles.resumenBar}>
        <View style={styles.resumenItem}>
          <Text style={styles.resumenNum}>{aprobadas}/{totalMaterias}</Text>
          <Text style={styles.resumenLabel}>Aprobadas</Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.resumenItem}>
          <Text style={[styles.resumenNum, { color: COLORS.primary }]}>{pct}%</Text>
          <Text style={styles.resumenLabel}>Avance</Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.resumenItem}>
          <Text style={styles.resumenNum}>{promedio}</Text>
          <Text style={styles.resumenLabel}>Promedio</Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.resumenItem}>
          <Text style={[styles.resumenNum, { color: COLORS.info }]}>{cursando}</Text>
          <Text style={styles.resumenLabel}>Cursando</Text>
        </View>
      </View>

      {/* Barra de progreso */}
      <View style={styles.progressContainer}>
        <View style={styles.progressBar}>
          <View style={[styles.progressFill, { width: `${pct}%` as any }]} />
        </View>
      </View>

      <ScrollView style={styles.scroll}>
        {ANIOS.map(anio => (
          <AnioSeccion
            key={anio}
            anio={anio}
            abierto={anioAbierto === anio}
            onToggle={() => setAnioAbierto(anioAbierto === anio ? 0 : anio)}
            onPresMateria={setMateriaModal}
            getMateria={getMateria}
            progreso={progreso}
          />
        ))}
        <View style={{ height: 32 }} />
      </ScrollView>

      {materiaModal && (
        <MateriaModal
          materia={materiaModal}
          progreso={getMateria(materiaModal.id)}
          onGuardar={datos => actualizarMateria(materiaModal.id, datos)}
          onIncrementar={() => incrementarVeces(materiaModal.id)}
          onReset={() => resetMateria(materiaModal.id)}
          onClose={() => setMateriaModal(null)}
          allMaterias={PLAN_ESTUDIOS}
          getMateria={getMateria}
        />
      )}
    </View>
  );
}

// ── Sección por año ───────────────────────────────────────────────────────────

function AnioSeccion({
  anio, abierto, onToggle, onPresMateria, getMateria, progreso,
}: {
  anio: number;
  abierto: boolean;
  onToggle: () => void;
  onPresMateria: (m: Materiaplan) => void;
  getMateria: (id: string) => ProgresMateria;
  progreso: Record<string, ProgresMateria>;
}) {
  const materias = MATERIAS_POR_ANIO(anio);
  const aprobadas = materias.filter(m => getMateria(m.id).estado === 'aprobada').length;

  return (
    <View style={styles.anioCard}>
      <TouchableOpacity style={styles.anioHeader} onPress={onToggle} activeOpacity={0.8}>
        <View style={[styles.anioBadge, { backgroundColor: COLORS.primary }]}>
          <Text style={styles.anioNum}>{anio}°</Text>
        </View>
        <View style={styles.anioInfo}>
          <Text style={styles.anioTitle}>Año {anio}</Text>
          <Text style={styles.anioSub}>{aprobadas}/{materias.length} aprobadas</Text>
        </View>
        <Ionicons
          name={abierto ? 'chevron-up' : 'chevron-down'}
          size={20}
          color={COLORS.textSecondary}
        />
      </TouchableOpacity>

      {abierto && (
        <View style={styles.materiasLista}>
          {[1, 2, 'anual'].map(c => {
            const grupo = materias.filter(m => m.cuatrimestre === c);
            if (!grupo.length) return null;
            return (
              <View key={String(c)}>
                <Text style={styles.cuatrLabel}>
                  {c === 'anual' ? 'Anual' : `${c}° cuatrimestre`}
                </Text>
                {grupo.map(mat => (
                  <MateriaRow
                    key={mat.id}
                    materia={mat}
                    progreso={getMateria(mat.id)}
                    onPress={() => onPresMateria(mat)}
                  />
                ))}
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
}

// ── Fila de materia ───────────────────────────────────────────────────────────

function MateriaRow({ materia, progreso, onPress }: {
  materia: Materiaplan;
  progreso: ProgresMateria;
  onPress: () => void;
}) {
  const cfg = ESTADO_CONFIG[progreso.estado];

  return (
    <TouchableOpacity style={styles.materiaRow} onPress={onPress} activeOpacity={0.75}>
      <Ionicons name={cfg.icon as any} size={20} color={cfg.color} style={{ marginRight: 10 }} />
      <View style={styles.materiaInfo}>
        <Text style={styles.materiaNombre} numberOfLines={2}>{materia.nombre}</Text>
        <View style={styles.materiaMetaRow}>
          <Text style={[styles.materiaEstado, { color: cfg.color }]}>{cfg.label}</Text>
          {progreso.nota !== undefined && (
            <Text style={styles.materiaNota}> · Nota: {progreso.nota}</Text>
          )}
          {progreso.vecesRendida > 0 && (
            <Text style={styles.materiaVeces}> · {progreso.vecesRendida}× cursada</Text>
          )}
        </View>
      </View>
      <Ionicons name="chevron-forward" size={16} color={COLORS.border} />
    </TouchableOpacity>
  );
}

// ── Modal de edición ──────────────────────────────────────────────────────────

function MateriaModal({
  materia, progreso, onGuardar, onIncrementar, onReset, onClose, allMaterias, getMateria,
}: {
  materia: Materiaplan;
  progreso: ProgresMateria;
  onGuardar: (d: Partial<ProgresMateria>) => void;
  onIncrementar: () => void;
  onReset: () => void;
  onClose: () => void;
  allMaterias: Materiaplan[];
  getMateria: (id: string) => ProgresMateria;
}) {
  const [estado, setEstado] = useState<EstadoMateria>(progreso.estado);
  const [nota, setNota] = useState(progreso.nota?.toString() || '');
  const [anioAprobacion, setAnioAprobacion] = useState(progreso.anioAprobacion?.toString() || '');
  const [notas, setNotas] = useState(progreso.notas || '');

  const handleGuardar = () => {
    const notaNum = parseFloat(nota);
    if (nota && (isNaN(notaNum) || notaNum < 1 || notaNum > 10)) {
      Alert.alert('Nota inválida', 'La nota debe ser entre 1 y 10.');
      return;
    }
    onGuardar({
      estado,
      nota: nota ? notaNum : undefined,
      anioAprobacion: anioAprobacion ? parseInt(anioAprobacion) : undefined,
      notas: notas || undefined,
    });
    onClose();
  };

  const correlativasInfo = materia.correlativas.map(cid => {
    const m = allMaterias.find(x => x.id === cid);
    const p = getMateria(cid);
    return { nombre: m?.nombre || cid, aprobada: p.estado === 'aprobada' };
  });

  return (
    <Modal visible animationType="slide" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.modalOverlay}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.modalSheet}>
          <View style={styles.modalHandle} />

          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle} numberOfLines={2}>{materia.nombre}</Text>
            <TouchableOpacity onPress={onClose} style={{ padding: 4 }}>
              <Ionicons name="close" size={22} color={COLORS.textSecondary} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalBody} keyboardShouldPersistTaps="handled">
            {/* Correlativas */}
            {correlativasInfo.length > 0 && (
              <View style={styles.correlativasBox}>
                <Text style={styles.sectionLabel}>Correlativas</Text>
                {correlativasInfo.map((c, i) => (
                  <View key={i} style={styles.correlativaRow}>
                    <Ionicons
                      name={c.aprobada ? 'checkmark-circle' : 'ellipse-outline'}
                      size={14}
                      color={c.aprobada ? COLORS.success : COLORS.textSecondary}
                    />
                    <Text style={[styles.correlativaNombre, !c.aprobada && styles.correlativaPendiente]}>
                      {c.nombre}
                    </Text>
                  </View>
                ))}
              </View>
            )}

            {/* Estado */}
            <Text style={styles.sectionLabel}>Estado</Text>
            <View style={styles.estadosGrid}>
              {(Object.keys(ESTADO_CONFIG) as EstadoMateria[]).map(e => (
                <TouchableOpacity
                  key={e}
                  style={[styles.estadoBtn, estado === e && { backgroundColor: ESTADO_CONFIG[e].color }]}
                  onPress={() => setEstado(e)}
                >
                  <Ionicons
                    name={ESTADO_CONFIG[e].icon as any}
                    size={16}
                    color={estado === e ? '#fff' : ESTADO_CONFIG[e].color}
                  />
                  <Text style={[styles.estadoBtnLabel, estado === e && { color: '#fff' }]}>
                    {ESTADO_CONFIG[e].label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Nota */}
            <Text style={styles.sectionLabel}>Nota final (1–10)</Text>
            <TextInput
              style={styles.input}
              value={nota}
              onChangeText={setNota}
              keyboardType="decimal-pad"
              placeholder="ej: 7"
              placeholderTextColor={COLORS.placeholder}
              maxLength={4}
            />

            {/* Año de aprobación */}
            <Text style={styles.sectionLabel}>Año de aprobación</Text>
            <TextInput
              style={styles.input}
              value={anioAprobacion}
              onChangeText={setAnioAprobacion}
              keyboardType="number-pad"
              placeholder="ej: 2024"
              placeholderTextColor={COLORS.placeholder}
              maxLength={4}
            />

            {/* Veces cursada */}
            <Text style={styles.sectionLabel}>Veces cursada / rendida</Text>
            <View style={styles.vecesRow}>
              <TouchableOpacity
                style={styles.vecesBtn}
                onPress={() => {
                  if ((progreso.vecesRendida || 0) > 0) {
                    onGuardar({ vecesRendida: (progreso.vecesRendida || 0) - 1 });
                  }
                }}
              >
                <Ionicons name="remove" size={20} color={COLORS.primary} />
              </TouchableOpacity>
              <Text style={styles.vecesNum}>{progreso.vecesRendida || 0}</Text>
              <TouchableOpacity style={styles.vecesBtn} onPress={onIncrementar}>
                <Ionicons name="add" size={20} color={COLORS.primary} />
              </TouchableOpacity>
            </View>

            {/* Notas personales */}
            <Text style={styles.sectionLabel}>Notas personales</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              value={notas}
              onChangeText={setNotas}
              placeholder="Docente, observaciones, etc."
              placeholderTextColor={COLORS.placeholder}
              multiline
              numberOfLines={3}
            />

            {/* Botones */}
            <TouchableOpacity style={styles.saveBtn} onPress={handleGuardar}>
              <Text style={styles.saveBtnText}>Guardar</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.resetBtn}
              onPress={() => {
                Alert.alert('Resetear', '¿Borrás el progreso de esta materia?', [
                  { text: 'Cancelar', style: 'cancel' },
                  { text: 'Resetear', style: 'destructive', onPress: () => { onReset(); onClose(); } },
                ]);
              }}
            >
              <Text style={styles.resetBtnText}>Resetear progreso</Text>
            </TouchableOpacity>

            <View style={{ height: 24 }} />
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

// ── Estilos ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  resumenBar: {
    flexDirection: 'row', backgroundColor: COLORS.card,
    paddingVertical: 14, paddingHorizontal: 8,
    justifyContent: 'space-around', ...SHADOWS.sm,
  },
  resumenItem: { alignItems: 'center' },
  resumenNum: { fontSize: 20, fontWeight: '800', color: COLORS.text },
  resumenLabel: { fontSize: 11, color: COLORS.textSecondary, marginTop: 2 },
  divider: { width: 1, backgroundColor: COLORS.border },
  progressContainer: { paddingHorizontal: 0 },
  progressBar: { height: 4, backgroundColor: COLORS.border },
  progressFill: { height: '100%', backgroundColor: COLORS.primary },
  scroll: { flex: 1, padding: 12 },
  anioCard: {
    backgroundColor: COLORS.card, borderRadius: 14,
    marginBottom: 10, overflow: 'hidden', ...SHADOWS.sm,
  },
  anioHeader: {
    flexDirection: 'row', alignItems: 'center',
    padding: 14,
  },
  anioBadge: {
    width: 36, height: 36, borderRadius: 18,
    justifyContent: 'center', alignItems: 'center', marginRight: 12,
  },
  anioNum: { color: '#fff', fontWeight: '800', fontSize: 14 },
  anioInfo: { flex: 1 },
  anioTitle: { fontSize: 16, fontWeight: '700', color: COLORS.text },
  anioSub: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  materiasLista: { paddingHorizontal: 14, paddingBottom: 8 },
  cuatrLabel: {
    fontSize: 11, fontWeight: '700', color: COLORS.textSecondary,
    textTransform: 'uppercase', letterSpacing: 0.5,
    marginTop: 8, marginBottom: 4,
  },
  materiaRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: 10,
    borderTopWidth: 1, borderTopColor: COLORS.border,
  },
  materiaInfo: { flex: 1 },
  materiaNombre: { fontSize: 13, fontWeight: '600', color: COLORS.text },
  materiaMetaRow: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 2 },
  materiaEstado: { fontSize: 11 },
  materiaNota: { fontSize: 11, color: COLORS.success, fontWeight: '700' },
  materiaVeces: { fontSize: 11, color: COLORS.textSecondary },
  // Modal
  modalOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.45)' },
  modalSheet: {
    backgroundColor: COLORS.card, borderTopLeftRadius: 20,
    borderTopRightRadius: 20, maxHeight: '92%',
  },
  modalHandle: {
    width: 36, height: 4, borderRadius: 2, backgroundColor: COLORS.border,
    alignSelf: 'center', marginTop: 10, marginBottom: 4,
  },
  modalHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start',
    paddingHorizontal: 20, paddingVertical: 14,
    borderBottomWidth: 1, borderBottomColor: COLORS.border,
  },
  modalTitle: { fontSize: 16, fontWeight: '700', color: COLORS.text, flex: 1, marginRight: 8 },
  modalBody: { paddingHorizontal: 20, paddingTop: 12 },
  sectionLabel: {
    fontSize: 12, fontWeight: '700', color: COLORS.textSecondary,
    textTransform: 'uppercase', letterSpacing: 0.5,
    marginTop: 16, marginBottom: 8,
  },
  correlativasBox: {
    backgroundColor: COLORS.background, borderRadius: 10,
    padding: 12, marginBottom: 4,
  },
  correlativaRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 },
  correlativaNombre: { fontSize: 13, color: COLORS.text },
  correlativaPendiente: { color: COLORS.textSecondary },
  estadosGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  estadoBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20,
    backgroundColor: COLORS.background,
    borderWidth: 1, borderColor: COLORS.border,
  },
  estadoBtnLabel: { fontSize: 12, fontWeight: '600', color: COLORS.textSecondary },
  input: {
    backgroundColor: COLORS.background, borderRadius: 10,
    borderWidth: 1, borderColor: COLORS.border,
    paddingHorizontal: 14, paddingVertical: 10,
    fontSize: 15, color: COLORS.text,
  },
  textArea: { height: 70, textAlignVertical: 'top' },
  vecesRow: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  vecesBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: COLORS.primary + '15',
    justifyContent: 'center', alignItems: 'center',
    borderWidth: 1, borderColor: COLORS.primary + '30',
  },
  vecesNum: { fontSize: 24, fontWeight: '800', color: COLORS.text, minWidth: 40, textAlign: 'center' },
  saveBtn: {
    backgroundColor: COLORS.primary, borderRadius: 12,
    paddingVertical: 14, alignItems: 'center', marginTop: 20,
  },
  saveBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  resetBtn: { paddingVertical: 12, alignItems: 'center', marginTop: 8 },
  resetBtnText: { color: COLORS.danger, fontSize: 14 },
});
