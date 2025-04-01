import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { useTutorChatStore } from "../utils/tutorChatStore";
import { useAuthStore } from "../utils/authStore";

interface LearningDashboardProps {
  userId?: string;
  topicId?: string;
  subjectId?: string;
}

const LearningDashboard: React.FC<LearningDashboardProps> = ({
  userId,
  topicId,
  subjectId,
}) => {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const currentUserId = userId || (user?.uid ?? "");
  const {
    getLearningAnalytics,
    getLearningPath,
    getRecommendedNextTopics,
    learningStreak,
  } = useTutorChatStore();

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [recommendations, setRecommendations] = useState<any>(null);
  const [learningPath, setLearningPath] = useState<any>(null);
  const [nextTopics, setNextTopics] = useState<any>(null);

  useEffect(() => {
    const fetchData = async () => {
      if (!currentUserId) return;

      setIsLoading(true);

      try {
        // If we have a topic ID, get analytics for that topic
        if (topicId) {
          const analytics = await getLearningAnalytics(currentUserId, topicId);
          if (analytics) {
            setRecommendations(analytics);
          }

          const path = await getLearningPath(currentUserId, topicId);
          if (path) {
            setLearningPath(path);
          }
        }

        // If we have a subject ID, get recommended topics
        if (subjectId) {
          const topics = await getRecommendedNextTopics(currentUserId, subjectId);
          if (topics) {
            setNextTopics(topics);
          }
        }
      } catch (error) {
        console.error("Error fetching learning data:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [currentUserId, topicId, subjectId, getLearningAnalytics, getLearningPath, getRecommendedNextTopics]);

  const handleStartTopic = (topicId: string) => {
    navigate(`/chat?topic=${topicId}`);
  };

  return (
    <Card className="p-4 w-full max-w-4xl mx-auto bg-white shadow-md rounded-lg">
      <h2 className="text-xl font-semibold mb-4">Learning Dashboard</h2>

      {isLoading ? (
        <div className="flex justify-center py-8">
          <div className="animate-pulse flex space-x-4">
            <div className="rounded-full bg-slate-200 h-10 w-10"></div>
            <div className="flex-1 space-y-6 py-1">
              <div className="h-2 bg-slate-200 rounded"></div>
              <div className="space-y-3">
                <div className="grid grid-cols-3 gap-4">
                  <div className="h-2 bg-slate-200 rounded col-span-2"></div>
                  <div className="h-2 bg-slate-200 rounded col-span-1"></div>
                </div>
                <div className="h-2 bg-slate-200 rounded"></div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <Tabs defaultValue="insights" className="w-full">
          <TabsList className="mb-4 w-full">
            <TabsTrigger value="insights" className="flex-1">Learning Insights</TabsTrigger>
            <TabsTrigger value="recommendations" className="flex-1">Recommendations</TabsTrigger>
            <TabsTrigger value="progress" className="flex-1">Progress</TabsTrigger>
          </TabsList>

          <TabsContent value="insights" className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card className="p-4 bg-blue-50 border border-blue-100">
                <h3 className="font-medium text-lg">Learning Streak</h3>
                <div className="text-3xl font-bold text-blue-600 mt-2">{learningStreak || 0} days</div>
                <p className="text-sm text-slate-600 mt-1">Keep it going!</p>
              </Card>

              <Card className="p-4 bg-green-50 border border-green-100">
                <h3 className="font-medium text-lg">Understanding Level</h3>
                <div className="text-3xl font-bold text-green-600 mt-2">
                  {recommendations?.learning_analysis?.understanding_level || "Beginner"}
                </div>
                <p className="text-sm text-slate-600 mt-1">Based on your interactions</p>
              </Card>

              <Card className="p-4 bg-purple-50 border border-purple-100">
                <h3 className="font-medium text-lg">Estimated Completion</h3>
                <div className="text-3xl font-bold text-purple-600 mt-2">
                  {learningPath?.learning_path?.estimated_completion?.value || 0}{" "}
                  {learningPath?.learning_path?.estimated_completion?.unit || "days"}
                </div>
                <p className="text-sm text-slate-600 mt-1">At your current pace</p>
              </Card>
            </div>

            {recommendations?.learning_analysis && (
              <Card className="p-4 border">
                <h3 className="font-medium text-lg mb-2">Learning Analysis</h3>
                <div className="space-y-4">
                  {recommendations.learning_analysis.strengths?.length > 0 && (
                    <div>
                      <h4 className="text-sm font-medium text-green-700">Strengths</h4>
                      <div className="flex flex-wrap gap-2 mt-2">
                        {recommendations.learning_analysis.strengths.map((strength: string, i: number) => (
                          <Badge key={i} variant="outline" className="bg-green-50 text-green-700 border-green-200">
                            {strength}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {recommendations.learning_analysis.challenges?.length > 0 && (
                    <div>
                      <h4 className="text-sm font-medium text-amber-700">Areas for Improvement</h4>
                      <div className="flex flex-wrap gap-2 mt-2">
                        {recommendations.learning_analysis.challenges.map((challenge: string, i: number) => (
                          <Badge key={i} variant="outline" className="bg-amber-50 text-amber-700 border-amber-200">
                            {challenge}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="recommendations" className="space-y-4">
            {recommendations?.recommendations?.length > 0 ? (
              <div className="space-y-4">
                {recommendations.recommendations.map((rec: any, index: number) => (
                  <Card key={index} className="p-4 border">
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="flex items-center space-x-2">
                          <h3 className="font-medium text-lg">{rec.title}</h3>
                          {rec.priority && (
                            <Badge
                              className={`
                                ${rec.priority === "high" ? "bg-red-100 text-red-800 border-red-200" : ""}
                                ${rec.priority === "medium" ? "bg-amber-100 text-amber-800 border-amber-200" : ""}
                                ${rec.priority === "low" ? "bg-blue-100 text-blue-800 border-blue-200" : ""}
                              `}
                            >
                              {rec.priority}
                            </Badge>
                          )}
                        </div>
                        <p className="text-slate-600 mt-1">{rec.description}</p>
                      </div>
                    </div>
                    {rec.url && (
                      <Button variant="link" className="p-0 h-auto mt-2" asChild>
                        <a href={rec.url} target="_blank" rel="noopener noreferrer">
                          View Resource
                        </a>
                      </Button>
                    )}
                  </Card>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-slate-500">
                <p>No personalized recommendations available yet.</p>
                <p className="text-sm">Continue learning to generate personalized insights.</p>
              </div>
            )}

            {nextTopics && nextTopics.recommended_topic && (
              <Card className="p-4 mt-6 border-2 border-blue-200 bg-blue-50">
                <h3 className="font-medium text-lg">Recommended Next Topic</h3>
                <p className="text-slate-600 mt-1">{nextTopics.message}</p>
                <Button
                  className="mt-4"
                  onClick={() => handleStartTopic(nextTopics.recommended_topic.id)}
                >
                  Start Learning
                </Button>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="progress" className="space-y-4">
            {learningPath?.learning_path?.next_steps?.length > 0 && (
              <Card className="p-4 border">
                <h3 className="font-medium text-lg mb-2">Your Learning Path</h3>
                <div className="space-y-4">
                  {learningPath.learning_path.next_steps.map((step: string, index: number) => (
                    <div key={index} className="flex items-center space-x-3">
                      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-semibold">
                        {index + 1}
                      </div>
                      <div className="flex-1">
                        <p className="text-slate-700">{step}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            )}

            <Card className="p-4 border">
              <h3 className="font-medium text-lg mb-2">
                Difficulty Adjustment:{" "}
                <span className="text-blue-600">
                  {learningPath?.learning_path?.difficulty_adjustment || "same"}
                </span>
              </h3>
              <p className="text-slate-600 mb-4">
                Based on your performance, we've adjusted the content difficulty.
              </p>

              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-slate-500">Easier</span>
                  <span className="text-sm text-slate-500">Harder</span>
                </div>
                <div className="relative h-2 bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className="absolute top-0 left-0 h-full bg-blue-500"
                    style={{
                      width:
                        learningPath?.learning_path?.difficulty_adjustment === "easier"
                          ? "30%"
                          : learningPath?.learning_path?.difficulty_adjustment === "same"
                          ? "50%"
                          : "70%",
                    }}
                  ></div>
                </div>
              </div>
            </Card>
          </TabsContent>
        </Tabs>
      )}
    </Card>
  );
};

export default LearningDashboard;
