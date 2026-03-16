package database

import (
	"database/sql"
	"fmt"
	"log"
	"os"

	_ "github.com/lib/pq"
)

// Connect veritabanı bağlantısı oluşturur
func Connect() (*sql.DB, error) {
	connStr := os.Getenv("DATABASE_URL")
	if connStr == "" {
		connStr = "postgres://user:password@localhost:5432/workshop_db?sslmode=disable"
	}

	db, err := sql.Open("postgres", connStr)
	if err != nil {
		return nil, fmt.Errorf("veritabanı açılamadı: %w", err)
	}

	// Bağlantıyı test et
	if err := db.Ping(); err != nil {
		return nil, fmt.Errorf("veritabanına ping atılamadı: %w", err)
	}

	log.Println("PostgreSQL bağlantısı başarılı")
	return db, nil
}

// Migrate tabloları oluşturur
func Migrate(db *sql.DB) error {
	// Senaryolar tablosu
	_, err := db.Exec(`
		CREATE TABLE IF NOT EXISTS scenarios (
			id SERIAL PRIMARY KEY,
			text TEXT NOT NULL,
			is_safe BOOLEAN NOT NULL,
			created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
		)
	`)
	if err != nil {
		return fmt.Errorf("scenarios tablosu oluşturulamadı: %w", err)
	}

	// explanation sütunu (yanlış cevapta gösterilecek açıklama)
	_, _ = db.Exec("ALTER TABLE scenarios ADD COLUMN IF NOT EXISTS explanation TEXT DEFAULT ''")

	// Oyun oturumları tablosu
	_, err = db.Exec(`
		CREATE TABLE IF NOT EXISTS game_sessions (
			id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
			total_score INTEGER DEFAULT 0,
			created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
		)
	`)
	if err != nil {
		return fmt.Errorf("game_sessions tablosu oluşturulamadı: %w", err)
	}

	// Oyun cevapları tablosu
	_, err = db.Exec(`
		CREATE TABLE IF NOT EXISTS game_answers (
			id SERIAL PRIMARY KEY,
			session_id UUID NOT NULL REFERENCES game_sessions(id) ON DELETE CASCADE,
			scenario_id INTEGER NOT NULL REFERENCES scenarios(id),
			user_choice TEXT NOT NULL CHECK (user_choice IN ('safe', 'unsafe')),
			is_correct BOOLEAN NOT NULL,
			points INTEGER NOT NULL,
			created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
		)
	`)
	if err != nil {
		return fmt.Errorf("game_answers tablosu oluşturulamadı: %w", err)
	}

	log.Println("Migration tamamlandı")
	return nil
}
