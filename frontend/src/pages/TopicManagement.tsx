import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { SideNavbar } from 'components/SideNavbar';
import { useAuthStore } from '../utils/authStore';
import { collection, getDocs, doc, deleteDoc, query, orderBy, addDoc, updateDoc, serverTimestamp, where } from 'firebase/firestore';
import { db } from '../utils/firebase';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import { toast } from 'sonner';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import axios from 'axios';

const API_BASE_URL = 'http://192.168.131.54:80/routes';

interface Topic {
  id: string;
  name: string;
  description: string;
  subjectId: string;
  order: number;
  grade?: string; // Add grade field
  createdAt: any; // Using any for Firestore timestamp
  updatedAt: any; // Using any for Firestore timestamp
}

interface Subject {
  id: string;
  name: string;
}

const TopicManagement = () => {
  const navigate = useNavigate();
  const { user, userProfile, isLoading: authLoading, isAdmin } = useAuthStore();
  
  // State variables
  const [topics, setTopics] = useState<Topic[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedTopic, setSelectedTopic] = useState<Topic | null>(null);
  
  // Form state
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    subjectId: '',
    grade: 'none',
    order: 0
  });

  // Redirect non-admin users
  useEffect(() => {
    if (!authLoading && (!user || !isAdmin)) {
      navigate('/');
    }
  }, [authLoading, user, isAdmin, navigate]);

  // Fetch subjects for dropdown
  useEffect(() => {
    if (!user || !isAdmin) return;
  
    const fetchSubjects = async () => {
      try {
        const response = await axios.get(`${API_BASE_URL}/subjects`);
        setSubjects(response.data);
      } catch (err) {
        console.error('Error fetching subjects:', err);
        setError('Failed to load subjects. Please try again.');
      }
    };
  
    fetchSubjects();
  }, [user, isAdmin]);
  
  // Fetch topics
  const fetchTopics = async () => {
    setIsLoading(true);
    setError(null);
  
    try {
      const response = await axios.get(`${API_BASE_URL}/topics`);
      const topicsData = response.data.map((data: any) => ({
        id: data.id,
        name: data.name || '',
        description: data.description || '',
        subjectId: data.subjectId || '',
        grade: data.grade || 'none',
        order: data.order || 0,
        createdAt: data.createdAt,
        updatedAt: data.updatedAt
      }));
  
      setTopics(topicsData);
    } catch (err) {
      console.error('Error fetching topics:', err);
      setError('Failed to load topics. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };
  
  // Initial fetch
  useEffect(() => {
    if (user && isAdmin) {
      fetchTopics();
    }
  }, [user, isAdmin]);
  
  // Reset form when opening/closing or changing selected topic
  useEffect(() => {
    if (selectedTopic) {
      setFormData({
        name: selectedTopic.name,
        description: selectedTopic.description,
        subjectId: selectedTopic.subjectId,
        grade: selectedTopic.grade || 'none',
        order: selectedTopic.order
      });
    } else {
      setFormData({
        name: '',
        description: '',
        subjectId: subjects.length > 0 ? subjects[0].id : '',
        grade: 'none',
        order: topics.length > 0 ? Math.max(...topics.map(t => t.order)) + 1 : 1
      });
    }
  }, [selectedTopic, isFormOpen, subjects, topics]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: name === 'order' ? parseInt(value) || 0 : value
    }));
  };

  const handleSelectChange = (value: string) => {
    setFormData(prev => ({
      ...prev,
      subjectId: value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
  
    if (!formData.name.trim()) {
      toast.error('Topic name is required');
      return;
    }
  
    if (!formData.subjectId) {
      toast.error('Please select a subject');
      return;
    }
  
    try {
      const topicData = {
        name: formData.name.trim(),
        description: formData.description.trim(),
        subjectId: formData.subjectId,
        grade: formData.grade,
        order: formData.order,
      };
  
      if (selectedTopic) {
        // Update existing topic
        await axios.put(`${API_BASE_URL}/topics/${selectedTopic.id}`, topicData);
        toast.success('Topic updated successfully');
      } else {
        // Create new topic
        await axios.post(`${API_BASE_URL}/topics`, topicData);
        toast.success('Topic created successfully');
      }
  
      // Reset and close form
      setIsFormOpen(false);
      setSelectedTopic(null);
      fetchTopics();
    } catch (err) {
      console.error('Error saving topic:', err);
      toast.error('Failed to save topic. Please try again.');
    }
  };
  
  const handleEdit = (topic: Topic) => {
    setSelectedTopic(topic);
    setIsFormOpen(true);
  };
  
  const handleDelete = async (topicId: string) => {
    if (!window.confirm('Are you sure you want to delete this topic? This action cannot be undone.')) {
      return;
    }
  
    try {
      await axios.delete(`${API_BASE_URL}/topics/${topicId}`);
      toast.success('Topic deleted successfully');
      setTopics(prev => prev.filter(topic => topic.id !== topicId));
    } catch (err) {
      console.error('Error deleting topic:', err);
      toast.error('Failed to delete topic. Please try again.');
    }
  };
  
  const getSubjectName = (subjectId: string) => {
    const subject = subjects.find(s => s.id === subjectId);
    return subject ? subject.name : 'Unknown';
  };

  return (
    <div className="min-h-screen bg-gray-50 flex">
      <SideNavbar />
      
      <div className="flex-1 ml-64">
        <div className="p-6">
          <div className="mb-6 flex justify-between items-center">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Topic Management</h1>
              <p className="text-gray-600">Create and manage educational topics for subjects</p>
            </div>
            <Button onClick={() => {setSelectedTopic(null); setIsFormOpen(true);}} className="bg-indigo-600 hover:bg-indigo-700">
              Add New Topic
            </Button>
          </div>
          
          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-md text-red-600">
              {error}
              <Button variant="link" onClick={fetchTopics} className="ml-2 text-red-700">
                Retry
              </Button>
            </div>
          )}
          
          <div className="bg-white rounded-lg shadow-sm overflow-hidden">
            {isLoading ? (
              <div className="py-12 flex justify-center">
                <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-indigo-500"></div>
              </div>
            ) : topics.length === 0 ? (
              <div className="py-12 text-center text-gray-500">
                <p>No topics found. Create your first topic to get started.</p>
                <Button onClick={() => {setSelectedTopic(null); setIsFormOpen(true);}} className="mt-4 bg-indigo-600 hover:bg-indigo-700">
                  Add First Topic
                </Button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Subject</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Grade</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Order</th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {topics.map((topic) => (
                      <tr key={topic.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4">
                          <div className="font-medium text-gray-900">{topic.name}</div>
                          {topic.description && (
                            <div className="text-sm text-gray-500 truncate max-w-md">{topic.description}</div>
                          )}
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-500">
                          {getSubjectName(topic.subjectId)}
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-500">
                          {topic.grade === "none" || !topic.grade ? 'Not specified' : topic.grade}
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-500">
                          {topic.order}
                        </td>
                        <td className="px-6 py-4 text-right space-x-3 whitespace-nowrap">
                          <button
                            onClick={() => handleEdit(topic)}
                            className="text-indigo-600 hover:text-indigo-900 text-sm font-medium"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleDelete(topic.id)}
                            className="text-red-600 hover:text-red-900 text-sm font-medium"
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Topic form dialog */}
      <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{selectedTopic ? 'Edit Topic' : 'Create New Topic'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 mt-4">
            <div className="space-y-2">
              <Label htmlFor="name">Topic Name</Label>
              <Input
                id="name"
                name="name"
                value={formData.name}
                onChange={handleInputChange}
                placeholder="Enter topic name"
                required
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                name="description"
                value={formData.description}
                onChange={handleInputChange}
                placeholder="Enter topic description"
                rows={3}
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="subject">Subject</Label>
              <Select
                value={formData.subjectId}
                onValueChange={handleSelectChange}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select a subject" />
                </SelectTrigger>
                <SelectContent>
                  {subjects.map((subject) => (
                    <SelectItem key={subject.id} value={subject.id}>
                      {subject.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="grade">Grade Level</Label>
              <Select
                value={formData.grade}
                onValueChange={(value) => setFormData(prev => ({ ...prev, grade: value }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select a grade level" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Not specified</SelectItem>
                  <SelectItem value="K">Kindergarten</SelectItem>
                  <SelectItem value="1">Grade 1</SelectItem>
                  <SelectItem value="2">Grade 2</SelectItem>
                  <SelectItem value="3">Grade 3</SelectItem>
                  <SelectItem value="4">Grade 4</SelectItem>
                  <SelectItem value="5">Grade 5</SelectItem>
                  <SelectItem value="6">Grade 6</SelectItem>
                  <SelectItem value="7">Grade 7</SelectItem>
                  <SelectItem value="8">Grade 8</SelectItem>
                  <SelectItem value="9">Grade 9</SelectItem>
                  <SelectItem value="10">Grade 10</SelectItem>
                  <SelectItem value="11">Grade 11</SelectItem>
                  <SelectItem value="12">Grade 12</SelectItem>
                  <SelectItem value="college">College</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="order">Display Order</Label>
              <Input
                id="order"
                name="order"
                type="number"
                value={formData.order}
                onChange={handleInputChange}
                min="0"
              />
            </div>
            
            <div className="flex justify-end space-x-2 pt-4">
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => setIsFormOpen(false)}
              >
                Cancel
              </Button>
              <Button type="button" onClick={handleSubmit} className="bg-indigo-600 hover:bg-indigo-700">
                {selectedTopic ? 'Update Topic' : 'Create Topic'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default TopicManagement;