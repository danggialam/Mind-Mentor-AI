import React, { useEffect, useState } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../utils/firebase';
import { collection, query, where, getDocs } from 'firebase/firestore';

interface UserData {
  displayName?: string;
  email?: string;
  grade?: string;
  role?: string;
  subjects?: string[];
  [key: string]: any;
}

interface SubjectData {
  id: string;
  name: string;
}

// Component to diagnose profile issues
export const DebugUserProfile: React.FC<{ email: string }> = ({ email }) => {
  const [userData, setUserData] = useState<UserData | null>(null);
  const [userSubjects, setUserSubjects] = useState<SubjectData[]>([]);
  const [allSubjects, setAllSubjects] = useState<SubjectData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [userId, setUserId] = useState<string>("");

  useEffect(() => {
    const fetchUserByEmail = async () => {
      try {
        setLoading(true);
        console.log('DebugUserProfile: Fetching user with email:', email);
        
        if (!email) {
          setError('No email provided');
          setLoading(false);
          return;
        }
        
        // Query users collection by email
        const usersRef = collection(db, 'users');
        const userQuery = query(usersRef, where("email", "==", email));
        const userSnapshot = await getDocs(userQuery);
        console.log('DebugUserProfile: Query result:', userSnapshot.size, 'docs');
        
        if (userSnapshot.empty) {
          setError(`No user found with email: ${email}`);
          setLoading(false);
          return;
        }
        
        // Use the first matching user
        const userDoc = userSnapshot.docs[0];
        const userData = userDoc.data() as UserData;
        setUserData(userData);
        setUserId(userDoc.id);
        
        // Fetch all subjects for reference
        const subjectsRef = collection(db, 'subjects');
        const subjectsSnapshot = await getDocs(subjectsRef);
        const subjectsData = subjectsSnapshot.docs.map(doc => ({
          id: doc.id,
          name: doc.data().name
        }));
        setAllSubjects(subjectsData);
        
        // Extract user's subjects from all subjects
        if (userData.subjects && userData.subjects.length > 0) {
          const userSubjectData = subjectsData.filter(subject => 
            userData.subjects?.includes(subject.id)
          );
          setUserSubjects(userSubjectData);
        }
        
        setLoading(false);
      } catch (err) {
        console.error('Error fetching user:', err);
        setError(`Error: ${err instanceof Error ? err.message : String(err)}`);
        setLoading(false);
      }
    };
    
    if (email) {
      fetchUserByEmail();
    }
  }, [email]);

  if (loading) {
    return <div className="p-4 bg-gray-100 rounded-lg">Loading user data...</div>;
  }

  if (error) {
    return <div className="p-4 bg-red-100 text-red-800 rounded-lg">{error}</div>;
  }

  if (!userData) {
    return <div className="p-4 bg-yellow-100 text-yellow-800 rounded-lg">No user data found</div>;
  }

  return (
    <div className="p-6 bg-white rounded-lg shadow-sm border border-gray-200">
      <h2 className="text-xl font-bold mb-4">Debug: User Profile</h2>
      
      <div className="space-y-4">
        <div>
          <h3 className="text-lg font-semibold">User Details</h3>
          <div className="grid grid-cols-2 gap-2 mt-2">
            <div className="text-sm font-medium text-gray-500">User ID:</div>
            <div className="text-sm text-gray-900">{userId}</div>
            
            <div className="text-sm font-medium text-gray-500">Email:</div>
            <div className="text-sm text-gray-900">{userData.email || 'N/A'}</div>
            
            <div className="text-sm font-medium text-gray-500">Name:</div>
            <div className="text-sm text-gray-900">{userData.displayName || 'N/A'}</div>
            
            <div className="text-sm font-medium text-gray-500">Grade:</div>
            <div className="text-sm text-gray-900">{userData.grade || 'N/A'}</div>
            
            <div className="text-sm font-medium text-gray-500">Role:</div>
            <div className="text-sm text-gray-900">{userData.role || 'N/A'}</div>
          </div>
        </div>
        
        <div>
          <h3 className="text-lg font-semibold">Subject IDs in User Profile</h3>
          {userData.subjects && userData.subjects.length > 0 ? (
            <ul className="mt-2 list-disc list-inside space-y-1">
              {userData.subjects.map(subjectId => (
                <li key={subjectId} className="text-sm text-gray-900">
                  {subjectId}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-gray-500">No subjects found in user profile</p>
          )}
        </div>
        
        <div>
          <h3 className="text-lg font-semibold">Resolved Subject Names</h3>
          {userSubjects.length > 0 ? (
            <ul className="mt-2 list-disc list-inside space-y-1">
              {userSubjects.map(subject => (
                <li key={subject.id} className="text-sm text-gray-900">
                  <span className="font-medium">{subject.name}</span> <span className="text-gray-500">({subject.id})</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-gray-500">No matching subjects found</p>
          )}
        </div>
        
        <div>
          <h3 className="text-lg font-semibold">All Available Subjects</h3>
          {allSubjects.length > 0 ? (
            <div className="mt-2 grid grid-cols-2 gap-2">
              {allSubjects.map(subject => (
                <div key={subject.id} className="text-sm p-2 bg-gray-50 rounded">
                  <span className="font-medium">{subject.name}</span> <br />
                  <span className="text-gray-500 text-xs">{subject.id}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-2 text-sm text-gray-500">No subjects available in the system</p>
          )}
        </div>
      </div>
    </div>
  );
};
