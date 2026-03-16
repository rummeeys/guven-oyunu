package handlers

import (
	"database/sql"
	"encoding/json"
	"log"
	"net/http"
)

// Handler veritabanı bağlantısı ile API handler'larını tutar
type Handler struct {
	db *sql.DB
}

// New yeni handler oluşturur
func New(db *sql.DB) *Handler {
	return &Handler{db: db}
}

// Scenario senaryo modeli
type Scenario struct {
	ID     int    `json:"id"`
	Text   string `json:"text"`
	IsSafe bool   `json:"is_safe"`
}

// GameSession oyun oturumu modeli
type GameSession struct {
	ID         string `json:"id"`
	TotalScore int    `json:"total_score"`
}

// AnswerRequest cevap isteği
type AnswerRequest struct {
	ScenarioID int    `json:"scenario_id"`
	UserChoice string `json:"user_choice"` // "safe" veya "unsafe"
}

// AnswerResponse cevap yanıtı
type AnswerResponse struct {
	IsCorrect   bool   `json:"is_correct"`
	Points      int    `json:"points"`
	Explanation string `json:"explanation"` // Yanlış cevapta veritabanındaki açıklama (her zaman dahil)
}

// GetRandomScenario rastgele bir senaryo döndürür
func (h *Handler) GetRandomScenario(w http.ResponseWriter, r *http.Request) {
	var scenario Scenario
	err := h.db.QueryRow(`
		SELECT id, text, is_safe FROM scenarios 
		ORDER BY RANDOM() 
		LIMIT 1
	`).Scan(&scenario.ID, &scenario.Text, &scenario.IsSafe)
	if err == sql.ErrNoRows {
		http.Error(w, `{"error":"Senaryo bulunamadı"}`, http.StatusNotFound)
		return
	}
	if err != nil {
		http.Error(w, `{"error":"Veritabanı hatası"}`, http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(scenario)
}

// CreateGame yeni oyun oturumu oluşturur
func (h *Handler) CreateGame(w http.ResponseWriter, r *http.Request) {
	var id string
	err := h.db.QueryRow("INSERT INTO game_sessions DEFAULT VALUES RETURNING id").Scan(&id)
	if err != nil {
		http.Error(w, `{"error":"Oyun oluşturulamadı"}`, http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(GameSession{ID: id, TotalScore: 0})
}

// SubmitAnswer kullanıcı cevabını kaydeder ve skoru günceller
func (h *Handler) SubmitAnswer(w http.ResponseWriter, r *http.Request) {
	sessionId := r.PathValue("sessionId")
	if sessionId == "" {
		http.Error(w, `{"error":"sessionId gerekli"}`, http.StatusBadRequest)
		return
	}

	var req AnswerRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, `{"error":"Geçersiz istek"}`, http.StatusBadRequest)
		return
	}
	if req.UserChoice != "safe" && req.UserChoice != "unsafe" {
		http.Error(w, `{"error":"user_choice 'safe' veya 'unsafe' olmalı"}`, http.StatusBadRequest)
		return
	}

	// Senaryonun doğru cevabını ve açıklamasını veritabanından çek
	var isSafe bool
	var explanation string
	// Açıkça explanation sütununu SELECT'e dahil et
	err := h.db.QueryRow(`
		SELECT is_safe, COALESCE(TRIM(explanation), '') 
		FROM scenarios 
		WHERE id = $1
	`, req.ScenarioID).Scan(&isSafe, &explanation)
	if err == sql.ErrNoRows {
		log.Printf("[SubmitAnswer] Senaryo bulunamadı: scenario_id=%d", req.ScenarioID)
		http.Error(w, `{"error":"Senaryo bulunamadı"}`, http.StatusNotFound)
		return
	}
	if err != nil {
		log.Printf("[SubmitAnswer] DB hatası scenario_id=%d: %v", req.ScenarioID, err)
		http.Error(w, `{"error":"Veritabanı hatası"}`, http.StatusInternalServerError)
		return
	}
	log.Printf("[SubmitAnswer] scenario_id=%d, explanation_len=%d", req.ScenarioID, len(explanation))

	// Doğru cevabı hesapla
	correctChoice := "unsafe"
	if isSafe {
		correctChoice = "safe"
	}
	isCorrect := req.UserChoice == correctChoice

	// Puan hesapla (doğru cevap +10)
	points := 0
	if isCorrect {
		points = 10
	}

	// Cevabı kaydet
	_, err = h.db.Exec(`
		INSERT INTO game_answers (session_id, scenario_id, user_choice, is_correct, points)
		VALUES ($1, $2, $3, $4, $5)
	`, sessionId, req.ScenarioID, req.UserChoice, isCorrect, points)
	if err != nil {
		http.Error(w, `{"error":"Cevap kaydedilemedi"}`, http.StatusInternalServerError)
		return
	}

	// Toplam skoru güncelle
	_, err = h.db.Exec(`
		UPDATE game_sessions SET total_score = total_score + $1 WHERE id = $2
	`, points, sessionId)
	if err != nil {
		http.Error(w, `{"error":"Skor güncellenemedi"}`, http.StatusInternalServerError)
		return
	}

	// Yanlış cevapta explanation döndür (doğru cevapta boş string)
	respExplanation := ""
	if !isCorrect {
		respExplanation = explanation
	}
	resp := AnswerResponse{IsCorrect: isCorrect, Points: points, Explanation: respExplanation}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(resp)
}

// GetGameScore oyun skorunu döndürür
func (h *Handler) GetGameScore(w http.ResponseWriter, r *http.Request) {
	sessionId := r.PathValue("sessionId")
	if sessionId == "" {
		http.Error(w, `{"error":"sessionId gerekli"}`, http.StatusBadRequest)
		return
	}

	var totalScore int
	err := h.db.QueryRow("SELECT total_score FROM game_sessions WHERE id = $1", sessionId).Scan(&totalScore)
	if err == sql.ErrNoRows {
		http.Error(w, `{"error":"Oyun bulunamadı"}`, http.StatusNotFound)
		return
	}
	if err != nil {
		http.Error(w, `{"error":"Veritabanı hatası"}`, http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(GameSession{ID: sessionId, TotalScore: totalScore})
}
