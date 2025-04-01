import { create } from 'zustand';
import { doc, collection, getDocs, query, where, getDoc, setDoc, updateDoc, arrayUnion, arrayRemove, onSnapshot } from 'firebase/firestore';
import { db } from './firebase';

// Types for the subject management system
export interface Topic {
  id: string;
  name: string;
  description: string;
  order: number;
}

export interface Subject {
  id: string;
  name: string;
  description: string;
  gradeLevel: string[];
  imageUrl?: string;
  topics: Topic[];
  assistantId?: string;  // Link to an OpenAI Assistant
  createdAt: Date;
  updatedAt: Date;
}

export interface LearningMaterial {
  id: string;
  title: string;
  description: string;
  subjectId: string;
  topicId: string;
  type: 'note' | 'textbook' | 'worksheet' | 'video' | 'quiz';
  url?: string;
  content?: string;
  createdAt: Date;
  updatedAt: Date;
}

interface SubjectStore {
  subjects: Subject[];
  userSubjects: string[];
  isLoading: boolean;
  error: Error | null;
  
  // Subject operations
  fetchSubjects: () => Promise<void>;
  fetchUserSubjects: (userId: string) => Promise<void>;
  updateUserSubjects: (userId: string, subjectIds: string[]) => Promise<void>;
  addUserSubject: (userId: string, subjectId: string) => Promise<void>;
  removeUserSubject: (userId: string, subjectId: string) => Promise<void>;
  
  // Topic operations
  getTopicsForSubject: (subjectId: string) => Topic[];
  
  // Assistant-Subject operations
  linkAssistantToSubject: (subjectId: string, assistantId: string) => Promise<void>;
  getSubjectAssistant: (subjectId: string) => Promise<string | null>;
  
  // Subscribe to subjects
  subscribeToSubjects: () => () => void;
  subscribeToUserSubjects: (userId: string) => () => void;
}

