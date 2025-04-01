import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useSubjectStore, Subject } from '../utils/subjectStore';

interface Props {
  onSelectSubject: (subject: Subject) => void;
  selectedSubjectId?: string;
}

export const MySubjectsGrid: React.FC<Props> = ({ onSelectSubject, selectedSubjectId }) => {
  const navigate = useNavigate();
  const { subjects, userSubjects, isLoading } = useSubjectStore();

    // Filter subjects to only show those the user is enrolled in
  // Check both ID and name to be more flexible with how subjects are stored
  const enrolledSubjects = subjects.filter(subject => 
    userSubjects.includes(subject.id) || userSubjects.includes(subject.name)
  );

  console.log('User subjects:', userSubjects);
  console.log('All subjects:', subjects);
  console.log('Enrolled subjects:', enrolledSubjects);

  if (isLoading) {
    return (
      <div className="w-full flex justify-center p-8">
        <div className="animate-pulse flex space-x-4">
          <div className="rounded-full bg-slate-200 h-10 w-10"></div>
          <div className="flex-1 space-y-6 py-1">
            <div className="h-2 bg-slate-200 rounded"></div>
            <div className="space-y-3">
              <div className="grid grid-cols-3 gap-4">
                <div className="h-2 bg-slate-200 rounded col-span-2"></div>
                <div className="h-2 bg-slate-200 rounded col-span-1"></div>
              </div>
              <div className="h-2 bg-slate-200 rounded"></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (enrolledSubjects.length === 0) {
    return (
      <div className="w-full text-center p-8 bg-gray-50 rounded-lg">
        <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mx-auto mb-4 text-gray-400">
          <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
          <circle cx="9" cy="7" r="4"></circle>
          <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
          <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
        </svg>
        <h3 className="text-lg font-medium text-gray-800 mb-2">No subjects enrolled</h3>
        <p className="text-sm text-gray-600 mb-4">
          You haven't enrolled in any subjects yet. Visit the Subjects page to find and enroll in subjects.
        </p>
        <button
          onClick={() => navigate('/subjects')}
          className="inline-flex items-center justify-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700"
        >
          Browse Subjects
        </button>
      </div>
    );
  }

  return (
    <>
      <h2 className="text-xl font-bold text-gray-900 mb-4">My Enrolled Subjects</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
        {enrolledSubjects.map((subject) => (
          <button
            key={subject.id}
            onClick={() => {
              onSelectSubject(subject);
            }}
            className={`relative flex flex-col items-center justify-center p-6 rounded-lg shadow-sm border-2 transition-all ${selectedSubjectId === subject.id
              ? 'border-indigo-600 bg-indigo-50 hover:bg-indigo-100'
              : 'border-gray-200 bg-white hover:bg-gray-50 hover:border-indigo-200'
            }`}
          >
            {selectedSubjectId === subject.id && (
              <div className="absolute top-2 right-2 bg-indigo-600 text-white rounded-full p-1">
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12"></polyline>
                </svg>
              </div>
            )}
            <div className="text-xl font-semibold text-center text-gray-800 mb-2">
              {subject.name}
            </div>
            <div className="text-sm text-gray-600 text-center">
              {subject.topics.length} topics
            </div>
          </button>
        ))}
      </div>
    </>
  );
};
