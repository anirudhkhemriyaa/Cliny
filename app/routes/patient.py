from fastapi import APIRouter, HTTPException
from app.queue_service import create_token, get_queue, get_token_status

router = APIRouter()


@router.post("/book")

def book_token(name: str, phone: str, department: str | None = None):

    token = create_token(name, phone, department=department)

    return {
        "token": token
    }


@router.get("/status/{token_id}")

def token_status(token_id: str):

    status = get_token_status(token_id)
    if not status:
        raise HTTPException(status_code=404, detail="Token not found")

    return status


@router.get("/queue")

def queue_status():

    return get_queue()