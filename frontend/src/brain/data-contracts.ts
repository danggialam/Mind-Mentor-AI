/** AssistantCreate */
export interface AssistantCreate {
  /** Name */
  name: string;
  /** Instructions */
  instructions: string;
  /**
   * Model
   * @default "gpt-4o"
   */
  model?: string;
  metadata?: AssistantMetadata;
  /** File Ids */
  file_ids?: string[];
}

/** AssistantMetadata */
export interface AssistantMetadata {
  /** Subjectid */
  subjectId?: string | null;
  /**
   * Gradelevel
   * @default ""
   */
  gradeLevel?: string;
  /**
   * Subjects
   * @default ""
   */
  subjects?: string;
  /** Description */
  description?: string | null;
}

/** AssistantResponse */
export interface AssistantResponse {
  /** Id */
  id: string;
  /** Name */
  name: string;
  /** Instructions */
  instructions: string;
  /** Model */
  model: string;
  metadata: AssistantMetadata;
  /** File Ids */
  file_ids: string[];
  /**
   * Created At
   * @format date-time
   */
  created_at: string;
  /** Openai Assistant Id */
  openai_assistant_id?: string | null;
}

/** Body_upload_file_to_openai_endpoint */
export interface BodyUploadFileToOpenaiEndpoint {
  /**
   * File
   * @format binary
   */
  file: File;
  /** Materialid */
  materialId?: string | null;
  /** Assistantid */
  assistantId?: string | null;
}

/** ChatMessage */
export interface ChatMessage {
  /** Role */
  role: string;
  /** Content */
  content: string;
}

/** DashboardResponse */
export interface DashboardResponse {
  /** Subjects */
  subjects: SubjectProgress[];
  study_streak: StudyStreak;
  quiz_statistics: QuizStatistics;
  /** Weekly Study Sessions */
  weekly_study_sessions: StudySession[];
}

/** HTTPValidationError */
export interface HTTPValidationError {
  /** Detail */
  detail?: ValidationError[];
}

/** HealthResponse */
export interface HealthResponse {
  /** Status */
  status: string;
}

/** LearningRecommendationResponse */
export interface LearningRecommendationResponse {
  /** Recommendations */
  recommendations: object[] | null;
  /** Learning Path */
  learning_path: object | null;
  /** Learning Analysis */
  learning_analysis: object | null;
}

/** MaterialProgress */
export interface MaterialProgress {
  /** Id */
  id: string;
  /** Title */
  title: string;
  /** Type */
  type: string;
  /** Completed */
  completed: boolean;
  /** Last Accessed */
  last_accessed?: string | null;
}

/** MessageContent */
export interface MessageContent {
  /**
   * Type
   * @default "text"
   */
  type?: string;
  /** Text */
  text: string;
}

/** MessageRequest */
export interface MessageRequest {
  /**
   * Role
   * @default "user"
   */
  role?: string;
  /** Content */
  content: string;
  /** File Ids */
  file_ids?: string[];
}

/** MessageResponse */
export interface MessageResponse {
  /** Id */
  id: string;
  /** Thread Id */
  thread_id: string;
  /** Role */
  role: string;
  /** Content */
  content: MessageContent[];
  /** File Ids */
  file_ids: string[];
  /**
   * Created At
   * @format date-time
   */
  created_at: string;
  /** Assistant Id */
  assistant_id?: string | null;
  /** Run Id */
  run_id?: string | null;
  /** Openai Message Id */
  openai_message_id?: string | null;
}

/** QuizStatistics */
export interface QuizStatistics {
  /** Total Quizzes */
  total_quizzes: number;
  /** Quizzes Passed */
  quizzes_passed: number;
  /** Average Score */
  average_score: number;
  /**
   * Recent Scores
   * Recent quiz scores
   */
  recent_scores?: number[];
}

/** RecommendationResponse */
export interface RecommendationResponse {
  /** Recommendations */
  recommendations: object[];
  /** Learning Path */
  learning_path: object;
  /** Learning Analysis */
  learning_analysis: object;
}

