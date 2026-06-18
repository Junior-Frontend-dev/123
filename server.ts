import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { Pool } from "pg";

interface UserStats {
  icon: string;
  valoHours: number;
  ffHours: number;
  totalMatches: number;
  statusText: string;
}

interface State {
  gameToggles: {
    trong: boolean;
    lam: boolean;
    trongGame?: 'valorant' | 'freefire';
    lamGame?: 'valorant' | 'freefire';
    trongUpdatedAt?: string;
    lamUpdatedAt?: string;
  };
  messages: Array<{
    id: string;
    sender: 'trong' | 'lam' | 'system';
    text: string;
    timestamp: string;
    type: 'chat' | 'system';
    gameChoice?: 'valorant' | 'freefire';
  }>;
  stats: Record<'trong' | 'lam', UserStats>;
}

const DATA_PATH = path.join(process.cwd(), "data.json");

// Default initial state
let state: State = {
  gameToggles: {
    trong: false,
    lam: false,
    trongGame: "valorant",
    lamGame: "freefire",
  },
  messages: [],
  stats: {
    trong: {
      icon: "gamepad",
      valoHours: 48,
      ffHours: 35,
      totalMatches: 24,
      statusText: "Săn đầu người Valorant chuyên nghiệp 🎯",
    },
    lam: {
      icon: "crown",
      valoHours: 32,
      ffHours: 75,
      totalMatches: 29,
      statusText: "Vua gánh tạ bo rực lửa Free Fire 🔥",
    }
  }
};

const CONNECTION_STRING = "postgresql://neondb_owner:npg_wIt9HD1vncMb@ep-square-salad-ah0i21yx-pooler.c-3.us-east-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require";
let pool: Pool | null = null;
let usePostgreSql = false;

// Initialize PostgreSQL Pool
try {
  pool = new Pool({
    connectionString: CONNECTION_STRING,
    max: 5,
    idleTimeoutMillis: 10000,
    connectionTimeoutMillis: 5000,
  });
  usePostgreSql = true;
  console.log("PostgreSQL Pool initialized successfully");
} catch (err) {
  console.error("Failed to initialize PostgreSQL pool, falling back to local file state", err);
}

// Database Setup Tables
async function initDb() {
  if (!usePostgreSql || !pool) return;
  try {
    const client = await pool.connect();
    console.log("Direct connection to Neon DB verified");
    
    // Create settings table
    await client.query(`
      CREATE TABLE IF NOT EXISTS game_settings (
        key VARCHAR(50) PRIMARY KEY,
        value JSONB
      );
    `);

    // Create chat messages table
    await client.query(`
      CREATE TABLE IF NOT EXISTS game_messages (
        id VARCHAR(100) PRIMARY KEY,
        sender VARCHAR(50),
        text TEXT,
        timestamp VARCHAR(100),
        type VARCHAR(50),
        game_choice VARCHAR(50)
      );
    `);

    client.release();
    console.log("Database tables checked/created successfully");
    await loadStateFromDb();
  } catch (err) {
    console.error("Database connection was rejected by Neon. Falling back to local disk persistence.", err);
    usePostgreSql = false;
    loadLocalState();
  }
}

// Load state of the app
async function loadStateFromDb() {
  if (!usePostgreSql || !pool) {
    loadLocalState();
    return;
  }
  try {
    // 1. Load settings (toggles + user profiles)
    const settingsRes = await pool.query("SELECT * FROM game_settings");
    const settingsMap = new Map<string, any>();
    settingsRes.rows.forEach(row => {
      settingsMap.set(row.key, row.value);
    });

    if (settingsMap.has("game_toggles")) {
      state.gameToggles = settingsMap.get("game_toggles");
    } else {
      // First boot: populate Neon PostgreSQL with default state
      await pool.query(
        "INSERT INTO game_settings (key, value) VALUES ($1, $2) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value",
        ["game_toggles", JSON.stringify(state.gameToggles)]
      );
    }
    if (settingsMap.has("stats")) {
      state.stats = settingsMap.get("stats");
    } else {
      // First boot: populate Neon PostgreSQL with default state
      await pool.query(
        "INSERT INTO game_settings (key, value) VALUES ($1, $2) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value",
        ["stats", JSON.stringify(state.stats)]
      );
    }

    // 2. Load last 100 messages
    const messagesRes = await pool.query(
      "SELECT * FROM game_messages ORDER BY timestamp ASC"
    );
    if (messagesRes.rows.length > 0) {
      state.messages = messagesRes.rows.map(row => ({
        id: row.id,
        sender: row.sender as 'trong' | 'lam' | 'system',
        text: row.text,
        timestamp: row.timestamp,
        type: row.type as 'chat' | 'system',
        gameChoice: row.game_choice as 'valorant' | 'freefire' | undefined
      }));
    } else {
      state.messages = [];
    }

    console.log("State synchronized from Neon PostgreSQL successfully.");
  } catch (err) {
    console.error("Error loading state from PostgreSQL, using local JSON fallback:", err);
    loadLocalState();
  }
}

