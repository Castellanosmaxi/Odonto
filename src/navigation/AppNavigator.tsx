import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator, Platform, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { useAuthStore } from '../store/authStore';
import { guaraniLogin } from '../services/guaraniService';
import { moodleLogin } from '../services/moodleService';

import LoginScreen from '../screens/LoginScreen';
import HomeScreen from '../screens/HomeScreen';
import CalendarScreen from '../screens/CalendarScreen';
import CoursesScreen from '../screens/CoursesScreen';
import AcademicHistoryScreen from '../screens/AcademicHistoryScreen';
import SettingsScreen from '../screens/SettingsScreen';

import { COLORS } from '../theme';

type TabId = 'home' | 'calendar' | 'courses' | 'history' | 'settings';

const TABS: { id: TabId; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { id: 'home',     label: 'Inicio',     icon: 'home-outline' },
  { id: 'calendar', label: 'Calendario', icon: 'calendar-outline' },
  { id: 'courses',  label: 'Materias',   icon: 'book-outline' },
  { id: 'history',  label: 'Historia',   icon: 'school-outline' },
  { id: 'settings', label: 'Ajustes',    icon: 'settings-outline' },
];

const SCREEN_TITLES: Record<TabId, string> = {
  home: 'Inicio',
  calendar: 'Calendario',
  courses: 'Materias',
  history: 'Historia Académica',
  settings: 'Ajustes',
};

function Header({ title }: { title: string }) {
  return (
    <View style={styles.header}>
      <Text style={styles.headerTitle}>{title}</Text>
    </View>
  );
}

function TabBar({ active, onChange }: { active: TabId; onChange: (t: TabId) => void }) {
  return (
    <View style={styles.tabBar}>
      {TABS.map(tab => {
        const isActive = tab.id === active;
        return (
          <TouchableOpacity
            key={tab.id}
            style={styles.tabItem}
            onPress={() => onChange(tab.id)}
            activeOpacity={0.7}
          >
            <Ionicons
              name={isActive ? tab.icon.replace('-outline', '') as keyof typeof Ionicons.glyphMap : tab.icon}
              size={22}
              color={isActive ? COLORS.primary : COLORS.textSecondary}
            />
            <Text style={[styles.tabLabel, isActive && styles.tabLabelActive]}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

function MainApp() {
  const [activeTab, setActiveTab] = useState<TabId>('home');

  const screens: Record<TabId, React.ReactElement> = {
    home: <HomeScreen />,
    calendar: <CalendarScreen />,
    courses: <CoursesScreen />,
    history: <AcademicHistoryScreen />,
    settings: <SettingsScreen />,
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <Header title={SCREEN_TITLES[activeTab]} />
      <View style={styles.screenContainer}>
        {screens[activeTab]}
      </View>
      <SafeAreaView edges={['bottom']} style={styles.tabBarWrapper}>
        <TabBar active={activeTab} onChange={setActiveTab} />
      </SafeAreaView>
    </SafeAreaView>
  );
}

export default function AppNavigator() {
  const { guaraniLoggedIn, setGuarani, setMoodle, getSavedCredentials } = useAuthStore();
  const [bootstrapping, setBootstrapping] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const saved = await getSavedCredentials();
        if (saved?.guaraniUser && saved?.guaraniPass) {
          try {
            const cookies = await guaraniLogin(saved.guaraniUser, saved.guaraniPass);
            setGuarani(cookies);
          } catch (_) {}
          if (saved.moodleUser && saved.moodlePass) {
            try {
              const session = await moodleLogin(saved.moodleUser, saved.moodlePass);
              setMoodle(session.token, session.userId, session.fullName);
            } catch (_) {}
          }
        }
      } catch (_) {}
      finally { setBootstrapping(false); }
    })();
  }, []);

  if (bootstrapping) {
    return (
      <View style={styles.splash}>
        <Image
          source={{ uri: 'https://campusgrado.odontologia.uba.ar/pluginfile.php/1/theme_enlightlite/logo/0/logoFOv3.png' }}
          style={styles.splashLogo}
          resizeMode="contain"
        />
        <Text style={styles.splashTitle}>OdontoAgenda</Text>
        <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 24 }} />
      </View>
    );
  }

  if (!guaraniLoggedIn) return <LoginScreen />;

  return <MainApp />;
}

const styles = StyleSheet.create({
  splash: {
    flex: 1, justifyContent: 'center', alignItems: 'center',
    backgroundColor: COLORS.background,
  },
  splashLogo: { width: 240, height: 65 },
  splashTitle: { fontSize: 20, fontWeight: '800', color: COLORS.primary, marginTop: 12 },
  safeArea: { flex: 1, backgroundColor: COLORS.background },
  header: {
    backgroundColor: COLORS.card,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerTitle: { fontSize: 18, fontWeight: '700', color: COLORS.text },
  screenContainer: { flex: 1 },
  tabBarWrapper: { backgroundColor: COLORS.card },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: COLORS.card,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 8,
    paddingBottom: Platform.OS === 'ios' ? 0 : 8,
  },
  tabItem: {
    flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 4,
  },
  tabLabel: { fontSize: 10, color: COLORS.textSecondary, marginTop: 3 },
  tabLabelActive: { color: COLORS.primary, fontWeight: '600' },
});
