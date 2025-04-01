import { create } from 'zustand';
import { doc, getDoc, setDoc, updateDoc, Timestamp } from 'firebase/firestore';
import { db } from './firebase';

// Types for student progress structure
export interface TopicProgress {
  progress: number; // percentage
  lastStudied: Date;
  materials: Record<string, {
    completed: boolean;
    lastAccessed: Date;
  }>;
}

export interface SubjectProgress {
  topics: Record<string, TopicProgress>;
}

export interface StudentProgress {
  studentId: string;
  subjects: Record<string, SubjectProgress>;
}

interface ProgressState {
  progress: StudentProgress | null;
  isLoading: boolean;
  error: Error | null;
  fetchProgress: (studentId: string) => Promise<void>;
  updateMaterialProgress: (
    studentId: string,
    subject: string,
    topic: string,
    materialId: string,
    completed: boolean
  ) => Promise<void>;
  updateTopicProgress: (
    studentId: string,
    subject: string,
    topic: string,
    progress: number
  ) => Promise<void>;
}

export const useProgressStore = create<ProgressState>((set, get) => ({
  progress: null,
  isLoading: false,
  error: null,

  fetchProgress: async (studentId) => {
    set({ isLoading: true, error: null });
    try {
      const docRef = doc(db, 'student_progress', studentId);
      const docSnap = await getDoc(docRef);
      
      if (docSnap.exists()) {
        const data = docSnap.data();
        
        // Process the data to convert Firestore timestamps to Date objects
        const processedData = {
          studentId,
          subjects: {}
        } as StudentProgress;
        
        // Process each subject
        for (const [subjectKey, subjectData] of Object.entries(data.subjects || {})) {
          processedData.subjects[subjectKey] = { topics: {} };
          
          // Process each topic
          for (const [topicKey, topicData] of Object.entries((subjectData as any).topics || {})) {
            const processedTopic = {
              progress: (topicData as any).progress || 0,
              lastStudied: (topicData as any).lastStudied?.toDate ? 
                (topicData as any).lastStudied.toDate() : 
                new Date((topicData as any).lastStudied),
              materials: {}
            } as TopicProgress;
            
            // Process materials in the topic
            for (const [materialKey, materialData] of Object.entries((topicData as any).materials || {})) {
              processedTopic.materials[materialKey] = {
                completed: (materialData as any).completed || false,
                lastAccessed: (materialData as any).lastAccessed?.toDate ? 
                  (materialData as any).lastAccessed.toDate() : 
                  new Date((materialData as any).lastAccessed)
              };
            }
            
            processedData.subjects[subjectKey].topics[topicKey] = processedTopic;
          }
        }
        
        set({ progress: processedData, isLoading: false });
      } else {
        // Initialize an empty progress object if none exists
        const newProgress: StudentProgress = {
          studentId,
          subjects: {}
        };
        
        // Create the document in Firestore
        await setDoc(docRef, newProgress);
        
        set({ progress: newProgress, isLoading: false });
      }
    } catch (error) {
      console.error('Error fetching student progress:', error);
      set({ error: error as Error, isLoading: false });
    }
  },

  updateMaterialProgress: async (studentId, subject, topic, materialId, completed) => {
    set({ isLoading: true, error: null });
    try {
      const docRef = doc(db, 'student_progress', studentId);
      const docSnap = await getDoc(docRef);
      
      const now = new Date();
      const timestamp = Timestamp.fromDate(now);
      
      if (docSnap.exists()) {
        // Update the existing document
        const data = docSnap.data();
        
        // Create nested structure if it doesn't exist
        if (!data.subjects) data.subjects = {};
        if (!data.subjects[subject]) data.subjects[subject] = { topics: {} };
        if (!data.subjects[subject].topics) data.subjects[subject].topics = {};
        if (!data.subjects[subject].topics[topic]) {
          data.subjects[subject].topics[topic] = {
            progress: 0,
            lastStudied: timestamp,
            materials: {}
          };
        }
        if (!data.subjects[subject].topics[topic].materials) {
          data.subjects[subject].topics[topic].materials = {};
        }
        
        // Update the material progress
        data.subjects[subject].topics[topic].materials[materialId] = {
          completed,
          lastAccessed: timestamp
        };
        
        // Update the last studied time for the topic
        data.subjects[subject].topics[topic].lastStudied = timestamp;
        
        // Calculate the topic progress based on completed materials
        const materials = data.subjects[subject].topics[topic].materials;
        const totalMaterials = Object.keys(materials).length;
        const completedMaterials = Object.values(materials).filter(m => (m as any).completed).length;
        const progress = totalMaterials > 0 ? (completedMaterials / totalMaterials) * 100 : 0;
        
        data.subjects[subject].topics[topic].progress = progress;
        
        // Update in Firestore
        await updateDoc(docRef, { subjects: data.subjects });
        
        // Update the local state
        const currentProgress = get().progress;
        if (currentProgress) {
          // Clone the current progress
          const updatedProgress = { ...currentProgress };
          
          // Ensure the structure exists
          if (!updatedProgress.subjects) updatedProgress.subjects = {};
          if (!updatedProgress.subjects[subject]) updatedProgress.subjects[subject] = { topics: {} };
          if (!updatedProgress.subjects[subject].topics) updatedProgress.subjects[subject].topics = {};
          if (!updatedProgress.subjects[subject].topics[topic]) {
            updatedProgress.subjects[subject].topics[topic] = {
              progress: 0,
              lastStudied: now,
              materials: {}
            };
          }
          if (!updatedProgress.subjects[subject].topics[topic].materials) {
            updatedProgress.subjects[subject].topics[topic].materials = {};
          }
          
          // Update the material
          updatedProgress.subjects[subject].topics[topic].materials[materialId] = {
            completed,
            lastAccessed: now
          };
          
          // Update the last studied and progress
          updatedProgress.subjects[subject].topics[topic].lastStudied = now;
          updatedProgress.subjects[subject].topics[topic].progress = progress;
          
          set({ progress: updatedProgress, isLoading: false });
        }
      } else {
        // Create a new document with this material
        const newProgress: any = {
          studentId,
          subjects: {
            [subject]: {
              topics: {
                [topic]: {
                  progress: completed ? 100 : 0,
                  lastStudied: timestamp,
                  materials: {
                    [materialId]: {
                      completed,
                      lastAccessed: timestamp
                    }
                  }
                }
              }
            }
          }
        };
        
        await setDoc(docRef, newProgress);
        
        // Convert Firestore-friendly structure to our app structure
        const appProgress: StudentProgress = {
          studentId,
          subjects: {
            [subject]: {
              topics: {
                [topic]: {
                  progress: completed ? 100 : 0,
                  lastStudied: now,
                  materials: {
                    [materialId]: {
                      completed,
                      lastAccessed: now
                    }
                  }
                }
              }
            }
          }
        };
        
        set({ progress: appProgress, isLoading: false });
      }
    } catch (error) {
      console.error('Error updating material progress:', error);
      set({ error: error as Error, isLoading: false });
      throw error;
    }
  },

  updateTopicProgress: async (studentId, subject, topic, progress) => {
    set({ isLoading: true, error: null });
    try {
      const docRef = doc(db, 'student_progress', studentId);
      const docSnap = await getDoc(docRef);
      
      const now = new Date();
      const timestamp = Timestamp.fromDate(now);
      
      if (docSnap.exists()) {
        // Update the existing document
        const data = docSnap.data();
        
        // Create nested structure if it doesn't exist
        if (!data.subjects) data.subjects = {};
        if (!data.subjects[subject]) data.subjects[subject] = { topics: {} };
        if (!data.subjects[subject].topics) data.subjects[subject].topics = {};
        if (!data.subjects[subject].topics[topic]) {
          data.subjects[subject].topics[topic] = {
            progress: 0,
            lastStudied: timestamp,
            materials: {}
          };
        }
        
        // Update the topic progress
        data.subjects[subject].topics[topic].progress = progress;
        data.subjects[subject].topics[topic].lastStudied = timestamp;
        
        // Update in Firestore
        await updateDoc(docRef, { subjects: data.subjects });
        
        // Update the local state
        const currentProgress = get().progress;
        if (currentProgress) {
          // Clone the current progress
          const updatedProgress = { ...currentProgress };
          
          // Ensure the structure exists
          if (!updatedProgress.subjects) updatedProgress.subjects = {};
          if (!updatedProgress.subjects[subject]) updatedProgress.subjects[subject] = { topics: {} };
          if (!updatedProgress.subjects[subject].topics) updatedProgress.subjects[subject].topics = {};
          if (!updatedProgress.subjects[subject].topics[topic]) {
            updatedProgress.subjects[subject].topics[topic] = {
              progress,
              lastStudied: now,
              materials: {}
            };
          } else {
            updatedProgress.subjects[subject].topics[topic].progress = progress;
            updatedProgress.subjects[subject].topics[topic].lastStudied = now;
          }
          
          set({ progress: updatedProgress, isLoading: false });
        }
      } else {
        // Create a new document with this topic progress
        const newProgress: any = {
          studentId,
          subjects: {
            [subject]: {
              topics: {
                [topic]: {
                  progress,
                  lastStudied: timestamp,
                  materials: {}
                }
              }
            }
          }
        };
        
        await setDoc(docRef, newProgress);
        
        // Convert Firestore-friendly structure to our app structure
        const appProgress: StudentProgress = {
          studentId,
          subjects: {
            [subject]: {
              topics: {
                [topic]: {
                  progress,
                  lastStudied: now,
                  materials: {}
                }
              }
            }
          }
        };
        
        set({ progress: appProgress, isLoading: false });
      }
    } catch (error) {
      console.error('Error updating topic progress:', error);
      set({ error: error as Error, isLoading: false });
      throw error;
    }
  }
}));
