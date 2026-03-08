from fastapi import APIRouter
from fastapi.responses import FileResponse

from app.queue_service import call_next, get_queue_details
from app.websocket_manager import manager

router = APIRouter()


@router.get("/")
def doctor_home():

    return FileResponse("static/doctor.html")


@router.get("/queue")
def doctor_queue():

    return get_queue_details()


@router.post("/next")

async def next_patient():

    token = call_next()

    await manager.broadcast({
        "event": "next_token",
        "token": token
    })

    return {
        "current_token": token
    }