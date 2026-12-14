from fastapi import Depends, HTTPException, status
from fastapi.params import Security
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from passlib.context import CryptContext
from database import get_db
from models import User
import bcrypt
import jwt

from config import Config



def hash_password(password: str) -> str:
    password_bytes = password.encode("utf-8")
    salt = bcrypt.gensalt()
    hashed = bcrypt.hashpw(password_bytes, salt)
    return hashed.decode("utf-8")

def verify_password(plain_password: str, hashed_password: str) -> bool:
    try:
        return bcrypt.checkpw(plain_password.encode("utf-8"), hashed_password.encode("utf-8"))
    except ValueError:
        return False



def create_access_token(data: str) -> str:
    return jwt.encode({"s": data}, Config.SECRET_KEY, algorithm="HS256")

def decode_access_token(token: str) -> str:
    try:
        return jwt.decode(token, Config.SECRET_KEY, algorithms=["HS256"]).get("s")
    except:
        return None


async def get_current_user(auth: HTTPAuthorizationCredentials = Security(HTTPBearer()), db = Depends(get_db)):
    credentials_exception = HTTPException(status_code=status.HTTP_401_UNAUTHORIZED)
    username: str = decode_access_token(auth.credentials)
    if username is None:
        raise credentials_exception
    user = await db.get(User, username)
    if user is None:
        raise credentials_exception
    return user

