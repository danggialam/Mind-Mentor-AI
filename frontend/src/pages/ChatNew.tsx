import React, { useState, useEffect, useRef } from "react";
import { useAuthStore } from "utils/authStore";
import { SideNavbar } from "components/SideNavbar";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { collection, query, where, getDocs, onSnapshot, doc, deleteDoc, writeBatch, setDoc } from "firebase/firestore";
import { db } from "utils/firebase";
import { Trash2, Send } from "lucide-react";
import brain from "brain";
import { create } from "zustand";
import axios, { all } from "axios"
import { sortBy } from "lodash";

interface Message {
  id?: string;
  role: string;
  content: string;
  timestamp?: Date;
  sessionId?: string;
}

interface ChatSession {
  id: string;
  title: string;
  subject: string;
  topic?: string;
  studentId: string;
  createdAt: any;
  updatedAt: any;
}

interface Subject {
  id: string;
  name: string;
  description?: string;
}

interface Topic {
  id: string;
  name: string;
  description?: string;
  subjectId: string;
}

// Enhanced chat store with session management
interface TutorChatStore {
  // Message state
  messages: Message[];
  addMessage: (message: Message) => void;
  updateMessage: (id: string, content: string) => void;
  setMessages: (messages: Message[]) => void;
  clearMessages: () => void;

  // Processing state
  isProcessing: boolean;
  setIsProcessing: (isProcessing: boolean) => void;

  // Active session
  activeSession: ChatSession | null;
  setActiveSession: (session: ChatSession | null) => void;

  // Session list
  sessions: ChatSession[];
  setSessions: (sessions: ChatSession[]) => void;

  // Error handling
  error: string | null;
  setError: (error: string | null) => void;

  // Topic caching
  recommendedTopicsCache: Record<string, Topic[]>;
  cacheRecommendedTopics: (subjectId: string, topics: Topic[]) => void;
}

const useTutorChatStore = create<TutorChatStore>((set) => ({
  // Message state
  messages: [],
  addMessage: (message) => set((state) => ({ messages: [...state.messages, message] })),
  updateMessage: (id, content) => set((state) => ({
    messages: state.messages.map(msg =>
      msg.id === id ? { ...msg, content } : msg
    )
  })),
  setMessages: (messages) => set({ messages }),
  clearMessages: () => set({ messages: [] }),

  // Processing state
  isProcessing: false,
  setIsProcessing: (isProcessing) => set({ isProcessing }),

  // Active session
  activeSession: null,
  setActiveSession: (activeSession) => set({ activeSession }),

  // Session list
  sessions: [],
  setSessions: (sessions) => set({ sessions }),

  // Error handling
  error: null,
  setError: (error) => set({ error }),

  // Topic caching
  recommendedTopicsCache: {},
  cacheRecommendedTopics: (subjectId, topics) => set((state) => ({
    recommendedTopicsCache: { ...state.recommendedTopicsCache, [subjectId]: topics }
  })),
}));

// interface Subject {
//   id: string;
//   name: string;
//   description?: string;
// }

// interface Topic {
//   id: string;
//   name: string;
//   description?: string;
//   subjectId: string;
// }

