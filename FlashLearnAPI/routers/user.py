from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlmodel import select
from database import get_db
from models import *
from auth import create_access_token, get_current_user


router = APIRouter(tags=["user"], prefix="/user")



@router.get("/me", response_model=GetCurrentUserResponse)
async def get_current_user_info(user = Depends(get_current_user)):
    return user


@router.get("/sets", response_model=list[FlashcardSetWithSahreKey])
async def get_user_sets(db = Depends(get_db), user : User = Depends(get_current_user)):
    created_sets = (await db.exec(select(FlashcardSet).where(FlashcardSet.ownerId == user.id))).all()
    saved_sets = user.savedSets
    saved_sets = (await db.exec(select(FlashcardSet).where(FlashcardSet.id.in_(saved_sets)))).all()
    flashcard_sets = created_sets + saved_sets
    
    return [
        FlashcardSetWithSahreKey.model_validate(
            flashcard_set, 
            update={"shareKey": create_access_token(flashcard_set.id) if not flashcard_set.public else None}
        )
        for flashcard_set in flashcard_sets
    ]



@router.get("/stats", response_model=GetFullUserStatisticsResponse)
async def get_user_stats(db = Depends(get_db), user: User = Depends(get_current_user)):
    statement = (
        select(QuizResult, FlashcardSet)
        .join(FlashcardSet, QuizResult.setId == FlashcardSet.id)
        .where(QuizResult.userId == user.id)
    )
    results = (await db.exec(statement)).all()
    
    total_tests = len(results)
    total_questions = sum(row[0].total for row in results)
    total_correct = sum(row[0].correct for row in results)
    total_accuracy = int((total_correct / total_questions) * 100) if total_questions > 0 else 0
    
    full_history = [
        FullQuizResult.model_validate(
            quiz_result, 
            update={"flashcardSet": FlashcardSetBase.model_validate(flashcard_set)}
        ) 
        for quiz_result, flashcard_set in results
    ]
    
    return GetFullUserStatisticsResponse(
        userId=user.id,
        totalAccuracy=total_accuracy,
        totalTests=total_tests,
        totalCorrect=total_correct,
        totalQuestions=total_questions,
        history=full_history
    )



@router.post("/result")
async def submit_quiz_result(request: SubmitQuizResultRequest, db = Depends(get_db), user : User = Depends(get_current_user)):
    new_result = QuizResult(
        userId=user.id,
        setId=request.setId,
        total=request.total,
        correct=request.correct
    )
    db.add(new_result)
    await db.commit()
    return Response(status_code=status.HTTP_201_CREATED)