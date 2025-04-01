import { create } from 'zustand';
import { collection, addDoc, getDocs, query, where, orderBy, limit, doc, getDoc, updateDoc, Timestamp, deleteDoc } from 'firebase/firestore';
import { db } from './firebase';

// Types for chat message structure
export interface ChatMessage {
  id: string;
  content: string;
  role: 'user' | 'assistant';
  timestamp: Date;
  metadata?: {
    subject?: string;
    topic?: string;
    materialId?: string;
    followUpQuestions?: string[];
  };
}

export interface ChatSession {
  id: string;
  studentId: string;
  title: string;
  subject?: string;
  topic?: string;
  createdAt: Date;
  updatedAt: Date;
  messages: ChatMessage[];
}

interface ChatHistoryState {
  sessions: ChatSession[];
  currentSession: ChatSession | null;
  isLoading: boolean;
  error: Error | null;
  fetchSessions: (studentId: string) => Promise<void>;
  fetchSessionMessages: (sessionId: string) => Promise<ChatMessage[]>;
  createSession: (studentId: string, title: string, subject?: string, topic?: string) => Promise<string>;
  addMessage: (sessionId: string, content: string, role: 'user' | 'assistant', metadata?: any) => Promise<string>;
  renameSession: (sessionId: string, newTitle: string) => Promise<void>;
  deleteSession: (sessionId: string) => Promise<void>;
}

