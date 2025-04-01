import React, { useState, useEffect, useRef } from 'react';
import brain from "brain";
import { useNavigate } from 'react-router-dom';
import { useAuthStore, useSubjectStore, useThreadsStore, useAssistantStore, useDebugStore } from '../utils';
import { Subject } from '../utils/subjectStore';
import { SideNavbar } from 'components/SideNavbar';
import { UserProfile } from '../utils/firebase';
import { ChatMessage } from 'components/ChatMessage';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../utils/firebase';
import { toast } from 'sonner';

const SubjectChat = () => {
  const navigate = useNavigate();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { user, isLoading: authLoading } = useAuthStore();
  const { subjects, userSubjects, fetchUserSubjects, fetchSubjects } = useSubjectStore();
  const {
    threads,
    currentThread,
    isPolling,
    fetchThreads,
    fetchThreadMessages,
    createThread,
    sendMessage,
  } = useThreadsStore();
  
  const { assistants, fetchAssistants } = useAssistantStore();
  const { debugMode } = useDebugStore();
  
  // State for subject selection and chat
  const [selectedSubject, setSelectedSubject] = useState<Subject | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [currentThreadId, setCurrentThreadId] = useState<string | null>(null);
  const [isLoadingThread, setIsLoadingThread] = useState(false);
  const [isLoadingSubjects, setIsLoadingSubjects] = useState(true);
  const [input, setInput] = useState(''); // Added missing input state
  
  // Debug data tracking
  const [subjectMaterials, setSubjectMaterials] = useState<any[]>([]);
  const [isLoadingMaterials, setIsLoadingMaterials] = useState(false);
  const [lastApiRequest, setLastApiRequest] = useState<any>(null);
  const [lastApiResponse, setLastApiResponse] = useState<any>(null);
  const [lastApiError, setLastApiError] = useState<string | null>(null);
  
  // Scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [currentThread?.messages]);
  
  // Load data when component mounts
  useEffect(() => {
    const loadInitialData = async () => {
      setIsLoadingSubjects(true);
      
      try {
        await fetchSubjects();
        
        if (user) {
          await Promise.all([
            fetchThreads(user.uid),
            fetchUserSubjects(user.uid),
            fetchAssistants()
          ]);
        }
      } catch (error) {
        console.error("Error loading initial data:", error);
        toast.error("Failed to load your subjects. Please try refreshing the page.");
      } finally {
        setIsLoadingSubjects(false);
      }
    };
    
    loadInitialData();
  }, [user, fetchThreads, fetchUserSubjects, fetchAssistants, fetchSubjects]);
  
  // Fetch materials for a subject (for debugging)
  const fetchMaterialsForSubject = async (subjectId: string) => {
    if (!subjectId) return;
    setIsLoadingMaterials(true);
    
    try {
      // Query materials directly from Firestore
      const materialsRef = collection(db, 'materials');
      const q = query(materialsRef, where('subjectId', '==', subjectId));
      const snapshot = await getDocs(q);
      
      const materials = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      
      setSubjectMaterials(materials);
      setLastApiError(null);
    } catch (error) {
      console.error('Error fetching materials:', error);
      setLastApiError(`Error fetching materials: ${error}`);
    } finally {
      setIsLoadingMaterials(false);
    }
  };

  // Handle subject selection
  const handleSubjectChange = async (e: React.ChangeEvent<HTMLSelectElement>) => {
    const subjectId = e.target.value;
    if (!subjectId) {
      setSelectedSubject(null);
      setCurrentThreadId(null);
      return;
    }
    
    const subject = subjects.find(s => s.id === subjectId);
    if (!subject) return;
    
    // Fetch materials for debugging when subject changes
    if (debugMode) {
      fetchMaterialsForSubject(subject.id);
    }
    
    setSelectedSubject(subject);
    setIsLoadingThread(true);
    
    try {
      // Find thread for this subject, or create new one if needed
      const existingThread = threads.find(t => t.subjectId === subject.id);
      
      if (existingThread) {
        setCurrentThreadId(existingThread.id);
        await fetchThreadMessages(existingThread.id);
      } else if (user) {
        // Find assistant for this subject
        const assistant = assistants.find(a => a.metadata?.subjectId === subject.id);
        
        if (!assistant?.id) {
          toast.error(`No assistant available for ${subject.name}`);
          setIsLoadingThread(false);
          return;
        }
        
        // Create new thread
        const threadId = await createThread(
          user.uid,
          `${subject.name} Chat`,
          subject.id,
          assistant.id
        );
        
        setCurrentThreadId(threadId);
        await fetchThreadMessages(threadId);
      }
    } catch (error) {
      console.error('Error handling subject selection:', error);
      toast.error('Failed to load chat for this subject');
    } finally {
      setIsLoadingThread(false);
    }
  };
  
  // Updated handleSubmit function to use the direct chat approach
  const handleSubmit = async () => {
    if (!input.trim() || !user || !selectedSubject) {
      return;
    }
    
    // Use the direct chat approach that's simpler and uses the new API
    await handleDirectChat();
  };
  
  // Format messages for display
  const formatMessages = () => {
    if (!currentThread?.messages) return [];
    
    return currentThread.messages.map((message) => ({
      content: typeof message.content === 'string' 
        ? message.content 
        : Array.isArray(message.content)
          ? message.content.map(c => c.text || '').join('')
          : '',
      role: message.role,
      timestamp: new Date(message.timestamp || message.created_at || Date.now()),
      metadata: {
        subject: selectedSubject?.name
      }
    }));
  };
  
  // If not authenticated, redirect to login
  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/login', { replace: true });
    }
  }, [authLoading, user, navigate]);
  
  if (authLoading) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  }
  
  const formattedMessages = formatMessages();
  
  // Get enrolled subjects - check both ID and name for compatibility
  const enrolledSubjects = subjects.filter(subject => 
    Array.isArray(userSubjects) && (userSubjects.includes(subject.id) || userSubjects.includes(subject.name))
  );
  
  // Function to directly use the chat_with_tutor endpoint for simpler interaction
  const handleDirectChat = async () => {
    if (!input.trim() || !selectedSubject || !user) return;
    
    const messageContent = input.trim();
    setIsProcessing(true);
    
    // Get the user's grade level from the profile store if available
    const { userProfile } = useAuthStore.getState();
    const gradeLevel = userProfile?.grade || undefined;
    
    // Capture API request for debug
    const requestPayload = {
      subjectId: selectedSubject.id,
      message: messageContent,
      threadId: currentThreadId || undefined,
      userId: user.uid,
      gradeLevel: gradeLevel
    };
    if (debugMode) {
      setLastApiRequest(requestPayload);
    }
    
    try {
      // Call the simplified chat endpoint directly with grade level information
      const response = await brain.chat_with_tutor({
        subjectId: selectedSubject.id,
        message: messageContent,
        threadId: currentThreadId || undefined,
        userId: user.uid,
        gradeLevel: gradeLevel
      });
      
      const data = await response.json();
      
      // Capture API response for debug
      if (debugMode) {
        setLastApiResponse(data);
        setLastApiError(null);
      }
      
      // Only clear input after successful API call
      setInput('');
      
      // Save the thread ID for future messages
      setCurrentThreadId(data.threadId);
      
      // Refresh messages to get the assistant's response
      if (data.threadId) {
        await fetchThreadMessages(data.threadId);
      }
    } catch (error) {
      console.error('Error in direct chat:', error);
      if (debugMode) {
        setLastApiError(`Chat error: ${error}`);
      }
      toast.error('Failed to get a response from the tutor');
    } finally {
      setIsProcessing(false);
    }
  };
  
  return (
    <div className="min-h-screen bg-gray-50 flex">
      <SideNavbar />
      <div className="flex-1 ml-64 flex flex-col h-screen overflow-hidden">
        {/* Header with Subject Selection */}
        <div className="bg-white shadow-sm p-4 z-10 flex items-center justify-between border-b border-gray-200">
          <h1 className="text-xl font-semibold text-gray-800">Subject Chat</h1>
          
          {/* Subject Dropdown */}
          <div className="w-64">
            <select
              value={selectedSubject?.id || ""}
              onChange={handleSubjectChange}
              className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              disabled={isLoadingThread || isLoadingSubjects}
            >
              <option value="">Select a subject</option>
              {enrolledSubjects.length > 0 ? (
                enrolledSubjects.map(subject => (
                  <option key={subject.id} value={subject.id}>
                    {subject.name}
                  </option>
                ))
              ) : (
                <option value="" disabled>No subjects available</option>
              )}
            </select>
          </div>
        </div>
        
        {/* Debug Panel */}
        {debugMode && (
          <div className="p-4 bg-purple-100 rounded-lg border-2 border-purple-300 m-4">
            <h3 className="text-lg font-bold text-purple-800 mb-2">Subject Chat Debug Info</h3>
            
            <div className="text-sm bg-purple-50 p-3 rounded mb-3">
              <p className="font-medium">Selected Subject: </p>
              <pre className="mt-1 bg-gray-100 p-2 rounded overflow-auto text-xs">
                {selectedSubject ? JSON.stringify({
                  id: selectedSubject.id,
                  name: selectedSubject.name,
                  assistantId: selectedSubject.assistantId || 'No assistant ID found'
                }, null, 2) : 'No subject selected'}
              </pre>
              
              <p className="font-medium mt-2">Thread Information: </p>
              <pre className="mt-1 bg-gray-100 p-2 rounded overflow-auto text-xs">
                {currentThreadId ? `Thread ID: ${currentThreadId}` : 'No active thread'}
              </pre>
              
              <p className="font-medium mt-2">Learning Materials for Subject: </p>
              <div className="space-y-2">
                {isLoadingMaterials ? (
                  <p className="text-sm italic">Loading materials...</p>
                ) : (
                  <>
                    {subjectMaterials && subjectMaterials.length > 0 ? (
                      <div>
                        <p className="text-sm">Found {subjectMaterials.length} materials:</p>
                        <pre className="mt-1 bg-gray-100 p-2 rounded overflow-auto text-xs">
                          {JSON.stringify(subjectMaterials.map(m => ({
                            id: m.id,
                            title: m.title,
                            type: m.type,
                            openaiFileId: m.openaiFileId || 'Not uploaded to OpenAI'
                          })), null, 2)}
                        </pre>
                      </div>
                    ) : (
                      <p className="text-sm italic">No materials found for this subject</p>
                    )}
                  </>
                )}
              </div>
              
              <p className="font-medium mt-2">Available Assistants: </p>
              <pre className="mt-1 bg-gray-100 p-2 rounded overflow-auto text-xs">
                {JSON.stringify(assistants.map(a => ({
                  id: a.id,
                  name: a.name,
                  subjectId: a.metadata?.subjectId || 'No subject link'
                })), null, 2)}
              </pre>
              
              <p className="font-medium mt-2">API Request Debug: </p>
              <div className="space-y-2">
                <p className="text-sm">Last API Request:</p>
                <pre className="mt-1 bg-gray-100 p-2 rounded overflow-auto text-xs">
                  {lastApiRequest ? JSON.stringify(lastApiRequest, null, 2) : 'No request made yet'}
                </pre>
                
                <p className="text-sm">Last API Response Status:</p>
                <div className={`text-sm px-2 py-1 rounded ${lastApiError ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'}`}>
                  {lastApiError ? `Error: ${lastApiError}` : (lastApiResponse ? 'Success' : 'No response yet')}
                </div>
                
                {lastApiResponse && (
                  <>
                    <p className="text-sm">Last API Response Data:</p>
                    <pre className="mt-1 bg-gray-100 p-2 rounded overflow-auto text-xs">
                      {JSON.stringify(lastApiResponse, null, 2)}
                    </pre>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
        
        {/* Chat Messages Area */}
        <div className="flex-1 overflow-y-auto p-4 bg-white">
          {isLoadingSubjects ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-4">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mb-4"></div>
              <h3 className="text-xl font-semibold text-gray-800 mb-2">Loading your subjects</h3>
              <p className="text-gray-600 max-w-md">Please wait while we fetch your enrolled subjects...</p>
            </div>
          ) : isLoadingThread ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-4">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mb-4"></div>
              <h3 className="text-xl font-semibold text-gray-800 mb-2">Loading chat</h3>
              <p className="text-gray-600 max-w-md">Preparing your conversation...</p>
            </div>
          ) : !selectedSubject ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-4">
              <div className="bg-indigo-100 rounded-full p-4 mb-4">
                <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-indigo-600">
                  <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
                  <line x1="3" y1="9" x2="21" y2="9"></line>
                  <line x1="9" y1="21" x2="9" y2="9"></line>
                </svg>
              </div>
              <h3 className="text-xl font-semibold text-gray-800 mb-2">Select a Subject</h3>
              <p className="text-gray-600 max-w-md">
                {enrolledSubjects.length > 0 
                  ? "Choose a subject from the dropdown above to start chatting with your AI tutor."
                  : "You don't have any subjects enrolled. Please contact your administrator to enroll in subjects."}
              </p>
            </div>
          ) : formattedMessages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-4">
              <div className="bg-indigo-100 rounded-full p-4 mb-4">
                <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-indigo-600">
                  <path d="M9.5 2A2.5 2.5 0 0 1 12 4.5v15a2.5 2.5 0 0 1-4.96.44 2.5 2.5 0 0 1-2.96-3.08 3 3 0 0 1-.34-5.58 2.5 2.5 0 0 1 1.32-4.24 2.5 2.5 0 0 1 1.98-3A2.5 2.5 0 0 1 9.5 2Z"/>
                  <path d="M14.5 2A2.5 2.5 0 0 0 12 4.5v15a2.5 2.5 0 0 0 4.96.44 2.5 2.5 0 0 0 2.96-3.08 3 3 0 0 0 .34-5.58 2.5 2.5 0 0 0-1.32-4.24 2.5 2.5 0 0 0-1.98-3A2.5 2.5 0 0 0 14.5 2Z"/>
                </svg>
              </div>
              <h3 className="text-xl font-semibold text-gray-800 mb-2">
                Start chatting about {selectedSubject.name}
              </h3>
              <p className="text-gray-600 max-w-md">
                Ask questions, request explanations, or get help with specific topics.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {formattedMessages.map((message, index) => (
                <ChatMessage
                  key={index}
                  content={message.content}
                  role={message.role}
                  timestamp={message.timestamp}
                  metadata={{
                    subject: selectedSubject?.name
                  }}
                />
              ))}
              {isPolling && (
                <ChatMessage
                  content=""
                  role="assistant"
                  timestamp={new Date()}
                  isTyping={true}
                  metadata={{
                    subject: selectedSubject?.name
                  }}
                />
              )}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>
        
        {/* Input Area */}
        {selectedSubject && !isLoadingThread && (
          <div className="p-4 border-t border-gray-200 bg-white">
            <div className="mb-2">
              <p className="text-sm font-medium text-indigo-700">
                What would you like to learn about {selectedSubject.name} today?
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
                disabled={isProcessing || isPolling}
              />
              <button
                onClick={handleSubmit}
                disabled={!input.trim() || isProcessing || isPolling}
                className={`bg-indigo-600 text-white rounded-r-lg px-4 py-3 min-h-[60px] ${
                  !input.trim() || isProcessing || isPolling ? 'opacity-50 cursor-not-allowed' : 'hover:bg-indigo-700'
                } transition-colors`}
              >
                {isProcessing || isPolling ? (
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
        )}
      </div>
    </div>
  );
};

export default SubjectChat;