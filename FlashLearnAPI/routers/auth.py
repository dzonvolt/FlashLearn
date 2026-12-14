from fastapi import APIRouter, Depends, HTTPException, status
from auth import create_access_token, hash_password, verify_password
from database import get_db
from models import *


router = APIRouter(tags=["auth"], prefix="/auth")



@router.post("/login", response_model=LoginResponse)
async def login(request: LoginRequest, db = Depends(get_db)):
    user = await db.get(User, request.id)
    if not user:
        user = User(
            id=request.id,
            password=hash_password(request.password)
        )
        db.add(user)
        await db.commit()
    elif not verify_password(request.password, user.password):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Неверное имя пользователя или пароль",
            )
    token = create_access_token(user.id)
    return LoginResponse(token=token)

