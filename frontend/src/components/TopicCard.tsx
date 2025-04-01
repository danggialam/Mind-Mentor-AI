import React from 'react';
import { Topic } from '../utils/subjectStore';

interface Props {
  topic: Topic;
  subjectId: string;
  onClick?: () => void;
}

export const TopicCard: React.FC<Props> = ({ topic, subjectId, onClick }) => {
  return (
    <div 
      onClick={onClick}
      className="bg-white rounded-lg shadow-sm border border-gray-100 hover:shadow-md transition-all duration-200 p-4 cursor-pointer"
    >
      <h3 className="font-medium text-gray-800 mb-2">{topic.name}</h3>
      <p className="text-sm text-gray-600 mb-3">{topic.description}</p>
      
      <div className="flex justify-end">
        <button className="text-indigo-600 hover:text-indigo-800 transition-colors text-sm flex items-center">
          <span>Start Learning</span>
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 ml-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
          </svg>
        </button>
      </div>
    </div>
  );
};
