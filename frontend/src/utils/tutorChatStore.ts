import { create } from 'zustand';
import brain from 'brain';
import { AppApisChatTutor2ChatRequest, ChatMessage } from 'types';
import { API_URL } from 'app';

// Define get_topic with fallback to avoid "not a function" errors
const getTopicInfo = async (topicIdOrName: string) => {
  try {
    // Basic validation - early return for obvious invalid cases
    if (!topicIdOrName || topicIdOrName === 'all' || topicIdOrName === 'undefined' || topicIdOrName === 'null') {
      console.warn(`Invalid topic identifier: ${topicIdOrName}`);
      return createFallbackTopic(topicIdOrName);
    }
    
    // Verify brain and get_topic exist
    if (!brain || typeof brain.get_topic !== 'function') {
      console.error('brain.get_topic is not available', { brain, getTopicFn: brain?.get_topic });
      return createFallbackTopic(topicIdOrName);
    }
    
    console.log(`Fetching topic with ID: ${topicIdOrName}`);
    
    // Make the API call with the correct parameter name
    const response = await brain.get_topic({ topicId: topicIdOrName });
    
    // Handle HTTP errors (like 404)
    if (!response.ok) {
      if (response.status === 404) {
        console.log(`Topic '${topicIdOrName}' not found - generating default structure`);
        return createFallbackTopic(topicIdOrName);
      }
      console.error(`Error fetching topic: ${response.status} ${response.statusText}`);
      return createFallbackTopic(topicIdOrName, 'Error loading topic details');
    }
    
    // Parse the JSON response
    const topicData = await response.json();
    console.log(`Successfully loaded topic: ${topicData.name}`);
    
    // Ensure sections exist
    if (!topicData.sections || !Array.isArray(topicData.sections) || topicData.sections.length === 0) {
      console.log(`Topic ${topicIdOrName} has no sections, adding default sections`);
      topicData.sections = generateDefaultSections(topicIdOrName, topicData.name || `Topic ${topicIdOrName}`);
    } else {
      // Log found sections for debugging
      console.log(`Found ${topicData.sections.length} sections for topic ${topicIdOrName}:`, 
                  topicData.sections.map(s => ({ id: s.id, title: s.title })));
    }
    
    return topicData;
  } catch (error) {
    console.error('Error fetching topic:', error);
    return createFallbackTopic(topicIdOrName, 'Error loading topic');
  }
};

// Helper function to create a fallback topic structure
function createFallbackTopic(idOrName: string, description = 'A general topic') {
  // Clean up the display name
  const displayName = idOrName === 'all' || !idOrName ? 'General Topics' : `Topic ${idOrName}`;
  
  return {
    id: idOrName || 'fallback',
    name: displayName,
    description,
    sections: generateDefaultSections(idOrName || 'fallback', displayName),
    subjectId: ''
  };
}

// Function to load sections when a topic is chosen
const loadSectionsForTopic = async (topicId: string, set: any) => {
  console.log(`loadSectionsForTopic called with ID: ${topicId}`);
  // Validate topic ID before proceeding
  if (!topicId || topicId === "all" || topicId === "undefined" || topicId === "null") {
    console.log(`Invalid topic ID: ${topicId}, skipping section load`);
    set({
      sections: [],
      currentSection: null,
    });
    return;
  }
  
  // Check if the topic ID exists in the store cache
  try {
    console.log(`Attempting to fetch sections for topic ${topicId}`);
    console.log(`Loading sections for topic ID: ${topicId}`);
    const topicData = await getTopicInfo(topicId);
    
    // topicData will always be returned by getTopicInfo (never null)
    // Make sure sections exist and are in the right format
    if (topicData.sections && Array.isArray(topicData.sections)) {
      // Set the sections in state
      console.log(`Found ${topicData.sections.length} sections for topic ${topicId}`);
      set({
        sections: topicData.sections,
        // Set current section to the first one if available
        currentSection: topicData.sections.length > 0 ? topicData.sections[0].id : null,
        error: null
      });
    } else {
      console.warn(`Topic ${topicId} has invalid section format - using defaults`);
      // Generate default sections using the helper function
      const defaultSections = generateDefaultSections(topicId, topicData.name || `Topic ${topicId}`);
      set({
        sections: defaultSections,
        currentSection: defaultSections.length > 0 ? defaultSections[0].id : null,
        error: null
      });
    }
  } catch (error) {
    console.error(`Error loading sections for topic ${topicId}:`, error);
    // Even on error, we'll use default sections instead of showing an error
    const defaultSections = generateDefaultSections(topicId, `Topic ${topicId}`);
    set({
      sections: defaultSections,
      currentSection: defaultSections.length > 0 ? defaultSections[0].id : null,
      error: null // Don't show error to user, just use defaults
    });
  }
};

