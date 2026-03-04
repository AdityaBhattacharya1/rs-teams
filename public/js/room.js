// --- WebSocket connection (replaces socket.io) ---
const ws = new WebSocket(`ws://${window.location.hostname}:3000/chat`)
let myClientId = null
const myRoomId = params.get('room')

function wsSend(data) {
	if (ws.readyState === WebSocket.OPEN) {
		ws.send(JSON.stringify(data))
	}
}

const myvideo = document.querySelector('#vd1')
const roomid = params.get('room')
let username
const chatRoom = document.querySelector('.chat-cont')
const sendButton = document.querySelector('.chat-send')
const messageField = document.querySelector('.chat-input')
const videoContainer = document.querySelector('#vcont')
const overlayContainer = document.querySelector('#overlay')
const continueButt = document.querySelector('.continue-name')
const nameField = document.querySelector('#name-field')
const videoButt = document.querySelector('.novideo')
const audioButt = document.querySelector('.audio')
const cutCall = document.querySelector('.cutcall')
const screenShareButt = document.querySelector('.screenshare')
const whiteboardButt = document.querySelector('.board-icon')

//whiteboard js start
const whiteboardCont = document.querySelector('.whiteboard-cont')
const canvas = document.querySelector('#whiteboard')
const ctx = canvas.getContext('2d')

let boardVisisble = false

whiteboardCont.style.visibility = 'hidden'

let isDrawing = 0
let x = 0
let y = 0
let color = 'black'
let drawsize = 3
let colorRemote = 'black'
let drawsizeRemote = 3

function fitToContainer(canvas) {
	canvas.style.width = '100%'
	canvas.style.height = '100%'
	canvas.width = canvas.offsetWidth
	canvas.height = canvas.offsetHeight
}

fitToContainer(canvas)

function setColor(newcolor) {
	color = newcolor
	drawsize = 3
}

function setEraser() {
	color = 'white'
	drawsize = 10
}

//might remove this
function reportWindowSize() {
	fitToContainer(canvas)
}

window.onresize = reportWindowSize
//

function clearBoard() {
	if (
		window.confirm(
			'Are you sure you want to clear board? This cannot be undone',
		)
	) {
		ctx.clearRect(0, 0, canvas.width, canvas.height)
		wsSend({ type: 'store canvas', url: canvas.toDataURL() })
		wsSend({ type: 'clearBoard' })
	} else return
}

function draw(newx, newy, oldx, oldy) {
	ctx.strokeStyle = color
	ctx.lineWidth = drawsize
	ctx.beginPath()
	ctx.moveTo(oldx, oldy)
	ctx.lineTo(newx, newy)
	ctx.stroke()
	ctx.closePath()

	wsSend({ type: 'store canvas', url: canvas.toDataURL() })
}

function drawRemote(newx, newy, oldx, oldy) {
	ctx.strokeStyle = colorRemote
	ctx.lineWidth = drawsizeRemote
	ctx.beginPath()
	ctx.moveTo(oldx, oldy)
	ctx.lineTo(newx, newy)
	ctx.stroke()
	ctx.closePath()
}

canvas.addEventListener('mousedown', (e) => {
	x = e.offsetX
	y = e.offsetY
	isDrawing = 1
})

canvas.addEventListener('mousemove', (e) => {
	if (isDrawing) {
		draw(e.offsetX, e.offsetY, x, y)
		wsSend({
			type: 'draw',
			newx: e.offsetX,
			newy: e.offsetY,
			prevx: x,
			prevy: y,
			color: color,
			size: drawsize,
		})
		x = e.offsetX
		y = e.offsetY
	}
})

window.addEventListener('mouseup', (e) => {
	if (isDrawing) {
		isDrawing = 0
	}
})

//whiteboard js end

let videoAllowed = 1
let audioAllowed = 1

let micInfo = {}
let videoInfo = {}

let videoTrackReceived = {}

let mymuteicon = document.querySelector('#mymuteicon')
mymuteicon.style.visibility = 'hidden'

let myvideooff = document.querySelector('#myvideooff')
myvideooff.style.visibility = 'hidden'

const configuration = { iceServers: [{ urls: 'stun:stun.stunprotocol.org' }] }

const mediaConstraints = { video: true, audio: true }

let connections = {}
let cName = {}
let audioTrackSent = {}
let videoTrackSent = {}

