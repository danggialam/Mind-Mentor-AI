import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../utils/authStore';
import { useDebugStore } from '../utils/debugStore';
import { UserRole } from '../utils/firebase';

interface NavItem {
  name: string;
  icon: JSX.Element;
  path: string;
  studentOnly?: boolean;
  adminOnly?: boolean;
}

export const SideNavbar: React.FC = () => {
  const { debugMode } = useDebugStore();
  const navigate = useNavigate();
  const location = useLocation();
  const { user, userProfile, isAdmin, isStudent, logout, error } = useAuthStore();
  const [expanded, setExpanded] = useState(true);

  const toggleExpanded = () => {
    setExpanded(!expanded);
  };

    // Define core navigation items that are always available based on roles
  const coreNavItems: NavItem[] = [
    {
      name: 'Dashboard',
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="feather feather-grid">
          <rect x="3" y="3" width="7" height="7"></rect>
          <rect x="14" y="3" width="7" height="7"></rect>
          <rect x="14" y="14" width="7" height="7"></rect>
          <rect x="3" y="14" width="7" height="7"></rect>
        </svg>
      ),
      path: '/dashboard'
    },

    {
      name: 'Chat with Tutor',
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="feather feather-message-circle">
          <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"></path>
        </svg>
      ),
      path: '/chat-new',
      studentOnly: true,
    },
 
    {
      name: 'Materials',
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="feather feather-file-text">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
          <polyline points="14 2 14 8 20 8"></polyline>
          <line x1="16" y1="13" x2="8" y2="13"></line>
          <line x1="16" y1="17" x2="8" y2="17"></line>
          <polyline points="10 9 9 9 8 9"></polyline>
        </svg>
      ),
      path: '/materials',
      adminOnly: true,
    },
    {
      name: 'User Management',
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="feather feather-users">
          <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
          <circle cx="9" cy="7" r="4"></circle>
          <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
          <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
        </svg>
      ),
      path: '/user-management',
      adminOnly: true,
    },
    {
      name: 'Topic Management',
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="feather feather-list">
          <line x1="8" y1="6" x2="21" y2="6"></line>
          <line x1="8" y1="12" x2="21" y2="12"></line>
          <line x1="8" y1="18" x2="21" y2="18"></line>
          <line x1="3" y1="6" x2="3.01" y2="6"></line>
          <line x1="3" y1="12" x2="3.01" y2="12"></line>
          <line x1="3" y1="18" x2="3.01" y2="18"></line>
        </svg>
      ),
      path: '/topic-management',
      adminOnly: true,
    },
  
    {
      name: 'Subject Management',
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="feather feather-settings">
          <circle cx="12" cy="12" r="3"></circle>
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
        </svg>
      ),
      path: '/subject-management',
      adminOnly: true,
    },
  ];

  // Debug menu item - only added when debug mode is enabled
  const debugItem: NavItem = {
    name: 'Debug Info',
    icon: <div className="w-6 h-6 flex items-center justify-center">🔍</div>,
    path: '/debug'
    // Available to both students and admins (no studentOnly or adminOnly property)
  };

  // Combine core items with debug item if debug mode is enabled
  const navItems: NavItem[] = debugMode 
    ? [...coreNavItems, debugItem]
    : coreNavItems;

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/login');
    } catch (error) {
      console.error('Error during logout:', error);
    }
  };

  return (
    <div className={`bg-white border-r border-gray-200 h-screen transition-all duration-300 ${expanded ? 'w-64' : 'w-20'} fixed left-0 top-0 z-10`}>
      <div className="p-4 flex items-center justify-between border-b border-gray-200">
        {expanded ? (
          <div className="text-xl font-bold text-indigo-600">MindMentor</div>
        ) : (
          <div className="text-xl font-bold text-indigo-600 mx-auto">M</div>
        )}
        <button
          onClick={toggleExpanded}
          className="p-1 rounded-md text-gray-500 hover:bg-gray-100 focus:outline-none"
        >
          {expanded ? (
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="feather feather-chevron-left">
              <polyline points="15 18 9 12 15 6"></polyline>
            </svg>
          ) : (
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="feather feather-chevron-right">
              <polyline points="9 18 15 12 9 6"></polyline>
            </svg>
          )}
        </button>
      </div>
      
      {user && (
        <div className={`p-4 border-b border-gray-200 ${expanded ? '' : 'text-center'}`}>
          {expanded ? (
            <div>
              <div className="text-sm font-medium text-gray-700">{userProfile?.displayName || 'User'}</div>
              <div className="text-xs text-gray-500">{userProfile?.role}</div>
            </div>
          ) : (
            <div className="text-xl font-medium text-gray-700">{userProfile?.displayName?.charAt(0) || 'U'}</div>
          )}
        </div>
      )}
      
      <nav className="mt-4">
        <ul className="space-y-2">
          {navItems.map((item, index) => {
            // Skip items that require student role if user is not a student
            if (item.studentOnly && !isStudent) {
              return null;
            }
            
            // Skip items that require admin role if user is not an admin
            if (item.adminOnly && !isAdmin) {
              return null;
            }
            
            const isActive = location.pathname === item.path;
            
            return (
              <li key={index}>
                <button
                  onClick={() => navigate(item.path)}
                  className={`flex items-center w-full p-3 ${expanded ? 'justify-start' : 'justify-center'} ${isActive ? 'bg-indigo-50 text-indigo-600' : 'text-gray-600 hover:bg-gray-50'}`}
                >
                  <span className="flex-shrink-0">{item.icon}</span>
                  {expanded && <span className="ml-3">{item.name}</span>}
                </button>
              </li>
            );
          })}
        </ul>
      </nav>
      
      <div className="absolute bottom-0 w-full p-4 border-t border-gray-200">
        <button
          onClick={handleLogout}
          className={`flex items-center p-2 rounded-md text-gray-600 hover:bg-gray-50 ${expanded ? 'justify-start w-full' : 'justify-center mx-auto'}`}
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="feather feather-log-out">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
            <polyline points="16 17 21 12 16 7"></polyline>
            <line x1="21" y1="12" x2="9" y2="12"></line>
          </svg>
          {expanded && <span className="ml-3">Logout</span>}
        </button>
      </div>
    </div>
  );
};
