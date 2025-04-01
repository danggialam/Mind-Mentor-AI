import {
  AppApisAiTutorChatRequest,
  AppApisChatTutor2ChatRequest,
  AppApisTutorAssistantsChatRequest,
  AppApisTutorChatNewChatRequest,
  AssistantCreate,
  BodyUploadFileToOpenaiEndpoint,
  ChatWithAssistantData,
  ChatWithTutor22Data,
  ChatWithTutor2Data,
  ChatWithTutorData,
  CheckHealthData,
  CreateAssistantEndpointV1Data,
  CreateMessageEndpointV1Data,
  CreateRunEndpointV1Data,
  CreateSectionData,
  CreateThreadEndpointV1Data,
  CreateTopicData,
  DeleteAssistantEndpointV1Data,
  DeleteTopicData,
  DiagnoseSectionStorageData,
  DiagnoseTopicsStorage2Data,
  DiagnoseTopicsStorageData,
  GetAssistantEndpointV1Data,
  GetDashboardDataData,
  GetLearningPathApiData,
  GetLearningPathData,
  GetLearningRecommendationsApiData,
  GetLearningRecommendationsData,
  GetLearningRecommendationsV2Data,
  GetRecommendedTopicsApiData,
  GetRecommendedTopicsData,
  GetRunEndpointV1Data,
  GetSectionsData,
  GetSubjectDetailData,
  GetThreadEndpointV1Data,
  GetTopicData,
  ListAssistantsEndpointV1Data,
  ListMessagesEndpointV1Data,
  ListSubjectsForDropdownData,
  MessageRequest,
  RunRequest,
  SectionCreate,
  SectionUpdate,
  SyncTopicSectionsData,
  TestConnectionRequest,
  TestOpenaiConnectionData,
  ThreadCreate,
  TopicCreate,
  TopicUpdate,
  UpdateSectionData,
  UpdateTopicData,
  UploadFileToOpenaiEndpointData,
} from "./data-contracts";

export namespace Brain {
  /**
   * @description Check health of application. Returns 200 when OK, 500 when not.
   * @name check_health
   * @summary Check Health
   * @request GET:/_healthz
   */
  export namespace check_health {
    export type RequestParams = {};
    export type RequestQuery = {};
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = CheckHealthData;
  }

  /**
   * @description Upload a file to OpenAI and optionally associate it with an assistant
   * @tags dbtn/module:files
   * @name upload_file_to_openai_endpoint
   * @summary Upload File To Openai Endpoint
   * @request POST:/routes/upload-to-openai
   */
  export namespace upload_file_to_openai_endpoint {
    export type RequestParams = {};
    export type RequestQuery = {};
    export type RequestBody = BodyUploadFileToOpenaiEndpoint;
    export type RequestHeaders = {};
    export type ResponseBody = UploadFileToOpenaiEndpointData;
  }

  /**
   * @description Create a new thread
   * @tags dbtn/module:threads_api
   * @name create_thread_endpoint_v1
   * @summary Create Thread Endpoint V1
   * @request POST:/routes/threads
   */
  export namespace create_thread_endpoint_v1 {
    export type RequestParams = {};
    export type RequestQuery = {};
    export type RequestBody = ThreadCreate;
    export type RequestHeaders = {};
    export type ResponseBody = CreateThreadEndpointV1Data;
  }

  /**
   * @description Add a message to a thread
   * @tags dbtn/module:threads_api
   * @name create_message_endpoint_v1
   * @summary Create Message Endpoint V1
   * @request POST:/routes/threads/{thread_id}/messages
   */
  export namespace create_message_endpoint_v1 {
    export type RequestParams = {
      /** Thread Id */
      threadId: string;
    };
    export type RequestQuery = {};
    export type RequestBody = MessageRequest;
    export type RequestHeaders = {};
    export type ResponseBody = CreateMessageEndpointV1Data;
  }