let mystream, myscreenshare

document.querySelector('.roomcode').innerHTML = `${roomid}`

function CopyClassText() {
	var textToCopy = document.querySelector('.roomcode')
	var currentRange
	if (document.getSelection().rangeCount > 0) {
		currentRange = document.getSelection().getRangeAt(0)
		window.getSelection().removeRange(currentRange)
	} else {
		currentRange = false
	}

	var CopyRange = document.createRange()
	CopyRange.selectNode(textToCopy)
	window.getSelection().addRange(CopyRange)
	document.execCommand('copy')

	window.getSelection().removeRange(CopyRange)

	if (currentRange) {
		window.getSelection().addRange(currentRange)
	}

	document.querySelector('.copycode-button').textContent = 'Copied!'
	setTimeout(() => {
		document.querySelector('.copycode-button').textContent = 'Copy Code'
	}, 5000)
}

continueButt.addEventListener('click', () => {
	if (nameField.value == '') return
	username = nameField.value
	overlayContainer.style.visibility = 'hidden'
	document.querySelector('#myname').innerHTML = `${username} (You)`
	wsSend({ type: 'join room', roomid: roomid, username: username })
})

nameField.addEventListener('keyup', function (event) {
	if (event.keyCode === 13) {
		event.preventDefault()
		continueButt.click()
	}
})

let peerConnection

function handleGetUserMediaError(e) {
	switch (e.name) {
		case 'NotFoundError':
			alert(
				'Unable to open your call because no camera and/or microphone' +
					'were found.',
			)
			break
		case 'SecurityError':
		case 'PermissionDeniedError':
			break
		default:
			alert('Error opening your camera and/or microphone: ' + e.message)
			break
	}
}

function reportError(e) {
	console.log(e)
	return
}

function startCall() {
	navigator.mediaDevices
		.getUserMedia(mediaConstraints)
		.then((localStream) => {
			myvideo.srcObject = localStream
			myvideo.muted = true

			localStream.getTracks().forEach((track) => {
				for (let key in connections) {
					connections[key].addTrack(track, localStream)
					if (track.kind === 'audio') audioTrackSent[key] = track
					else videoTrackSent[key] = track
				}
			})
		})
		.catch(handleGetUserMediaError)
}

function handleVideoOffer(offer, sid, cname, micinf, vidinf) {
	cName[sid] = cname
	console.log('video offered recevied')
	micInfo[sid] = micinf
	videoInfo[sid] = vidinf
	connections[sid] = new RTCPeerConnection(configuration)

	connections[sid].onicecandidate = function (event) {
		if (event.candidate) {
			console.log('icecandidate fired')
			wsSend({
				type: 'new icecandidate',
				candidate: event.candidate,
				sid: sid,
			})
		}
	}

	connections[sid].ontrack = function (event) {
		if (!document.getElementById(sid)) {
			console.log('track event fired')
			let vidCont = document.createElement('div')
			let newvideo = document.createElement('video')
			let name = document.createElement('div')
			let muteIcon = document.createElement('div')
			let videoOff = document.createElement('div')
			videoOff.classList.add('video-off')
			muteIcon.classList.add('mute-icon')
			name.classList.add('nametag')
			name.innerHTML = `${cName[sid]}`
			vidCont.id = sid
			muteIcon.id = `mute${sid}`
			videoOff.id = `vidoff${sid}`
			muteIcon.innerHTML = `<i class="fas fa-microphone-slash"></i>`
			videoOff.innerHTML = 'Video Off'
			vidCont.classList.add('video-box')
			newvideo.classList.add('video-frame')
			newvideo.autoplay = true
			newvideo.playsinline = true
			newvideo.id = `video${sid}`
			newvideo.srcObject = event.streams[0]

			if (micInfo[sid] == 'on') muteIcon.style.visibility = 'hidden'
			else muteIcon.style.visibility = 'visible'

			if (videoInfo[sid] == 'on') videoOff.style.visibility = 'hidden'
			else videoOff.style.visibility = 'visible'

			vidCont.appendChild(newvideo)
			vidCont.appendChild(name)
			vidCont.appendChild(muteIcon)
			vidCont.appendChild(videoOff)

			videoContainer.appendChild(vidCont)
		}
	}

	connections[sid].onremovetrack = function (event) {
		if (document.getElementById(sid)) {
			document.getElementById(sid).remove()
			console.log('removed a track')
		}
	}

	connections[sid].onnegotiationneeded = function () {
		connections[sid]
			.createOffer()
			.then(function (offer) {
				return connections[sid].setLocalDescription(offer)
			})
			.then(function () {
				wsSend({
					type: 'video-offer',
					offer: connections[sid].localDescription,
					sid: sid,
				})
			})
			.catch(reportError)
	}

	let desc = new RTCSessionDescription(offer)

	connections[sid]
		.setRemoteDescription(desc)
		.then(() => {
			return navigator.mediaDevices.getUserMedia(mediaConstraints)
		})
		.then((localStream) => {
			localStream.getTracks().forEach((track) => {
				connections[sid].addTrack(track, localStream)
				console.log('added local stream to peer')
				if (track.kind === 'audio') {
					audioTrackSent[sid] = track
					if (!audioAllowed) audioTrackSent[sid].enabled = false
				} else {
					videoTrackSent[sid] = track
					if (!videoAllowed) videoTrackSent[sid].enabled = false
				}
			})
		})
		.then(() => {
			return connections[sid].createAnswer()
		})
		.then((answer) => {
			return connections[sid].setLocalDescription(answer)
		})
		.then(() => {
			wsSend({
				type: 'video-answer',
				answer: connections[sid].localDescription,
				sid: sid,
			})
		})
		.catch(handleGetUserMediaError)
}

