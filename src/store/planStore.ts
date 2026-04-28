import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = 'plan_materias_v1';

export type EstadoMateria = 'pendiente' | 'cursando' | 'aprobada' | 'desaprobada';

export interface ProgresMateria {
  id: string;
  estado: EstadoMateria;
  nota?: number;           // nota final (1-10)
  vecesRendida: number;    // cantidad de veces que la cursó/rindió
  anioAprobacion?: number; // año en que la aprobó
  notas?: string;          // notas personales
}

interface PlanStore {
  progreso: Record<string, ProgresMateria>;
  cargado: boolean;
  cargar: () => Promise<void>;
  actualizarMateria: (id: string, datos: Partial<Omit<ProgresMateria, 'id'>>) => Promise<void>;
  incrementarVeces: (id: string) => Promise<void>;
  resetMateria: (id: string) => Promise<void>;
  getMateria: (id: string) => ProgresMateria;
}

const DEFAULT_MATERIA = (id: string): ProgresMateria => ({
  id,
  estado: 'pendiente',
  vecesRendida: 0,
});

export const usePlanStore = create<PlanStore>((set, get) => ({
  progreso: {},
  cargado: false,

  cargar: async () => {
    if (get().cargado) return;
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (raw) set({ progreso: JSON.parse(raw), cargado: true });
      else set({ cargado: true });
    } catch (_) { set({ cargado: true }); }
  },

  actualizarMateria: async (id, datos) => {
    const actual = get().progreso[id] || DEFAULT_MATERIA(id);
    const nuevo = { ...actual, ...datos };
    const progreso = { ...get().progreso, [id]: nuevo };
    set({ progreso });
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(progreso));
  },

  incrementarVeces: async (id) => {
    const actual = get().progreso[id] || DEFAULT_MATERIA(id);
    const nuevo = { ...actual, vecesRendida: (actual.vecesRendida || 0) + 1 };
    const progreso = { ...get().progreso, [id]: nuevo };
    set({ progreso });
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(progreso));
  },

  resetMateria: async (id) => {
    const progreso = { ...get().progreso };
    delete progreso[id];
    set({ progreso });
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(progreso));
  },

  getMateria: (id) => get().progreso[id] || DEFAULT_MATERIA(id),
}));
