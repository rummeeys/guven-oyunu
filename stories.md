# Güven Oyunu: Sınır Çizici (Mini Oyun)

## Story 1: Karar Ekranı ve Senaryolar
- **Goal:** Çocuklara sosyal bir senaryo sunup "Güvenli" veya "Güvensiz" seçimi yaptırmak.
- **Acceptance Criteria:** - Ekranda "Bir yabancı sana çikolata ikram etti" gibi rastgele bir senaryo görünmeli.
  - İki büyük, çocuk dostu buton olmalı: "Güvenli (Yeşil)" ve "Güvensiz (Kırmızı)".
  - Seçim yapıldığında ses efekti veya görsel bir geri bildirim verilmeli.

## Story 2: Puan Tablosu ve Backend Kaydı
- **Goal:** Her doğru/yanlış cevabı backend'e kaydedip toplam skoru tutmak.
- **Acceptance Criteria:**
  - Doğru cevaplar +10 puan vermeli.
  - Skor verisi Go backend (PostgreSQL) üzerinde bir tabloda tutulmalı.
  - Oyun sonunda toplam skoru gösteren bir "Oyun Bitti" ekranı gelmeli.

## Story 3: AI Mentor Yorumu
- **Goal:** Yanlış cevap verildiğinde AI'nın neden güvensiz olduğunu kısaca açıklaması.
- **Acceptance Criteria:**
  - Eğer kullanıcı yanlış seçim yaparsa, Cursor'ın ürettiği kısa bir "Neden" metni ekranda belirmeli (Örn: "Tanımadığımız kişilerden hediye almak güvenli olmayabilir.").