function handleNewIceCandidate(candidate, sid) {
	console.log('new candidate recieved')
	var newcandidate = new RTCIceCandidate(candidate)

	connections[sid].addIceCandidate(newcandidate).catch(reportError)
}

function handleVideoAnswer(answer, sid) {
	console.log('answered the offer')
	const ans = new RTCSessionDescription(answer)
	connections[sid].setRemoteDescription(ans)
}

//Thanks to (https://github.com/miroslavpejic85) for ScreenShare Code

screenShareButt.addEventListener('click', () => {
	screenShareToggle()
})
let screenshareEnabled = false
function screenShareToggle() {
	let screenMediaPromise
	if (!screenshareEnabled) {
		if (navigator.getDisplayMedia) {
			screenMediaPromise = navigator.getDisplayMedia({ video: true })
		} else if (navigator.mediaDevices.getDisplayMedia) {
			screenMediaPromise = navigator.mediaDevices.getDisplayMedia({
				video: true,
			})
		} else {
			screenMediaPromise = navigator.mediaDevices.getUserMedia({
				video: { mediaSource: 'screen' },
			})
		}
	} else {
		screenMediaPromise = navigator.mediaDevices.getUserMedia({
			video: true,
		})
	}
	screenMediaPromise
		.then((myscreenshare) => {
			screenshareEnabled = !screenshareEnabled
			for (let key in connections) {
				const sender = connections[key]
					.getSenders()
					.find((s) => (s.track ? s.track.kind === 'video' : false))
				sender.replaceTrack(myscreenshare.getVideoTracks()[0])
			}
			myscreenshare.getVideoTracks()[0].enabled = true
			const newStream = new MediaStream([
				myscreenshare.getVideoTracks()[0],
			])
			myvideo.srcObject = newStream
			myvideo.muted = true
			mystream = newStream
			screenShareButt.innerHTML = screenshareEnabled
				? `<i class="fas fa-desktop"></i><span class="tooltiptext">Stop Share Screen</span>`
				: `<i class="fas fa-desktop"></i><span class="tooltiptext">Share Screen</span>`
			myscreenshare.getVideoTracks()[0].onended = function () {
				if (screenshareEnabled) screenShareToggle()
			}
		})
		.catch((e) => {
			alert('Unable to share screen:' + e.message)
			console.error(e)
		})
}