  /**
   * @description List messages for a thread
   * @tags dbtn/module:threads_api
   * @name list_messages_endpoint_v1
   * @summary List Messages Endpoint V1
   * @request GET:/routes/threads/{thread_id}/messages
   */
  export namespace list_messages_endpoint_v1 {
    export type RequestParams = {
      /** Thread Id */
      threadId: string;
    };
    export type RequestQuery = {
      /**
       * Limit
       * @default 100
       */
      limit?: number;
    };
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = ListMessagesEndpointV1Data;
  }

  /**
   * @description Create a run for a thread with a specific assistant
   * @tags dbtn/module:threads_api
   * @name create_run_endpoint_v1
   * @summary Create Run Endpoint V1
   * @request POST:/routes/threads/{thread_id}/runs
   */
  export namespace create_run_endpoint_v1 {
    export type RequestParams = {
      /** Thread Id */
      threadId: string;
    };
    export type RequestQuery = {};
    export type RequestBody = RunRequest;
    export type RequestHeaders = {};
    export type ResponseBody = CreateRunEndpointV1Data;
  }

  /**
   * @description Get the status of a run
   * @tags dbtn/module:threads_api
   * @name get_run_endpoint_v1
   * @summary Get Run Endpoint V1
   * @request GET:/routes/threads/{thread_id}/runs/{run_id}
   */
  export namespace get_run_endpoint_v1 {
    export type RequestParams = {
      /** Thread Id */
      threadId: string;
      /** Run Id */
      runId: string;
    };
    export type RequestQuery = {};
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = GetRunEndpointV1Data;
  }

  /**
   * @description Get a thread by ID
   * @tags dbtn/module:threads_api
   * @name get_thread_endpoint_v1
   * @summary Get Thread Endpoint V1
   * @request GET:/routes/threads/{thread_id}
   */
  export namespace get_thread_endpoint_v1 {
    export type RequestParams = {
      /** Thread Id */
      threadId: string;
    };
    export type RequestQuery = {};
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = GetThreadEndpointV1Data;
  }

  /**
   * @description List all assistants
   * @tags dbtn/module:assistants
   * @name list_assistants_endpoint_v1
   * @summary List Assistants Endpoint V1
   * @request GET:/routes/assistants
   */
  export namespace list_assistants_endpoint_v1 {
    export type RequestParams = {};
    export type RequestQuery = {};
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = ListAssistantsEndpointV1Data;
  }

  /**
   * @description Create a new assistant
   * @tags dbtn/module:assistants
   * @name create_assistant_endpoint_v1
   * @summary Create Assistant Endpoint V1
   * @request POST:/routes/assistants
   */
  export namespace create_assistant_endpoint_v1 {
    export type RequestParams = {};
    export type RequestQuery = {};
    export type RequestBody = AssistantCreate;
    export type RequestHeaders = {};
    export type ResponseBody = CreateAssistantEndpointV1Data;
  }

  /**
   * @description Get an assistant by ID
   * @tags dbtn/module:assistants
   * @name get_assistant_endpoint_v1
   * @summary Get Assistant Endpoint V1
   * @request GET:/routes/assistants/{assistant_id}
   */
  export namespace get_assistant_endpoint_v1 {
    export type RequestParams = {
      /** Assistant Id */
      assistantId: string;
    };
    export type RequestQuery = {};
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = GetAssistantEndpointV1Data;
  }

  /**
   * @description Delete an assistant
   * @tags dbtn/module:assistants
   * @name delete_assistant_endpoint_v1
   * @summary Delete Assistant Endpoint V1
   * @request DELETE:/routes/assistants/{assistant_id}
   */
  export namespace delete_assistant_endpoint_v1 {
    export type RequestParams = {
      /** Assistant Id */
      assistantId: string;
    };
    export type RequestQuery = {};
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = DeleteAssistantEndpointV1Data;
  }

  /**
   * @description Test the connection to OpenAI API using the configured API key. Args: request: Optional request with force_refresh flag and optional API key Returns: TestConnectionResponse with connection status and available models
   * @tags dbtn/module:ai_tutor
   * @name test_openai_connection
   * @summary Test Openai Connection
   * @request POST:/routes/ai-tutor/test-connection
   */
  export namespace test_openai_connection {
    export type RequestParams = {};
    export type RequestQuery = {};
    export type RequestBody = TestConnectionRequest;
    export type RequestHeaders = {};
    export type ResponseBody = TestOpenaiConnectionData;
  }

