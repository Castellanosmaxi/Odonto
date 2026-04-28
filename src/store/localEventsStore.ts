import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { EventoCalendario } from '../types';

const STORAGE_KEY = 'local_eventos_v1';

const COLORES_TIPO: Record<string, string> = {
  examen:   '#C41230',
  entrega:  '#F57F17',
  clase:    '#1565C0',
  evento:   '#2E7D32',
};

interface LocalEventsStore {
  eventos: EventoCalendario[];
  cargado: boolean;
  cargar: () => Promise<void>;
  agregar: (evento: Omit<EventoCalendario, 'id' | 'origen' | 'color'>) => Promise<void>;
  editar: (id: string, datos: Partial<Omit<EventoCalendario, 'id' | 'origen'>>) => Promise<void>;
  eliminar: (id: string) => Promise<void>;
}

export const useLocalEventsStore = create<LocalEventsStore>((set, get) => ({
  eventos: [],
  cargado: false,

  cargar: async () => {
    if (get().cargado) return;
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (raw) set({ eventos: JSON.parse(raw), cargado: true });
      else set({ cargado: true });
    } catch (_) { set({ cargado: true }); }
  },

  agregar: async (datos) => {
    const nuevo: EventoCalendario = {
      ...datos,
      id: `local-${Date.now()}-${Math.random().toString(36).slice(2)}`,
      origen: 'local',
      color: COLORES_TIPO[datos.tipo] || '#2E7D32',
    };
    const eventos = [...get().eventos, nuevo];
    set({ eventos });
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(eventos));
  },

  editar: async (id, datos) => {
    const eventos = get().eventos.map(e =>
      e.id === id
        ? { ...e, ...datos, color: COLORES_TIPO[datos.tipo ?? e.tipo] || e.color }
        : e
    );
    set({ eventos });
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(eventos));
  },

  eliminar: async (id) => {
    const eventos = get().eventos.filter(e => e.id !== id);
    set({ eventos });
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(eventos));
  },
}));
