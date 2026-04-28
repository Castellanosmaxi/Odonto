import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ScrollView, ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Image,
} from 'react-native';
import { useAuthStore } from '../store/authStore';
import { guaraniLogin } from '../services/guaraniService';
import { moodleLogin } from '../services/moodleService';
import { COLORS } from '../theme';

export default function LoginScreen() {
  const [guaraniUser, setGuaraniUser] = useState('');
  const [guaraniPass, setGuaraniPass] = useState('');
  const [moodleUser, setMoodleUser] = useState('');
  const [moodlePass, setMoodlePass] = useState('');
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState('');

  const { setGuarani, setMoodle, saveCredentials } = useAuthStore();

  const handleLogin = async () => {
    if (!guaraniUser || !guaraniPass) {
      Alert.alert('Campos requeridos', 'Ingresá tus credenciales de Guaraní.');
      return;
    }

    setLoading(true);
    try {
      setStep('Conectando con Guaraní...');
      const cookies = await guaraniLogin(guaraniUser, guaraniPass);
      setGuarani(cookies);

      if (moodleUser && moodlePass) {
        setStep('Conectando con el Campus...');
        const session = await moodleLogin(moodleUser, moodlePass);
        setMoodle(session.token, session.userId, session.fullName);
      }

      setStep('Guardando credenciales...');
      await saveCredentials(guaraniUser, guaraniPass, moodleUser, moodlePass);
      // guaraniLoggedIn pasa a true → AppNavigator re-renderiza a MainTabs
    } catch (e: any) {
      Alert.alert('Error de acceso', e.message || 'No se pudo conectar. Verificá tu conexión y credenciales.');
    } finally {
      setLoading(false);
      setStep('');
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <Image
            source={{ uri: 'https://campusgrado.odontologia.uba.ar/pluginfile.php/1/theme_enlightlite/logo/0/logoFOv3.png' }}
            style={styles.logo}
            resizeMode="contain"
          />
          <Text style={styles.title}>OdontoAgenda</Text>
          <Text style={styles.subtitle}>Tu agenda académica personal</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>SIU Guaraní</Text>
          <Text style={styles.sectionHint}>Sistema de gestión académica</Text>
          <TextInput
            style={styles.input}
            placeholder="Usuario Guaraní"
            placeholderTextColor={COLORS.placeholder}
            value={guaraniUser}
            onChangeText={setGuaraniUser}
            autoCapitalize="none"
            autoCorrect={false}
          />
          <TextInput
            style={styles.input}
            placeholder="Contraseña Guaraní"
            placeholderTextColor={COLORS.placeholder}
            value={guaraniPass}
            onChangeText={setGuaraniPass}
            secureTextEntry
          />
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Campus Grado</Text>
          <Text style={styles.sectionHint}>Moodle · opcional pero recomendado</Text>
          <TextInput
            style={styles.input}
            placeholder="Usuario Campus"
            placeholderTextColor={COLORS.placeholder}
            value={moodleUser}
            onChangeText={setMoodleUser}
            autoCapitalize="none"
            autoCorrect={false}
          />
          <TextInput
            style={styles.input}
            placeholder="Contraseña Campus"
            placeholderTextColor={COLORS.placeholder}
            value={moodlePass}
            onChangeText={setMoodlePass}
            secureTextEntry
          />
        </View>

        {loading ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="large" color={COLORS.primary} />
            <Text style={styles.loadingText}>{step}</Text>
          </View>
        ) : (
          <TouchableOpacity style={styles.button} onPress={handleLogin}>
            <Text style={styles.buttonText}>Ingresar</Text>
          </TouchableOpacity>
        )}

        <Text style={styles.disclaimer}>
          Tus credenciales se guardan de forma segura en tu dispositivo y nunca se envían a servidores externos.
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  scroll: { padding: 24, paddingTop: 60 },
  header: { alignItems: 'center', marginBottom: 36 },
  logo: { width: 220, height: 60, marginBottom: 16 },
  title: { fontSize: 22, fontWeight: '800', color: COLORS.primary, letterSpacing: -0.5 },
  subtitle: { fontSize: 13, color: COLORS.textSecondary, marginTop: 4 },
  section: { marginBottom: 24 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: COLORS.text, marginBottom: 2 },
  sectionHint: { fontSize: 12, color: COLORS.textSecondary, marginBottom: 12 },
  input: {
    backgroundColor: COLORS.card,
    borderRadius: 12,
    padding: 14,
    fontSize: 15,
    color: COLORS.text,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  button: {
    backgroundColor: COLORS.primary,
    borderRadius: 14,
    padding: 16,
    alignItems: 'center',
    marginTop: 8,
  },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  loadingBox: { alignItems: 'center', marginVertical: 20 },
  loadingText: { marginTop: 12, color: COLORS.textSecondary, fontSize: 14 },
  disclaimer: {
    fontSize: 11,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: 24,
    lineHeight: 16,
  },
});
