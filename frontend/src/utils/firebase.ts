import { initializeApp } from 'firebase/app';
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, sendPasswordResetEmail, updateProfile, User } from 'firebase/auth';
import { getFirestore, doc, setDoc, getDoc, collection, query, where, getDocs, enableIndexedDbPersistence, CACHE_SIZE_UNLIMITED } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

// Firebase configuration
// const firebaseConfig = {
//   apiKey: "AIzaSyBM19Wv6L_zRgA2z1dHsWbHk1S-4n1g6wE",
//   authDomain: "ai-tutor-9cd6b.firebaseapp.com",
//   projectId: "ai-tutor-9cd6b",
//   storageBucket: "ai-tutor-9cd6b.firebasestorage.app", // Corrected storage bucket
//   messagingSenderId: "430469858313",
//   appId: "1:430469858313:web:0919528a368e7333d5e4d8",
//   measurementId: "G-6VEGC9LZC4"
// };

const firebaseConfig = {
  apiKey: "AIzaSyBM19Wv6L_zRgA2z1dHsWbHk1S-4n1g6wE",
  authDomain: "ai-tutor-dev-f99a0.firebaseapp.com",
  projectId: "ai-tutor-dev-f99a0",
  storageBucket: "ai-tutor-dev-f99a0.firebasestorage.app",
  messagingSenderId: "415013414725",
  appId: "1:415013414725:web:eb38f071450be6012f802c"
};

// Initialize Firebase - check if already initialized to prevent duplicate app error
let app;
try {
  app = initializeApp(firebaseConfig);
} catch (error: any) {
  if (!/already exists/.test(error.message)) {
    console.error('Firebase initialization error', error);
    throw error;
  }
  // If already initialized, use the existing app
  console.log('Firebase app already initialized, using existing app');
}

const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);

// Enable offline persistence
try {
  enableIndexedDbPersistence(db, {
    cacheSizeBytes: CACHE_SIZE_UNLIMITED
  }).catch((err) => {
    if (err.code === 'failed-precondition') {
      // Multiple tabs open, persistence can only be enabled in one tab at a time
      console.log('Persistence failed: Multiple tabs open');
    } else if (err.code === 'unimplemented') {
      // The current browser does not support persistence
      console.log('Persistence not supported by this browser');
    }
  });
} catch (error) {
  console.error('Error enabling persistence:', error);
}

// User roles
export enum UserRole {
  STUDENT = 'student',
  ADMIN = 'admin'
}

// User profile interface
export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  grade?: string | null;
  subjects?: string[] | null;
  createdAt: Date;
  updatedAt: Date;
}

// Register a new user
export const registerUser = async (
  email: string,
  password: string,
  displayName: string,
  role: UserRole,
  grade?: string,
  subjects?: string[]
): Promise<UserProfile> => {
  let user;

  try {
    // Create the user in Firebase Authentication
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    user = userCredential.user;

    // Update the user's display name
    await updateProfile(user, { displayName });
  } catch (error: any) {
    console.error('Error creating user account:', error);
    throw error;
  }

  // Create user profile in Firestore with safe null values instead of undefined
  // Firestore doesn't accept undefined values
  const userProfile: UserProfile = {
    uid: user.uid,
    email: user.email || email,
    displayName,
    role,
    grade: role === UserRole.STUDENT && grade ? grade : null,
    subjects: role === UserRole.STUDENT && subjects && subjects.length > 0 ? subjects : null,
    createdAt: new Date(),
    updatedAt: new Date()
  };

  try {
    // Convert the profile object to a Firestore-safe object (no undefined values)
    const firestoreProfile = Object.fromEntries(
      Object.entries(userProfile).filter(([_, value]) => value !== undefined)
    );

    // Set a timeout for the Firestore operation
    const timeoutPromise = new Promise<never>((_, reject) => {
      setTimeout(() => reject(new Error('Firestore operation timed out')), 10000); // 10 second timeout
    });

    // Try to save to Firestore with a timeout
    await Promise.race([
      setDoc(doc(db, 'users', user.uid), firestoreProfile),
      timeoutPromise
    ]);

    return userProfile;
  } catch (error) {
    console.error('Error saving user profile to Firestore:', error);
    // If we get here, authentication succeeded but Firestore failed
    // We'll return the profile anyway since the user is authenticated
    console.log('Returning user profile despite Firestore error');
    return userProfile;
  }
};

