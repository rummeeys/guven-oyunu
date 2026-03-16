"use client";

import { useState, useEffect, useCallback } from "react";
import confetti from "canvas-confetti";
import { playTick, playSuccess, playWrong, preloadSounds } from "@/lib/sounds";

// API base URL - Backend doğrudan kullanılır (rewrite bazen veri kaybına neden olabiliyor)
const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";

// Toplam soru sayısı - 5 soru sonunda oyun biter
const TOTAL_QUESTIONS = 5;

// Pastel ve huzurlu arka plan
const BG_GRADIENT = "min-h-screen bg-gradient-to-br from-rose-50 via-violet-50/80 to-sky-50 flex flex-col items-center justify-center p-6";

// Senaryo tipi
interface Scenario {
  id: number;
  text: string;
  is_safe: boolean;
}

// Cevap yanıtı tipi
interface AnswerResponse {
  is_correct: boolean;
  points: number;
  explanation?: string;
}

export default function OyunEkrani() {
  const [showIntro, setShowIntro] = useState(true);
  const [scenario, setScenario] = useState<Scenario | null>(null);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<"correct" | "wrong" | null>(null);
  const [explanation, setExplanation] = useState<string | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [questionCount, setQuestionCount] = useState(0);
  const [pendingNextCount, setPendingNextCount] = useState<number | null>(null); // Yanlış cevapta sonraki soru numarası
  const [gameOver, setGameOver] = useState(false);
  const [totalScore, setTotalScore] = useState(0);

  // Konfeti patlatma efekti
  const fireConfetti = useCallback(() => {
    const duration = 2000;
    const end = Date.now() + duration;

    const frame = () => {
      confetti({
        particleCount: 3,
        angle: 60,
        spread: 55,
        origin: { x: 0 },
        colors: ["#10b981", "#34d399", "#fbbf24", "#f59e0b"],
      });
      confetti({
        particleCount: 3,
        angle: 120,
        spread: 55,
        origin: { x: 1 },
        colors: ["#10b981", "#34d399", "#fbbf24", "#f59e0b"],
      });
      if (Date.now() < end) requestAnimationFrame(frame);
    };
    frame();
  }, []);

  // Rastgele senaryo getir
  const fetchScenario = useCallback(async () => {
    setLoading(true);
    setFeedback(null);
    setExplanation(null);
    try {
      const res = await fetch(`${API_URL}/api/scenarios/random`);
      if (res.ok) {
        const data = await res.json();
        setScenario(data);
      }
    } catch (err) {
      console.error("Senaryo yüklenemedi:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  // Sesleri önceden yükle (ilk etkileşimde hazır olsun)
  useEffect(() => {
    preloadSounds();
  }, []);

  // Oyun oturumu başlat (giriş ekranından "Başla" ile tetiklenir)
  const startGame = useCallback(async () => {
    playTick();
    setShowIntro(false);
    try {
      const res = await fetch(`${API_URL}/api/games`, { method: "POST" });
      if (res.ok) {
        const data = await res.json();
        setSessionId(data.id);
      }
    } catch (err) {
      console.error("Oyun başlatılamadı:", err);
    }
  }, []);

  // İlk senaryoyu yükle (giriş ekranı geçildikten sonra)
  useEffect(() => {
    if (!showIntro && sessionId) fetchScenario();
  }, [showIntro, sessionId, fetchScenario]);

  // Cevap gönder
  const handleChoice = async (userChoice: "safe" | "unsafe") => {
    if (!scenario || !sessionId) return;

    try {
      const res = await fetch(`${API_URL}/api/games/${sessionId}/answer`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          scenario_id: scenario.id,
          user_choice: userChoice,
        }),
      });

      if (res.ok) {
        const data: AnswerResponse = await res.json();
        setFeedback(data.is_correct ? "correct" : "wrong");
        if (!data.is_correct) {
          setExplanation(data.explanation ?? null);
          if (!data.explanation) console.warn("[Güven Oyunu] Backend explanation boş geldi:", data);
        }

        // Ses efektleri - doğru: başarı sesi, yanlış: yumuşak uyarı
        if (data.is_correct) {
          playSuccess();
          fireConfetti();
        } else {
          playWrong();
        }

        // Skoru güncelle
        const scoreRes = await fetch(`${API_URL}/api/games/${sessionId}`);
        if (scoreRes.ok) {
          const scoreData = await scoreRes.json();
          setTotalScore(scoreData.total_score);
        }

        const newCount = questionCount + 1;

        // Doğru cevap: 2 saniye sonra otomatik geçiş
        // Yanlış cevap: "Devam Et" butonu ile geçiş (handleContinue)
        if (data.is_correct) {
          if (newCount >= TOTAL_QUESTIONS) {
            setTimeout(() => setGameOver(true), 2000);
          } else {
            setQuestionCount(newCount);
            setTimeout(() => fetchScenario(), 2000);
          }
        } else {
          // Yanlış - Devam Et butonuna basılana kadar bekle
          setPendingNextCount(newCount);
        }
      }
    } catch (err) {
      console.error("Cevap gönderilemedi:", err);
    }
  };

  // Yanlış cevaptan sonra Devam Et - bir sonraki soruya geç
  const handleContinue = () => {
    playTick();
    setFeedback(null);
    setExplanation(null);
    if (pendingNextCount !== null) {
      setQuestionCount(pendingNextCount);
      setPendingNextCount(null);
      if (pendingNextCount >= TOTAL_QUESTIONS) {
        setGameOver(true);
      } else {
        fetchScenario();
      }
    }
  };

  // Yeniden oyna
  const handlePlayAgain = () => {
    playTick();
    setGameOver(false);
    setQuestionCount(0);
    setPendingNextCount(null);
    setTotalScore(0);
    setFeedback(null);
    setExplanation(null);
    fetch(`${API_URL}/api/games`, { method: "POST" })
      .then((res) => res.json())
      .then((data) => setSessionId(data.id));
  };

  // Giriş ekranı - Oyunun amacını anlatan şirin ekran
  if (showIntro) {
    return (
      <div className={BG_GRADIENT}>
        <div className="w-full max-w-2xl bg-white/80 backdrop-blur rounded-3xl shadow-xl shadow-violet-200/50 border-4 border-violet-200/60 p-10 md:p-14 text-center">
          <h1 className="text-4xl md:text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-violet-600 to-rose-500 mb-6">
            Güven Oyunu 🎮
          </h1>
          <p className="text-xl text-violet-800/90 mb-6 leading-relaxed">
            Merhaba! Bu oyunda seninle birlikte <strong>güvenli</strong> ve <strong>güvensiz</strong> durumları öğreneceğiz.
          </p>
          <div className="bg-violet-100/80 rounded-2xl p-6 mb-8 text-left border-2 border-violet-200/60">
            <p className="text-violet-900 text-lg leading-relaxed">
              🎯 Sana farklı senaryolar göstereceğiz. Her birinde &ldquo;Güvenli&rdquo; veya &ldquo;Güvensiz&rdquo; butonuna basarak karar vereceksin.
            </p>
            <p className="text-violet-900 text-lg leading-relaxed mt-4">
              ✨ Doğru cevaplar +10 puan kazandırır! Yanlış yaptığında da endişelenme, öğrenme zamanı gelecek.
            </p>
          </div>
          <button
            onClick={startGame}
            className="px-12 py-5 rounded-2xl bg-gradient-to-r from-violet-500 to-rose-500 text-white font-bold text-xl hover:scale-105 active:scale-95 transition-all shadow-lg shadow-violet-300/50 border-4 border-violet-300/50"
          >
            🚀 Oyunu Başlat!
          </button>
        </div>
      </div>
    );
  }

  // Tebrikler ekranı - Oyun bitti
  if (gameOver) {
    return (
      <div className={BG_GRADIENT}>
        <div className="w-full max-w-2xl bg-white/90 backdrop-blur rounded-3xl shadow-xl shadow-violet-200/50 border-4 border-violet-200/60 p-12 text-center">
          <h1 className="text-5xl md:text-6xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-violet-600 to-rose-500 mb-4">
            Tebrikler! 🎉
          </h1>
          <p className="text-2xl text-violet-800 mb-6">
            Oyunu tamamladın!
          </p>
          <div className="inline-block bg-gradient-to-r from-violet-200 to-rose-200 rounded-2xl px-8 py-4 mb-8">
            <p className="text-4xl font-bold text-violet-900">
              Toplam Skor: {totalScore} Puan
            </p>
          </div>
          <p className="text-violet-700 text-lg mb-8">
            Harika iş çıkardın! Güvenli ve güvensiz durumları çok iyi öğrendin. 👏
          </p>
          <button
            onClick={handlePlayAgain}
            className="px-8 py-4 rounded-2xl bg-gradient-to-r from-violet-500 to-rose-500 text-white font-bold text-xl hover:scale-105 active:scale-95 transition-all shadow-lg"
          >
            🔄 Yeniden Oyna
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={BG_GRADIENT}>
      {/* Soru sayacı */}
      <div className="absolute top-6 right-6 bg-white/80 rounded-full px-4 py-2 shadow-lg border-2 border-violet-200">
        <span className="font-bold text-violet-800">
          Soru {questionCount + 1} / {TOTAL_QUESTIONS}
        </span>
      </div>

      {/* Başlık */}
      <div className="text-center mb-8">
        <h1 className="text-4xl md:text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-violet-600 to-rose-500 drop-shadow-lg">
          Güven Oyunu
        </h1>
        <p className="text-lg text-violet-800/80 mt-2">Sınır Çizici Oyunu</p>
      </div>

      {/* Ana kart */}
      <div className="w-full max-w-2xl bg-white/90 backdrop-blur rounded-3xl shadow-xl shadow-violet-200/50 border-4 border-violet-200/60 p-8 md:p-12">
        {!sessionId ? (
          <div className="flex flex-col items-center justify-center py-16">
            <div className="w-16 h-16 border-4 border-violet-400 border-t-transparent rounded-full animate-spin mb-4" />
            <p className="text-violet-700 text-lg">Oyun hazırlanıyor...</p>
          </div>
        ) : loading ? (
          <div className="flex flex-col items-center justify-center py-16">
            <div className="w-16 h-16 border-4 border-violet-400 border-t-transparent rounded-full animate-spin mb-4" />
            <p className="text-violet-700 text-lg">Senaryo yükleniyor...</p>
          </div>
        ) : scenario ? (
          <>
            {/* Senaryo metni */}
            <div className="text-center mb-10">
              <p className="text-2xl md:text-3xl font-semibold text-violet-900 leading-relaxed">
                &ldquo;{scenario.text}&rdquo;
              </p>
              <p className="text-violet-600 mt-4 text-lg">
                Bu senaryo güvenli mi, güvensiz mi?
              </p>
            </div>

            {/* Doğru cevap: Konfeti + +10 Puan */}
            {feedback === "correct" && (
              <div className="mb-6 text-center py-6 rounded-2xl bg-gradient-to-r from-emerald-400 to-emerald-500 text-white font-bold text-2xl animate-bounce shadow-lg">
                🎉 Doğru! Harikasın! <span className="block mt-2 text-3xl">+10 Puan</span>
              </div>
            )}

            {/* Yanlış cevap: Öğrenme Zamanı - neden yanlış, doğru cevap ve açıklama */}
            {feedback === "wrong" && (
              <div className="mb-6">
                <div className="p-6 rounded-2xl bg-gradient-to-br from-sky-100 to-indigo-100 border-4 border-sky-200/80 shadow-lg">
                  <div className="flex items-start gap-4 mb-4">
                    <span className="text-4xl">💡</span>
                    <div className="text-left flex-1">
                      <p className="font-bold text-sky-900 text-lg mb-3">Öğrenme Zamanı!</p>
                      <p className="text-slate-600 text-sm mb-2">
                        Doğru cevap: <strong className="text-emerald-700">{scenario?.is_safe ? "Güvenli" : "Güvensiz"}</strong>
                      </p>
                      <p className="text-slate-700 text-base leading-relaxed py-2">
                        {explanation ?? ""}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={handleContinue}
                    className="w-full py-4 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-500 text-white font-bold text-lg hover:scale-[1.02] active:scale-[0.98] transition-all shadow-lg mt-4"
                  >
                    Devam Et →
                  </button>
                </div>
              </div>
            )}

            {/* Butonlar */}
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <button
                onClick={() => handleChoice("safe")}
                disabled={!!feedback}
                className="flex-1 py-6 px-8 rounded-2xl bg-gradient-to-b from-emerald-400 to-emerald-600 text-white font-bold text-xl shadow-lg shadow-emerald-300/50 hover:scale-105 active:scale-95 transition-all disabled:opacity-60 disabled:hover:scale-100 border-4 border-emerald-300/50"
              >
                🛡️ Güvenli
              </button>
              <button
                onClick={() => handleChoice("unsafe")}
                disabled={!!feedback}
                className="flex-1 py-6 px-8 rounded-2xl bg-gradient-to-b from-rose-400 to-rose-600 text-white font-bold text-xl shadow-lg shadow-rose-300/50 hover:scale-105 active:scale-95 transition-all disabled:opacity-60 disabled:hover:scale-100 border-4 border-rose-300/50"
              >
                ⚠️ Güvensiz
              </button>
            </div>
          </>
        ) : (
          <div className="text-center py-12 text-violet-700">
            <p>Senaryo yüklenemedi. Lütfen backend&apos;in çalıştığından emin olun.</p>
          </div>
        )}
      </div>

      {/* Alt bilgi */}
      <p className="mt-8 text-violet-700/70 text-sm">
        Doğru cevaplar +10 puan kazandırır!
      </p>
    </div>
  );
}