export const useChatHistoryStore = create<ChatHistoryState>((set, get) => ({
  sessions: [],
  currentSession: null,
  isLoading: false,
  error: null,

  fetchSessions: async (studentId) => {
    set({ isLoading: true, error: null });
    try {
      const q = query(
        collection(db, 'chat_sessions'),
        where('studentId', '==', studentId),
        orderBy('updatedAt', 'desc')
      );
      
      const snapshot = await getDocs(q);
      const sessions = snapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          studentId: data.studentId,
          title: data.title,
          subject: data.subject || undefined,
          topic: data.topic || undefined,
          createdAt: data.createdAt?.toDate ? data.createdAt.toDate() : new Date(data.createdAt),
          updatedAt: data.updatedAt?.toDate ? data.updatedAt.toDate() : new Date(data.updatedAt),
          messages: [] // Will be loaded on demand to avoid unnecessary data fetching
        } as ChatSession;
      });
      
      set({ sessions, isLoading: false });
      return;
    } catch (error) {
      console.error('Error fetching chat sessions:', error);
      set({ error: error as Error, isLoading: false });
    }
  },

  fetchSessionMessages: async (sessionId) => {
    try {
      // Get messages from subcollection
      const messagesRef = collection(db, 'chat_sessions', sessionId, 'messages');
      const q = query(
        messagesRef,
        orderBy('timestamp', 'asc')
      );
      
      const snapshot = await getDocs(q);
      const messages = snapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          content: data.content,
          role: data.role,
          timestamp: data.timestamp?.toDate ? data.timestamp.toDate() : new Date(data.timestamp),
          metadata: data.metadata || undefined
        } as ChatMessage;
      });
      
      // Update the current session with messages if it matches the sessionId
      const { sessions, currentSession } = get();
      if (currentSession && currentSession.id === sessionId) {
        const updatedSession = { ...currentSession, messages };
        set({ currentSession: updatedSession });
      }
      
      // Also update the session in the sessions array
      const updatedSessions = sessions.map(session => {
        if (session.id === sessionId) {
          return { ...session, messages };
        }
        return session;
      });
      
      set({ sessions: updatedSessions });
      
      return messages;
    } catch (error) {
      console.error('Error fetching session messages:', error);
      throw error;
    }
  },

  createSession: async (studentId, title, subject, topic) => {
    set({ isLoading: true, error: null });
    try {
      const now = Timestamp.now();
      const sessionData = {
        studentId,
        title,
        subject: subject || null,
        topic: topic || null,
        createdAt: now,
        updatedAt: now
      };
      
      const docRef = await addDoc(collection(db, 'chat_sessions'), sessionData);
      
      const newSession: ChatSession = {
        id: docRef.id,
        studentId,
        title,
        subject,
        topic,
        createdAt: now.toDate(),
        updatedAt: now.toDate(),
        messages: []
      };
      
      set(state => ({
        sessions: [newSession, ...state.sessions],
        currentSession: newSession,
        isLoading: false
      }));
      
      return docRef.id;
    } catch (error) {
      console.error('Error creating chat session:', error);
      set({ error: error as Error, isLoading: false });
      throw error;
    }
  },

  addMessage: async (sessionId, content, role, metadata) => {
    set({ isLoading: true, error: null });
    try {
      const timestamp = Timestamp.now();
      
      // Add message to subcollection
      const messageData = {
        content,
        role,
        timestamp,
        metadata: metadata || null
      };
      
      const messagesRef = collection(db, 'chat_sessions', sessionId, 'messages');
      const docRef = await addDoc(messagesRef, messageData);
      
      // Update session's updatedAt timestamp
      await updateDoc(doc(db, 'chat_sessions', sessionId), {
        updatedAt: timestamp
      });
      
      // Convert to our app model
      const newMessage: ChatMessage = {
        id: docRef.id,
        content,
        role,
        timestamp: timestamp.toDate(),
        metadata
      };
      
      // Update the current session with the new message
      const { currentSession, sessions } = get();
      if (currentSession && currentSession.id === sessionId) {
        const updatedMessages = [...currentSession.messages, newMessage];
        const updatedSession = { 
          ...currentSession, 
          messages: updatedMessages,
          updatedAt: timestamp.toDate() 
        };
        set({ currentSession: updatedSession });
      }
      
      // Also update the session in the sessions array
      const updatedSessions = sessions.map(session => {
        if (session.id === sessionId) {
          return { 
            ...session, 
            messages: currentSession && currentSession.id === sessionId 
              ? [...currentSession.messages, newMessage] 
              : [...(session.messages || []), newMessage],
            updatedAt: timestamp.toDate() 
          };
        }
        return session;
      });
      
      set({ 
        sessions: updatedSessions,
        isLoading: false 
      });
      
      return docRef.id;
    } catch (error) {
      console.error('Error adding message:', error);
      set({ error: error as Error, isLoading: false });
      throw error;
    }
  },

  renameSession: async (sessionId, newTitle) => {
    set({ isLoading: true, error: null });
    try {
      await updateDoc(doc(db, 'chat_sessions', sessionId), { title: newTitle });
      
      // Update the session title in state
      const { sessions, currentSession } = get();
      
      // Update in sessions array
      const updatedSessions = sessions.map(session => {
        if (session.id === sessionId) {
          return { ...session, title: newTitle };
        }
        return session;
      });
      
      // Update current session if it's the one being renamed
      let updatedCurrentSession = currentSession;
      if (currentSession && currentSession.id === sessionId) {
        updatedCurrentSession = { ...currentSession, title: newTitle };
      }
      
      set({ 
        sessions: updatedSessions,
        currentSession: updatedCurrentSession,
        isLoading: false 
      });
    } catch (error) {
      console.error('Error renaming session:', error);
      set({ error: error as Error, isLoading: false });
      throw error;
    }
  },

  deleteSession: async (sessionId) => {
    set({ isLoading: true, error: null });
    try {
      // First delete all messages in this session's subcollection
      const messagesRef = collection(db, 'chat_sessions', sessionId, 'messages');
      const messagesSnapshot = await getDocs(messagesRef);
      
      // Delete messages in batches (for better performance and to avoid timeouts)
      const deletePromises = messagesSnapshot.docs.map(doc => 
        deleteDoc(doc.ref)
      );
      
      await Promise.all(deletePromises);
      
      // Then delete the session itself
      await deleteDoc(doc(db, 'chat_sessions', sessionId));
      
      // Update state
      const { sessions, currentSession } = get();
      const updatedSessions = sessions.filter(session => session.id !== sessionId);
      
      set({ 
        sessions: updatedSessions,
        currentSession: currentSession?.id === sessionId ? null : currentSession,
        isLoading: false 
      });
    } catch (error) {
      console.error('Error deleting session:', error);
      set({ error: error as Error, isLoading: false });
      throw error;
    }
  }
}));