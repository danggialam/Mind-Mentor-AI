import { create } from 'zustand';
import { getAppConfig, saveAppConfig } from './adminSettings';

interface DebugState {
  debugMode: boolean;
  isLoading: boolean;
  initialize: () => Promise<void>;
  setDebugMode: (value: boolean) => Promise<boolean>;
}

export const useDebugStore = create<DebugState>((set, get) => ({
  debugMode: false,
  isLoading: true,
  
  initialize: async () => {
    try {
      set({ isLoading: true });
      const config = await getAppConfig();
      if (config) {
        set({ debugMode: config.debugMode });
      }
    } catch (error) {
      console.error('Error initializing debug mode:', error);
    } finally {
      set({ isLoading: false });
    }
  },
  
  setDebugMode: async (value: boolean) => {
    try {
      const config = await getAppConfig();
      if (!config) return false;
      
      const success = await saveAppConfig({
        ...config,
        debugMode: value,
      });
      
      if (success) {
        set({ debugMode: value });
        return true;
      }
      return false;
    } catch (error) {
      console.error('Error setting debug mode:', error);
      return false;
    }
  },
}));
