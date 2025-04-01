// Export all stores for easier imports
export { useAuthStore } from './authStore';
export { useAssistantStore } from './assistantStore';
export { useSubjectStore, initializeSubjectsInFirestore } from './subjectStore';
export { useThreadsStore } from './threadsStore';
export { useMaterialStore } from './materialStore';
export { useLearningSessionStore } from './learningSessionStore';
export { useQuizStore } from './quizStore';
export { useProgressStore } from './progressStore';
export { useChatHistoryStore } from './chatHistoryStore';
export { useAITutorStore } from './aiTutorStore';


// Export database initializer
export { initializeDatabase } from './dbInitializer';

// Export Firebase related exports
export { auth, db, storage, UserRole } from './firebase';
