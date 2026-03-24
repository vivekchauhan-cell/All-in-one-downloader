const express = require('express');
const cors    = require('cors');
const { exec } = require('child_process');
const path    = require('path');
const fs      = require('fs');

const app  = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Serve the frontend
app.use(express.static(path.join(__dirname, '../public')));

// ── /api/info  → returns title, author, formats (no download yet) ──────────
app.get('/api/info', (req, res) => {
  const { url } = req.query;
  if (!url) return res.status(400).json({ error: 'url param required' });

  // yt-dlp --dump-json gives us all metadata
  const cmd = `yt-dlp --dump-json --no-playlist "${url}"`;

  exec(cmd, { timeout: 30000 }, (err, stdout, stderr) => {
    if (err) {
      console.error('yt-dlp error:', stderr);
      return res.status(500).json({ error: 'Could not fetch video info. Make sure the video is public.' });
    }

    try {
      const info = JSON.parse(stdout);

      // Build quality list from available formats
      const seenRes = new Set();
      const qualities = [];

      // Video formats
      const videoFmts = (info.formats || [])
        .filter(f => f.vcodec && f.vcodec !== 'none' && f.ext === 'mp4')
        .sort((a, b) => (b.height || 0) - (a.height || 0));

      videoFmts.forEach(f => {
        const label = f.height ? f.height + 'p' : f.format_note || f.format_id;
        if (seenRes.has(label)) return;
        seenRes.add(label);
        const sizeMB = f.filesize ? (f.filesize / 1024 / 1024).toFixed(1) + ' MB' : '~';
        qualities.push({
          label: label === '1080p' ? 'HD 1080p' : label === '720p' ? 'HD 720p' : label === '480p' ? 'SD 480p' : label === '360p' ? 'SD 360p' : label,
          format: 'MP4',
          size: sizeMB,
          formatId: f.format_id,
        });
      });

      // Audio-only
      qualities.push({ label: 'Audio Only', format: 'MP3', size: '~', formatId: 'bestaudio' });

      if (qualities.length === 0) {
        qualities.push({ label: 'Best Quality', format: 'MP4', size: '~', formatId: 'best' });
      }

      res.json({
        title:       info.title      || 'Video',
        author:      info.uploader   || info.channel || 'Unknown',
        duration:    formatDuration(info.duration),
        thumbnail:   info.thumbnail  || '',
        description: (info.description || '').slice(0, 100),
        platform:    info.extractor  || '',
        qualities,
      });
    } catch (e) {
      res.status(500).json({ error: 'Failed to parse video info.' });
    }
  });
});

// ── /api/download  → streams the actual video file ──────────────────────────
app.get('/api/download', (req, res) => {
  const { url, formatId, filename } = req.query;
  if (!url) return res.status(400).json({ error: 'url param required' });

  const fmt    = formatId || 'best';
  const isAudio = fmt === 'bestaudio';
  const ext    = isAudio ? 'mp3' : 'mp4';
  const safeName = (filename || 'video').replace(/[^a-zA-Z0-9_\-]/g, '_') + '.' + ext;

  res.setHeader('Content-Disposition', 'attachment; filename="' + safeName + '"');
  res.setHeader('Content-Type', isAudio ? 'audio/mpeg' : 'video/mp4');

  // Stream directly to response via stdout
  let ytdlpArgs = '--no-playlist -o -';
  if (isAudio) {
    ytdlpArgs += ' -x --audio-format mp3';
  } else {
    ytdlpArgs += ' -f "' + fmt + '+bestaudio/' + fmt + '/best" --merge-output-format mp4';
  }

  const cmd = `yt-dlp ${ytdlpArgs} "${url}"`;
  console.log('Downloading:', cmd);

  const child = exec(cmd, { maxBuffer: 500 * 1024 * 1024 });

  child.stdout.pipe(res);

  child.stderr.on('data', d => console.error('[yt-dlp]', d.toString()));

  child.on('error', err => {
    console.error('exec error:', err);
    if (!res.headersSent) res.status(500).end('Download failed');
  });

  req.on('close', () => child.kill());
});

function formatDuration(secs) {
  if (!secs) return '0:00';
  const m = Math.floor(secs / 60);
  const s = String(Math.floor(secs % 60)).padStart(2, '0');
  return m + ':' + s;
}

app.listen(PORT, () => {
  console.log('✅ QuickSave server running at http://localhost:' + PORT);
  console.log('   Make sure yt-dlp is installed: pip install yt-dlp');
});
