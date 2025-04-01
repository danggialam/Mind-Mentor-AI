import React, { useState } from 'react';

export interface ChatMessageProps {
  content: string;
  role: 'user' | 'assistant';
  timestamp: Date;
  isTyping?: boolean;
  metadata?: {
    subject?: string;
    topic?: string;
  }
}

export const ChatMessage: React.FC<ChatMessageProps> = ({ 
  content, 
  role, 
  timestamp, 
  isTyping = false,
  metadata 
}) => {
  const [copied, setCopied] = useState(false);
  const isUser = role === 'user';
  
  // Function to handle copying message content
  const handleCopy = () => {
    // Handle content that could be string or object
    const textContent = typeof content === 'string' 
      ? content 
      : Array.isArray(content) 
        ? content.map(c => c.text || '').join('') 
        : content.text || '';
    navigator.clipboard.writeText(textContent);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Function to format content with code blocks
  const formatContent = () => {
    if (isTyping) {
      return (
        <div className="flex space-x-2 items-center h-6">
          <div className="w-2 h-2 rounded-full bg-indigo-600 animate-bounce" style={{ animationDelay: '0ms' }}></div>
          <div className="w-2 h-2 rounded-full bg-indigo-600 animate-bounce" style={{ animationDelay: '300ms' }}></div>
          <div className="w-2 h-2 rounded-full bg-indigo-600 animate-bounce" style={{ animationDelay: '600ms' }}></div>
        </div>
      );
    }
    
    // Convert content to string if it's an object
    const textContent = typeof content === 'string' 
      ? content 
      : Array.isArray(content) 
        ? content.map(c => c.text || '').join('') 
        : content.text || '';
    
    // Simple detection for code blocks using triple backticks
    if (textContent.includes('```')) {
      const parts = textContent.split(/(```[\s\S]*?```)/g);
      
      return (
        <>
          {parts.map((part, index) => {
            if (part.startsWith('```') && part.endsWith('```')) {
              // Extract language and code
              const match = part.match(/```(\w*)\n([\s\S]*?)```/);
              const language = match ? match[1] || 'javascript' : 'javascript';
              const code = match ? match[2] : part.slice(3, -3);
              
              return (
                <div key={index} className="my-2 relative rounded overflow-hidden">
                  <div className="bg-gray-800 text-xs text-gray-200 py-1 px-4 flex justify-between items-center">
                    <span>{language}</span>
                    <button 
                      onClick={() => navigator.clipboard.writeText(code)}
                      className="text-gray-400 hover:text-white transition-colors"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                      </svg>
                    </button>
                  </div>
                  <pre className="bg-gray-900 text-gray-100 p-4 overflow-x-auto text-sm">
                    <code>
                      {code}
                    </code>
                  </pre>
                </div>
              );
            } else if (part.trim()) {
              // Regular text
              return (
                <p key={index} className="whitespace-pre-wrap my-1">
                  {part}
                </p>
              );
            }
            return null;
          })}
        </>
      );
    }
    
    // Regular message
    return <div className="whitespace-pre-wrap">{textContent}</div>;
  };

  return (
    <div 
      className={`group flex items-end gap-2 ${isUser ? 'justify-end' : 'justify-start'}`}
    >
      {/* Avatar for AI (only shown for assistant messages) */}
      {!isUser && (
        <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center flex-shrink-0">
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-indigo-600">
            <path d="M12 8V4H8"></path>
            <rect width="16" height="12" x="4" y="8" rx="2"></rect>
            <path d="M2 14h2"></path>
            <path d="M20 14h2"></path>
            <path d="M15 13v2"></path>
            <path d="M9 13v2"></path>
          </svg>
        </div>
      )}

      {/* Message Bubble */}
      <div 
        className={`relative rounded-2xl py-3 px-4 max-w-[75%] shadow-sm ${isUser 
          ? 'bg-gradient-to-br from-indigo-500 to-indigo-600 text-white rounded-tr-none' 
          : 'bg-white border border-gray-200 text-gray-800 rounded-tl-none'
        }`}
      >
        {/* Subject/Topic tag if available and not a user message */}
        {!isUser && metadata?.subject && (
          <div className="text-xs font-medium text-indigo-600 mb-1">
            {metadata.subject}
            {metadata.topic && ` • ${metadata.topic}`}
          </div>
        )}
        
        {/* Message Content */}
        <div className={`${isUser ? 'text-white' : 'text-gray-800'}`}>
          {formatContent()}
        </div>
        
        {/* Timestamp */}
        <div className={`text-xs mt-1 ${isUser ? 'text-indigo-100' : 'text-gray-500'}`}>
          {new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </div>

        {/* Copy button - only visible on hover */}
        {!isTyping && (
          <button
            onClick={handleCopy}
            className={`absolute right-2 top-2 p-1 rounded opacity-0 group-hover:opacity-100 transition-opacity ${
              isUser ? 'text-indigo-100 hover:text-white' : 'text-gray-400 hover:text-gray-700'
            }`}
            aria-label="Copy message"
          >
            {copied ? (
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12"></polyline>
              </svg>
            ) : (
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
              </svg>
            )}
          </button>
        )}
      </div>

      {/* Avatar for User (only shown for user messages) */}
      {isUser && (
        <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center flex-shrink-0">
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-indigo-600">
            <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"></path>
            <circle cx="12" cy="7" r="4"></circle>
          </svg>
        </div>
      )}
    </div>
  );
};
