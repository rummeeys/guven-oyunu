#!/usr/bin/env node
/**
 * Ses efektleri oluşturucu - public/sounds klasörüne WAV dosyaları yazar
 * Çalıştırmak: node scripts/generate-sounds.js
 */

const fs = require("fs");
const path = require("path");

const SAMPLE_RATE = 44100;
const BITS_PER_SAMPLE = 16;

function createWavHeader(dataLength, sampleRate = SAMPLE_RATE, channels = 1) {
  const byteRate = sampleRate * channels * (BITS_PER_SAMPLE / 8);
  const blockAlign = channels * (BITS_PER_SAMPLE / 8);
  const header = Buffer.alloc(44);
  let offset = 0;

  header.write("RIFF", offset); offset += 4;
  header.writeUInt32LE(36 + dataLength, offset); offset += 4;
  header.write("WAVE", offset); offset += 4;
  header.write("fmt ", offset); offset += 4;
  header.writeUInt32LE(16, offset); offset += 4; // fmt chunk size
  header.writeUInt16LE(1, offset); offset += 2;   // PCM
  header.writeUInt16LE(channels, offset); offset += 2;
  header.writeUInt32LE(sampleRate, offset); offset += 4;
  header.writeUInt32LE(byteRate, offset); offset += 4;
  header.writeUInt16LE(blockAlign, offset); offset += 2;
  header.writeUInt16LE(BITS_PER_SAMPLE, offset); offset += 2;
  header.write("data", offset); offset += 4;
  header.writeUInt32LE(dataLength, offset);

  return header;
}

function floatTo16BitPCM(float32Array) {
  const buffer = Buffer.alloc(float32Array.length * 2);
  for (let i = 0; i < float32Array.length; i++) {
    const s = Math.max(-1, Math.min(1, float32Array[i]));
    buffer.writeInt16LE(s < 0 ? s * 0x8000 : s * 0x7FFF, i * 2);
  }
  return buffer;
}

// Nötr tık - hafif, kısa (Oyunu Başlat, Yeniden Oyna)
function createTickSound() {
  const duration = 0.05;
  const freq = 1200;
  const samples = Math.floor(SAMPLE_RATE * duration);
  const data = new Float32Array(samples);
  for (let i = 0; i < samples; i++) {
    const t = i / SAMPLE_RATE;
    const envelope = Math.exp(-t * 80); // Hızlı decay
    data[i] = Math.sin(2 * Math.PI * freq * t) * 0.15 * envelope;
  }
  return floatTo16BitPCM(data);
}

// Başarı - pozitif, hafif (Doğru cevap)
function createSuccessSound() {
  const duration = 0.12;
  const samples = Math.floor(SAMPLE_RATE * duration);
  const data = new Float32Array(samples);
  for (let i = 0; i < samples; i++) {
    const t = i / SAMPLE_RATE;
    const freq = 1400 + (t / duration) * 400; // Yukarı doğru melodi
    const envelope = Math.exp(-t * 25) * (1 - t / duration);
    data[i] = Math.sin(2 * Math.PI * freq * t) * 0.2 * envelope;
  }
  return floatTo16BitPCM(data);
}

// Yanlış - yumuşak uyarı, çocukları korkutmayan (Yanlış cevap)
function createWrongSound() {
  const duration = 0.1;
  const freq = 500;
  const samples = Math.floor(SAMPLE_RATE * duration);
  const data = new Float32Array(samples);
  for (let i = 0; i < samples; i++) {
    const t = i / SAMPLE_RATE;
    const envelope = Math.exp(-t * 40) * Math.sin(Math.PI * t / duration);
    data[i] = Math.sin(2 * Math.PI * freq * t) * 0.12 * envelope;
  }
  return floatTo16BitPCM(data);
}

const soundsDir = path.join(__dirname, "..", "public", "sounds");
if (!fs.existsSync(soundsDir)) {
  fs.mkdirSync(soundsDir, { recursive: true });
}

const tickData = createTickSound();
const successData = createSuccessSound();
const wrongData = createWrongSound();

fs.writeFileSync(
  path.join(soundsDir, "tick.wav"),
  Buffer.concat([
    createWavHeader(tickData.length),
    tickData,
  ])
);

fs.writeFileSync(
  path.join(soundsDir, "success.wav"),
  Buffer.concat([
    createWavHeader(successData.length),
    successData,
  ])
);

fs.writeFileSync(
  path.join(soundsDir, "wrong.wav"),
  Buffer.concat([
    createWavHeader(wrongData.length),
    wrongData,
  ])
);

console.log("Ses dosyaları oluşturuldu: public/sounds/tick.wav, success.wav, wrong.wav");
