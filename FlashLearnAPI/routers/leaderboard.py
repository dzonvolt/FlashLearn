from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import select, func
from database import get_db
from models import *
from auth import get_current_user


router = APIRouter(tags=["leaderboard"], prefix="/leaderboard")



@router.get("/", response_model=GetLeaderboardResponse)
async def get_leaderboard(db = Depends(get_db), user: User = Depends(get_current_user)):
    statement = (
        select(
            QuizResult.userId,
            func.count(QuizResult.id).label("totalTests"),
            func.sum(QuizResult.total).label("totalQuestions"),
            func.sum(QuizResult.correct).label("totalCorrect"),
        )
        .group_by(QuizResult.userId)
    )

    results = (await db.exec(statement)).all()

    entries = [
        UserStatistics(
            userId=row.userId,
            totalTests=row.totalTests,
            totalQuestions=row.totalQuestions,
            totalCorrect=row.totalCorrect,
            totalAccuracy=int((row.totalCorrect / row.totalQuestions) * 100) if row.totalQuestions > 0 else 0
        )
        for row in results
    ]

    entries.sort(key=lambda x: (x.totalCorrect, x.totalAccuracy), reverse=True)

    return GetLeaderboardResponse(
        totalUsersWithStats=len(entries),
        totalCorrectAnswers=sum(entry.totalCorrect for entry in entries),
        topUsers=entries[:100]
    )