import React, { useState, useEffect } from 'react';
import { AssistantResponse } from '../types';
import { AssistantForm } from '../components/AssistantForm';
import { useAssistantStore } from '../utils/assistantStore';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../utils/authStore';
import { useSubjectStore } from '../utils/subjectStore';
import { UserRole } from '../utils/firebase';
import { SideNavbar } from '../components/SideNavbar';
import {
  getOpenAISettings,
  saveOpenAISettings,
  getQuotaSettings,
  saveQuotaSettings,
  getAllSubjects,
  getAllGrades,
  getSubjectGradeRelations,
  updateSubjectGradeRelation,
  saveSubject,
  saveGrade,
  updateSubject,
  updateGrade,
  deleteSubject,
  deleteGrade,
  getAppConfig,
  saveAppConfig,
  OpenAISettings,
  QuotaSettings,
  Subject,
  Grade,
  SubjectGradeRelation,
  AppConfig
} from '../utils/adminSettings';
import { useDebugStore } from '../utils/debugStore';
// import { toast } from 'sonner';
import axios from 'axios';
import { toast } from 'react-toastify';

const AdminSettings = () => {






  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [grades, setGrades] = useState<Grade[]>([]);
  const [relations, setRelations] = useState<SubjectGradeRelation[]>([]);

  const [newSubject, setNewSubject] = useState('');
  const [newGrade, setNewGrade] = useState('');

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  // Load subjects, grades and relations
  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);

      try {
        const [subjectsData, gradesData, relationsData] = await Promise.all([
          getAllSubjects(),
          getAllGrades(),
          getSubjectGradeRelations()
        ]);

        setSubjects(subjectsData);
        setGrades(gradesData);
        setRelations(relationsData);
      } catch (error) {
        console.error('Error loading subjects data:', error);
        toast.error('Failed to load subjects and grades');
      } finally {
        setIsLoading(false);
      }
    };

    loadData();
  }, []);

  const handleAddSubject = async () => {
    if (!newSubject.trim()) {
      toast.error('Subject name cannot be empty');
      return;
    }
  
    setIsSaving(true);
  
    try {
      const subjectData = {
        name: newSubject.trim(),
        order: subjects.length,
      };
   console.log(subjectData,'dddsf');
   
      
  
      const response = await axios.post('http://192.168.131.54:80/routes/subjects', subjectData, {
        headers: {
          'Content-Type': 'application/json', // Ensure the server recognizes JSON format
        },
      });
      console.log(response,'resst');
  
  
      const subjectId = response.data.id; // Assuming your API returns the new subject's ID
  
      if (subjectId) {
        toast.success(`Subject "${newSubject}" added successfully`);
        setNewSubject('');
  
        // Add the new subject to local state
        setSubjects([...subjects, { id: subjectId, ...subjectData }]);
  
        // Create default relations (disabled) with all grades
        for (const grade of grades) {
          await axios.post('http://192.168.131.54:80/routes/subjects', {
            subjectId,
            gradeId: grade.id,
            isActive: false, // Assuming default state is "false"
          });
        }
  
        // Refresh relations
        const updatedRelationsResponse = await axios.get('http://192.168.131.54:80/routes/subjects');
        setRelations(updatedRelationsResponse.data);
      } else {
        toast.error('Failed to add subject');
      }
    } catch (error) {
      console.error('Error adding subject:', error);
      toast.error('An error occurred while adding the subject');
    } finally {
      setIsSaving(false);
    }
  };
  const handleAddGrade = async () => {
    if (!newGrade.trim()) {
      toast.error('Grade name cannot be empty');
      return;
    }

    setIsSaving(true);

    try {
      const gradeData = {
        name: newGrade.trim(),
        order: grades.length
      };

      const gradeId = await saveGrade(gradeData);

      if (gradeId) {
        toast.success(`Grade "${newGrade}" added successfully`);
        setNewGrade('');

        // Add to local state
        setGrades([...grades, { id: gradeId, ...gradeData }]);

        // Create default relations (disabled) with all subjects
        for (const subject of subjects) {
          await updateSubjectGradeRelation(subject.id, gradeId, false);
        }

        // Refresh relations
        const updatedRelations = await getSubjectGradeRelations();
        setRelations(updatedRelations);
      } else {
        toast.error('Failed to add grade');
      }
    } catch (error) {
      console.error('Error adding grade:', error);
      toast.error('An error occurred while adding the grade');
    } finally {
      setIsSaving(false);
    }
  };

  const handleRelationToggle = async (subjectId: string, gradeId: string, currentState: boolean) => {
    try {
      await updateSubjectGradeRelation(subjectId, gradeId, !currentState);

      // Update local state
      setRelations(relations.map(relation => {
        if (relation.subjectId === subjectId && relation.gradeId === gradeId) {
          return { ...relation, enabled: !currentState };
        }
        return relation;
      }));
    } catch (error) {
      console.error('Error updating relation:', error);
      toast.error('Failed to update subject-grade relation');
    }
  };

  const getRelationStatus = (subjectId: string, gradeId: string): boolean => {
    const relation = relations.find(
      rel => rel.subjectId === subjectId && rel.gradeId === gradeId
    );
    return relation ? relation.enabled : false;
  };

  if (isLoading) {
    return <div className="text-center py-10">Loading subjects and grades...</div>;
  }

  return (
    <div className='min-h-screen bg-gray-50 flex'>
      <SideNavbar />
      <div className='flex-1 ml-64'>
        <div className="p-6">

          <h2 className="text-2xl font-bold text-gray-900 mb-6">Subject and Grade Management</h2>

          <div className="grid grid-cols-1 gap-6">
            {/* Subjects Management */}
            <div className="bg-gray-50 rounded-lg p-6">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Subjects</h3>

              <div className="flex mb-4">
                <input
                  type="text"
                  value={newSubject}
                  onChange={(e) => setNewSubject(e.target.value)}
                  placeholder="Add new subject"
                  className="flex-1 rounded-l-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm py-2 px-3"
                />
                <button
                  type="button"
                  onClick={handleAddSubject}
                  disabled={isSaving || !newSubject.trim()}
                  className="inline-flex items-center px-4 py-2 border border-l-0 border-transparent rounded-r-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Add
                </button>
              </div>

              <ul className="divide-y divide-gray-200 bg-white rounded-md border border-gray-200 shadow-sm">
                {subjects.length === 0 ? (
                  <li className="px-4 py-3 text-sm text-gray-500">No subjects added yet</li>
                ) : (
                  subjects.map((subject) => (
                    <li key={subject.id} className="px-4 py-3 flex items-center justify-between">
                      <span>{subject.name}</span>
                    </li>
                  ))
                )}
              </ul>
            </div>

            {/* Grades Management */}
         
          </div>

          {/* Subject-Grade Relation Matrix */}
          {subjects.length > 0 && grades.length > 0 && (
            <div className="mt-8 bg-gray-50 rounded-lg p-6">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Subject-Grade Matrix</h3>
              <p className="text-gray-600 mb-6">
                Toggle which subjects are available for each grade level.
              </p>

              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Subject</th>
                      {grades.map((grade) => (
                        <th key={grade.id} scope="col" className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                          {grade.name}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {subjects.map((subject) => (
                      <tr key={subject.id}>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                          {subject.name}
                        </td>
                        {grades.map((grade) => {
                          const isEnabled = getRelationStatus(subject.id, grade.id);
                          return (
                            <td key={grade.id} className="px-6 py-4 whitespace-nowrap text-center">
                              <button
                                type="button"
                                onClick={() => handleRelationToggle(subject.id, grade.id, isEnabled)}
                                className={`w-5 h-5 rounded ${isEnabled ? 'bg-indigo-600' : 'bg-gray-200'} flex items-center justify-center focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500`}
                              >
                                {isEnabled && (
                                  <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                  </svg>
                                )}
                              </button>
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>

  );
};


export default AdminSettings;
