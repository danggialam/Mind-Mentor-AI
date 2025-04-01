import React from 'react';

interface StudySession {
  date: string;
  minutesStudied: number;
}

interface Props {
  weeklyProgress: StudySession[];
  streakDays: number;
  totalQuizzes: number;
  quizzesPassed: number;
}

export const ProgressTracker: React.FC<Props> = ({ 
  weeklyProgress, 
  streakDays, 
  totalQuizzes, 
  quizzesPassed 
}) => {
  // Calculate the quiz pass rate
  const passRate = totalQuizzes > 0 ? Math.round((quizzesPassed / totalQuizzes) * 100) : 0;

  // Get today's date and the past 7 days
  const today = new Date();
  const last7Days = Array.from({length: 7}, (_, i) => {
    const date = new Date(today);
    date.setDate(today.getDate() - i);
    return date.toISOString().split('T')[0]; // Format as YYYY-MM-DD
  }).reverse();

  // Map study data to the last 7 days
  const formattedWeeklyData = last7Days.map(date => {
    const sessionForDay = weeklyProgress.find(session => session.date === date);
    return {
      date,
      minutesStudied: sessionForDay ? sessionForDay.minutesStudied : 0,
      dayName: new Date(date).toLocaleDateString('en-US', { weekday: 'short' })
    };
  });

  // Calculate max minutes for chart scaling
  const maxMinutes = Math.max(...formattedWeeklyData.map(d => d.minutesStudied), 30);

  return (
    <div className="bg-white rounded-lg shadow-sm overflow-hidden border border-gray-100">
      <div className="p-5">
        <h2 className="text-lg font-semibold text-gray-800 mb-1">My Progress</h2>
        <p className="text-sm text-gray-500 mb-4">Track your learning journey</p>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="bg-indigo-50 rounded-lg p-4 flex items-center">
            <div className="bg-indigo-100 rounded-full p-3 mr-4">
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-indigo-700">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                <polyline points="22 4 12 14.01 9 11.01"></polyline>
              </svg>
            </div>
            <div>
              <p className="text-xs text-indigo-700 font-medium">Study Streak</p>
              <p className="text-xl font-bold text-gray-800">{streakDays} days</p>
            </div>
          </div>
          
          <div className="bg-green-50 rounded-lg p-4 flex items-center">
            <div className="bg-green-100 rounded-full p-3 mr-4">
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-green-700">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                <polyline points="22 4 12 14.01 9 11.01"></polyline>
              </svg>
            </div>
            <div>
              <p className="text-xs text-green-700 font-medium">Quizzes Completed</p>
              <p className="text-xl font-bold text-gray-800">{totalQuizzes}</p>
            </div>
          </div>
          
          <div className="bg-purple-50 rounded-lg p-4 flex items-center">
            <div className="bg-purple-100 rounded-full p-3 mr-4">
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-purple-700">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                <polyline points="22 4 12 14.01 9 11.01"></polyline>
              </svg>
            </div>
            <div>
              <p className="text-xs text-purple-700 font-medium">Quiz Pass Rate</p>
              <p className="text-xl font-bold text-gray-800">{passRate}%</p>
            </div>
          </div>
        </div>
        
        <h3 className="text-sm font-medium text-gray-700 mb-3">Study Time (Past Week)</h3>
        <div className="flex items-end space-x-2 h-32">
          {formattedWeeklyData.map((day, index) => {
            const height = day.minutesStudied > 0 ? (day.minutesStudied / maxMinutes) * 100 : 0;
            const isToday = index === formattedWeeklyData.length - 1;
            return (
              <div key={day.date} className="flex flex-col items-center flex-1">
                <div className="w-full flex justify-center mb-1">
                  <div 
                    className={`rounded-t-sm w-full max-w-[30px] ${isToday ? 'bg-indigo-600' : 'bg-indigo-400'}`} 
                    style={{ height: `${height}%` }}
                  ></div>
                </div>
                <div className="text-xs text-gray-500">{day.dayName}</div>
              </div>
            );
          })}
        </div>
        
        <div className="mt-4 pt-4 border-t border-gray-100">
          <a href="/progress" className="text-indigo-600 hover:text-indigo-800 text-sm font-medium inline-flex items-center">
            View detailed progress
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="ml-1">
              <polyline points="9 18 15 12 9 6"></polyline>
            </svg>
          </a>
        </div>
      </div>
    </div>
  );
};
