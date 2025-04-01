import React from 'react';
import { useNavigate } from 'react-router-dom';

interface Props {
  recentMessages?: { message: string; fromUser: boolean; timestamp?: string }[];
}

export const TutorChatPreview: React.FC<Props> = ({ recentMessages = [] }) => {
  const navigate = useNavigate();

  const defaultMessages = [
    { message: "How can I help you with your studies today?", fromUser: false },
    { message: "I'm struggling with understanding quadratic equations.", fromUser: true },
    { message: "I'd be happy to explain quadratic equations. Let's start with the basic formula: ax² + bx + c = 0", fromUser: false },
  ];

  const messagesToShow = recentMessages.length > 0 ? recentMessages : defaultMessages;

  return (
    <div className="bg-white rounded-lg shadow-sm overflow-hidden border border-gray-100">
      <div className="p-5">
        <div className="flex justify-between items-center mb-4">
          <div>
            <h2 className="text-lg font-semibold text-gray-800">Your AI Tutor</h2>
            <p className="text-sm text-gray-500">Ask any question about your studies</p>
          </div>
          <div className="bg-indigo-100 rounded-full p-2">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-indigo-700">
              <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
              <line x1="3" y1="9" x2="21" y2="9"></line>
              <line x1="9" y1="21" x2="9" y2="9"></line>
            </svg>
          </div>
        </div>
        
        <div className="space-y-3 mb-4 max-h-[220px] overflow-y-auto pb-2">
          {messagesToShow.map((msg, index) => (
            <div key={index} className={`flex ${msg.fromUser ? 'justify-end' : 'justify-start'}`}>
              <div 
                className={`rounded-lg py-2 px-3 max-w-[80%] ${msg.fromUser 
                  ? 'bg-indigo-100 text-indigo-900' 
                  : 'bg-gray-100 text-gray-800'}`}
              >
                <p className="text-sm">{msg.message}</p>
                {msg.timestamp && <p className="text-xs text-gray-500 mt-1">{msg.timestamp}</p>}
              </div>
            </div>
          ))}
        </div>
        
        <div className="flex mt-4">
          <input 
            type="text" 
            placeholder="Ask your tutor a question..."
            className="flex-1 border border-gray-300 rounded-l-lg py-2 px-3 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-sm"
            onClick={() => navigate('/basic-chat')}
            readOnly
          />
          <button 
            className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-r-lg px-4 transition-colors"
            onClick={() => navigate('/chat')}
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="22" y1="2" x2="11" y2="13"></line>
              <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
            </svg>
          </button>
        </div>
        
        <div className="mt-4 pt-4 border-t border-gray-100">
          <button onClick={() => navigate('/basic-chat')} className="text-indigo-600 hover:text-indigo-800 text-sm font-medium inline-flex items-center">
            Continue conversation
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="ml-1">
              <polyline points="9 18 15 12 9 6"></polyline>
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
};
