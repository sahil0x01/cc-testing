use std::collections::HashMap;
use std::sync::Arc;

use axum::{
    extract::{Path, State},
    http::StatusCode,
    response::IntoResponse,
    routing::{delete, get, patch, post},
    Json, Router,
};
use serde::{Deserialize, Serialize};
use tokio::sync::RwLock;
use uuid::Uuid;

mod tests;

// ---------- domain types ----------

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Todo {
    pub id: String,
    pub text: String,
    pub done: bool,
}

#[derive(Debug, Deserialize)]
pub struct CreateTodoRequest {
    pub text: String,
}

// ---------- shared state ----------

type Db = Arc<RwLock<HashMap<String, Todo>>>;

fn new_db() -> Db {
    Arc::new(RwLock::new(HashMap::new()))
}

// ---------- handlers ----------

async fn health() -> impl IntoResponse {
    Json(serde_json::json!({ "status": "ok" }))
}

async fn list_todos(State(db): State<Db>) -> impl IntoResponse {
    let todos = db.read().await;
    let mut list: Vec<&Todo> = todos.values().collect();
    list.sort_by_key(|t| t.id.clone());
    Json(list)
}

async fn create_todo(
    State(db): State<Db>,
    Json(payload): Json<CreateTodoRequest>,
) -> impl IntoResponse {
    let text = payload.text.trim().to_string();
    if text.is_empty() {
        return (
            StatusCode::BAD_REQUEST,
            Json(serde_json::json!({ "error": "text must not be empty" })),
        );
    }

    let todo = Todo {
        id: Uuid::new_v4().to_string(),
        text,
        done: false,
    };

    db.write().await.insert(todo.id.clone(), todo.clone());

    (StatusCode::CREATED, Json(todo))
}

async fn toggle_todo(
    State(db): State<Db>,
    Path(id): Path<String>,
) -> impl IntoResponse {
    let mut todos = db.write().await;
    match todos.get_mut(&id) {
        Some(todo) => {
            todo.done = !todo.done;
            (StatusCode::OK, Json(Some(todo.clone())))
        }
        None => (
            StatusCode::NOT_FOUND,
            Json(serde_json::json!({ "error": "todo not found" })),
        ),
    }
}

async fn delete_todo(
    State(db): State<Db>,
    Path(id): Path<String>,
) -> impl IntoResponse {
    let mut todos = db.write().await;
    if todos.remove(&id).is_some() {
        StatusCode::NO_CONTENT
    } else {
        StatusCode::NOT_FOUND
    }
}

// ---------- app & main ----------

fn app(db: Db) -> Router {
    Router::new()
        .route("/health", get(health))
        .route("/todos", get(list_todos).post(create_todo))
        .route("/todos/{id}/toggle", patch(toggle_todo))
        .route("/todos/{id}", delete(delete_todo))
        .with_state(db)
}

#[tokio::main]
async fn main() {
    tracing_subscriber::fmt()
        .with_env_filter(
            tracing_subscriber::EnvFilter::try_from_default_env()
                .unwrap_or_else(|_| "todo_server=info,tower_http=info".into()),
        )
        .init();

    let db = new_db();
    let app = app(db);

    let addr = "0.0.0.0:8080";
    tracing::info!("listening on {}", addr);

    let listener = tokio::net::TcpListener::bind(addr)
        .await
        .expect("failed to bind");

    axum::serve(listener, app)
        .with_graceful_shutdown(shutdown_signal())
        .await
        .expect("server error");
}

async fn shutdown_signal() {
    let ctrl_c = async {
        tokio::signal::ctrl_c()
            .await
            .expect("failed to install Ctrl+C handler");
    };

    #[cfg(unix)]
    let terminate = async {
        tokio::signal::unix::signal(tokio::signal::unix::SignalKind::terminate())
            .expect("failed to install SIGTERM handler")
            .recv()
            .await;
    };

    #[cfg(not(unix))]
    let terminate = std::future::pending::<()>();

    tokio::select! {
        () = ctrl_c => {},
        () = terminate => {},
    }
}