import logging
from typing import Optional
from motor.motor_asyncio import AsyncIOMotorClient, AsyncIOMotorDatabase
from app.core.config import settings

logger = logging.getLogger("uvicorn.error")


class MongoDBManager:
    client: Optional[AsyncIOMotorClient] = None
    db: Optional[AsyncIOMotorDatabase] = None
    is_connected: bool = False
    init_attempted: bool = False


mongo_manager = MongoDBManager()


def _is_valid_mongo_uri(uri: str) -> bool:
    u = (uri or "").strip()
    if not u:
        return False
    if "<db_password>" in u or "<password>" in u or "<username>" in u:
        return False
    return True


def get_mongo_client() -> Optional[AsyncIOMotorClient]:
    if not _is_valid_mongo_uri(settings.MONGODB_URL):
        return None
    if mongo_manager.client is None:
        mongo_manager.client = AsyncIOMotorClient(
            settings.MONGODB_URL,
            maxPoolSize=settings.MONGODB_MAX_POOL_SIZE,
            minPoolSize=settings.MONGODB_MIN_POOL_SIZE,
            serverSelectionTimeoutMS=2000,
        )
    return mongo_manager.client


def get_database() -> Optional[AsyncIOMotorDatabase]:
    if not mongo_manager.is_connected:
        return None
    if mongo_manager.db is None:
        client = get_mongo_client()
        if client is None:
            return None
        mongo_manager.db = client[settings.MONGODB_DB_NAME]
    return mongo_manager.db


async def get_db():
    """FastAPI Dependency for accessing MongoDB database."""
    yield get_database()


async def init_mongo_db():
    """Initializes MongoDB connection and ensures required indexes if configured."""
    mongo_manager.init_attempted = True
    if not _is_valid_mongo_uri(settings.MONGODB_URL):
        mongo_manager.is_connected = False
        logger.info("MongoDB URI contains unfilled placeholder; using Persistent Local Storage.")
        return

    try:
        client = get_mongo_client()
        if client is None:
            mongo_manager.is_connected = False
            return

        await client.admin.command("ping")
        mongo_manager.db = client[settings.MONGODB_DB_NAME]
        mongo_manager.is_connected = True
        logger.info(f"Connected to MongoDB (Database: {settings.MONGODB_DB_NAME})")

        db = mongo_manager.db
        await db.users.create_index("email", unique=True)
        await db.user_profiles.create_index("user_id", unique=True)
        await db.skills.create_index("name", unique=True)
        await db.careers.create_index("title", unique=True)
        await db.resumes.create_index("user_id")
        await db.roadmaps.create_index("user_id")
        await db.interviews.create_index("user_id")
        await db.jobs.create_index([("title", "text"), ("skills", "text")])
        logger.info("MongoDB collections and indexes ensured successfully.")
    except Exception as e:
        # Close client immediately so PyMongo background threads do not loop auth/network errors
        if mongo_manager.client is not None:
            try:
                mongo_manager.client.close()
            except Exception:
                pass
        mongo_manager.client = None
        mongo_manager.db = None
        mongo_manager.is_connected = False
        logger.warning(f"MongoDB offline or unreachable ({e}). Running in Persistent Local Storage mode.")


async def close_mongo_db():
    """Closes MongoDB connection pool."""
    if mongo_manager.client is not None:
        try:
            mongo_manager.client.close()
        except Exception:
            pass
        mongo_manager.client = None
        mongo_manager.db = None
        mongo_manager.is_connected = False
        logger.info("MongoDB connection closed.")
