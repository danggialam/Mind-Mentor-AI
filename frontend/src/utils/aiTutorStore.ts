import { create } from 'zustand';
import { collection, addDoc, getDocs, query, where, orderBy, Timestamp, doc, getDoc, updateDoc } from 'firebase/firestore';
import { db } from './firebase';

// Types for AI Tutor interactions and preferences
export interface TutorInteraction {
  id: string;
  studentId: string;
  type: 'feedback' | 'hint' | 'explanation' | 'quiz' | 'summary';
  content: string;
  relatedTo: {
    subject?: string;
    topic?: string;
    materialId?: string;
    sessionId?: string;
    quizId?: string;
  };
  timestamp: Date;
  helpful: boolean | null; // Student rating
}

export interface TutorPreferences {
  id: string;
  studentId: string;
  learningStyle: 'visual' | 'auditory' | 'reading' | 'kinesthetic' | 'mixed';
  difficultyLevel: 'beginner' | 'intermediate' | 'advanced' | 'adaptive';
  interactionFrequency: 'low' | 'medium' | 'high';
  feedbackPreference: boolean;
  quizPreference: boolean;
  reminderFrequency: 'never' | 'daily' | 'weekly';
  specialInstructions?: string;
  updatedAt: Date;
}

interface AITutorState {
  interactions: TutorInteraction[];
  preferences: TutorPreferences | null;
  isLoading: boolean;
  error: Error | null;
  fetchInteractions: (studentId: string, limit?: number) => Promise<void>;
  fetchInteractionsByType: (studentId: string, type: TutorInteraction['type']) => Promise<void>;
  fetchInteractionsBySubject: (studentId: string, subject: string) => Promise<void>;
  addInteraction: (interaction: Omit<TutorInteraction, 'id' | 'timestamp'>) => Promise<string>;
  rateInteraction: (interactionId: string, helpful: boolean) => Promise<void>;
  fetchPreferences: (studentId: string) => Promise<void>;
  updatePreferences: (studentId: string, updates: Partial<Omit<TutorPreferences, 'id' | 'studentId' | 'updatedAt'>>) => Promise<void>;
}