export const useSubjectStore = create<SubjectStore>((set, get) => ({
  subjects: [],
  userSubjects: [],
  isLoading: false,
  error: null,
  
  fetchSubjects: async () => {
    set({ isLoading: true, error: null });
    try {
      const subjectsCollection = collection(db, 'subjects');
      const subjectsSnapshot = await getDocs(subjectsCollection);
      
      const subjectsData = subjectsSnapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          name: data.name,
          description: data.description,
          gradeLevel: data.gradeLevel || [],
          imageUrl: data.imageUrl,
          topics: data.topics || [],
          createdAt: data.createdAt?.toDate ? data.createdAt.toDate() : new Date(data.createdAt),
          updatedAt: data.updatedAt?.toDate ? data.updatedAt.toDate() : new Date(data.updatedAt)
        } as Subject;
      });
      
      set({ subjects: subjectsData, isLoading: false });
    } catch (error) {
      console.error('Error fetching subjects:', error);
      set({ error: error as Error, isLoading: false });
    }
  },
  
  fetchUserSubjects: async (userId: string) => {
    set({ isLoading: true, error: null });
    try {
      const userDoc = await getDoc(doc(db, 'users', userId));
      if (userDoc.exists()) {
        const userData = userDoc.data();
        const userSubjects = userData.subjects || [];
        set({ userSubjects, isLoading: false });
      } else {
        set({ userSubjects: [], isLoading: false });
      }
    } catch (error) {
      console.error('Error fetching user subjects:', error);
      set({ error: error as Error, isLoading: false });
    }
  },
  
  updateUserSubjects: async (userId: string, subjectIds: string[]) => {
    set({ isLoading: true, error: null });
    try {
      await updateDoc(doc(db, 'users', userId), {
        subjects: subjectIds,
        updatedAt: new Date()
      });
      set({ userSubjects: subjectIds, isLoading: false });
    } catch (error) {
      console.error('Error updating user subjects:', error);
      set({ error: error as Error, isLoading: false });
    }
  },
  
  addUserSubject: async (userId: string, subjectIdOrName: string) => {
    set({ isLoading: true, error: null });
    try {
      // Log for debugging
      console.log(`Adding subject to user ${userId}: ${subjectIdOrName}`);
      
      await updateDoc(doc(db, 'users', userId), {
        subjects: arrayUnion(subjectIdOrName),
        updatedAt: new Date()
      });
      set(state => ({ 
        userSubjects: [...state.userSubjects, subjectIdOrName],
        isLoading: false 
      }));
    } catch (error) {
      console.error('Error adding user subject:', error);
      set({ error: error as Error, isLoading: false });
    }
  },
  
  removeUserSubject: async (userId: string, subjectIdOrName: string) => {
    set({ isLoading: true, error: null });
    try {
      // Log for debugging
      console.log(`Removing subject from user ${userId}: ${subjectIdOrName}`);
      
      await updateDoc(doc(db, 'users', userId), {
        subjects: arrayRemove(subjectIdOrName),
        updatedAt: new Date()
      });
      set(state => ({ 
        userSubjects: state.userSubjects.filter(id => id !== subjectIdOrName),
        isLoading: false 
      }));
    } catch (error) {
      console.error('Error removing user subject:', error);
      set({ error: error as Error, isLoading: false });
    }
  },
  
  getTopicsForSubject: (subjectId: string) => {
    const subject = get().subjects.find(s => s.id === subjectId);
    return subject?.topics || [];
  },
  
  subscribeToSubjects: () => {
    set({ isLoading: true });
    console.log('Subscribing to all subjects...');
    
    const subjectsCollection = collection(db, 'subjects');
    const unsubscribe = onSnapshot(
      subjectsCollection,
      (snapshot) => {
        console.log(`Subjects snapshot received: ${snapshot.docs.length} documents`);
        const subjectsData = snapshot.docs.map(doc => {
          const data = doc.data();
          return {
            id: doc.id,
            name: data.name,
            description: data.description,
            gradeLevel: data.gradeLevel || [],
            imageUrl: data.imageUrl,
            topics: data.topics || [],
            createdAt: data.createdAt?.toDate ? data.createdAt.toDate() : new Date(data.createdAt),
            updatedAt: data.updatedAt?.toDate ? data.updatedAt.toDate() : new Date(data.updatedAt)
          } as Subject;
        });
        
        console.log('Subjects loaded:', subjectsData.map(s => ({ id: s.id, name: s.name })));
        set({ subjects: subjectsData, isLoading: false, error: null });
      },
      (error) => {
        console.error('Error subscribing to subjects:', error);
        set({ error: error as Error, isLoading: false });
      }
    );
    
    return unsubscribe;
  },
  
  // Assistant-Subject operations
  linkAssistantToSubject: async (subjectId: string, assistantId: string) => {
    set({ isLoading: true, error: null });
    try {
      // 1. Update subject with assistantId
      const subjectRef = doc(db, 'subjects', subjectId);
      await updateDoc(subjectRef, {
        assistantId: assistantId,
        updatedAt: new Date()
      });
      
      // 2. Also update assistant metadata with subjectId
      const assistantRef = doc(db, 'assistants', assistantId);
      await updateDoc(assistantRef, {
        "metadata.subjectId": subjectId,
        updatedAt: new Date()
      });
      
      // 3. Update local state
      set(state => ({
        subjects: state.subjects.map(subject => 
          subject.id === subjectId
            ? { ...subject, assistantId, updatedAt: new Date() }
            : subject
        ),
        isLoading: false
      }));
    } catch (error) {
      console.error('Error linking assistant to subject:', error);
      set({ error: error as Error, isLoading: false });
    }
  },
  
  getSubjectAssistant: async (subjectId: string) => {
    try {
      const subject = get().subjects.find(s => s.id === subjectId);
      
      if (subject?.assistantId) {
        return subject.assistantId;
      }
      
      // If not in local state, fetch from Firestore
      const subjectDoc = await getDoc(doc(db, 'subjects', subjectId));
      if (subjectDoc.exists()) {
        const data = subjectDoc.data();
        return data.assistantId || null;
      }
      
      return null;
    } catch (error) {
      console.error('Error getting subject assistant:', error);
      return null;
    }
  },

  subscribeToUserSubjects: (userId: string) => {
    set({ isLoading: true });
    console.log(`Subscribing to user subjects for user: ${userId}`);
    
    const userDocRef = doc(db, 'users', userId);
    const unsubscribe = onSnapshot(
      userDocRef,
      (docSnapshot) => {
        if (docSnapshot.exists()) {
          const userData = docSnapshot.data();
          const userSubjects = userData.subjects || [];
          console.log(`User subjects received for ${userId}:`, userSubjects);
          set({ userSubjects, isLoading: false, error: null });
        } else {
          console.log(`User document does not exist for ${userId}`);
          set({ userSubjects: [], isLoading: false });
        }
      },
      (error) => {
        console.error(`Error subscribing to user subjects for ${userId}:`, error);
        set({ error: error as Error, isLoading: false });
      }
    );
    
    return unsubscribe;
  }
}));

// Helper function to initialize subjects in Firestore - now only creates empty collection if needed
export const initializeSubjectsInFirestore = async () => {
  try {
    // Check if subjects collection has any documents
    const subjectsCollection = collection(db, 'subjects');
    const snapshot = await getDocs(subjectsCollection);
    
    if (snapshot.empty) {
      console.log('Creating empty subjects collection in Firestore...');
      
      // Create a placeholder document that will be visible in Firebase console
      const placeholderDoc = doc(collection(db, 'subjects'), 'placeholder');
      await setDoc(placeholderDoc, {
        isPlaceholder: true,
        description: 'Placeholder for subjects collection',
        createdAt: new Date(),
        updatedAt: new Date()
      });
      
      console.log('Empty subjects collection initialized in Firestore');
    } else {
      console.log(`Subjects already exist in Firestore (${snapshot.docs.length} documents found)`);
    }
  } catch (error) {
    console.error('Error initializing subjects collection:', error);
  }
};
