import { create } from 'zustand';
import { collection, addDoc, getDocs, query, where, orderBy, limit, doc, getDoc, updateDoc, Timestamp, deleteDoc } from 'firebase/firestore';
import { db } from './firebase';
import brain from 'brain';
import { 
  ThreadResponse, 
  ThreadCreate, 
  MessageRequest, 
  MessageResponse, 
  RunRequest, 
  RunResponse
} from 'types';

// Define the structure of a thread in our store
export interface ThreadSession {
  id: string;
  studentId: string;
  subjectId?: string;
  assistantId?: string;
  title: string;
  metadata: Record<string, any>;
  createdAt: Date;
  messages: MessageResponse[];
}

// Define the interface for our store
interface ThreadsState {
  threads: ThreadSession[];
  currentThread: ThreadSession | null;
  isLoading: boolean;
  isPolling: Record<string, boolean>; // Track polling status by runId
  error: Error | null;
  
  // Thread operations
  fetchThreads: (studentId: string) => Promise<void>;
  fetchThreadMessages: (threadId: string) => Promise<MessageResponse[]>;
  createThread: (studentId: string, title: string, subjectId?: string, assistantId?: string) => Promise<string>;
  
  // Message operations
  sendMessage: (threadId: string, content: string, assistantId: string) => Promise<void>;
  
  // Run operations
  pollRun: (threadId: string, runId: string) => Promise<void>;
}

export const useThreadsStore = create<ThreadsState>((set, get) => ({
  threads: [],
  currentThread: null,
  isLoading: false,
  isPolling: {},
  error: null,
  
  // Fetch all threads for a student
  fetchThreads: async (studentId: string) => {
    set({ isLoading: true, error: null });
    try {
      // Query threads from Firestore
      const q = query(
        collection(db, 'threads'),
        where('metadata.studentId', '==', studentId),
        orderBy('created_at', 'desc')
      );
      
      const snapshot = await getDocs(q);
      const threads = snapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          studentId: data.metadata?.studentId || studentId,
          subjectId: data.metadata?.subjectId,
          assistantId: data.metadata?.assistantId,
          title: data.metadata?.title || 'New Chat',
          metadata: data.metadata || {},
          createdAt: data.created_at?.toDate ? data.created_at.toDate() : new Date(data.created_at),
          messages: [] // Will load messages separately
        } as ThreadSession;
      });
      
      set({ threads, isLoading: false });
    } catch (error) {
      console.error('Error fetching threads:', error);
      set({ error: error as Error, isLoading: false });
    }
  },
  
  // Fetch messages for a specific thread
  fetchThreadMessages: async (threadId: string) => {
    try {
      // Call the API to get messages
      const response = await brain.list_messages_endpoint_v1({ threadId });
      const messages = await response.json() as MessageResponse[];
      
      // Update current thread with messages
      const { currentThread, threads } = get();
      if (currentThread && currentThread.id === threadId) {
        const updatedThread = { ...currentThread, messages };
        set({ currentThread: updatedThread });
      }
      
      // Also update in threads array
      const updatedThreads = threads.map(thread => {
        if (thread.id === threadId) {
          return { ...thread, messages };
        }
        return thread;
      });
      
      set({ threads: updatedThreads });
      
      return messages;
    } catch (error) {
      console.error('Error fetching thread messages:', error);
      throw error;
    }
  },
  
  // Create a new thread
  createThread: async (studentId: string, title: string, subjectId?: string, assistantId?: string) => {
    set({ isLoading: true, error: null });
    try {
      // Create thread metadata
      const metadata = {
        studentId,
        title,
        subjectId,
        assistantId,
        createdAt: new Date().toISOString()
      };
      
      // Call API to create thread
      const threadData: ThreadCreate = {
        metadata
      };
      
      const response = await brain.create_thread_endpoint_v1(threadData);
      const threadResponse = await response.json() as ThreadResponse;
      
      // Create thread session object
      const newThread: ThreadSession = {
        id: threadResponse.id,
        studentId,
        subjectId,
        assistantId,
        title,
        metadata: threadResponse.metadata as Record<string, any>,
        createdAt: new Date(threadResponse.created_at),
        messages: []
      };
      
      // Update state
      set(state => ({
        threads: [newThread, ...state.threads],
        currentThread: newThread,
        isLoading: false
      }));
      
      return threadResponse.id;
    } catch (error) {
      console.error('Error creating thread:', error);
      set({ error: error as Error, isLoading: false });
      throw error;
    }
  },
  
  // Send a message and start a run with an assistant
  sendMessage: async (threadId: string, content: string, assistantId: string, fileIds: string[] = []) => {
    set({ isLoading: true, error: null });
    try {
      // 1. Add the user message
      const messageData: MessageRequest = {
        role: 'user',
        content: content,
        file_ids: fileIds
      };
      
      const messageResponse = await brain.create_message_endpoint_v1({ threadId }, messageData);
      const message = await messageResponse.json() as MessageResponse;
      
      // Update UI with user message
      const { currentThread, threads } = get();
      if (currentThread && currentThread.id === threadId) {
        const updatedMessages = [...currentThread.messages, message];
        const updatedThread = { ...currentThread, messages: updatedMessages };
        set({ currentThread: updatedThread });
      }
      
      // Also update in threads array
      const updatedThreads = threads.map(thread => {
        if (thread.id === threadId) {
          return { 
            ...thread, 
            messages: currentThread && currentThread.id === threadId 
              ? [...currentThread.messages, message] 
              : [...(thread.messages || []), message]
          };
        }
        return thread;
      });
      
      set({ threads: updatedThreads });
      
      // 2. Start a run with the assistant
      const runData: RunRequest = {
        assistant_id: assistantId,
        tools: [{ type: "file_search" }]
      };
      
      const runResponse = await brain.create_run_endpoint_v1({ threadId }, runData);
      const run = await runResponse.json() as RunResponse;
      
      // 3. Start polling for the run status
      get().pollRun(threadId, run.id);
      
      set({ isLoading: false });
    } catch (error) {
      console.error('Error sending message:', error);
      set({ error: error as Error, isLoading: false });
      throw error;
    }
  },
  
  // Poll for run status and update messages when completed
  pollRun: async (threadId: string, runId: string) => {
    // Check if already polling this run
    if (get().isPolling[runId]) return;
    
    // Set polling flag
    set(state => ({
      isPolling: { ...state.isPolling, [runId]: true }
    }));
    
    // Helper to check if we need to continue polling
    const shouldContinuePolling = () => {
      const state = get();
      return state.isPolling[runId];
    };
    
    try {
      let runStatus = '';
      const completedStatuses = ['completed', 'failed', 'cancelled', 'expired'];
      
      // Poll until run is completed
      while (shouldContinuePolling() && !completedStatuses.includes(runStatus)) {
        // Wait before polling again
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        // Get run status
        const response = await brain.get_run_endpoint_v1({ threadId, runId });
        const run = await response.json() as RunResponse;
        runStatus = run.status;
        
        // If run is completed, get latest messages
        if (runStatus === 'completed') {
          await get().fetchThreadMessages(threadId);
        }
      }
    } catch (error) {
      console.error('Error polling run:', error);
    } finally {
      // Clear polling flag
      set(state => ({
        isPolling: { ...state.isPolling, [runId]: false }
      }));
    }
  }
}));