package main

import (
	"log"
	"net/http"
	"os"

	"workshop-backend/database"
	"workshop-backend/handlers"
)

func main() {
	// Veritabanı bağlantısını başlat
	db, err := database.Connect()
	if err != nil {
		log.Fatalf("Veritabanı bağlantısı başarısız: %v", err)
	}
	defer db.Close()

	// Tabloları oluştur
	if err := database.Migrate(db); err != nil {
		log.Fatalf("Migration hatası: %v", err)
	}

	// Handler'ları başlat
	h := handlers.New(db)

	// CORS middleware
	corsMiddleware := func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			w.Header().Set("Access-Control-Allow-Origin", "*")
			w.Header().Set("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
			w.Header().Set("Access-Control-Allow-Headers", "Content-Type")
			if r.Method == "OPTIONS" {
				w.WriteHeader(http.StatusOK)
				return
			}
			next.ServeHTTP(w, r)
		})
	}

	mux := http.NewServeMux()

	// API rotaları
	mux.HandleFunc("GET /api/scenarios/random", h.GetRandomScenario)
	mux.HandleFunc("POST /api/games", h.CreateGame)
	mux.HandleFunc("POST /api/games/{sessionId}/answer", h.SubmitAnswer)
	mux.HandleFunc("GET /api/games/{sessionId}", h.GetGameScore)

	port := os.Getenv("PORT")
	if port == "" {
		port = "3001"
	}

	log.Printf("Sunucu http://localhost:%s adresinde çalışıyor\n", port)
	if err := http.ListenAndServe(":"+port, corsMiddleware(mux)); err != nil {
		log.Fatalf("Sunucu başlatılamadı: %v", err)
	}
}
