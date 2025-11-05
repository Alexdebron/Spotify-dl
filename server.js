import express from 'express';
import axios from 'axios';
import dotenv from 'dotenv';

dotenv.config();
const app = express();
const PORT = process.env.PORT || 3000;

// ==============================
// 🔑 Spotify API Credentials
// ==============================
const client_id = 'f97b33bf590840f7ab31e7d372b1a1bf';
const client_secret = 'd700cceafc7c4de483b2ec3850f97a6a';

// ==============================
// 🎵 Get Access Token
// ==============================
async function getAccessToken() {
  try {
    const response = await axios.post(
      'https://accounts.spotify.com/api/token',
      'grant_type=client_credentials',
      {
        headers: {
          'Authorization': 'Basic ' + Buffer.from(`${client_id}:${client_secret}`).toString('base64'),
          'Content-Type': 'application/x-www-form-urlencoded'
        }
      }
    );
    return response.data.access_token;
  } catch (error) {
    console.error('Error getting token:', error.response?.data || error.message);
    return null;
  }
}

// ==============================
// 🔍 Spotify Search Function
// ==============================
async function spotifySearch(query, limit = 5, offset = 0, market = 'US') {
  const token = await getAccessToken();
  if (!token) return { status: false, message: 'Failed to get Spotify token' };

  try {
    const url = `https://api.spotify.com/v1/search?limit=${limit}&offset=${offset}&q=${encodeURIComponent(query)}&type=track&market=${market}`;
    const res = await axios.get(url, {
      headers: { Authorization: `Bearer ${token}` }
    });

    const items = res.data.tracks.items;
    if (!items.length) return { status: false, message: `${query} not found` };

    const songs = items.map(track => {
      const album = track.album;
      return {
        title: track.name,
        artist: album.artists[0].name,
        artist_url: album.artists[0].external_urls.spotify,
        release_date: album.release_date,
        popularity: track.popularity + '%',
        duration: convertDuration(track.duration_ms),
        image: album.images[0]?.url || '',
        preview: track.preview_url,
        spotify_url: track.external_urls.spotify
      };
    });

    return {
      status: true,
      creator: 'Chamod Nimsara',
      data: songs
    };
  } catch (error) {
    console.error('Spotify search error:', error.response?.data || error.message);
    return { status: false, error: error.message };
  }
}

// ==============================
// 🕒 Duration Formatter
// ==============================
function convertDuration(ms) {
  const min = Math.floor(ms / 60000);
  const sec = Math.floor((ms % 60000) / 1000);
  return `${min}:${sec < 10 ? '0' : ''}${sec}`;
}

// ==============================
// 🌐 Express API Route
// ==============================
app.get('/spotify', async (req, res) => {
  const query = req.query.query;
  if (!query) return res.json({ status: false, message: 'Missing ?query=' });

  const result = await spotifySearch(query);
  res.json(result);
});

// ==============================
// 🚀 Start Server
// ==============================
app.listen(PORT, () => {
  console.log(`🎶 Spotify API running on http://localhost:${PORT}`);
});
