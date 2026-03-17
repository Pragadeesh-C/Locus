# ---- Stage 1: Build ----
FROM golang:1.25.5-alpine AS builder

WORKDIR /app

COPY go.mod go.sum ./
RUN go mod download && go mod verify

COPY . .

RUN CGO_ENABLED=0 GOOS=linux GOARCH=amd64 \
    go build -o locus ./cmd/locus


# ---- Stage 2: Runtime ----
FROM gcr.io/distroless/static-debian12

WORKDIR /app

COPY --from=builder /app/locus .
COPY --from=builder /app/migrations ./migrations

USER nonroot:nonroot

EXPOSE 8080

CMD ["./locus"]