  /**
   * @description Chat with the AI tutor using the OpenAI API. Args: request: ChatRequest containing conversation history and parameters Returns: ChatResponse with the AI tutor's reply and token usage stats Raises: HTTPException: If OpenAI API call fails or no API key is found
   * @tags stream, dbtn/module:ai_tutor
   * @name chat_with_tutor
   * @summary Chat With Tutor
   * @request POST:/routes/ai-tutor/chat
   */
  export namespace chat_with_tutor {
    export type RequestParams = {};
    export type RequestQuery = {};
    export type RequestBody = AppApisAiTutorChatRequest;
    export type RequestHeaders = {};
    export type ResponseBody = ChatWithTutorData;
  }

  /**
   * @description Get detailed dashboard data for a specific subject
   * @tags dbtn/module:dashboard
   * @name get_subject_detail
   * @summary Get Subject Detail
   * @request GET:/routes/subject-detail
   */
  export namespace get_subject_detail {
    export type RequestParams = {};
    export type RequestQuery = {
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
    };
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = GetSubjectDetailData;
  }

  /**
   * @description Get dashboard data for a student
   * @tags dbtn/module:dashboard
   * @name get_dashboard_data
   * @summary Get Dashboard Data
   * @request GET:/routes/dashboard
   */
  export namespace get_dashboard_data {
    export type RequestParams = {};
    export type RequestQuery = {
      /**
       * User Id
       * Firebase user ID
       */
      user_id: string;
    };
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = GetDashboardDataData;
  }

  /**
   * @description Diagnostic endpoint to verify topic storage and section integration
   * @tags dbtn/module:topics
   * @name diagnose_topics_storage
   * @summary Diagnose Topics Storage
   * @request GET:/routes/diagnose-topics-storage
   */
  export namespace diagnose_topics_storage {
    export type RequestParams = {};
    export type RequestQuery = {};
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = DiagnoseTopicsStorageData;
  }

  /**
   * @description Diagnostic endpoint to check how topics are stored in Firestore
   * @tags dbtn/module:topics
   * @name diagnose_topics_storage2
   * @summary Diagnose Topics Storage2
   * @request GET:/routes/topics/diagnostic
   */
  export namespace diagnose_topics_storage2 {
    export type RequestParams = {};
    export type RequestQuery = {};
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = DiagnoseTopicsStorage2Data;
  }

  /**
   * @description Create a new topic
   * @tags dbtn/module:topics
   * @name create_topic
   * @summary Create Topic
   * @request POST:/routes/topics
   */
  export namespace create_topic {
    export type RequestParams = {};
    export type RequestQuery = {};
    export type RequestBody = TopicCreate;
    export type RequestHeaders = {};
    export type ResponseBody = CreateTopicData;
  }

  /**
   * @description Get a specific topic by ID or name
   * @tags dbtn/module:topics
   * @name get_topic
   * @summary Get Topic
   * @request GET:/routes/topics/{topic_id}
   */
  export namespace get_topic {
    export type RequestParams = {
      /**
       * Topic Id
       * The ID of the topic to get
       */
      topicId: string;
    };
    export type RequestQuery = {};
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = GetTopicData;
  }

  /**
   * @description Update an existing topic
   * @tags dbtn/module:topics
   * @name update_topic
   * @summary Update Topic
   * @request PUT:/routes/topics/{topic_id}
   */
  export namespace update_topic {
    export type RequestParams = {
      /**
       * Topic Id
       * The ID of the topic to update
       */
      topicId: string;
    };
    export type RequestQuery = {};
    export type RequestBody = TopicUpdate;
    export type RequestHeaders = {};
    export type ResponseBody = UpdateTopicData;
  }