/** RunRequest */
export interface RunRequest {
  /** Assistant Id */
  assistant_id: string;
  /** Instructions */
  instructions?: string | null;
  /** Tools */
  tools?: object[];
  /** Metadata */
  metadata?: object;
}

/** RunResponse */
export interface RunResponse {
  /** Id */
  id: string;
  /** Thread Id */
  thread_id: string;
  /** Assistant Id */
  assistant_id: string;
  /** Status */
  status: string;
  /**
   * Created At
   * @format date-time
   */
  created_at: string;
  /** Started At */
  started_at?: string | null;
  /** Completed At */
  completed_at?: string | null;
  /** Instructions */
  instructions?: string | null;
  /** Tools */
  tools: object[];
  /** Metadata */
  metadata: object;
  /** Openai Run Id */
  openai_run_id?: string | null;
}

/**
 * SectionCreate
 * Model for creating a new section
 */
export interface SectionCreate {
  /** Title */
  title: string;
  /** Content */
  content: string;
  /** Topicid */
  topicId?: string | null;
  /** Subjectid */
  subjectId?: string | null;
  /** Id */
  id?: string | null;
}

/**
 * SectionModel
 * Model for a section within a topic
 */
export interface SectionModel {
  /** Id */
  id: string;
  /** Title */
  title: string;
  /** Content */
  content: string;
  /** Topicid */
  topicId?: string | null;
  /** Subjectid */
  subjectId?: string | null;
}

/**
 * SectionResponse
 * Model for section response data
 */
export interface SectionResponse {
  /** Title */
  title: string;
  /** Content */
  content: string;
  /** Topicid */
  topicId: string;
  /** Subjectid */
  subjectId?: string | null;
  /** Id */
  id: string;
  /**
   * Createdat
   * @format date-time
   */
  createdAt: string;
  /**
   * Updatedat
   * @format date-time
   */
  updatedAt: string;
}

/**
 * SectionUpdate
 * Model for updating an existing section
 */
export interface SectionUpdate {
  /** Title */
  title?: string | null;
  /** Content */
  content?: string | null;
}

/** StudySession */
export interface StudySession {
  /** Date */
  date: string;
  /** Minutes Studied */
  minutes_studied: number;
}

/** StudyStreak */
export interface StudyStreak {
  /**
   * Current Streak
   * Current streak in days
   */
  current_streak: number;
  /**
   * Longest Streak
   * Longest streak in days
   */
  longest_streak: number;
  /** Last Study Date */
  last_study_date?: string | null;
}

/** SubjectDetailResponse */
export interface SubjectDetailResponse {
  /** Name */
  name: string;
  /** Description */
  description?: string | null;
  /** Overall Progress */
  overall_progress: number;
  /** Topics */
  topics: TopicProgressDetail[];
  /** Recent Materials */
  recent_materials: MaterialProgress[];
}

/**
 * SubjectListItem
 * Simplified subject data for dropdown lists
 */
export interface SubjectListItem {
  /** Id */
  id: string;
  /** Name */
  name: string;
}

/** SubjectProgress */
export interface SubjectProgress {
  /** Name */
  name: string;
  /**
   * Progress
   * Overall progress percentage for the subject
   */
  progress: number;
  /** Last Studied */
  last_studied?: string | null;
}

/** TestConnectionRequest */
export interface TestConnectionRequest {
  /**
   * Force Refresh
   * @default false
   */
  force_refresh?: boolean;
  /** Api Key */
  api_key?: string;
}

/** TestConnectionResponse */
export interface TestConnectionResponse {
  /** Is Connected */
  is_connected: boolean;
  /** Model */
  model?: string;
  /** Message */
  message?: string;
}

/** ThreadCreate */
export interface ThreadCreate {
  /** Metadata */
  metadata?: object;
  /** Messages */
  messages?: MessageRequest[] | null;
}

/** ThreadResponse */
export interface ThreadResponse {
  /** Id */
  id: string;
  /** Metadata */
  metadata: object;
  /**
   * Created At
   * @format date-time
   */
  created_at: string;
  /** Openai Thread Id */
  openai_thread_id?: string | null;
}

