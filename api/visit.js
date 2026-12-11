const {
  escapeHtml,
  checkVisitRateLimit,
  getEmailConfig,
  sendEmailViaResend,
  parseJsonBody,
  sendJson,
} = require("./_lib/emailService");

function sanitizeShortText(value, fallback = "Not available", maxLen = 160) {
  if (typeof value !== "string") return fallback;
  const cleaned = value.replace(/[\r\n\t]+/g, " ").trim().slice(0, maxLen);
  return cleaned || fallback;
}

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return sendJson(res, 405, { ok: false, error: "Method not allowed" });
  }

  const config = getEmailConfig();
  if (!config.configured) {
    return sendJson(res, 503, {
      ok: false,
      configured: false,
      error: "Visitor email notifications are not configured yet.",
    });
  }

  const rate = checkVisitRateLimit(req);
  if (!rate.allowed) {
    return sendJson(res, 200, {
      ok: true,
      skipped: true,
      reason: rate.reason,
    });
  }

  let body;
  try {
    body = await parseJsonBody(req);
  } catch (err) {
    return sendJson(res, 400, { ok: false, error: err.message });
  }

  const page = sanitizeShortText(body.page, "/", 120);
  const referrer = sanitizeShortText(body.referrer, "Direct / Not provided", 220);
  const browser = sanitizeShortText(body.browser, "Unknown Browser", 40);
  const device = sanitizeShortText(body.device, "Unknown Device", 40);

  const visitDate = body.visitedAt ? new Date(body.visitedAt) : new Date();
  const safeDate = Number.isNaN(visitDate.getTime()) ? new Date() : visitDate;
  const formattedIST = safeDate.toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    dateStyle: "medium",
    timeStyle: "medium",
  });
  const formattedUTC = safeDate.toISOString();

  const subject = `Portfolio Visitor Notification (${device} · ${browser})`;
  const text = [
    "Website Visitor Event",
    "---------------------",
    `Event: Website visitor opened your portfolio`,
    `Date & Time (IST): ${formattedIST}`,
    `Date & Time (UTC): ${formattedUTC}`,
    `Page Visited: ${page}`,
    `Referring Website: ${referrer}`,
    `Browser & Device: ${browser} / ${device}`,
  ].join("\n");

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 560px; color: #0f1e36; background: #fcfbf8; padding: 24px; border-radius: 12px; border: 1px solid #e2daf3;">
      <h2 style="margin: 0 0 12px; color: #6f56a8;">New Portfolio Website Visit</h2>
      <p style="margin: 0 0 16px; color: #46556e;">Someone opened your personal resume portfolio website.</p>
      <table style="width: 100%; border-collapse: collapse; background: #ffffff; border-radius: 8px; overflow: hidden;">
        <tr><td style="padding: 10px 12px; font-weight: 600; border-bottom: 1px solid #f0edf7;">Event</td><td style="padding: 10px 12px; border-bottom: 1px solid #f0edf7;">Website visitor</td></tr>
        <tr><td style="padding: 10px 12px; font-weight: 600; border-bottom: 1px solid #f0edf7;">Date &amp; Time (IST)</td><td style="padding: 10px 12px; border-bottom: 1px solid #f0edf7;">${escapeHtml(formattedIST)}</td></tr>
        <tr><td style="padding: 10px 12px; font-weight: 600; border-bottom: 1px solid #f0edf7;">Date &amp; Time (UTC)</td><td style="padding: 10px 12px; border-bottom: 1px solid #f0edf7;">${escapeHtml(formattedUTC)}</td></tr>
        <tr><td style="padding: 10px 12px; font-weight: 600; border-bottom: 1px solid #f0edf7;">Page Visited</td><td style="padding: 10px 12px; border-bottom: 1px solid #f0edf7;">${escapeHtml(page)}</td></tr>
        <tr><td style="padding: 10px 12px; font-weight: 600; border-bottom: 1px solid #f0edf7;">Referring Website</td><td style="padding: 10px 12px; border-bottom: 1px solid #f0edf7;">${escapeHtml(referrer)}</td></tr>
        <tr><td style="padding: 10px 12px; font-weight: 600;">Browser &amp; Device</td><td style="padding: 10px 12px;">${escapeHtml(browser)} / ${escapeHtml(device)}</td></tr>
      </table>
    </div>
  `;

  try {
    const result = await sendEmailViaResend({ subject, html, text });
    return sendJson(res, 200, { ok: true, id: result.id || null });
  } catch (err) {
    return sendJson(res, 502, {
      ok: false,
      error: "Failed to deliver visitor notification email.",
    });
  }
};