// Helper function to generate default sections for a topic
function generateDefaultSections(topicId: string, topicName: string) {
  return [
    {
      id: 'section-1',
      title: `Introduction to ${topicName}`,
      content: `Basic concepts and fundamentals of ${topicName}`,
      topicId: topicId
    },
    {
      id: 'section-2',
      title: `Key Concepts in ${topicName}`,
      content: `Core principles and important ideas in ${topicName}`,
      topicId: topicId
    },
    {
      id: 'section-3',
      title: `Applications of ${topicName}`,
      content: `Real-world applications and examples of ${topicName}`,
      topicId: topicId
    },
    {
      id: 'section-4',
      title: `Advanced Topics in ${topicName}`,
      content: `Deeper exploration of complex aspects of ${topicName}`,
      topicId: topicId
    },
    {
      id: 'section-5',
      title: `Review and Practice`,
      content: `Review of key points and practice problems for ${topicName}`,
      topicId: topicId
    }
  ];
}

// Helper function to find matching closing brace in JSON
function findMatchingClosingBrace(text: string): number {
  let openBraces = 0;
  let inString = false;
  
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    
    // Handle escaped characters in strings
    if (inString && char === '\\') {
      i++; // Skip the next character
      continue;
    }
    
    if (char === '"') {
      inString = !inString;
    } else if (!inString) {
      if (char === '{') {
        openBraces++;
      } else if (char === '}') {
        openBraces--;
        if (openBraces === 0) {
          return i;
        }
      }
    }
  }
  
  return -1; // No matching closing brace found
}

// Temporary function to directly stream from the new endpoint until Brain client is regenerated
async function* streamFromTutor2Api(request: AppApisChatTutor2ChatRequest) {
  const response = await fetch(`${API_URL}/chat-tutor2/v2`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(request),
    credentials: 'include',
  });

  if (!response.ok) {
    throw new Error(`API error: ${response.status}`);
  }

  if (!response.body) {
    throw new Error('Response body is null');
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    yield decoder.decode(value);
  }
}
import { collection, query, where, getDocs, orderBy, Timestamp, addDoc, doc, updateDoc } from 'firebase/firestore';
import { db } from './firebase';

interface TutorChatState {
  // Chat state
  messages: ChatMessage[];
  isLoading: boolean;
  error: string | null;
  currentSection: string;
  sectionsCompleted: number;
  totalSections: number;
  topicInfo: any | null;
  // Adaptive learning data
  adaptiveLearning: boolean;
  skillLevel: string;
  learningPath: any | null;
  sectionProgress: any | null;
  upcomingSections: any[];
  suggestedActions: any[];
  completionPercentage: number;
  // Learning analytics data
  learningStreak: number;
  lastLearningDate: string | null;
  sessionStartTime: number;
  quizScores: number[];
  quizAverage: number;
  sessionDuration: number;
  sessionsCompleted: number;
  // Metadata fields
  currentMetadata: any | null;
  // Cache for API responses
  recommendedTopicsCache?: {
    userId: string;
    subjectId: string;
    data: any;
    timestamp: number;
  };
  
  // Chat actions
  sendMessage: (params: {
    subject: string;
    topic: string;
    question: string;
    userId?: string;
    grade?: string;
  }) => Promise<void>;
  
  performAction: (params: {
    subject: string;
    topic: string;
    action: string;
    userId?: string;
    grade?: string;
    section?: string;
  }) => Promise<void>;
  
  startSection: (params: {
    subject: string;
    topic: string;
    section: string;
    userId?: string;
    grade?: string;
  }) => Promise<void>;

  nextSection: (params: {
    subject: string;
    topic: string;
    currentSection: string;
    userId?: string;
    grade?: string;
  }) => Promise<void>;
  
  // Chat helpers
  clearChat: () => void;
  setTopicInfo: (topicInfo: any) => void;
  setSections: (currentSection: string, sectionsCompleted: number, totalSections: number) => void;
  
