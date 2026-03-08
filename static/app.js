const form = document.getElementById("booking-form")
const nameInput = document.getElementById("patient-name")
const phoneInput = document.getElementById("phone-number")
const deptSelect = document.getElementById("department")

const myToken = document.getElementById("my-token")
const myTokenMeta = document.getElementById("my-token-meta")

const currentToken = document.getElementById("current-token")
const nextToken = document.getElementById("next-token")
const waitingList = document.getElementById("waiting-list")

const errorEl = document.getElementById("form-error")

const trackForm = document.getElementById("track-form")
const trackInput = document.getElementById("track-token")
const trackResult = document.getElementById("track-result")


function estimateWait(position){

let minutes = position * 5

if(minutes <= 5) return "Estimated wait < 5 mins"

return "Estimated wait ~ " + minutes + " mins"

}


async function fetchQueue(){

try{

const res = await fetch("/patient/queue")

if(!res.ok) return

const data = await res.json()

const current = data.current || "—"
const queue = data.queue || []

currentToken.textContent = current
nextToken.textContent = queue[0] || "—"

waitingList.innerHTML = ""

if(queue.length === 0){

const li = document.createElement("li")
li.textContent = "No patients in queue"
waitingList.appendChild(li)

}else{

queue.forEach(token => {

const li = document.createElement("li")
li.textContent = token
waitingList.appendChild(li)

})

}

}catch(e){}

}


async function refreshMyToken(token){

try{

const res = await fetch("/patient/status/" + token)

if(!res.ok) return

const data = await res.json()

let pos = data.position
let status = data.status
let isCurrent = data.is_current

if(status === "serving" || isCurrent){

myTokenMeta.textContent = "You are now being served."

}else if(pos){

myTokenMeta.textContent =
"You are #" + pos + " in queue. " + estimateWait(pos)

}else{

myTokenMeta.textContent =
"You are not in queue"

}

}catch(e){}

}


form.addEventListener("submit", async function(e){

e.preventDefault()

errorEl.textContent=""

let name = nameInput.value.trim()
let phone = phoneInput.value.trim()
let department = (deptSelect && deptSelect.value ? deptSelect.value.trim() : "")

if(!name || !phone){

errorEl.textContent="Fill all fields"
return

}

try{

const params = new URLSearchParams({name,phone,department})

const res = await fetch("/patient/book?" + params,{
method:"POST"
})

if(!res.ok){

errorEl.textContent="Booking failed"
return

}

const data = await res.json()

const token = data.token

myToken.textContent = token
myTokenMeta.textContent = "Checking position..."

refreshMyToken(token)
fetchQueue()

}catch(err){

errorEl.textContent="Server error"

}

})


trackForm.addEventListener("submit", async function(e){

e.preventDefault()

let token = trackInput.value.trim()

if(!token){

trackResult.innerHTML = "<p>Enter token</p>"
return

}

try{

const res = await fetch("/patient/status/" + token)

if(!res.ok){

trackResult.innerHTML = "<p>Token not found</p>"
return

}

const data = await res.json()

let pos = data.position
let status = data.status
let isCurrent = data.is_current

if(status === "serving" || isCurrent){

trackResult.innerHTML =
"<p><strong>"+token+"</strong></p>"+
"<p>Status: <strong>Now serving</strong></p>"

}else if(pos){

trackResult.innerHTML =
"<p><strong>"+token+"</strong></p>"+
"<p>Position #"+pos+"</p>"+
"<p>"+estimateWait(pos)+"</p>"

}else{

trackResult.innerHTML =
"<p>Token not in queue</p>"

}

}catch(err){

trackResult.innerHTML =
"<p>Unable to fetch status</p>"

}

})


function initWebSocket(){

let protocol = location.protocol === "https:" ? "wss:" : "ws:"
let ws = new WebSocket(protocol + "//" + location.host + "/ws")

ws.onmessage = function(){

fetchQueue()

}

ws.onclose = function(){

setTimeout(initWebSocket,5000)

}

}

fetchQueue()
setInterval(fetchQueue,5000)
initWebSocket()