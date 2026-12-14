import hashlib
import os
import shutil
from typing import Optional
import uuid

from fastapi import APIRouter, Depends, File, HTTPException, Header, Query, Request, UploadFile, status
from fastapi.responses import FileResponse

from auth import get_current_user
from database import get_db
from models import FileInfo


router = APIRouter(tags=["files"], prefix="/files")


MAX_FILE_SIZE = 32 * 1024 * 1024
STORAGE_DIR = "./storage"
os.makedirs(STORAGE_DIR, exist_ok=True)



def get_file_path(file: FileInfo):
    return f"{STORAGE_DIR}/{file.id}"






@router.get("/file/{id}", response_class=FileResponse)
async def download_file(id: str, db = Depends(get_db)):
    file = await db.get(FileInfo, id)
    if not file: raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="file not found in databse")
    file_path = get_file_path(file)
    if not os.path.exists(file_path): raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="file not found in storage")
    return FileResponse(path=file_path, media_type=file.contentType, content_disposition_type="inline")



@router.post("/upload", response_model=FileInfo)
async def upload_file_request(file: UploadFile, db = Depends(get_db), user = Depends(get_current_user)):
    if not file.content_type.startswith("image/"):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="image required")
    if file.size > MAX_FILE_SIZE:
        raise HTTPException(status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE, detail="file to large")
    
    new_file = FileInfo(contentType=file.content_type)
    db.add(new_file)
    await db.flush()

    file_path = get_file_path(new_file)
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    await db.commit()
    return new_file
