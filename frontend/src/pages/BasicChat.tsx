import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { SideNavbar } from 'components/SideNavbar';
import { SimpleChatInterface } from 'components/SimpleChatInterface';
import { useAuthStore } from '../utils';
import brain from '../brain';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

const BasicChat = () => {
  const navigate = useNavigate();
  const { user, isLoading: authLoading } = useAuthStore();
  const [messages, setMessages] = useState<Message[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);

  // If not authenticated, redirect to login
  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/login', { replace: true });
    }
  }, [authLoading, user, navigate]);

  const handleSendMessage = async (content: string) => {
    if (!content.trim() || isProcessing) return;

    // Add user message to chat
    const userMessage: Message = {
      role: 'user',
      content: content.trim(),
      timestamp: new Date()
    };
    
    setMessages(prev => [...prev, userMessage]);
    setIsProcessing(true);

    try {
      // Prepare the messages in the format expected by the API
      const apiMessages = messages.concat(userMessage).map(msg => ({
        role: msg.role,
        content: msg.content
      }));

      // Create a placeholder for the AI response
      const assistantMessage: Message = {
        role: 'assistant',
        content: '',
        timestamp: new Date()
      };
      
      // Add empty assistant message to state
      setMessages(prev => [...prev, assistantMessage]);

      // Stream the response
      const stream = await brain.chat_with_tutor({ 
        messages: apiMessages,
        model: "gpt-3.5-turbo",  // Using the faster model
        stream: true
      });

      // Read the stream of text chunks
      let fullContent = '';
      for await (const chunk of stream) {
        // Append this chunk to our content
        fullContent += chunk;
        
        // Update the last message with accumulated content
        setMessages(prev => {
          const newMessages = [...prev];
          const lastMessage = newMessages[newMessages.length - 1];
          if (lastMessage && lastMessage.role === 'assistant') {
            lastMessage.content = fullContent;
          }
          return newMessages;
        });
      }

    } catch (error) {
      console.error('Error sending message to AI tutor:', error);
      toast.error('Failed to get response from AI tutor. Please try again.');
      
      // Remove the assistant message if there was an error
      setMessages(prev => prev.filter(msg => msg.content !== ''));
    } finally {
      setIsProcessing(false);
    }
  };

  if (authLoading) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  }

  return (
    <div className="min-h-screen bg-gray-50 flex">
      <SideNavbar />
      <div className="flex-1 ml-64 flex flex-col h-screen overflow-hidden">
        {/* Header */}
        <div className="bg-white shadow-sm p-4 z-10 flex items-center justify-between border-b border-gray-200">
          <div>
            <h1 className="text-xl font-semibold text-gray-800">AI Tutor Chat</h1>
            <p className="text-sm text-gray-500">Ask questions about any subject</p>
          </div>
          <button 
            onClick={() => navigate('/dashboard')}
            className="p-2 rounded-md hover:bg-gray-100 transition-colors"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="19" y1="12" x2="5" y2="12"></line>
              <polyline points="12 19 5 12 12 5"></polyline>
            </svg>
          </button>
        </div>

        {/* Chat Interface */}
        <div className="flex-1 overflow-hidden">
          <SimpleChatInterface 
            onSendMessage={handleSendMessage}
            messages={messages}
            isLoading={isProcessing}
            placeholderText="Ask me anything about your studies..."
          />
        </div>
      </div>
    </div>
  );
};

export default BasicChat;
