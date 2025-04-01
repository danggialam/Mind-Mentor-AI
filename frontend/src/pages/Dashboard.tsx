import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../utils/authStore';
import { useSubjectStore } from '../utils/subjectStore';
import { initializeDatabase } from '../utils/dbInitializer';
import { useDebugStore } from '../utils/debugStore';
import { UserRole } from '../utils/firebase';
import { SideNavbar } from 'components/SideNavbar';
import { DebugUserProfile } from 'components/DebugUserProfile';
import { BasicDebug } from 'components/BasicDebug';
import { SubjectCard } from 'components/SubjectCard';
import { ProgressTracker } from 'components/ProgressTracker';
import { TutorChatPreview } from 'components/TutorChatPreview';
import { QuickActionCard } from 'components/QuickActionCard';
import { useTutorChatStore } from '../utils/tutorChatStore';
import LearningDashboard from 'components/LearningDashboard';

const Dashboard = () => {
  const { subjects, subscribeToSubjects, subscribeToUserSubjects } = useSubjectStore();
  const { user, userProfile, isLoading, logout, error, isAdmin, isStudent } = useAuthStore();
  const { debugMode, initialize: initializeDebugMode } = useDebugStore();
  const { learningStreak, getRecommendedNextTopics } = useTutorChatStore();
  const navigate = useNavigate();
  const [sidebarExpanded, setSidebarExpanded] = useState(true);
  const [selectedSubject, setSelectedSubject] = useState<string>("math");
  
  // Protect this route - redirect to login if not authenticated
  useEffect(() => {
    if (!isLoading && !user) {
      navigate('/login');
    }
  }, [user, isLoading, navigate]);
  
  // Subscribe to subjects data
  useEffect(() => {
    const unsubscribe = subscribeToSubjects();
    return () => unsubscribe();
  }, [subscribeToSubjects]);
  
  // Subscribe to user's subjects
  useEffect(() => {
    if (user?.uid) {
      console.log('Subscribing to user subjects for:', user.uid);
      const unsubscribe = subscribeToUserSubjects(user.uid);
      return () => unsubscribe();
    }
    // Return empty cleanup function when no user
    return () => {};
  }, [subscribeToUserSubjects, user?.uid]);
  
  // Function to clean up mixed subject identifiers (IDs vs names) for Dashboard
  const cleanupSubjectIdentifiers = useCallback(async () => {
    try {
      // More defensive null checking
      if (!user?.uid) return;
      if (!subjects || !Array.isArray(subjects) || subjects.length === 0) return;
      
      // Safely get store state
      const subjectStore = useSubjectStore.getState();
      if (!subjectStore) return;
      
      const currentUserSubjects = subjectStore.userSubjects;
      if (!currentUserSubjects || !Array.isArray(currentUserSubjects) || currentUserSubjects.length === 0) return;
      
      // Only log in development to avoid console noise
      // console.log('Dashboard - Checking for subject ID/name inconsistencies...', currentUserSubjects);
      
      // Create subject map only once (memoized within this function call)
      const subjectMap = new Map(subjects.map(s => s && s.id && s.name ? [s.id, s.name] : null).filter(Boolean));
      if (subjectMap.size === 0) return;
      
      // Find subjects that are stored as IDs instead of names
      const inconsistentEntries = currentUserSubjects.filter(entry => entry && subjectMap.has(entry));
      
      if (inconsistentEntries.length > 0) {
        // console.log('Dashboard - Found inconsistent subject identifiers:', inconsistentEntries);
        
        // Create a clean list with names only
        const cleanSubjects = [...currentUserSubjects];
        
        // Replace IDs with names
        inconsistentEntries.forEach(id => {
          if (!id) return;
          const name = subjectMap.get(id);
          if (name) {
            // Remove the ID and add the name if it doesn't already exist
            const idIndex = cleanSubjects.indexOf(id);
            if (idIndex !== -1) {
              cleanSubjects.splice(idIndex, 1);
              if (!cleanSubjects.includes(name)) {
                cleanSubjects.push(name);
              }
            }
          }
        });
        
        // Remove duplicates and nulls
        const uniqueSubjects = [...new Set(cleanSubjects.filter(Boolean))];
        
        // Only proceed if there's a change to make
        if (JSON.stringify(uniqueSubjects.sort()) !== JSON.stringify([...currentUserSubjects].sort())) {
          // console.log('Dashboard - Updating user subjects to consistent format:', uniqueSubjects);
          
          try {
            // Update in Firestore - directly using updateUserSubjects
            const updater = useSubjectStore.getState().updateUserSubjects;
            if (updater && typeof updater === 'function') {
              await updater(user.uid, uniqueSubjects);
              // console.log('Dashboard - Successfully migrated user subjects to consistent format');
            }
          } catch (error) {
            console.error('Dashboard - Error updating user subjects:', error);
          }
        }
      }
    } catch (error) {
      console.error('Error in cleanupSubjectIdentifiers:', error);
    }
  }, [user?.uid, subjects]);
  
  // Run the cleanup exactly once when data is available, using a ref to track
  const didCleanup = useRef(false);
  useEffect(() => {
    if (!didCleanup.current && subjects.length > 0 && user?.uid) {
      didCleanup.current = true;
      cleanupSubjectIdentifiers();
    }
  }, [subjects, user?.uid, cleanupSubjectIdentifiers]);
  
  // Track if database has been initialized
  const dbInitialized = useRef(false);
  
  // Initialize database when admin logs in
  // Initialize debug mode from global store
  useEffect(() => {
    initializeDebugMode();
  }, [initializeDebugMode]);

  useEffect(() => {
    const initDb = async () => {
      if (isAdmin && user && !dbInitialized.current) {
        console.log('Admin logged in, initializing database...');
        try {
          await initializeDatabase();
          dbInitialized.current = true;
          console.log('Database initialization complete');
        } catch (error) {
          console.error('Failed to initialize database:', error);
        }
      }
    };
    
    initDb();
  }, [isAdmin, user]);

  // Mock data for the dashboard
  const mockWeeklyProgress = [
    { date: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], minutesStudied: 25 },
    { date: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], minutesStudied: 40 },
    { date: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], minutesStudied: 30 },
    { date: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], minutesStudied: 0 },
    { date: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], minutesStudied: 60 },
    { date: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], minutesStudied: 45 },
    { date: new Date().toISOString().split('T')[0], minutesStudied: 15 },
  ];

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  // Error/offline state handler
  const renderOfflineState = () => {
    return (
      <div className="p-6">
        <div className="flex items-center mb-6 bg-amber-50 border border-amber-200 rounded-lg p-4">
          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-amber-500 mr-3">
            <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path>
            <line x1="12" y1="9" x2="12" y2="13"></line>
            <line x1="12" y1="17" x2="12.01" y2="17"></line>
          </svg>
          <div>
            <h3 className="font-medium text-amber-800">Limited Connectivity</h3>
            <p className="text-amber-700 text-sm">We're having trouble connecting to the server. Some features may be limited until connection is restored.</p>
          </div>
        </div>

        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-600">Welcome {user?.displayName || user?.email}. Some features are available in offline mode.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-6">
            <h2 className="text-lg font-semibold text-gray-800 mb-4">Get Help</h2>
            <p className="text-gray-600 mb-4">You can still access some features while offline:</p>
            <ul className="space-y-2 text-gray-600">
              <li className="flex items-center">
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-green-500 mr-2">
                  <polyline points="20 6 9 17 4 12"></polyline>
                </svg>
                Chat with AI tutor
              </li>
              <li className="flex items-center">
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-green-500 mr-2">
                  <polyline points="20 6 9 17 4 12"></polyline>
                </svg>
                Practice with quizzes
              </li>
            </ul>
          </div>
        </div>
      </div>
    );
  }

  // Determine dashboard content based on user role
  const renderAdminDashboard = () => {
    return (
      <div className="p-6">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Admin Dashboard</h1>
          <p className="text-gray-600">Manage materials and monitor student progress</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <QuickActionCard
            title="Upload Learning Materials"
            description="Add textbooks, practice tests, and other resources"
            icon={(
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                <polyline points="17 8 12 3 7 8"></polyline>
                <line x1="12" y1="3" x2="12" y2="15"></line>
              </svg>
            )}
            path="/materials"
            color="indigo"
          />

          <QuickActionCard
            title="Student Progress"
            description="View analytics and track learning progress"
            icon={(
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="18" y1="20" x2="18" y2="10"></line>
                <line x1="12" y1="20" x2="12" y2="4"></line>
                <line x1="6" y1="20" x2="6" y2="14"></line>
              </svg>
            )}
            path="/reports"
            color="purple"
          />
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-6 mb-6">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">Recent Uploads</h2>
          <div className="space-y-4">
            <p className="text-gray-500 text-sm italic">No materials have been uploaded yet.</p>
          </div>
        </div>
      </div>
    );
  };

  const renderStudentDashboard = () => {
    // If we have no user profile but we do have a user, create a simple dashboard
    if (!userProfile) {
      // Simplified dashboard when offline but we know they're a student
      return (
        <div className="p-6">
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-gray-900">My Learning Dashboard</h1>
            <p className="text-gray-600">Welcome back, {user?.displayName || user?.email}.</p>
          </div>
          
          {/* Offline Profile Information Display */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-6 mb-6">
            <h2 className="text-lg font-semibold text-gray-800 mb-4">My Profile</h2>
            <p className="text-gray-500 text-sm italic">Profile information will be displayed when connection is restored.</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
            <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-6">
              <h2 className="text-lg font-semibold text-gray-800 mb-4">Continue Learning</h2>
              <p className="text-gray-500 text-sm mb-4">Your subjects will appear here when connection is restored.</p>
              
              <button
                onClick={() => navigate('/chat')}
                className="w-full py-3 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-lg transition-colors mt-2"
              >
                Chat with AI Tutor
              </button>
            </div>

            <TutorChatPreview />
          </div>
        </div>
      );
    }

    return (
      <div className="p-6">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">My Learning Dashboard</h1>
          <p className="text-gray-600">Welcome back, {userProfile.displayName}. Continue your learning journey!</p>
        </div>
        
        {/* Profile Information Display */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-6 mb-6">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">My Profile</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <p className="text-sm text-gray-500">Grade Level</p>
              <p className="font-medium text-gray-900">{userProfile.grade || 'Not specified'}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Subjects</p>
              <div className="flex flex-wrap gap-2 mt-1">
                {userProfile?.subjects && Array.isArray(userProfile.subjects) && userProfile.subjects.length > 0 ? (
                  subjects
                    .filter(subject => userProfile?.subjects && Array.isArray(userProfile.subjects) && userProfile.subjects.includes(subject.name))
                    .map(subject => (
                      <span key={subject.id} className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-indigo-100 text-indigo-800">
                        {subject.name}
                      </span>
                    ))
                ) : (
                  <span className="text-gray-500">No subjects selected</span>
                )}
              </div>
            </div>
          </div>
        </div>
        
        {/* Learning Analytics Dashboard */}
        {user?.uid && userProfile?.subjects && userProfile.subjects.length > 0 && userProfile.subjects[0] && (
          <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-6 mb-6">
            <h2 className="text-lg font-semibold text-gray-800 mb-4">Learning Analytics</h2>
            <LearningDashboard 
              userId={user.uid} 
              subjectId={userProfile.subjects[0]}
              topicId={userProfile.lastTopicId}
            />
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <div className="space-y-6">
              {/* Debug section only visible when debug mode is enabled */}
              {debugMode && (
                <BasicDebug 
                  userId={user?.uid} 
                  email={user?.email} 
                  displayName={userProfile?.displayName}
                />
              )}
              
              {/* Debug section only visible when debug mode is enabled */}
              {user && debugMode && (
                <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-6 mb-4">
                  <h2 className="text-lg font-semibold text-gray-800 mb-2">Debug Information</h2>
                  <div className="text-sm bg-blue-50 p-3 rounded mb-3">
                    <p className="font-medium">User Profile Subjects: </p>
                    <p>{userProfile?.subjects ? JSON.stringify(userProfile.subjects) : "null"}</p>
                    <p className="font-medium mt-2">Available Subject Objects: </p>
                    <p>{subjects.length} subjects available</p>
                    <details className="mt-1">
                      <summary className="cursor-pointer text-blue-600">View all subjects</summary>
                      <pre className="mt-1 bg-gray-100 p-2 rounded overflow-auto text-xs">
                        {JSON.stringify(subjects.map(s => ({ id: s.id, name: s.name })), null, 2)}
                      </pre>
                    </details>
                    <p className="font-medium mt-2">User Subjects from Store: </p>
                    <p>{useSubjectStore.getState().userSubjects.length} user subjects in store</p>
                    <pre className="mt-1 bg-gray-100 p-2 rounded overflow-auto text-xs">
                      {JSON.stringify(useSubjectStore.getState().userSubjects, null, 2)}
                    </pre>
                    <p className="font-medium mt-2">Filtered Subjects: </p>
                    <p>{subjects.filter(subject => userProfile?.subjects && Array.isArray(userProfile.subjects) && userProfile.subjects.includes(subject.name)).length} subjects match</p>
                    <details className="mt-1">
                      <summary className="cursor-pointer text-blue-600">View filtered subjects</summary>
                      <pre className="mt-1 bg-gray-100 p-2 rounded overflow-auto text-xs">
                        {JSON.stringify(subjects.filter(subject => userProfile?.subjects && Array.isArray(userProfile.subjects) && userProfile.subjects.includes(subject.name)).map(s => ({ id: s.id, name: s.name })), null, 2)}
                      </pre>
                    </details>
                  </div>
                  <DebugUserProfile email={user?.email || 'not-available'} />
                </div>
              )}
            <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-6">
              <h2 className="text-lg font-semibold text-gray-800 mb-4">My Subjects</h2>
              {userProfile?.subjects && Array.isArray(userProfile.subjects) && userProfile.subjects.length > 0 ? (
                <div className="grid grid-cols-1 gap-4">
                  {/* Find matching subject objects by name from userProfile.subjects array */}
                  {subjects.filter(subject => userProfile?.subjects && Array.isArray(userProfile.subjects) && userProfile.subjects.includes(subject.name)).map((subject, index) => (
                    <SubjectCard 
                      key={subject.id} 
                      subject={subject.name} 
                      progress={Math.floor(Math.random() * 100)} 
                      lastStudied={new Date(Date.now() - (index * 24 * 60 * 60 * 1000)).toLocaleDateString()}
                    />
                  ))}
                </div>
              ) : (
                <p className="text-gray-500 text-sm italic">No subjects added yet. Please update your profile to add subjects.</p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <QuickActionCard
                title="Start New Quiz"
                description="Test your knowledge and track progress"
                icon={(
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="10"></circle>
                    <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"></path>
                    <line x1="12" y1="17" x2="12.01" y2="17"></line>
                  </svg>
                )}
                path="/quizzes"
                color="amber"
              />

              <QuickActionCard
                title="Explore Resources"
                description="Browse available learning materials"
                icon={(
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="11" cy="11" r="8"></circle>
                    <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                  </svg>
                )}
                path="/resources"
                color="blue"
              />
            </div>
          </div>

          <div className="space-y-6">
            <TutorChatPreview />
            <ProgressTracker 
              weeklyProgress={mockWeeklyProgress}
              streakDays={learningStreak || 5}
              totalQuizzes={12}
              quizzesPassed={9}
            />
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Sidebar */}
      <SideNavbar />
      
      {/* Main content area */}
      <div className={`flex-1 transition-all duration-300 ${sidebarExpanded ? 'ml-64' : 'ml-20'}`}>
        {/* Mobile header (only visible on small screens) */}
        <header className="bg-white shadow-sm md:hidden">
          <div className="px-4 py-4 flex justify-between items-center">
            <div className="flex items-center">
              <div className="bg-indigo-600 text-white p-2 rounded-lg mr-3">
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M9.5 2A2.5 2.5 0 0 1 12 4.5v15a2.5 2.5 0 0 1-4.96.44 2.5 2.5 0 0 1-2.96-3.08 3 3 0 0 1-.34-5.58 2.5 2.5 0 0 1 1.32-4.24 2.5 2.5 0 0 1 1.98-3A2.5 2.5 0 0 1 9.5 2Z"/>
                  <path d="M14.5 2A2.5 2.5 0 0 0 12 4.5v15a2.5 2.5 0 0 0 4.96.44 2.5 2.5 0 0 0 2.96-3.08 3 3 0 0 0 .34-5.58 2.5 2.5 0 0 0-1.32-4.24 2.5 2.5 0 0 0-1.98-3A2.5 2.5 0 0 0 14.5 2Z"/>
                </svg>
              </div>
              <h1 className="text-xl font-semibold text-gray-900">MindMentor</h1>
            </div>
            
            <button
              onClick={handleLogout}
              className="inline-flex items-center px-3 py-2 border border-transparent text-sm font-medium rounded-md text-indigo-700 bg-indigo-100 hover:bg-indigo-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
            >
              Log out
            </button>
          </div>
        </header>
        
        {/* Main content */}
        <main>
          {isLoading ? (
            <div className="flex justify-center items-center h-64">
              <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-500"></div>
            </div>
          ) : error && user ? (
            // Handle connection error but user is authenticated
            renderOfflineState()
          ) : !userProfile && user ? (
            // User authenticated but no profile - show role-based fallback
            isAdmin ? renderAdminDashboard() : renderStudentDashboard()
          ) : (
            // Normal flow - user and profile available
            userProfile?.role === UserRole.ADMIN ? renderAdminDashboard() : renderStudentDashboard()
          )}
        </main>
      </div>
    </div>
  );
};

export default Dashboard;
