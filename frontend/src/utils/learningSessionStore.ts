import { create } from 'zustand';
import { collection, addDoc, getDocs, query, where, deleteDoc, doc, updateDoc, orderBy, Timestamp, getDoc } from 'firebase/firestore';
import { db } from './firebase';

export interface LearningSession {
  id: string;
  studentId: string;
  subject: string;
  topic: string;
  materialIds: string[];
  startedAt: Date;
  endedAt?: Date | null;
  duration?: number | null; // in minutes
  progress: number; // percentage
  notes?: string | null;
}

interface LearningSessionState {
  sessions: LearningSession[];
  isLoading: boolean;
  error: Error | null;
  fetchSessions: (studentId: string) => Promise<void>;
  startSession: (session: Omit<LearningSession, 'id' | 'startedAt' | 'endedAt' | 'duration'>) => Promise<string>;
  updateSession: (sessionId: string, updates: Partial<Omit<LearningSession, 'id' | 'studentId'>>) => Promise<void>;
  endSession: (sessionId: string, progress: number, notes?: string) => Promise<void>;
  deleteSession: (sessionId: string) => Promise<void>;
}

export const useLearningSessionStore = create<LearningSessionState>((set, get) => ({
  sessions: [],
  isLoading: false,
  error: null,

  fetchSessions: async (studentId) => {
    set({ isLoading: true, error: null });
    try {
      const q = query(
        collection(db, 'learning_sessions'),
        where('studentId', '==', studentId),
        orderBy('startedAt', 'desc')
      );
      
      const snapshot = await getDocs(q);
      const sessions = snapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          ...data,
          startedAt: data.startedAt?.toDate ? data.startedAt.toDate() : new Date(data.startedAt),
          endedAt: data.endedAt ? (data.endedAt?.toDate ? data.endedAt.toDate() : new Date(data.endedAt)) : null
        } as LearningSession;
      });
      
      set({ sessions, isLoading: false });
    } catch (error) {
      console.error('Error fetching learning sessions:', error);
      set({ error: error as Error, isLoading: false });
    }
  },

  startSession: async (session) => {
    set({ isLoading: true, error: null });
    try {
      const sessionData = {
        ...session,
        startedAt: Timestamp.now(),
        endedAt: null,
        duration: null,
        progress: 0 // Initial progress
      };
      
      const docRef = await addDoc(collection(db, 'learning_sessions'), sessionData);
      
      const newSession = {
        id: docRef.id,
        ...sessionData,
        startedAt: new Date()
      } as LearningSession;
      
      set(state => ({
        sessions: [newSession, ...state.sessions],
        isLoading: false
      }));
      
      return docRef.id;
    } catch (error) {
      console.error('Error starting learning session:', error);
      set({ error: error as Error, isLoading: false });
      throw error;
    }
  },

  updateSession: async (sessionId, updates) => {
    set({ isLoading: true, error: null });
    try {
      const docRef = doc(db, 'learning_sessions', sessionId);
      await updateDoc(docRef, updates);
      
      set(state => ({
        sessions: state.sessions.map(session => 
          session.id === sessionId 
            ? { ...session, ...updates } 
            : session
        ),
        isLoading: false
      }));
    } catch (error) {
      console.error('Error updating learning session:', error);
      set({ error: error as Error, isLoading: false });
      throw error;
    }
  },

  endSession: async (sessionId, progress, notes) => {
    set({ isLoading: true, error: null });
    try {
      const docRef = doc(db, 'learning_sessions', sessionId);
      const docSnap = await getDoc(docRef);
      
      if (!docSnap.exists()) {
        throw new Error('Session not found');
      }
      
      const sessionData = docSnap.data();
      const startTime = sessionData.startedAt.toDate();
      const endTime = new Date();
      const durationMs = endTime.getTime() - startTime.getTime();
      const durationMinutes = Math.round(durationMs / 60000); // Convert to minutes
      
      const updates = {
        endedAt: Timestamp.now(),
        duration: durationMinutes,
        progress,
        notes: notes || null
      };
      
      await updateDoc(docRef, updates);
      
      set(state => ({
        sessions: state.sessions.map(session => 
          session.id === sessionId 
            ? { 
                ...session, 
                ...updates,
                endedAt: new Date(),
                duration: durationMinutes
              } 
            : session
        ),
        isLoading: false
      }));
    } catch (error) {
      console.error('Error ending learning session:', error);
      set({ error: error as Error, isLoading: false });
      throw error;
    }
  },

  deleteSession: async (sessionId) => {
    set({ isLoading: true, error: null });
    try {
      await deleteDoc(doc(db, 'learning_sessions', sessionId));
      
      set(state => ({
        sessions: state.sessions.filter(session => session.id !== sessionId),
        isLoading: false
      }));
    } catch (error) {
      console.error('Error deleting learning session:', error);
      set({ error: error as Error, isLoading: false });
      throw error;
    }
  }
}));
