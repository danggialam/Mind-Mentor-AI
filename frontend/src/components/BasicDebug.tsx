import React from 'react';

// A very simple debug component that doesn't use any async calls
export const BasicDebug: React.FC<{ userId?: string; email?: string; displayName?: string; }> = ({ 
  userId = 'unknown',
  email = 'unknown',
  displayName = 'unknown'
}) => {
  return (
    <div className="p-4 bg-purple-100 rounded-lg border-2 border-purple-300" style={{ zIndex: 9999 }}>
      <h3 className="text-lg font-bold text-purple-800 mb-2">Basic Debug View</h3>
      <p className="text-sm mb-1"><strong>Component Status:</strong> Rendering</p>
      <p className="text-sm mb-1"><strong>User ID:</strong> {userId}</p>
      <p className="text-sm mb-1"><strong>Email:</strong> {email}</p>
      <p className="text-sm mb-1"><strong>Name:</strong> {displayName}</p>
      <p className="text-sm mb-1"><strong>Current Time:</strong> {new Date().toLocaleTimeString()}</p>
    </div>
  );
};