  /**
   * @description Delete a topic
   * @tags dbtn/module:topics
   * @name delete_topic
   * @summary Delete Topic
   * @request DELETE:/routes/topics/{topic_id}
   */
  export namespace delete_topic {
    export type RequestParams = {
      /**
       * Topic Id
       * The ID of the topic to delete
       */
      topicId: string;
    };
    export type RequestQuery = {};
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = DeleteTopicData;
  }

  /**
   * @description Get a list of all subjects for use in dropdowns
   * @tags dbtn/module:topics
   * @name list_subjects_for_dropdown
   * @summary List Subjects For Dropdown
   * @request GET:/routes/subjects-list
   */
  export namespace list_subjects_for_dropdown {
    export type RequestParams = {};
    export type RequestQuery = {};
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = ListSubjectsForDropdownData;
  }

  /**
   * @description Get recommended next topics for a user to study in a subject
   * @tags dbtn/module:recommendations
   * @name get_recommended_topics
   * @summary Get Recommended Topics
   * @request GET:/routes/recommended-topics
   */
  export namespace get_recommended_topics {
    export type RequestParams = {};
    export type RequestQuery = {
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
    };
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = GetRecommendedTopicsData;
  }

  /**
   * @description Get personalized learning recommendations for a specific topic
   * @tags dbtn/module:recommendations
   * @name get_learning_recommendations
   * @summary Get Learning Recommendations
   * @request GET:/routes/learning-recommendations/{topicId}
   */
  export namespace get_learning_recommendations {
    export type RequestParams = {
      /** Topicid */
      topicId: string;
    };
    export type RequestQuery = {
      /**
       * Userid
       * User ID
       */
      userId: string;
    };
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = GetLearningRecommendationsData;
  }

  /**
   * @description Get a personalized learning path for a user on a specific topic
   * @tags dbtn/module:recommendations
   * @name get_learning_path
   * @summary Get Learning Path
   * @request GET:/routes/learning-path/{topicId}
   */
  export namespace get_learning_path {
    export type RequestParams = {
      /** Topicid */
      topicId: string;
    };
    export type RequestQuery = {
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
    };
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = GetLearningPathData;
  }

  /**
   * @description Complete chat flow with subject-specific assistant
   * @tags dbtn/module:tutor_assistants
   * @name chat_with_assistant
   * @summary Chat With Assistant
   * @request POST:/routes/assistant-chat
   */
  export namespace chat_with_assistant {
    export type RequestParams = {};
    export type RequestQuery = {};
    export type RequestBody = AppApisTutorAssistantsChatRequest;
    export type RequestHeaders = {};
    export type ResponseBody = ChatWithAssistantData;
  }

  /**
   * @description Diagnostic endpoint to synchronize sections between embedded topic sections and the topic_sections collection This endpoint will: 1. Check all topics for inconsistencies between embedded sections and the topic_sections collection 2. Migrate embedded sections to the topic_sections collection where needed 3. Return a report of changes made
   * @tags dbtn/module:chat_tutor2
   * @name sync_topic_sections
   * @summary Sync Topic Sections
   * @request GET:/routes/chat-tutor2/diagnostic/sync-sections
   */
  export namespace sync_topic_sections {
    export type RequestParams = {};
    export type RequestQuery = {};
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = SyncTopicSectionsData;
  }

  /**
   * @description Chat with the AI tutor using OpenAI GPT-4-turbo with structured section-based learning Enhanced functionality includes: - Section-based progress through topics - Dynamic response buttons (recap, examples, quiz) - Progress tracking for topics - Resuming previous learning sessions - Adaptive difficulty based on student performance - Personalized learning paths - Smart content recommendations
   * @tags stream, dbtn/module:chat_tutor2
   * @name chat_with_tutor2
   * @summary Chat With Tutor2
   * @request POST:/routes/chat-tutor2/v2
   */
  export namespace chat_with_tutor2 {
    export type RequestParams = {};
    export type RequestQuery = {};
    export type RequestBody = AppApisChatTutor2ChatRequest;
    export type RequestHeaders = {};
    export type ResponseBody = ChatWithTutor2Data;
  }

