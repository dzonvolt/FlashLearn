from fastapi import FastAPI
from fastapi.responses import PlainTextResponse
from fastapi.middleware.cors import CORSMiddleware

import database
from routers import auth, user, catalog, leaderboard, files

from config import Config



app = FastAPI(lifespan=database.lifespan)#, docs_url = None, redoc_url = None, openapi_url = None)


app.include_router(auth.router)
app.include_router(user.router)
app.include_router(catalog.router)
app.include_router(leaderboard.router)
app.include_router(files.router)


app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["Content-Disposition"],

)


# @app.get("/", response_class=PlainTextResponse)
# def handler():
#     return "Hello"





if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host=Config.HOST, port=Config.PORT, ssl_keyfile=Config.SSL_KEYFILE, ssl_certfile=Config.SSL_CERTFILE)
