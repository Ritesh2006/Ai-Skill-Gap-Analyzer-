from fastapi import APIRouter
from app.api.v1 import auth, users, profile, resume, careers, skills, jobs, roadmap, interviews, ai, admin

api_router = APIRouter()
api_router.include_router(auth.router)
api_router.include_router(users.router)
api_router.include_router(profile.router)
api_router.include_router(resume.router)
api_router.include_router(careers.router)
api_router.include_router(skills.router)
api_router.include_router(jobs.router)
api_router.include_router(roadmap.router)
api_router.include_router(interviews.router)
api_router.include_router(ai.router)
api_router.include_router(admin.router)