  /**
   * @description Get recommended next topics for a user to study in a subject
   * @tags dbtn/module:learning_api
   * @name get_recommended_topics_api
   * @summary Get Recommended Topics Api
   * @request GET:/routes/learning-api/recommended-topics
   */
  export namespace get_recommended_topics_api {
    export type RequestParams = {};
    export type RequestQuery = {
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
    };
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = GetRecommendedTopicsApiData;
  }

  /**
   * @description Get personalized learning recommendations for a specific topic
   * @tags dbtn/module:learning_api
   * @name get_learning_recommendations_api
   * @summary Get Learning Recommendations Api
   * @request GET:/routes/learning-api/learning-recommendations
   */
  export namespace get_learning_recommendations_api {
    export type RequestParams = {};
    export type RequestQuery = {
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
    };
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = GetLearningRecommendationsApiData;
  }

  /**
   * @description Get a personalized learning path for a user on a specific topic
   * @tags dbtn/module:learning_api
   * @name get_learning_path_api
   * @summary Get Learning Path Api
   * @request GET:/routes/learning-api/learning-path
   */
  export namespace get_learning_path_api {
    export type RequestParams = {};
    export type RequestQuery = {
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
    };
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = GetLearningPathApiData;
  }

  /**
   * @description Get enhanced personalized learning recommendations for a specific topic with better structured response
   * @tags dbtn/module:learning_api
   * @name get_learning_recommendations_v2
   * @summary Get Learning Recommendations V2
   * @request GET:/routes/learning-api/learning-recommendations2
   */
  export namespace get_learning_recommendations_v2 {
    export type RequestParams = {};
    export type RequestQuery = {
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
    };
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = GetLearningRecommendationsV2Data;
  }

  /**
   * @description Diagnostic endpoint to verify section storage and retrieval
   * @tags dbtn/module:topic_sections
   * @name diagnose_section_storage
   * @summary Diagnose Section Storage
   * @request GET:/routes/topic-sections/diagnostic
   */
  export namespace diagnose_section_storage {
    export type RequestParams = {};
    export type RequestQuery = {};
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = DiagnoseSectionStorageData;
  }

  /**
   * @description Get all sections for a specific topic
   * @tags dbtn/module:topic_sections
   * @name get_sections
   * @summary Get Sections
   * @request GET:/routes/topic-sections/for-topic/{topic_id}
   */
  export namespace get_sections {
    export type RequestParams = {
      /**
       * Topic Id
       * The ID of the topic to get sections for
       */
      topicId: string;
    };
    export type RequestQuery = {};
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = GetSectionsData;
  }

  /**
   * @description Create a new section for a topic
   * @tags dbtn/module:topic_sections
   * @name create_section
   * @summary Create Section
   * @request POST:/routes/topic-sections/for-topic/{topic_id}
   */
  export namespace create_section {
    export type RequestParams = {
      /**
       * Topic Id
       * The ID of the topic to create a section for
       */
      topicId: string;
    };
    export type RequestQuery = {};
    export type RequestBody = SectionCreate;
    export type RequestHeaders = {};
    export type ResponseBody = CreateSectionData;
  }

  /**
   * @description Update a section
   * @tags dbtn/module:topic_sections
   * @name update_section
   * @summary Update Section
   * @request PUT:/routes/topic-sections/for-topic/{topic_id}/{section_id}
   */
  export namespace update_section {
    export type RequestParams = {
      /** Topic Id */
      topicId: string;
      /** Section Id */
      sectionId: string;
    };
    export type RequestQuery = {};
    export type RequestBody = SectionUpdate;
    export type RequestHeaders = {};
    export type ResponseBody = UpdateSectionData;
  }

  /**
   * @description Chat with the AI tutor using OpenAI - without saving messages to Firestore
   * @tags stream, dbtn/module:tutor_chat_new
   * @name chat_with_tutor22
   * @summary Chat With Tutor22
   * @request POST:/routes/chat-tutor-new
   */
  export namespace chat_with_tutor22 {
    export type RequestParams = {};
    export type RequestQuery = {};
    export type RequestBody = AppApisTutorChatNewChatRequest;
    export type RequestHeaders = {};
    export type ResponseBody = ChatWithTutor22Data;
  }
}
