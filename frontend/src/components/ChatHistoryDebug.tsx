import React, { useState, useEffect } from 'react';
import { useChatHistoryStore, useAITutorStore, useAuthStore } from '../utils';

interface Props {
  studentId?: string;
}

export const ChatHistoryDebug: React.FC<Props> = ({ studentId }) => {
  const { user } = useAuthStore();
  const resolvedStudentId = studentId || user?.uid || '';
  
  const { 
    sessions, 
    currentSession, 
    isLoading: sessionsLoading, 
    error: sessionsError,
    fetchSessions, 
    createSession,
    fetchSessionMessages,
    addMessage,
    deleteSession
  } = useChatHistoryStore();
  
  const {
    preferences,
    isLoading: preferencesLoading,
    error: preferencesError,
    fetchPreferences,
    updatePreferences,
    interactions,
    fetchInteractions,
    addInteraction
  } = useAITutorStore();
  
  const [title, setTitle] = useState('New Chat Session');
  const [subject, setSubject] = useState('Mathematics');
  const [topic, setTopic] = useState('Algebra');
  const [message, setMessage] = useState('');
  const [selectedSessionId, setSelectedSessionId] = useState('');
  const [learningStyle, setLearningStyle] = useState('mixed');
  
  useEffect(() => {
    if (resolvedStudentId) {
      fetchSessions(resolvedStudentId);
      fetchPreferences(resolvedStudentId);
      fetchInteractions(resolvedStudentId);
    }
  }, [resolvedStudentId]);
  
  const handleCreateSession = async () => {
    if (!resolvedStudentId) return;
    try {
      const sessionId = await createSession(resolvedStudentId, title, subject, topic);
      setSelectedSessionId(sessionId);
      console.log('Created session:', sessionId);
    } catch (error) {
      console.error('Error creating session:', error);
    }
  };
  
  const handleAddMessage = async () => {
    if (!selectedSessionId || !message) return;
    try {
      await addMessage(selectedSessionId, message, 'user');
      // Simulated AI response
      await addMessage(
        selectedSessionId, 
        `This is a simulated response to: "${message}"`, 
        'assistant',
        { subject, topic }
      );
      setMessage('');
      // Add an interaction record
      await addInteraction({
        studentId: resolvedStudentId,
        type: 'explanation',
        content: `Provided explanation for: "${message}"`,
        relatedTo: {
          subject,
          topic,
          sessionId: selectedSessionId
        }
      });
    } catch (error) {
      console.error('Error adding message:', error);
    }
  };
  
  const handleSelectSession = async (sessionId: string) => {
    setSelectedSessionId(sessionId);
    await fetchSessionMessages(sessionId);
  };
  
  const handleUpdatePreferences = async () => {
    if (!resolvedStudentId) return;
    try {
      await updatePreferences(resolvedStudentId, {
        learningStyle: learningStyle as any,
        difficultyLevel: 'intermediate',
        interactionFrequency: 'medium',
        feedbackPreference: true,
        quizPreference: true
      });
      await fetchPreferences(resolvedStudentId);
    } catch (error) {
      console.error('Error updating preferences:', error);
    }
  };
  
  const handleDeleteSession = async (sessionId: string) => {
    try {
      await deleteSession(sessionId);
      setSelectedSessionId('');
    } catch (error) {
      console.error('Error deleting session:', error);
    }
  };
  
  return (
    <div className="p-4 bg-white rounded-lg shadow">
      <h2 className="text-lg font-semibold mb-4">Chat History & AI Tutor Debug</h2>
      
      {resolvedStudentId ? (
        <div className="space-y-4">
          <div className="p-3 bg-gray-50 rounded-md">
            <h3 className="font-medium mb-2">Create New Session</h3>
            <div className="grid grid-cols-1 gap-3 mb-3">
              <input
                type="text"
                placeholder="Session Title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="border rounded p-2"
              />
              <input
                type="text"
                placeholder="Subject"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="border rounded p-2"
              />
              <input
                type="text"
                placeholder="Topic"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="border rounded p-2"
              />
            </div>
            <button
              onClick={handleCreateSession}
              className="bg-blue-500 text-white px-3 py-1 rounded"
              disabled={sessionsLoading}
            >
              Create Session
            </button>
          </div>
          
          <div className="p-3 bg-gray-50 rounded-md">
            <h3 className="font-medium mb-2">Chat Sessions</h3>
            {sessionsLoading ? (
              <p>Loading sessions...</p>
            ) : sessions.length > 0 ? (
              <div className="space-y-2">
                {sessions.map(session => (
                  <div key={session.id} className="flex justify-between items-center p-2 border rounded hover:bg-gray-100">
                    <div 
                      onClick={() => handleSelectSession(session.id)}
                      className={`flex-1 cursor-pointer ${selectedSessionId === session.id ? 'font-semibold' : ''}`}
                    >
                      <p>{session.title}</p>
                      <p className="text-xs text-gray-500">
                        {session.subject} - {session.topic} • 
                        {new Date(session.updatedAt).toLocaleString()}
                      </p>
                    </div>
                    <button 
                      className="text-red-500 hover:text-red-700"
                      onClick={() => handleDeleteSession(session.id)}
                    >
                      Delete
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p>No sessions yet</p>
            )}
            {sessionsError && <p className="text-red-500">Error: {sessionsError.message}</p>}
          </div>
          
          {selectedSessionId && (
            <div className="p-3 bg-gray-50 rounded-md">
              <h3 className="font-medium mb-2">Chat Messages</h3>
              <div className="h-60 overflow-y-auto p-2 border rounded mb-3">
                {currentSession?.messages.map((msg, index) => (
                  <div 
                    key={index} 
                    className={`mb-2 p-2 rounded max-w-[80%] ${msg.role === 'user' 
                      ? 'bg-blue-100 ml-auto' 
                      : 'bg-gray-100'}`}
                  >
                    <p>{msg.content}</p>
                    <p className="text-xs text-gray-500">{new Date(msg.timestamp).toLocaleString()}</p>
                  </div>
                ))}
              </div>
              <div className="flex">
                <input
                  type="text"
                  placeholder="Type a message..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="border rounded flex-1 p-2 mr-2"
                />
                <button
                  onClick={handleAddMessage}
                  className="bg-blue-500 text-white px-3 py-1 rounded"
                  disabled={!message.trim()}
                >
                  Send
                </button>
              </div>
            </div>
          )}
          
          <div className="p-3 bg-gray-50 rounded-md">
            <h3 className="font-medium mb-2">Tutor Preferences</h3>
            {preferencesLoading ? (
              <p>Loading preferences...</p>
            ) : preferences ? (
              <div className="mb-3">
                <p><strong>Learning Style:</strong> {preferences.learningStyle}</p>
                <p><strong>Difficulty Level:</strong> {preferences.difficultyLevel}</p>
                <p><strong>Interaction Frequency:</strong> {preferences.interactionFrequency}</p>
                <p><strong>Last Updated:</strong> {new Date(preferences.updatedAt).toLocaleString()}</p>
              </div>
            ) : (
              <p>No preferences found</p>
            )}
            
            <div className="mb-3">
              <select
                value={learningStyle}
                onChange={(e) => setLearningStyle(e.target.value)}
                className="border rounded p-2 w-full mb-2"
              >
                <option value="visual">Visual</option>
                <option value="auditory">Auditory</option>
                <option value="reading">Reading</option>
                <option value="kinesthetic">Kinesthetic</option>
                <option value="mixed">Mixed</option>
              </select>
              <button
                onClick={handleUpdatePreferences}
                className="bg-green-500 text-white px-3 py-1 rounded"
                disabled={preferencesLoading}
              >
                Update Preferences
              </button>
            </div>
            {preferencesError && <p className="text-red-500">Error: {preferencesError.message}</p>}
          </div>
          
          <div className="p-3 bg-gray-50 rounded-md">
            <h3 className="font-medium mb-2">Recent Interactions</h3>
            <div className="max-h-40 overflow-y-auto">
              {interactions.map(interaction => (
                <div key={interaction.id} className="p-2 border-b">
                  <p><strong>{interaction.type}:</strong> {interaction.content}</p>
                  <p className="text-xs text-gray-500">
                    {interaction.relatedTo.subject} - {interaction.relatedTo.topic} • 
                    {new Date(interaction.timestamp).toLocaleString()}
                  </p>
                </div>
              ))}
              {interactions.length === 0 && <p>No interactions yet</p>}
            </div>
          </div>
        </div>
      ) : (
        <p>Please login to test chat history functionality</p>
      )}
    </div>
  );
};
