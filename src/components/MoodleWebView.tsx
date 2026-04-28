import React, { useRef, useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  ActivityIndicator, Platform,
} from 'react-native';
import { WebView, WebViewNavigation } from 'react-native-webview';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SHADOWS } from '../theme';

interface Props {
  url: string;
  title: string;
  moodleUser: string;
  moodlePass: string;
  onClose: () => void;
}

const MOODLE_BASE = 'https://campusgrado.odontologia.uba.ar';
const LOGIN_URL = `${MOODLE_BASE}/login/index.php`;

export default function MoodleWebView({ url, title, moodleUser, moodlePass, onClose }: Props) {
  const webViewRef = useRef<WebView>(null);
  const [loading, setLoading] = useState(true);
  const [canGoBack, setCanGoBack] = useState(false);
  const [currentTitle, setCurrentTitle] = useState(title);

  // Script que se inyecta en cada página que carga
  // Si detecta la pantalla de login de Moodle, rellena y envía automáticamente
  const autoLoginScript = `
    (function() {
      var userField = document.getElementById('username');
      var passField = document.getElementById('password');
      var loginBtn  = document.getElementById('loginbtn');

      if (userField && passField && loginBtn) {
        userField.value = ${JSON.stringify(moodleUser)};
        passField.value = ${JSON.stringify(moodlePass)};
        loginBtn.click();
      }
    })();
    true;
  `;

  const handleNavChange = (nav: WebViewNavigation) => {
    setCanGoBack(nav.canGoBack);
    if (nav.title) setCurrentTitle(nav.title);
  };

  return (
    <View style={styles.container}>
      {/* Barra superior */}
      <View style={styles.bar}>
        <TouchableOpacity onPress={onClose} style={styles.closeBtn} activeOpacity={0.7}>
          <Ionicons name="close" size={22} color={COLORS.text} />
        </TouchableOpacity>

        <Text style={styles.barTitle} numberOfLines={1}>{currentTitle}</Text>

        <TouchableOpacity
          onPress={() => canGoBack && webViewRef.current?.goBack()}
          style={[styles.navBtn, !canGoBack && styles.navBtnDisabled]}
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={20} color={canGoBack ? COLORS.primary : COLORS.border} />
        </TouchableOpacity>
      </View>

      {/* Loading bar */}
      {loading && (
        <View style={styles.loadingBar}>
          <ActivityIndicator size="small" color={COLORS.primary} />
          <Text style={styles.loadingText}>Cargando...</Text>
        </View>
      )}

      <WebView
        ref={webViewRef}
        source={{ uri: url }}
        style={styles.webview}
        onLoadStart={() => setLoading(true)}
        onLoadEnd={() => setLoading(false)}
        onNavigationStateChange={handleNavChange}
        // Inyecta el auto-login cuando la página termina de cargar
        injectedJavaScript={autoLoginScript}
        // Permite que Moodle detecte un browser normal
        userAgent="Mozilla/5.0 (Linux; Android 12; Mobile) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36"
        // Guarda cookies entre páginas del mismo dominio
        sharedCookiesEnabled
        thirdPartyCookiesEnabled
        domStorageEnabled
        javaScriptEnabled
        // Evita que links externos abran el browser del sistema
        onShouldStartLoadWithRequest={req => {
          // Si el link es externo a Moodle, ignorar (no abrir browser)
          return req.url.startsWith(MOODLE_BASE) || req.url.startsWith('about:');
        }}
        startInLoadingState
        renderLoading={() => (
          <View style={styles.fullLoading}>
            <ActivityIndicator size="large" color={COLORS.primary} />
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    paddingHorizontal: 8,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    ...SHADOWS.sm,
  },
  closeBtn: { padding: 8 },
  barTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
    marginHorizontal: 8,
  },
  navBtn: { padding: 8 },
  navBtnDisabled: { opacity: 0.3 },
  loadingBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary + '15',
    paddingHorizontal: 16,
    paddingVertical: 6,
    gap: 8,
  },
  loadingText: { fontSize: 12, color: COLORS.primary },
  webview: { flex: 1 },
  fullLoading: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    justifyContent: 'center', alignItems: 'center',
    backgroundColor: COLORS.background,
  },
});
