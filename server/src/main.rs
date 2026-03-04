use axum::{
    Router,
    extract::{
        State, WebSocketUpgrade,
        ws::{Message, WebSocket},
    },
    response::IntoResponse,
    routing::get,
};
use futures_util::{SinkExt, StreamExt};
use serde::Deserialize;
use std::{
    collections::HashMap,
    sync::{Arc, Mutex},
};
use tokio::sync::broadcast;
use tower_http::services::ServeDir;
use uuid::Uuid;

type ClientId = Uuid;

#[derive(Clone)]
struct AppState {
    rooms: Arc<Mutex<HashMap<String, Vec<ClientId>>>>,
    socket_room: Arc<Mutex<HashMap<ClientId, String>>>,
    socket_name: Arc<Mutex<HashMap<ClientId, String>>>,
    mic_state: Arc<Mutex<HashMap<ClientId, String>>>,
    video_state: Arc<Mutex<HashMap<ClientId, String>>>,
    room_board: Arc<Mutex<HashMap<String, String>>>,
    tx: broadcast::Sender<ServerEvent>,
}

#[derive(Deserialize)]
#[serde(tag = "type")]
enum ClientEvent {
    #[serde(rename = "join room")]
    JoinRoom { roomid: String, username: String },

    #[serde(rename = "action")]
    Action { msg: String },

    #[serde(rename = "video-offer")]
    VideoOffer {
        offer: serde_json::Value,
        sid: String,
    },

    #[serde(rename = "video-answer")]
    VideoAnswer {
        answer: serde_json::Value,
        sid: String,
    },

    #[serde(rename = "new icecandidate")]
    IceCandidate {
        candidate: serde_json::Value,
        sid: String,
    },

    #[serde(rename = "message")]
    Chat {
        msg: String,
        username: String,
        roomid: String,
    },

    #[serde(rename = "getCanvas")]
    GetCanvas,

    #[serde(rename = "draw")]
    Draw {
        newx: f64,
        newy: f64,
        prevx: f64,
        prevy: f64,
        color: String,
        size: f64,
    },

    #[serde(rename = "clearBoard")]
    ClearBoard,

    #[serde(rename = "store canvas")]
    StoreCanvas { url: String },
}

#[derive(Clone, serde::Serialize)]
struct ServerEvent {
    event: String,
    data: serde_json::Value,
    target: Option<String>,
}

#[tokio::main]
async fn main() {
    let (tx, _) = broadcast::channel(1000);

    let state = AppState {
        rooms: Arc::new(Mutex::new(HashMap::new())),
        socket_room: Arc::new(Mutex::new(HashMap::new())),
        socket_name: Arc::new(Mutex::new(HashMap::new())),
        mic_state: Arc::new(Mutex::new(HashMap::new())),
        video_state: Arc::new(Mutex::new(HashMap::new())),
        room_board: Arc::new(Mutex::new(HashMap::new())),
        tx,
    };

    let app = Router::new()
        .route("/chat", get(ws_handler))
        .with_state(state)
        .fallback_service(ServeDir::new("../public"));

    let listener = tokio::net::TcpListener::bind("0.0.0.0:3000").await.unwrap();
    println!("Server running on port 3000");
    axum::serve(listener, app).await.unwrap();
}

async fn ws_handler(State(state): State<AppState>, ws: WebSocketUpgrade) -> impl IntoResponse {
    ws.on_upgrade(move |socket| handle_socket(state, socket))
}

