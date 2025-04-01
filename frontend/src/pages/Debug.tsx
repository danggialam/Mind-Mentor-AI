import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../utils/authStore';
import { useDebugStore } from '../utils/debugStore';
import { useSubjectStore } from '../utils/subjectStore';
import { SideNavbar } from 'components/SideNavbar';
import { BasicDebug } from 'components/BasicDebug';
import { ChatHistoryDebug } from 'components/ChatHistoryDebug';

const Debug = () => {
  const navigate = useNavigate();
  const { debugMode } = useDebugStore();

  // Redirect to dashboard if debug mode is off
  useEffect(() => {
    if (!debugMode) {
      navigate('/dashboard');
    }
  }, [debugMode, navigate]);
  const { user, userProfile, isLoading } = useAuthStore();
  const { 
    subjects, 
    userSubjects, 
    subscribeToSubjects,
    subscribeToUserSubjects
  } = useSubjectStore();

  // Subscribe to subjects data
  useEffect(() => {
    const unsubscribeSubjects = subscribeToSubjects();
    
    // Only subscribe to user subjects if we have a user
    let unsubscribeUserSubjects = () => {};
    if (user) {
      unsubscribeUserSubjects = subscribeToUserSubjects(user.uid);
    }
    
    return () => {
      unsubscribeSubjects();
      unsubscribeUserSubjects();
    };
  }, [subscribeToSubjects, subscribeToUserSubjects, user]);

  return (
    <div className="min-h-screen bg-gray-50 flex">
      <SideNavbar />
      <div className="flex-1 ml-64 p-6">
        <h1 className="text-2xl font-bold mb-6">Debug Page</h1>
        
        {/* Always visible debug component */}
        <BasicDebug 
          userId={user?.uid} 
          email={user?.email} 
          displayName={userProfile?.displayName} 
        />
        
        {isLoading ? (
          <div className="animate-pulse">
            <div className="h-4 bg-gray-200 rounded w-1/4 mb-4"></div>
            <div className="h-4 bg-gray-200 rounded w-1/2 mb-4"></div>
            <div className="h-4 bg-gray-200 rounded w-3/4 mb-4"></div>
          </div>
        ) : (
          <div className="space-y-8">
            {/* User Info */}
            <div className="bg-white p-6 rounded-lg shadow">
              <h2 className="text-xl font-semibold mb-4">User Information</h2>
              {user ? (
                <div className="space-y-2">
                  <div>
                    <span className="font-medium">User ID:</span> {user.uid}
                  </div>
                  <div>
                    <span className="font-medium">Email:</span> {user.email}
                  </div>
                  <div>
                    <span className="font-medium">Display Name:</span> {user.displayName || 'N/A'}
                  </div>
                </div>
              ) : (
                <p className="text-gray-500">No user logged in</p>
              )}
            </div>
            
            {/* User Profile */}
            <div className="bg-white p-6 rounded-lg shadow">
              <h2 className="text-xl font-semibold mb-4">User Profile</h2>
              {userProfile ? (
                <div>
                  <pre className="bg-gray-100 p-4 rounded overflow-auto max-h-96 text-sm">
                    {JSON.stringify(userProfile, null, 2)}
                  </pre>
                </div>
              ) : (
                <p className="text-gray-500">No user profile available</p>
              )}
            </div>
            
            {/* User Subjects (From userSubjects Array) */}
            <div className="bg-white p-6 rounded-lg shadow">
              <h2 className="text-xl font-semibold mb-4">User Subjects (userSubjects Array)</h2>
              {userSubjects.length > 0 ? (
                <div className="space-y-2">
                  <p className="text-sm text-gray-500 mb-2">This is from the store's userSubjects array, populated from Firestore via subscribeToUserSubjects:</p>
                  <ul className="list-disc pl-5 space-y-1">
                    {userSubjects.map(subjectId => (
                      <li key={subjectId} className="text-gray-800">
                        {subjectId} {/* Show subject ID */}
                        <span className="text-gray-500 ml-2">
                          {subjects.find(s => s.id === subjectId)?.name || 'Subject name not found'}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                <p className="text-gray-500">No user subjects stored in the app state</p>
              )}
            </div>
            
            {/* User Subjects (From userProfile) */}
            <div className="bg-white p-6 rounded-lg shadow">
              <h2 className="text-xl font-semibold mb-4">User Subjects (userProfile.subjects Array)</h2>
              {userProfile && userProfile.subjects && userProfile.subjects.length > 0 ? (
                <div className="space-y-2">
                  <p className="text-sm text-gray-500 mb-2">This is from the userProfile object, which comes from Firestore via the auth store:</p>
                  <ul className="list-disc pl-5 space-y-1">
                    {userProfile.subjects.map(subjectId => (
                      <li key={subjectId} className="text-gray-800">
                        {subjectId} {/* Show subject ID */}
                        <span className="text-gray-500 ml-2">
                          {subjects.find(s => s.id === subjectId)?.name || 'Subject name not found'}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                <p className="text-gray-500">No subjects in user profile</p>
              )}
            </div>
            
            {/* All Available Subjects */}
            <div className="bg-white p-6 rounded-lg shadow">
              <h2 className="text-xl font-semibold mb-4">All Available Subjects ({subjects.length})</h2>
              {subjects.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {subjects.map(subject => (
                    <div key={subject.id} className="border rounded p-3">
                      <div className="font-medium">{subject.name}</div>
                      <div className="text-xs text-gray-500">ID: {subject.id}</div>
                      <div className="text-xs text-gray-500">Grade Levels: {subject.gradeLevel.join(', ')}</div>
                      <div className="text-xs mt-1">
                        {(userProfile?.subjects || []).includes(subject.id) ? (
                          <span className="bg-green-100 text-green-800 px-2 py-1 rounded text-xs">Selected</span>
                        ) : (
                          <span className="bg-gray-100 text-gray-800 px-2 py-1 rounded text-xs">Not Selected</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500">No subjects available</p>
              )}
            </div>
            
            {/* Filtering Logic Test */}
            <div className="bg-white p-6 rounded-lg shadow">
              <h2 className="text-xl font-semibold mb-4">Filter Test Results</h2>
              
              <div className="space-y-4">
                {/* Test 1: userProfile.subjects includes filter */}
                <div>
                  <h3 className="font-medium">Test 1: userProfile.subjects → subjects.filter</h3>
                  <div className="bg-gray-100 p-3 rounded text-sm">
                    <p className="font-mono">
                      subjects.filter(subject =&gt; (userProfile?.subjects || []).includes(subject.id))
                    </p>
                  </div>
                  <div className="mt-2">
                    <p>Results: {userProfile ? subjects.filter(subject => (userProfile.subjects || []).includes(subject.id)).length : 'N/A'} subjects</p>
                    {userProfile && userProfile.subjects && (
                      <div className="text-xs text-gray-500 mt-1">
                        <p>User has {userProfile.subjects.length} subjects in profile</p>
                        <p>Total subjects in system: {subjects.length}</p>
                      </div>
                    )}
                  </div>
                </div>
                
                {/* Test 2: userSubjects includes filter */}
                <div>
                  <h3 className="font-medium">Test 2: userSubjects → subjects.filter</h3>
                  <div className="bg-gray-100 p-3 rounded text-sm">
                    <p className="font-mono">
                      subjects.filter(subject =&gt; userSubjects.includes(subject.id))
                    </p>
                  </div>
                  <div className="mt-2">
                    <p>Results: {subjects.filter(subject => userSubjects.includes(subject.id)).length} subjects</p>
                    <div className="text-xs text-gray-500 mt-1">
                      <p>User has {userSubjects.length} subjects in userSubjects array</p>
                      <p>Total subjects in system: {subjects.length}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            
            {/* Chat History and AI Tutor Debug */}
            <ChatHistoryDebug studentId={user?.uid} />
          </div>
        )}
      </div>
    </div>
  );
};

export default Debug;