// --- Handle "join room" response from server ---
function handleJoinRoom(conc, cnames, micinfo, videoinfo) {
	wsSend({ type: 'getCanvas' })
	if (cnames) cName = cnames

	if (micinfo) micInfo = micinfo

	if (videoinfo) videoInfo = videoinfo

	console.log(cName)
	if (conc) {
		conc.forEach((sid) => {
			connections[sid] = new RTCPeerConnection(configuration)

			connections[sid].onicecandidate = function (event) {
				if (event.candidate) {
					console.log('icecandidate fired')
					wsSend({
						type: 'new icecandidate',
						candidate: event.candidate,
						sid: sid,
					})
				}
			}

			connections[sid].ontrack = function (event) {
				if (!document.getElementById(sid)) {
					console.log('track event fired')
					let vidCont = document.createElement('div')
					let newvideo = document.createElement('video')
					let name = document.createElement('div')
					let muteIcon = document.createElement('div')
					let videoOff = document.createElement('div')
					videoOff.classList.add('video-off')
					muteIcon.classList.add('mute-icon')
					name.classList.add('nametag')
					name.innerHTML = `${cName[sid]}`
					vidCont.id = sid
					muteIcon.id = `mute${sid}`
					videoOff.id = `vidoff${sid}`
					muteIcon.innerHTML = `<i class="fas fa-microphone-slash"></i>`
					videoOff.innerHTML = 'Video Off'
					vidCont.classList.add('video-box')
					newvideo.classList.add('video-frame')
					newvideo.autoplay = true
					newvideo.playsinline = true
					newvideo.id = `video${sid}`
					newvideo.srcObject = event.streams[0]

					if (micInfo[sid] == 'on')
						muteIcon.style.visibility = 'hidden'
					else muteIcon.style.visibility = 'visible'

					if (videoInfo[sid] == 'on')
						videoOff.style.visibility = 'hidden'
					else videoOff.style.visibility = 'visible'

					vidCont.appendChild(newvideo)
					vidCont.appendChild(name)
					vidCont.appendChild(muteIcon)
					vidCont.appendChild(videoOff)

					videoContainer.appendChild(vidCont)
				}
			}

			connections[sid].onremovetrack = function (event) {
				if (document.getElementById(sid)) {
					document.getElementById(sid).remove()
				}
			}

			connections[sid].onnegotiationneeded = function () {
				connections[sid]
					.createOffer()
					.then(function (offer) {
						return connections[sid].setLocalDescription(offer)
					})
					.then(function () {
						wsSend({
							type: 'video-offer',
							offer: connections[sid].localDescription,
							sid: sid,
						})
					})
					.catch(reportError)
			}
		})

		console.log('added all sockets to connections')
		startCall()
	} else {
		console.log('waiting for someone to join')
		navigator.mediaDevices
			.getUserMedia(mediaConstraints)
			.then((localStream) => {
				myvideo.srcObject = localStream
				myvideo.muted = true
				mystream = localStream
			})
			.catch(handleGetUserMediaError)
	}
}

sendButton.addEventListener('click', () => {
	const msg = messageField.value
	messageField.value = ''
	wsSend({ type: 'message', msg: msg, username: username, roomid: roomid })
})

messageField.addEventListener('keyup', function (event) {
	if (event.keyCode === 13) {
		event.preventDefault()
		sendButton.click()
	}
})

videoButt.addEventListener('click', () => {
	if (videoAllowed) {
		for (let key in videoTrackSent) {
			videoTrackSent[key].enabled = false
		}
		videoButt.innerHTML = `<i class="fas fa-video-slash"></i>`
		videoAllowed = 0
		videoButt.style.backgroundColor = '#b12c2c'

		if (mystream) {
			mystream.getTracks().forEach((track) => {
				if (track.kind === 'video') {
					track.enabled = false
				}
			})
		}

		myvideooff.style.visibility = 'visible'

		wsSend({ type: 'action', msg: 'videooff' })
	} else {
		for (let key in videoTrackSent) {
			videoTrackSent[key].enabled = true
		}
		videoButt.innerHTML = `<i class="fas fa-video"></i>`
		videoAllowed = 1
		videoButt.style.backgroundColor = '#4ECCA3'
		if (mystream) {
			mystream.getTracks().forEach((track) => {
				if (track.kind === 'video') track.enabled = true
			})
		}

		myvideooff.style.visibility = 'hidden'

		wsSend({ type: 'action', msg: 'videoon' })
	}
})

