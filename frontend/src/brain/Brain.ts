import {
  AppApisAiTutorChatRequest,
  AppApisChatTutor2ChatRequest,
  AppApisTutorAssistantsChatRequest,
  AppApisTutorChatNewChatRequest,
  AssistantCreate,
  BodyUploadFileToOpenaiEndpoint,
  ChatWithAssistantData,
  ChatWithAssistantError,
  ChatWithTutor22Data,
  ChatWithTutor22Error,
  ChatWithTutor2Data,
  ChatWithTutor2Error,
  ChatWithTutorData,
  ChatWithTutorError,
  CheckHealthData,
  CreateAssistantEndpointV1Data,
  CreateAssistantEndpointV1Error,
  CreateMessageEndpointV1Data,
  CreateMessageEndpointV1Error,
  CreateMessageEndpointV1Params,
  CreateRunEndpointV1Data,
  CreateRunEndpointV1Error,
  CreateRunEndpointV1Params,
  CreateSectionData,
  CreateSectionError,
  CreateSectionParams,
  CreateThreadEndpointV1Data,
  CreateThreadEndpointV1Error,
  CreateTopicData,
  CreateTopicError,
  DeleteAssistantEndpointV1Data,
  DeleteAssistantEndpointV1Error,
  DeleteAssistantEndpointV1Params,
  DeleteTopicData,
  DeleteTopicError,
  DeleteTopicParams,
  DiagnoseSectionStorageData,
  DiagnoseTopicsStorage2Data,
  DiagnoseTopicsStorageData,
  GetAssistantEndpointV1Data,
  GetAssistantEndpointV1Error,
  GetAssistantEndpointV1Params,
  GetDashboardDataData,
  GetDashboardDataError,
  GetDashboardDataParams,
  GetLearningPathApiData,
  GetLearningPathApiError,
  GetLearningPathApiParams,
  GetLearningPathData,
  GetLearningPathError,
  GetLearningPathParams,
  GetLearningRecommendationsApiData,
  GetLearningRecommendationsApiError,
  GetLearningRecommendationsApiParams,
  GetLearningRecommendationsData,
  GetLearningRecommendationsError,
  GetLearningRecommendationsParams,
  GetLearningRecommendationsV2Data,
  GetLearningRecommendationsV2Error,
  GetLearningRecommendationsV2Params,
  GetRecommendedTopicsApiData,
  GetRecommendedTopicsApiError,
  GetRecommendedTopicsApiParams,
  GetRecommendedTopicsData,
  GetRecommendedTopicsError,
  GetRecommendedTopicsParams,
  GetRunEndpointV1Data,
  GetRunEndpointV1Error,
  GetRunEndpointV1Params,
  GetSectionsData,
  GetSectionsError,
  GetSectionsParams,
  GetSubjectDetailData,
  GetSubjectDetailError,
  GetSubjectDetailParams,
  GetThreadEndpointV1Data,
  GetThreadEndpointV1Error,
  GetThreadEndpointV1Params,
  GetTopicData,
  GetTopicError,
  GetTopicParams,
  ListAssistantsEndpointV1Data,
  ListMessagesEndpointV1Data,
  ListMessagesEndpointV1Error,
  ListMessagesEndpointV1Params,
  ListSubjectsForDropdownData,
  MessageRequest,
  RunRequest,
  SectionCreate,
  SectionUpdate,
  SyncTopicSectionsData,
  TestConnectionRequest,
  TestOpenaiConnectionData,
  TestOpenaiConnectionError,
  ThreadCreate,
  TopicCreate,
  TopicUpdate,
  UpdateSectionData,
  UpdateSectionError,
  UpdateSectionParams,
  UpdateTopicData,
  UpdateTopicError,
  UpdateTopicParams,
  UploadFileToOpenaiEndpointData,
  UploadFileToOpenaiEndpointError,
} from "./data-contracts";
import { ContentType, HttpClient, RequestParams } from "./http-client";

export class Brain<SecurityDataType = unknown> extends HttpClient<SecurityDataType> {
  /**
   * @description Check health of application. Returns 200 when OK, 500 when not.
   *
   * @name check_health
   * @summary Check Health
   * @request GET:/_healthz
   */
  check_health = (params: RequestParams = {}) =>
    this.request<CheckHealthData, any>({
      path: `/_healthz`,
      method: "GET",
      ...params,
    });