async fn handle_socket(state: AppState, socket: WebSocket) {
    let client_id = Uuid::new_v4();
    let (mut sender, mut receiver) = socket.split();
    let mut rx = state.tx.subscribe();

    // Send welcome message with client_id before handing sender to the broadcast loop
    let welcome = ServerEvent {
        event: "welcome".into(),
        data: serde_json::json!({ "id": client_id.to_string() }),
        target: None,
    };
    let _ = sender
        .send(Message::Text(
            serde_json::to_string(&welcome).unwrap().into(),
        ))
        .await;

    let send_task = tokio::spawn(async move {
        while let Ok(event) = rx.recv().await {
            let text = serde_json::to_string(&event).unwrap();
            if sender.send(Message::Text(text.into())).await.is_err() {
                break;
            }
        }
    });

    while let Some(Ok(Message::Text(text))) = receiver.next().await {
        let event = serde_json::from_str::<ClientEvent>(&text);
        if event.is_err() {
            continue;
        }

        match event.unwrap() {
            ClientEvent::JoinRoom { roomid, username } => {
                state
                    .socket_room
                    .lock()
                    .unwrap()
                    .insert(client_id, roomid.clone());
                state
                    .socket_name
                    .lock()
                    .unwrap()
                    .insert(client_id, username.clone());
                state
                    .mic_state
                    .lock()
                    .unwrap()
                    .insert(client_id, "on".into());
                state
                    .video_state
                    .lock()
                    .unwrap()
                    .insert(client_id, "on".into());

                // Gather existing peers before adding self to room
                let (existing_peers, room_len) = {
                    let mut rooms = state.rooms.lock().unwrap();
                    let room = rooms.entry(roomid.clone()).or_insert_with(Vec::new);
                    let existing: Vec<ClientId> = room.clone();
                    room.push(client_id);
                    (existing, room.len())
                };

                // Build peer info maps
                let peer_ids: Vec<String> =
                    existing_peers.iter().map(|id| id.to_string()).collect();
                let (names_map, mic_map, video_map) = {
                    let sn = state.socket_name.lock().unwrap();
                    let ms = state.mic_state.lock().unwrap();
                    let vs = state.video_state.lock().unwrap();
                    let mut names = HashMap::new();
                    let mut mics = HashMap::new();
                    let mut videos = HashMap::new();
                    for &pid in &existing_peers {
                        let sid = pid.to_string();
                        if let Some(n) = sn.get(&pid) {
                            names.insert(sid.clone(), n.clone());
                        }
                        if let Some(m) = ms.get(&pid) {
                            mics.insert(sid.clone(), m.clone());
                        }
                        if let Some(v) = vs.get(&pid) {
                            videos.insert(sid.clone(), v.clone());
                        }
                    }
                    (names, mics, videos)
                };

                // Send "join room" response to the joining client
                state
                    .tx
                    .send(ServerEvent {
                        event: "join room".into(),
                        data: serde_json::json!({
                            "peers": if peer_ids.is_empty() { serde_json::Value::Null } else { serde_json::json!(peer_ids) },
                            "names": if names_map.is_empty() { serde_json::Value::Null } else { serde_json::json!(names_map) },
                            "micInfo": if mic_map.is_empty() { serde_json::Value::Null } else { serde_json::json!(mic_map) },
                            "videoInfo": if video_map.is_empty() { serde_json::Value::Null } else { serde_json::json!(video_map) },
                        }),
                        target: Some(client_id.to_string()),
                    })
                    .ok();

                state
                    .tx
                    .send(ServerEvent {
                        event: "message".into(),
                        data: serde_json::json!({
                            "msg": format!("{username} joined the room."),
                            "user": "Bot"
                        }),
                        target: Some(roomid.clone()),
                    })
                    .ok();

                state
                    .tx
                    .send(ServerEvent {
                        event: "user count".into(),
                        data: serde_json::json!({ "count": room_len }),
                        target: Some(roomid),
                    })
                    .ok();
            }

            ClientEvent::Action { msg } => {
                if msg == "mute" {
                    state
                        .mic_state
                        .lock()
                        .unwrap()
                        .insert(client_id, "off".into());
                } else if msg == "unmute" {
                    state
                        .mic_state
                        .lock()
                        .unwrap()
                        .insert(client_id, "on".into());
                } else if msg == "videoon" {
                    state
                        .video_state
                        .lock()
                        .unwrap()
                        .insert(client_id, "on".into());
                } else if msg == "videooff" {
                    state
                        .video_state
                        .lock()
                        .unwrap()
                        .insert(client_id, "off".into());
                }

                let room = state.socket_room.lock().unwrap().get(&client_id).cloned();
                if let Some(room) = room {
                    state
                        .tx
                        .send(ServerEvent {
                            event: "action".into(),
                            data: serde_json::json!({ "msg": msg, "id": client_id.to_string() }),
                            target: Some(room),
                        })
                        .ok();
                }
            }

            ClientEvent::VideoOffer { offer, sid } => {
                let name = state
                    .socket_name
                    .lock()
                    .unwrap()
                    .get(&client_id)
                    .cloned()
                    .unwrap_or_default();
                let mic = state
                    .mic_state
                    .lock()
                    .unwrap()
                    .get(&client_id)
                    .cloned()
                    .unwrap_or_default();
                let video = state
                    .video_state
                    .lock()
                    .unwrap()
                    .get(&client_id)
                    .cloned()
                    .unwrap_or_default();

                state
                    .tx
                    .send(ServerEvent {
                        event: "video-offer".into(),
                        data: serde_json::json!({
                            "offer": offer,
                            "from": client_id.to_string(),
                            "name": name,
                            "micInfo": mic,
                            "videoInfo": video,
                        }),
                        target: Some(sid),
                    })
                    .ok();
            }

            ClientEvent::VideoAnswer { answer, sid } => {
                state
                    .tx
                    .send(ServerEvent {
                        event: "video-answer".into(),
                        data: serde_json::json!({ "answer": answer, "from": client_id.to_string() }),
                        target: Some(sid),
                    })
                    .ok();
            }

            ClientEvent::IceCandidate { candidate, sid } => {
                state
                    .tx
                    .send(ServerEvent {
                        event: "new icecandidate".into(),
                        data: serde_json::json!({ "candidate": candidate, "from": client_id.to_string() }),
                        target: Some(sid),
                    })
                    .ok();
            }

            ClientEvent::Chat {
                msg,
                username,
                roomid,
            } => {
                state
                    .tx
                    .send(ServerEvent {
                        event: "message".into(),
                        data: serde_json::json!({ "msg": msg, "user": username }),
                        target: Some(roomid),
                    })
                    .ok();
            }

            ClientEvent::GetCanvas => {
                if let Some(room) = state.socket_room.lock().unwrap().get(&client_id).cloned() {
                    if let Some(canvas) = state.room_board.lock().unwrap().get(&room).cloned() {
                        state
                            .tx
                            .send(ServerEvent {
                                event: "getCanvas".into(),
                                data: serde_json::json!({ "url": canvas }),
                                target: Some(client_id.to_string()),
                            })
                            .ok();
                    }
                }
            }

            ClientEvent::Draw {
                newx,
                newy,
                prevx,
                prevy,
                color,
                size,
            } => {
                if let Some(room) = state.socket_room.lock().unwrap().get(&client_id).cloned() {
                    state
                        .tx
                        .send(ServerEvent {
                            event: "draw".into(),
                            data: serde_json::json!({
                                "newx": newx,
                                "newy": newy,
                                "prevx": prevx,
                                "prevy": prevy,
                                "color": color,
                                "size": size
                            }),
                            target: Some(room),
                        })
                        .ok();
                }
            }

            ClientEvent::ClearBoard => {
                if let Some(room) = state.socket_room.lock().unwrap().get(&client_id).cloned() {
                    state
                        .tx
                        .send(ServerEvent {
                            event: "clearBoard".into(),
                            data: serde_json::json!({}),
                            target: Some(room),
                        })
                        .ok();
                }
            }

            ClientEvent::StoreCanvas { url } => {
                if let Some(room) = state.socket_room.lock().unwrap().get(&client_id).cloned() {
                    state.room_board.lock().unwrap().insert(room, url);
                }
            }
        }
    }

    let _ = send_task.await;

    if let Some(room) = state.socket_room.lock().unwrap().remove(&client_id) {
        if let Some(name) = state.socket_name.lock().unwrap().remove(&client_id) {
            if let Some(users) = state.rooms.lock().unwrap().get_mut(&room) {
                users.retain(|id| *id != client_id);
            }

            state
                .tx
                .send(ServerEvent {
                    event: "message".into(),
                    data: serde_json::json!({
                        "msg": format!("{name} left the chat."),
                        "user": "Bot"
                    }),
                    target: Some(room.clone()),
                })
                .ok();

            state
                .tx
                .send(ServerEvent {
                    event: "remove peer".into(),
                    data: serde_json::json!({ "id": client_id.to_string() }),
                    target: Some(room),
                })
                .ok();
        }
    }
}
