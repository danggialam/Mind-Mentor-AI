import { create } from 'zustand';
import brain from 'brain';
import { ChatMessage } from 'types';

interface ChatState {
  // Chat history
  messages: ChatMessage[];
  isLoading: boolean;
  error: string | null;
  
  // Actions
  sendMessage: (content: string) => Promise<void>;
  clearChat: () => void;
}

export const useChatStore = create<ChatState>((set, get) => ({
  messages: [],
  isLoading: false,
  error: null,
  
  sendMessage: async (content: string) => {
    try {
      // Add user message to the chat
      const userMessage: ChatMessage = {
        role: 'user',
        content: content
      };
      
      set(state => ({
        messages: [...state.messages, userMessage],
        isLoading: true,
        error: null
      }));
      
      // Prepare messages for API request
      const messages = [...get().messages, userMessage];
      
      // Call the API
      const response = await brain.chat_with_tutor({
        messages: messages
      });
      
      const data = await response.json();
      
      // Add the assistant's response to the chat
      set(state => ({
        messages: [...state.messages, data.message],
        isLoading: false
      }));
    } catch (error) {
      console.error('Error sending message:', error);
      set(state => ({
        isLoading: false,
        error: error instanceof Error ? error.message : 'Failed to send message'
      }));
    }
  },
  
  clearChat: () => {
    set({
      messages: [],
      error: null
    });
  }
}));
