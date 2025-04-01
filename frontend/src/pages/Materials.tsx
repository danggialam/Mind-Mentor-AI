import React, { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { SideNavbar } from 'components/SideNavbar';
import { useAuthStore } from '../utils/authStore';
import { useMaterialStore, MaterialType, Material } from '../utils/materialStore';
import { getAvailableSubjects, getAvailableGrades, UserRole } from '../utils/firebase';

const Materials = () => {
  const navigate = useNavigate();
  const { user, userProfile, isLoading: authLoading, isAdmin } = useAuthStore();
  const { materials, fetchMaterials, uploadMaterial, deleteMaterial, isLoading, error, uploadProgress } = useMaterialStore();
  const [subjects, setSubjects] = useState<string[]>([]);
  const [grades, setGrades] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // Form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [subject, setSubject] = useState('');
  const [grade, setGrade] = useState('');
  const [type, setType] = useState<MaterialType>(MaterialType.TEXTBOOK);
  const [tags, setTags] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  
  // Filter state
  const [filterSubject, setFilterSubject] = useState<string>('');
  const [filterGrade, setFilterGrade] = useState<string>('');
  const [filterType, setFilterType] = useState<MaterialType | ''>('');

  // Fetch initial data when component mounts
  useEffect(() => {
    // Check if user is authenticated and admin
    if (!authLoading && !user) {
      navigate('/login');
      return;
    }
    
    if (!authLoading && userProfile && userProfile.role !== UserRole.ADMIN) {
      navigate('/dashboard');
      return;
    }

    // Load subjects and grades
    const loadData = async () => {
      try {
        const subjectsData = await getAvailableSubjects();
        const gradesData = await getAvailableGrades();
        setSubjects(subjectsData);
        setGrades(gradesData);
      } catch (error) {
        console.error('Error loading data:', error);
      }
    };
    
    loadData();
    
    // Load materials
    fetchMaterials();
  }, [authLoading, user, userProfile, navigate, fetchMaterials]);

  // Apply filters when they change
  useEffect(() => {
    const filters: { subject?: string; grade?: string; type?: MaterialType } = {};
    if (filterSubject) filters.subject = filterSubject;
    if (filterGrade) filters.grade = filterGrade;
    if (filterType as MaterialType) filters.type = filterType as MaterialType;
    
    fetchMaterials(filters);
  }, [filterSubject, filterGrade, filterType, fetchMaterials]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setSelectedFile(e.target.files[0]);
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    setUploadError(null);

    if (!selectedFile) {
      setUploadError('Please select a file to upload');
      return;
    }

    if (!title || !subject || !grade || !type) {
      setUploadError('Please fill in all required fields');
      return;
    }

    try {
      // Process tags from comma-separated string to array
      const tagsArray = tags.length > 0 ? tags.split(',').map(tag => tag.trim()) : [];

      // Upload material
      await uploadMaterial(selectedFile, {
        title,
        description,
        subject,
        grade,
        type,
        tags: tagsArray,
        uploadedBy: userProfile?.uid || user?.uid || 'unknown'
      });

      // Reset form
      setTitle('');
      setDescription('');
      setTags('');
      setSelectedFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch (err) {
      setUploadError((err as Error).message);
    }
  };

  const handleDelete = async (material: Material) => {
    if (window.confirm(`Are you sure you want to delete ${material.title}?`)) {
      await deleteMaterial(material.id, material.storagePath);
    }
  };

  // Helper function to format file size
  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return bytes + ' bytes';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  // Helper function to get material type label
  const getMaterialTypeLabel = (type: MaterialType): string => {
    switch (type) {
      case MaterialType.TEXTBOOK: return 'Textbook';
      case MaterialType.NOTES: return 'Notes';
      case MaterialType.EXAM_PAPER: return 'Exam Paper';
      case MaterialType.WORKSHEET: return 'Worksheet';
      case MaterialType.QUIZ: return 'Quiz';
      default: return type;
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
            <h1 className="text-2xl font-bold text-gray-900">Manage Learning Materials</h1>
            <p className="text-gray-600">Upload and organize learning materials for students</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Upload Form */}
            <div className="lg:col-span-1">
              <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-6">
                <h2 className="text-lg font-semibold text-gray-800 mb-4">Upload New Material</h2>
                
                {uploadError && (
                  <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-md text-sm">
                    {uploadError}
                  </div>
                )}
                
                <form onSubmit={handleUpload}>
                  <div className="space-y-4">
                    <div>
                      <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-1">Title *</label>
                      <input
                        type="text"
                        id="title"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-indigo-500"
                        required
                      />
                    </div>
                    
                    <div>
                      <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                      <textarea
                        id="description"
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-indigo-500"
                        rows={3}
                      />
                    </div>
                    
                    <div>
                      <label htmlFor="subject" className="block text-sm font-medium text-gray-700 mb-1">Subject *</label>
                      <select
                        id="subject"
                        value={subject}
                        onChange={(e) => setSubject(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-indigo-500"
                        required
                      >
                        <option value="">Select Subject</option>
                        {subjects.map((subj) => (
                          <option key={subj} value={subj}>{subj}</option>
                        ))}
                      </select>
                    </div>
                    
                    <div>
                      <label htmlFor="grade" className="block text-sm font-medium text-gray-700 mb-1">Grade *</label>
                      <select
                        id="grade"
                        value={grade}
                        onChange={(e) => setGrade(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-indigo-500"
                        required
                      >
                        <option value="">Select Grade</option>
                        {grades.map((g) => (
                          <option key={g} value={g}>{g}</option>
                        ))}
                      </select>
                    </div>
                    
                    <div>
                      <label htmlFor="type" className="block text-sm font-medium text-gray-700 mb-1">Material Type *</label>
                      <select
                        id="type"
                        value={type}
                        onChange={(e) => setType(e.target.value as MaterialType)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-indigo-500"
                        required
                      >
                        {Object.values(MaterialType).map((t) => (
                          <option key={t} value={t}>{getMaterialTypeLabel(t)}</option>
                        ))}
                      </select>
                    </div>
                    
                    <div>
                      <label htmlFor="tags" className="block text-sm font-medium text-gray-700 mb-1">Tags (comma-separated)</label>
                      <input
                        type="text"
                        id="tags"
                        value={tags}
                        onChange={(e) => setTags(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-indigo-500"
                        placeholder="e.g. calculus, functions, algebra"
                      />
                    </div>
                    
                    <div>
                      <label htmlFor="file" className="block text-sm font-medium text-gray-700 mb-1">File *</label>
                      <input
                        type="file"
                        id="file"
                        ref={fileInputRef}
                        onChange={handleFileChange}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-indigo-500 text-sm"
                        required
                      />
                      {selectedFile && (
                        <p className="mt-1 text-sm text-gray-500">
                          Selected: {selectedFile.name} ({formatFileSize(selectedFile.size)})
                        </p>
                      )}
                    </div>
                    
                    <button
                      type="submit"
                      className="w-full py-2 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-lg transition-colors"
                      disabled={isLoading}
                    >
                      {isLoading ? 'Uploading...' : 'Upload Material'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
            
            {/* Materials List */}
            <div className="lg:col-span-2">
              <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-6">
                <div className="flex flex-wrap justify-between items-center mb-6">
                  <h2 className="text-lg font-semibold text-gray-800">Learning Materials</h2>
                  
                  {/* Filter Controls */}
                  <div className="flex flex-wrap gap-2 mt-2 sm:mt-0">
                    <select
                      value={filterSubject}
                      onChange={(e) => setFilterSubject(e.target.value)}
                      className="px-3 py-1 border border-gray-300 rounded-md text-sm"
                    >
                      <option value="">All Subjects</option>
                      {subjects.map((subj) => (
                        <option key={subj} value={subj}>{subj}</option>
                      ))}
                    </select>
                    
                    <select
                      value={filterGrade}
                      onChange={(e) => setFilterGrade(e.target.value)}
                      className="px-3 py-1 border border-gray-300 rounded-md text-sm"
                    >
                      <option value="">All Grades</option>
                      {grades.map((g) => (
                        <option key={g} value={g}>{g}</option>
                      ))}
                    </select>
                    
                    <select
                      value={filterType}
                      onChange={(e) => setFilterType(e.target.value as MaterialType | '')}
                      className="px-3 py-1 border border-gray-300 rounded-md text-sm"
                    >
                      <option value="">All Types</option>
                      {Object.values(MaterialType).map((t) => (
                        <option key={t} value={t}>{getMaterialTypeLabel(t)}</option>
                      ))}
                    </select>
                  </div>
                </div>
                
                {/* Show loading state */}
                {isLoading && (
                  <div className="flex justify-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-indigo-500"></div>
                  </div>
                )}
                
                {/* Show error state */}
                {error && (
                  <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-md mb-4">
                    Error loading materials: {error.message}
                  </div>
                )}
                
                {/* Show upload progress */}
                {uploadProgress.length > 0 && (
                  <div className="mb-6">
                    <h3 className="text-md font-medium mb-2">Upload Progress</h3>
                    {uploadProgress.map((item, index) => (
                      <div key={index} className="mb-2">
                        <div className="flex justify-between text-sm mb-1">
                          <span>{item.fileName}</span>
                          <span>{Math.round(item.progress)}%</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2.5">
                          <div 
                            className={`h-2.5 rounded-full ${item.error ? 'bg-red-500' : 'bg-indigo-500'}`}
                            style={{ width: `${item.progress}%` }}
                          ></div>
                        </div>
                        {item.error && (
                          <p className="text-red-500 text-xs mt-1">{item.error}</p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
                
                {/* Materials list */}
                {!isLoading && materials.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 mx-auto text-gray-300 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 13h6m-3-3v6m5 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    <p>No materials found. Upload your first learning material!</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50">
                        <tr>
                          <th scope="col" className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Material</th>
                          <th scope="col" className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Type</th>
                          <th scope="col" className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Subject</th>
                          <th scope="col" className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Grade</th>
                          <th scope="col" className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Date</th>
                          <th scope="col" className="px-4 py-3 text-right text-xs font-semibold text-gray-500 uppercase tracking-wider">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {materials.map((material) => (
                          <tr key={material.id} className="hover:bg-gray-50">
                            <td className="px-4 py-3 whitespace-nowrap">
                              <div className="flex items-center">
                                <div className="flex-shrink-0 h-10 w-10 bg-indigo-100 rounded-md flex items-center justify-center text-indigo-600">
                                  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                  </svg>
                                </div>
                                <div className="ml-4">
                                  <div className="text-sm font-medium text-gray-900">{material.title}</div>
                                  <div className="text-sm text-gray-500 truncate max-w-xs">{material.description}</div>
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-500">
                              {getMaterialTypeLabel(material.type)}
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-500">
                              {material.subject}
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-500">
                              {material.grade}
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-500">
                              {material.uploadedAt.toLocaleDateString()}
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap text-right text-sm font-medium">
                              <div className="flex justify-end space-x-2">
                                <a
                                  href={material.fileUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-indigo-600 hover:text-indigo-900"
                                >
                                  View
                                </a>
                                <button
                                  onClick={() => handleDelete(material)}
                                  className="text-red-600 hover:text-red-900"
                                >
                                  Delete
                                </button>
                              </div>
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
        </main>
      </div>
    </div>
  );
};

export default Materials;
