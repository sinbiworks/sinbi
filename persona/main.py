from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(title="신비사주 API")

FRONTEND_ORIGINS = ["http://127.0.0.1:5173",
                    "http://localhost:5173", 
                    "https://sinbiworks.com", 
                    "https://www.sinbiworks.com",
                    "https://sinbisaju.com",
                    "https://www.sinbisaju.com"]

app.add_middleware(
    CORSMiddleware,
    allow_origins=FRONTEND_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)