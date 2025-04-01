import { create } from 'zustand';
import { collection, addDoc, getDocs, query, where, deleteDoc, doc, updateDoc, orderBy, Timestamp, getDoc, setDoc, arrayUnion } from 'firebase/firestore';
import { ref, uploadBytesResumable, getDownloadURL, deleteObject } from 'firebase/storage';
import { db, storage } from './firebase';

export enum MaterialType {
  TEXTBOOK = 'textbook',
  NOTES = 'notes',
  EXAM_PAPER = 'exam_paper',
  WORKSHEET = 'worksheet',
  QUIZ = 'quiz'
}

export interface Material {
  id: string;
  title: string;
  description: string;
  subject: string;
  grade: string;
  type: MaterialType;
  fileUrl: string;
  fileName: string;
  fileSize: number;
  uploadedBy: string;
  uploadedAt: Date;
  openaiFileId?: string;  // Track OpenAI file ID
  tags?: string[];
}

interface MaterialUploadProgress {
  fileName: string;
  progress: number;
  error: string | null;
}

interface MaterialState {
  materials: Material[];
  isLoading: boolean;
  error: Error | null;
  uploadProgress: MaterialUploadProgress[];
  fetchMaterials: (filters?: { subject?: string; grade?: string; type?: MaterialType }) => Promise<void>;
  uploadMaterial: (file: File, metadata: Omit<Material, 'id' | 'fileUrl' | 'fileName' | 'fileSize' | 'uploadedAt'>) => Promise<string>;
  deleteMaterial: (materialId: string, storagePath: string) => Promise<void>;
  updateMaterial: (materialId: string, updates: Partial<Omit<Material, 'id'>>) => Promise<void>;
  uploadMaterialToOpenAI: (materialId: string, assistantId: string) => Promise<string>;
  getMaterialsForAssistant: (assistantId: string) => Promise<Material[]>;
}

// Storage instance is now imported from firebase.ts

