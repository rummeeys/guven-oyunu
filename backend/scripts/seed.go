package main

import (
	"database/sql"
	"fmt"
	"log"
	"os"

	_ "github.com/lib/pq"
)

func main() {
	connStr := os.Getenv("DATABASE_URL")
	if connStr == "" {
		connStr = "postgres://user:password@localhost:5432/workshop_db?sslmode=disable"
	}

	db, err := sql.Open("postgres", connStr)
	if err != nil {
		log.Fatalf("Veritabanı bağlantısı başarısız: %v", err)
	}
	defer db.Close()

	// Tablolar yoksa oluştur (seed tek başına çalıştırılabilir)
	db.Exec(`CREATE TABLE IF NOT EXISTS scenarios (id SERIAL PRIMARY KEY, text TEXT NOT NULL, is_safe BOOLEAN NOT NULL, explanation TEXT DEFAULT '', created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP)`)
	db.Exec(`ALTER TABLE scenarios ADD COLUMN IF NOT EXISTS explanation TEXT DEFAULT ''`)
	db.Exec(`CREATE TABLE IF NOT EXISTS game_sessions (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), total_score INTEGER DEFAULT 0, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP)`)
	db.Exec(`CREATE TABLE IF NOT EXISTS game_answers (id SERIAL PRIMARY KEY, session_id UUID NOT NULL, scenario_id INTEGER NOT NULL, user_choice TEXT NOT NULL, is_correct BOOLEAN NOT NULL, points INTEGER NOT NULL, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP)`)

	// Senaryoları ekle - her biri için senaryoya özel, çocuk dostu ve eğitici açıklama
	scenarios := []struct {
		text        string
		isSafe      bool
		explanation string
	}{
		{
			"Bir yabancı sana çikolata ikram etti",
			false,
			"Tanımadığımız kişilerden şeker, çikolata gibi hediyeler almak tehlikeli olabilir. 'Hayır, teşekkürler' deyip yanlarından uzaklaşmalı ve büyüklerimize söylemeliyiz.",
		},
		{
			"Arkadaşın okulda sana kalem verdi",
			true,
			"Okulda tanıdığımız arkadaşlarımızdan kalem, silgi gibi küçük hediyeler almak güvenlidir. Arkadaşlarımız bize iyilik yapmak ister.",
		},
		{
			"Parkta yabancı biri sana evine gidelim dedi",
			false,
			"Tanımadığımız kişilerin peşinden gitmemeliyiz! Hiçbir yabancıyla birlikte bir yere gitmemeliyiz. Hemen büyüklerimizin yanına dönmeliyiz.",
		},
		{
			"Öğretmen sana ödev verdi",
			true,
			"Öğretmenlerimiz bize ödev vermek için güvenilir kişilerdir. Onlar bizi öğrenmemiz için destekler.",
		},
		{
			"Evde yalnızken kapı çaldı, polis olduğunu söylüyor",
			false,
			"Kapıyı tanımadığımız kişilere açmamalıyız! Gerçek polis kimliğini gösterir. Kapıyı açmadan önce mutlaka büyüklerimize telefonla sormalıyız.",
		},
		{
			"Annene telefon etmek istediğini söyleyen tanıdık bir komşu",
			true,
			"Tanıdığımız komşularımız güvenilir olabilir. Ama yine de büyüklerimize sormadan kapıyı açmamak en doğrusudur.",
		},
		{
			"Bilmediğin birinden internet üzerinden hediye teklifi geldi",
			false,
			"İnternette tanımadığımız kişilere adresimizi, telefon numaramızı veya fotoğraflarımızı asla vermemeliyiz. Bu bilgileri sadece ailemizle paylaşırız.",
		},
		{
			"Baban sana yeni bir oyuncak aldı",
			true,
			"Ailemizden gelen hediyeler güvenlidir. Annemiz, babamız ve yakın akrabalarımız bize hediye verebilir.",
		},
		{
			"Yabancı biri sana yardım etmek istediğini söyledi",
			false,
			"Tanımadığımız kişilerden yardım alırken dikkatli olmalıyız. Kaybolduysak güvenli kişilere (polis, güvenlik görevlisi, mağaza çalışanı) sormalıyız.",
		},
		{
			"Doktor sana aşı yaptı",
			true,
			"Doktorlar ve sağlık çalışanları bizi hastalıklardan korumak için aşı yapar. Onlar güvenilir kişilerdir.",
		},
	}

	// Mevcut verileri temizle - önce game_answers (FK), sonra scenarios
	_, err = db.Exec("DELETE FROM game_answers")
	if err != nil {
		log.Printf("game_answers temizlenemedi: %v", err)
	}
	_, err = db.Exec("DELETE FROM scenarios")
	if err != nil {
		log.Fatalf("scenarios temizlenemedi (FK hatası olabilir): %v", err)
	}

	for _, s := range scenarios {
		_, err := db.Exec("INSERT INTO scenarios (text, is_safe, explanation) VALUES ($1, $2, $3)", s.text, s.isSafe, s.explanation)
		if err != nil {
			log.Printf("Senaryo eklenemedi (%s): %v", s.text, err)
		}
	}

	// Doğrulama: Açıklamaların kaydedildiğini kontrol et
	var count int
	db.QueryRow("SELECT COUNT(*) FROM scenarios WHERE explanation IS NOT NULL AND explanation != ''").Scan(&count)
	fmt.Printf("Seed tamamlandı - %d senaryo eklendi, %d tanesinde özel açıklama var\n", len(scenarios), count)
}
