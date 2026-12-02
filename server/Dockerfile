# syntax=docker/dockerfile:1

# ---------- build stage ----------
FROM rust:1.83-alpine AS build

RUN apk add --no-cache musl-dev

WORKDIR /build

# Copy manifests first for dependency caching
COPY Cargo.toml Cargo.lock* ./
RUN mkdir src && echo "fn main() {}" > src/main.rs
RUN cargo build --release 2>/dev/null || true
RUN rm -rf src

# Now copy the real source
COPY src ./src
RUN cargo build --release

# ---------- runtime stage ----------
FROM alpine:3.21

RUN addgroup -S todo && adduser -S todo -G todo

COPY --from=build /build/target/release/todo-server /usr/local/bin/todo-server

USER todo
EXPOSE 8080

CMD ["todo-server"]