  /**
   * @description Upload a file to OpenAI and optionally associate it with an assistant
   *
   * @tags dbtn/module:files
   * @name upload_file_to_openai_endpoint
   * @summary Upload File To Openai Endpoint
   * @request POST:/routes/upload-to-openai
   */
  upload_file_to_openai_endpoint = (data: BodyUploadFileToOpenaiEndpoint, params: RequestParams = {}) =>
    this.request<UploadFileToOpenaiEndpointData, UploadFileToOpenaiEndpointError>({
      path: `/routes/upload-to-openai`,
      method: "POST",
      body: data,
      type: ContentType.FormData,
      ...params,
    });

  /**
   * @description Create a new thread
   *
   * @tags dbtn/module:threads_api
   * @name create_thread_endpoint_v1
   * @summary Create Thread Endpoint V1
   * @request POST:/routes/threads
   */
  create_thread_endpoint_v1 = (data: ThreadCreate, params: RequestParams = {}) =>
    this.request<CreateThreadEndpointV1Data, CreateThreadEndpointV1Error>({
      path: `/routes/threads`,
      method: "POST",
      body: data,
      type: ContentType.Json,
      ...params,
    });

  /**
   * @description Add a message to a thread
   *
   * @tags dbtn/module:threads_api
   * @name create_message_endpoint_v1
   * @summary Create Message Endpoint V1
   * @request POST:/routes/threads/{thread_id}/messages
   */
  create_message_endpoint_v1 = (
    { threadId, ...query }: CreateMessageEndpointV1Params,
    data: MessageRequest,
    params: RequestParams = {},
  ) =>
    this.request<CreateMessageEndpointV1Data, CreateMessageEndpointV1Error>({
      path: `/routes/threads/${threadId}/messages`,
      method: "POST",
      body: data,
      type: ContentType.Json,
      ...params,
    });

  /**
   * @description List messages for a thread
   *
   * @tags dbtn/module:threads_api
   * @name list_messages_endpoint_v1
   * @summary List Messages Endpoint V1
   * @request GET:/routes/threads/{thread_id}/messages
   */
  list_messages_endpoint_v1 = ({ threadId, ...query }: ListMessagesEndpointV1Params, params: RequestParams = {}) =>
    this.request<ListMessagesEndpointV1Data, ListMessagesEndpointV1Error>({
      path: `/routes/threads/${threadId}/messages`,
      method: "GET",
      query: query,
      ...params,
    });

  /**
   * @description Create a run for a thread with a specific assistant
   *
   * @tags dbtn/module:threads_api
   * @name create_run_endpoint_v1
   * @summary Create Run Endpoint V1
   * @request POST:/routes/threads/{thread_id}/runs
   */
  create_run_endpoint_v1 = (
    { threadId, ...query }: CreateRunEndpointV1Params,
    data: RunRequest,
    params: RequestParams = {},
  ) =>
    this.request<CreateRunEndpointV1Data, CreateRunEndpointV1Error>({
      path: `/routes/threads/${threadId}/runs`,
      method: "POST",
      body: data,
      type: ContentType.Json,
      ...params,
    });

  /**
   * @description Get the status of a run
   *
   * @tags dbtn/module:threads_api
   * @name get_run_endpoint_v1
   * @summary Get Run Endpoint V1
   * @request GET:/routes/threads/{thread_id}/runs/{run_id}
   */
  get_run_endpoint_v1 = ({ threadId, runId, ...query }: GetRunEndpointV1Params, params: RequestParams = {}) =>
    this.request<GetRunEndpointV1Data, GetRunEndpointV1Error>({
      path: `/routes/threads/${threadId}/runs/${runId}`,
      method: "GET",
      ...params,
    });

  /**
   * @description Get a thread by ID
   *
   * @tags dbtn/module:threads_api
   * @name get_thread_endpoint_v1
   * @summary Get Thread Endpoint V1
   * @request GET:/routes/threads/{thread_id}
   */
  get_thread_endpoint_v1 = ({ threadId, ...query }: GetThreadEndpointV1Params, params: RequestParams = {}) =>
    this.request<GetThreadEndpointV1Data, GetThreadEndpointV1Error>({
      path: `/routes/threads/${threadId}`,
      method: "GET",
      ...params,
    });

