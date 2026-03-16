/**
 * Ses efektleri yöneticisi
 * Tarayıcı politikaları: Sesler yalnızca kullanıcı etkileşiminden sonra çalınabilir
 */

type SoundType = "tick" | "success" | "wrong";

// Önceden yüklenmiş ses nesneleri
const audioCache: Record<SoundType, HTMLAudioElement | null> = {
  tick: null,
  success: null,
  wrong: null,
};

// Ses yolları - proje içi /public/sounds (Mixkit 403 verdiği için local kullanılıyor)
const SOUND_PATHS: Record<SoundType, string> = {
  tick: "/sounds/tick.wav",
  success: "/sounds/success.wav",
  wrong: "/sounds/wrong.wav",
};

// Web Audio API fallback - dosya yüklenemezse kullanılır
function createFallbackSound(type: SoundType): void {
  if (typeof window === "undefined") return;
  try {
    const ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    if (type === "tick") {
      osc.frequency.value = 1200;
      osc.type = "sine";
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.05);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.05);
    } else if (type === "success") {
      osc.frequency.setValueAtTime(1400, ctx.currentTime);
      osc.frequency.linearRampToValueAtTime(1800, ctx.currentTime + 0.1);
      osc.type = "sine";
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.12);
    } else {
      // wrong - yumuşak uyarı
      osc.frequency.value = 500;
      osc.type = "sine";
      gain.gain.setValueAtTime(0.1, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.08);
    }
  } catch {
    /* sessizce geç */
  }
}

/**
 * Ses çal - tarayıcı politikası gereği kullanıcı etkileşiminden sonra çağrılmalı
 * Local dosya 404/403 verirse Web Audio API fallback kullanılır
 */
function playSound(type: SoundType): void {
  if (typeof window === "undefined") return;

  let audio = audioCache[type];
  if (!audio) {
    audio = new Audio(SOUND_PATHS[type]);
    audio.preload = "auto";
    audio.load();
    audioCache[type] = audio;
  }

  audio.currentTime = 0;
  const playPromise = audio.play();
  if (playPromise !== undefined) {
    playPromise.catch(() => {
      createFallbackSound(type);
    });
  }
}

/**
 * Sesleri önceden yükle - sayfa yüklendiğinde çağrılabilir
 * Not: Tarayıcılar genelde kullanıcı etkileşimine kadar ses decode etmeyebilir
 */
export function preloadSounds(): void {
  if (typeof window === "undefined") return;

  (Object.keys(SOUND_PATHS) as SoundType[]).forEach((type) => {
    if (!audioCache[type]) {
      const audio = new Audio(SOUND_PATHS[type]);
      audio.preload = "auto";
      audio.load();
      audioCache[type] = audio;
    }
  });
}

/**
 * Nötr tık - Oyunu Başlat, Yeniden Oyna butonları
 */
export function playTick(): void {
  playSound("tick");
}

/**
 * Başarı sesi - Doğru cevap (Güvenli/Güvensiz)
 */
export function playSuccess(): void {
  playSound("success");
}

/**
 * Yanlış/uyarı sesi - Yanlış cevap (çocuk dostu, korkutucu değil)
 */
export function playWrong(): void {
  playSound("wrong");
}
