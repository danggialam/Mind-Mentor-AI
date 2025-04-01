import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { registerUser, UserRole, getAvailableGrades, getAvailableSubjects } from '../utils/firebase';
import { useAuthStore } from '../utils/authStore';

const Signup = () => {
  const navigate = useNavigate();
  const { initialize } = useAuthStore();

  // Form state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  // Student account only
  const [grade, setGrade] = useState<string>('');
  const [subjects, setSubjects] = useState<string[]>([]);

  // UI state
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [availableGrades, setAvailableGrades] = useState<string[]>([]);
  const [availableSubjects, setAvailableSubjects] = useState<{ id: string, name: string }[]>([]);

  // Fetch available grades and subjects
  useEffect(() => {
    const fetchData = async () => {
      try {
        const grades = await getAvailableGrades();
        const subjects = await getAvailableSubjects();


        setAvailableGrades(grades);
        setAvailableSubjects(subjects);

        // Set defaults if available
        if (grades.length > 0) setGrade(grades[0]);
      } catch (err) {
        console.error('Error fetching data:', err);
        // Set error message if fetching fails
        setError('Failed to load grades and subjects. Please refresh the page.');
      }
    };

    fetchData();
  }, []);

  // Handle subject selection
  const handleSubjectChange = (subject: string) => {
    if (subjects.includes(subject)) {
      setSubjects(subjects.filter(s => s !== subject));
    } else {
      setSubjects([...subjects, subject]);
    }
  };

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {


    e.preventDefault();

    setError(null);

    // Validate form
    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters long');
      return;
    }

    if (!grade) {
      setError('Please select your grade');
      return;
    }
    console.log(grade,'grade');
    

    if (subjects.length === 0) {
      setError('Please select at least one subject');
      return;
    }
    console.log(subjects, 'subjects');

    setIsLoading(true);

    try {
      console.log(subjects,'subjects');
      
      // Set a global timeout for the entire registration process
      const registrationPromise = registerUser(
        email,
        password,
        displayName,
        UserRole.STUDENT,
        grade,
        subjects
      );

      const timeoutPromise = new Promise<never>((_, reject) => {
        setTimeout(() => reject(new Error('Registration timed out')), 15000); // 15 second timeout
      });

      // Race between registration and timeout
      const profile = await Promise.race([registrationPromise, timeoutPromise]);

      initialize(); // Update auth store

      // If we got here, the user was created in Firebase Auth, but Firestore might have failed
      if (profile) {
        // Show a warning if there might be connectivity issues
        navigate('/dashboard'); // Redirect to dashboard
      }
    } catch (err: any) {
      console.error('Signup error:', err);

      // Handle Firebase auth errors
      if (err.code === 'auth/email-already-in-use') {
        setError('An account with this email already exists');
      } else if (err.code === 'auth/invalid-email') {
        setError('Invalid email address');
      } else if (err.code === 'auth/weak-password') {
        setError('Password is too weak. Please choose a stronger password');
      } else if (err.message === 'Registration timed out' || err.message?.includes('timeout')) {
        setError('Registration process timed out. Please check your internet connection and try again.');
      } else if (err.code?.includes('unavailable') || err.message?.includes('offline')) {
        setError('Network connection issue detected. Please check your internet connection.');
      } else {
        setError('An error occurred during signup. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-indigo-50 to-white py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full mx-auto space-y-8 bg-white p-10 rounded-xl shadow-md">
        <div>
          <div className="flex justify-center">
            <div className="bg-indigo-600 text-white p-3 rounded-lg">
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9.5 2A2.5 2.5 0 0 1 12 4.5v15a2.5 2.5 0 0 1-4.96.44 2.5 2.5 0 0 1-2.96-3.08 3 3 0 0 1-.34-5.58 2.5 2.5 0 0 1 1.32-4.24 2.5 2.5 0 0 1 1.98-3A2.5 2.5 0 0 1 9.5 2Z" />
                <path d="M14.5 2A2.5 2.5 0 0 0 12 4.5v15a2.5 2.5 0 0 0 4.96.44 2.5 2.5 0 0 0 2.96-3.08 3 3 0 0 0 .34-5.58 2.5 2.5 0 0 0-1.32-4.24 2.5 2.5 0 0 0-1.98-3A2.5 2.5 0 0 0 14.5 2Z" />
              </svg>
            </div>
          </div>
          <h2 className="mt-6 text-center text-3xl font-bold text-indigo-900">Student Sign Up</h2>
          <p className="mt-2 text-center text-sm text-gray-600">
            Join MindMentor and start your learning journey
          </p>
        </div>

        <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
          {error && (
            <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded">
              <p className="text-red-700">{error}</p>
            </div>
          )}

          <div className="rounded-md space-y-4">
            {/* Display Name */}
            <div>
              <label htmlFor="display-name" className="block text-sm font-medium text-gray-700 mb-1">
                Full Name
              </label>
              <input
                id="display-name"
                name="displayName"
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="appearance-none relative block w-full px-3 py-3 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-lg focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                placeholder="Full Name"
              />
            </div>

            {/* Email */}
            <div>
              <label htmlFor="email-address" className="block text-sm font-medium text-gray-700 mb-1">
                Email address
              </label>
              <input
                id="email-address"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="appearance-none relative block w-full px-3 py-3 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-lg focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                placeholder="Email address"
              />
            </div>

            {/* Password */}
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">
                Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="new-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="appearance-none relative block w-full px-3 py-3 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-lg focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                placeholder="Password (min. 6 characters)"
              />
            </div>

            {/* Confirm Password */}
            <div>
              <label htmlFor="confirm-password" className="block text-sm font-medium text-gray-700 mb-1">
                Confirm Password
              </label>
              <input
                id="confirm-password"
                name="confirmPassword"
                type="password"
                autoComplete="new-password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="appearance-none relative block w-full px-3 py-3 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-lg focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                placeholder="Confirm Password"
              />
            </div>

            {/* Student Role Info */}
            <div>
              <div className="p-4 border border-indigo-100 rounded-lg bg-indigo-50">
                <div className="flex items-center">
                  <div className="mr-3 text-indigo-500">
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
                      <path d="M6 12v5c3 3 9 3 12 0v-5" />
                    </svg>
                  </div>
                  <div>
                    <h3 className="font-medium text-indigo-800">Student Account</h3>
                    <p className="text-sm text-indigo-600">Sign up as a student to access learning materials and AI tutoring</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Student fields */}
            <div className="border border-gray-200 rounded-lg p-4 bg-gray-50 space-y-4">
              {/* Grade Selection */}
              <div>
                <label htmlFor="grade" className="block text-sm font-medium text-gray-700 mb-1">
                  Select Your Grade *
                </label>
                <select
                  id="grade"
                  name="grade"
                  value={grade}
                  onChange={(e) => setGrade(e.target.value)}
                  required
                  className="block w-full pl-3 pr-10 py-3 text-base border-gray-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-lg"
                >
                  <option value="" disabled>Select your grade</option>
                  {[...Array(11)].map((_, i) => (
                    <option key={i + 1} value={i + 1}> {`grade${i + 1}`}</option>
                  ))}
                </select>
              </div>

              {/* Subject Selection */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Select Subjects (select at least one) *
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {availableSubjects.map((subject) => (
                    <div key={subject.id} className="flex items-center">
                      <input
                        id={`subject-${subject.id}`}
                        name="subjects"
                        type="checkbox"
                        checked={subjects.includes(subject.id)} // Store ID in selected subjects
                        onChange={() => handleSubjectChange(subject.id)} // Submit ID
                        className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                      />
                      <label htmlFor={`subject-${subject.id}`} className="ml-2 block text-sm text-gray-700">
                        {subject.name} {/* Display Subject Name */}
                      </label>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div>
            <button
              type="submit"
              disabled={isLoading}
              className="group relative w-full flex justify-center py-3 px-4 border border-transparent text-sm font-medium rounded-lg text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? 'Creating account...' : 'Create Account'}
            </button>
          </div>

          <div className="text-center">
            <p className="text-sm text-gray-600">
              Already have an account?{' '}
              <Link to="/login" className="font-medium text-indigo-600 hover:text-indigo-500">
                Sign in
              </Link>
            </p>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Signup;