// Save state back to PostgreSQL or Local fallback
async function saveTogglesAndStats() {
  if (usePostgreSql && pool) {
    try {
      await pool.query(
        "INSERT INTO game_settings (key, value) VALUES ($1, $2) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value",
        ["game_toggles", JSON.stringify(state.gameToggles)]
      );
      await pool.query(
        "INSERT INTO game_settings (key, value) VALUES ($1, $2) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value",
        ["stats", JSON.stringify(state.stats)]
      );
    } catch (err) {
      console.error("Failed to commit settings to PostgreSQL", err);
    }
  }
  saveLocalState();
}

// Add message to PostgreSQL or Local fallback
async function saveMessageRecord(msg: any) {
  if (usePostgreSql && pool) {
    try {
      await pool.query(
        "INSERT INTO game_messages (id, sender, text, timestamp, type, game_choice) VALUES ($1, $2, $3, $4, $5, $6)",
        [msg.id, msg.sender, msg.text, msg.timestamp, msg.type, msg.gameChoice || null]
      );
    } catch (err) {
      console.error("Failed to write message to PostgreSQL", err);
    }
  }
  saveLocalState();
}

// Local Fallback Files logic
function loadLocalState() {
  try {
    if (fs.existsSync(DATA_PATH)) {
      const data = fs.readFileSync(DATA_PATH, "utf-8");
      const loaded = JSON.parse(data);
      if (loaded.gameToggles) state.gameToggles = loaded.gameToggles;
      if (loaded.messages) state.messages = loaded.messages;
      if (loaded.stats) state.stats = loaded.stats;
    }
  } catch (err) {
    console.error("Local load failed:", err);
  }
}

function saveLocalState() {
  try {
    fs.writeFileSync(DATA_PATH, JSON.stringify(state, null, 2), "utf-8");
  } catch (err) {
    console.error("Local save failed:", err);
  }
}

// SSE Subscribers list
let clients: Array<{ id: number; res: express.Response }> = [];

function broadcastState() {
  const dataString = JSON.stringify(state);
  clients.forEach((client) => {
    client.res.write(`data: ${dataString}\n\n`);
  });
}

