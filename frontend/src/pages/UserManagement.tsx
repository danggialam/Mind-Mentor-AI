import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { SideNavbar } from 'components/SideNavbar';
import { useAuthStore } from '../utils/authStore';
import { getFirestore, collection, getDocs, doc, updateDoc, query, where, orderBy, deleteDoc } from 'firebase/firestore';
import { db, UserRole, UserProfile } from '../utils/firebase';

const UserManagement = () => {
  const navigate = useNavigate();
  const { user, userProfile, isLoading: authLoading, isAdmin } = useAuthStore();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<Error | null>(null);
  const [filterRole, setFilterRole] = useState<string>('');

  // Fetch users when component mounts
  useEffect(() => {
    // Check if user is authenticated and admin
    if (!authLoading && !user) {
      navigate('/login');
      return;
    }
    
    if (!authLoading && userProfile && userProfile.role !== UserRole.ADMIN) {
      navigate('/dashboard');
      return;
    }

    fetchUsers();
  }, [authLoading, user, userProfile, navigate]);

  // Apply role filter when it changes
  useEffect(() => {
    fetchUsers();
  }, [filterRole]);

  const fetchUsers = async () => {
    setIsLoading(true);
    setError(null);
    try {
      // Create query based on filters
      let usersQuery = collection(db, 'users');
      const queryConstraints: any[] = [];
      
      if (filterRole) {
        queryConstraints.push(where('role', '==', filterRole));
      }
      
      // Add orderBy for consistent listing
      queryConstraints.push(orderBy('createdAt', 'desc'));
      
      if (queryConstraints.length > 0) {
        usersQuery = query(usersQuery, ...queryConstraints);
      }
      
      const snapshot = await getDocs(usersQuery);
      const usersList = snapshot.docs.map(doc => {
        const data = doc.data();
        return {
          ...data,
          // Handle Firestore timestamps
          createdAt: data.createdAt?.toDate ? data.createdAt.toDate() : new Date(data.createdAt),
          updatedAt: data.updatedAt?.toDate ? data.updatedAt.toDate() : new Date(data.updatedAt)
        } as UserProfile;
      });
      
      setUsers(usersList);
    } catch (err) {
      console.error('Error fetching users:', err);
      setError(err as Error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRoleChange = async (userId: string, newRole: UserRole) => {
    try {
      // Prevent changing own role
      if (userId === userProfile?.uid) {
        alert('You cannot change your own role.');
        return;
      }

      // Update role in Firestore
      const userRef = doc(db, 'users', userId);
      await updateDoc(userRef, {
        role: newRole,
        updatedAt: new Date()
      });

      // Update local state
      setUsers(users.map(user => {
        if (user.uid === userId) {
          return { ...user, role: newRole, updatedAt: new Date() };
        }
        return user;
      }));

      alert('User role updated successfully.');
    } catch (err) {
      console.error('Error updating user role:', err);
      alert(`Error updating user role: ${(err as Error).message}`);
    }
  };

  const handleDeleteUser = async (userId: string) => {
    // Prevent deleting own account
    if (userId === userProfile?.uid) {
      alert('You cannot delete your own account.');
      return;
    }

    if (!window.confirm('Are you sure you want to delete this user? This action cannot be undone.')) {
      return;
    }

    try {
      // Delete user from Firestore
      await deleteDoc(doc(db, 'users', userId));

      // Note: This only deletes the Firestore document, not the actual Firebase Auth user
      // For production, you'd also want to delete the Auth user and handle their data

      // Update local state
      setUsers(users.filter(user => user.uid !== userId));

      alert('User deleted successfully.');
    } catch (err) {
      console.error('Error deleting user:', err);
      alert(`Error deleting user: ${(err as Error).message}`);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Sidebar */}
      <SideNavbar />
      
      {/* Main content area */}
      <div className="flex-1 ml-64">
        <main className="p-6">
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-gray-900">User Management</h1>
            <p className="text-gray-600">View and manage user accounts</p>
          </div>

          <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-lg font-semibold text-gray-800">User Accounts</h2>
              
              {/* Filter controls */}
              <div className="flex items-center gap-2">
                <label htmlFor="roleFilter" className="text-sm text-gray-600">Filter by role:</label>
                <select
                  id="roleFilter"
                  value={filterRole}
                  onChange={(e) => setFilterRole(e.target.value)}
                  className="px-3 py-1 border border-gray-300 rounded-md text-sm"
                >
                  <option value="">All Roles</option>
                  <option value={UserRole.ADMIN}>Admin</option>
                  <option value={UserRole.STUDENT}>Student</option>
                </select>
                <span className="text-sm text-gray-500 ml-4">{users.length} user{users.length !== 1 ? 's' : ''}</span>
              </div>
            </div>
            
            {/* Loading state */}
            {isLoading && (
              <div className="flex justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-indigo-500"></div>
              </div>
            )}
            
            {/* Error state */}
            {error && (
              <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-md mb-4">
                Error loading users: {error.message}
              </div>
            )}
            
            {/* Users table */}
            {!isLoading && users.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 mx-auto text-gray-300 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
                <p>No users found.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th scope="col" className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Username</th>
                      <th scope="col" className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Email</th>
                      <th scope="col" className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Role</th>
                      <th scope="col" className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Grade</th>
                      <th scope="col" className="px-4 py-3 text-right text-xs font-semibold text-gray-500 uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {users.map((user) => (
                      <tr key={user.uid} className="hover:bg-gray-50">
                        <td className="px-4 py-3 whitespace-nowrap text-sm font-medium text-gray-900">
                          {user.displayName || 'N/A'}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-500">
                          {user.email}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${user.role === UserRole.ADMIN ? 'bg-purple-100 text-purple-800' : 'bg-green-100 text-green-800'}`}>
                            {user.role === UserRole.ADMIN ? 'Admin' : 'Student'}
                          </span>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-500">
                          {user.grade || 'N/A'}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-right text-sm font-medium">
                          <div className="flex justify-end space-x-2">
                            {user.role === UserRole.ADMIN ? (
                              <button
                                onClick={() => handleRoleChange(user.uid, UserRole.STUDENT)}
                                className="text-indigo-600 hover:text-indigo-900"
                                disabled={user.uid === userProfile?.uid}
                              >
                                Make Student
                              </button>
                            ) : (
                              <button
                                onClick={() => handleRoleChange(user.uid, UserRole.ADMIN)}
                                className="text-indigo-600 hover:text-indigo-900"
                              >
                                Make Admin
                              </button>
                            )}
                            <button
                              onClick={() => handleDeleteUser(user.uid)}
                              className="text-red-600 hover:text-red-900"
                              disabled={user.uid === userProfile?.uid}
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}  
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
};

export default UserManagement;
