import { initializeSubjectsInFirestore } from './subjectStore';
import { collection, getDocs, doc, setDoc, Timestamp } from 'firebase/firestore';
import { db } from './firebase';

/**
 * Initialize the entire database structure in Firestore
 * This function checks if collections exist and creates them with sample data if they don't
 */
export const initializeDatabase = async () => {
  try {
    console.log('Starting database initialization...');
    
    // Initialize subjects (this function is already implemented in subjectStore.ts)
    await initializeSubjectsInFirestore();
    
    // Initialize materials sample data if needed
    await initializeMaterialsInFirestore();
    
    // Initialize other collections - these are empty templates that will be populated by users
    await ensureCollectionExists('learning_sessions');
    await ensureCollectionExists('quiz_attempts');
    await ensureCollectionExists('student_progress');
    
    console.log('Database initialization complete');
  } catch (error) {
    console.error('Error initializing database:', error);
  }
};

/**
 * Check if a collection exists and create it with a placeholder document if it doesn't
 * This ensures the collection appears in the Firebase console
 */
async function ensureCollectionExists(collectionName: string) {
  try {
    const collectionRef = collection(db, collectionName);
    const snapshot = await getDocs(collectionRef);
    
    if (snapshot.empty) {
      console.log(`Creating placeholder for collection: ${collectionName}`);
      
      // Create a placeholder document that will be visible in Firebase console
      const placeholderDoc = doc(collection(db, collectionName), 'placeholder');
      await setDoc(placeholderDoc, {
        isPlaceholder: true,
        description: `Placeholder for ${collectionName} collection`,
        createdAt: Timestamp.now()
      });
      
      console.log(`Collection ${collectionName} initialized`);
    } else {
      console.log(`Collection ${collectionName} already exists`);
    }
  } catch (error) {
    console.error(`Error ensuring collection ${collectionName} exists:`, error);
  }
}

/**
 * Initialize materials collection with sample data if it's empty
 */
async function initializeMaterialsInFirestore() {
  try {
    const materialsCollection = collection(db, 'materials');
    const snapshot = await getDocs(materialsCollection);
    
    if (snapshot.empty) {
      console.log('Initializing sample materials in Firestore...');
      
      // Sample materials (these are placeholders - in a real app, they would have proper files attached)
      const sampleMaterials = [
        {
          title: 'Algebra Basics',
          description: 'Introduction to algebraic concepts',
          subject: 'Mathematics',
          grade: 'Grade 9',
          type: 'textbook',
          fileName: 'algebra_basics.pdf',
          fileUrl: 'https://example.com/sample/algebra_basics.pdf', // This is a placeholder URL
          fileSize: 1024000,
          uploadedBy: 'system',
          uploadedAt: Timestamp.now(),
          tags: ['algebra', 'basics', 'introduction']
        },
        {
          title: 'Physics Formulas',
          description: 'Common physics formulas and their applications',
          subject: 'Physics',
          grade: 'Grade 11',
          type: 'notes',
          fileName: 'physics_formulas.pdf',
          fileUrl: 'https://example.com/sample/physics_formulas.pdf', // This is a placeholder URL
          fileSize: 512000,
          uploadedBy: 'system',
          uploadedAt: Timestamp.now(),
          tags: ['physics', 'formulas', 'reference']
        },
        {
          title: 'Biology Lab Report',
          description: 'Example lab report structure for biology experiments',
          subject: 'Biology',
          grade: 'Grade 10',
          type: 'worksheet',
          fileName: 'biology_lab_report.docx',
          fileUrl: 'https://example.com/sample/biology_lab_report.docx', // This is a placeholder URL
          fileSize: 256000,
          uploadedBy: 'system',
          uploadedAt: Timestamp.now(),
          tags: ['biology', 'lab', 'report']
        },
        {
          title: 'Chemistry Quiz',
          description: 'Practice quiz on periodic table elements',
          subject: 'Chemistry',
          grade: 'Grade 10',
          type: 'quiz',
          fileName: 'chemistry_quiz.pdf',
          fileUrl: 'https://example.com/sample/chemistry_quiz.pdf', // This is a placeholder URL
          fileSize: 128000,
          uploadedBy: 'system',
          uploadedAt: Timestamp.now(),
          tags: ['chemistry', 'quiz', 'periodic table']
        },
        {
          title: 'English Grammar',
          description: 'Guide to English grammar and punctuation',
          subject: 'English',
          grade: 'Grade 8',
          type: 'textbook',
          fileName: 'english_grammar.pdf',
          fileUrl: 'https://example.com/sample/english_grammar.pdf', // This is a placeholder URL
          fileSize: 768000,
          uploadedBy: 'system',
          uploadedAt: Timestamp.now(),
          tags: ['english', 'grammar', 'punctuation']
        }
      ];
      
      // Add each material to Firestore
      for (const material of sampleMaterials) {
        const docRef = doc(collection(db, 'materials'));
        await setDoc(docRef, {
          ...material,
          id: docRef.id // Use Firestore-generated ID
        });
      }
      
      console.log('Sample materials initialized in Firestore');
    } else {
      console.log('Materials already exist in Firestore');
    }
  } catch (error) {
    console.error('Error initializing materials:', error);
  }
}
