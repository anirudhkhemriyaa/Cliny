import uuid
import time
from app.redis_client import redis_client

QUEUE_KEY = "clinic:queue"
CURRENT_TOKEN = "clinic:current"


def _now_ts() -> int:

    return int(time.time())


def create_token(name: str, phone: str, department: str | None = None):

    token_id = str(uuid.uuid4())[:6]

    key = f"token:{token_id}"

    redis_client.hset(
        key,
        mapping={
            "name": name,
            "phone": phone,
            "department": (department or "").strip(),
            "status": "waiting",
            "created_at": str(_now_ts()),
        }
    )

    # expire token after 24 hours
    redis_client.expire(key, 86400)

    redis_client.rpush(QUEUE_KEY, token_id)

    return token_id


def get_position(token_id: str):

    queue = redis_client.lrange(QUEUE_KEY, 0, -1)

    if token_id in queue:
        return queue.index(token_id) + 1

    return None


def get_token(token_id: str) -> dict | None:

    if not token_id:
        return None

    if redis_client.exists(f"token:{token_id}") == 0:
        return None

    data = redis_client.hgetall(f"token:{token_id}") or {}
    data["token"] = token_id

    for k in ("created_at", "called_at", "served_at"):
        if k in data and data[k] != "":
            try:
                data[k] = int(data[k])
            except Exception:
                pass

    return data


def get_token_status(token_id: str) -> dict | None:

    token = get_token(token_id)
    if not token:
        return None

    current = redis_client.get(CURRENT_TOKEN)
    position = get_position(token_id)

    return {
        "token": token_id,
        "status": token.get("status"),
        "position": position,
        "is_current": token_id == current,
        "department": token.get("department") or None,
        "created_at": token.get("created_at"),
        "called_at": token.get("called_at"),
        "served_at": token.get("served_at"),
    }


def get_queue():

    queue = redis_client.lrange(QUEUE_KEY, 0, -1)

    current = redis_client.get(CURRENT_TOKEN)

    return {
        "current": current,
        "queue": queue
    }

def clean_queue():

    queue_ids = redis_client.lrange(QUEUE_KEY, 0, -1)

    for token_id in queue_ids:
        if redis_client.exists(f"token:{token_id}") == 0:
            redis_client.lrem(QUEUE_KEY, 0, token_id)

def get_queue_details():
    clean_queue()
    now = _now_ts()
    queue_ids = redis_client.lrange(QUEUE_KEY, 0, -1)
    current_id = redis_client.get(CURRENT_TOKEN)

    queue = []
    for idx, token_id in enumerate(queue_ids):
        token = get_token(token_id) or {"token": token_id}
        created_at = token.get("created_at")
        waited_seconds = now - created_at if isinstance(created_at, int) else None

        queue.append({
            "token": token_id,
            "position": idx + 1,
            "name": token.get("name"),
            "department": token.get("department") or None,
            "status": token.get("status") or "waiting",
            "created_at": created_at,
            "waited_seconds": waited_seconds,
        })

    current = None
    if current_id:
        token = get_token(current_id) or {"token": current_id}
        called_at = token.get("called_at")
        waiting_since = called_at if isinstance(called_at, int) else token.get("created_at")
        waited_seconds = now - waiting_since if isinstance(waiting_since, int) else None

        current = {
            "token": current_id,
            "name": token.get("name"),
            "department": token.get("department") or None,
            "status": token.get("status") or "serving",
            "created_at": token.get("created_at"),
            "called_at": token.get("called_at"),
            "waited_seconds": waited_seconds,
        }

    return {
        "now": now,
        "current": current,
        "queue": queue,
        "count_waiting": len(queue),
    }


def call_next():

    prev_current = redis_client.get(CURRENT_TOKEN)
    if prev_current:
        redis_client.hset(
            f"token:{prev_current}",
            mapping={
                "status": "done",
                "served_at": str(_now_ts()),
            }
        )

    token = redis_client.lpop(QUEUE_KEY)

    if token:
        redis_client.set(CURRENT_TOKEN, token)
        redis_client.hset(
            f"token:{token}",
            mapping={
                "status": "serving",
                "called_at": str(_now_ts()),
            }
        )

    return token