  // Learning analytics methods
  incrementLearningStreak: () => void;
  recordQuizScore: (score: number) => void;
  updateSessionDuration: (minutes: number) => void;
  incrementCompletedSessions: () => void;
  getQuizAverage: () => number;
  
  // Adaptive learning controls
  toggleAdaptiveLearning: () => void;
  setSkillLevel: (level: string) => void;
}

  // Helper to extract enhanced metadata from AI responses
function extractMetadataFromResponse(text: string): any | null {
  try {
    // Look for JSON-formatted metadata in the response
    const jsonRegex = /\{[\s\S]*?\}/;
    const match = text.match(jsonRegex);
    
    if (match && match[0]) {
      // Try to parse the JSON
      const metadata = JSON.parse(match[0]);
      
      // Add additional processing for specific metadata elements
      if (metadata.section_progress && typeof metadata.section_progress === 'string') {
        try {
          metadata.section_progress = JSON.parse(metadata.section_progress);
        } catch (e) {
          // If parsing fails, keep as string
        }
      }
      
      // Process learning_path if it exists
      if (metadata.learning_path && typeof metadata.learning_path === 'string') {
        try {
          metadata.learning_path = JSON.parse(metadata.learning_path);
        } catch (e) {
          // If parsing fails, keep as string
        }
      }
      
      return metadata;
    }
  } catch (e) {
    console.error('Error extracting metadata from response:', e);
  }
  
  return null;
}

// Helper to persist learning data
function saveLearningProgress(userId: string, topicId: string, data: any) {
  if (!userId || !topicId) return;
  
  try {
    // Store in local storage as a backup
    localStorage.setItem(`learning-progress-${userId}-${topicId}`, JSON.stringify(data));
    
    // Store in Firestore for persistence across devices
    const saveToFirestore = async () => {
      try {
        // Check if progress doc exists
        const progressRef = collection(db, "tutor_topic_progress");
        const q = query(
          progressRef,
          where("userId", "==", userId),
          where("topicId", "==", topicId)
        );
        
        const snapshot = await getDocs(q);
        
        const progressData = {
          ...data,
          userId,
          topicId,
          updatedAt: Timestamp.now()
        };
        
        if (snapshot.empty) {
          // Create new progress doc
          await addDoc(progressRef, progressData);
        } else {
          // Update existing doc
          const docRef = doc(db, "tutor_topic_progress", snapshot.docs[0].id);
          await updateDoc(docRef, progressData);
        }
      } catch (e) {
        console.error('Error saving to Firestore:', e);
      }
    };
    
    // Call the async function
    saveToFirestore();
  } catch (e) {
    console.error('Error saving learning progress:', e);
  }
}

// Helper to load learning progress
function loadLearningProgress(userId: string, topicId: string): any {
  if (!userId || !topicId) return null;
  
  try {
    const data = localStorage.getItem(`learning-progress-${userId}-${topicId}`);
    return data ? JSON.parse(data) : null;
  } catch (e) {
    console.error('Error loading learning progress:', e);
    return null;
  }
}

// Helper to calculate quiz average from scores
const calculateQuizAverage = (scores: number[]): number => {
  if (!scores || scores.length === 0) return 0;
  return scores.reduce((sum, score) => sum + score, 0) / scores.length;
};

// Helper to update learning streak
const updateLearningStreak = (lastDate: string | null): { streak: number, lastDate: string } => {
  const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
  const result = { streak: 1, lastDate: today };
  
  if (!lastDate) return result;
  
  const lastLearningDate = new Date(lastDate);
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  
  // Check if last learning was yesterday (or today)
  const isYesterdayOrToday = 
    lastLearningDate.toISOString().split('T')[0] === yesterday.toISOString().split('T')[0] ||
    lastLearningDate.toISOString().split('T')[0] === today;
  
  if (isYesterdayOrToday) {
    // Increment streak only if it's a new day
    if (lastLearningDate.toISOString().split('T')[0] !== today) {
      result.streak = 2; // At least 2 days in a row
    }
  }
  
  return result;
};

// Function to validate a topic ID
const isValidTopicId = (topicId: string | null | undefined): boolean => {
  if (!topicId) return false;
  if (topicId === "all" || topicId === "undefined" || topicId === "null") return false;
  // Basic validation for Firestore document IDs - alphanumeric with some special chars
  return /^[a-zA-Z0-9_.-]+$/.test(topicId);
};