  /**
   * @description List all assistants
   *
   * @tags dbtn/module:assistants
   * @name list_assistants_endpoint_v1
   * @summary List Assistants Endpoint V1
   * @request GET:/routes/assistants
   */
  list_assistants_endpoint_v1 = (params: RequestParams = {}) =>
    this.request<ListAssistantsEndpointV1Data, any>({
      path: `/routes/assistants`,
      method: "GET",
      ...params,
    });

  /**
   * @description Create a new assistant
   *
   * @tags dbtn/module:assistants
   * @name create_assistant_endpoint_v1
   * @summary Create Assistant Endpoint V1
   * @request POST:/routes/assistants
   */
  create_assistant_endpoint_v1 = (data: AssistantCreate, params: RequestParams = {}) =>
    this.request<CreateAssistantEndpointV1Data, CreateAssistantEndpointV1Error>({
      path: `/routes/assistants`,
      method: "POST",
      body: data,
      type: ContentType.Json,
      ...params,
    });

  /**
   * @description Get an assistant by ID
   *
   * @tags dbtn/module:assistants
   * @name get_assistant_endpoint_v1
   * @summary Get Assistant Endpoint V1
   * @request GET:/routes/assistants/{assistant_id}
   */
  get_assistant_endpoint_v1 = ({ assistantId, ...query }: GetAssistantEndpointV1Params, params: RequestParams = {}) =>
    this.request<GetAssistantEndpointV1Data, GetAssistantEndpointV1Error>({
      path: `/routes/assistants/${assistantId}`,
      method: "GET",
      ...params,
    });

  /**
   * @description Delete an assistant
   *
   * @tags dbtn/module:assistants
   * @name delete_assistant_endpoint_v1
   * @summary Delete Assistant Endpoint V1
   * @request DELETE:/routes/assistants/{assistant_id}
   */
  delete_assistant_endpoint_v1 = (
    { assistantId, ...query }: DeleteAssistantEndpointV1Params,
    params: RequestParams = {},
  ) =>
    this.request<DeleteAssistantEndpointV1Data, DeleteAssistantEndpointV1Error>({
      path: `/routes/assistants/${assistantId}`,
      method: "DELETE",
      ...params,
    });

  /**
   * @description Test the connection to OpenAI API using the configured API key. Args: request: Optional request with force_refresh flag and optional API key Returns: TestConnectionResponse with connection status and available models
   *
   * @tags dbtn/module:ai_tutor
   * @name test_openai_connection
   * @summary Test Openai Connection
   * @request POST:/routes/ai-tutor/test-connection
   */
  test_openai_connection = (data: TestConnectionRequest, params: RequestParams = {}) =>
    this.request<TestOpenaiConnectionData, TestOpenaiConnectionError>({
      path: `/routes/ai-tutor/test-connection`,
      method: "POST",
      body: data,
      type: ContentType.Json,
      ...params,
    });

  /**
   * @description Chat with the AI tutor using the OpenAI API. Args: request: ChatRequest containing conversation history and parameters Returns: ChatResponse with the AI tutor's reply and token usage stats Raises: HTTPException: If OpenAI API call fails or no API key is found
   *
   * @tags stream, dbtn/module:ai_tutor
   * @name chat_with_tutor
   * @summary Chat With Tutor
   * @request POST:/routes/ai-tutor/chat
   */
  chat_with_tutor = (data: AppApisAiTutorChatRequest, params: RequestParams = {}) =>
    this.requestStream<ChatWithTutorData, ChatWithTutorError>({
      path: `/routes/ai-tutor/chat`,
      method: "POST",
      body: data,
      type: ContentType.Json,
      ...params,
    });

  /**
   * @description Get detailed dashboard data for a specific subject
   *
   * @tags dbtn/module:dashboard
   * @name get_subject_detail
   * @summary Get Subject Detail
   * @request GET:/routes/subject-detail
   */
  get_subject_detail = (query: GetSubjectDetailParams, params: RequestParams = {}) =>
    this.request<GetSubjectDetailData, GetSubjectDetailError>({
      path: `/routes/subject-detail`,
      method: "GET",
      query: query,
      ...params,
    });

