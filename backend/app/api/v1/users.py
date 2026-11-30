from fastapi import APIRouter, Header
from typing import Dict, Any, Optional
from app.schemas.common import StandardResponse
from app.core.security import decode_token
from app.core.database import get_database
from app.core.persistent_store import storage

router = APIRouter(prefix="/users", tags=["Users"])

@router.get("/me", response_model=StandardResponse[Dict[str, Any]])
async def get_current_user(authorization: Optional[str] = Header(None)):
    email = None
    name = None
    role = "STUDENT"
    if authorization and authorization.startswith("Bearer "):
        token = authorization.split(" ")[1]
        decoded = decode_token(token)
        email = decoded.get("sub")
        name = decoded.get("name")
        role = decoded.get("role", "STUDENT")

    if email:
        email_clean = email.lower().strip()
        # 1. Check MongoDB
        db = get_database()
        if db is not None:
            try:
                user_in_db = await db.users.find_one({"email": email_clean})
                if user_in_db:
                    return StandardResponse(data={
                        "id": user_in_db.get("id"),
                        "email": user_in_db.get("email"),
                        "full_name": user_in_db.get("full_name"),
                        "role": user_in_db.get("role", "STUDENT"),
                        "created_at": user_in_db.get("created_at")
                    })
            except Exception as e:
                print(f"[users.me] MongoDB notice: {e}")

        # 2. Check persistent disk storage
        local_user = storage.get_user_by_email(email_clean)
        if local_user:
            return StandardResponse(data={
                "id": local_user.get("id", f"usr-{email_clean}"),
                "email": local_user["email"],
                "full_name": local_user.get("full_name", name or "Student User"),
                "role": local_user.get("role", role),
                "created_at": local_user.get("created_at", "2026-01-15T08:00:00Z")
            })

    # Fallback to token information or clean defaults
    resolved_name = name or (email.split("@")[0].replace(".", " ").title() if email else "Guest User")
    data = {
        "id": "usr-current",
        "email": email or "user@example.com",
        "full_name": resolved_name,
        "role": role,
        "created_at": "2026-01-15T08:00:00Z"
    }
    return StandardResponse(data=data)
