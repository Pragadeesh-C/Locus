# ---- Stage 1: Build the application ----
FROM golang:1.25.2-alpine AS builder

WORKDIR /app

COPY go.mod go.sum ./
RUN go mod download && go mod verify

COPY . .

RUN CGO_ENABLED=0 GOOS=linux GOARCH=amd64 \
    go build -o locus ./cmd/locus

# ---- Stage 2: Create a minimal runtime image ----
FROM gcr.io/distroless/static-debian12

WORKDIR /app

COPY --from=builder /app/locus .
COPY cmd/locus/config.json .

EXPOSE 8080

CMD ["./locus"]