export const useTutorChatStore = create<TutorChatState>((set, get) => ({
  messages: [],
  isLoading: false,
  error: null,
  currentSection: 'section-1',
  sectionsCompleted: 0,
  totalSections: 5,
  topicInfo: null,
  adaptiveLearning: true,
  skillLevel: 'intermediate',
  learningPath: null,
  sectionProgress: null,
  upcomingSections: [],
  suggestedActions: [],
  completionPercentage: 0,
  // Learning analytics initial values
  learningStreak: 0,
  lastLearningDate: null,
  sessionStartTime: Date.now(),
  quizScores: [],
  quizAverage: 0,
  sessionDuration: 0,
  sessionsCompleted: 0,
  // Current metadata
  currentMetadata: null,
  
  sendMessage: async ({ subject, topic, question, userId, grade }) => {
    // Validate topic ID before proceeding
    if (topic !== "all" && !isValidTopicId(topic)) {
      console.error(`Invalid topic ID in sendMessage: ${topic}, defaulting to 'all'`);
      topic = "all"; // Default to all topics if ID is invalid
    }
    // Update session duration whenever a message is sent
    const sessionStartTime = get().sessionStartTime;
    const sessionDuration = Math.round((Date.now() - sessionStartTime) / 60000); // Convert to minutes
    set({ sessionDuration });
    try {
      // Add user message to the chat
      const userMessage: ChatMessage = {
        role: 'user',
        content: question
      };
      
      set(state => ({
        messages: [...state.messages, userMessage],
        isLoading: true,
        error: null
      }));
      
      // Create a temporary message for the assistant that will be updated as the stream comes in
      const tempAssistantMessage: ChatMessage = {
        role: 'assistant',
        content: "",
        section: get().currentSection
      };
      
      set(state => ({
        messages: [...state.messages, tempAssistantMessage]
      }));
      
      // Log the topic being used
      console.log(`Sending message with topic: ${topic}`);
      
      // Prepare request for API
      const request: AppApisChatTutor2ChatRequest = {
        subject,
        topic: topic === "all" ? "" : topic,
        question,
        userId,
        section: get().currentSection,
        grade: grade === "none" ? undefined : grade,
        skill_level: get().skillLevel,
        adaptive: get().adaptiveLearning
      };
      
      let responseText = "";
      let metadataJson = "";
      let metadataComplete = false;
      
      // Handle streaming response
      try {
        for await (const chunk of streamFromTutor2Api(request)) {
          // Check if this contains metadata (starts with {)
          if (!metadataComplete && chunk.trim().startsWith('{')) {
            metadataJson += chunk;
            // Check if we've received a complete JSON object
            try {
              const endBraceIndex = findMatchingClosingBrace(metadataJson);
              if (endBraceIndex > 0) {
                const jsonStr = metadataJson.substring(0, endBraceIndex + 1);
                const metadata = JSON.parse(jsonStr);
                metadataComplete = true;
                
                // Store the current metadata for reference
                set({ currentMetadata: metadata });
                
                // Extract learning metadata
                if (metadata.learning_path) {
                  set({ 
                    learningPath: metadata.learning_path,
                    suggestedActions: metadata.learning_path.suggested_actions || [],
                    upcomingSections: metadata.learning_path.upcoming_sections || []
                  });
                  
                  if (metadata.learning_path.section_progress) {
                    set({ 
                      sectionProgress: metadata.learning_path.section_progress,
                      completionPercentage: metadata.learning_path.section_progress.completion_percentage || 0
                    });
                    
                    // Update streak if significant progress was made
                    if (metadata.learning_path.section_progress.completion_percentage > 50) {
                      get().incrementLearningStreak();
                    }
                  }
                }
                
                if (metadata.current_section) {
                  set({ currentSection: metadata.current_section });
                }
                
                if (metadata.sections_completed !== undefined) {
                  set({ sectionsCompleted: metadata.sections_completed });
                  
                  // If we've completed at least one section, update the learning streak
                  if (metadata.sections_completed > 0) {
                    const { lastLearningDate } = get();
                    const { streak, lastDate } = updateLearningStreak(lastLearningDate);
                    set(state => ({
                      learningStreak: Math.max(state.learningStreak, streak),
                      lastLearningDate: lastDate
                    }));
                  }
                }
                
                if (metadata.assessment_summary) {
                  // Update skill level if provided by AI
                  if (metadata.assessment_summary.skill_level) {
                    set({ skillLevel: metadata.assessment_summary.skill_level });
                  }
                  
                  // Record quiz scores if available
                  if (metadata.assessment_summary.score !== undefined) {
                    get().recordQuizScore(metadata.assessment_summary.score);
                  }
                }
                
                // Save learning progress if we have a userId and topic
                if (userId && topic !== "all") {
                  saveLearningProgress(userId, topic, {
                    learningStreak: get().learningStreak,
                    lastLearningDate: new Date().toISOString(),
                    completionPercentage: get().completionPercentage,
                    sectionsCompleted: get().sectionsCompleted,
                    currentSection: get().currentSection,
                    skillLevel: get().skillLevel,
                    quizScores: get().quizScores
                  });
                }
                
                // Try to load existing learning progress
                if (userId && topic !== "all" && !get().learningStreak) {
                  const savedProgress = loadLearningProgress(userId, topic);
                  if (savedProgress) {
                    // Only update fields that aren't already set
                    set(state => ({
                      learningStreak: savedProgress.learningStreak || state.learningStreak,
                      lastLearningDate: savedProgress.lastLearningDate || state.lastLearningDate,
                      quizScores: savedProgress.quizScores || state.quizScores
                    }));
                  }
                }
                
                // Continue with the actual message content (after the JSON)
                responseText = chunk.substring(endBraceIndex + 1);
              }
            } catch (e) {
              // Not valid JSON yet, continue collecting
              // If we've collected too much without finding valid JSON, assume it's not metadata
              if (metadataJson.length > 1000) {
                metadataComplete = true;
                responseText = metadataJson + chunk;
              }
            }
          } else {
            // Regular content
            responseText += chunk;
          }
          
          // Update the message in the UI
          set((state) => {
            const updatedMessages = [...state.messages];
            updatedMessages[updatedMessages.length - 1] = {
              role: 'assistant',
              content: responseText,
              section: state.currentSection
            };
            return { messages: updatedMessages };
          });
        }
        
        // Only attempt to get topic info if we're in a specific topic
        if (topic !== "all") {
          // Load sections for the topic using our robust helper
          await loadSectionsForTopic(topic, set);
          
          // Update additional topic info
          try {
            const topicData = await getTopicInfo(topic);
    // Only add to history if we got a real section (not fallback)
    const isRealTopic = topicData.id === topic && topicData.name !== `Topic ${topic}`;
            set({ 
              topicInfo: topicData,
              totalSections: topicData.sections?.length || 5
            });
          } catch (error) {
            console.error("Error updating topic info:", error);
          }
        }
      } catch (error) {
        console.error("Error with streaming response:", error);
        set((state) => {
          const updatedMessages = [...state.messages];
          updatedMessages[updatedMessages.length - 1] = {
            role: 'assistant',
            content: "Sorry, there was an error processing your request. Please try again.",
          };
          return { 
            messages: updatedMessages,
            isLoading: false,
            error: error instanceof Error ? error.message : 'Unknown error'
          };
        });
      } finally {
        set({ isLoading: false });
      }
    } catch (error) {
      console.error('Error sending message:', error);
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : 'Failed to send message'
      });
    }
  },
  
  performAction: async ({ subject, topic, action, userId, grade, section }) => {
    try {
      set({ isLoading: true, error: null });
      
      // Create a temporary message for the action response
      let actionMessage = "";
      switch (action) {
        case "recap": actionMessage = "Getting a recap..."; break;
        case "examples": actionMessage = "Finding examples..."; break;
        case "quiz": actionMessage = "Creating a quiz question..."; break;
        case "continue": actionMessage = "Continuing the explanation..."; break;
        case "start": actionMessage = "Starting the lesson..."; break;
        default: actionMessage = "Processing...";
      }
      
      // Add a temporary message
      set(state => ({
        messages: [...state.messages, { role: 'assistant', content: actionMessage }]
      }));
      
      // Prepare request with action
      const request: AppApisChatTutor2ChatRequest = {
        subject,
        topic: topic === "all" ? "" : topic,
        userId,
        section: section || get().currentSection,
        grade: grade === "none" ? undefined : grade,
        skill_level: get().skillLevel,
        adaptive: get().adaptiveLearning,
        action,
      };
      
      let responseText = "";
      let metadataJson = "";
      let metadataComplete = false;
      
      // Handle streaming response
      try {
        for await (const chunk of streamFromTutor2Api(request)) {
          // Check if this contains metadata (starts with {)
          if (!metadataComplete && chunk.trim().startsWith('{')) {
            metadataJson += chunk;
            // Check if we've received a complete JSON object
            try {
              const endBraceIndex = findMatchingClosingBrace(metadataJson);
              if (endBraceIndex > 0) {
                const jsonStr = metadataJson.substring(0, endBraceIndex + 1);
                const metadata = JSON.parse(jsonStr);
                metadataComplete = true;
                
                // Extract learning metadata
                if (metadata.learning_path) {
                  set({ 
                    learningPath: metadata.learning_path,
                    suggestedActions: metadata.learning_path.suggested_actions || [],
                    upcomingSections: metadata.learning_path.upcoming_sections || []
                  });
                  
                  if (metadata.learning_path.section_progress) {
                    set({ 
                      sectionProgress: metadata.learning_path.section_progress,
                      completionPercentage: metadata.learning_path.section_progress.completion_percentage || 0
                    });
                  }
                  
                  // Update learning streak if there's activity
                  const { lastLearningDate } = get();
                  const { streak, lastDate } = updateLearningStreak(lastLearningDate);
                  set(state => ({
                    learningStreak: Math.max(state.learningStreak, streak),
                    lastLearningDate: lastDate
                  }));
                }
                
                if (metadata.current_section) {
                  set({ currentSection: metadata.current_section });
                }
                
                if (metadata.sections_completed !== undefined) {
                  set({ sectionsCompleted: metadata.sections_completed });
                }
                
                if (metadata.assessment_summary) {
                  // Update skill level if provided by AI
                  if (metadata.assessment_summary.skill_level) {
                    set({ skillLevel: metadata.assessment_summary.skill_level });
                  }
                  
                  // Update quiz scores if there's a score in the assessment
                  if (metadata.assessment_summary.score !== undefined) {
                    const score = metadata.assessment_summary.score;
                    set(state => {
                      const newScores = [...state.quizScores, score];
                      return {
                        quizScores: newScores,
                        quizAverage: calculateQuizAverage(newScores)
                      };
                    });
                  }
                }
                
                // Continue with the actual message content (after the JSON)
                responseText = chunk.substring(endBraceIndex + 1);
              }
            } catch (e) {
              // Not valid JSON yet, continue collecting
              // If we've collected too much without finding valid JSON, assume it's not metadata
              if (metadataJson.length > 1000) {
                metadataComplete = true;
                responseText = metadataJson + chunk;
              }
            }
          } else {
            // Regular content
            responseText += chunk;
          }
          
          // Update the message in the UI
          set(state => {
            const updatedMessages = [...state.messages];
            updatedMessages[updatedMessages.length - 1] = {
              role: 'assistant',
              content: responseText,
              section: section || state.currentSection,
              metadata: { action }
            };
            return { messages: updatedMessages };
          });
        }
      } catch (error) {
        console.error("Error with streaming response:", error);
        set(state => {
          const updatedMessages = [...state.messages];
          updatedMessages[updatedMessages.length - 1] = {
            role: 'assistant',
            content: "Sorry, there was an error processing your request. Please try again.",
          };
          return { 
            messages: updatedMessages,
            isLoading: false,
            error: error instanceof Error ? error.message : 'Unknown error'
          };
        });
      } finally {
        set({ isLoading: false });
      }
    } catch (error) {
      console.error('Error performing action:', error);
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : 'Failed to perform action'
      });
    }
  },
  
  startSection: async ({ subject, topic, section, userId, grade }) => {
    // Validate topic ID before proceeding
    if (topic !== "all" && !isValidTopicId(topic)) {
      console.error(`Invalid topic ID in startSection: ${topic}, defaulting to 'all'`);
      topic = "all"; // Default to all topics if ID is invalid
    }
    // Set the current section
    set({ currentSection: section });
    
    // Use the performAction function to start the section
    await get().performAction({
      subject,
      topic,
      action: "start",
      userId,
      grade,
      section
    });
    
    // Only attempt to get topic info if we're in a specific topic
    if (topic !== "all") {
      // Load sections for the topic using our robust helper
      await loadSectionsForTopic(topic, set);
      
      // If we have a topic object from the loadSectionsForTopic function, update topicInfo
      try {
        const topicData = await getTopicInfo(topic);
        if (topicData) {
          set({ 
            topicInfo: topicData,
            totalSections: topicData.sections?.length || 5
          });
        }
      } catch (error) {
        console.error("Error updating topic info:", error);
      }
    }
  },
  
  nextSection: async ({ subject, topic, currentSection, userId, grade }) => {
    const { topicInfo } = get();
    if (!topicInfo || !topicInfo.sections) return;
    
    // Get the index of the current section
    const currentSectionIndex = topicInfo.sections.findIndex((s: any) => s.id === currentSection);
    
    // If we're not at the last section, move to the next one
    if (currentSectionIndex < topicInfo.sections.length - 1) {
      const nextSection = topicInfo.sections[currentSectionIndex + 1].id;
      
      // Mark the current section as complete
      set(state => ({
        sectionsCompleted: state.sectionsCompleted + 1,
        currentSection: nextSection
      }));
      
      // Update in Firestore if we have a userId
      if (userId && topic !== "all") {
        try {
          // Check if progress doc exists
          const progressRef = collection(db, "tutor_topic_progress");
          const q = query(
            progressRef,
            where("userId", "==", userId),
            where("topicId", "==", topic)
          );
          
          const snapshot = await getDocs(q);
          
          if (snapshot.empty) {
            // Create new progress doc
            await addDoc(progressRef, {
              userId,
              topicId: topic,
              currentSection: nextSection,
              completedSections: [currentSection],
              updatedAt: Timestamp.now()
            });
          } else {
            // Update existing doc
            const docRef = doc(db, "tutor_topic_progress", snapshot.docs[0].id);
            const data = snapshot.docs[0].data();
            const completedSections = data.completedSections || [];
            
            if (!completedSections.includes(currentSection)) {
              completedSections.push(currentSection);
            }
            
            await updateDoc(docRef, {
              currentSection: nextSection,
              completedSections,
              updatedAt: Timestamp.now()
            });
          }
        } catch (error) {
          console.error("Error updating progress:", error);
        }
      }
      
      // Start the next section
      await get().startSection({
        subject,
        topic,
        section: nextSection,
        userId,
        grade
      });
    }
  },
  
  clearChat: () => {
    set({
      messages: [],
      error: null,
      currentSection: 'section-1',
      sectionsCompleted: 0,
      learningPath: null,
      sectionProgress: null,
      upcomingSections: [],
      suggestedActions: [],
      completionPercentage: 0,
      // Reset session stats but keep streak and history
      sessionStartTime: Date.now(),
      sessionDuration: 0
    });
  },
  
  toggleAdaptiveLearning: () => {
    set(state => ({
      adaptiveLearning: !state.adaptiveLearning
    }));
  },
  
  setSkillLevel: (level: string) => {
    set({
      skillLevel: level
    });
  },
  
  setTopicInfo: (topicInfo) => {
    set({ topicInfo });
    
    if (topicInfo?.sections) {
      set({ totalSections: topicInfo.sections.length });
    }
  },
  
  setSections: (currentSection, sectionsCompleted, totalSections) => {
    set({ currentSection, sectionsCompleted, totalSections });
  },
  
  // Learning path recommendation
  getRecommendedNextTopics: async (userId: string, subjectId: string) => {
    // Use a cache to avoid repeated calls for the same data
    const state = get();
    
    // Check for existing data in the store's state
    if (state.recommendedTopicsCache && 
        state.recommendedTopicsCache.userId === userId && 
        state.recommendedTopicsCache.subjectId === subjectId && 
        state.recommendedTopicsCache.timestamp > Date.now() - (5 * 60 * 1000)) { // 5 minute cache
      return state.recommendedTopicsCache.data;
    }
    
    // Call the backend to get recommended next topics
    if (!userId || !subjectId) return null;
    
    try {
      // Use direct fetch with correct path instead of brain client
      const response = await fetch(`${API_URL}/learning-api/recommended-topics?userId=${encodeURIComponent(userId)}&subjectId=${encodeURIComponent(subjectId)}`, {
        method: 'GET',
        credentials: 'include',
      });
      
      if (!response.ok) {
        console.error("Failed to fetch topic recommendations");
        return null;
      }
      
      const data = await response.json();
      
      // Store in cache
      set({
        recommendedTopicsCache: {
          userId,
          subjectId,
          data,
          timestamp: Date.now()
        }
      });
      
      return data;
    } catch (error) {
      console.error("Error getting topic recommendations:", error);
      return null;
    }
  },
  
  // Learning analytics methods
  incrementLearningStreak: () => {
    const today = new Date().toDateString();
    const lastDate = get().lastLearningDate ? new Date(get().lastLearningDate).toDateString() : null;
    
    // Only increment if last learning was not today
    if (lastDate !== today) {
      set(state => ({
        learningStreak: state.learningStreak + 1,
        lastLearningDate: new Date().toISOString()
      }));
      
      // Store streak in localStorage for persistence
      try {
        const userId = localStorage.getItem('userId');
        if (userId) {
          localStorage.setItem(`learning-streak-${userId}`, String(get().learningStreak));
          localStorage.setItem(`last-learning-date-${userId}`, new Date().toISOString());
        }
      } catch (e) {
        console.error('Error storing learning streak:', e);
      }
    }
  },
  
  recordQuizScore: (score: number) => {
    set(state => {
      const newScores = [...state.quizScores, score];
      return {
        quizScores: newScores,
        quizAverage: calculateQuizAverage(newScores)
      };
    });
    
    // Persist scores if possible
    try {
      const userId = localStorage.getItem('userId');
      const currentTopic = get().topicInfo?.id;
      if (userId && currentTopic) {
        // Get existing progress data
        const progressData = loadLearningProgress(userId, currentTopic) || {};
        // Update with new quiz scores
        progressData.quizScores = get().quizScores;
        // Save back to storage
        saveLearningProgress(userId, currentTopic, progressData);
      }
    } catch (e) {
      console.error('Error saving quiz score:', e);
    }
  },
  

  
  updateSessionDuration: (minutes: number) => {
    set({ sessionDuration: minutes });
  },
  
  incrementCompletedSessions: () => {
    set(state => ({
      sessionsCompleted: state.sessionsCompleted + 1
    }));
    
    // Persist session count if possible
    try {
      const userId = localStorage.getItem('userId');
      if (userId) {
        const sessionsCompleted = get().sessionsCompleted;
        localStorage.setItem(`sessions-completed-${userId}`, String(sessionsCompleted));
      }
    } catch (e) {
      console.error('Error saving completed sessions:', e);
    }
  },
  
  getQuizAverage: () => {
    return get().quizAverage;
  },
  

  
  // Get learning analytics
  getLearningAnalytics: async (userId: string, topicId: string) => {
    try {
      // Call our API endpoint for learning analytics - using direct fetch for correct path
      const response = await fetch(`${API_URL}/learning-api/learning-recommendations?userId=${encodeURIComponent(userId)}&topicId=${encodeURIComponent(topicId)}`, {
        method: 'GET',
        credentials: 'include',
      });
      
      if (!response.ok) {
        console.error("Failed to fetch learning analytics");
        return null;
      }
      
      const data = await response.json();
      return data;
    } catch (error) {
      console.error("Error getting learning analytics:", error);
      return null;
    }
  },
  
  // Get learning path
  getLearningPath: async (userId: string, topicId: string, currentSection?: string) => {
    try {
      // Use direct fetch with correct path instead of brain client
      const params = new URLSearchParams();
      params.append("userId", userId);
      params.append("topicId", topicId);
      if (currentSection) params.append("currentSection", currentSection);
      
      const response = await fetch(`${API_URL}/learning-api/learning-path?${params.toString()}`, {
        method: 'GET',
        credentials: 'include',
      });
      
      if (!response.ok) {
        console.error("Failed to fetch learning path");
        return null;
      }
      
      const data = await response.json();
      return data;
    } catch (error) {
      console.error("Error getting learning path:", error);
      return null;
    }
  },
  

}),
{
  name: 'tutor-chat-storage', // Storage key for persisting state
  // Only persist these parts of the state (we don't want to persist messages)
  partialize: (state) => ({
    adaptiveLearning: state.adaptiveLearning,
    skillLevel: state.skillLevel,
    learningStreak: state.learningStreak,
    lastLearningDate: state.lastLearningDate,
    sectionsCompleted: state.sectionsCompleted,
    sessionsCompleted: state.sessionsCompleted,
    quizScores: state.quizScores,
    quizAverage: state.quizAverage
  }),
}
  )