audioButt.addEventListener('click', () => {
	if (audioAllowed) {
		for (let key in audioTrackSent) {
			audioTrackSent[key].enabled = false
		}
		audioButt.innerHTML = `<i class="fas fa-microphone-slash"></i>`
		audioAllowed = 0
		audioButt.style.backgroundColor = '#b12c2c'
		if (mystream) {
			mystream.getTracks().forEach((track) => {
				if (track.kind === 'audio') track.enabled = false
			})
		}

		mymuteicon.style.visibility = 'visible'

		wsSend({ type: 'action', msg: 'mute' })
	} else {
		for (let key in audioTrackSent) {
			audioTrackSent[key].enabled = true
		}
		audioButt.innerHTML = `<i class="fas fa-microphone"></i>`
		audioAllowed = 1
		audioButt.style.backgroundColor = '#4ECCA3'
		if (mystream) {
			mystream.getTracks().forEach((track) => {
				if (track.kind === 'audio') track.enabled = true
			})
		}

		mymuteicon.style.visibility = 'hidden'

		wsSend({ type: 'action', msg: 'unmute' })
	}
})

whiteboardButt.addEventListener('click', () => {
	if (boardVisisble) {
		whiteboardCont.style.visibility = 'hidden'
		boardVisisble = false
	} else {
		whiteboardCont.style.visibility = 'visible'
		boardVisisble = true
	}
})

cutCall.addEventListener('click', () => {
	location.href = '/'
})

// --- Central WebSocket message dispatcher ---
// All server events arrive as JSON: { event, data, target }
// We filter by target to only process messages meant for us (our client ID or room)
ws.onmessage = (rawEvent) => {
	let msg
	try {
		msg = JSON.parse(rawEvent.data)
	} catch (e) {
		console.error('Invalid JSON from server', rawEvent.data)
		return
	}

	const { event: evt, data, target } = msg

	// Filter: only process if target matches our client ID or room ID (or no target)
	if (target && target !== myClientId && target !== myRoomId) {
		return
	}

	switch (evt) {
		case 'welcome':
			myClientId = data.id
			break

		case 'join room':
			handleJoinRoom(data.peers, data.names, data.micInfo, data.videoInfo)
			break

		case 'user count':
			if (data.count > 1) {
				videoContainer.className = 'video-cont'
			} else {
				videoContainer.className = 'video-cont-single'
			}
			break

		case 'message':
			chatRoom.scrollTop = chatRoom.scrollHeight
			chatRoom.innerHTML += `<div class="message">
    <div class="info">
        <div class="username">${data.user}</div>
        <div class="time">${new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</div>
    </div>
    <div class="content">
        ${data.msg}
    </div>
</div>`
			break

		case 'action': {
			const sid = data.id
			const actionMsg = data.msg
			if (actionMsg == 'mute') {
				console.log(sid + ' muted themself')
				document.querySelector(`#mute${sid}`).style.visibility =
					'visible'
				micInfo[sid] = 'off'
			} else if (actionMsg == 'unmute') {
				console.log(sid + ' unmuted themself')
				document.querySelector(`#mute${sid}`).style.visibility =
					'hidden'
				micInfo[sid] = 'on'
			} else if (actionMsg == 'videooff') {
				console.log(sid + ' turned video off')
				document.querySelector(`#vidoff${sid}`).style.visibility =
					'visible'
				videoInfo[sid] = 'off'
			} else if (actionMsg == 'videoon') {
				console.log(sid + ' turned video on')
				document.querySelector(`#vidoff${sid}`).style.visibility =
					'hidden'
				videoInfo[sid] = 'on'
			}
			break
		}

		case 'video-offer':
			handleVideoOffer(
				data.offer,
				data.from,
				data.name,
				data.micInfo,
				data.videoInfo,
			)
			break

		case 'video-answer':
			handleVideoAnswer(data.answer, data.from)
			break

		case 'new icecandidate':
			handleNewIceCandidate(data.candidate, data.from)
			break

		case 'remove peer':
			if (document.getElementById(data.id)) {
				document.getElementById(data.id).remove()
			}
			delete connections[data.id]
			break

		case 'getCanvas': {
			let img = new Image()
			img.onload = function () {
				ctx.drawImage(img, 0, 0)
			}
			img.src = data.url
			console.log('got canvas', data.url)
			break
		}

		case 'draw':
			colorRemote = data.color
			drawsizeRemote = data.size
			drawRemote(data.newx, data.newy, data.prevx, data.prevy)
			break

		case 'clearBoard':
			ctx.clearRect(0, 0, canvas.width, canvas.height)
			break

		default:
			console.log('Unhandled event', msg)
	}
}
