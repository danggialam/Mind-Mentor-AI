from fastapi import APIRouter, HTTPException, Depends, Query
from pydantic import BaseModel, Field
from typing import List, Dict, Optional, Any
from datetime import datetime, timedelta
import firebase_admin
from firebase_admin import firestore, credentials
import json
import dotenv
import os

from app.env import Mode, mode

# Initialize Firebase if not already initialized
try:
    app = firebase_admin.get_app()
except ValueError:
    # Get the Firebase service account from secrets
    cred = credentials.Certificate("credentials.json")
    print(cred)
    firebase_admin.initialize_app(cred)

# Create Firestore client
db_firestore = firestore.client()

# Create API router
router = APIRouter()

# === Models ===

class SubjectProgress(BaseModel):
    name: str
    progress: float = Field(..., description="Overall progress percentage for the subject")
    last_studied: Optional[datetime] = None

class TopicProgressDetail(BaseModel):
    name: str
    description: Optional[str] = None
    progress: float
    last_studied: Optional[datetime] = None

class MaterialProgress(BaseModel):
    id: str
    title: str
    type: str
    completed: bool
    last_accessed: Optional[datetime] = None

class SubjectDetailResponse(BaseModel):
    name: str
    description: Optional[str] = None
    overall_progress: float
    topics: List[TopicProgressDetail]
    recent_materials: List[MaterialProgress]

class StudyStreak(BaseModel):
    current_streak: int = Field(..., description="Current streak in days")
    longest_streak: int = Field(..., description="Longest streak in days")
    last_study_date: Optional[datetime] = None

class QuizStatistics(BaseModel):
    total_quizzes: int
    quizzes_passed: int
    average_score: float
    recent_scores: List[float] = Field(default_factory=list, description="Recent quiz scores")

class StudySession(BaseModel):
    date: str
    minutes_studied: int

class DashboardResponse(BaseModel):
    subjects: List[SubjectProgress]
    study_streak: StudyStreak
    quiz_statistics: QuizStatistics
    weekly_study_sessions: List[StudySession]

# === Endpoints ===

@router.get("/subject-detail")
async def get_subject_detail(user_id: str = Query(..., description="Firebase user ID"), 
                           subject_name: str = Query(..., description="Subject name")) -> SubjectDetailResponse:
    """Get detailed dashboard data for a specific subject"""
    try:
        # Validate user exists
        user_ref = db_firestore.collection('users').document(user_id)
        user = user_ref.get()
        
        if not user.exists:
            raise HTTPException(status_code=404, detail="User not found")

        # Check if subject exists
        subject_exists = False
        subject_description = ""
        subject_topics = []
        
        # First check the user's subjects
        user_data = user.to_dict()
        user_subjects = user_data.get('subjects', [])
        
        if subject_name not in user_subjects:
            raise HTTPException(status_code=404, detail=f"Subject '{subject_name}' not found for this user")
            
        # Get subject details - use name as the unique identifier
        subjects_ref = db_firestore.collection('subjects')
        for subject in subjects_ref.stream():
            subject_data = subject.to_dict()
            if subject_data.get('name') == subject_name:
                subject_exists = True
                subject_description = subject_data.get('description', "")
                subject_topics = subject_data.get('topics', [])
                break
                
        if not subject_exists:
            raise HTTPException(status_code=404, detail=f"Subject '{subject_name}' not found in database")
            
        # Get progress data for this subject
        progress_ref = db_firestore.collection('student_progress').document(user_id)
        progress_doc = progress_ref.get()
        
        # Default values
        overall_progress = 0.0
        topic_progress_list = []
        materials_list = []
        
        if progress_doc.exists:
            progress_data = progress_doc.to_dict()
            subjects_data = progress_data.get('subjects', {})
            
            # Check if this subject has progress data
            if subject_name in subjects_data:
                subject_info = subjects_data[subject_name]
                topics_data = subject_info.get('topics', {})
                
                # Calculate overall progress and prepare topic list
                if topics_data:
                    total_progress = 0
                    topic_count = 0
                    
                    for topic_name, topic_info in topics_data.items():
                        # Get topic progress
                        topic_progress = topic_info.get('progress', 0)
                        total_progress += topic_progress
                        topic_count += 1
                        
                        # Get topic last studied time
                        topic_last_studied = topic_info.get('lastStudied')
                        
                        # Handle Firestore timestamp conversion
                        if topic_last_studied and hasattr(topic_last_studied, 'todate'):
                            topic_last_studied = topic_last_studied.todate()
                        
                        # Get topic description from the subject data
                        topic_description = ""
                        for topic in subject_topics:
                            if topic.get('name') == topic_name:
                                topic_description = topic.get('description', "")
                                break
                        
                        # Add to topic list
                        topic_progress_list.append(TopicProgressDetail(
                            name=topic_name,
                            description=topic_description,
                            progress=topic_progress,
                            last_studied=topic_last_studied
                        ))
                        
                        # Get materials for this topic
                        materials_data = topic_info.get('materials', {})
                        for material_id, material_info in materials_data.items():
                            # Try to get material title from Firestore
                            material_title = material_id  # Default to ID if not found
                            material_type = "unknown"
                            
                            try:
                                material_ref = db_firestore.collection('learning_materials').document(material_id)
                                material_doc = material_ref.get()
                                if material_doc.exists:
                                    material_data = material_doc.to_dict()
                                    material_title = material_data.get('title', material_id)
                                    material_type = material_data.get('type', "unknown")
                            except Exception:
                                # Silently continue if material not found
                                pass
                            
                            # Get and convert last_accessed if it exists
                            last_accessed = material_info.get('lastAccessed')
                            if last_accessed and hasattr(last_accessed, 'todate'):
                                last_accessed = last_accessed.todate()
                            
                            # Add to materials list
                            materials_list.append(MaterialProgress(
                                id=material_id,
                                title=material_title,
                                type=material_type,
                                completed=material_info.get('completed', False),
                                last_accessed=last_accessed
                            ))
                    
                    # Calculate average progress
                    if topic_count > 0:
                        overall_progress = total_progress / topic_count
        
        # Sort topics by progress (descending)
        topic_progress_list.sort(key=lambda x: x.progress, reverse=True)
        
        # Sort materials by last accessed (most recent first)
        materials_list.sort(key=lambda x: x.last_accessed or datetime.min, reverse=True)
        
        # Limit to 5 most recent materials
        recent_materials = materials_list[:5]
        
        return SubjectDetailResponse(
            name=subject_name,
            description=subject_description,
            overall_progress=overall_progress,
            topics=topic_progress_list,
            recent_materials=recent_materials
        )
        
    except HTTPException:
        # Re-raise HTTP exceptions
        raise
    except Exception as e:
        print(f"Error getting subject detail: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error retrieving subject detail: {str(e)}") from e


