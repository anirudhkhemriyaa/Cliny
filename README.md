# 🩺 Cliny

Real-time clinic queue management — patients book and track their token, doctors see a live waiting list with wait-time estimates and one-click "call next."

![FastAPI](https://img.shields.io/badge/FastAPI-005571?style=for-the-badge&logo=fastapi&logoColor=white)
![Redis](https://img.shields.io/badge/Redis-DC382D?style=for-the-badge&logo=redis&logoColor=white)
![WebSockets](https://img.shields.io/badge/WebSockets-000000?style=for-the-badge&logo=socketdotio&logoColor=white)
![Python](https://img.shields.io/badge/Python-3776AB?style=for-the-badge&logo=python&logoColor=white)

---

## ✨ Features

- **Patient view** — book a token, track its live position, see estimated wait time
- **Doctor view** — waiting list with wait duration + estimates per patient, and a one-click "Call Next"
- **Live updates** — queue state pushes to all connected clients over WebSockets, no manual refresh needed
- **Lightweight** — Redis-backed token state, no database setup required

---

## 🏗️ Architecture

```mermaid
flowchart LR
    A["Patient\nBooking Request"] --> B["FastAPI Backend"]
    B --> C[("Redis\ntoken:&lt;id&gt;")]
    B --> D["WebSocket Hub\n/ws"]
    D -->|push update| E["Doctor Queue View\n/doctor/"]
    D -->|push update| F["Patient Tracking View\n/"]
    E -->|"Call Next"| B
    B -->|"set called_at"| C
    F -->|poll fallback| G["GET /doctor/queue"]
    G --> B

    style C fill:#DC382D,color:#fff
    style D fill:#1A1B27,color:#fff
    style B fill:#005571,color:#fff
```

**How it flows:**
1. A patient books a token → FastAPI writes it to Redis as `token:<id>` with a `created_at` timestamp
2. The doctor's queue page gets live updates via the `/ws` WebSocket, with `/doctor/queue` as a polling fallback
3. When the doctor calls a patient, the backend sets `called_at` on that token in Redis and broadcasts the update to every connected client

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Backend | FastAPI |
| State / Queue | Redis |
| Real-time | WebSockets |
| Language | Python 3 |

---

## 🚀 Run Locally

**1. Start Redis** (required)

```bash
redis-server
```

**2. Install dependencies**

```bash
python3 -m pip install -r requirements.txt
```

**3. Start the API**

```bash
python3 -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

**4. Open in your browser**

| View | URL |
|---|---|
| 🧑 Patient | `http://localhost:8000/` |
| 🩺 Doctor | `http://localhost:8000/doctor/` |

---

## 📓 Notes

- Tokens are stored in Redis under the key `token:<id>` and include a `created_at` timestamp, plus `called_at` once a token has been called.
- The doctor queue page polls `GET /doctor/queue` and also refreshes live on WebSocket events from `/ws` — so it stays in sync even if a socket connection drops.

---

<p align="center"><i>Built by <a href="https://github.com/anirudhkhemriyaa">Anirudha Khemriya</a></i></p>
