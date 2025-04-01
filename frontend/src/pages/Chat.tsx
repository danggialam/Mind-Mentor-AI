import React from "react";
import { useState, useRef, useMemo, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import brain from "brain";
import { useAuthStore } from "utils/authStore";
import { useTutorChatStore } from "utils/tutorChatStore";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { AppApisChatTutor2ChatRequest, TopicsTopicResponse } from "types";
import { collection, query, where, getDocs, orderBy, onSnapshot, Timestamp, addDoc, doc, updateDoc, deleteDoc, writeBatch, limit, startAfter } from "firebase/firestore";
import { db } from "utils/firebase";
import { Trash2 } from "lucide-react";
import { SideNavbar } from "components/SideNavbar";
import { TutorLearningControls } from "components/TutorLearningControls";

interface Message {
  role: string;
  content: string;
  timestamp?: string;
  metadata?: Record<string, any>;
  section?: string;
}

interface ChatSession {
  id: string;
  subject: string; // subject ID
  title: string; // title of the chat (usually from first message)
  topic?: string; // topic name
  studentId: string; // user ID
  createdAt: Timestamp;
  updatedAt: Timestamp;
  subjectName?: string; // for UI display
  topicName?: string; // for UI display
  currentSection?: string;
  completedSections?: string[];
}

const Chat: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user } = useAuthStore();

  const [input, setInput] = useState("");
  // Use the tutor chat store for messages
  const { 
    messages: storeMessages, 
    isLoading: storeLoading,
    error: storeError,
    currentSection: storeCurrentSection,
    sectionsCompleted: storeSectionsCompleted,
    totalSections: storeTotalSections,
    topicInfo: storeTopicInfo,
    sendMessage: storeSendMessage,
    performAction: storePerformAction,
    nextSection: storeNextSection,
    clearChat: storeClearChat,
    adaptiveLearning,
    toggleAdaptiveLearning,
    skillLevel,
    setSkillLevel,
    learningPath,
    sectionProgress,
    // Learning analytics
    learningStreak,
    lastLearningDate,
    sessionDuration,
    quizScores,
    quizAverage,
    incrementLearningStreak,
    incrementCompletedSessions
  } = useTutorChatStore();

  // Keep local state for compatibility with existing code
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [subject, setSubject] = useState<string>("");
  const [topic, setTopic] = useState<string>("all");
  const [subjects, setSubjects] = useState<string[]>([]);
  const [topics, setTopics] = useState<TopicsTopicResponse[]>([]);
  const [subjectsData, setSubjectsData] = useState<any[]>([]);
  const [chatSessions, setChatSessions] = useState<ChatSession[]>([]);
  const [activeHistoryId, setActiveHistoryId] = useState<string | null>(null);
  const [deleteLoading, setDeleteLoading] = useState<string | null>(null);
  // Local state initialization with safe defaults
  const [currentSection, setCurrentSection] = useState<string>(storeCurrentSection || "section-1");
  const [sectionsCompleted, setSectionsCompleted] = useState<number>(storeSectionsCompleted || 0);
  const [totalSections, setTotalSections] = useState<number>(storeTotalSections || 5);
  const [topicInfo, setTopicInfo] = useState<any>(storeTopicInfo || null);
  const [selectedGrade, setSelectedGrade] = useState<string>("none");
  // Add state for messages pagination
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMoreMessages, setHasMoreMessages] = useState(true);
  const [lastMessageTimestamp, setLastMessageTimestamp] = useState<Timestamp | null>(null);
  const [messagePageSize, setMessagePageSize] = useState<number>(15);
  const [sessionFilter, setSessionFilter] = useState<string>("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Track store changes and update local state
  useEffect(() => {
    // Set safe default values if not provided by the store
    if (storeCurrentSection) setCurrentSection(storeCurrentSection);
    if (storeSectionsCompleted !== undefined) setSectionsCompleted(storeSectionsCompleted);
    if (storeTotalSections) setTotalSections(storeTotalSections);
    
    // If we have topic info from the store, update local state
    if (storeTopicInfo) {
      setTopicInfo(storeTopicInfo);
      console.log('Updated topic info from store:', 
                storeTopicInfo.id, 
                storeTopicInfo.name, 
                `sections: ${storeTopicInfo.sections?.length || 0}`);
    }
  }, [storeCurrentSection, storeSectionsCompleted, storeTotalSections, storeTopicInfo]);

  // Scroll to bottom of messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Check if current section is the last section
  const isLastSection = useMemo(() => {
    if (!topicInfo?.sections || !Array.isArray(topicInfo.sections) || topicInfo.sections.length === 0) {
      return false;
    }
    return currentSection === topicInfo.sections[topicInfo.sections.length - 1]?.id;
  }, [topicInfo, currentSection]);

  // Load initial subject from query params
  useEffect(() => {
    const subjectParam = searchParams.get("subject");
    if (subjectParam) {
      setSubject(subjectParam);
    }

    // If we're starting a new session, increment the completed sessions
    if (!activeHistoryId) {
      incrementCompletedSessions();
    }

    // Set a reasonable page size based on device type (mobile vs desktop)
    const setOptimalPageSize = () => {
      const isMobile = window.innerWidth < 768;
      setMessagePageSize(isMobile ? 10 : 15);
    };

    // Call once on load
    setOptimalPageSize();

    // Add resize listener
    window.addEventListener('resize', setOptimalPageSize);
    return () => window.removeEventListener('resize', setOptimalPageSize);
  }, [searchParams, activeHistoryId]);

  // Load subjects from Firestore - only those assigned to the user
  useEffect(() => {
    const fetchSubjects = async () => {
      if (!user?.uid) return;

      try {
        // First get the user document to get assigned subjects
        const userDoc = await getDocs(query(collection(db, "users"), where("uid", "==", user.uid)));

        if (userDoc.empty) {
          console.error("User document not found");
          return;
        }

        const userData = userDoc.docs[0].data();
        const assignedSubjects = userData.subjects || [];

        if (assignedSubjects.length === 0) {
          console.log("User has no assigned subjects");
          return;
        }

        // First, get all subjects
        const subjectsRef = collection(db, "subjects");
        const allSubjectsSnapshot = await getDocs(subjectsRef);

        // Then filter the subjects based on either ID or name match
        const subjectsData = allSubjectsSnapshot.docs
          .filter(doc => {
            // Check if the subject is in the user's assigned subjects list
            // This handles both cases: where subjects field contains IDs OR names
            return assignedSubjects.includes(doc.id) || assignedSubjects.includes(doc.data().name);
          })
          .map(doc => ({
            id: doc.id,
            name: doc.data().name,
            ...doc.data()
          }));

        setSubjectsData(subjectsData);
        const subjectNames = subjectsData.map(subject => subject.name);
        setSubjects(subjectNames);

        if (subjectNames.length > 0 && !subject) {
          setSubject(subjectNames[0]);
        }
      } catch (error) {
        console.error("Error fetching subjects:", error);
      }
    };

    fetchSubjects();
  }, [user?.uid]);

  // Load chat sessions and migrate data from old structure
  useEffect(() => {
    if (!user?.uid) return;

    // Check if we need to migrate data from old structure
    const migrateMessagesToSubcollections = async () => {
      try {
        // First check if there are any messages in the old structure
        const oldMessagesRef = collection(db, "chat_messages");
        const oldMessagesQuery = query(oldMessagesRef, limit(1));
        const oldMessagesSnapshot = await getDocs(oldMessagesQuery);

        // If there are no messages in the old structure, no need to migrate
        if (oldMessagesSnapshot.empty) {
          console.log("No messages in old structure, skipping migration");
          return;
        }

        console.log("Found messages in old structure, starting migration...");

        // First, get all chat sessions for this user
        const sessionsRef = collection(db, "chat_sessions");
        const sessionsQuery = query(sessionsRef, where("studentId", "==", user.uid));
        const sessionsSnapshot = await getDocs(sessionsQuery);

        // For each session, migrate messages
        for (const sessionDoc of sessionsSnapshot.docs) {
          const sessionId = sessionDoc.id;

          // Check if there are already messages in the subcollection
          const subcollectionMessagesRef = collection(db, "chat_sessions", sessionId, "messages");
          const subcollectionMessagesSnapshot = await getDocs(query(subcollectionMessagesRef, limit(1)));

          // Only migrate if the subcollection is empty
          if (subcollectionMessagesSnapshot.empty) {
            // Get messages from the old structure
            const oldMessagesForSessionRef = query(oldMessagesRef, where("sessionId", "==", sessionId));
            const oldMessagesForSessionSnapshot = await getDocs(oldMessagesForSessionRef);

            // If there are messages to migrate
            if (!oldMessagesForSessionSnapshot.empty) {
              console.log(`Migrating ${oldMessagesForSessionSnapshot.size} messages for session ${sessionId}`);

              // Batch migrations in groups to avoid Firestore limits
              const batchSize = 200; // Firestore batch size limit is 500
              const messagesToMigrate = oldMessagesForSessionSnapshot.docs;

              for (let i = 0; i < messagesToMigrate.length; i += batchSize) {
                const batch = writeBatch(db);
                const chunk = messagesToMigrate.slice(i, i + batchSize);

                // Process each message in the chunk
                for (const messageDoc of chunk) {
                  const messageData = messageDoc.data();

                  // Create a new document in the subcollection
                  const newMessageRef = doc(subcollectionMessagesRef);
                  batch.set(newMessageRef, {
                    role: messageData.role,
                    content: messageData.content,
                    timestamp: messageData.timestamp,
                    metadata: messageData.metadata || {},
                    section: messageData.section || "section-1"
                  });

                  // Delete the old document
                  batch.delete(messageDoc.ref);
                }

                // Commit the batch
                await batch.commit();
                console.log(`Migrated batch ${i/batchSize + 1} for session ${sessionId}`);
              }

              console.log(`Migration completed for session ${sessionId}`);
            }
          }
        }

        console.log("Migration process complete");
      } catch (error) {
        console.error("Error during migration:", error);
      }
    };

    // Start migration in the background
    migrateMessagesToSubcollections();

    // Set up listener for chat sessions with pagination and filtering
    const loadChatSessions = (pageSize = 10) => {
      // Only load recent sessions to improve performance
      const chatSessionsRef = collection(db, "chat_sessions");
      const q = query(
        chatSessionsRef,
        where("studentId", "==", user.uid),
        orderBy("updatedAt", "desc"),
        limit(pageSize)
      );

      return onSnapshot(q, (snapshot) => {
        const sessions: ChatSession[] = [];
        snapshot.forEach((doc) => {
          sessions.push({ id: doc.id, ...doc.data() } as ChatSession);
        });
        setChatSessions(sessions);
      });
    };

    // Start with a smaller page size for faster initial load
    const unsubscribe = loadChatSessions(20);

    return () => unsubscribe();
  }, [user]);

  // Load topics when subject changes
  useEffect(() => {
    if (!subject || !user?.uid) return;

    const fetchTopics = async () => {
      try {
        // Find the subject ID from the name
        const subjectObj = subjectsData.find(s => s.name === subject);
        if (!subjectObj) return;

        const topicsRef = collection(db, "topics");
        const q = query(topicsRef, where("subjectId", "==", subjectObj.id));
        const querySnapshot = await getDocs(q);

        const topicsData = querySnapshot.docs.map(doc => ({
          id: doc.id,
          name: doc.data().name,
          ...doc.data()
        }));

        setTopics(topicsData);
      } catch (error) {
        console.error("Error fetching topics:", error);
      }
    };

    fetchTopics();
  }, [subject, subjectsData]);

  const handleSubjectChange = (newSubject: string) => {
    setSubject(newSubject);
    setTopic("all"); // Reset topic when subject changes
  };

  const handleTopicChange = (newTopic: string) => {
    // Validate topic ID before setting it
    if (newTopic && newTopic !== "all") {
      console.log(`Selected topic ID: ${newTopic}`);
      
      // Verify this topic exists in the topics list
      const existingTopic = topics.find(t => t.id === newTopic);
      if (!existingTopic) {
        console.warn(`Topic ID ${newTopic} not found in topics list, using 'all' instead`);
        setTopic("all");
        return;
      }
    }
    
    setTopic(newTopic);
  };

  const deleteChatHistory = async (sessionId: string) => {
    if (!user?.uid) return;

    try {
      setDeleteLoading(sessionId);

      // Delete all messages in subcollection rather than separate collection
      const messagesRef = collection(db, "chat_sessions", sessionId, "messages");
      const messagesSnapshot = await getDocs(messagesRef);

      const deletePromises = messagesSnapshot.docs.map(doc => deleteDoc(doc.ref));
      await Promise.all(deletePromises);

      // Then delete the chat session document itself
      const sessionRef = doc(db, "chat_sessions", sessionId);
      await deleteDoc(sessionRef);

      // If this was the active chat, clear messages and active history
      if (activeHistoryId === sessionId) {
        setMessages([]);
        setActiveHistoryId(null);
      }

      console.log("Chat history deleted successfully");
    } catch (error) {
      console.error("Error deleting chat history:", error);
    } finally {
      setDeleteLoading(null);
    }
  };

  const saveMessageToFirestore = async (userMessage: string, aiResponse: string) => {
    if (!user?.uid) return;

    const subjectObj = subjectsData.find((s: any) => s.name === subject);
    if (!subjectObj) return;

    // If we're continuing an existing chat
    if (activeHistoryId) {
      // Add messages to the existing chat session's messages subcollection
      await addDoc(collection(db, "chat_sessions", activeHistoryId, "messages"), { 
        role: "user", 
        content: userMessage,
        metadata: {},
        timestamp: Timestamp.now(),
        section: currentSection
      });
      await addDoc(collection(db, "chat_sessions", activeHistoryId, "messages"), { 
        role: "assistant", 
        content: aiResponse,
        metadata: {},
        timestamp: Timestamp.now(),
        section: currentSection
      });

      // Update the chat session document
      const sessionRef = doc(db, "chat_sessions", activeHistoryId);
      await updateDoc(sessionRef, {
        updatedAt: Timestamp.now()
      });
    } else {
      // Create a new chat session
      const title = userMessage.length > 30 ? 
        userMessage.substring(0, 30) + "..." : 
        userMessage;

      const newSession = {
        studentId: user.uid,
        subject: subjectObj.id,
        title: title,
        topic: topic === "all" ? null : topic,
        subjectName: subject,  // Store readable name for display
        topicName: topic === "all" ? null : topic,
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now()
      };

      const sessionRef = await addDoc(collection(db, "chat_sessions"), newSession);

      // Add messages to the new chat session's messages subcollection
      await addDoc(collection(db, "chat_sessions", sessionRef.id, "messages"), { 
        role: "user", 
        content: userMessage,
        metadata: {},
        timestamp: Timestamp.now(),
        section: currentSection
      });
      await addDoc(collection(db, "chat_sessions", sessionRef.id, "messages"), { 
        role: "assistant", 
        content: aiResponse,
        metadata: {},
        timestamp: Timestamp.now(),
        section: currentSection
      });

      // Set the active history to the new one
      setActiveHistoryId(sessionRef.id);
    }
  };

  const loadChatHistory = async (sessionId: string) => {
    try {
      setLoading(true);
      setMessages([]);
      setHasMoreMessages(true);
      setLastMessageTimestamp(null);
      
      // Use subcollection for messages with pagination and caching
      await loadChatMessages(sessionId);
      
      setActiveHistoryId(sessionId);
      
      // Find the matching session to set subject and topic
      const session = chatSessions.find(s => s.id === sessionId);
      if (session) {
        // Find the subject name from the ID
        const subjectObj = subjectsData.find(s => s.id === session.subject);
        if (subjectObj) {
          setSubject(subjectObj.name);
          if (session.topic) {
            setTopic(session.topic);
          } else {
            setTopic("all");
          }
        }
      }
    } catch (error) {
      console.error("Error loading chat history:", error);
    } finally {
      setLoading(false);
    }
  };
  
  // Add a dedicated function for loading messages with pagination
  const loadChatMessages = async (sessionId: string, loadMore = false) => {
    if (!sessionId) return;
    
    try {
      if (loadMore) {
        setLoadingMore(true);
      }
      
      let messagesQuery;
      const messagesRef = collection(db, "chat_sessions", sessionId, "messages");
      
      // If we're loading more and we have a last timestamp, start after that timestamp
      if (loadMore && lastMessageTimestamp) {
        messagesQuery = query(
          messagesRef,
          orderBy("timestamp", "desc"),
          startAfter(lastMessageTimestamp),
          limit(messagePageSize)
        );
      } else {
        // Initial load - get the most recent messages first
        messagesQuery = query(
          messagesRef,
          orderBy("timestamp", "desc"),
          limit(messagePageSize)
        );
      }
      
      const snapshot = await getDocs(messagesQuery);
      
      // Check if we have more messages to load
      setHasMoreMessages(snapshot.docs.length === messagePageSize);
      
      // Get the timestamp of the last message for pagination
      if (snapshot.docs.length > 0) {
        const lastDoc = snapshot.docs[snapshot.docs.length - 1];
        setLastMessageTimestamp(lastDoc.data().timestamp);
      }
      
      const loadedMessages: Message[] = [];
      snapshot.forEach((doc) => {
        const data = doc.data();
        loadedMessages.push({
          role: data.role,
          content: data.content,
          timestamp: data.timestamp?.toDate?.().toISOString(),
          section: data.section,
          metadata: data.metadata || {}
        });
      });
      
      // If loading more, append to existing messages. Otherwise, replace them.
      if (loadMore) {
        setMessages(prevMessages => [...prevMessages, ...loadedMessages.reverse()]);
      } else {
        setMessages(loadedMessages.reverse()); // Reverse for chronological order
      }
    } catch (error) {
      console.error("Error loading chat messages:", error);
    } finally {
      if (loadMore) {
        setLoadingMore(false);
      }
    }
  };

  const startNewChat = () => {
    storeClearChat();
    setActiveHistoryId(null);
  };

  // Handle action button clicks (recap, examples, quiz, continue)
  const handleActionClick = async (action: string) => {
    if (!subject) {
      console.error("Subject is required");
      return;
    }

    try {
      setLoading(true);

      // Find the subject ID from the name
      const subjectObj = subjectsData.find(s => s.name === subject);
      if (!subjectObj) {
        console.error("Subject not found");
        return;
      }

      // Use the store to perform the action
      await storePerformAction({
        subject: subjectObj.id,
        topic: topic === "all" ? "" : topic,
        action,
        userId: user?.uid,
        grade: selectedGrade === "none" ? undefined : selectedGrade,
        section: currentSection
      });
    } catch (error) {
      console.error("Error performing action:", error);
    } finally {
      setLoading(false);
    }
  };

  // Handle moving to the next section
  const handleNextSection = async () => {
    if (!topicInfo || !topicInfo.sections) return;

    // Find the subject ID from the name
    const subjectObj = subjectsData.find(s => s.name === subject);
    if (!subjectObj) {
      console.error("Subject not found");
      return;
    }

    // Use the store to navigate to the next section
    await storeNextSection({
      subject: subjectObj.id,
      topic: topic === "all" ? "" : topic,
      currentSection,
      userId: user?.uid,
      grade: selectedGrade === "none" ? undefined : selectedGrade
    });

    // Update local state with safety checks
    setCurrentSection(storeCurrentSection || currentSection || 'section-1');
    setSectionsCompleted(storeSectionsCompleted || 0);
  };

  const sendMessage = async (question: string) => {
    if (!subject) {
      console.error("Subject is required");
      return;
    }

    if (!question.trim()) {
      console.error("Question is required");
      return;
    }

    try {
      setLoading(true);

      // If the user has selected a grade level, get it from their profile
      if (user?.uid && selectedGrade === "none") {
        try {
          const userDoc = await getDocs(query(collection(db, "users"), where("uid", "==", user.uid)));

          if (!userDoc.empty) {
            const userData = userDoc.docs[0].data();
            if (userData.grade) {
              setSelectedGrade(userData.grade);
            }
          }
        } catch (error) {
          console.error("Error getting user grade:", error);
        }
      }

      // Find the subject ID from the name
      const subjectObj = subjectsData.find(s => s.name === subject);
      if (!subjectObj) {
        console.error("Subject not found");
        return;
      }

      // Increment learning streak when a new message is sent
      incrementLearningStreak();

      // Use the store to send the message
      await storeSendMessage({
        subject: subjectObj.id,
        topic: topic === "all" ? "" : topic,
        question,
        userId: user?.uid,
        grade: selectedGrade === "none" ? undefined : selectedGrade
      });

      // Update local state from store with fallbacks
      setTopicInfo(storeTopicInfo);
      setCurrentSection(storeCurrentSection || currentSection || 'section-1');
      setTotalSections(storeTotalSections || 5);
      setSectionsCompleted(storeSectionsCompleted || 0);

      // Save to Firestore if needed
      if (user?.uid) {
        // Get the last two messages (user question and AI response)
        const userMsg = storeMessages[storeMessages.length - 2];
        const aiMsg = storeMessages[storeMessages.length - 1];

        if (userMsg && aiMsg) {
          await saveMessageToFirestore(userMsg.content, aiMsg.content);
        }
      }
    } catch (error) {
      console.error("Error sending message:", error);
    } finally {
      setLoading(false);
      setInput("");
    }
  };

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (input.trim()) {
      sendMessage(input.trim());
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Sidebar */}
      <SideNavbar />

      {/* Main content area */}
      <div className="flex-1 ml-64">
        <main className="p-6">
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-gray-900">Chat with AI Tutor</h1>
            <p className="text-gray-600">Ask questions and get personalized help</p>
          </div>

          <div className="bg-white rounded-lg shadow overflow-hidden">
            <div className="flex rounded-lg overflow-hidden border shadow-sm" style={{ height: "calc(100vh - 240px)" }}>
              {/* Chat sessions sidebar */}
              <div className="w-64 bg-gray-900 text-white flex flex-col">
                <div className="p-4 border-b border-gray-700">
                  <div 
                    onClick={startNewChat}
                    className="flex items-center p-3 rounded-md bg-gray-800 hover:bg-gray-700 cursor-pointer"
                  >
                    <svg className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                    </svg>
                    <span>New chat</span>
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto">
                  <div className="p-2">
                    <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 px-2">Recent chats</h3>
                    {/* Add chat search filter */}
                    <div className="mb-3 px-2">
                      <input
                        type="text"
                        placeholder="Search chats..."
                        className="w-full py-1 px-2 text-sm bg-gray-800 text-white placeholder-gray-500 rounded border border-gray-700 focus:outline-none focus:border-blue-500"
                        value={sessionFilter}
                        onChange={(e) => setSessionFilter(e.target.value)}
                      />
                    </div>
                    {chatSessions.length === 0 ? (
                      <div className="px-2 py-3 text-sm text-gray-400">No chat history yet</div>
                    ) : (
                      <div className="space-y-1">
                        {chatSessions
                          .filter(session => {
                            // Filter sessions based on search term
                            if (!sessionFilter) return true;
                            const searchLower = sessionFilter.toLowerCase();
                            return (
                              (session.title || '').toLowerCase().includes(searchLower) ||
                              (session.subjectName || '').toLowerCase().includes(searchLower) ||
                              (session.topicName || '').toLowerCase().includes(searchLower)
                            );
                          })
                          .map((session) => (
                          <div 
                            key={session.id} 
                            className={`px-2 py-2 text-sm rounded-md cursor-pointer transition-colors ${activeHistoryId === session.id ? 'bg-gray-700 text-white' : 'text-gray-300 hover:bg-gray-800'}`}
                          >
                            <div className="flex items-center justify-between">
                              <div 
                                className="flex-1 truncate" 
                                onClick={() => loadChatHistory(session.id)}
                              >
                                <div className="flex items-center">
                                  <svg className="h-4 w-4 mr-2 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                                  </svg>
                                  <div className="truncate">
                                    {session.title || 'New Chat'}
                                    <div className="text-xs text-gray-400">
                                      {session.subjectName || 'Unknown Subject'}
                                      {session.topicName && (
                                        <span> - {session.topicName}</span>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              </div>
                              <button 
                                onClick={(e) => {
                                  e.stopPropagation();
                                  deleteChatHistory(session.id);
                                }}
                                className="p-1 text-gray-400 hover:text-red-400 rounded-full hover:bg-gray-700 focus:outline-none"
                                disabled={deleteLoading === session.id}
                                title="Delete chat"
                              >
                                {deleteLoading === session.id ? (
                                  <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                  </svg>
                                ) : (
                                  <Trash2 size={16} />
                                )}
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Main chat area */}
              <div className="flex-1 flex flex-col">
                {/* Topic Selection */}
                <div className="bg-white border-b p-4 flex items-center space-x-4">
                  <div className="w-full max-w-xs">
                    <div className="mb-1">
                      <label htmlFor="subject-select" className="text-sm font-medium text-gray-700">Subject</label>
                    </div>
                    <Select value={subject} onValueChange={handleSubjectChange} id="subject-select" aria-label="Select a subject">
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Select a subject" />
                      </SelectTrigger>
                      <SelectContent>
                        {subjects.map((subj) => (
                          <SelectItem key={subj} value={subj}>
                            {subj}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="w-full max-w-xs">
                    <div className="mb-1">
                      <label htmlFor="topic-select" className="text-sm font-medium text-gray-700">Topic</label>
                    </div>
                    <Select value={topic} onValueChange={handleTopicChange} id="topic-select" aria-label="Select a topic">
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Select a topic" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Topics</SelectItem>
                        {topics.map((t) => (
                          <SelectItem key={t.id} value={t.id}>
                            {t.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="w-full max-w-xs">
                    <div className="mb-1">
                      <label htmlFor="grade-select" className="text-sm font-medium text-gray-700">Difficulty Level</label>
                    </div>
                    <Select value={selectedGrade} onValueChange={setSelectedGrade} id="grade-select" aria-label="Select difficulty level">
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Select difficulty level" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">None</SelectItem>
                        <SelectItem value="elementary">Elementary</SelectItem>
                        <SelectItem value="middle">Middle School</SelectItem>
                        <SelectItem value="high">High School</SelectItem>
                        <SelectItem value="college">College</SelectItem>
                        <SelectItem value="advanced">Advanced</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Progress indicator */}
                  {topic !== "all" && totalSections > 0 && (
                    <div className="flex items-center ml-auto mr-4">
                      <div className="mr-3 text-sm">
                        <span className="font-medium">{sectionsCompleted}</span>
                        <span className="text-gray-500">/{totalSections}</span>
                      </div>
                      <div className="w-24 bg-gray-200 rounded-full h-2.5">
                        <div 
                          className="bg-blue-600 h-2.5 rounded-full" 
                          style={{ width: `${(sectionsCompleted / totalSections) * 100}%` }}
                        ></div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Section progress bar */}
                {topic !== "all" && topicInfo && topicInfo.sections && (
                  <div className="bg-gray-50 p-4 flex items-center space-x-4 border-b">
                    <div className="flex-1">
                      <div className="flex justify-between mb-1">
                        <span className="text-sm font-medium text-gray-700">
                          {/* Find current section by ID with fallback mechanism */}
                          {topicInfo.sections.find((s: any) => s.id === currentSection)?.title || 
                           `Section ${currentSection?.replace(/section-/i, '') || '1'}`}
                        </span>
                        <span className="text-sm text-gray-500">{sectionsCompleted}/{totalSections} sections</span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div 
                          className="bg-blue-600 h-2 rounded-full" 
                          style={{ width: `${Math.max(0, Math.min(100, (sectionsCompleted / Math.max(1, totalSections)) * 100))}%` }}
                        ></div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Messages */}
                <div className="flex-1 overflow-y-auto p-6 bg-white" style={{ height: topic !== "all" && topicInfo ? "calc(100vh - 400px)" : "calc(100vh - 360px)" }}>
                  {messages.length === 0 ? (
                    <div className="h-full flex items-center justify-center">
                      {loading ? (
                        <div className="flex flex-col items-center">
                          <svg className="animate-spin h-10 w-10 text-gray-400 mb-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                          </svg>
                          <p className="text-gray-500">Loading...</p>
                        </div>
                      ) : (
                        <div className="text-center max-w-md">
                          <h2 className="text-2xl font-bold text-gray-700 mb-2">Welcome to AI Tutor</h2>
                          <p className="text-gray-500 mb-6">Ask any question about your subject to get started!</p>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-6">
                      {/* Load more button at the top if there are more messages */}
                      {hasMoreMessages && (
                        <div className="flex justify-center mb-4">
                          <Button
                            onClick={() => activeHistoryId && loadChatMessages(activeHistoryId, true)}
                            variant="outline"
                            disabled={loadingMore}
                            className="text-sm"
                          >
                            {loadingMore ? (
                              <>
                                <svg className="animate-spin -ml-1 mr-2 h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                </svg>
                                Loading...
                              </>
                            ) : (
                              "Load earlier messages"
                            )}
                          </Button>
                        </div>
                      )}
                      
                      {messages.map((msg, index) => (
                        <div
                          key={index}
                          className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                        >
                          <div className={`max-w-3xl p-4 rounded-lg ${msg.role === "user" ? "bg-blue-100 text-gray-800" : "bg-gray-100 text-gray-800"}`}>
                            <div className="font-medium mb-1">
                              {msg.role === "user" ? "You" : "AI Tutor"}
                            </div>
                            <div className="whitespace-pre-wrap">{msg.content}</div>

                            {/* Interactive learning buttons */}
                            {msg.role === "assistant" && msg.content.includes("Let's go") && (
                              <div className="mt-4 flex flex-wrap gap-2">
                                <Button 
                                  onClick={() => handleActionClick("start")}
                                  variant="outline"
                                  className="bg-indigo-50 text-indigo-600 hover:bg-indigo-100"
                                >
                                  Let's go
                                </Button>
                              </div>
                            )}

                              {/* Only show learning action buttons for non-intro assistant messages */}
                            {msg.role === "assistant" && 
                             index > 0 && 
                             !msg.content.includes("Let's go") && 
                             topic !== "all" && (
                              <TutorLearningControls 
                                onActionClick={handleActionClick}
                                onNextSection={handleNextSection}
                                currentSection={currentSection}
                                sectionsCompleted={sectionsCompleted}
                                totalSections={totalSections}
                                topicInfo={topicInfo}
                                isLastSection={isLastSection}
                                sectionProgress={sectionProgress}
                                skillLevel={skillLevel}
                                onToggleAdaptive={toggleAdaptiveLearning}
                                adaptiveLearning={adaptiveLearning}
                                onSetSkillLevel={setSkillLevel}
                                // Pass learning analytics data
                                learningStreak={learningStreak}
                                quizScores={quizScores}
                                sessionDuration={sessionDuration}
                                lastLearningDate={lastLearningDate}
                                quizAverage={quizAverage}
                              />
                            )}
                          </div>
                        </div>
                      ))}
                      <div ref={messagesEndRef} />
                    </div>
                  )}
                </div>

                {/* Input area */}
                <div className="p-4 bg-white border-t">
                  <form onSubmit={handleSendMessage} className="flex items-end">
                    <div className="flex-1 relative">
                      <Textarea
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        placeholder="Ask a question... (Press Enter to send)"
                        disabled={loading}
                        className="w-full border rounded-lg py-3 px-4 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 min-h-[60px] max-h-[200px]"
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && !e.shiftKey) {
                            e.preventDefault();
                            handleSendMessage(e);
                          }
                        }}
                      />
                      {(loading || storeLoading) && (
                        <div className="absolute right-3 bottom-3">
                          <svg className="animate-spin h-5 w-5 text-gray-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                          </svg>
                        </div>
                      )}
                    </div>
                  </form>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default Chat;