// Login a user
export const loginUser = async (email: string, password: string): Promise<User> => {
  try {
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    return userCredential.user;
  } catch (error) {
    console.error('Error logging in:', error);
    throw error;
  }
};

// Get user profile from Firestore
export const getUserProfile = async (uid: string): Promise<UserProfile | null> => {
  try {
    const userDoc = await getDoc(doc(db, 'users', uid));
    if (userDoc.exists()) {
      const data = userDoc.data();

      // Convert Firestore timestamps to Date objects and handle null values
      const profile: UserProfile = {
        uid: data.uid,
        email: data.email,
        displayName: data.displayName,
        role: data.role,
        grade: data.grade ?? null,
        subjects: data.subjects ?? null,
        // Handle Firestore timestamps
        createdAt: data.createdAt?.toDate ? data.createdAt.toDate() : new Date(data.createdAt),
        updatedAt: data.updatedAt?.toDate ? data.updatedAt.toDate() : new Date(data.updatedAt)
      };
      

      return profile;
    }
    return null;
  } catch (error) {
    console.error('Error getting user profile:', error);
    throw error;
  }
};

// Log out user
export const logoutUser = async (): Promise<void> => {
  try {
    await signOut(auth);
  } catch (error) {
    console.error('Error logging out:', error);
    throw error;
  }
};

// Send password reset email
export const sendPasswordReset = async (email: string): Promise<void> => {
  try {
    await sendPasswordResetEmail(auth, email);
  } catch (error) {
    console.error('Error sending password reset email:', error);
    throw error;
  }
};

// Check if user is an admin
export const isUserAdmin = async (uid: string): Promise<boolean> => {
  try {
    const userProfile = await getUserProfile(uid);
    return userProfile?.role === UserRole.ADMIN;
  } catch (error) {
    console.error('Error checking if user is admin:', error);
    return false;
  }
};


export const getAvailableSubjects = async (): Promise<{ id: string; name: string }[]> => {
  try {
    // Fetch subjects from Firestore
    const subjectsCollection = collection(db, "subjects");
    const snapshot = await getDocs(subjectsCollection);

    if (!snapshot.empty) {
      // Return an array of objects with id and name
      return snapshot.docs.map(doc => ({
        id: doc.id,
        name: doc.data().name
      }));
    }

    // No subjects found in Firestore
    console.warn("No subjects found in Firestore database");
    return [];
  } catch (error) {
    console.error("Error fetching subjects from Firestore:", error);
    return [];
  }
};

// Get available grades - now looks for all unique grade levels in subjects
export const getAvailableGrades = async (): Promise<string[]> => {
  try {
    // Try to fetch subjects from Firestore to get all grade levels
    const subjectsCollection = collection(db, 'subjects');
    const snapshot = await getDocs(subjectsCollection);

    if (!snapshot.empty) {
      // Create a Set to store unique grade levels
      const gradeSet = new Set<string>();

      // Iterate through all subjects and add their grade levels to the Set
      snapshot.docs.forEach(doc => {
        const data = doc.data();
        if (data.gradeLevel && Array.isArray(data.gradeLevel)) {
          data.gradeLevel.forEach((grade: string) => gradeSet.add(grade));
        }
      });

      // Convert Set to array and sort
      if (gradeSet.size > 0) {
        return Array.from(gradeSet).sort();
      }
      
      // No grades found in Firestore
      console.warn('No grade levels found in Firestore subjects');
      return [];
    }
    
    // No subjects found in Firestore
    console.warn('No subjects found in Firestore database');
    return [];
  } catch (error) {
    console.error('Error fetching grades from Firestore:', error);
    // Return empty list on error
    return [];
  }
};

export { auth, db, storage };
