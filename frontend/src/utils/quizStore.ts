import { create } from 'zustand';
import { collection, addDoc, getDocs, query, where, deleteDoc, doc, updateDoc, orderBy, Timestamp, getDoc } from 'firebase/firestore';
import { db } from './firebase';

interface QuizAnswer {
  questionId: string;
  studentAnswer: string;
  correctAnswer: string;
  isCorrect: boolean;
}

export interface QuizAttempt {
  id: string;
  quizId: string; // Reference to material of type quiz
  studentId: string;
  score: number;
  totalQuestions: number;
  correctAnswers: number;
  startedAt: Date;
  completedAt?: Date | null;
  answers: Record<string, QuizAnswer>;
}

interface QuizState {
  attempts: QuizAttempt[];
  currentAttempt: QuizAttempt | null;
  isLoading: boolean;
  error: Error | null;
  fetchAttempts: (studentId: string) => Promise<void>;
  startQuizAttempt: (quizId: string, studentId: string, totalQuestions: number) => Promise<string>;
  submitAnswer: (questionId: string, studentAnswer: string, correctAnswer: string) => Promise<void>;
  finishQuizAttempt: () => Promise<void>;
  deleteAttempt: (attemptId: string) => Promise<void>;
}

export const useQuizStore = create<QuizState>((set, get) => ({
  attempts: [],
  currentAttempt: null,
  isLoading: false,
  error: null,

  fetchAttempts: async (studentId) => {
    set({ isLoading: true, error: null });
    try {
      const q = query(
        collection(db, 'quiz_attempts'),
        where('studentId', '==', studentId),
        orderBy('startedAt', 'desc')
      );
      
      const snapshot = await getDocs(q);
      const attempts = snapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          ...data,
          startedAt: data.startedAt?.toDate ? data.startedAt.toDate() : new Date(data.startedAt),
          completedAt: data.completedAt ? 
            (data.completedAt?.toDate ? data.completedAt.toDate() : new Date(data.completedAt)) : 
            null
        } as QuizAttempt;
      });
      
      set({ attempts, isLoading: false });
    } catch (error) {
      console.error('Error fetching quiz attempts:', error);
      set({ error: error as Error, isLoading: false });
    }
  },

  startQuizAttempt: async (quizId, studentId, totalQuestions) => {
    set({ isLoading: true, error: null });
    try {
      const attemptData = {
        quizId,
        studentId,
        score: 0,
        totalQuestions,
        correctAnswers: 0,
        startedAt: Timestamp.now(),
        completedAt: null,
        answers: {}
      };
      
      const docRef = await addDoc(collection(db, 'quiz_attempts'), attemptData);
      
      const newAttempt = {
        id: docRef.id,
        ...attemptData,
        startedAt: new Date(),
        answers: {} as Record<string, QuizAnswer>
      } as QuizAttempt;
      
      set(state => ({
        attempts: [newAttempt, ...state.attempts],
        currentAttempt: newAttempt,
        isLoading: false
      }));
      
      return docRef.id;
    } catch (error) {
      console.error('Error starting quiz attempt:', error);
      set({ error: error as Error, isLoading: false });
      throw error;
    }
  },

  submitAnswer: async (questionId, studentAnswer, correctAnswer) => {
    const { currentAttempt } = get();
    if (!currentAttempt) {
      throw new Error('No current quiz attempt');
    }
    
    set({ isLoading: true, error: null });
    try {
      const isCorrect = studentAnswer.trim().toLowerCase() === correctAnswer.trim().toLowerCase();
      
      const answer: QuizAnswer = {
        questionId,
        studentAnswer,
        correctAnswer,
        isCorrect
      };
      
      const updatedAnswers = {
        ...currentAttempt.answers,
        [questionId]: answer
      };
      
      const correctAnswers = Object.values(updatedAnswers).filter(a => a.isCorrect).length;
      const score = (correctAnswers / currentAttempt.totalQuestions) * 100;
      
      const updates = {
        answers: updatedAnswers,
        correctAnswers,
        score
      };
      
      const docRef = doc(db, 'quiz_attempts', currentAttempt.id);
      await updateDoc(docRef, updates);
      
      const updatedAttempt = {
        ...currentAttempt,
        ...updates,
      };
      
      set(state => ({
        attempts: state.attempts.map(attempt => 
          attempt.id === currentAttempt.id ? updatedAttempt : attempt
        ),
        currentAttempt: updatedAttempt,
        isLoading: false
      }));
    } catch (error) {
      console.error('Error submitting answer:', error);
      set({ error: error as Error, isLoading: false });
      throw error;
    }
  },

  finishQuizAttempt: async () => {
    const { currentAttempt } = get();
    if (!currentAttempt) {
      throw new Error('No current quiz attempt');
    }
    
    set({ isLoading: true, error: null });
    try {
      const updates = {
        completedAt: Timestamp.now()
      };
      
      const docRef = doc(db, 'quiz_attempts', currentAttempt.id);
      await updateDoc(docRef, updates);
      
      const updatedAttempt = {
        ...currentAttempt,
        completedAt: new Date()
      };
      
      set(state => ({
        attempts: state.attempts.map(attempt => 
          attempt.id === currentAttempt.id ? updatedAttempt : attempt
        ),
        currentAttempt: null, // Clear current attempt
        isLoading: false
      }));
    } catch (error) {
      console.error('Error finishing quiz attempt:', error);
      set({ error: error as Error, isLoading: false });
      throw error;
    }
  },

  deleteAttempt: async (attemptId) => {
    set({ isLoading: true, error: null });
    try {
      await deleteDoc(doc(db, 'quiz_attempts', attemptId));
      
      set(state => ({
        attempts: state.attempts.filter(attempt => attempt.id !== attemptId),
        currentAttempt: state.currentAttempt?.id === attemptId ? null : state.currentAttempt,
        isLoading: false
      }));
    } catch (error) {
      console.error('Error deleting quiz attempt:', error);
      set({ error: error as Error, isLoading: false });
      throw error;
    }
  }
}));
