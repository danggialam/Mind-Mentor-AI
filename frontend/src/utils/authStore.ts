import { create } from 'zustand';
import { auth, getUserProfile, logoutUser, UserProfile, UserRole } from './firebase';
import { onAuthStateChanged, User } from 'firebase/auth';

interface AuthState {
  user: User | null;
  userProfile: UserProfile | null;
  isLoading: boolean;
  error: Error | null;
  isInitialized: boolean;
  initialize: () => void;
  logout: () => Promise<void>;
  setUserProfile: (profile: UserProfile | null) => void;
  isAdmin: boolean;
  isStudent: boolean;
}

// Create auth store with Zustand
export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  userProfile: null,
  isLoading: true,
  error: null,
  isInitialized: false,
  isAdmin: false,
  isStudent: false,
  
  initialize: () => {
    // Only initialize once
    if (get().isInitialized) return;
    
    set({ isInitialized: true });
    
    // Track retry attempts to prevent infinite loops
    let retryAttempts = 0;
    const maxRetries = 3;
    
    // Function to fetch user profile with retry logic
    const fetchUserProfile = async (user: User) => {
      console.log('userprofile', user);
      
      try {
        // Get user profile from Firestore
        const userProfile = await getUserProfile(user.uid);
        
        // Reset retry counter on success
        retryAttempts = 0;
        
        set({ 
          user, 
          userProfile,
          isAdmin: userProfile?.role === UserRole.ADMIN,
          isStudent: userProfile?.role === UserRole.STUDENT,
          error: null, // Clear any previous errors
          isLoading: false
        });
        
        return true; // Success
      } catch (error) {
        console.error("Error fetching user profile:", error);
        
        // Set error state but maintain user auth
        set({ 
          user, // Keep user object
          error: error as Error,
          isLoading: false
        });
        
        // Don't set isAdmin/isStudent if we couldn't determine role
        // This will make the UI fall back to a sensible default
        
        // If this was a network error and we haven't exceeded max retries
        // try again in a few seconds
        if (retryAttempts < maxRetries) {
          retryAttempts++;
          console.log(`Retrying profile fetch (${retryAttempts}/${maxRetries}) in 5 seconds...`);
          setTimeout(() => {
            // Only retry if user is still logged in
            if (get().user) {
              fetchUserProfile(user);
            }
          }, 5000);
        }
        
        return false; // Failure
      }
    };
    
    // Set up auth state listener
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      set({ isLoading: true });
      
      if (user) {
        await fetchUserProfile(user);
      } else {
        // User is signed out
        set({ 
          user: null, 
          userProfile: null, 
          isAdmin: false,
          isStudent: false,
          error: null,
          isLoading: false
        });
      }
    });
    
    // Clean up subscription on unmount
    return () => unsubscribe();
  },
  
  logout: async () => {
    try {
      await logoutUser();
      set({ 
        user: null, 
        userProfile: null,
        isAdmin: false,
        isStudent: false
      });
    } catch (error) {
      set({ error: error as Error });
    }
  },
  
  setUserProfile: (profile) => {
    set({ 
      userProfile: profile,
      isAdmin: profile?.role === UserRole.ADMIN,
      isStudent: profile?.role === UserRole.STUDENT
    });
  }
}));

// Initialize auth state when this module is imported
useAuthStore.getState().initialize();
