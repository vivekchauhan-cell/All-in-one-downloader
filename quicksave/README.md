# QuickSave – Video Downloader

A full-stack video downloader supporting Instagram, TikTok, YouTube, Facebook, Twitter/X and more.

---

## ⚡ Quick Start (Local)

### 1. Install dependencies

**Node.js backend:**
```bash
cd quicksave
npm install
```

**yt-dlp (the actual video fetcher):**
```bash
# Mac
brew install yt-dlp

# Windows
winget install yt-dlp

# Linux / any OS with pip
pip install yt-dlp

# Or download the binary directly:
# https://github.com/yt-dlp/yt-dlp/releases/latest
```

**ffmpeg (needed for merging video+audio):**
```bash
# Mac
brew install ffmpeg

# Windows
winget install ffmpeg

# Ubuntu/Debian
sudo apt install ffmpeg
```

### 2. Run the server
```bash
npm start
```

### 3. Open in browser
```
http://localhost:3000
```

Paste any Instagram, TikTok, YouTube, Facebook, or Twitter URL and click Download. It will:
1. Fetch real video metadata (title, thumbnail, available qualities)
2. Stream the actual video file directly to your browser as a download

---

## 🚀 Deploy to Render (Free, always-on)

1. Push this folder to a GitHub repo
2. Go to [render.com](https://render.com) → New → Web Service
3. Connect your GitHub repo
4. Settings:
   - **Build command:** `npm install && pip install yt-dlp`
   - **Start command:** `npm start`
   - **Environment:** Node
5. Deploy → get a live `https://yourapp.onrender.com` URL

---

## 🚀 Deploy to Railway (Free tier)

1. Go to [railway.app](https://railway.app)
2. New Project → Deploy from GitHub repo
3. Add environment variable: `PORT=3000`
4. Add a `Procfile`:
   ```
   web: npm start
   ```
5. In railway build settings, add: `pip install yt-dlp`

---

## Project Structure

```
quicksave/
├── server/
│   └── index.js        ← Node.js + Express backend
├── public/
│   └── index.html      ← Frontend (served by backend)
├── package.json
└── README.md
```

---

## API Endpoints

### `GET /api/info?url=<video_url>`
Returns video metadata and available quality options.

**Response:**
```json
{
  "title": "Video title",
  "author": "uploader_name",
  "duration": "3:45",
  "thumbnail": "https://...",
  "qualities": [
    { "label": "HD 1080p", "format": "MP4", "size": "85 MB", "formatId": "137" },
    { "label": "Audio Only", "format": "MP3", "size": "~", "formatId": "bestaudio" }
  ]
}
```

### `GET /api/download?url=<video_url>&formatId=<id>&filename=<name>`
Streams the video file directly to the browser as a download.

---

## Notes

- Only download videos you have the right to download
- Respect platform Terms of Service
- Private/login-required videos cannot be downloaded