async function startServer() {
  // Try Postgres Setup on Boot
  await initDb();

  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json());

  // API: Get current state
  app.get("/api/state", (req, res) => {
    res.json(state);
  });

  // API: SSE Stream for real-time updates
  app.get("/api/stream", (req, res) => {
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders();

    // Send initial state immediately
    res.write(`data: ${JSON.stringify(state)}\n\n`);

    const clientId = Date.now() + Math.random();
    const newClient = { id: clientId, res };
    clients.push(newClient);

    req.on("close", () => {
      clients = clients.filter((c) => c.id !== clientId);
    });
  });

  // API: Toggle Game Status with specific game choice (Valorant or Free Fire)
  app.post("/api/toggle", async (req, res) => {
    const { sender, value, gameChoice } = req.body;

    if (sender !== "trong" && sender !== "lam") {
      res.status(400).json({ error: "Sender must be 'trong' or 'lam'" });
      return;
    }

    const val = !!value;
    const chosenGame: 'valorant' | 'freefire' = (gameChoice === "valorant" || gameChoice === "freefire") ? gameChoice : "valorant";
    const senderName = sender === "trong" ? "Trọng" : "Lâm";
    const timestamp = new Date().toISOString();

    state.gameToggles[sender] = val;
    state.gameToggles[`${sender}Game` as 'trongGame' | 'lamGame'] = chosenGame;
    state.gameToggles[`${sender}UpdatedAt` as 'trongUpdatedAt' | 'lamUpdatedAt'] = timestamp;

    const gameName = chosenGame === "valorant" ? "VALORANT 🔫" : "FREE FIRE 🔥";

    // Create automatic system message
    const actionText = val 
      ? `🎮 ${senderName} đã BẬT trạng thái hẹn chơi một trận ${gameName} cực nảy lửa!` 
      : `😴 ${senderName} đã tắt rủ chơi ${gameName}. Hẹn chiến hữu khi khác nhé!`;

    const sysMsg = {
      id: `system-${Date.now()}-${Math.random()}`,
      sender: "system" as const,
      text: actionText,
      timestamp,
      type: "system" as const,
      gameChoice: chosenGame,
    };

    state.messages.push(sysMsg);

    // Dynamic stats update: increment total matcher session count when both agree
    if (state.gameToggles.trong && state.gameToggles.lam) {
      state.stats.trong.totalMatches += 1;
      state.stats.lam.totalMatches += 1;
      
      const sessionMsg = {
        id: `system-${Date.now()}-match`,
        sender: "system" as const,
        text: "⚡ TIN VUI: Cả Trọng & Lâm đều đang sẵn sàng! Tạo phòng quẩy game ngay thôi! 🎉🕹️",
        timestamp,
        type: "system" as const,
      };
      state.messages.push(sessionMsg);
      await saveMessageRecord(sessionMsg);
    }

    await saveMessageRecord(sysMsg);
    await saveTogglesAndStats();
    broadcastState();

    res.json({ success: true, state });
  });

  // API: Increment/Adjust Play Stats Hours
  app.post("/api/stats/increment", async (req, res) => {
    const { user, game, hours } = req.body;
    if (user !== "trong" && user !== "lam") {
      res.status(400).json({ error: "User must be 'trong' or 'lam'" });
      return;
    }

    const incHours = parseInt(hours) || 1;
    const userProfile = state.stats[user];

    if (game === "valorant") {
      userProfile.valoHours += incHours;
    } else if (game === "freefire") {
      userProfile.ffHours += incHours;
    } else {
      res.status(400).json({ error: "Invalid game" });
      return;
    }

    const sysMsg = {
      id: `system-${Date.now()}-${Math.random()}`,
      sender: "system" as const,
      text: `📈 ${user === 'trong' ? 'Trọng' : 'Lâm'} vừa cập nhật kỹ năng: +${incHours} giờ chơi ${game === 'valorant' ? 'Valorant 🔫' : 'Free Fire 🔥'}!`,
      timestamp: new Date().toISOString(),
      type: "system" as const,
    };
    state.messages.push(sysMsg);

    await saveMessageRecord(sysMsg);
    await saveTogglesAndStats();
    broadcastState();

    res.json({ success: true, state });
  });

  // API: Update Profile Icon or Bio description
  app.post("/api/profile/update", async (req, res) => {
    const { user, icon, statusText } = req.body;
    if (user !== "trong" && user !== "lam") {
      res.status(400).json({ error: "User must be 'trong' or 'lam'" });
      return;
    }

    if (icon) {
      state.stats[user].icon = icon;
    }
    if (statusText !== undefined) {
      state.stats[user].statusText = statusText;
    }

    await saveTogglesAndStats();
    broadcastState();

    res.json({ success: true, state });
  });

  // API: Send Chat Message
  app.post("/api/message", async (req, res) => {
    const { sender, text } = req.body;

    if (sender !== "trong" && sender !== "lam") {
      res.status(400).json({ error: "Sender must be 'trong' or 'lam'" });
      return;
    }

    if (!text || typeof text !== "string" || text.trim() === "") {
      res.status(400).json({ error: "Message text cannot be empty" });
      return;
    }

    const timestamp = new Date().toISOString();
    const newMessage = {
      id: `msg-${Date.now()}-${Math.random()}`,
      sender: sender as 'trong' | 'lam',
      text: text.trim(),
      timestamp,
      type: "chat" as const,
    };

    state.messages.push(newMessage);

    // Limit in-memory chat messages if it gets too bloated
    if (state.messages.length > 200) {
      state.messages = state.messages.slice(-150);
    }

    await saveMessageRecord(newMessage);
    broadcastState();

    res.json({ success: true, message: newMessage, state });
  });

  // API: Clear ONLY Messages History (Keep stats & toggles untouched)
  app.post("/api/messages/clear", async (req, res) => {
    state.messages = [];

    const sysMsg = {
      id: `system-${Date.now()}`,
      sender: "system" as const,
      text: "🗑️ Khung chat đã được dọn dẹp sạch sẽ để bắt đầu ngày chơi mới!",
      timestamp: new Date().toISOString(),
      type: "system" as const,
    };
    state.messages.push(sysMsg);

    if (usePostgreSql && pool) {
      try {
        await pool.query("DELETE FROM game_messages");
      } catch (err) {
        console.error("DB clean messages failed", err);
      }
    }

    await saveMessageRecord(sysMsg);
    broadcastState();

    res.json({ success: true, state });
  });

  // API: Clear Messages History
  app.post("/api/clear", async (req, res) => {
    state.messages = [];
    state.gameToggles = { trong: false, lam: false, trongGame: 'valorant', lamGame: 'freefire' };

    const sysMsg = {
      id: `system-${Date.now()}`,
      sender: "system" as const,
      text: "🔄 Cuộc trò chuyện và trạng thái hẹn game đã được làm mới sạch sẽ.",
      timestamp: new Date().toISOString(),
      type: "system" as const,
    };
    state.messages.push(sysMsg);

    if (usePostgreSql && pool) {
      try {
        await pool.query("DELETE FROM game_messages");
        await pool.query("DELETE FROM game_settings");
      } catch (err) {
        console.error("DB clean failed", err);
      }
    }

    await saveMessageRecord(sysMsg);
    await saveTogglesAndStats();
    broadcastState();

    res.json({ success: true, state });
  });

  // Serve static assets & route UI
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server fully running on http://localhost:${PORT}`);
  });
}

startServer();
