import { create } from 'zustand';
import * as SecureStore from 'expo-secure-store';

interface AuthStore {
  guaraniCookies: string;
  moodleToken: string;
  moodleUserId: number;
  moodleFullName: string;
  guaraniLoggedIn: boolean;
  moodleLoggedIn: boolean;

  setGuarani: (cookies: string) => void;
  setMoodle: (token: string, userId: number, fullName: string) => void;
  logout: () => void;
  loadSaved: () => Promise<void>;
  saveCredentials: (
    guaraniUser: string,
    guaraniPass: string,
    moodleUser: string,
    moodlePass: string
  ) => Promise<void>;
  getSavedCredentials: () => Promise<{
    guaraniUser: string;
    guaraniPass: string;
    moodleUser: string;
    moodlePass: string;
  } | null>;
}

export const useAuthStore = create<AuthStore>((set, get) => ({
  guaraniCookies: '',
  moodleToken: '',
  moodleUserId: 0,
  moodleFullName: '',
  guaraniLoggedIn: false,
  moodleLoggedIn: false,

  setGuarani: (cookies) => set({ guaraniCookies: cookies, guaraniLoggedIn: true }),

  setMoodle: (token, userId, fullName) =>
    set({ moodleToken: token, moodleUserId: userId, moodleFullName: fullName, moodleLoggedIn: true }),

  logout: () => {
    SecureStore.deleteItemAsync('guarani_user').catch(() => {});
    SecureStore.deleteItemAsync('guarani_pass').catch(() => {});
    SecureStore.deleteItemAsync('moodle_user').catch(() => {});
    SecureStore.deleteItemAsync('moodle_pass').catch(() => {});
    set({
      guaraniCookies: '',
      moodleToken: '',
      moodleUserId: 0,
      moodleFullName: '',
      guaraniLoggedIn: false,
      moodleLoggedIn: false,
    });
  },

  loadSaved: async () => {
    // Just a check – actual re-login happens in SplashScreen
  },

  saveCredentials: async (guaraniUser, guaraniPass, moodleUser, moodlePass) => {
    await SecureStore.setItemAsync('guarani_user', guaraniUser);
    await SecureStore.setItemAsync('guarani_pass', guaraniPass);
    await SecureStore.setItemAsync('moodle_user', moodleUser);
    await SecureStore.setItemAsync('moodle_pass', moodlePass);
  },

  getSavedCredentials: async () => {
    const guaraniUser = await SecureStore.getItemAsync('guarani_user');
    const guaraniPass = await SecureStore.getItemAsync('guarani_pass');
    const moodleUser = await SecureStore.getItemAsync('moodle_user');
    const moodlePass = await SecureStore.getItemAsync('moodle_pass');

    if (!guaraniUser || !guaraniPass) return null;
    return {
      guaraniUser: guaraniUser || '',
      guaraniPass: guaraniPass || '',
      moodleUser: moodleUser || '',
      moodlePass: moodlePass || '',
    };
  },
}));
