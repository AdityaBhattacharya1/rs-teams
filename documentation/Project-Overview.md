# Let's Meet — Project Documentation

---

## Table of Contents

1. [Introduction](#introduction)
2. [Purpose & Vision](#purpose--vision)
3. [Key Features](#key-features)
    - [Video & Audio Conferencing](#video--audio-conferencing)
    - [Real-Time Text Chat](#real-time-text-chat)
    - [Screen Sharing](#screen-sharing)
    - [Collaborative Whiteboard](#collaborative-whiteboard)
    - [Meeting Management](#meeting-management)
4. [User Experience](#user-experience)
    - [Home Page](#home-page)
    - [Joining a Meeting](#joining-a-meeting)
    - [The Meeting Room](#the-meeting-room)
5. [Use Cases](#use-cases)
6. [Progressive Web App (PWA)](#progressive-web-app-pwa)
7. [Architecture Overview](#architecture-overview)
8. [Why Rust Over Node.js and Electron](#why-rust-over-nodejs-and-electron)
9. [Security Considerations](#security-considerations)
10. [Future Roadmap](#future-roadmap)

---

## Introduction

---

## Purpose & Vision

Let's Meet was designed with simplicity and accessibility in mind. The core idea is that starting a video call should be **as easy as sharing a link**. In a world where remote communication has become essential, the barriers to entry for a video call should be as low as possible.

### Design Principles

- **Zero friction**: No registration, no app installation, no waiting.
- **Collaboration-first**: Built-in tools for more than just talking — draw, share your screen, and chat.
- **Lightweight**: Runs directly in the browser using modern web standards.
- **Peer-to-peer**: Video and audio flow directly between participants, minimizing reliance on central servers.

---

## Key Features

### Video & Audio Conferencing

The core of Let's Meet is real-time, multi-party video and audio calling.

- **Multi-participant calls**: Connect with multiple people simultaneously in a single room.
- **Microphone control**: Mute and unmute yourself at any time. A visual indicator appears on your video tile to let others know when you're muted.
- **Camera control**: Toggle your camera on or off. When your camera is off, a "Video Off" overlay appears on your tile so others can see your status at a glance.
- **Pre-call device setup**: Before entering a meeting, you can toggle your mic and camera on/off and see a live preview of your video feed — so you're ready before you join.

### Real-Time Text Chat

A built-in chat panel sits alongside the video feed, allowing participants to communicate via text without interrupting the conversation.

- **Timestamped messages**: Every message is displayed with the sender's name and the time it was sent.
- **System notifications**: The chat automatically announces when participants join or leave the meeting.
- **Persistent within session**: All messages remain visible throughout the duration of the call.
- **Quick send**: Type your message and hit Enter or click Send — it's instantly delivered to everyone in the room.

### Screen Sharing

Share your entire desktop or a specific application window with all participants.

- **One-click toggle**: Start or stop sharing your screen with a single button press.
- **Seamless switching**: Screen sharing replaces your camera feed in real-time. When you stop sharing, your camera feed is automatically restored.
- **Status indicator**: A visual cue lets you know when screen sharing is active.

This is ideal for presentations, demos, walking through documents, or collaboratively reviewing work.

### Collaborative Whiteboard

A shared digital canvas that all participants can draw on together in real-time.

- **Freeform drawing**: Use a brush to sketch, annotate, or diagram ideas.
- **Color palette**: Choose from 10 colors — black, red, yellow, green, blue, orange, purple, pink, brown, and grey.
- **Eraser tool**: Erase specific strokes or clear the entire canvas (with a confirmation prompt to avoid accidental wipes).
- **Adjustable brush size**: Control the thickness of your strokes.
- **Real-time sync**: Every stroke drawn by one participant appears on everyone else's canvas instantly.
- **Persistent state**: When a new participant joins mid-meeting, they receive the current whiteboard state — nothing is lost.

The whiteboard is perfect for brainstorming sessions, explaining visual concepts, collaborative diagramming, or quick on-the-fly annotations during a discussion.

### Meeting Management

- **Create a room**: Generate a new meeting room with a single click. A unique room code is created for you automatically.
- **Join a room**: Enter an existing room code to join a meeting in progress.
- **Room code display & copy**: The room code is always visible during a meeting, and you can copy it to your clipboard with one click to share with others.
- **Live participant count**: See how many people are currently in the meeting.
- **Join/leave notifications**: A system bot announces when someone arrives or departs, keeping everyone informed.
- **Named participants**: Each video tile displays the participant's name, with your own tile labeled "(You)" for easy identification.
- **Leave meeting**: Exit the call cleanly at any time with a dedicated Leave button.

---

## User Experience

### Home Page

The home page presents a clean, split-screen layout:

- **Left side**: A welcoming headline with two clear options — _Create a Room_ or _Join a Room_.
- **Right side**: A live preview of your camera feed, so you can check your appearance and device setup before entering a call.

Device toggles (microphone and camera) are available on this page, letting you decide your initial audio/video state before you even join.

### Joining a Meeting

**Creating a room:**

1. Click the "Create Room" button.
2. A unique room code is generated.
3. You're prompted to enter your display name.
4. You enter the meeting room.

**Joining an existing room:**

1. Paste or type the room code into the "Join Room" field.
2. Enter your display name.
3. You join the meeting already in progress.

The process is intentionally minimal — from landing on the page to being in a call takes just a few seconds.

### The Meeting Room

The meeting room is organized into two main areas:

**Left panel — Video & Controls:**

- A responsive video grid that adapts based on the number of participants. With one or two people, the video tiles are large; as more participants join, the grid adjusts to accommodate everyone.
- A bottom control bar with five buttons:
    - 🎤 **Mute/Unmute** microphone
    - 📷 **Camera On/Off**
    - 🖥️ **Screen Share** toggle
    - 🎨 **Whiteboard** toggle
    - 🚪 **Leave Meeting**
- The room code and participant count are always visible at the top.

**Right panel — Chat:**

- A scrollable chat window with all messages and system notifications.
- A message input field at the bottom for composing and sending messages.

The whiteboard, when activated, appears in the main content area, replacing the video grid temporarily. Toggling it off brings the video grid back.

---

## Use Cases

### Remote Team Meetings

Hold daily standups, sprint planning, or general team syncs. The chat panel allows sharing of links and quick notes without interrupting the speaker.

### Online Presentations & Demos

Use screen sharing to present slides, walk through a product, or demo software. The whiteboard complements presentations with real-time annotations and diagrams.

### Study Groups & Tutoring

Students and educators can use the whiteboard to work through problems visually while discussing them over video. Screen sharing is useful for reviewing documents, code, or reference material.

### Brainstorming Sessions

The collaborative whiteboard is ideal for ideation sessions — participants can sketch, diagram, and annotate together in real-time, creating a visual record of the discussion.

### Quick Ad-Hoc Calls

Need to pull someone into a quick call? Create a room, share the code, and start talking — no scheduling, no accounts, no overhead.

### Remote Interviews

Conduct interviews with video, chat for sharing links or questions, and the whiteboard for technical or design discussions.

### Workshops & Training

Facilitators can use screen sharing for instructional content and the whiteboard for interactive exercises, while the chat serves as a Q&A channel.

---

## Progressive Web App (PWA)

Let's Meet is built as a **Progressive Web App**, which means:

- **Installable**: On supported browsers, you can "install" Let's Meet to your device. It will appear as a standalone app with its own icon, just like a native application — no app store required.
- **Offline-ready**: Static assets (pages, styles, scripts, icons) are cached by a service worker. If your network drops temporarily, the app shell remains available.
- **Fast loading**: Cached resources mean the app loads quickly on repeat visits, even on slower connections.
- **Responsive**: The interface adapts to different screen sizes, from desktop monitors to mobile phones, with touch-friendly controls for smaller screens.

The app uses a **network-first** strategy for dynamic data (ensuring you always get the latest information) and a **cache-first** strategy for static assets (ensuring speed and offline availability).

---

## Architecture Overview

At a high level, Let's Meet uses a modern, lightweight architecture:

- **Browser-based frontend**: The entire user interface runs in the browser using standard web technologies (HTML, CSS, JavaScript). No plugins or extensions are needed.
- **Signaling server**: A backend server handles the coordination needed to establish connections between participants — sharing room codes, exchanging connection details, and relaying chat messages and whiteboard strokes. Two server implementations exist:
    - A **Node.js** server using Express and Socket.io
    - A **Rust** server using Axum and WebSockets (a high-performance alternative)
- **Peer-to-peer media**: Once participants are connected, video and audio streams flow **directly between browsers** using WebRTC. The server is not involved in transmitting media — it only facilitates the initial handshake.
- **NAT traversal**: A STUN server is used to help participants behind firewalls or routers discover their public-facing addresses, enabling direct peer-to-peer connections even across different networks.

This peer-to-peer approach means:

- **Low latency**: Media doesn't take a detour through a central server.
- **Privacy**: Video and audio flow directly between participants.
- **Scalability**: The server load remains light since it only handles signaling, not media relay.

---

## Why Rust Over Node.js and Electron

Let's Meet provides two backend implementations — Node.js and Rust — serving the same role: a signaling server that coordinates room management, WebSocket messaging, and real-time event relay. While the Node.js server is a natural starting point (quick to prototype, widely understood), the Rust implementation exists for compelling reasons tied directly to the demands of a real-time communication platform.

### The Role of the Signaling Server

Before comparing, it's important to understand what the server actually does. It doesn't carry video or audio — that flows peer-to-peer. But the server handles:

- Every WebSocket connection from every participant
- Room join/leave events broadcast to all peers in a room
- Chat messages relayed to all room members
- Whiteboard drawing strokes forwarded in real-time to every participant
- WebRTC signaling (offers, answers, ICE candidates) routed between specific peers
- Room and participant state tracking (who's muted, who has video off, whiteboard canvas data)

In a busy meeting with active whiteboard use, the server may handle **hundreds of messages per second per room**. Across many concurrent rooms, this adds up fast. This is where the choice of server technology makes a real difference.

### Rust vs. Node.js

#### Performance & Resource Efficiency

Node.js runs on a single-threaded event loop with a garbage collector. It handles asynchronous I/O well, but under heavy load — many concurrent WebSocket connections, rapid-fire whiteboard strokes, signaling exchanges happening simultaneously — it can hit bottlenecks. The garbage collector periodically pauses execution to reclaim memory, and those pauses, even if brief, introduce latency spikes in a system where every millisecond matters.

Rust compiles to native machine code with no runtime and no garbage collector. Memory is managed at compile time through its ownership system. The result is:

- **Consistent, predictable latency**: No garbage collection pauses means real-time events (drawing strokes, signaling messages, chat) are relayed with steady, low latency rather than occasional hiccups.
- **Lower memory footprint**: A Rust server handling thousands of WebSocket connections uses a fraction of the memory that a Node.js server would for the same workload. This matters when scaling to many concurrent rooms.
- **True multi-threading**: The Rust server uses Tokio, an async runtime that efficiently schedules work across all available CPU cores. Node.js, by contrast, is fundamentally single-threaded — it can use worker threads, but the main event loop remains a single thread. For a WebSocket-heavy workload with many concurrent rooms, Rust's ability to fully utilize multi-core hardware is a significant advantage.

#### Reliability Under Load

A signaling server for video conferencing must stay responsive even when usage spikes — for instance, when a large meeting starts and dozens of peers simultaneously exchange WebRTC offers, answers, and ICE candidates. In Node.js, a surge like this can saturate the event loop, causing delays that users experience as slow connection times or dropped peers.

Rust's async model (via Tokio) handles this more gracefully. Tasks are distributed across a thread pool, so a burst of activity in one room doesn't starve other rooms of processing time. The server remains responsive across the board.

#### Safety Guarantees

Rust's type system and ownership model eliminate entire categories of bugs at compile time — null pointer dereferences, data races, use-after-free errors, and buffer overflows. In a long-running server that manages shared mutable state (room lists, participant maps, whiteboard data), these guarantees are invaluable. The Rust server uses `Arc<Mutex<...>>` for shared state, and the compiler ensures that this state is always accessed safely — no matter how many concurrent connections are modifying it.

Node.js doesn't have these compile-time guarantees. Bugs related to shared state, unexpected `undefined` values, or type mismatches surface at runtime, potentially crashing the server or causing subtle data corruption during a live meeting.

#### Deployment & Operational Cost

The Rust server compiles to a single, self-contained binary — no `node_modules`, no runtime dependencies, no version compatibility concerns. Deploying it is as simple as copying one file. This binary is also small and starts almost instantly.

A Node.js server, by comparison, requires the Node.js runtime, a `node_modules` directory (which can be hundreds of megabytes), and careful version management. In containerized or cloud deployments, the leaner Rust binary translates to smaller container images, faster cold starts, and lower hosting costs.

### Rust vs. Electron

Electron is the technology behind the desktop versions of apps like Microsoft Teams, Slack, and Discord. It bundles an entire Chromium browser and a Node.js runtime to run web applications as desktop apps. While this makes cross-platform development convenient, it comes with well-known trade-offs — and those trade-offs are exactly what Let's Meet avoids.

#### Resource Consumption

An Electron app is essentially a full web browser running in the background. Microsoft Teams on Electron was notorious for consuming 500MB–1GB+ of RAM even when idle, and significantly more during active calls. Every Electron app ships its own copy of Chromium, so running multiple Electron apps means running multiple browser instances simultaneously.

Let's Meet sidesteps this entirely by running in the user's **existing browser**. There's no additional Chromium instance, no bundled Node.js runtime, no duplicated rendering engine. The app shares the browser's resources efficiently. The Rust signaling server, meanwhile, runs lean on the backend — often using 10–20MB of memory for workloads that would require hundreds of megabytes under Electron + Node.js.

#### Startup Time

Electron apps have a noticeable startup delay — the bundled Chromium engine needs to initialize, the Node.js runtime needs to boot, and the application code needs to load. Users of Microsoft Teams on Electron frequently reported 5–15 second startup times.

Let's Meet loads in the browser like any web page — typically under a second on repeat visits thanks to service worker caching. The Rust server starts in milliseconds.

#### Update & Distribution

Electron apps require users to download and install updates, manage versions, and deal with OS-specific installers. Let's Meet, as a web application, is always up to date — users simply open the URL and get the latest version. The PWA capability adds the option to "install" it for a native-like experience, but even then, updates happen seamlessly in the background.

#### Battery & CPU Impact

On laptops and mobile devices, resource efficiency translates directly to battery life. Electron's heavy resource footprint drains batteries faster. A browser tab running Let's Meet, backed by a Rust signaling server with minimal overhead, is significantly lighter on the device.

### The Practical Upshot

The choice of Rust for the signaling server — combined with a browser-based frontend instead of Electron — reflects a deliberate architectural philosophy: **keep things lean, fast, and close to the metal where it matters**.

| Dimension               | Electron + Node.js            | Let's Meet (Browser + Rust)    |
| ----------------------- | ----------------------------- | ------------------------------ |
| **Client memory**       | 500MB–1GB+ (bundled Chromium) | Shared with existing browser   |
| **Server memory**       | Higher (Node.js runtime + GC) | Minimal (native binary, no GC) |
| **Latency consistency** | GC pauses cause spikes        | Predictable, no GC             |
| **Concurrency**         | Single-threaded event loop    | Multi-threaded async (Tokio)   |
| **Deployment**          | Runtime + node_modules        | Single binary                  |
| **Startup time**        | 5–15 seconds (Electron)       | Sub-second (browser + PWA)     |
| **Updates**             | Manual download/install       | Automatic (web)                |
| **Safety**              | Runtime errors possible       | Compile-time guarantees        |

For a real-time collaboration platform where responsiveness, reliability, and resource efficiency directly affect user experience, this combination provides meaningful advantages over the Electron + Node.js approach that dominates the video conferencing market.

---

## Security Considerations

### Current Measures

- **Random room codes**: Rooms use randomly generated unique identifiers, making them difficult to guess.
- **No persistent data**: No user data is stored. Rooms, chat history, and whiteboard state exist only during the active session and are discarded when the last participant leaves.
- **Peer-to-peer media**: Video and audio streams go directly between participants without passing through a central server.

### Areas for Future Enhancement

- **Authentication**: Adding optional sign-up/login for identity verification.
- **End-to-end encryption**: Encrypting media streams for enhanced privacy.
- **HTTPS enforcement**: Serving the application over HTTPS for secure communication.
- **Room access controls**: Adding passwords or waiting rooms for meeting entry.

---

## Future Roadmap

Based on the project's development trajectory, planned enhancements include:

1. **User authentication**: Optional sign-up mechanism for persistent identity and meeting history.
2. **Breakout rooms**: Split a larger meeting into smaller group discussions and reconvene.
3. **Improved scalability**: Exploring SFU (Selective Forwarding Unit) architecture for larger group calls, beyond the current peer-to-peer mesh.
4. **Enhanced adaptability**: Improving the application's ability to adapt to varying network conditions and device capabilities.

---

## Summary

Let's Meet is a fully functional, no-friction video conferencing solution that packs the essential features of commercial platforms — video calls, chat, screen sharing, and a collaborative whiteboard — into a lightweight, browser-based experience. Its zero-signup approach, combined with PWA capabilities and peer-to-peer architecture, makes it an accessible and efficient tool for anyone who needs to connect, collaborate, and communicate remotely.
