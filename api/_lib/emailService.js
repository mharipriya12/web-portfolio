const crypto = require("crypto");

// In-memory rate-limit stores (reset on cold start; works alongside frontend sessionStorage dedupe)
const visitRateStore = new Map();
const contactRateStore = new Map();
let globalVisitWindowStart = Date.now();
let globalVisitCount = 0;

const VISIT_COOLDOWN_MS = 10 * 60 * 1000; // 10 minutes per IP hash
const GLOBAL_VISIT_WINDOW_MS = 60 * 60 * 1000; // 1 hour
const GLOBAL_VISIT_MAX = 30;

const CONTACT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const CONTACT_MAX_PER_WINDOW = 5;

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getClientIpHash(req) {
  const forwarded = req.headers["x-forwarded-for"];
  const rawIp = Array.isArray(forwarded)
    ? forwarded[0]
    : typeof forwarded === "string"
    ? forwarded.split(",")[0].trim()
    : req.socket?.remoteAddress || "unknown";

  return crypto.createHash("sha256").update(rawIp).digest("hex").slice(0, 16);
}

function checkVisitRateLimit(req) {
  const now = Date.now();
  const ipHash = getClientIpHash(req);

  if (now - globalVisitWindowStart > GLOBAL_VISIT_WINDOW_MS) {
    globalVisitWindowStart = now;
    globalVisitCount = 0;
  }

  if (globalVisitCount >= GLOBAL_VISIT_MAX) {
    return { allowed: false, reason: "Global hourly visitor notification cap reached." };
  }

  const lastSeen = visitRateStore.get(ipHash);
  if (lastSeen && now - lastSeen < VISIT_COOLDOWN_MS) {
    return { allowed: false, reason: "Recent visit already notified for this session." };
  }

  // Prune stale entries occasionally
  if (visitRateStore.size > 500) {
    for (const [key, timestamp] of visitRateStore.entries()) {
      if (now - timestamp > VISIT_COOLDOWN_MS) {
        visitRateStore.delete(key);
      }
    }
  }

  visitRateStore.set(ipHash, now);
  globalVisitCount += 1;
  return { allowed: true };
}

function checkContactRateLimit(req) {
  const now = Date.now();
  const ipHash = getClientIpHash(req);
  const timestamps = (contactRateStore.get(ipHash) || []).filter(
    (ts) => now - ts < CONTACT_WINDOW_MS
  );

  if (timestamps.length >= CONTACT_MAX_PER_WINDOW) {
    return { allowed: false };
  }

  timestamps.push(now);
  contactRateStore.set(ipHash, timestamps);
  return { allowed: true };
}

function getEmailConfig() {
  const apiKey = (process.env.RESEND_API_KEY || "").trim();
  const sender = (process.env.SENDER_EMAIL || process.env.RESEND_FROM_EMAIL || "").trim();
  const recipient = (process.env.RECIPIENT_EMAIL || "haripriya61912@gmail.com").trim();

  return {
    apiKey,
    sender,
    recipient,
    configured: Boolean(apiKey && sender && recipient),
  };
}

async function sendEmailViaResend({ subject, html, text, replyTo }) {
  const config = getEmailConfig();
  if (!config.configured) {
    const err = new Error(
      "Email service is not configured. Set RESEND_API_KEY, SENDER_EMAIL, and RECIPIENT_EMAIL."
    );
    err.code = "NOT_CONFIGURED";
    throw err;
  }

  const body = {
    from: config.sender,
    to: [config.recipient],
    subject,
    html,
    text,
  };

  if (replyTo) {
    body.reply_to = replyTo;
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const err = new Error(data.message || `Resend API error (HTTP ${response.status})`);
    err.status = response.status;
    throw err;
  }

  return data;
}

async function parseJsonBody(req) {
  if (req.body && typeof req.body === "object") {
    return req.body;
  }

  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
      if (raw.length > 64 * 1024) {
        reject(new Error("Request body too large"));
      }
    });
    req.on("end", () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error("Invalid JSON payload"));
      }
    });
    req.on("error", reject);
  });
}

function sendJson(res, statusCode, payload) {
  res.statusCode = statusCode;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(payload));
}

module.exports = {
  escapeHtml,
  checkVisitRateLimit,
  checkContactRateLimit,
  getEmailConfig,
  sendEmailViaResend,
  parseJsonBody,
  sendJson,
};