/**
 * TopicCreate
 * Model for creating a new topic
 */
export interface TopicCreate {
  /** Name */
  name: string;
  /** Description */
  description?: string | null;
  /** Subjectid */
  subjectId: string;
  /**
   * Difficulty
   * @default "medium"
   */
  difficulty?: string | null;
  /** Order */
  order?: number | null;
  /**
   * Estimatedminutes
   * @default 30
   */
  estimatedMinutes?: number | null;
  /** Tags */
  tags?: string[] | null;
}

/** TopicProgressDetail */
export interface TopicProgressDetail {
  /** Name */
  name: string;
  /** Description */
  description?: string | null;
  /** Progress */
  progress: number;
  /** Last Studied */
  last_studied?: string | null;
}

/** TopicRecommendationResponse */
export interface TopicRecommendationResponse {
  /** Recommended Topic */
  recommended_topic: object | null;
  /** Recommendation Type */
  recommendation_type: string;
  /** Message */
  message: string;
}

/**
 * TopicResponse
 * Model for topic response data
 */
export interface TopicResponse {
  /** Name */
  name: string;
  /** Description */
  description?: string | null;
  /** Subjectid */
  subjectId: string;
  /**
   * Difficulty
   * @default "medium"
   */
  difficulty?: string | null;
  /** Order */
  order?: number | null;
  /**
   * Estimatedminutes
   * @default 30
   */
  estimatedMinutes?: number | null;
  /** Tags */
  tags?: string[] | null;
  /** Id */
  id: string;
  /**
   * Createdat
   * @format date-time
   */
  createdAt: string;
  /**
   * Updatedat
   * @format date-time
   */
  updatedAt: string;
  /** Sections */
  sections?: SectionModel[] | null;
}

/**
 * TopicUpdate
 * Model for updating an existing topic
 */
export interface TopicUpdate {
  /** Name */
  name?: string | null;
  /** Description */
  description?: string | null;
  /** Difficulty */
  difficulty?: string | null;
  /** Order */
  order?: number | null;
  /** Estimatedminutes */
  estimatedMinutes?: number | null;
  /** Tags */
  tags?: string[] | null;
}

/** ValidationError */
export interface ValidationError {
  /** Location */
  loc: (string | number)[];
  /** Message */
  msg: string;
  /** Error Type */
  type: string;
}

/** ChatRequest */
export interface AppApisAiTutorChatRequest {
  /** Messages */
  messages: ChatMessage[];
  /**
   * Model
   * @default "gpt-3.5-turbo"
   */
  model?: string;
  /**
   * Temperature
   * @default 0.7
   */
  temperature?: number;
  /**
   * Max Tokens
   * @default 800
   */
  max_tokens?: number;
  /** Api Key */
  api_key?: string;
  /**
   * Stream
   * @default true
   */
  stream?: boolean;
}

/** ChatResponse */
export interface AppApisAiTutorChatResponse {
  message: ChatMessage;
  /**
   * Total Tokens
   * @default 0
   */
  total_tokens?: number;
  /**
   * Completion Tokens
   * @default 0
   */
  completion_tokens?: number;
  /**
   * Prompt Tokens
   * @default 0
   */
  prompt_tokens?: number;
}

/** ChatRequest */
export interface AppApisChatTutor2ChatRequest {
  /** Subject */
  subject: string;
  /** Topic */
  topic?: string | null;
  /** Userid */
  userId?: string | null;
  /** Question */
  question?: string | null;
  /** Section */
  section?: string | null;
  /** Grade */
  grade?: string | null;
  /** Action */
  action?: string | null;
  /** Skill Level */
  skill_level?: string | null;
  /**
   * Adaptive
   * @default true
   */
  adaptive?: boolean | null;
}

/** ChatRequest */
export interface AppApisTutorAssistantsChatRequest {
  /** Subjectid */
  subjectId: string;
  /** Message */
  message: string;
  /** Threadid */
  threadId?: string | null;
  /** Userid */
  userId: string;
}

/** ChatResponse */
export interface AppApisTutorAssistantsChatResponse {
  /** Message */
  message: string;
  /** Threadid */
  threadId: string;
}