const ChatNew: React.FC = () => {
  const { user, userProfile } = useAuthStore();

  const [input, setInput] = useState("");
  const [selectedSubject, setSelectedSubject] = useState<Subject | null>(null);
  const [selectedTopic, setSelectedTopic] = useState<Topic | null>(null);

  const [subjects, setSubjects] = useState([]); // All subjects from API
  const [userSubjects, setUserSubjects] = useState([]); // User-specific subject IDs
  const [filteredSubjects, setFilteredSubjects] = useState([]); // Subjects filtered for user

  const [topics, setTopics] = useState([]); // All topics from API
  const [filteredTopics, setFilteredTopics] = useState([]); // Topics filtered by subject ID
  const [sessions, setSessions] = useState([])
  // Zustand store for chat state management

  ////
  const [sessionId, setSessionId] = useState()
  const [showContent, setShowContent] = useState(false);
  const [sectionId, setSectionID] = useState()

  const [flag, setFlag] = useState(true)
  const [flag1, setFlag1] = useState(true)
  const [flag2, setFlag2] = useState(true)
  const [showButton, setShowButton] = useState(false)
  const [array, setArray] = useState([])

  const {
    messages,
    addMessage,
    updateMessage,
    setMessages,
    clearMessages,
    isProcessing,
    setIsProcessing,
    activeSession,
    setActiveSession,
    error,
    setError,
    recommendedTopicsCache,
    cacheRecommendedTopics
  } = useTutorChatStore();

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);

  // Scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Load chat sessions via Axios
  useEffect(() => {
    if (!user) return;
    const fetchChatSessions = async () => {
      try {
        const response = await axios.get(`http://192.168.131.54:80/routes/chat_sessions/user/${user.uid}`);

        let fetchedSessions = response.data; // Assuming response contains { chatSessions: [...] 

        setSessions(fetchedSessions.sessions);
      } catch (error) {
        console.error("Error fetching chat sessions:", error);
        setError("Failed to load chat history. Please try again later.");
      }
    };

    fetchChatSessions();
  }, [user, topics, sessionId]);

  // 1️⃣ Fetch user subjects (IDs)
  useEffect(() => {
    if (!user) return;

    const fetchUserSubjects = async () => {
      try {
        const response = await axios.get(`http://192.168.131.54:80/routes/users/${user.uid}`);
        const userData = response.data;

        if (userData && userData.subjects) {
          setUserSubjects(userData.subjects); // Assume API returns user subjects as an array of IDs
        }
      } catch (error) {
        console.error("Error fetching user's subjects:", error);
        setError("Failed to load your subjects. Please try again later.");
      }
    };

    fetchUserSubjects();
  }, [user]);

  // 2️⃣ Fetch all subjects
  useEffect(() => {
    const fetchAllSubjects = async () => {
      try {
        const response = await axios.get("http://192.168.131.54:80/routes/subjects"); // Adjust API endpoint
        const allSubjects = response.data; // Assume API returns an array of subjects

        setSubjects(allSubjects);
      } catch (error) {
        console.error("Error fetching subjects:", error);
        setError("Failed to load subjects. Please try again later.");
      }
    };

    fetchAllSubjects();
  }, []);

  // 3️⃣ Filter subjects based on user's subject IDs
  useEffect(() => {

    if (subjects.length > 0 && userSubjects.length > 0) {
      const filtered = subjects.filter(subject => userSubjects.includes(subject.id));
      setFilteredSubjects(filtered);
    } else {
      setFilteredSubjects(subjects); // If no userSubjects, show all
    }
  }, [subjects, userSubjects]);

  // 1️⃣ Fetch all topics from API
  useEffect(() => {
    const fetchAllTopics = async () => {
      try {
        const response = await axios.get("http://192.168.131.54:80/routes/topics"); // API endpoint
        const allTopics = response.data; // Assuming the response has a "topics" array

        setTopics(allTopics);
      } catch (error) {
        console.error("Error fetching topics:", error);
        setError("Failed to load topics. Please try again later.");
      }
    };

    fetchAllTopics();
  }, []);

  // 2️⃣ Filter topics based on the selected subject ID
  useEffect(() => {
    if (!selectedSubject) {
      setFilteredTopics([]); // Reset if no subject is selected
      return;
    }

    const subjectId = selectedSubject.id;

    // Filter topics that match the selected subject's ID
    const filtered = topics.filter(topic => topic.subjectId === subjectId);

    setFilteredTopics(filtered);

    // Set default topic if available
    if (filtered.length > 0) {
      setSelectedTopic(filtered[0]);
    } else {
      setSelectedTopic(null);
    }
  }, [selectedSubject, topics]);

  // Send a welcome message when starting a new chat with no messages
  useEffect(() => {
    if (messages.length === 0 && !activeSession) {
      addMessage({
        role: "assistant",
        content: "Hello! I'm your AI tutor. Choose a subject and topic, then ask me a question.",
        timestamp: new Date(),
      });
    }
  }, [messages.length, activeSession, addMessage]);

  const handleSendMessage = async () => {
    if (!input.trim() || !selectedSubject || !user) return;

    setIsProcessing(true);
    const messageContent = input.trim();
    setInput("");

    try {
      // Create a chat session if one doesn't exist
      let currentSessionId = activeSession?.id;

      if (!currentSessionId) {
        // Create a new session in Firestore
        try {
          const sessionData = {
            title: messageContent.substring(0, 30) + (messageContent.length > 30 ? "..." : ""),
            subject: selectedSubject.id,
            topic: selectedTopic?.id || null,
            studentId: user.uid,
            createdAt: new Date(),
            updatedAt: new Date()
          };

          const newSessionRef = doc(collection(db, "chat_sessions"));
          await setDoc(newSessionRef, sessionData);
          currentSessionId = newSessionRef.id;

          // Set as active session
          setActiveSession({
            id: currentSessionId,
            ...sessionData
          } as ChatSession);
        } catch (error) {
          console.error("Error creating chat session:", error);
          setError("Failed to create a new chat session. Please try again.");
        }
      } else {
        // Update session timestamp
        try {
          await setDoc(doc(db, "chat_sessions", currentSessionId), {
            updatedAt: new Date()
          }, { merge: true });
        } catch (error) {
          console.error("Error updating session timestamp:", error);
          // Non-critical error, continue without showing to user
        }
      }

      // Create a temporary message ID for the assistant's response
      const tempAssistantMsgId = `temp-${Date.now()}`;

      // Add user message to local state immediately
      const userMessage: Message = {
        role: "user",
        content: messageContent,
        timestamp: new Date(),
        sessionId: currentSessionId
      };
      addMessage(userMessage);

      // Save user message to Firestore
      try {
        const userMessageRef = doc(collection(db, "chat_messages"));
        await setDoc(userMessageRef, userMessage);
      } catch (error) {
        console.error("Error saving user message to Firestore:", error);
        // Non-critical error, continue without showing to user
      }

      // Add temporary assistant message (empty) to show typing indicator
      const assistantMessage: Message = {
        id: tempAssistantMsgId,
        role: "assistant",
        content: "",
        timestamp: new Date(),
        sessionId: currentSessionId
      };
      addMessage(assistantMessage);

      // Process the streaming response
      let assistantResponse = "";
      for await (const chunk of brain.chat_with_tutor22({
        subject: selectedSubject.id,
        topic: selectedTopic?.id,
        message: messageContent,
        userId: user.uid,
        sessionId: currentSessionId,
        gradeLevel: userProfile?.grade || undefined
      })) {
        // Accumulate the assistant's response
        assistantResponse += chunk;

        // Update the temporary message with the accumulated response
        updateMessage(tempAssistantMsgId, assistantResponse);
      }

      // Save complete assistant response to Firestore
      try {
        const assistantMessageRef = doc(collection(db, "chat_messages"));
        await setDoc(assistantMessageRef, {
          role: "assistant",
          content: assistantResponse,
          timestamp: new Date(),
          sessionId: currentSessionId
        });
      } catch (error) {
        console.error("Error saving assistant message to Firestore:", error);
        // Non-critical error, continue without showing to user
      }
    } catch (error) {
      console.error("Error sending message:", error);
      // Add error message
      addMessage({
        role: "assistant",
        content: "Sorry, I encountered an error. Please try again.",
        timestamp: new Date()
      });
      setError("Failed to send message. Please try again.");
    } finally {
      setIsProcessing(false);
    }
  };
  const handleSessionClick = async (session: ChatSession) => {
    setArray([])
    setActiveSession(session);

    try {
      // Find and set the subject based on the session's subject ID

      const topicsResponse = await axios.get(`http://192.168.131.54/routes/chat_history/session/${session.id}`);    
      const sortedData = topicsResponse.data.sort((a, b) => new Date(a.time).getTime() - new Date(b.time).getTime());
      setArray(sortedData)

    }


    catch (error) {
      console.error("Error loading session data:", error);
    }
  };

  const handleCreateNewChat = async () => {
    if (!user || !userProfile) {
      setError("User data is missing. Please log in again.");
      return;
    }

    if (!selectedSubject || !selectedTopic) {
      setError("Please select a subject and topic.");
      return;
    }

    try {

      //########################## Script for deleting sections ###########################//

      // const response = await axios.get("http://192.168.131.54:80/routes/sections")

      // console.log("sections", response);

      // for (var i = 0; i < response.data.length; i++) {
      //   const id = response.data[i].id
      //   const result = await axios.delete(`http://192.168.131.54:80/routes/sections/${id}`)
      //   console.log('delete result', result)
      // }

      //##################################################################################//


      const response = await axios.post("http://192.168.131.54:80/routes/chat_sessions", {
        userId: user.uid,
        grade: userProfile.grade,
        subjectId: selectedSubject.id, // Ensure it's an ID
        topicId: selectedTopic.id // Ensure it's an ID
      });

      setSessionId(response.data.sessionId)
      console.log(response.data);

      setArray([...array, {
        user: "student",
        content: "start",
        time: Date.now()
      }])
      setArray([...array, {
        user: "tutor",
        content: response.data.summary,
        time: response.data.createdAt
      }])

      // const sections = await axios.get(`http://192.168.131.54:80/routes/sections/topicId/${selectedTopic.id}`);

      // console.log(sections, "Chat session created");

      setActiveSession(null);
      clearMessages();

      // Add welcome message
      addMessage({
        role: "assistant",
        content: "Hello! I'm your AI tutor. Choose a subject and topic, then ask me a question.",
        timestamp: new Date(),
      });

    } catch (error) {
      console.error("Error creating chat session:", error);

      setError(
        error.response?.data?.message || "Failed to create chat session. Please try again later."
      );
    }
  };


  const handleDeleteChatHistory = async (sessionId: string, e?: React.MouseEvent) => {
    e?.stopPropagation(); // Prevent triggering session selection

    if (!user || !window.confirm("Are you sure you want to delete this chat history?")) return;

    try {
      setError(null);

      // Send delete request to API
      await axios.delete(`http://192.168.131.54/routes/chat_sessions/${sessionId}`);
      // Clear active session if it was deleted
      try {
        const response = await axios.get(`http://192.168.131.54:80/routes/chat_sessions/user/${user.uid}`);

        let fetchedSessions = response.data; // Assuming response contains { chatSessions: [...] 

        setSessions(fetchedSessions.sessions);
      } catch (error) {
        console.error("Error fetching chat sessions:", error);
        setError("Failed to load chat history. Please try again later.");
      }
      if (activeSession && activeSession.id === sessionId) {
        setActiveSession(null);
        clearMessages();
      }
    } catch (error) {
      console.error("Error deleting chat history:", error);
      setError("Failed to delete chat history. Please try again.");
    }
  };

  const letsStart = async () => {
    setShowContent(true);
    const response = await axios.get(`http://192.168.131.54:80/routes/handle_response/next_section/${sessionId}`);
    setArray([...array, {
      user: "student",
      content: "let's study",
      time: Date.now()
    }])
    setArray([...array, {
      user: "tutor",
      content: response.data.content,
      time: Date.now()
    }])
    setSectionID(response.data.sectionId)
    setShowButton(true)

  }
  const nextSection = async () => {

    const response = await axios.get(`http://192.168.131.54:80/routes/handle_response/next_section/${sessionId}`);

    setArray([...array, {
      user: "student",
      content: "next",
      time: Date.now()
    }])
    setArray([...array, {
      user: "tutor",
      content: response.data.content,
      time: Date.now()
    }])

    setSectionID(response.data.sectionId)
    const status = response.data.status;
    if (status == 0) {
      alert('Complete the section');
      document.getElementById('next').disabled = true; // Disables the button
    }

  }

  const moredetailed = async () => {
    console.log(sectionId, 'sectesf');

    if (flag == true) {

      const response = await axios.get(`http://192.168.131.54:80/routes/handle_response/detail/${sectionId}`);

      setArray([...array, {
        user: "student",
        content: "more detailed",
        time: Date.now()
      }])
      setArray([...array, {
        user: "tutor",
        content: response.data,
        time: Date.now()
      }])

    }

  }

  const example = async () => {
    if (flag1 == true) {


      const response = await axios.get(`http://192.168.131.54:80/routes/handle_response/example/${sectionId}`);

      setArray([...array, {
        user: "student",
        content: "example",
        time: Date.now()
      }])
      setArray([...array, {
        user: "tutor",
        content: response.data,
        time: Date.now()
      }])
    }

  }

  const Quiz = async () => {
    if (flag2 == true) {

      const response = await axios.get(`http://192.168.131.54:80/routes/handle_response/quiz/${sectionId}`);
      setArray([...array, {
        user: "student",
        content: "quiz",
        time: Date.now()
      }])
      setArray([...array, {
        user: "tutor",
        content: response.data.content,
        time: Date.now()
      }])
    }
  }



  return (
    <div className="flex min-h-screen bg-gray-50">
      <SideNavbar />

      <div className="flex-1 flex ml-64 p-6">
        {/* Chat History Sidebar */}
        <div className="w-64 mr-6 bg-gray-100 rounded-md p-4 h-[calc(100vh-6rem)] overflow-y-auto">
          <h2 className="font-semibold text-gray-700 mb-4">Chat History</h2>
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded-md mb-4 text-sm">
              {error}
              <Button
                variant="ghost"
                size="sm"
                className="ml-2 h-5 w-5 p-0"
                onClick={() => setError(null)}
              >
                ×
              </Button>
            </div>
          )}

          <div className="space-y-2">
            {sessions.length == 0 ? (
              <p className="text-sm text-gray-500 text-center p-2">No chat history yet</p>
            ) : (
              sessions.map((session) => (
                <div
                  key={session.id}
                  className={`p-2 rounded-md cursor-pointer flex justify-between items-center ${activeSession?.id === session.id ? 'bg-blue-100' : 'hover:bg-gray-200'}`}
                  onClick={() => handleSessionClick(session)}
                >
                  <div className="truncate">
                    <div className="font-medium text-sm">{session.topicName}</div>
                    <div className="font-medium text-sm">{session.last_interaction}</div>
                    {/* <div className="text-xs text-gray-500">
                      {subjects.find(s => s.id === session.subject)?.name || session.subject}
                      {session.topic && ` › ${topics.find(t => t.id === session.topic)?.name || session.topic}`}
                    </div> */}
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6 ml-2 flex-shrink-0"
                    onClick={(e) => handleDeleteChatHistory(session.id, e)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Main Chat Area */}
        <div className="flex-1 flex flex-col bg-white rounded-md shadow-sm h-[calc(100vh-6rem)] overflow-hidden">
          {/* Chat Header */}
          <div className="p-4 border-b">
            <div className="flex justify-between items-center mb-2">
              <h1 className="text-lg font-semibold">Chat with AI Tutor</h1>
              <Button
                variant="outline"
                size="sm"
                onClick={handleCreateNewChat}
                disabled={isProcessing}
              >
                New Chat
              </Button>
            </div>

            <div className="flex space-x-4">
              <div className="flex-1">
                <label className="block text-sm font-medium mb-1">Subject</label>
                <Select
                  value={selectedSubject?.id || ''}
                  onValueChange={(value) => {
                    const subject = subjects.find(s => s.id === value);
                    setSelectedSubject(subject || null);
                    setSelectedTopic(null);
                  }}
                  disabled={isProcessing}

                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select a subject" />
                  </SelectTrigger>
                  <SelectContent>
                    {filteredSubjects.map((subject) => (
                      <SelectItem key={subject.id} value={subject.id}>
                        {subject.name}
                      </SelectItem>
                    ))}
                  </SelectContent>

                </Select>
              </div>

              <div className="flex-1">
                <label className="block text-sm font-medium mb-1">Topic</label>
                <Select
                  value={selectedTopic?.id || ''}
                  onValueChange={(value) => {
                    const topic = topics.find(t => t.id === value);
                    setSelectedTopic(topic || null);
                  }}
                  disabled={isProcessing || !selectedSubject || topics.length === 0}

                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select a topic" />
                  </SelectTrigger>
                  <SelectContent>
                    {topics.map((topic) => (
                      <SelectItem key={topic.id} value={topic.id}>
                        {topic.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {userProfile?.grade && (
                <div className="flex-shrink-0 ml-2 flex items-end mb-1">
                  <div className="px-3 py-2 bg-blue-100 text-blue-800 rounded-md text-sm">
                    Grade: {userProfile.grade}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="flex-1 p-4 overflow-y-auto space-y-6 flex flex-col items-center">
            {
              array.map(ele => {
                return (
                  <div className="max-w-3xl mx-auto p-6 bg-white shadow-lg rounded-lg text-center w-full">
                    <p>{ele.content}</p>
                    <p>{ele.timestamp}</p>
                    {!showContent && (
                      <button
                        onClick={letsStart}
                        className="mt-6 px-6 py-3 bg-blue-500 text-white font-semibold rounded-lg shadow-md 
          hover:bg-blue-600 transition duration-300 transform hover:scale-105"
                      >
                        🚀 Let's Start Learning!
                      </button>
                    )}

                    {/* Buttons at the bottom of the merged content */}

                  </div>
                )
              })

            }
            {
              showButton && (
                <div className="mt-6 flex flex-wrap justify-center gap-4">
                  <button onClick={moredetailed} className="px-5 py-2 text-white bg-green-600 hover:bg-green-700 rounded-lg shadow">
                    📖 More Detail
                  </button>
                  <button onClick={example} className="px-5 py-2 text-white bg-purple-600 hover:bg-purple-700 rounded-lg shadow">
                    🎯 Example
                  </button>
                  <button onClick={Quiz} className="px-5 py-2 text-white bg-yellow-500 hover:bg-yellow-600 rounded-lg shadow">
                    📝 Quiz
                  </button>
                  <button onClick={nextSection} id="next" className="px-5 py-2 text-white bg-red-600 hover:bg-red-700 rounded-lg shadow">
                    ⏭️ Next Section
                  </button>
                </div>
              )
            }

          </div>
          {/* Input Area */}
          <div className="border-t p-4">
            <div className="flex space-x-2">
              <Textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Type your message here..."
                className="resize-none"
                disabled={isProcessing || !selectedSubject}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSendMessage();
                  }
                }}
              />
              <Button
                onClick={handleSendMessage}
                disabled={isProcessing || !input.trim() || !selectedSubject}
                className="self-end"
              >
                {isProcessing ? (
                  <div className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                ) : (
                  <Send className="h-5 w-5" />
                )}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChatNew;