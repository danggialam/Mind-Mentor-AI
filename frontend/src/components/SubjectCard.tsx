import React from 'react';
import { useNavigate } from 'react-router-dom';

interface Props {
  subject: string;
  progress?: number;
  lastStudied?: string;
}

const getSubjectIcon = (subject: string): JSX.Element => {
  // Default icon if no match
  let icon = (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="feather feather-book">
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path>
      <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path>
    </svg>
  );

  const lowerSubject = subject.toLowerCase();

  if (lowerSubject.includes('math')) {
    icon = (
      <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="feather feather-plus-circle">
        <circle cx="12" cy="12" r="10"></circle>
        <line x1="12" y1="8" x2="12" y2="16"></line>
        <line x1="8" y1="12" x2="16" y2="12"></line>
      </svg>
    );
  } else if (lowerSubject.includes('physics')) {
    icon = (
      <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="feather feather-zap">
        <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon>
      </svg>
    );
  } else if (lowerSubject.includes('chemistry')) {
    icon = (
      <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="feather feather-filter">
        <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"></polygon>
      </svg>
    );
  } else if (lowerSubject.includes('biology')) {
    icon = (
      <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="feather feather-activity">
        <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline>
      </svg>
    );
  } else if (lowerSubject.includes('history')) {
    icon = (
      <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="feather feather-clock">
        <circle cx="12" cy="12" r="10"></circle>
        <polyline points="12 6 12 12 16 14"></polyline>
      </svg>
    );
  } else if (lowerSubject.includes('geography')) {
    icon = (
      <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="feather feather-globe">
        <circle cx="12" cy="12" r="10"></circle>
        <line x1="2" y1="12" x2="22" y2="12"></line>
        <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path>
      </svg>
    );
  } else if (lowerSubject.includes('english') || lowerSubject.includes('literature')) {
    icon = (
      <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="feather feather-edit-3">
        <path d="M12 20h9"></path>
        <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path>
      </svg>
    );
  } else if (lowerSubject.includes('computer') || lowerSubject.includes('programming')) {
    icon = (
      <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="feather feather-code">
        <polyline points="16 18 22 12 16 6"></polyline>
        <polyline points="8 6 2 12 8 18"></polyline>
      </svg>
    );
  }

  return icon;
};

export const SubjectCard: React.FC<Props> = ({ subject, progress = 0, lastStudied }) => {
  const navigate = useNavigate();

  const handleClick = () => {
    navigate(`/subject/${encodeURIComponent(subject)}`);
  };

  const icon = getSubjectIcon(subject);

  // Generate a random pastel background color based on subject name
  // This ensures consistent colors for the same subjects
  const getBackgroundColor = (subj: string): string => {
    let hash = 0;
    for (let i = 0; i < subj.length; i++) {
      hash = subj.charCodeAt(i) + ((hash << 5) - hash);
    }
    // Use the hash to generate a pastel hue
    const h = hash % 360;
    return `hsl(${h}, 70%, 95%)`;
  };
  
  // Only log for debugging when needed
  // console.log(`SubjectCard: ${subject}, progress: ${progress}%`)

  const bgColor = getBackgroundColor(subject);
  const borderColor = bgColor.replace('95%', '85%');

  return (
    <div 
      onClick={handleClick}
      className="rounded-lg overflow-hidden shadow-sm hover:shadow-md transition-shadow duration-200 cursor-pointer border"
      style={{ borderColor, backgroundColor: bgColor }}
    >
      <div className="p-5">
        <div className="flex items-start justify-between">
          <div className="flex-shrink-0 mr-3 text-indigo-700">
            {icon}
          </div>
          <div className="flex-1">
            <h3 className="font-semibold text-lg text-gray-800 mb-1">{subject}</h3>
            {lastStudied && (
              <p className="text-xs text-gray-500">Last studied: {lastStudied}</p>
            )}
          </div>
        </div>

        {progress > 0 && (
          <div className="mt-4">
            <div className="flex justify-between items-center mb-1">
              <span className="text-xs text-gray-600 font-medium">Progress</span>
              <span className="text-xs text-gray-600 font-medium">{progress}%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div 
                className="bg-indigo-600 h-2 rounded-full" 
                style={{ width: `${progress}%` }}
              ></div>
            </div>
          </div>
        )}

        <div className="mt-4 flex justify-end">
          <button className="text-indigo-700 hover:text-indigo-900 text-sm font-medium flex items-center transition-colors">
            <span>Study now</span>
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="ml-1">
              <path d="M5 12h14"></path>
              <path d="M12 5l7 7-7 7"></path>
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
};