@router.get("/dashboard")
async def get_dashboard_data(user_id: str = Query(..., description="Firebase user ID")) -> DashboardResponse:
    """Get dashboard data for a student"""
    try:
        # Validate user exists
        user_ref = db_firestore.collection('users').document(user_id)
        user = user_ref.get()
        
        if not user.exists:
            raise HTTPException(status_code=404, detail="User not found")
            
        # --- 1. Get Subject Progress ---
        subjects_progress = []
        
        # Get student's subject list
        user_data = user.to_dict()
        user_subjects = user_data.get('subjects', [])
        
        # Use subjects by name only (not by ID)
        all_subjects = {}
        subjects_ref = db_firestore.collection('subjects')
        for subject in subjects_ref.stream():
            subject_data = subject.to_dict()
            # Store by name since name is the unique identifier
            all_subjects[subject_data.get('name', '')] = subject_data
        
        # Get progress data
        progress_ref = db_firestore.collection('student_progress').document(user_id)
        progress_doc = progress_ref.get()
        
        if progress_doc.exists:
            progress_data = progress_doc.to_dict()
            subjects_data = progress_data.get('subjects', {})
            
            # Process each subject the user is enrolled in
            for subject_name in user_subjects:
                subject_progress = 0
                last_studied = None
                
                # Check if this subject has progress data
                if subject_name in subjects_data:
                    subject_info = subjects_data[subject_name]
                    topics_data = subject_info.get('topics', {})
                    
                    # Calculate average progress across topics
                    if topics_data:
                        total_progress = 0
                        latest_study_time = None
                        topic_count = 0
                        
                        for topic_name, topic_info in topics_data.items():
                            total_progress += topic_info.get('progress', 0)
                            topic_count += 1
                            
                            # Track the most recent study time
                            topic_last_studied = topic_info.get('lastStudied')
                            if topic_last_studied:
                                # Convert Firestore timestamp to datetime if needed
                                if hasattr(topic_last_studied, 'timestamp'):
                                    last_studied_datetime = topic_last_studied
                                else:
                                    # If it's already a datetime or something else, try to use it as is
                                    last_studied_datetime = topic_last_studied
                                
                                if latest_study_time is None or last_studied_datetime > latest_study_time:
                                    latest_study_time = last_studied_datetime
                                    last_studied = last_studied_datetime
                        
                        if topic_count > 0:
                            subject_progress = total_progress / topic_count
                else:
                    # No progress data yet, initialize with 0
                    subject_progress = 0
                
                # Add to results
                subjects_progress.append(
                    SubjectProgress(
                        name=subject_name,
                        progress=subject_progress,
                        last_studied=last_studied
                    )
                )
        else:
            # No progress data, initialize empty records for user's subjects
            for subject_name in user_subjects:
                subjects_progress.append(
                    SubjectProgress(
                        name=subject_name,
                        progress=0,
                        last_studied=None
                    )
                )
        
        # --- 2. Calculate Study Streak ---
        current_streak = 0
        longest_streak = 0
        last_study_date = None
        
        # Get all learning sessions for this user
        sessions_ref = db_firestore.collection('learning_sessions')
        # Skip order_by to avoid index requirements for testing
        sessions_query = sessions_ref.where('studentId', '==', user_id)
        sessions = list(sessions_query.stream())
        
        if sessions:
            # Get unique study dates (convert Firestore timestamps to dates)
            study_dates = set()
            for session in sessions:
                session_data = session.to_dict()
                started_at = session_data.get('startedAt')
                if started_at:
                    # Convert to datetime if it's a Firestore timestamp
                    if hasattr(started_at, 'todate'):
                        started_at_datetime = started_at.todate()
                    else:
                        started_at_datetime = started_at
                        
                    date_str = started_at_datetime.date().isoformat()
                    study_dates.add(date_str)
                    
                    # Track most recent study date
                    if last_study_date is None or started_at_datetime > last_study_date:
                        last_study_date = started_at_datetime
            
            # Sort dates in descending order
            sorted_dates = sorted(list(study_dates), reverse=True)
            
            if sorted_dates:
                # Calculate current streak
                today = datetime.now().date()
                yesterday = (today - timedelta(days=1)).isoformat()
                
                # Check if studied today or yesterday to maintain streak
                if today.isoformat() in sorted_dates or yesterday in sorted_dates:
                    current_streak = 1  # Start with 1 for today/yesterday
                    
                    # Convert dates to datetime.date objects for comparison
                    date_objects = [datetime.fromisoformat(date_str).date() for date_str in sorted_dates]
                    
                    # Find the most recent study date (today or yesterday)
                    if today in date_objects:
                        check_date = today
                    else:
                        check_date = today - timedelta(days=1)  # yesterday
                    
                    # Look back day by day to calculate streak
                    while True:
                        prev_date = check_date - timedelta(days=1)
                        if prev_date.isoformat() in sorted_dates:
                            current_streak += 1
                            check_date = prev_date
                        else:
                            break
                
                # Calculate longest streak
                streak = 1
                longest = 1
                
                # Convert to datetime.date objects and sort chronologically
                date_objects = sorted([datetime.fromisoformat(date_str).date() for date_str in sorted_dates])
                
                for i in range(1, len(date_objects)):
                    if (date_objects[i] - date_objects[i-1]).days == 1:
                        streak += 1
                    else:
                        streak = 1
                    longest = max(longest, streak)
                
                longest_streak = longest
        
        # --- 3. Get Quiz Statistics ---
        total_quizzes = 0
        quizzes_passed = 0
        avg_score = 0
        recent_scores = []
        
        # Get all quiz attempts for this user
        attempts_ref = db_firestore.collection('quiz_attempts')
        attempts_query = attempts_ref.where('studentId', '==', user_id)
        attempts = list(attempts_query.stream())
        
        if attempts:
            total_quizzes = len(attempts)
            total_score = 0
            
            for attempt in attempts:
                attempt_data = attempt.to_dict()
                score = attempt_data.get('score', 0)
                total_score += score
                
                # Count passed quizzes (score >= 70)
                if score >= 70:
                    quizzes_passed += 1
                
                # Get most recent scores (up to 5)
                if len(recent_scores) < 5:
                    recent_scores.append(score)
            
            if total_quizzes > 0:
                avg_score = total_score / total_quizzes
        
        # --- 4. Get Weekly Study Sessions ---
        weekly_sessions = []
        
        # Get today's date and calculate the date 7 days ago
        today = datetime.now().date()
        week_ago = today - timedelta(days=6)  # Include today (7 days total)
        
        # Initialize sessions for the past week with 0 minutes
        for i in range(7):
            date = week_ago + timedelta(days=i)
            weekly_sessions.append({
                'date': date.isoformat(),
                'minutes_studied': 0
            })
        
        # Update with actual study time from learning sessions
        if sessions:
            for session in sessions:
                session_data = session.to_dict()
                started_at = session_data.get('startedAt')
                
                # Convert Firestore timestamp to datetime if needed
                if started_at:
                    if hasattr(started_at, 'todate'):
                        started_at_datetime = started_at.todate()
                    else:
                        started_at_datetime = started_at
                    
                    if started_at_datetime.date() >= week_ago and started_at_datetime.date() <= today:
                        session_date = started_at_datetime.date().isoformat()
                        duration = session_data.get('duration', 0) or 0  # Default to 0 if None
                        
                        # Add minutes to the appropriate day
                        for day_data in weekly_sessions:
                            if day_data['date'] == session_date:
                                day_data['minutes_studied'] += duration
                                break
        
        # Create final response
        return DashboardResponse(
            subjects=subjects_progress,
            study_streak=StudyStreak(
                current_streak=current_streak,
                longest_streak=longest_streak,
                last_study_date=last_study_date
            ),
            quiz_statistics=QuizStatistics(
                total_quizzes=total_quizzes,
                quizzes_passed=quizzes_passed,
                average_score=avg_score,
                recent_scores=recent_scores
            ),
            weekly_study_sessions=[StudySession(**session) for session in weekly_sessions]
        )
        
    except Exception as e:
        print(f"Error getting dashboard data: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error retrieving dashboard data: {str(e)}") from e