  /**
   * @description Get dashboard data for a student
   *
   * @tags dbtn/module:dashboard
   * @name get_dashboard_data
   * @summary Get Dashboard Data
   * @request GET:/routes/dashboard
   */
  get_dashboard_data = (query: GetDashboardDataParams, params: RequestParams = {}) =>
    this.request<GetDashboardDataData, GetDashboardDataError>({
      path: `/routes/dashboard`,
      method: "GET",
      query: query,
      ...params,
    });

  /**
   * @description Diagnostic endpoint to verify topic storage and section integration
   *
   * @tags dbtn/module:topics
   * @name diagnose_topics_storage
   * @summary Diagnose Topics Storage
   * @request GET:/routes/diagnose-topics-storage
   */
  diagnose_topics_storage = (params: RequestParams = {}) =>
    this.request<DiagnoseTopicsStorageData, any>({
      path: `/routes/diagnose-topics-storage`,
      method: "GET",
      ...params,
    });

  /**
   * @description Diagnostic endpoint to check how topics are stored in Firestore
   *
   * @tags dbtn/module:topics
   * @name diagnose_topics_storage2
   * @summary Diagnose Topics Storage2
   * @request GET:/routes/topics/diagnostic
   */
  diagnose_topics_storage2 = (params: RequestParams = {}) =>
    this.request<DiagnoseTopicsStorage2Data, any>({
      path: `/routes/topics/diagnostic`,
      method: "GET",
      ...params,
    });

  /**
   * @description Create a new topic
   *
   * @tags dbtn/module:topics
   * @name create_topic
   * @summary Create Topic
   * @request POST:/routes/topics
   */
  create_topic = (data: TopicCreate, params: RequestParams = {}) =>
    this.request<CreateTopicData, CreateTopicError>({
      path: `/routes/topics`,
      method: "POST",
      body: data,
      type: ContentType.Json,
      ...params,
    });

  /**
   * @description Get a specific topic by ID or name
   *
   * @tags dbtn/module:topics
   * @name get_topic
   * @summary Get Topic
   * @request GET:/routes/topics/{topic_id}
   */
  get_topic = ({ topicId, ...query }: GetTopicParams, params: RequestParams = {}) =>
    this.request<GetTopicData, GetTopicError>({
      path: `/routes/topics/${topicId}`,
      method: "GET",
      ...params,
    });

  /**
   * @description Update an existing topic
   *
   * @tags dbtn/module:topics
   * @name update_topic
   * @summary Update Topic
   * @request PUT:/routes/topics/{topic_id}
   */
  update_topic = ({ topicId, ...query }: UpdateTopicParams, data: TopicUpdate, params: RequestParams = {}) =>
    this.request<UpdateTopicData, UpdateTopicError>({
      path: `/routes/topics/${topicId}`,
      method: "PUT",
      body: data,
      type: ContentType.Json,
      ...params,
    });

  /**
   * @description Delete a topic
   *
   * @tags dbtn/module:topics
   * @name delete_topic
   * @summary Delete Topic
   * @request DELETE:/routes/topics/{topic_id}
   */
  delete_topic = ({ topicId, ...query }: DeleteTopicParams, params: RequestParams = {}) =>
    this.request<DeleteTopicData, DeleteTopicError>({
      path: `/routes/topics/${topicId}`,
      method: "DELETE",
      ...params,
    });

  /**
   * @description Get a list of all subjects for use in dropdowns
   *
   * @tags dbtn/module:topics
   * @name list_subjects_for_dropdown
   * @summary List Subjects For Dropdown
   * @request GET:/routes/subjects-list
   */
  list_subjects_for_dropdown = (params: RequestParams = {}) =>
    this.request<ListSubjectsForDropdownData, any>({
      path: `/routes/subjects-list`,
      method: "GET",
      ...params,
    });

  /**
   * @description Get recommended next topics for a user to study in a subject
   *
   * @tags dbtn/module:recommendations
   * @name get_recommended_topics
   * @summary Get Recommended Topics
   * @request GET:/routes/recommended-topics
   */
  get_recommended_topics = (query: GetRecommendedTopicsParams, params: RequestParams = {}) =>
    this.request<GetRecommendedTopicsData, GetRecommendedTopicsError>({
      path: `/routes/recommended-topics`,
      method: "GET",
      query: query,
      ...params,
    });

