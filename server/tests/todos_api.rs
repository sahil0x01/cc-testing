use axum::{
    body::Body,
    http::{Request, StatusCode},
};
use serde_json::Value;
use tower::ServiceExt;
use todo_server::{app, new_db, Db};

fn test_app() -> (Db, axum::Router) {
    let db = new_db();
    let router = app(db.clone());
    (db, router)
}

#[tokio::test]
async fn health_returns_ok() {
    let (_, app) = test_app();
    let response = app
        .oneshot(Request::get("/health").body(Body::empty()).unwrap())
        .await
        .unwrap();
    assert_eq!(response.status(), StatusCode::OK);

    let body: Value = serde_json::from_slice(
        &axum::body::to_bytes(response.into_body(), usize::MAX)
            .await
            .unwrap(),
    )
    .unwrap();
    assert_eq!(body["status"], "ok");
}

#[tokio::test]
async fn list_todos_returns_empty_array() {
    let (_, app) = test_app();
    let response = app
        .oneshot(Request::get("/todos").body(Body::empty()).unwrap())
        .await
        .unwrap();
    assert_eq!(response.status(), StatusCode::OK);

    let body: Value = serde_json::from_slice(
        &axum::body::to_bytes(response.into_body(), usize::MAX)
            .await
            .unwrap(),
    )
    .unwrap();
    assert_eq!(body, serde_json::json!([]));
}

#[tokio::test]
async fn create_todo_returns_created() {
    let (_, app) = test_app();
    let response = app
        .oneshot(
            Request::post("/todos")
                .header("content-type", "application/json")
                .body(Body::from(
                    serde_json::to_vec(&serde_json::json!({"text": "Buy milk"})).unwrap(),
                ))
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(response.status(), StatusCode::CREATED);

    let body: Value = serde_json::from_slice(
        &axum::body::to_bytes(response.into_body(), usize::MAX)
            .await
            .unwrap(),
    )
    .unwrap();
    assert_eq!(body["text"], "Buy milk");
    assert_eq!(body["done"], false);
    assert!(body["id"].is_string());
    assert!(!body["id"].as_str().unwrap().is_empty());
}

#[tokio::test]
async fn create_todo_rejects_empty_text() {
    let (_, app) = test_app();
    let response = app
        .oneshot(
            Request::post("/todos")
                .header("content-type", "application/json")
                .body(Body::from(
                    serde_json::to_vec(&serde_json::json!({"text": "   "})).unwrap(),
                ))
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(response.status(), StatusCode::BAD_REQUEST);
}

#[tokio::test]
async fn list_todos_includes_created_todo() {
    let (db, app) = test_app();

    // Create one via the API
    app.clone()
        .oneshot(
            Request::post("/todos")
                .header("content-type", "application/json")
                .body(Body::from(
                    serde_json::to_vec(&serde_json::json!({"text": "Test item"})).unwrap(),
                ))
                .unwrap(),
        )
        .await
        .unwrap();

    // List them
    let response = app
        .oneshot(Request::get("/todos").body(Body::empty()).unwrap())
        .await
        .unwrap();
    assert_eq!(response.status(), StatusCode::OK);

    let body: Value = serde_json::from_slice(
        &axum::body::to_bytes(response.into_body(), usize::MAX)
            .await
            .unwrap(),
    )
    .unwrap();
    assert_eq!(body.as_array().unwrap().len(), 1);
    assert_eq!(body[0]["text"], "Test item");
}

#[tokio::test]
async fn toggle_todo_flips_done() {
    let (db, app) = test_app();

    // Create a todo
    let resp = app
        .clone()
        .oneshot(
            Request::post("/todos")
                .header("content-type", "application/json")
                .body(Body::from(
                    serde_json::to_vec(&serde_json::json!({"text": "Toggle me"})).unwrap(),
                ))
                .unwrap(),
        )
        .await
        .unwrap();

    let created: Value = serde_json::from_slice(
        &axum::body::to_bytes(resp.into_body(), usize::MAX)
            .await
            .unwrap(),
    )
    .unwrap();
    let id = created["id"].as_str().unwrap().to_string();

    // Toggle it
    let resp = app
        .clone()
        .oneshot(
            Request::patch(format!("/todos/{}/toggle", id))
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(resp.status(), StatusCode::OK);

    let toggled: Value = serde_json::from_slice(
        &axum::body::to_bytes(resp.into_body(), usize::MAX)
            .await
            .unwrap(),
    )
    .unwrap();
    assert_eq!(toggled["done"], true);

    // Toggle again
    let resp = app
        .clone()
        .oneshot(
            Request::patch(format!("/todos/{}/toggle", id))
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    let toggled2: Value = serde_json::from_slice(
        &axum::body::to_bytes(resp.into_body(), usize::MAX)
            .await
            .unwrap(),
    )
    .unwrap();
    assert_eq!(toggled2["done"], false);
}

#[tokio::test]
async fn toggle_nonexistent_todo_returns_not_found() {
    let (_, app) = test_app();
    let response = app
        .oneshot(
            Request::patch("/todos/nonexistent-id/toggle")
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(response.status(), StatusCode::NOT_FOUND);
}

#[tokio::test]
async fn delete_todo_removes_it() {
    let (db, app) = test_app();

    // Create a todo
    let resp = app
        .clone()
        .oneshot(
            Request::post("/todos")
                .header("content-type", "application/json")
                .body(Body::from(
                    serde_json::to_vec(&serde_json::json!({"text": "Delete me"})).unwrap(),
                ))
                .unwrap(),
        )
        .await
        .unwrap();

    let created: Value = serde_json::from_slice(
        &axum::body::to_bytes(resp.into_body(), usize::MAX)
            .await
            .unwrap(),
    )
    .unwrap();
    let id = created["id"].as_str().unwrap().to_string();

    // Delete it
    let resp = app
        .clone()
        .oneshot(
            Request::delete(format!("/todos/{}", id))
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(resp.status(), StatusCode::NO_CONTENT);

    // List should be empty
    let resp = app
        .oneshot(Request::get("/todos").body(Body::empty()).unwrap())
        .await
        .unwrap();
    let body: Value = serde_json::from_slice(
        &axum::body::to_bytes(resp.into_body(), usize::MAX)
            .await
            .unwrap(),
    )
    .unwrap();
    assert_eq!(body, serde_json::json!([]));
}

#[tokio::test]
async fn delete_nonexistent_todo_returns_not_found() {
    let (_, app) = test_app();
    let response = app
        .oneshot(
            Request::delete("/todos/nonexistent-id")
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(response.status(), StatusCode::NOT_FOUND);
}

#[tokio::test]
async fn unknown_route_returns_404() {
    let (_, app) = test_app();
    let response = app
        .oneshot(
            Request::get("/nonexistent")
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(response.status(), StatusCode::NOT_FOUND);
}