import React, { useEffect, useState, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { SideNavbar } from 'components/SideNavbar';
import { DebugUserProfile } from 'components/DebugUserProfile';
import { BasicDebug } from 'components/BasicDebug';
import { useAuthStore } from '../utils/authStore';
import { useSubjectStore, Subject, Topic, initializeSubjectsInFirestore } from '../utils/subjectStore';
import { useDebugStore } from '../utils/debugStore';

const Subjects = () => {
  const navigate = useNavigate();
  const { user, userProfile, isLoading: authLoading } = useAuthStore();
  const { 
    subjects, 
    userSubjects, 
    isLoading: subjectsLoading,
    error,
    fetchSubjects,
    fetchUserSubjects,
    subscribeToSubjects,
    subscribeToUserSubjects,
    addUserSubject,
    removeUserSubject
  } = useSubjectStore();
  
  // Grade is now automatically determined from user profile
  const [showOnlyUserSubjects, setShowOnlyUserSubjects] = useState<boolean>(true);
  const [sidebarExpanded, setSidebarExpanded] = useState(true);
  const [isInitializing, setIsInitializing] = useState(false);
  const { debugMode, initialize: initializeDebugMode } = useDebugStore();

  // Navigation guard
  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/login');
    }
  }, [user, authLoading, navigate]);

  // Initialize debug mode from global store
  useEffect(() => {
    initializeDebugMode();
  }, [initializeDebugMode]);

  // Function to clean up mixed subject identifiers (IDs vs names)
  const cleanupSubjectIdentifiers = useCallback(async () => {
    try {
      // Defensive null checking
      if (!user?.uid) return;
      if (!subjects || !Array.isArray(subjects) || subjects.length === 0) return;
      if (!userSubjects || !Array.isArray(userSubjects) || userSubjects.length === 0) return;
      
      // console.log('Checking for subject ID/name inconsistencies...');
      
      // Find subjects that are stored as IDs instead of names
      const subjectMap = new Map(subjects.map(s => s && s.id && s.name ? [s.id, s.name] : null).filter(Boolean));
      if (subjectMap.size === 0) return;
      
      const inconsistentEntries = userSubjects.filter(entry => entry && subjectMap.has(entry));
      
      if (inconsistentEntries.length > 0) {
        // console.log('Found inconsistent subject identifiers:', inconsistentEntries);
        
        // Create a clean list with names only
        const cleanSubjects = [...userSubjects];
        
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
        if (JSON.stringify(uniqueSubjects.sort()) !== JSON.stringify([...userSubjects].sort())) {
          // console.log('Updating user subjects to consistent format:', uniqueSubjects);
          
          try {
            // Update in Firestore
            await useSubjectStore.getState().updateUserSubjects(user.uid, uniqueSubjects);
            // console.log('Successfully migrated user subjects to consistent format');
          } catch (error) {
            console.error('Error updating user subjects:', error);
          }
        }
      }
    } catch (error) {
      console.error('Error in cleanupSubjectIdentifiers:', error);
    }
  }, [user, subjects, userSubjects]);
  
  // Initialize subjects in Firestore and fetch subjects
  useEffect(() => {
    const initialize = async () => {
      if (user) {
        setIsInitializing(true);
        
        try {
          // Initialize subjects in Firestore if needed
          await initializeSubjectsInFirestore();
          
          // Set up subscriptions
          const unsubSubjects = subscribeToSubjects();
          const unsubUserSubjects = subscribeToUserSubjects(user.uid);
          
          return () => {
            unsubSubjects();
            unsubUserSubjects();
          };
        } catch (error) {
          console.error('Error initializing subjects:', error);
        } finally {
          setIsInitializing(false);
        }
      }
    };
    
    initialize();
  }, [user, subscribeToSubjects, subscribeToUserSubjects]);
  
  // Run the cleanup exactly once when data is available, using a ref to track
  const didCleanup = useRef(false);
  useEffect(() => {
    if (!didCleanup.current && subjects.length > 0 && userSubjects.length > 0) {
      didCleanup.current = true;
      cleanupSubjectIdentifiers();
    }
  }, [subjects, userSubjects, cleanupSubjectIdentifiers]);

  // No need for grade selection effect anymore as we'll use profile grade directly

  // Toggle user subject subscription - always use subject names for consistency
  const toggleSubjectSubscription = async (subjectId: string) => {
    try {
      // Defensive null checking
      if (!user?.uid) {
        console.warn('Cannot toggle subject: User not authenticated');
        return;
      }
      
      if (!subjectId) {
        console.warn('Cannot toggle subject: Invalid subject ID');
        return;
      }
      
      // Find the subject to get its name
      const subject = subjects.find(s => s && s.id === subjectId);
      if (!subject || !subject.name) {
        console.error(`Subject with ID ${subjectId} not found or missing name`);
        return;
      }
      
      const subjectName = subject.name;
      const isSubscribed = Array.isArray(userSubjects) && userSubjects.includes(subjectName);
      
      // console.log(`Toggle subscription for ${subjectName} (ID: ${subjectId}), currently subscribed: ${isSubscribed}`);
      
      if (isSubscribed) {
        await removeUserSubject(user.uid, subjectName);
      } else {
        await addUserSubject(user.uid, subjectName);
      }
    } catch (error) {
      console.error('Error toggling subject subscription:', error);
    }
  };

  // Filter subjects - depending on view mode, always using user's grade
  const getFilteredSubjects = useCallback(() => {
    // Get the user's grade from profile
    const userGrade = userProfile?.grade || '';
    
    console.log('Filtering subjects with these parameters:', {
      userGrade,
      showOnlyUserSubjects,
      totalSubjects: subjects.length,
      userSubjectsCount: Array.isArray(userSubjects) ? userSubjects.length : 0,
      userSubjects
    });

    if (showOnlyUserSubjects) {
      // "My Subjects" mode - only show subjects the user has selected
      const filtered = subjects.filter(subject => {
        // User has this subject - with null checking and matching by name
        const isUserSubject = Array.isArray(userSubjects) && userSubjects.includes(subject.name);
        
        // Matches user's grade - with null checking
        const matchesGrade = !userGrade || 
          (Array.isArray(subject.gradeLevel) && subject.gradeLevel.includes(userGrade));
        
        return isUserSubject && matchesGrade;
      });
      
      console.log('My Subjects filtered result:', filtered.length, 'subjects');
      return filtered;
    } else {
      // "All Subjects" mode - show all subjects for user's grade
      const filtered = subjects.filter(subject => {
        // With null checking
        return !userGrade || 
          (Array.isArray(subject.gradeLevel) && subject.gradeLevel.includes(userGrade));
      });
      
      console.log('All Subjects filtered result:', filtered.length, 'subjects');
      return filtered;
    }
  }, [subjects, userSubjects, userProfile, showOnlyUserSubjects]);
  
  const filteredSubjects = getFilteredSubjects();

  // No longer need grade change handler as it's automatic from user profile

  // Loading state
  if (authLoading || subjectsLoading || isInitializing) {
    return (
      <div className="min-h-screen bg-gray-50 flex">
        <SideNavbar />
        <div className={`flex-1 transition-all duration-300 ${sidebarExpanded ? 'ml-64' : 'ml-20'}`}>
          <div className="flex justify-center items-center h-screen">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-500"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex">
      <SideNavbar />
      <div className={`flex-1 transition-all duration-300 ${sidebarExpanded ? 'ml-64' : 'ml-20'}`}>
        <div className="p-6">
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-gray-900">My Subjects</h1>
            <p className="text-gray-600">Manage your study subjects and explore available topics</p>
          </div>

          {error && (
            <div className="mb-6 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
              <div className="flex">
                <div className="flex-shrink-0">
                  <svg className="h-5 w-5 text-red-500" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                  </svg>
                </div>
                <div className="ml-3">
                  <p className="text-sm">Error loading subjects. Please try again later.</p>
                </div>
              </div>
            </div>
          )}

          <div className="mb-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between bg-white rounded-lg shadow-sm border border-gray-100 p-4 gap-4">
              <div className="w-64">
                <p className="block text-sm font-medium text-gray-700 mb-1">Your Grade</p>
                <p className="text-lg font-semibold text-indigo-700">{userProfile?.grade || 'Not set'}</p>
              </div>
              
              <div className="flex flex-col md:flex-row md:items-center gap-4">
                <div className="flex items-center space-x-2">
                  <span className="text-sm font-medium text-gray-700">View Mode:</span>
                  <div className="relative inline-block w-44">
                    <select
                      className="block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                      value={showOnlyUserSubjects ? 'my' : 'all'}
                      onChange={(e) => setShowOnlyUserSubjects(e.target.value === 'my')}
                    >
                      <option value="my">My Subjects</option>
                      <option value="all">All Subjects</option>
                    </select>
                  </div>
                </div>
                
                <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-indigo-100 text-indigo-800">
                  {userProfile?.subjects?.length || 0} Subjects Selected
                </span>
              </div>
            </div>
          </div>

          {/* Debug component - only visible when debug mode is enabled */}
          {debugMode && (
            <BasicDebug 
              userId={user?.uid} 
              email={user?.email} 
              displayName={userProfile?.displayName} 
            />
          )}

          {/* Debug info - only visible when debug mode is enabled */}
          {debugMode && (
            <div className="mb-4 p-4 bg-blue-50 border border-blue-200 rounded-md">
              <h3 className="text-sm font-medium text-blue-800 mb-1">Debug Information</h3>
              <div className="text-xs text-blue-700">
                <p>View Mode: {showOnlyUserSubjects ? 'My Subjects' : 'All Subjects'}</p>
                <p>User Grade: {userProfile?.grade || 'None'}</p>
                <p>Total Available Subjects: {subjects.length}</p>
                <p>User's Selected Subjects: {Array.isArray(userSubjects) ? userSubjects.length : 0}</p>
                <details>
                  <summary className="cursor-pointer text-blue-600">View selected subjects</summary>
                  <pre className="mt-1 bg-gray-100 p-2 rounded overflow-auto">
                    {Array.isArray(userSubjects) ? userSubjects.join(', ') : 'none'}
                  </pre>
                </details>
                <p className="mt-2">Filtered Subjects: {filteredSubjects.length}</p>
                <details>
                  <summary className="cursor-pointer text-blue-600">View filtered subjects</summary>
                  <pre className="mt-1 bg-gray-100 p-2 rounded overflow-auto">
                    {filteredSubjects.map(s => s.name).join(', ')}
                  </pre>
                </details>
              </div>
            </div>
          )}
          
          {/* Debug profile - only visible when debug mode is enabled */}
          {debugMode && (
            <div className="mb-4">
              <h3 className="text-lg font-semibold mb-2">Debug User Profile</h3>
              <DebugUserProfile email={user?.email || 'not-available'} />
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredSubjects.map((subject) => (
              <SubjectCard
                key={subject.id}
                subject={subject}
                isSelected={Boolean(subject?.name && Array.isArray(userSubjects) && userSubjects.includes(subject.name))}
                onToggleSelection={() => subject?.id && toggleSubjectSubscription(subject.id)}
              />
            ))}
            
            {filteredSubjects.length === 0 && (
              <div className="col-span-3 bg-white rounded-lg shadow-sm border border-gray-100 p-8 text-center">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 mx-auto text-gray-400 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                </svg>
                <h3 className="text-lg font-medium text-gray-900 mb-1">No Subjects Found</h3>
                <p className="text-gray-500">
                  {userProfile?.grade ? `No subjects available for ${userProfile.grade}` : 'No subjects available'}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

interface SubjectCardProps {
  subject: Subject;
  isSelected: boolean;
  onToggleSelection: () => void;
}

const SubjectCard: React.FC<SubjectCardProps> = ({ subject, isSelected, onToggleSelection }) => {
  const [showTopics, setShowTopics] = useState(false);
  const navigate = useNavigate();
  
  const handleViewTopics = (e: React.MouseEvent) => {
    e.stopPropagation();
    setShowTopics(!showTopics);
  };
  
  const handleGoToSubject = () => {
    navigate(`/subject/${subject.id}`);
  };

  // Generate a random pastel background color based on subject name
  const getBackgroundColor = (subj: string): string => {
    let hash = 0;
    for (let i = 0; i < subj.length; i++) {
      hash = subj.charCodeAt(i) + ((hash << 5) - hash);
    }
    // Use the hash to generate a pastel hue
    const h = hash % 360;
    return `hsl(${h}, 70%, 95%)`;
  };

  const bgColor = getBackgroundColor(subject.name);
  const borderColor = bgColor.replace('95%', '85%');

  return (
    <div 
      className={`rounded-lg overflow-hidden shadow-sm hover:shadow-md transition-all duration-200 border ${isSelected ? 'border-indigo-500 ring-2 ring-indigo-200' : 'border-gray-200'}`}
      style={{ backgroundColor: bgColor, borderColor: isSelected ? '#6366F1' : borderColor }}
    >
      <div className="p-5">
        <div className="flex justify-between">
          <h3 className="font-semibold text-lg text-gray-800 mb-2">{subject.name}</h3>
          <button
            onClick={onToggleSelection}
            className={`p-1.5 rounded-full focus:outline-none ${isSelected ? 'bg-indigo-500 text-white' : 'bg-gray-200 text-gray-600 hover:bg-gray-300'}`}
            aria-label={isSelected ? 'Remove from my subjects' : 'Add to my subjects'}
          >
            {isSelected ? (
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
              </svg>
            ) : (
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 5a1 1 0 011 1v3h3a1 1 0 110 2h-3v3a1 1 0 11-2 0v-3H6a1 1 0 110-2h3V6a1 1 0 011-1z" clipRule="evenodd" />
              </svg>
            )}
          </button>
        </div>
        
        <p className="text-sm text-gray-600 mb-4">{subject.description}</p>
        
        <div className="text-xs text-gray-500 mb-4">
          <p>Suitable for: {subject.gradeLevel.join(', ')}</p>
          <p>{subject.topics.length} topics available</p>
        </div>
        
        <div className="mt-4 flex justify-between">
          <button
            onClick={handleViewTopics}
            className="text-indigo-700 hover:text-indigo-900 text-sm font-medium flex items-center transition-colors"
          >
            <span>{showTopics ? 'Hide Topics' : 'View Topics'}</span>
            <svg 
              xmlns="http://www.w3.org/2000/svg" 
              className={`ml-1 h-4 w-4 transition-transform ${showTopics ? 'rotate-180' : ''}`} 
              fill="none" 
              viewBox="0 0 24 24" 
              stroke="currentColor"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>
          
          {isSelected && (
            <button
              onClick={handleGoToSubject}
              className="text-indigo-700 hover:text-indigo-900 text-sm font-medium flex items-center transition-colors"
            >
              <span>Study Now</span>
              <svg xmlns="http://www.w3.org/2000/svg" className="ml-1 h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
              </svg>
            </button>
          )}
        </div>
        
        {showTopics && subject.topics.length > 0 && (
          <div className="mt-4 pt-4 border-t border-gray-200">
            <h4 className="font-medium text-gray-700 mb-2">Topics</h4>
            <ul className="space-y-2">
              {subject.topics.map((topic) => (
                <TopicItem key={topic.id} topic={topic} />
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
};

interface TopicItemProps {
  topic: Topic;
}

const TopicItem: React.FC<TopicItemProps> = ({ topic }) => {
  return (
    <li className="text-sm bg-white bg-opacity-50 rounded-md p-2 hover:bg-opacity-70 transition-colors">
      <div className="font-medium text-gray-800">{topic.name}</div>
      <div className="text-xs text-gray-600">{topic.description}</div>
    </li>
  );
};

export default Subjects;