  /**
   * @description Get personalized learning recommendations for a specific topic
   *
   * @tags dbtn/module:recommendations
   * @name get_learning_recommendations
   * @summary Get Learning Recommendations
   * @request GET:/routes/learning-recommendations/{topicId}
   */
  get_learning_recommendations = (
    { topicId, ...query }: GetLearningRecommendationsParams,
    params: RequestParams = {},
  ) =>
    this.request<GetLearningRecommendationsData, GetLearningRecommendationsError>({
      path: `/routes/learning-recommendations/${topicId}`,
      method: "GET",
      query: query,
      ...params,
    });

  /**
   * @description Get a personalized learning path for a user on a specific topic
   *
   * @tags dbtn/module:recommendations
   * @name get_learning_path
   * @summary Get Learning Path
   * @request GET:/routes/learning-path/{topicId}
   */
  get_learning_path = ({ topicId, ...query }: GetLearningPathParams, params: RequestParams = {}) =>
    this.request<GetLearningPathData, GetLearningPathError>({
      path: `/routes/learning-path/${topicId}`,
      method: "GET",
      query: query,
      ...params,
    });

  /**
   * @description Complete chat flow with subject-specific assistant
   *
   * @tags dbtn/module:tutor_assistants
   * @name chat_with_assistant
   * @summary Chat With Assistant
   * @request POST:/routes/assistant-chat
   */
  chat_with_assistant = (data: AppApisTutorAssistantsChatRequest, params: RequestParams = {}) =>
    this.request<ChatWithAssistantData, ChatWithAssistantError>({
      path: `/routes/assistant-chat`,
      method: "POST",
      body: data,
      type: ContentType.Json,
      ...params,
    });

  /**
   * @description Diagnostic endpoint to synchronize sections between embedded topic sections and the topic_sections collection This endpoint will: 1. Check all topics for inconsistencies between embedded sections and the topic_sections collection 2. Migrate embedded sections to the topic_sections collection where needed 3. Return a report of changes made
   *
   * @tags dbtn/module:chat_tutor2
   * @name sync_topic_sections
   * @summary Sync Topic Sections
   * @request GET:/routes/chat-tutor2/diagnostic/sync-sections
   */
  sync_topic_sections = (params: RequestParams = {}) =>
    this.request<SyncTopicSectionsData, any>({
      path: `/routes/chat-tutor2/diagnostic/sync-sections`,
      method: "GET",
      ...params,
    });

  /**
   * @description Chat with the AI tutor using OpenAI GPT-4-turbo with structured section-based learning Enhanced functionality includes: - Section-based progress through topics - Dynamic response buttons (recap, examples, quiz) - Progress tracking for topics - Resuming previous learning sessions - Adaptive difficulty based on student performance - Personalized learning paths - Smart content recommendations
   *
   * @tags stream, dbtn/module:chat_tutor2
   * @name chat_with_tutor2
   * @summary Chat With Tutor2
   * @request POST:/routes/chat-tutor2/v2
   */
  chat_with_tutor2 = (data: AppApisChatTutor2ChatRequest, params: RequestParams = {}) =>
    this.requestStream<ChatWithTutor2Data, ChatWithTutor2Error>({
      path: `/routes/chat-tutor2/v2`,
      method: "POST",
      body: data,
      type: ContentType.Json,
      ...params,
    });

  /**
   * @description Get recommended next topics for a user to study in a subject
   *
   * @tags dbtn/module:learning_api
   * @name get_recommended_topics_api
   * @summary Get Recommended Topics Api
   * @request GET:/routes/learning-api/recommended-topics
   */
  get_recommended_topics_api = (query: GetRecommendedTopicsApiParams, params: RequestParams = {}) =>
    this.request<GetRecommendedTopicsApiData, GetRecommendedTopicsApiError>({
      path: `/routes/learning-api/recommended-topics`,
      method: "GET",
      query: query,
      ...params,
    });

  /**
   * @description Get personalized learning recommendations for a specific topic
   *
   * @tags dbtn/module:learning_api
   * @name get_learning_recommendations_api
   * @summary Get Learning Recommendations Api
   * @request GET:/routes/learning-api/learning-recommendations
   */
  get_learning_recommendations_api = (query: GetLearningRecommendationsApiParams, params: RequestParams = {}) =>
    this.request<GetLearningRecommendationsApiData, GetLearningRecommendationsApiError>({
      path: `/routes/learning-api/learning-recommendations`,
      method: "GET",
      query: query,
      ...params,
    });

