from datetime import datetime, timezone
from inspect import Parameter
from typing import Generic, Literal, Optional, TypeVar
import uuid

import pydantic
from sqlmodel import SQLModel, Field, Column, JSON


class FlashcardItem(SQLModel):
    id: str
    imageFileId: str
    label: str = Field(min_length=1, max_length=50)

class CustomQuestion(SQLModel):
    id: str
    prompt: str = pydantic.Field(min_length=1, max_length=50)
    options: list[FlashcardItem] = Field(min_length=2, max_length=4)
    correctId: str




class UserBase(SQLModel):
    id: str = Field(primary_key=True, index=True)
    password: str = Field(min_length=4, max_length=50)
    savedSets: list[int] = Field(default=[], sa_column=Column(JSON))
    createdAt: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class FlashcardSetBase(SQLModel):
    id: int = Field(primary_key=True, index=True)
    name: str = Field(min_length=1, max_length=50)
    description: str = Field(min_length=1, max_length=200)
    items: list[FlashcardItem] = Field(default=[], sa_column=Column(JSON))
    questions: list[CustomQuestion] = Field(default=[], sa_column=Column(JSON))
    questionCount: int = Field(default=10)
    secondsPerAnswer: int | None = Field(default=None)
    maxMistakes: int | None = Field(default=None)
    public: bool = Field(default=False)
    createdAt: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    ownerId: str = Field(foreign_key="user.id", ondelete="CASCADE")




class FlashcardSetRatingBase(SQLModel):
    userId: str = Field(foreign_key="user.id", primary_key=True, index=True, ondelete="CASCADE")
    setId: int = Field(foreign_key="flashcardset.id", primary_key=True, index=True, ondelete="CASCADE")
    score: int = Field(ge=1, le=5)
    createdAt: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class QuizResultBase(SQLModel):
    id: int | None = Field(default=None, primary_key=True, index=True)
    setId: int = Field(foreign_key="flashcardset.id", ondelete="CASCADE")
    userId: str = Field(foreign_key="user.id", ondelete="CASCADE")
    correct: int
    total: int
    date: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    failed: bool = Field(default=False)


class FullQuizResult(QuizResultBase):
    flashcardSet: FlashcardSetBase



class FileInfoBase(SQLModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()), primary_key=True, index=True)
    contentType: str








class User(UserBase, table=True):
    pass

class FlashcardSet(FlashcardSetBase, table=True):
    pass

class FlashcardSetRating(FlashcardSetRatingBase, table=True):
    pass

class QuizResult(QuizResultBase, table=True):
    pass

class FileInfo(FileInfoBase, table=True):
    pass




class LoginRequest(SQLModel):
    id: str = Field(min_length=3, max_length=50)
    password: str = Field(min_length=4, max_length=50)

class LoginResponse(SQLModel):
    token: str





class GetCurrentUserResponse(SQLModel):
    id: str
    createdAt: datetime


class UserStatistics(SQLModel):
    userId: str
    totalTests: int
    totalQuestions: int
    totalCorrect: int
    totalAccuracy: int


class GetFullUserStatisticsResponse(UserStatistics):
    history: list[FullQuizResult]



class CatalogFlashcardSet(FlashcardSetBase):
    rating: float | None = Field(default=None)
    saved: bool = Field(default=False)


class FlashcardSetWithSahreKey(FlashcardSetBase):
    shareKey: str | None = Field(default=None)

class GetLeaderboardResponse(SQLModel):
    totalUsersWithStats: int
    totalCorrectAnswers: int
    topUsers: list[UserStatistics]





class SubmitQuizResultRequest(SQLModel):
    setId: int
    total: int
    correct: int


class CreateSetRequest(SQLModel):
    name: str = Field(min_length=1, max_length=50)
    description: str = Field(min_length=1, max_length=200)
    items: list[FlashcardItem] = Field(default=[])
    questions: list[CustomQuestion] = Field(default=[])
    questionCount: int = Field(default=10)
    secondsPerAnswer: int | None = Field(default=None)
    maxMistakes: int | None = Field(default=None)
    public: bool = Field(default=False)








T = TypeVar("T")

class PagedResponse(SQLModel, Generic[T]):
    total: int
    items: list[T]