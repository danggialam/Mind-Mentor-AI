import React, { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuthStore } from "../utils/authStore";


export default function App() {
  const navigate = useNavigate();
  const { user, isLoading } = useAuthStore();
  
  // Redirect to dashboard if user is already logged in
  useEffect(() => {
    if (user && !isLoading) {
      navigate('/dashboard');
    }
  }, [user, isLoading, navigate]);


  return (
    <div className="min-h-screen bg-gradient-to-b from-indigo-50 to-white">
      {/* Header */}
      <header className="container mx-auto px-4 py-6 flex justify-between items-center">
        <div className="flex items-center space-x-2">
          <div className="bg-indigo-600 text-white p-2 rounded-lg">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-brain">
              <path d="M9.5 2A2.5 2.5 0 0 1 12 4.5v15a2.5 2.5 0 0 1-4.96.44 2.5 2.5 0 0 1-2.96-3.08 3 3 0 0 1-.34-5.58 2.5 2.5 0 0 1 1.32-4.24 2.5 2.5 0 0 1 1.98-3A2.5 2.5 0 0 1 9.5 2Z"/>
              <path d="M14.5 2A2.5 2.5 0 0 0 12 4.5v15a2.5 2.5 0 0 0 4.96.44 2.5 2.5 0 0 0 2.96-3.08 3 3 0 0 0 .34-5.58 2.5 2.5 0 0 0-1.32-4.24 2.5 2.5 0 0 0-1.98-3A2.5 2.5 0 0 0 14.5 2Z"/>
            </svg>
          </div>
          <span className="font-bold text-xl text-indigo-900">MindMentor</span>
        </div>
        <div className="flex space-x-4">
          <button 
            onClick={() => navigate('/login')} 
            className="px-4 py-2 text-indigo-600 font-medium hover:text-indigo-800 transition-colors"
          >
            Log In
          </button>
          <button 
            onClick={() => navigate('/signup')} 
            className="px-4 py-2 bg-indigo-600 text-white font-medium rounded-lg hover:bg-indigo-700 transition-colors"
          >
            Sign Up
          </button>
        </div>
      </header>

      <main className="container mx-auto px-4 py-12">
        {/* Hero Section */}
        <section className="flex flex-col md:flex-row items-center justify-between py-12">
          <div className="md:w-1/2 mb-10 md:mb-0">
            <h1 className="text-4xl md:text-5xl font-bold text-indigo-900 leading-tight mb-4">
              Your Personal AI Tutor for Academic Success
            </h1>
            <p className="text-lg text-gray-700 mb-8">
              MindMentor uses AI to provide personalized learning experiences, helping students master subjects, prepare for exams, and achieve better grades.
            </p>
            <div className="flex flex-col sm:flex-row space-y-4 sm:space-y-0 sm:space-x-4">
              <button 
                onClick={() => navigate('/signup')} 
                className="px-6 py-3 bg-indigo-600 text-white font-medium rounded-lg hover:bg-indigo-700 transition-colors"
              >
                Get Started Free
              </button>
              <button 
                onClick={() => {}} 
                className="px-6 py-3 border border-indigo-600 text-indigo-600 font-medium rounded-lg hover:bg-indigo-50 transition-colors"
              >
                How It Works
              </button>
            </div>
          </div>
          <div className="md:w-1/2 flex justify-center">
            <div className="relative w-full max-w-md">
              <div className="absolute top-0 right-0 -mr-4 -mt-4 w-64 h-64 bg-indigo-100 rounded-full opacity-70 z-0"></div>
              <div className="relative z-10 bg-white rounded-2xl shadow-xl overflow-hidden">
                <div className="bg-indigo-600 p-4 flex justify-between items-center">
                  <div className="text-white font-medium">Math Tutorials</div>
                  <div className="bg-white text-indigo-600 rounded-full px-2 py-1 text-xs font-bold">73% Complete</div>
                </div>
                <div className="p-6">
                  <div className="mb-6">
                    <div className="text-sm text-gray-500 mb-2">Today's Learning Goal</div>
                    <div className="text-lg font-medium">Algebraic Equations</div>
                    <div className="mt-2 h-2 bg-gray-200 rounded-full">
                      <div className="h-full w-3/4 bg-indigo-600 rounded-full"></div>
                    </div>
                  </div>
                  <div className="bg-indigo-50 rounded-xl p-4 mb-4">
                    <div className="flex items-start">
                      <div className="bg-indigo-600 text-white p-2 rounded-lg mr-3">
                        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <circle cx="12" cy="12" r="10"/>
                          <path d="M12 16v-4"/>
                          <path d="M12 8h.01"/>
                        </svg>
                      </div>
                      <div>
                        <p className="text-gray-800">How do I solve quadratic equations?</p>
                      </div>
                    </div>
                  </div>
                  <div className="bg-gray-50 rounded-xl p-4">
                    <div className="flex items-start">
                      <div className="bg-white text-indigo-600 p-2 rounded-lg mr-3 border border-indigo-100">
                        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M9.5 2A2.5 2.5 0 0 1 12 4.5v15a2.5 2.5 0 0 1-4.96.44 2.5 2.5 0 0 1-2.96-3.08 3 3 0 0 1-.34-5.58 2.5 2.5 0 0 1 1.32-4.24 2.5 2.5 0 0 1 1.98-3A2.5 2.5 0 0 1 9.5 2Z"/>
                          <path d="M14.5 2A2.5 2.5 0 0 0 12 4.5v15a2.5 2.5 0 0 0 4.96.44 2.5 2.5 0 0 0 2.96-3.08 3 3 0 0 0 .34-5.58 2.5 2.5 0 0 0-1.32-4.24 2.5 2.5 0 0 0-1.98-3A2.5 2.5 0 0 0 14.5 2Z"/>
                        </svg>
                      </div>
                      <div>
                        <p className="text-gray-800">You can solve quadratic equations using the formula: ax² + bx + c = 0...</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section className="py-16">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-indigo-900 mb-4">How MindMentor Helps You Excel</h2>
            <p className="text-lg text-gray-700 max-w-3xl mx-auto">
              Our AI-powered platform adapts to your learning style and helps you master subjects with personalized guidance.
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Feature 1 */}
            <div className="bg-white rounded-xl shadow-sm p-6 hover:shadow-md transition-shadow">
              <div className="bg-indigo-100 w-12 h-12 rounded-lg flex items-center justify-center mb-4">
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-indigo-600">
                  <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/>
                  <circle cx="10" cy="8" r="2"/>
                  <path d="m20 13.5-2.5-2.5-2 2-1.5-1.5"/>
                </svg>
              </div>
              <h3 className="text-xl font-bold text-indigo-900 mb-2">Personalized Learning</h3>
              <p className="text-gray-700">
                MindMentor analyzes your learning style and adapts to provide custom-tailored lessons and practice material just for you.
              </p>
            </div>
            
            {/* Feature 2 */}
            <div className="bg-white rounded-xl shadow-sm p-6 hover:shadow-md transition-shadow">
              <div className="bg-indigo-100 w-12 h-12 rounded-lg flex items-center justify-center mb-4">
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-indigo-600">
                  <polygon points="12 18 7 13 12 8 17 13"/>
                  <line x1="12" y1="18" x2="12" y2="22"/>
                  <line x1="12" y1="8" x2="12" y2="2"/>
                  <line x1="17" y1="13" x2="22" y2="13"/>
                  <line x1="7" y1="13" x2="2" y2="13"/>
                </svg>
              </div>
              <h3 className="text-xl font-bold text-indigo-900 mb-2">Interactive Quizzes</h3>
              <p className="text-gray-700">
                Test your knowledge with dynamic quizzes that focus on areas where you need the most practice, helping you prepare for exams.
              </p>
            </div>
            
            {/* Feature 3 */}
            <div className="bg-white rounded-xl shadow-sm p-6 hover:shadow-md transition-shadow">
              <div className="bg-indigo-100 w-12 h-12 rounded-lg flex items-center justify-center mb-4">
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-indigo-600">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/>
                  <path d="m9 12 2 2 4-4"/>
                </svg>
              </div>
              <h3 className="text-xl font-bold text-indigo-900 mb-2">Progress Tracking</h3>
              <p className="text-gray-700">
                Visualize your learning journey with detailed progress analytics that show your improvement over time and help set goals.
              </p>
            </div>
          </div>
        </section>

        {/* How It Works Section */}
        <section className="py-16 bg-indigo-50 rounded-3xl p-8 mb-16">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-indigo-900 mb-4">How MindMentor Works</h2>
            <p className="text-lg text-gray-700 max-w-3xl mx-auto">
              Getting started with MindMentor is simple and takes just minutes to begin your personalized learning journey.
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            {/* Step 1 */}
            <div className="text-center">
              <div className="bg-white w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 shadow-sm">
                <span className="text-2xl font-bold text-indigo-600">1</span>
              </div>
              <h3 className="text-xl font-bold text-indigo-900 mb-2">Sign Up</h3>
              <p className="text-gray-700">
                Create your account and set up your academic profile with subjects and learning goals.
              </p>
            </div>
            
            {/* Step 2 */}
            <div className="text-center">
              <div className="bg-white w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 shadow-sm">
                <span className="text-2xl font-bold text-indigo-600">2</span>
              </div>
              <h3 className="text-xl font-bold text-indigo-900 mb-2">Select Subjects</h3>
              <p className="text-gray-700">
                Choose the subjects you want to study from our library of admin-curated educational materials.
              </p>
            </div>
            
            {/* Step 3 */}
            <div className="text-center">
              <div className="bg-white w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 shadow-sm">
                <span className="text-2xl font-bold text-indigo-600">3</span>
              </div>
              <h3 className="text-xl font-bold text-indigo-900 mb-2">Start Learning</h3>
              <p className="text-gray-700">
                Begin interactive lessons tailored to your learning style and academic needs.
              </p>
            </div>
            
            {/* Step 4 */}
            <div className="text-center">
              <div className="bg-white w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 shadow-sm">
                <span className="text-2xl font-bold text-indigo-600">4</span>
              </div>
              <h3 className="text-xl font-bold text-indigo-900 mb-2">Track Progress</h3>
              <p className="text-gray-700">
                Monitor your improvement with detailed analytics and adjust your learning path as needed.
              </p>
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="py-16 text-center">
          <h2 className="text-3xl font-bold text-indigo-900 mb-4">Ready to Transform Your Learning Experience?</h2>
          <p className="text-lg text-gray-700 max-w-3xl mx-auto mb-8">
            Join thousands of students who have improved their grades and confidence with MindMentor's AI-powered tutoring.
          </p>
          <button 
            onClick={() => navigate('/signup')} 
            className="px-8 py-4 bg-indigo-600 text-white font-medium rounded-lg hover:bg-indigo-700 transition-colors text-lg"
          >
            Start Your Free Trial
          </button>
          <p className="text-sm text-gray-500 mt-4">
            No credit card required. Cancel anytime.
          </p>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-indigo-900 text-white py-12">
        <div className="container mx-auto px-4">
          <div className="flex flex-col md:flex-row justify-between mb-8">
            <div className="mb-8 md:mb-0">
              <div className="flex items-center space-x-2 mb-4">
                <div className="bg-white text-indigo-600 p-2 rounded-lg">
                  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-brain">
                    <path d="M9.5 2A2.5 2.5 0 0 1 12 4.5v15a2.5 2.5 0 0 1-4.96.44 2.5 2.5 0 0 1-2.96-3.08 3 3 0 0 1-.34-5.58 2.5 2.5 0 0 1 1.32-4.24 2.5 2.5 0 0 1 1.98-3A2.5 2.5 0 0 1 9.5 2Z"/>
                    <path d="M14.5 2A2.5 2.5 0 0 0 12 4.5v15a2.5 2.5 0 0 0 4.96.44 2.5 2.5 0 0 0 2.96-3.08 3 3 0 0 0 .34-5.58 2.5 2.5 0 0 0-1.32-4.24 2.5 2.5 0 0 0-1.98-3A2.5 2.5 0 0 0 14.5 2Z"/>
                  </svg>
                </div>
                <span className="font-bold text-xl">MindMentor</span>
              </div>
              <p className="text-indigo-200 max-w-xs">
                Empowering students to achieve academic excellence through personalized AI tutoring.
              </p>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-8">
              <div>
                <h4 className="font-bold mb-4">Product</h4>
                <ul className="space-y-2">
                  <li><a href="#" className="text-indigo-200 hover:text-white transition-colors">Features</a></li>
                  <li><a href="#" className="text-indigo-200 hover:text-white transition-colors">Pricing</a></li>
                  <li><a href="#" className="text-indigo-200 hover:text-white transition-colors">Testimonials</a></li>
                  <li><a href="#" className="text-indigo-200 hover:text-white transition-colors">FAQ</a></li>
                </ul>
              </div>
              <div>
                <h4 className="font-bold mb-4">Company</h4>
                <ul className="space-y-2">
                  <li><a href="#" className="text-indigo-200 hover:text-white transition-colors">About</a></li>
                  <li><a href="#" className="text-indigo-200 hover:text-white transition-colors">Blog</a></li>
                  <li><a href="#" className="text-indigo-200 hover:text-white transition-colors">Careers</a></li>
                  <li><a href="#" className="text-indigo-200 hover:text-white transition-colors">Contact</a></li>
                </ul>
              </div>
              <div>
                <h4 className="font-bold mb-4">Legal</h4>
                <ul className="space-y-2">
                  <li><a href="#" className="text-indigo-200 hover:text-white transition-colors">Privacy Policy</a></li>
                  <li><a href="#" className="text-indigo-200 hover:text-white transition-colors">Terms of Service</a></li>
                  <li><a href="#" className="text-indigo-200 hover:text-white transition-colors">Cookie Policy</a></li>
                </ul>
              </div>
            </div>
          </div>
          <div className="border-t border-indigo-800 pt-8">
            <p className="text-indigo-200 text-sm text-center">
              © {new Date().getFullYear()} MindMentor. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