  /**
   * @description Get a personalized learning path for a user on a specific topic
   *
   * @tags dbtn/module:learning_api
   * @name get_learning_path_api
   * @summary Get Learning Path Api
   * @request GET:/routes/learning-api/learning-path
   */
  get_learning_path_api = (query: GetLearningPathApiParams, params: RequestParams = {}) =>
    this.request<GetLearningPathApiData, GetLearningPathApiError>({
      path: `/routes/learning-api/learning-path`,
      method: "GET",
      query: query,
      ...params,
    });

  /**
   * @description Get enhanced personalized learning recommendations for a specific topic with better structured response
   *
   * @tags dbtn/module:learning_api
   * @name get_learning_recommendations_v2
   * @summary Get Learning Recommendations V2
   * @request GET:/routes/learning-api/learning-recommendations2
   */
  get_learning_recommendations_v2 = (query: GetLearningRecommendationsV2Params, params: RequestParams = {}) =>
    this.request<GetLearningRecommendationsV2Data, GetLearningRecommendationsV2Error>({
      path: `/routes/learning-api/learning-recommendations2`,
      method: "GET",
      query: query,
      ...params,
    });

  /**
   * @description Diagnostic endpoint to verify section storage and retrieval
   *
   * @tags dbtn/module:topic_sections
   * @name diagnose_section_storage
   * @summary Diagnose Section Storage
   * @request GET:/routes/topic-sections/diagnostic
   */
  diagnose_section_storage = (params: RequestParams = {}) =>
    this.request<DiagnoseSectionStorageData, any>({
      path: `/routes/topic-sections/diagnostic`,
      method: "GET",
      ...params,
    });

  /**
   * @description Get all sections for a specific topic
   *
   * @tags dbtn/module:topic_sections
   * @name get_sections
   * @summary Get Sections
   * @request GET:/routes/topic-sections/for-topic/{topic_id}
   */
  get_sections = ({ topicId, ...query }: GetSectionsParams, params: RequestParams = {}) =>
    this.request<GetSectionsData, GetSectionsError>({
      path: `/routes/topic-sections/for-topic/${topicId}`,
      method: "GET",
      ...params,
    });

  /**
   * @description Create a new section for a topic
   *
   * @tags dbtn/module:topic_sections
   * @name create_section
   * @summary Create Section
   * @request POST:/routes/topic-sections/for-topic/{topic_id}
   */
  create_section = ({ topicId, ...query }: CreateSectionParams, data: SectionCreate, params: RequestParams = {}) =>
    this.request<CreateSectionData, CreateSectionError>({
      path: `/routes/topic-sections/for-topic/${topicId}`,
      method: "POST",
      body: data,
      type: ContentType.Json,
      ...params,
    });

  /**
   * @description Update a section
   *
   * @tags dbtn/module:topic_sections
   * @name update_section
   * @summary Update Section
   * @request PUT:/routes/topic-sections/for-topic/{topic_id}/{section_id}
   */
  update_section = (
    { topicId, sectionId, ...query }: UpdateSectionParams,
    data: SectionUpdate,
    params: RequestParams = {},
  ) =>
    this.request<UpdateSectionData, UpdateSectionError>({
      path: `/routes/topic-sections/for-topic/${topicId}/${sectionId}`,
      method: "PUT",
      body: data,
      type: ContentType.Json,
      ...params,
    });

  /**
   * @description Chat with the AI tutor using OpenAI - without saving messages to Firestore
   *
   * @tags stream, dbtn/module:tutor_chat_new
   * @name chat_with_tutor22
   * @summary Chat With Tutor22
   * @request POST:/routes/chat-tutor-new
   */
  chat_with_tutor22 = (data: AppApisTutorChatNewChatRequest, params: RequestParams = {}) =>
    this.requestStream<ChatWithTutor22Data, ChatWithTutor22Error>({
      path: `/routes/chat-tutor-new`,
      method: "POST",
      body: data,
      type: ContentType.Json,
      ...params,
    });
}
