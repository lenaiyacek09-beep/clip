# 🎬 AutoClip - Video Clipper & Translator

Website otomatis untuk clip video YouTube & TikTok dengan fitur auto translate subtitle ke Bahasa Indonesia atau English.

![Next.js](https://img.shields.io/badge/Next.js-14-black)
![TailwindCSS](https://img.shields.io/badge/Tailwind-3.4-blue)
![License](https://img.shields.io/badge/License-MIT-green)

## ✨ Fitur

- 🎥 **Download & Clip** video dari YouTube dan TikTok
- ✂️ **2 Mode Clip:**
  - ⏱️ Durasi Tertentu — pilih waktu mulai & selesai
  - 🔥 Bagian Menarik (AI) — otomatis deteksi bagian paling seru
- 🌍 **Auto Translate** subtitle ke Indonesia atau English
- 📝 **Generate SRT** subtitle file
- 🎨 **UI Modern** dengan dark mode

## 🛠️ Tech Stack

- **Frontend:** Next.js 14, React 18, TailwindCSS
- **Backend:** Next.js API Routes
- **Video Processing:** yt-dlp, FFmpeg
- **Transcription:** AssemblyAI (free tier: $50 credit)
- **Translation:** LibreTranslate (free & open source) + MyMemory (fallback)

## 🚀 Quick Start

### 1. Clone Repository

```bash
git clone https://github.com/lenaiyacek09-beep/clip.git
cd clip
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Install System Dependencies

Untuk development lokal, kamu perlu install:

```bash
# macOS (Homebrew)
brew install yt-dlp ffmpeg

# Ubuntu/Debian
sudo apt install ffmpeg
pip install yt-dlp

# Windows (Chocolatey)
choco install yt-dlp ffmpeg
```

### 4. Setup API Keys (GRATIS!)

#### AssemblyAI (Transcription) — Free $50 credit

1. Daftar di [assemblyai.com/dashboard/signup](https://www.assemblyai.com/dashboard/signup)
2. Tidak perlu kartu kredit!
3. Copy API key dari dashboard

#### LibreTranslate (Translation) — 100% Gratis

**Opsi A: Public Instance (paling mudah)**
- Langsung pakai, tidak perlu daftar
- Rate limit: 200 request/menit

**Opsi B: Portal LibreTranslate (lebih stabil)**
1. Daftar di [portal.libretranslate.com](https://portal.libretranslate.com)
2. Gratis, dapatkan API key
3. Limit: 200 calls/menit, 2000 chars/call

**Opsi C: Self-host (unlimited)**
```bash
docker run -ti --rm -p 5000:5000 libretranslate/libretranslate
```

### 5. Setup Environment Variables

```bash
cp .env.example .env
```

Edit file `.env` dan masukkan API key:

```env
ASSEMBLYAI_API_KEY=your_key_here
LIBRETRANSLATE_URL=https://libretranslate.com
LIBRETRANSLATE_API_KEY=optional_key_here
```

### 6. Run Development Server

```bash
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000)

## 📦 Deploy ke Vercel

### Perhatian Penting ⚠️

Vercel serverless functions **tidak mendukung** `yt-dlp` dan `ffmpeg` secara native. Untuk production, kamu perlu:

**Opsi 1: Vercel + External API (Recommended)**
- Deploy frontend ke Vercel
- Gunakan VPS terpisah (DigitalOcean, Railway) untuk video processing API
- Atau gunakan service seperti [RapidAPI yt-dlp](https://rapidapi.com/) untuk download

**Opsi 2: Deploy Full ke VPS**
- Deploy seluruh app ke VPS yang support ffmpeg + yt-dlp
- Contoh: Railway, Render, DigitalOcean App Platform

**Opsi 3: Vercel dengan Workaround**
- Gunakan API pihak ketiga untuk download video
- Gunakan hosted ffmpeg service

### Deploy Frontend ke Vercel

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel

# Set environment variables di Vercel Dashboard
# Settings → Environment Variables → Tambahkan semua dari .env
```

## 📁 Struktur Project

```
clip/
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   └── process/
│   │   │       └── route.ts      # API endpoint utama
│   │   ├── globals.css            # Tailwind styles
│   │   ├── layout.tsx             # Root layout
│   │   └── page.tsx               # Halaman utama (UI)
│   └── lib/
│       ├── downloader.ts          # yt-dlp & ffmpeg wrapper
│       ├── transcriber.ts         # AssemblyAI integration
│       └── translator.ts          # LibreTranslate + fallback
├── .env.example                   # Template environment
├── next.config.js                 # Next.js config
├── package.json                   # Dependencies
├── tailwind.config.ts             # Tailwind config
└── tsconfig.json                  # TypeScript config
```

## 🔄 Alur Kerja

```
User Input URL → Download Video (yt-dlp)
                      ↓
              Extract Audio (ffmpeg)
                      ↓
         Transcribe Audio (AssemblyAI)
                      ↓
    ┌─── Mode: Durasi ───┐─── Mode: Highlight ───┐
    │ Clip sesuai input   │ AI pilih bagian seru  │
    └─────────────────────┴───────────────────────┘
                      ↓
          Translate Subtitle (LibreTranslate)
                      ↓
         Return: Video + SRT Subtitle
```

## 🆓 API Keys Gratis

| Service | Free Tier | Daftar |
|---------|-----------|--------|
| AssemblyAI | $50 credit (±100 jam audio) | [Daftar](https://www.assemblyai.com/dashboard/signup) |
| LibreTranslate | Unlimited (self-host) / 200 req/min (public) | [Portal](https://portal.libretranslate.com) |
| MyMemory | 5000 chars/hari (fallback otomatis) | Tidak perlu daftar |

## 📝 License

MIT License - Bebas digunakan dan dimodifikasi.

## 🤝 Contributing

Pull request welcome! Untuk perubahan besar, buka issue dulu untuk diskusi.
