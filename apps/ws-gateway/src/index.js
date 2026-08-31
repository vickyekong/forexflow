import { WebSocketServer } from "ws";
import Redis from "ioredis";
import jwt from "jsonwebtoken";
import "dotenv/config";

const PORT = process.env.WS_PORT || 4000;
const REDIS_URL = process.env.REDIS_URL || "redis://localhost:6379/0";
const JWT_SECRET = process.env.JWT_SECRET || "change-me";

const redis = new Redis(REDIS_URL);
const redisSub = new Redis(REDIS_URL);
const wss = new WebSocketServer({ port: PORT });

const clients = new Map();

function authenticate(token) {
  if (!token) return null;
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    return payload.sub;
  } catch {
    return null;
  }
}

wss.on("connection", (ws, req) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  const token = url.searchParams.get("token");
  const userId = authenticate(token);

  clients.set(ws, { userId, subscriptions: new Set(), mode: userId ? "full" : "market" });
  ws.send(JSON.stringify({
    type: "connected",
    userId: userId || null,
    mode: userId ? "full" : "market",
  }));

  if (userId) {
    // User-specific notifications delivered via psubscribe below
  }

  ws.on("message", (raw) => {
    try {
      const msg = JSON.parse(raw.toString());
      handleMessage(ws, msg);
    } catch {
      ws.send(JSON.stringify({ type: "error", message: "Invalid JSON" }));
    }
  });

  ws.on("close", () => {
    clients.delete(ws);
  });
});

function handleMessage(ws, msg) {
  const client = clients.get(ws);
  if (!client) return;

  switch (msg.type) {
    case "auth": {
      const userId = authenticate(msg.token);
      if (userId) {
        client.userId = userId;
        client.mode = "full";
        ws.send(JSON.stringify({ type: "authenticated", userId, mode: "full" }));
      } else {
        ws.send(JSON.stringify({ type: "error", message: "Invalid token" }));
      }
      break;
    }
    case "subscribe":
      if (msg.symbols) {
        msg.symbols.forEach((s) => client.subscriptions.add(s));
      }
      if (msg.pairs) {
        msg.pairs.forEach((p) => client.subscriptions.add(p));
      }
      ws.send(JSON.stringify({ type: "subscribed", symbols: [...client.subscriptions] }));
      break;
    case "unsubscribe":
      if (msg.symbols) {
        msg.symbols.forEach((s) => client.subscriptions.delete(s));
      }
      break;
    case "ping":
      ws.send(JSON.stringify({ type: "pong", ts: Date.now() }));
      break;
  }
}

redisSub.psubscribe("notifications:user:*", (err) => {
  if (err) console.error("Redis psubscribe error:", err);
});

redisSub.subscribe("market:ticks", "signals:new", "trades:update", (err) => {
  if (err) console.error("Redis subscribe error:", err);
});

redisSub.on("pmessage", (pattern, channel, message) => {
  if (!pattern.startsWith("notifications:user:")) return;
  const userId = channel.replace("notifications:user:", "");
  try {
    const data = JSON.parse(message);
    broadcastToUser(userId, "notification", data);
  } catch {
    /* ignore */
  }
});

redisSub.on("message", (channel, message) => {
  try {
    const data = JSON.parse(message);
    if (channel.startsWith("notifications:user:")) {
      const userId = channel.replace("notifications:user:", "");
      broadcastToUser(userId, "notification", data);
      return;
    }
    broadcast(channel, data);
  } catch {
    /* ignore malformed messages */
  }
});

function broadcastToUser(userId, type, data) {
  const payload = JSON.stringify({ type, data });
  for (const [ws, client] of clients) {
    if (ws.readyState !== ws.OPEN) continue;
    if (client.userId === userId) {
      ws.send(payload);
    }
  }
}

function broadcast(channel, data) {
  const typeMap = {
    "market:ticks": "tick",
    "signals:new": "signal",
    "trades:update": "trade",
  };

  const payload = JSON.stringify({ type: typeMap[channel] || channel, data });

  for (const [ws, client] of clients) {
    if (ws.readyState !== ws.OPEN) continue;
    if (channel === "market:ticks" && data.symbol) {
      if (client.subscriptions.size > 0 && !client.subscriptions.has(data.symbol)) continue;
    }
    ws.send(payload);
  }
}

console.log(`Trigga FX WebSocket Gateway running on ws://localhost:${PORT}`);