/** ChatRequest */
export interface AppApisTutorChatNewChatRequest {
  /** Subject */
  subject: string;
  /** Topic */
  topic?: string | null;
  /** Userid */
  userId?: string | null;
  /** Message */
  message?: string | null;
  /** Sessionid */
  sessionId?: string | null;
  /** Gradelevel */
  gradeLevel?: string | null;
}

export type CheckHealthData = HealthResponse;

export type UploadFileToOpenaiEndpointData = any;

export type UploadFileToOpenaiEndpointError = HTTPValidationError;

export type CreateThreadEndpointV1Data = ThreadResponse;

export type CreateThreadEndpointV1Error = HTTPValidationError;

export interface CreateMessageEndpointV1Params {
  /** Thread Id */
  threadId: string;
}

export type CreateMessageEndpointV1Data = MessageResponse;

export type CreateMessageEndpointV1Error = HTTPValidationError;

export interface ListMessagesEndpointV1Params {
  /**
   * Limit
   * @default 100
   */
  limit?: number;
  /** Thread Id */
  threadId: string;
}

/** Response List Messages Endpoint V1 */
export type ListMessagesEndpointV1Data = MessageResponse[];

export type ListMessagesEndpointV1Error = HTTPValidationError;

export interface CreateRunEndpointV1Params {
  /** Thread Id */
  threadId: string;
}

export type CreateRunEndpointV1Data = RunResponse;

export type CreateRunEndpointV1Error = HTTPValidationError;

export interface GetRunEndpointV1Params {
  /** Thread Id */
  threadId: string;
  /** Run Id */
  runId: string;
}

export type GetRunEndpointV1Data = RunResponse;

export type GetRunEndpointV1Error = HTTPValidationError;

export interface GetThreadEndpointV1Params {
  /** Thread Id */
  threadId: string;
}

export type GetThreadEndpointV1Data = ThreadResponse;

export type GetThreadEndpointV1Error = HTTPValidationError;

/** Response List Assistants Endpoint V1 */
export type ListAssistantsEndpointV1Data = AssistantResponse[];

export type CreateAssistantEndpointV1Data = AssistantResponse;

export type CreateAssistantEndpointV1Error = HTTPValidationError;

export interface GetAssistantEndpointV1Params {
  /** Assistant Id */
  assistantId: string;
}

export type GetAssistantEndpointV1Data = AssistantResponse;

export type GetAssistantEndpointV1Error = HTTPValidationError;

export interface DeleteAssistantEndpointV1Params {
  /** Assistant Id */
  assistantId: string;
}

export type DeleteAssistantEndpointV1Data = any;

export type DeleteAssistantEndpointV1Error = HTTPValidationError;

export type TestOpenaiConnectionData = TestConnectionResponse;

export type TestOpenaiConnectionError = HTTPValidationError;

export type ChatWithTutorData = AppApisAiTutorChatResponse;

export type ChatWithTutorError = HTTPValidationError;

export interface GetSubjectDetailParams {
  /**
   * User Id
   * Firebase user ID
   */
  user_id: string;
  /**
   * Subject Name
   * Subject name
   */
  subject_name: string;
}

export type GetSubjectDetailData = SubjectDetailResponse;

export type GetSubjectDetailError = HTTPValidationError;

export interface GetDashboardDataParams {
  /**
   * User Id
   * Firebase user ID
   */
  user_id: string;
}

export type GetDashboardDataData = DashboardResponse;

export type GetDashboardDataError = HTTPValidationError;

/** Response Diagnose Topics Storage */
export type DiagnoseTopicsStorageData = object;

/** Response Diagnose Topics Storage2 */
export type DiagnoseTopicsStorage2Data = object;

export type CreateTopicData = TopicResponse;

export type CreateTopicError = HTTPValidationError;

export interface GetTopicParams {
  /**
   * Topic Id
   * The ID of the topic to get
   */
  topicId: string;
}

export type GetTopicData = TopicResponse;

export type GetTopicError = HTTPValidationError;

export interface UpdateTopicParams {
  /**
   * Topic Id
   * The ID of the topic to update
   */
  topicId: string;
}

