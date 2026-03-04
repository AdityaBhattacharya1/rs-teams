const CACHE_NAME = 'lets-meet-v1'
const STATIC_ASSETS = [
	'/',
	'/index.html',
	'/room.html',
	'/css/style.css',
	'/js/landing.js',
	'/js/room.js',
	'/manifest.json',
	'/icons/icon-192x192.png',
	'/icons/icon-512x512.png',
]

// Install event — cache static assets
self.addEventListener('install', (event) => {
	event.waitUntil(
		caches.open(CACHE_NAME).then((cache) => {
			return cache.addAll(STATIC_ASSETS)
		}),
	)
	self.skipWaiting()
})

// Activate event — clean up old caches
self.addEventListener('activate', (event) => {
	event.waitUntil(
		caches.keys().then((keys) => {
			return Promise.all(
				keys
					.filter((key) => key !== CACHE_NAME)
					.map((key) => caches.delete(key)),
			)
		}),
	)
	self.clients.claim()
})

// Fetch event — network-first strategy for API/socket calls, cache-first for static assets
self.addEventListener('fetch', (event) => {
	const { request } = event

	// Skip non-GET requests and socket.io requests
	if (request.method !== 'GET' || request.url.includes('socket.io')) {
		return
	}

	event.respondWith(
		fetch(request)
			.then((response) => {
				// Clone the response and cache it
				const responseClone = response.clone()
				caches.open(CACHE_NAME).then((cache) => {
					cache.put(request, responseClone)
				})
				return response
			})
			.catch(() => {
				// If network fails, try the cache
				return caches.match(request)
			}),
	)
})
