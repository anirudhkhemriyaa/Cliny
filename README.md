# Cliny

Clinic queue system with:
- **Patient view**: book + track token, see live queue
- **Doctor view**: see waiting list with **wait duration + estimates**, and **call next**

## Run locally

1) Start Redis (required)

```bash
redis-server
```

2) Install dependencies

```bash
python3 -m pip install -r requirements.txt
```

3) Start the API

```bash
python3 -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

4) Open in browser
- Patient: `http://localhost:8000/`
- Doctor: `http://localhost:8000/doctor/`

## Notes

- Tokens are stored in Redis under `token:<id>` and include `created_at` (and `called_at` once a token is called).
- The doctor queue page polls `/doctor/queue` and also refreshes on websocket events from `/ws`.