export type UpdateTopicData = TopicResponse;

export type UpdateTopicError = HTTPValidationError;

export interface DeleteTopicParams {
  /**
   * Topic Id
   * The ID of the topic to delete
   */
  topicId: string;
}

export type DeleteTopicData = any;

export type DeleteTopicError = HTTPValidationError;

/** Response List Subjects For Dropdown */
export type ListSubjectsForDropdownData = SubjectListItem[];

export interface GetRecommendedTopicsParams {
  /**
   * Userid
   * User ID
   */
  userId: string;
  /**
   * Subjectid
   * Subject ID
   */
  subjectId: string;
}

export type GetRecommendedTopicsData = TopicRecommendationResponse;

export type GetRecommendedTopicsError = HTTPValidationError;

export interface GetLearningRecommendationsParams {
  /**
   * Userid
   * User ID
   */
  userId: string;
  /** Topicid */
  topicId: string;
}

export type GetLearningRecommendationsData = RecommendationResponse;

export type GetLearningRecommendationsError = HTTPValidationError;

export interface GetLearningPathParams {
  /**
   * Userid
   * User ID
   */
  userId: string;
  /**
   * Currentsection
   * Current section identifier
   */
  currentSection?: string | null;
  /** Topicid */
  topicId: string;
}

export type GetLearningPathData = RecommendationResponse;

export type GetLearningPathError = HTTPValidationError;

export type ChatWithAssistantData = AppApisTutorAssistantsChatResponse;

export type ChatWithAssistantError = HTTPValidationError;

/** Response Sync Topic Sections */
export type SyncTopicSectionsData = object;

export type ChatWithTutor2Data = any;

export type ChatWithTutor2Error = HTTPValidationError;

export interface GetRecommendedTopicsApiParams {
  /**
   * Userid
   * User ID
   */
  userId: string;
  /**
   * Subjectid
   * Subject ID
   */
  subjectId: string;
}

export type GetRecommendedTopicsApiData = TopicRecommendationResponse;

export type GetRecommendedTopicsApiError = HTTPValidationError;

export interface GetLearningRecommendationsApiParams {
  /**
   * Userid
   * User ID
   */
  userId: string;
  /**
   * Topicid
   * Topic ID
   */
  topicId: string;
}

export type GetLearningRecommendationsApiData = LearningRecommendationResponse;

export type GetLearningRecommendationsApiError = HTTPValidationError;

export interface GetLearningPathApiParams {
  /**
   * Userid
   * User ID
   */
  userId: string;
  /**
   * Topicid
   * Topic ID
   */
  topicId: string;
  /**
   * Currentsection
   * Current section identifier
   */
  currentSection?: string | null;
}

export type GetLearningPathApiData = LearningRecommendationResponse;

export type GetLearningPathApiError = HTTPValidationError;

export interface GetLearningRecommendationsV2Params {
  /**
   * Userid
   * User ID
   */
  userId: string;
  /**
   * Topicid
   * Topic ID
   */
  topicId: string;
}

export type GetLearningRecommendationsV2Data = LearningRecommendationResponse;

export type GetLearningRecommendationsV2Error = HTTPValidationError;

/** Response Diagnose Section Storage */
export type DiagnoseSectionStorageData = object;

export interface GetSectionsParams {
  /**
   * Topic Id
   * The ID of the topic to get sections for
   */
  topicId: string;
}

/** Response Get Sections */
export type GetSectionsData = SectionResponse[];

export type GetSectionsError = HTTPValidationError;

export interface CreateSectionParams {
  /**
   * Topic Id
   * The ID of the topic to create a section for
   */
  topicId: string;
}

export type CreateSectionData = SectionResponse;

export type CreateSectionError = HTTPValidationError;

export interface UpdateSectionParams {
  /** Topic Id */
  topicId: string;
  /** Section Id */
  sectionId: string;
}

export type UpdateSectionData = SectionResponse;

export type UpdateSectionError = HTTPValidationError;

export type ChatWithTutor22Data = any;

export type ChatWithTutor22Error = HTTPValidationError;
