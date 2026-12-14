from fastapi import APIRouter, Depends, HTTPException, Query, status, Response
from sqlmodel import func, select
from database import get_db
from models import *
from auth import get_current_user, create_access_token, decode_access_token


router = APIRouter(tags=["catalog"], prefix="/catalog")



@router.get("/sets", response_model=list[CatalogFlashcardSet])
async def get_sets(db = Depends(get_db), user : User = Depends(get_current_user)):
    statement = (
        select(FlashcardSet, func.avg(FlashcardSetRating.score).label("rating"))
        .outerjoin(FlashcardSetRating, FlashcardSet.id == FlashcardSetRating.setId)
        .where(FlashcardSet.public == True)
        .group_by(FlashcardSet.id)
    )
    results = (await db.exec(statement)).all()

    created_sets = (await db.exec(select(FlashcardSet).where(FlashcardSet.ownerId == user.id))).all()
    created_sets = [flashcard_set.id for flashcard_set in created_sets]
    user_sets = user.savedSets + created_sets

    return [
        CatalogFlashcardSet.model_validate(
            flashcard_set, 
            update={
                "rating": rating, 
                "saved": flashcard_set.id in user_sets
            }
        )
        for flashcard_set, rating in results
    ]



@router.post("/create")
async def create_set(request: CreateSetRequest, db = Depends(get_db), user : User = Depends(get_current_user)):
    new_set = FlashcardSet(
        **request.model_dump(),
        ownerId=user.id,
    )
    db.add(new_set)
    await db.commit()
    return Response(status_code=status.HTTP_201_CREATED)


@router.delete("/delete/{set_id}")
async def delete_set(set_id: str, db = Depends(get_db), user : User = Depends(get_current_user)):
    flashcard_set = await db.get(FlashcardSet, set_id)
    if not flashcard_set:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Set not found")
    if flashcard_set.ownerId == user.id:
        await db.delete(flashcard_set)
    elif flashcard_set.id in user.savedSets:
        savedSets = list(user.savedSets)
        savedSets.remove(flashcard_set.id)
        user.savedSets = savedSets
    else:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Cannot delete this set")
    await db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/rate/{set_id}")
async def rate_set(set_id: str, score: int = Query(ge=1, le=5), db = Depends(get_db), user : User = Depends(get_current_user)):
    flashcard_set = await db.get(FlashcardSet, set_id)
    if not flashcard_set:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Set not found")
    set_ratings = (await db.exec(select(FlashcardSetRating).where(FlashcardSetRating.setId == set_id))).all()
    existing_rating = next((rating for rating in set_ratings if rating.userId == user.id), None)
    if existing_rating:
        existing_rating.score = score
    else:
        new_rating = FlashcardSetRating(userId=user.id, setId=set_id, score=score)
        db.add(new_rating)
    await db.commit()
    return Response(status_code=status.HTTP_200_OK)




@router.post("/save/{set_id}")
async def import_set(set_id: str, key: str | None = None, db = Depends(get_db), user : User = Depends(get_current_user)):
    flashcard_set : FlashcardSet = await db.get(FlashcardSet, set_id)
    if not flashcard_set:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Set not found")
    if not flashcard_set.public:
        set_id = decode_access_token(key)
        if set_id != flashcard_set.id:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Invalid key")
    if flashcard_set.id in user.savedSets:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Set is already saved")
    if flashcard_set.ownerId == user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You own this set")
    user.savedSets = user.savedSets + [flashcard_set.id]
    await db.commit()