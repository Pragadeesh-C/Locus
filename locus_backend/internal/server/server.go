package server

import (
	"context"
	"errors"
	"log/slog"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/Pragadeesh-C/locus/internal/api/handler"
	"github.com/Pragadeesh-C/locus/internal/api/middleware"
	"github.com/Pragadeesh-C/locus/internal/api/route"
	"github.com/Pragadeesh-C/locus/internal/config"
	"github.com/Pragadeesh-C/locus/internal/events"
	"github.com/Pragadeesh-C/locus/internal/repository"
	"github.com/Pragadeesh-C/locus/internal/service"
	"github.com/Pragadeesh-C/locus/internal/storage"
	"github.com/Pragadeesh-C/locus/internal/tailscale"
	"github.com/gin-gonic/gin"
	"github.com/jackc/pgx/v5/pgxpool"
)

type Server struct {
	log        *slog.Logger
	httpServer *http.Server
}

func NewServer(cfg *config.Config, log *slog.Logger, pool *pgxpool.Pool) *Server {
	gin.SetMode(cfg.Server.GinMode)

	r := gin.New()
	r.Use(
		middleware.CORSMiddleware(),
		middleware.RequestLogger(log),
		gin.Recovery(),
	)

	// Create dependencies
	tsClient := tailscale.NewClient()
	eventBus := events.NewEventBus()
	fileStorage := storage.NewFileStorage(cfg.Storage.BasePath)

	// Repos
	deviceRepo := repository.NewDeviceRepo(pool)
	clipboardRepo := repository.NewClipboardRepo(pool)
	activityRepo := repository.NewActivityRepo(pool)
	transferRepo := repository.NewTransferRepo(pool)
	dropZoneRepo := repository.NewDropZoneRepo(pool)
	mediaRepo := repository.NewMediaRepo(pool)
	shareRepo := repository.NewShareRepo(pool)

	// Services
	deviceService := service.NewDeviceService(deviceRepo, tsClient)
	clipboardService := service.NewClipboardService(clipboardRepo, eventBus)
	activityService := service.NewActivityService(activityRepo, eventBus)
	dropZoneService := service.NewDropZoneService(dropZoneRepo, fileStorage, eventBus)
	mediaService := service.NewMediaService(mediaRepo, fileStorage, eventBus)
	mediaService.StartListener()
	activityService.StartListener()
	transferService := service.NewTransferService(transferRepo, eventBus, fileStorage)
	shareService := service.NewShareService(shareRepo, clipboardRepo, transferRepo, eventBus, cfg.Server.PublicBaseURL)

	// Handlers
	deviceHandler := handler.NewDeviceHandler(deviceService)
	sseBroadcaster := events.NewSSEBroadcaster(eventBus)
	clipboardHandler := handler.NewClipboardHandler(clipboardService)
	activityHandler := handler.NewActivityHandler(activityService)
	transferHandler := handler.NewTransferHandler(transferService)
	dropZoneHandler := handler.NewDropZoneHandler(dropZoneService)
	mediaHandler := handler.NewMediaHandler(mediaService)
	shareHandler := handler.NewShareHandler(shareService)

	route.RegisterRoutes(r, &route.Handlers{
		Device:    deviceHandler,
		Clipboard: clipboardHandler,
		SSE:       sseBroadcaster,
		Activity:  activityHandler,
		DropZone:  dropZoneHandler,
		Media:     mediaHandler,
		Transfers: transferHandler,
		Shares:    shareHandler,
	})

	return &Server{
		log: log,
		httpServer: &http.Server{
			Addr:    ":" + cfg.Server.Port,
			Handler: r,
		},
	}
}

func (s *Server) Start() error {
	quit := make(chan os.Signal, 1)
	signal.Notify(quit, syscall.SIGINT, syscall.SIGTERM)

	errCh := make(chan error, 1)

	go func() {
		s.log.Info("server started on", "addr", s.httpServer.Addr)
		if err := s.httpServer.ListenAndServe(); err != nil && !errors.Is(err, http.ErrServerClosed) {
			s.log.Error("error while starting the server:", "err", err)
			errCh <- err
		}
	}()

	select {
	case err := <-errCh:
		return err
	case <-quit:
		s.log.Info("shutdown signal received")
	}

	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	return s.httpServer.Shutdown(ctx)
}
