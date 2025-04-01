import { create } from 'zustand';
import { collection, doc, getDoc, getDocs, addDoc, updateDoc, deleteDoc, query, where } from 'firebase/firestore';
import { db } from './firebase';
import brain from 'brain';
import { AssistantResponse, AssistantCreate, AssistantMetadata } from 'types';

// Type for updating an assistant
interface UpdateAssistantRequest {
  name?: string;
  instructions?: string;
  model?: string;
  metadata?: AssistantMetadata;
  file_ids?: string[];
}

interface AssistantStore {
  assistants: AssistantResponse[];
  isLoading: boolean;
  error: Error | null;
  
  // Assistant operations
  fetchAssistants: () => Promise<void>;
  getAssistantById: (assistantId: string) => Promise<AssistantResponse | null>;
  createAssistant: (data: AssistantCreate) => Promise<string>;
  updateAssistant: (assistantId: string, data: UpdateAssistantRequest) => Promise<void>;
  deleteAssistant: (assistantId: string) => Promise<void>;
}

export const useAssistantStore = create<AssistantStore>((set, get) => ({
  assistants: [],
  isLoading: false,
  error: null,
  
  fetchAssistants: async () => {
    set({ isLoading: true, error: null });
    try {
      const response = await brain.list_assistants_endpoint_v1();
      const data = await response.json();
      set({ assistants: data || [], isLoading: false });
    } catch (error) {
      console.error('Error fetching assistants:', error);
      set({ error: error as Error, isLoading: false });
    }
  },
  
  getAssistantById: async (assistantId: string) => {
    try {
      // Check if we already have it in state
      const cachedAssistant = get().assistants.find(a => a.id === assistantId);
      if (cachedAssistant) return cachedAssistant;
      
      // Otherwise fetch it
      const response = await brain.get_assistant_endpoint_v1({ assistantId });
      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error getting assistant:', error);
      set({ error: error as Error });
      return null;
    }
  },
  
  createAssistant: async (data: AssistantCreate) => {
    set({ isLoading: true, error: null });
    try {
      const response = await brain.create_assistant_endpoint_v1(data);
      const result = await response.json();
      
      // Update local state
      set(state => ({
        assistants: [...state.assistants, result],
        isLoading: false
      }));
      
      return result.id;
    } catch (error) {
      console.error('Error creating assistant:', error);
      set({ error: error as Error, isLoading: false });
      throw error;
    }
  },
  
  updateAssistant: async (assistantId: string, data: UpdateAssistantRequest) => {
    set({ isLoading: true, error: null });
    try {
      // Assuming there is an update endpoint - adjust based on actual API
      const response = await brain.update_assistant_endpoint_v1({ assistantId }, data);
      const result = await response.json();
      
      // Update local state
      set(state => ({
        assistants: state.assistants.map(a => 
          a.id === assistantId ? { ...a, ...result } : a
        ),
        isLoading: false
      }));
    } catch (error) {
      console.error('Error updating assistant:', error);
      set({ error: error as Error, isLoading: false });
      throw error;
    }
  },
  
  deleteAssistant: async (assistantId: string) => {
    set({ isLoading: true, error: null });
    try {
      await brain.delete_assistant_endpoint_v1({ assistantId });
      
      // Update local state
      set(state => ({
        assistants: state.assistants.filter(a => a.id !== assistantId),
        isLoading: false
      }));
    } catch (error) {
      console.error('Error deleting assistant:', error);
      set({ error: error as Error, isLoading: false });
      throw error;
    }
  }
}));