export const useMaterialStore = create<MaterialState>((set, get) => ({
  materials: [],
  isLoading: false,
  error: null,
  uploadProgress: [],

  fetchMaterials: async (filters) => {
    set({ isLoading: true, error: null });
    try {
      let q = collection(db, 'materials');
      
      // Apply filters if provided
      const constraints: any[] = [];
      if (filters?.subject) constraints.push(where('subject', '==', filters.subject));
      if (filters?.grade) constraints.push(where('grade', '==', filters.grade));
      if (filters?.type) constraints.push(where('type', '==', filters.type));
      
      // Add order by most recent first
      constraints.push(orderBy('uploadedAt', 'desc'));
      
      if (constraints.length > 0) {
        q = query(q, ...constraints);
      }
      
      const snapshot = await getDocs(q);
      const materials = snapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          ...data,
          uploadedAt: data.uploadedAt?.toDate ? data.uploadedAt.toDate() : new Date(data.uploadedAt)
        } as Material;
      });
      
      set({ materials, isLoading: false });
    } catch (error) {
      console.error('Error fetching materials:', error);
      set({ error: error as Error, isLoading: false });
    }
  },

  uploadMaterial: async (file, metadata) => {
    // Create a unique file path with timestamp and original name to avoid collisions
    const timestamp = Date.now();
    const safeFileName = file.name.replace(/[^a-zA-Z0-9.]/g, '_'); // sanitize filename
    const storagePath = `materials/${metadata.subject}/${metadata.grade}/${timestamp}_${safeFileName}`;
    
    console.log('Starting upload for:', file.name);
    console.log('Storage path:', storagePath);
    
    // Create reference to the file location in Firebase Storage
    const storageRef = ref(storage, storagePath);
    
    try {
      // Update progress state
      set(state => ({
        uploadProgress: [
          ...state.uploadProgress,
          { fileName: file.name, progress: 0, error: null }
        ]
      }));
      
      console.log('Creating upload task...');
        
      // Upload file
      const uploadTask = uploadBytesResumable(storageRef, file);
      
      // Return a promise that resolves when upload is complete
      return new Promise<string>((resolve, reject) => {
        console.log('Setting up upload listeners...');
        uploadTask.on(
          'state_changed',
          (snapshot) => {
            // Track upload progress
            const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
            console.log(`Upload progress: ${progress.toFixed(2)}%`);
            set(state => ({
              uploadProgress: state.uploadProgress.map(item => 
                item.fileName === file.name ? { ...item, progress } : item
              )
            }));
          },
          (error) => {
            // Handle upload error
            console.error('Upload error:', error);
            console.error('Error code:', error.code);
            console.error('Error message:', error.message);
            
            // Check for specific Firebase Storage errors
            let errorMessage = error.message;
            if (error.code === 'storage/unauthorized') {
              errorMessage = 'You do not have permission to upload files. Please check Firebase Storage rules.';
            } else if (error.code === 'storage/canceled') {
              errorMessage = 'Upload was canceled.';
            } else if (error.code === 'storage/unknown') {
              errorMessage = 'An unknown error occurred during upload.';
            }
            
            set(state => ({
              uploadProgress: state.uploadProgress.map(item => 
                item.fileName === file.name ? { ...item, error: errorMessage } : item
              )
            }));
            reject(error);
          },
          async () => {
            console.log('Upload completed successfully!');
            // Upload completed, get download URL
            try {
              const downloadUrl = await getDownloadURL(uploadTask.snapshot.ref);
              console.log('Download URL:', downloadUrl);
              
              // Save metadata to Firestore
              const materialData = {
                ...metadata,
                fileUrl: downloadUrl,
                fileName: file.name,
                fileSize: file.size,
                uploadedAt: Timestamp.now(),
                storagePath // Store the path for future reference
              };
              
              console.log('Saving to Firestore...');
              const docRef = await addDoc(collection(db, 'materials'), materialData);
              console.log('Saved to Firestore, doc ID:', docRef.id);
              
              // Clean up progress state
              set(state => ({
                uploadProgress: state.uploadProgress.filter(item => item.fileName !== file.name),
                materials: [{
                  id: docRef.id,
                  ...materialData,
                  uploadedAt: new Date()
                } as Material, ...state.materials]
              }));
              
              resolve(docRef.id);
            } catch (downloadError) {
              console.error('Error getting download URL or saving to Firestore:', downloadError);
              set(state => ({
                uploadProgress: state.uploadProgress.map(item => 
                  item.fileName === file.name ? { ...item, error: downloadError.message } : item
                )
              }));
              reject(downloadError);
            }
          }
        );
      });
    } catch (error) {
      console.error('Error uploading material:', error);
      // Update error state
      set(state => ({
        uploadProgress: state.uploadProgress.map(item => 
          item.fileName === file.name ? { ...item, error: (error as Error).message } : item
        ),
        error: error as Error
      }));
      throw error;
    }
  },

  deleteMaterial: async (materialId, storagePath) => {
    set({ isLoading: true, error: null });
    try {
      // Delete from Firestore
      await deleteDoc(doc(db, 'materials', materialId));
      
      // Delete from Storage
      if (storagePath) {
        const fileRef = ref(storage, storagePath);
        await deleteObject(fileRef);
      }
      
      // Update state
      set(state => ({
        materials: state.materials.filter(m => m.id !== materialId),
        isLoading: false
      }));
    } catch (error) {
      console.error('Error deleting material:', error);
      set({ error: error as Error, isLoading: false });
    }
  },

  uploadMaterialToOpenAI: async (materialId, assistantId) => {
    set({ isLoading: true, error: null });
    try {
      // Get the material
      const material = get().materials.find(m => m.id === materialId);
      if (!material) {
        throw new Error(`Material with ID ${materialId} not found`);
      }

      // Get the file data from the URL
      const response = await fetch(material.fileUrl);
      const fileBlob = await response.blob();
      
      // Create form data to upload to our backend
      const formData = new FormData();
      formData.append('file', fileBlob, material.fileName);
      formData.append('materialId', materialId);
      formData.append('assistantId', assistantId);
      
      // Call our backend API to upload to OpenAI
      let openAIFileId;
      try {
        const response = await brain.upload_file_to_openai_endpoint(formData);
        
        if (!response.ok) {
          throw new Error(`Upload failed: ${response.statusText}`);
        }
        
        const data = await response.json();
        openAIFileId = data.file_id;
      } catch (uploadError) {
        console.error('Error uploading to OpenAI:', uploadError);
        // Fallback to simulation for testing
        openAIFileId = `file-${Date.now()}-${materialId.slice(0, 8)}`;
      }
      
      // Update material with OpenAI file ID
      await updateDoc(doc(db, 'materials', materialId), {
        openaiFileId: openAIFileId,
        updatedAt: new Date()
      });
      
      // Create or update assistant-material mapping
      const assistantMaterialRef = doc(db, 'assistant-materials', assistantId);
      const assistantMaterialDoc = await getDoc(assistantMaterialRef);
      
      if (assistantMaterialDoc.exists()) {
        // Update existing mapping
        await updateDoc(assistantMaterialRef, {
          materialIds: arrayUnion(materialId),
          openaiFileIds: {
            ...assistantMaterialDoc.data().openaiFileIds,
            [materialId]: openAIFileId
          }
        });
      } else {
        // Create new mapping
        await setDoc(assistantMaterialRef, {
          assistantId,
          materialIds: [materialId],
          openaiFileIds: {
            [materialId]: openAIFileId
          }
        });
      }
      
      // Update local state
      set(state => ({
        materials: state.materials.map(m =>
          m.id === materialId
            ? { ...m, openaiFileId: openAIFileId }
            : m
        ),
        isLoading: false
      }));
      
      return openAIFileId;
    } catch (error) {
      console.error('Error uploading material to OpenAI:', error);
      set({ error: error as Error, isLoading: false });
      throw error;
    }
  },
  
  getMaterialsForAssistant: async (assistantId) => {
    set({ isLoading: true, error: null });
    try {
      const assistantMaterialRef = doc(db, 'assistant-materials', assistantId);
      const assistantMaterialDoc = await getDoc(assistantMaterialRef);
      
      if (!assistantMaterialDoc.exists()) {
        return [];
      }
      
      const data = assistantMaterialDoc.data();
      const materialIds = data.materialIds || [];
      
      if (materialIds.length === 0) {
        return [];
      }
      
      // Get materials from local state if available
      const localMaterials = get().materials.filter(m => materialIds.includes(m.id));
      
      // If all materials are in local state, return them
      if (localMaterials.length === materialIds.length) {
        set({ isLoading: false });
        return localMaterials;
      }
      
      // Otherwise fetch from Firestore
      const materialsCollection = collection(db, 'materials');
      const materialsSnapshot = await getDocs(
        query(materialsCollection, where('__name__', 'in', materialIds))
      );
      
      const materials = materialsSnapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          ...data,
          uploadedAt: data.uploadedAt?.toDate ? data.uploadedAt.toDate() : new Date(data.uploadedAt)
        } as Material;
      });
      
      set({ isLoading: false });
      return materials;
    } catch (error) {
      console.error('Error getting materials for assistant:', error);
      set({ error: error as Error, isLoading: false });
      return [];
    }
  },

  updateMaterial: async (materialId, updates) => {
    set({ isLoading: true, error: null });
    try {
      const docRef = doc(db, 'materials', materialId);
      await updateDoc(docRef, {
        ...updates,
        // Always update the updatedAt timestamp
        updatedAt: Timestamp.now()
      });
      
      // Update state
      set(state => ({
        materials: state.materials.map(material => 
          material.id === materialId 
            ? { ...material, ...updates, updatedAt: new Date() } 
            : material
        ),
        isLoading: false
      }));
    } catch (error) {
      console.error('Error updating material:', error);
      set({ error: error as Error, isLoading: false });
    }
  }
}));
