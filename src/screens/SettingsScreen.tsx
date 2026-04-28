import React from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, Linking,
} from 'react-native';
import { useAuthStore } from '../store/authStore';
import { COLORS, SHADOWS } from '../theme';

export default function SettingsScreen() {
  const { logout, guaraniLoggedIn, moodleLoggedIn, moodleFullName } = useAuthStore();

  const handleLogout = () => {
    Alert.alert(
      'Cerrar sesión',
      '¿Estás seguro? Se borrarán tus credenciales guardadas.',
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Cerrar sesión', style: 'destructive', onPress: logout },
      ]
    );
  };

  return (
    <ScrollView style={styles.container}>
      {/* Estado de conexión */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Estado de conexión</Text>
        <View style={styles.card}>
          <StatusRow label="SIU Guaraní" connected={guaraniLoggedIn} />
          <View style={styles.separator} />
          <StatusRow
            label="Campus Grado"
            connected={moodleLoggedIn}
            detail={moodleFullName || undefined}
          />
        </View>
      </View>

      {/* Links */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Accesos directos</Text>
        <View style={styles.card}>
          <LinkRow
            label="SIU Guaraní"
            url="https://ag.odontologia.uba.ar/"
            emoji="🎓"
          />
          <View style={styles.separator} />
          <LinkRow
            label="Campus Grado"
            url="https://campusgrado.odontologia.uba.ar/"
            emoji="💻"
          />
        </View>
      </View>

      {/* Info */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Información</Text>
        <View style={styles.card}>
          <InfoRow label="App" value="OdontoAgenda" />
          <View style={styles.separator} />
          <InfoRow label="Universidad" value="UBA · Odontología" />
          <View style={styles.separator} />
          <InfoRow label="Versión" value="1.0.0" />
        </View>
      </View>

      {/* Privacidad */}
      <View style={[styles.card, styles.privacyCard]}>
        <Text style={styles.privacyTitle}>🔒 Privacidad</Text>
        <Text style={styles.privacyText}>
          Tus credenciales se almacenan de forma segura en el llavero de tu dispositivo usando expo-secure-store.
          Nunca se envían a servidores de terceros. La app se conecta directamente a los servidores de la facultad.
        </Text>
      </View>

      {/* Logout */}
      <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
        <Text style={styles.logoutText}>Cerrar sesión y borrar datos</Text>
      </TouchableOpacity>

      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

function StatusRow({ label, connected, detail }: { label: string; connected: boolean; detail?: string }) {
  return (
    <View style={styles.row}>
      <View style={styles.rowLeft}>
        <Text style={styles.rowLabel}>{label}</Text>
        {detail ? <Text style={styles.rowDetail}>{detail}</Text> : null}
      </View>
      <View style={[styles.statusBadge, { backgroundColor: connected ? COLORS.success + '22' : COLORS.danger + '22' }]}>
        <View style={[styles.statusDot, { backgroundColor: connected ? COLORS.success : COLORS.danger }]} />
        <Text style={[styles.statusText, { color: connected ? COLORS.success : COLORS.danger }]}>
          {connected ? 'Conectado' : 'Sin sesión'}
        </Text>
      </View>
    </View>
  );
}

function LinkRow({ label, url, emoji }: { label: string; url: string; emoji: string }) {
  return (
    <TouchableOpacity style={styles.row} onPress={() => Linking.openURL(url)}>
      <Text style={styles.linkEmoji}>{emoji}</Text>
      <Text style={[styles.rowLabel, { flex: 1, marginLeft: 10 }]}>{label}</Text>
      <Text style={styles.linkArrow}>→</Text>
    </TouchableOpacity>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  section: { paddingHorizontal: 16, paddingTop: 20 },
  sectionTitle: { fontSize: 13, fontWeight: '700', color: COLORS.textSecondary, textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 8 },
  card: { backgroundColor: COLORS.card, borderRadius: 14, overflow: 'hidden', ...SHADOWS.sm },
  separator: { height: 1, backgroundColor: COLORS.border, marginHorizontal: 16 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  rowLeft: { flex: 1 },
  rowLabel: { fontSize: 15, color: COLORS.text },
  rowDetail: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  rowValue: { fontSize: 14, color: COLORS.textSecondary },
  statusBadge: { flexDirection: 'row', alignItems: 'center', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
  statusDot: { width: 7, height: 7, borderRadius: 4, marginRight: 5 },
  statusText: { fontSize: 12, fontWeight: '600' },
  linkEmoji: { fontSize: 18 },
  linkArrow: { fontSize: 16, color: COLORS.textSecondary },
  privacyCard: {
    marginHorizontal: 16,
    marginTop: 20,
    padding: 16,
  },
  privacyTitle: { fontSize: 14, fontWeight: '700', color: COLORS.text, marginBottom: 8 },
  privacyText: { fontSize: 13, color: COLORS.textSecondary, lineHeight: 20 },
  logoutButton: {
    marginHorizontal: 16,
    marginTop: 20,
    backgroundColor: COLORS.danger + '15',
    borderRadius: 14,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.danger + '30',
  },
  logoutText: { fontSize: 15, fontWeight: '700', color: COLORS.danger },
});
