import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import helmet from "helmet";
import cors from "cors";
import axios from "axios";
import dotenv from "dotenv";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Security Middlewares
  app.use(helmet({
    contentSecurityPolicy: {
      directives: {
        ...helmet.contentSecurityPolicy.getDefaultDirectives(),
        "img-src": ["'self'", "data:", "https://picsum.photos", "https://*.google.com", "https://*.run.app"],
        "connect-src": ["'self'", "https://api.deepseek.com", "https://*.google.com", "https://*.run.app", "wss://*.run.app"],
        "script-src": ["'self'", "'unsafe-inline'", "'unsafe-eval'"], // unsafe-eval is needed for some Vite/React features in dev
      },
    },
  }));
  app.use(cors());
  app.use(express.json({ limit: '1mb' })); // Limit payload size to prevent DoS

  // DeepSeek API Proxy
  app.post("/api/generate", async (req, res) => {
    const { type, language } = req.body;
    const DEEPSEEK_API_KEY = process.env.DEEPSEEK_API_KEY;

    if (!DEEPSEEK_API_KEY) {
      return res.status(500).json({ error: "DeepSeek API Key is missing" });
    }

    try {
      const prompt = `Generate a random useful ${type} in ${language} with its Arabic translation, an example sentence in ${language}, and the translation of that example sentence. If it's a noun, include the article (der/die/das). Return ONLY a JSON object with the following keys: original, translation, example, exampleTranslation.`;
      
      const response = await axios.post("https://api.deepseek.com/chat/completions", {
        model: "deepseek-chat",
        messages: [
          { role: "system", content: "You are a helpful language learning assistant. Always return JSON." },
          { role: "user", content: prompt }
        ],
        response_format: { type: 'json_object' }
      }, {
        headers: {
          "Authorization": `Bearer ${DEEPSEEK_API_KEY}`,
          "Content-Type": "application/json"
        }
      });

      const content = JSON.parse(response.data.choices[0].message.content);
      res.json(content);
    } catch (error: any) {
      console.error("DeepSeek API Error:", error.response?.data || error.message);
      res.status(500).json({ error: "Failed to generate content from DeepSeek" });
    }
  });

  app.post("/api/complete", async (req, res) => {
    const { original, language } = req.body;
    const DEEPSEEK_API_KEY = process.env.DEEPSEEK_API_KEY;

    if (!DEEPSEEK_API_KEY) {
      return res.status(500).json({ error: "DeepSeek API Key is missing" });
    }

    try {
      const prompt = `Complete the details for the following ${language} word/phrase: "${original}". Provide its Arabic translation, an example sentence in ${language}, and the translation of that example sentence. If it's a noun, ensure the original includes the article (der/die/das). Return ONLY a JSON object with the following keys: original, translation, example, exampleTranslation.`;
      
      const response = await axios.post("https://api.deepseek.com/chat/completions", {
        model: "deepseek-chat",
        messages: [
          { role: "system", content: "You are a helpful language learning assistant. Always return JSON." },
          { role: "user", content: prompt }
        ],
        response_format: { type: 'json_object' }
      }, {
        headers: {
          "Authorization": `Bearer ${DEEPSEEK_API_KEY}`,
          "Content-Type": "application/json"
        }
      });

      const content = JSON.parse(response.data.choices[0].message.content);
      res.json(content);
    } catch (error: any) {
      console.error("DeepSeek API Error:", error.response?.data || error.message);
      res.status(500).json({ error: "Failed to complete content from DeepSeek" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