export const useAITutorStore = create<AITutorState>((set, get) => ({
  interactions: [],
  preferences: null,
  isLoading: false,
  error: null,

  fetchInteractions: async (studentId, limit = 20) => {
    set({ isLoading: true, error: null });
    try {
      const q = query(
        collection(db, 'tutor_interactions'),
        where('studentId', '==', studentId),
        orderBy('timestamp', 'desc'),
        limit(limit)
      );
      
      const snapshot = await getDocs(q);
      const interactions = snapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          studentId: data.studentId,
          type: data.type,
          content: data.content,
          relatedTo: data.relatedTo || {},
          timestamp: data.timestamp?.toDate ? data.timestamp.toDate() : new Date(data.timestamp),
          helpful: data.helpful
        } as TutorInteraction;
      });
      
      set({ interactions, isLoading: false });
    } catch (error) {
      console.error('Error fetching tutor interactions:', error);
      set({ error: error as Error, isLoading: false });
    }
  },

  fetchInteractionsByType: async (studentId, type) => {
    set({ isLoading: true, error: null });
    try {
      const q = query(
        collection(db, 'tutor_interactions'),
        where('studentId', '==', studentId),
        where('type', '==', type),
        orderBy('timestamp', 'desc')
      );
      
      const snapshot = await getDocs(q);
      const interactions = snapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          studentId: data.studentId,
          type: data.type,
          content: data.content,
          relatedTo: data.relatedTo || {},
          timestamp: data.timestamp?.toDate ? data.timestamp.toDate() : new Date(data.timestamp),
          helpful: data.helpful
        } as TutorInteraction;
      });
      
      set({ interactions, isLoading: false });
    } catch (error) {
      console.error('Error fetching tutor interactions by type:', error);
      set({ error: error as Error, isLoading: false });
    }
  },

  fetchInteractionsBySubject: async (studentId, subject) => {
    set({ isLoading: true, error: null });
    try {
      const q = query(
        collection(db, 'tutor_interactions'),
        where('studentId', '==', studentId),
        where('relatedTo.subject', '==', subject),
        orderBy('timestamp', 'desc')
      );
      
      const snapshot = await getDocs(q);
      const interactions = snapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          studentId: data.studentId,
          type: data.type,
          content: data.content,
          relatedTo: data.relatedTo || {},
          timestamp: data.timestamp?.toDate ? data.timestamp.toDate() : new Date(data.timestamp),
          helpful: data.helpful
        } as TutorInteraction;
      });
      
      set({ interactions, isLoading: false });
    } catch (error) {
      console.error('Error fetching tutor interactions by subject:', error);
      set({ error: error as Error, isLoading: false });
    }
  },

  addInteraction: async (interaction) => {
    set({ isLoading: true, error: null });
    try {
      const timestamp = Timestamp.now();
      
      const interactionData = {
        ...interaction,
        timestamp,
        helpful: null // Initially unrated
      };
      
      const docRef = await addDoc(collection(db, 'tutor_interactions'), interactionData);
      
      const newInteraction: TutorInteraction = {
        id: docRef.id,
        ...interaction,
        timestamp: timestamp.toDate(),
        helpful: null
      };
      
      set(state => ({
        interactions: [newInteraction, ...state.interactions],
        isLoading: false
      }));
      
      return docRef.id;
    } catch (error) {
      console.error('Error adding tutor interaction:', error);
      set({ error: error as Error, isLoading: false });
      throw error;
    }
  },

  rateInteraction: async (interactionId, helpful) => {
    set({ isLoading: true, error: null });
    try {
      await updateDoc(doc(db, 'tutor_interactions', interactionId), { helpful });
      
      // Update the interaction rating in state
      set(state => ({
        interactions: state.interactions.map(interaction => 
          interaction.id === interactionId 
            ? { ...interaction, helpful } 
            : interaction
        ),
        isLoading: false
      }));
    } catch (error) {
      console.error('Error rating tutor interaction:', error);
      set({ error: error as Error, isLoading: false });
      throw error;
    }
  },

  fetchPreferences: async (studentId) => {
    set({ isLoading: true, error: null });
    try {
      const docRef = doc(db, 'tutor_preferences', studentId);
      const docSnap = await getDoc(docRef);
      
      if (docSnap.exists()) {
        const data = docSnap.data();
        const preferences: TutorPreferences = {
          id: docSnap.id,
          studentId,
          learningStyle: data.learningStyle || 'mixed',
          difficultyLevel: data.difficultyLevel || 'adaptive',
          interactionFrequency: data.interactionFrequency || 'medium',
          feedbackPreference: data.feedbackPreference ?? true,
          quizPreference: data.quizPreference ?? true,
          reminderFrequency: data.reminderFrequency || 'never',
          specialInstructions: data.specialInstructions || undefined,
          updatedAt: data.updatedAt?.toDate ? data.updatedAt.toDate() : new Date(data.updatedAt)
        };
        
        set({ preferences, isLoading: false });
      } else {
        // Set default preferences if none exist
        const defaultPreferences: TutorPreferences = {
          id: studentId,
          studentId,
          learningStyle: 'mixed',
          difficultyLevel: 'adaptive',
          interactionFrequency: 'medium',
          feedbackPreference: true,
          quizPreference: true,
          reminderFrequency: 'never',
          updatedAt: new Date()
        };
        
        // Store default preferences
        await setDoc(doc(db, 'tutor_preferences', studentId), {
          ...defaultPreferences,
          updatedAt: Timestamp.now()
        });
        
        set({ preferences: defaultPreferences, isLoading: false });
      }
    } catch (error) {
      console.error('Error fetching tutor preferences:', error);
      set({ error: error as Error, isLoading: false });
    }
  },

  updatePreferences: async (studentId, updates) => {
    set({ isLoading: true, error: null });
    try {
      const timestamp = Timestamp.now();
      const updatesWithTimestamp = {
        ...updates,
        updatedAt: timestamp
      };
      
      await updateDoc(doc(db, 'tutor_preferences', studentId), updatesWithTimestamp);
      
      // Update preferences in state
      const { preferences } = get();
      if (preferences && preferences.id === studentId) {
        const updatedPreferences = {
          ...preferences,
          ...updates,
          updatedAt: timestamp.toDate()
        };
        
        set({ preferences: updatedPreferences, isLoading: false });
      }
    } catch (error) {
      console.error('Error updating tutor preferences:', error);
      set({ error: error as Error, isLoading: false });
      throw error;
    }
  }
}));