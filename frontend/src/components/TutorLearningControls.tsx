import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface Props {
  onActionClick: (action: string) => void;
  onNextSection: () => void;
  currentSection: string;
  sectionsCompleted: number;
  totalSections: number;
  topicInfo: any | null;
  isLastSection: boolean;
  sectionProgress?: any;
  skillLevel?: string;
  onToggleAdaptive?: () => void;
  adaptiveLearning?: boolean;
  onSetSkillLevel?: (level: string) => void;
  // New analytics props
  learningStreak?: number;
  quizScores?: number[];
  sessionDuration?: number;
  lastLearningDate?: string | null;
  quizAverage?: number;
}

export const TutorLearningControls: React.FC<Props> = ({
  onActionClick,
  onNextSection,
  currentSection,
  sectionsCompleted,
  totalSections,
  topicInfo,
  isLastSection,
  sectionProgress,
  skillLevel = 'intermediate',
  onToggleAdaptive,
  adaptiveLearning = true,
  onSetSkillLevel,
  // New props with defaults
  learningStreak = 0,
  quizScores = [],
  sessionDuration = 0,
  lastLearningDate = null,
  quizAverage = 0
}) => {
  // Get the section details if available
  const currentSectionData = topicInfo?.sections?.find((s: any) => s.id === currentSection);
  const sectionTitle = currentSectionData?.title || `Section ${currentSection.split('-')[1]}`;
  
  const progressPercentage = totalSections > 0 ? (sectionsCompleted / totalSections) * 100 : 0;
  
  // Section completion percentage from the API if available
  const sectionCompletionPercentage = sectionProgress?.completion_percentage || 0;
  
  // Add recommendations based on section progress
  const recommendation = sectionProgress?.recommendation || "continue_section";
  const masteryLevel = sectionProgress?.mastery_level || "in_progress";
  
  const [activeTab, setActiveTab] = useState("controls");
  
  // Show an animated recommendation badge
  const [showRecommendation, setShowRecommendation] = useState(true);
  
  // Animation for learning insights
  const [highlightInsights, setHighlightInsights] = useState(false);
  
  // Hide the recommendation after a few seconds
  useEffect(() => {
    if (recommendation) {
      setShowRecommendation(true);
      const timer = setTimeout(() => {
        setShowRecommendation(false);
      }, 10000);
      return () => clearTimeout(timer);
    }
  }, [recommendation]);
  
  // Periodically highlight the insights tab to draw attention
  useEffect(() => {
    // Only show the animation if we have learning insights and not already on insights tab
    const shouldHighlight = (!!sectionProgress || !!topicInfo?.sections) && activeTab !== "insights";
    if (shouldHighlight) {
      const interval = setInterval(() => {
        setHighlightInsights(true);
        setTimeout(() => setHighlightInsights(false), 2000);
      }, 30000); // Highlight every 30 seconds
      return () => clearInterval(interval);
    }
  }, [sectionProgress, topicInfo, activeTab]);
  
  // Get advanced insights if available
  // Check if we have enough data to show the learning insights tab
  const hasLearningInsights = !!(sectionProgress || learningStreak > 0 || quizScores?.length > 0 || (topicInfo?.sections && topicInfo.sections.length > 0));
  
  return (
    <div className="space-y-4 mt-4 pt-4 border-t border-gray-200">
      {/* Animated recommendation notification */}
      {showRecommendation && recommendation && (
        <div className="mb-3 animate-pulse bg-green-50 border border-green-200 rounded-lg p-2 text-sm shadow-sm">
          <div className="flex items-center">
            <div className="h-2 w-2 rounded-full bg-green-400 mr-2"></div>
            <p className="text-green-700 font-medium">
              {recommendation === 'next_section' ? 'Ready for next section!' : 
               recommendation === 'take_quiz' ? 'Try a quiz to check your understanding' :
               'Continue exploring this section'}
            </p>
          </div>
        </div>
      )}
      
      {hasLearningInsights && (
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <div className="flex justify-between items-center mb-2">
            <h3 className="text-sm font-medium text-gray-700">Learning Dashboard</h3>
            {sectionProgress?.completion_percentage >= 80 && (
              <span className="text-xs bg-green-100 text-green-800 px-2 py-0.5 rounded-full">
                {sectionProgress?.completion_percentage}% Complete
              </span>
            )}
          </div>
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="controls">Learning Controls</TabsTrigger>
            <TabsTrigger 
              value="insights" 
              className={highlightInsights ? "animate-pulse bg-blue-50" : ""}
              onClick={() => setHighlightInsights(false)}
            >
              <span className="flex items-center">
                Study Insights
                {sectionProgress?.mastery_level === "mastered" && (
                  <span className="ml-1 h-2 w-2 rounded-full bg-green-500"></span>
                )}
              </span>
            </TabsTrigger>
          </TabsList>
          <TabsContent value="controls" className="pt-4">
      {/* Adaptive learning toggle */}
      {onToggleAdaptive && (
        <div className="flex items-center justify-between text-sm px-2 py-1 bg-gray-50 rounded-md">
          <span className="text-gray-700 font-medium">Adaptive Learning</span>
          <button 
            onClick={onToggleAdaptive}
            className={`px-2 py-1 rounded-md text-xs font-medium ${adaptiveLearning ? 'bg-green-100 text-green-800' : 'bg-gray-200 text-gray-700'}`}
            aria-label="Toggle adaptive learning"
          >
            {adaptiveLearning ? 'On' : 'Off'}
          </button>
        </div>
      )}
      {/* Section progress tracking */}
      {topicInfo && topicInfo.sections && (
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="font-medium">{sectionTitle}</span>
            <span className="text-muted-foreground">
              {sectionsCompleted} of {totalSections} sections completed
            </span>
          </div>
          <Progress value={progressPercentage} />
          
          {/* Individual section progress */}
          {sectionProgress && (
            <div className="mt-3 text-xs p-2 bg-blue-50 rounded-md">
              <div className="flex justify-between">
                <span className="text-gray-600">Current section progress:</span>
                <span className="font-medium">{sectionCompletionPercentage}%</span>
              </div>
              <Progress value={sectionCompletionPercentage} className="h-1 mt-1" />
              
              {/* Mastery level indicator */}
              {masteryLevel && (
                <div className="mt-1 flex justify-between">
                  <span className="text-gray-600">Mastery:</span>
                  <span className={`font-medium ${masteryLevel === 'mastered' ? 'text-green-600' : masteryLevel === 'completed' ? 'text-blue-600' : 'text-amber-600'}`}>
                    {masteryLevel.replace('_', ' ').toUpperCase()}
                  </span>
                </div>
              )}
            </div>
          )}
        </div>
      )}
      
      {/* Skill level selector (only show if adaptiveLearning is off) */}
      {onSetSkillLevel && !adaptiveLearning && (
        <div className="flex gap-2 flex-wrap mb-2">
          <button 
            onClick={() => onSetSkillLevel('beginner')}
            className={`px-2 py-1 text-xs rounded-full ${skillLevel === 'beginner' ? 'bg-blue-100 text-blue-800' : 'bg-gray-100 text-gray-800'}`}
          >
            Beginner
          </button>
          <button 
            onClick={() => onSetSkillLevel('intermediate')}
            className={`px-2 py-1 text-xs rounded-full ${skillLevel === 'intermediate' ? 'bg-blue-100 text-blue-800' : 'bg-gray-100 text-gray-800'}`}
          >
            Intermediate
          </button>
          <button 
            onClick={() => onSetSkillLevel('advanced')}
            className={`px-2 py-1 text-xs rounded-full ${skillLevel === 'advanced' ? 'bg-blue-100 text-blue-800' : 'bg-gray-100 text-gray-800'}`}
          >
            Advanced
          </button>
        </div>
      )}
      
      {/* Learning action buttons */}
      <div className="flex flex-wrap gap-2 mt-3">
        <Button 
          variant="outline" 
          size="sm"
          onClick={() => onActionClick('recap')}
          aria-label="Recap current topic"
        >
          Recap
        </Button>
        <Button 
          variant="outline" 
          size="sm"
          onClick={() => onActionClick('examples')}
          aria-label="Show examples"
        >
          Examples
        </Button>
        <Button 
          variant="outline" 
          size="sm"
          onClick={() => onActionClick('quiz')}
          aria-label="Take a quiz"
        >
          Quiz me
        </Button>
        <Button 
          variant="outline" 
          size="sm"
          onClick={() => onActionClick('continue')}
          aria-label="Continue with topic"
        >
          Continue
        </Button>
        {!isLastSection && (
          <Button 
            variant="secondary" 
            size="sm"
            onClick={onNextSection}
            aria-label="Proceed to next section"
          >
            Next section
          </Button>
        )}
      </div>
      
      {/* Personalized recommendation button */}
      {recommendation && (
        <div>
          {recommendation === 'next_section' && !isLastSection ? (
            <Button 
              variant="default" 
              size="sm"
              className="w-full bg-green-600 hover:bg-green-700"
              onClick={onNextSection}
            >
              Continue to Next Section
            </Button>
          ) : recommendation === 'take_quiz' ? (
            <Button 
              variant="default" 
              size="sm"
              className="w-full bg-amber-600 hover:bg-amber-700"
              onClick={() => onActionClick('quiz')}
            >
              Take Quiz to Progress
            </Button>
          ) : recommendation === 'continue_section' ? (
            <Button 
              variant="default" 
              size="sm"
              className="w-full"
              onClick={() => onActionClick('continue')}
            >
              Continue Learning
            </Button>
          ) : (
            <Button 
              variant="default" 
              size="sm"
              className="w-full"
              onClick={() => onActionClick('start')}
            >
              Let's go!
            </Button>
          )}
        </div>
      )}
      
      {/* Learning help options */}
      <div className="flex gap-2">
        <Button 
          variant="outline" 
          size="sm"
          className="flex-1 bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100"
          onClick={() => onActionClick('explain_simpler')}
        >
          Explain Simpler
        </Button>
        <Button 
          variant="outline" 
          size="sm"
          className="flex-1 bg-indigo-50 text-indigo-700 border-indigo-200 hover:bg-indigo-100"
          onClick={() => onActionClick('challenge_me')}
        >
          Challenge Me
        </Button>
      </div>
          </TabsContent>
          
          <TabsContent value="insights" className="pt-4">
            <Card className="border-blue-100 shadow-sm">
              <CardHeader className="pb-2">
                <CardTitle className="text-lg flex items-center gap-2">
                <span>Learning Analytics</span>
                {sectionCompletionPercentage > 0 && (
                  <div className="flex items-center gap-1">
                    <div className="h-2 w-2 rounded-full bg-blue-400 animate-pulse"></div>
                    <span className="text-xs text-blue-600">{sectionCompletionPercentage}%</span>
                  </div>
                )}
              </CardTitle>
                <CardDescription>
                  {learningStreak > 1 ? 
                    `${learningStreak} day learning streak! Keep it up!` : 
                    'Your progress and personalized insights'}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {/* Learning streak */}
                  {(learningStreak || sectionsCompleted > 0) && (
                    <div className="bg-gradient-to-r from-amber-50 to-amber-100 rounded-md p-2 border border-amber-200">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-amber-800">Learning Streak</span>
                        <span className="text-xs font-bold text-amber-900">
                          {learningStreak || sectionsCompleted} {(learningStreak || sectionsCompleted) > 1 ? 'days' : 'day'}
                        </span>
                      </div>
                      {lastLearningDate && (
                        <div className="text-xs mt-1 text-amber-700">
                          Last activity: {new Date(lastLearningDate).toLocaleDateString()}
                        </div>
                      )}
                    </div>
                  )}
                  {/* Section progress */}
                  <div className="animate-in fade-in duration-300">
                    <h4 className="font-medium text-sm mb-2">Current Section Progress</h4>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="flex items-center gap-1">
                        {sectionProgress?.completion_percentage || 0}% complete
                        {sectionProgress?.completion_percentage >= 90 && (
                          <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-green-100 text-xs text-green-700">✓</span>
                        )}
                      </span>
                      <span className="text-muted-foreground">
                        {sectionProgress?.mastery_level === 'mastered' ? 'Mastered!' : 
                         sectionProgress?.mastery_level === 'completed' ? 'Completed' : 'In Progress'}
                      </span>
                    </div>
                    <Progress 
                      value={sectionProgress?.completion_percentage || 0} 
                      className={`h-2 ${sectionProgress?.completion_percentage >= 80 ? 'bg-green-100' : 'bg-blue-100'}`} 
                    />
                  </div>
                  
                  {/* Skill analysis */}
                  <div>
                    <h4 className="font-medium text-sm mb-2">Learning Profile</h4>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="text-xs">
                        <span className="text-muted-foreground">Your Level:</span>
                        <Badge variant="outline" className="ml-2">
                          {skillLevel || 'intermediate'}
                        </Badge>
                      </div>
                      <div className="text-xs">
                        <span className="text-muted-foreground">Adaptive:</span>
                        <Badge variant="outline" className={`ml-2 ${adaptiveLearning ? 'bg-green-50 text-green-700' : ''}`}>
                          {adaptiveLearning ? 'Active' : 'Off'}
                        </Badge>
                      </div>
                    </div>
                    
                    {/* Add quiz performance if we have scores */}
                    {quizScores && quizScores.length > 0 && (
                      <div className="mt-3 text-xs pt-2 border-t border-gray-100">
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Quiz Performance:</span>
                          <span className={`font-medium ${quizAverage >= 70 ? 'text-green-600' : quizAverage >= 40 ? 'text-amber-600' : 'text-red-600'}`}>
                            {Math.round(quizAverage)}%
                          </span>
                        </div>
                        
                        {/* Simple sparkline for quiz scores */}
                        <div className="flex items-end h-8 gap-[2px] mt-1">
                          {quizScores.map((score, i) => (
                            <div 
                              key={i} 
                              className={`w-3 ${score >= 70 ? 'bg-green-400' : score >= 40 ? 'bg-amber-400' : 'bg-red-400'}`}
                              style={{ height: `${Math.max(10, score)}%` }}
                              title={`Quiz score: ${score}%`}
                            />
                          ))}
                        </div>
                      </div>
                    )}
                    
                    {/* Study time tracking */}
                    {sessionDuration > 0 && (
                      <div className="mt-2 text-xs">
                        <span className="text-muted-foreground">Study time:</span>
                        <span className="ml-2 font-medium">{sessionDuration} min.</span>
                      </div>
                    )}
                  </div>
                  
                  {/* Overall topic progress */}
                  {topicInfo?.sections && (
                    <div>
                      <h4 className="font-medium text-sm mb-2">Topic Progress</h4>
                      <div className="flex justify-between text-xs mb-1">
                        <span>{sectionsCompleted} of {totalSections} sections</span>
                        <span className="text-muted-foreground">
                          {Math.round((sectionsCompleted / totalSections) * 100)}% complete
                        </span>
                      </div>
                      <Progress value={(sectionsCompleted / totalSections) * 100} className="h-2" />
                  
                  {/* Section completion markers */}
                  <div className="flex justify-between mt-2">
                    {Array(totalSections).fill(0).map((_, idx) => (
                      <div 
                        key={idx} 
                        className={`h-3 w-3 rounded-full ${idx < sectionsCompleted ? 'bg-green-500' : 'bg-gray-200'}`}
                        title={`Section ${idx+1}`}
                      />
                    ))}
                  </div>
                    </div>
                  )}
                  
                  {/* Personalized recommendation */}
                  {sectionProgress?.recommendation && (
                    <div className="bg-blue-50 p-3 rounded-md border border-blue-100 shadow-sm mt-3 animate-in slide-in-from-bottom duration-500">
                      <h4 className="font-medium text-sm mb-1 text-blue-800">Recommended Next Step</h4>
                      <p className="text-xs text-blue-600">
                        {sectionProgress.recommendation === 'next_section' ? 
                          "You're ready to advance to the next section!" : 
                         sectionProgress.recommendation === 'take_quiz' ? 
                          "Take a quiz to check your understanding before moving on." : 
                          "Continue exploring this section to build your knowledge."}
                      </p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      )}
      
      {!hasLearningInsights && (
        <div className="space-y-4">
          {/* Simplified controls for non-section based learning */}
          <div className="flex flex-wrap gap-2">
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => onActionClick('recap')}
            >
              Recap
            </Button>
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => onActionClick('examples')}
            >
              Examples
            </Button>
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => onActionClick('quiz')}
            >
              Quiz me
            </Button>
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => onActionClick('continue')}
            >
              Continue
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};
