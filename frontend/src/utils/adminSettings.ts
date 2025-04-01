import { doc, getDoc, setDoc, updateDoc, collection, getDocs, query, where, deleteDoc, addDoc } from 'firebase/firestore';
import { db } from './firebase';

// Collection names
const SETTINGS_COLLECTION = 'settings';
const SUBJECTS_COLLECTION = 'subjects';
const GRADES_COLLECTION = 'grades';
const SUBJECT_GRADE_COLLECTION = 'subjectGradeRelations';

// Settings document IDs
const OPENAI_SETTINGS_ID = 'openai';
const QUOTA_SETTINGS_ID = 'quotas';
const APP_CONFIG_ID = 'appConfig';

// Types
export interface AppConfig {
  debugMode: boolean;
  lastUpdated: number;
}

export interface OpenAISettings {
  apiKey: string;
  lastUpdated: number;
  isValid?: boolean;
}

export interface QuotaSettings {
  defaultMonthlyQuota: number;
  gradeOverrides: Record<string, number>;
  lastUpdated: number;
}

export interface Subject {
  id: string;
  name: string;
  description?: string;
  icon?: string;
  order?: number;
}

export interface Grade {
  id: string;
  name: string;
  order?: number;
}

export interface SubjectGradeRelation {
  id: string;
  subjectId: string;
  gradeId: string;
  enabled: boolean;
}

// OpenAI Settings
export async function getOpenAISettings(): Promise<OpenAISettings | null> {
  try {
    const docRef = doc(db, SETTINGS_COLLECTION, OPENAI_SETTINGS_ID);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
      return docSnap.data() as OpenAISettings;
    }
    return null;
  } catch (error) {
    console.error('Error getting OpenAI settings:', error);
    return null;
  }
}

export async function saveOpenAISettings(apiKey: string): Promise<boolean> {
  try {
    const isValid = await validateOpenAIKey(apiKey);
    const settings: OpenAISettings = {
      apiKey,
      lastUpdated: Date.now(),
      isValid
    };

    const docRef = doc(db, SETTINGS_COLLECTION, OPENAI_SETTINGS_ID);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
      await updateDoc(docRef, settings);
    } else {
      await setDoc(docRef, settings);
    }

    return true;
  } catch (error) {
    console.error('Error saving OpenAI settings:', error);
    return false;
  }
}

// This would normally call the OpenAI API, but we'll simulate it
async function validateOpenAIKey(apiKey: string): Promise<boolean> {
  // Simple validation for now - in production, you'd make a test call to OpenAI
  if (!apiKey || apiKey.trim().length < 10) {
    return false;
  }
  
  try {
    // In a real implementation, you would call an API endpoint to validate the key
    // For now, we'll just return true if the key is longer than 10 characters
    return true;
  } catch (error) {
    console.error('Error validating OpenAI key:', error);
    return false;
  }
}

// Quota Settings
export async function getQuotaSettings(): Promise<QuotaSettings | null> {
  try {
    const docRef = doc(db, SETTINGS_COLLECTION, QUOTA_SETTINGS_ID);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
      return docSnap.data() as QuotaSettings;
    }
    
    // Return default settings if none exist
    return {
      defaultMonthlyQuota: 100,
      gradeOverrides: {},
      lastUpdated: Date.now()
    };
  } catch (error) {
    console.error('Error getting quota settings:', error);
    return null;
  }
}

export async function saveQuotaSettings(settings: QuotaSettings): Promise<boolean> {
  try {
    const updatedSettings = {
      ...settings,
      lastUpdated: Date.now()
    };

    const docRef = doc(db, SETTINGS_COLLECTION, QUOTA_SETTINGS_ID);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
      await updateDoc(docRef, updatedSettings);
    } else {
      await setDoc(docRef, updatedSettings);
    }

    return true;
  } catch (error) {
    console.error('Error saving quota settings:', error);
    return false;
  }
}

// Subject Management
export async function getAllSubjects(): Promise<Subject[]> {
  try {
    const querySnapshot = await getDocs(collection(db, SUBJECTS_COLLECTION));
    const subjects: Subject[] = [];
    
    querySnapshot.forEach((doc) => {
      subjects.push({
        id: doc.id,
        ...doc.data()
      } as Subject);
    });
    
    // Sort by order field if exists
    return subjects.sort((a, b) => (a.order || 0) - (b.order || 0));
  } catch (error) {
    console.error('Error getting subjects:', error);
    return [];
  }
}

export async function saveSubject(subject: Omit<Subject, 'id'>): Promise<string | null> {
  try {
    const docRef = await addDoc(collection(db, SUBJECTS_COLLECTION), subject);
    return docRef.id;
  } catch (error) {
    console.error('Error saving subject:', error);
    return null;
  }
}

export async function updateSubject(subject: Subject): Promise<boolean> {
  try {
    const { id, ...subjectData } = subject;
    await updateDoc(doc(db, SUBJECTS_COLLECTION, id), subjectData);
    return true;
  } catch (error) {
    console.error('Error updating subject:', error);
    return false;
  }
}

export async function deleteSubject(subjectId: string): Promise<boolean> {
  try {
    // First delete all relations for this subject
    const relationsQuery = query(
      collection(db, SUBJECT_GRADE_COLLECTION),
      where('subjectId', '==', subjectId)
    );
    
    const relationsSnapshot = await getDocs(relationsQuery);
    
    const deletePromises = relationsSnapshot.docs.map(doc => 
      deleteDoc(doc.ref)
    );
    
    await Promise.all(deletePromises);
    
    // Then delete the subject itself
    await deleteDoc(doc(db, SUBJECTS_COLLECTION, subjectId));
    return true;
  } catch (error) {
    console.error('Error deleting subject:', error);
    return false;
  }
}

