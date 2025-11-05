import express from "express";
import cors from "cors";
import axios from "axios";
import { shannz as cf } from "bycf";

const app = express();
app.use(cors());
app.use(express.json());

const CREATOR = "Chamod Nimsara";

class Spotify {
  async getAuth() {
    const token = await cf.turnstileMin(
      "https://spotidownloader.com/id",
      "0x4AAAAAAA8QAiFfE5GuBRRS"
    );

    const { data } = await axios.post(
      "https://api.spotidownloader.com/session",
      { token },
      {
        headers: {
          Origin: "https://spotidownloader.com",
          Referer: "https://spotidownloader.com/",
          "Content-Type": "application/json",
          Accept: "application/json, text/plain, */*",
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36",
        },
      }
    );

    return data?.token || data;
  }

  async download(url) {
    const auth = await this.getAuth();
    const location = await axios.get(
      `https://linkconvert.spotidownloader.com/?link=${url}`,
      {
        headers: {
          Origin: "https://spotidownloader.com",
          Referer: "https://spotidownloader.com/",
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36",
        },
      }
    );

    const urlLoc = location.data.location;
    const id = urlLoc.match(/track\/([a-zA-Z0-9]+)/)?.[1];
    if (!id) throw new Error("Failed to get track ID");

    const { data } = await axios.post(
      "https://api.spotidownloader.com/download",
      { id },
      {
        headers: {
          Authorization: `Bearer ${auth}`,
          Origin: "https://spotidownloader.com",
          Referer: "https://spotidownloader.com/",
          "Content-Type": "application/json",
          Accept: "application/json, text/plain, */*",
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36",
        },
      }
    );

    return data;
  }
}

app.get("/", (req, res) => {
  res.send(`<h3>🎧 Spotify Downloader API by ${CREATOR}</h3>
  <p>Use: /api/spotify?url=https://open.spotify.com/track/xxxxxx</p>`);
});

app.get("/api/spotify", async (req, res) => {
  const url = req.query.url;
  if (!url) {
    return res.status(400).json({
      success: false,
      message: "Missing 'url' parameter",
      creator: CREATOR,
    });
  }

  try {
    const spoti = new Spotify();
    const result = await spoti.download(url);

    res.json({
      success: true,
      creator: CREATOR,
      track: result?.metadata?.title || "Unknown",
      artist: result?.metadata?.artist || "Unknown",
      download: result?.audio || result,
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      creator: CREATOR,
      error: err.message,
    });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`✅ Spotify API running on port ${PORT}`));
