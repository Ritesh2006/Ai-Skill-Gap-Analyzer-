import logging
import time
from datetime import datetime, timezone
from typing import Optional
from urllib.parse import quote, unquote
from motor.motor_asyncio import AsyncIOMotorClient, AsyncIOMotorDatabase
from app.core.config import settings

logger = logging.getLogger("uvicorn.error")


class MongoDBManager:
    client: Optional[AsyncIOMotorClient] = None
    db: Optional[AsyncIOMotorDatabase] = None
    is_connected: bool = False
    init_attempted: bool = False
    last_attempt_ts: float = 0.0
    last_status: str = "uninitialized"


mongo_manager = MongoDBManager()


def _is_valid_mongo_uri(uri: str) -> bool:
    u = (uri or "").strip()
    if not u:
        return False
    if "<db_password>" in u or "<password>" in u or "<username>" in u:
        return False
    return True


def _normalize_mongo_uri(uri: str) -> str:
    """Safely URL-encodes Atlas user credentials while preserving the host & query string."""
    u = (uri or "").strip()
    if "://" not in u:
        return u
    scheme, rest = u.split("://", 1)
    if "@" not in rest:
        return u
    userinfo, host_part = rest.rsplit("@", 1)
    if ":" not in userinfo:
        return u
    username, password = userinfo.split(":", 1)
    safe_user = quote(unquote(username), safe="")
    safe_pass = quote(unquote(password), safe="")
    return f"{scheme}://{safe_user}:{safe_pass}@{host_part}"


def get_mongo_client() -> Optional[AsyncIOMotorClient]:
    if not _is_valid_mongo_uri(settings.MONGODB_URL):
        return None
    if mongo_manager.client is None:
        mongo_uri = _normalize_mongo_uri(settings.MONGODB_URL)
        mongo_manager.client = AsyncIOMotorClient(
            mongo_uri,
            maxPoolSize=settings.MONGODB_MAX_POOL_SIZE,
            minPoolSize=settings.MONGODB_MIN_POOL_SIZE,
            serverSelectionTimeoutMS=5000,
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


async def _ensure_indexes(db: AsyncIOMotorDatabase):
    index_specs = [
        (db.users, "email", {"unique": True}),
        (db.user_profiles, "user_email", {"unique": True, "sparse": True}),
        (db.user_profiles, "user_id", {"unique": True, "sparse": True}),
        (db.resumes, "user_id", {}),
        (db.interviews, "user_id", {}),
        (db.mindmaps, "target_role", {}),
        (db.skill_gaps, "cache_key", {}),
        (db.career_recommendations, "cache_key", {}),
        (db.agent_traces, "created_at", {}),
        (db.roadmaps, "user_id", {}),
        (db.skills, "name", {"unique": True}),
        (db.careers, "title", {"unique": True}),
        (db.jobs, [("title", "text"), ("skills", "text")], {}),
    ]
    for collection, keys, kwargs in index_specs:
        try:
            await collection.create_index(keys, **kwargs)
        except Exception as idx_err:
            logger.warning(f"MongoDB index notice on {collection.name}: {idx_err}")


def should_attempt_init() -> bool:
    if mongo_manager.is_connected:
        return False
    if not _is_valid_mongo_uri(settings.MONGODB_URL):
        return not mongo_manager.init_attempted
    if not mongo_manager.init_attempted:
        return True
    return (time.monotonic() - mongo_manager.last_attempt_ts) > 15.0


async def init_mongo_db():
    """Initializes MongoDB connection, materializes the database, and ensures indexes."""
    mongo_manager.init_attempted = True
    mongo_manager.last_attempt_ts = time.monotonic()

    if not _is_valid_mongo_uri(settings.MONGODB_URL):
        mongo_manager.is_connected = False
        mongo_manager.last_status = "placeholder_uri: replace <db_password> in MONGODB_URL"
        logger.info("MongoDB URI contains unfilled placeholder; using Persistent Local Storage.")
        return

    try:
        client = get_mongo_client()
        if client is None:
            mongo_manager.is_connected = False
            mongo_manager.last_status = "invalid_uri"
            return

        await client.admin.command("ping")
        mongo_manager.db = client[settings.MONGODB_DB_NAME]
        mongo_manager.is_connected = True
        mongo_manager.last_status = "connected"
        logger.info(f"Connected to MongoDB (Database: {settings.MONGODB_DB_NAME})")

        db = mongo_manager.db
        await db.app_metadata.update_one(
            {"_id": "platform_init"},
            {
                "$set": {
                    "service": settings.PROJECT_NAME,
                    "version": settings.VERSION,
                    "database": settings.MONGODB_DB_NAME,
                    "updated_at": datetime.now(timezone.utc).isoformat(),
                }
            },
            upsert=True,
        )
        await _ensure_indexes(db)
        logger.info("MongoDB database, collections, and indexes ensured successfully.")
    except Exception as e:
        if mongo_manager.client is not None:
            try:
                mongo_manager.client.close()
            except Exception:
                pass
        mongo_manager.client = None
        mongo_manager.db = None
        mongo_manager.is_connected = False
        err_name = type(e).__name__
        err_msg = str(e)
        if "Authentication failed" in err_msg or "bad auth" in err_msg.lower():
            mongo_manager.last_status = "auth_failed: check MONGODB_URL username/password"
        elif "ServerSelectionTimeoutError" in err_name or "timed out" in err_msg.lower():
            mongo_manager.last_status = "network_timeout: check Atlas Network Access IP whitelist (allow 0.0.0.0/0)"
        else:
            mongo_manager.last_status = f"connection_error:{err_name}"
        logger.warning(f"MongoDB offline or unreachable ({err_name}). Running in Persistent Local Storage mode.")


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
        mongo_manager.last_status = "closed"
        logger.info("MongoDB connection closed.")
