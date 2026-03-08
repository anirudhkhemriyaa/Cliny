const callNextBtn = document.getElementById("call-next")
const avgMinsInput = document.getElementById("avg-mins")

const curTokenEl = document.getElementById("doc-current-token")
const curNameEl = document.getElementById("doc-current-name")
const curDeptEl = document.getElementById("doc-current-dept")
const curWaitEl = document.getElementById("doc-current-wait")
const actionMsgEl = document.getElementById("doc-action-msg")

const statWaitingEl = document.getElementById("stat-waiting")
const statLongestEl = document.getElementById("stat-longest")
const statAvgEl = document.getElementById("stat-avg")
const lastUpdatedEl = document.getElementById("doc-last-updated")

const queueBody = document.getElementById("doc-queue-body")

function clampInt(value, min, max, fallback) {
  const n = Number.parseInt(value, 10)
  if (Number.isNaN(n)) return fallback
  return Math.max(min, Math.min(max, n))
}

function fmtDuration(seconds) {
  if (seconds == null || !Number.isFinite(seconds) || seconds < 0) return "—"
  const s = Math.floor(seconds)
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const ss = s % 60

  if (h > 0) return `${h}h ${m}m`
  if (m > 0) return `${m}m ${ss}s`
  return `${ss}s`
}

function fmtTime(ts) {
  if (!ts) return "—"
  try {
    return new Date(ts * 1000).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
  } catch {
    return "—"
  }
}

function getAvgMins() {
  return clampInt(avgMinsInput.value, 1, 60, 5)
}

function setAvgMins(value) {
  avgMinsInput.value = String(clampInt(value, 1, 60, 5))
}

function renderQueue(data) {
  const now = data?.now
  const current = data?.current || null
  const queue = Array.isArray(data?.queue) ? data.queue : []

  curTokenEl.textContent = current?.token || "—"
  curNameEl.textContent = current?.name || "—"
  curDeptEl.textContent = current?.department || "—"
  curWaitEl.textContent = fmtDuration(current?.waited_seconds)

  statWaitingEl.textContent = String(queue.length)

  const waits = queue
    .map((x) => x?.waited_seconds)
    .filter((x) => Number.isFinite(x) && x >= 0)

  if (waits.length === 0) {
    statLongestEl.textContent = "—"
    statAvgEl.textContent = "—"
  } else {
    const longest = Math.max(...waits)
    const avg = waits.reduce((a, b) => a + b, 0) / waits.length
    statLongestEl.textContent = fmtDuration(longest)
    statAvgEl.textContent = fmtDuration(avg)
  }

  lastUpdatedEl.textContent = now ? `Updated ${fmtTime(now)}` : "—"

  queueBody.innerHTML = ""
  if (queue.length === 0) {
    const tr = document.createElement("tr")
    const td = document.createElement("td")
    td.colSpan = 6
    td.className = "td-empty"
    td.textContent = "No patients in queue"
    tr.appendChild(td)
    queueBody.appendChild(tr)
    return
  }

  const avgMins = getAvgMins()
  queue.forEach((item, idx) => {
    const position = item?.position ?? (idx + 1)
    const waited = fmtDuration(item?.waited_seconds)
    const estRemaining = Number.isFinite(position) ? `${position * avgMins} mins` : "—"

    const tr = document.createElement("tr")
    tr.innerHTML = `
      <td>${position}</td>
      <td><span class="mono">${item?.token || "—"}</span></td>
      <td>${item?.name || "—"}</td>
      <td>${item?.department || "—"}</td>
      <td>${waited}</td>
      <td>${estRemaining}</td>
    `
    queueBody.appendChild(tr)
  })
}

async function fetchDoctorQueue() {
  try {
    const res = await fetch("/doctor/queue")
    if (!res.ok) return
    const data = await res.json()
    renderQueue(data)
  } catch {}
}

async function callNext() {
  callNextBtn.disabled = true
  actionMsgEl.textContent = "Calling next…"
  try {
    const res = await fetch("/doctor/next", { method: "POST" })
    if (!res.ok) {
      actionMsgEl.textContent = "Failed to call next."
      return
    }
    actionMsgEl.textContent = "Next token called."
    fetchDoctorQueue()
  } catch {
    actionMsgEl.textContent = "Server error."
  } finally {
    setTimeout(() => {
      callNextBtn.disabled = false
      actionMsgEl.textContent = ""
    }, 700)
  }
}

function initWebSocket() {
  let protocol = location.protocol === "https:" ? "wss:" : "ws:"
  let ws = new WebSocket(protocol + "//" + location.host + "/ws")

  ws.onmessage = function () {
    fetchDoctorQueue()
  }

  ws.onclose = function () {
    setTimeout(initWebSocket, 5000)
  }
}

callNextBtn.addEventListener("click", callNext)

avgMinsInput.addEventListener("change", () => {
  const value = getAvgMins()
  setAvgMins(value)
  try {
    localStorage.setItem("cliny_avg_mins", String(value))
  } catch {}
  fetchDoctorQueue()
})

try {
  const saved = localStorage.getItem("cliny_avg_mins")
  if (saved) setAvgMins(saved)
} catch {}

fetchDoctorQueue()
setInterval(fetchDoctorQueue, 4000)
initWebSocket()

