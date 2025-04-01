import React, { useState } from 'react';
import { Subject } from '../utils/subjectStore';

interface Props {
  selectedSubject: Subject | null;
  onSendMessage: (content: string) => Promise<void>;
  isProcessing: boolean;
}

export const ChatPromptInput: React.FC<Props> = ({ 
  selectedSubject, 
  onSendMessage, 
  isProcessing 
}) => {
  const [input, setInput] = useState('');

  const handleSubmit = async () => {
    if (!input.trim() || isProcessing) return;
    
    await onSendMessage(input);
    setInput('');
  };

  if (!selectedSubject) {
    return null; // Don't render if no subject is selected
  }

  return (
    <div className="p-4 border-t border-gray-200 bg-white">
      <div className="mb-2">
        <p className="text-sm font-medium text-indigo-700">
          What have you learnt in {selectedSubject.name} today?
        </p>
      </div>
      <div className="flex items-end">
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              handleSubmit();
            }
          }}
          placeholder={`Ask about a specific topic in ${selectedSubject.name}...`}
          className="flex-1 border border-gray-300 rounded-l-lg p-3 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent min-h-[60px] max-h-[120px] resize-y"
          disabled={isProcessing}
        />
        <button
          onClick={handleSubmit}
          disabled={!input.trim() || isProcessing}
          className={`bg-indigo-600 text-white rounded-r-lg px-4 py-3 min-h-[60px] ${!input.trim() || isProcessing ? 'opacity-50 cursor-not-allowed' : 'hover:bg-indigo-700'} transition-colors`}
        >
          {isProcessing ? (
            <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
          ) : (
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="22" y1="2" x2="11" y2="13"></line>
              <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
            </svg>
          )}
        </button>
      </div>
      <p className="mt-2 text-xs text-gray-500">
        Press Enter to send. Use Shift+Enter for a new line.
      </p>
    </div>
  );
};
