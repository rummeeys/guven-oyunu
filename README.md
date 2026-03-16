# 🎮 Güven Oyunu — Sınır Çizici

> Çocuklara güvenli ve güvensiz sosyal senaryoları öğreten, eğlenceli ve eğitici bir mini oyun.

[![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js)](https://nextjs.org/)
[![Go](https://img.shields.io/badge/Go-1.26-00ADD8?logo=go)](https://go.dev/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-15-336791?logo=postgresql)](https://www.postgresql.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-4-38B2AC?logo=tailwind-css)](https://tailwindcss.com/)

---

## 📖 Proje Hakkında

**Güven Oyunu**, çocukların günlük hayatta karşılaşabilecekleri senaryoları "Güvenli" veya "Güvensiz" olarak değerlendirmelerini sağlayan interaktif bir eğitim oyunudur. Her senaryo için özel açıklamalar sunarak, yanlış cevaplarda bile öğrenme fırsatı yaratır.

### ✨ Özellikler

- **Karar Ekranı** — Rastgele senaryolar ve çocuk dostu arayüz
- **Anlık Geri Bildirim** — Doğru cevaplarda konfeti ve +10 puan
- **Öğrenme Zamanı** — Yanlış cevaplarda senaryoya özel eğitici açıklamalar
- **Ses Efektleri** — Tık, başarı ve uyarı sesleri
- **Skor Takibi** — Backend üzerinde kalıcı skor kaydı
- **5 Soruluk Tur** — Oyun sonunda "Tebrikler" ekranı ve toplam puan

---

## 🛠️ Teknolojiler

| Katman | Teknoloji |
|--------|-----------|
| **Frontend** | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4 |
| **Backend** | Go 1.26, net/http, PostgreSQL driver (lib/pq) |
| **Veritabanı** | PostgreSQL 15 |
| **Altyapı** | Docker, Docker Compose |
| **Ek Kütüphaneler** | canvas-confetti, Web Audio API |

---

## 📁 Proje Yapısı

```
cursor-workshop/
├── frontend/                 # Next.js uygulaması
│   ├── app/
│   │   ├── page.tsx         # Ana oyun ekranı
│   │   ├── layout.tsx
│   │   └── globals.css
│   ├── lib/
│   │   └── sounds.ts        # Ses efektleri
│   ├── public/
│   │   └── sounds/          # WAV ses dosyaları
│   └── package.json
├── backend/                  # Go API sunucusu
│   ├── main.go
│   ├── handlers/             # API handler'ları
│   ├── database/             # DB bağlantısı ve migration
│   └── scripts/
│       └── seed.go           # Senaryo verileri
├── docker-compose.yml        # PostgreSQL
├── package.json              # Root script'ler
└── README.md
```

---

## 🚀 Kurulum

### Gereksinimler

- [Node.js](https://nodejs.org/) (v18+)
- [Go](https://go.dev/) (1.21+)
- [Docker](https://www.docker.com/) & Docker Compose
- [Git](https://git-scm.com/)

### 1. Repoyu Klonlayın

```bash
git clone https://github.com/KULLANICI_ADINIZ/cursor-workshop.git
cd cursor-workshop
```

### 2. Veritabanını Başlatın

```bash
docker compose up -d db
```

### 3. Bağımlılıkları Yükleyin

```bash
# Frontend
cd frontend && npm install && cd ..

# Backend (Go modülleri otomatik indirilir)
cd backend && go mod tidy && cd ..
```

### 4. Senaryoları Veritabanına Yükleyin

```bash
npm run seed
```

### 5. Uygulamayı Çalıştırın

**Seçenek A — Tek komutla (önerilen):**

```bash
npm run dev:full
```

**Seçenek B — Ayrı terminallerde:**

```bash
# Terminal 1 — Backend (port 3001)
npm run dev:backend

# Terminal 2 — Frontend (port 3000)
npm run dev
```

### 6. Tarayıcıda Açın

- **Frontend:** [http://localhost:3000](http://localhost:3000)
- **Backend API:** [http://localhost:3001](http://localhost:3001)

---

## 📜 Kullanılabilir Komutlar

| Komut | Açıklama |
|-------|----------|
| `npm run dev` | Sadece frontend'i başlatır |
| `npm run dev:full` | DB + Backend + Frontend'i birlikte başlatır |
| `npm run dev:backend` | Sadece Go backend'i başlatır |
| `npm run dev:frontend` | Sadece Next.js frontend'i başlatır |
| `npm run seed` | Senaryoları veritabanına yükler |
| `npm run build` | Frontend production build |

---

## 🔌 API Endpoints

| Method | Endpoint | Açıklama |
|--------|----------|----------|
| `GET` | `/api/scenarios/random` | Rastgele senaryo döndürür |
| `POST` | `/api/games` | Yeni oyun oturumu oluşturur |
| `POST` | `/api/games/{sessionId}/answer` | Cevap gönderir, skor günceller |
| `GET` | `/api/games/{sessionId}` | Oyun skorunu döndürür |

---

## ⚙️ Ortam Değişkenleri

| Değişken | Varsayılan | Açıklama |
|----------|------------|----------|
| `DATABASE_URL` | `postgres://user:password@localhost:5432/workshop_db?sslmode=disable` | PostgreSQL bağlantı dizesi |
| `PORT` | `3001` | Backend sunucu portu |
| `NEXT_PUBLIC_API_URL` | `http://localhost:3001` | Frontend'in backend adresi |

---

## 📄 Lisans

Bu proje eğitim amaçlı geliştirilmiştir.

---

## 🤝 Katkıda Bulunma

1. Fork edin
2. Feature branch oluşturun (`git checkout -b feature/yeni-ozellik`)
3. Commit edin (`git commit -m 'Yeni özellik eklendi'`)
4. Push edin (`git push origin feature/yeni-ozellik`)
5. Pull Request açın

---

<p align="center">
  <strong>Güven Oyunu</strong> — Çocuklar için güvenli kararlar 🛡️
</p>