// Grade Management
export async function getAllGrades(): Promise<Grade[]> {
  try {
    const querySnapshot = await getDocs(collection(db, GRADES_COLLECTION));
    const grades: Grade[] = [];
    
    querySnapshot.forEach((doc) => {
      grades.push({
        id: doc.id,
        ...doc.data()
      } as Grade);
    });
    
    // Sort by order field if exists
    return grades.sort((a, b) => (a.order || 0) - (b.order || 0));
  } catch (error) {
    console.error('Error getting grades:', error);
    return [];
  }
}

export async function saveGrade(grade: Omit<Grade, 'id'>): Promise<string | null> {
  try {
    const docRef = await addDoc(collection(db, GRADES_COLLECTION), grade);
    return docRef.id;
  } catch (error) {
    console.error('Error saving grade:', error);
    return null;
  }
}

export async function updateGrade(grade: Grade): Promise<boolean> {
  try {
    const { id, ...gradeData } = grade;
    await updateDoc(doc(db, GRADES_COLLECTION, id), gradeData);
    return true;
  } catch (error) {
    console.error('Error updating grade:', error);
    return false;
  }
}

// App Configuration
export async function getAppConfig(): Promise<AppConfig | null> {
  try {
    const docRef = doc(db, SETTINGS_COLLECTION, APP_CONFIG_ID);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
      return docSnap.data() as AppConfig;
    }
    
    // Return default settings if none exist
    return {
      debugMode: false,
      lastUpdated: Date.now()
    };
  } catch (error) {
    console.error('Error getting app configuration:', error);
    return null;
  }
}

export async function saveAppConfig(config: AppConfig): Promise<boolean> {
  try {
    const updatedConfig = {
      ...config,
      lastUpdated: Date.now()
    };

    const docRef = doc(db, SETTINGS_COLLECTION, APP_CONFIG_ID);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
      await updateDoc(docRef, updatedConfig);
    } else {
      await setDoc(docRef, updatedConfig);
    }

    return true;
  } catch (error) {
    console.error('Error saving app configuration:', error);
    return false;
  }
}

export async function deleteGrade(gradeId: string): Promise<boolean> {
  try {
    // First delete all relations for this grade
    const relationsQuery = query(
      collection(db, SUBJECT_GRADE_COLLECTION),
      where('gradeId', '==', gradeId)
    );
    
    const relationsSnapshot = await getDocs(relationsQuery);
    
    const deletePromises = relationsSnapshot.docs.map(doc => 
      deleteDoc(doc.ref)
    );
    
    await Promise.all(deletePromises);
    
    // Then delete the grade itself
    await deleteDoc(doc(db, GRADES_COLLECTION, gradeId));
    return true;
  } catch (error) {
    console.error('Error deleting grade:', error);
    return false;
  }
}

// Subject-Grade Relation Management
export async function getSubjectGradeRelations(): Promise<SubjectGradeRelation[]> {
  try {
    const querySnapshot = await getDocs(collection(db, SUBJECT_GRADE_COLLECTION));
    const relations: SubjectGradeRelation[] = [];
    
    querySnapshot.forEach((doc) => {
      relations.push({
        id: doc.id,
        ...doc.data()
      } as SubjectGradeRelation);
    });
    
    return relations;
  } catch (error) {
    console.error('Error getting subject-grade relations:', error);
    return [];
  }
}

export async function getSubjectsForGrade(gradeId: string): Promise<Subject[]> {
  try {
    // First get all relations for this grade
    const relationsQuery = query(
      collection(db, SUBJECT_GRADE_COLLECTION),
      where('gradeId', '==', gradeId),
      where('enabled', '==', true)
    );
    
    const relationsSnapshot = await getDocs(relationsQuery);
    const subjectIds = relationsSnapshot.docs.map(doc => {
      const data = doc.data();
      return data.subjectId;
    });
    
    // Then get the subjects
    const subjects: Subject[] = [];
    
    for (const subjectId of subjectIds) {
      const subjectDoc = await getDoc(doc(db, SUBJECTS_COLLECTION, subjectId));
      if (subjectDoc.exists()) {
        subjects.push({
          id: subjectDoc.id,
          ...subjectDoc.data()
        } as Subject);
      }
    }
    
    return subjects.sort((a, b) => (a.order || 0) - (b.order || 0));
  } catch (error) {
    console.error('Error getting subjects for grade:', error);
    return [];
  }
}

export async function updateSubjectGradeRelation(
  subjectId: string,
  gradeId: string,
  enabled: boolean
): Promise<boolean> {
  try {
    // Check if relation already exists
    const relationsQuery = query(
      collection(db, SUBJECT_GRADE_COLLECTION),
      where('subjectId', '==', subjectId),
      where('gradeId', '==', gradeId)
    );
    
    const relationsSnapshot = await getDocs(relationsQuery);
    
    if (relationsSnapshot.empty) {
      // Create new relation
      await addDoc(collection(db, SUBJECT_GRADE_COLLECTION), {
        subjectId,
        gradeId,
        enabled
      });
    } else {
      // Update existing relation
      const relationDoc = relationsSnapshot.docs[0];
      await updateDoc(relationDoc.ref, { enabled });
    }
    
    return true;
  } catch (error) {
    console.error('Error updating subject-grade relation:', error);
    return false;
  }
}
