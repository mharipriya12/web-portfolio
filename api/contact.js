const {
  escapeHtml,
  checkContactRateLimit,
  getEmailConfig,
  sendEmailViaResend,
  parseJsonBody,
  sendJson,
} = require("./_lib/emailService");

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
      error: "Contact email service is not configured on the server yet.",
    });
  }

  const rate = checkContactRateLimit(req);
  if (!rate.allowed) {
    return sendJson(res, 429, {
      ok: false,
      error: "Too many messages sent recently. Please wait a few minutes and try again.",
    });
  }

  let body;
  try {
    body = await parseJsonBody(req);
  } catch (err) {
    return sendJson(res, 400, { ok: false, error: err.message });
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim() : "";
  const subject = typeof body.subject === "string" ? body.subject.trim() : "";
  const message = typeof body.message === "string" ? body.message.trim() : "";

  if (name.length < 2 || name.length > 100) {
    return sendJson(res, 400, { ok: false, error: "Please enter a valid name." });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 160) {
    return sendJson(res, 400, { ok: false, error: "Please enter a valid email address." });
  }
  if (subject.length < 3 || subject.length > 150) {
    return sendJson(res, 400, { ok: false, error: "Please enter a valid subject." });
  }
  if (message.length < 10 || message.length > 3000) {
    return sendJson(res, 400, {
      ok: false,
      error: "Message must be between 10 and 3000 characters.",
    });
  }

  const emailSubject = `[Portfolio Contact] ${subject}`;
  const text = [
    `New contact form submission from your portfolio:`,
    ``,
    `Name: ${name}`,
    `Email: ${email}`,
    `Subject: ${subject}`,
    ``,
    `Message:`,
    message,
  ].join("\n");

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; color: #0f1e36; background: #fcfbf8; padding: 24px; border-radius: 12px; border: 1px solid #e2daf3;">
      <h2 style="margin: 0 0 14px; color: #6f56a8;">New Portfolio Contact Message</h2>
      <p style="margin: 0 0 6px;"><strong>Name:</strong> ${escapeHtml(name)}</p>
      <p style="margin: 0 0 6px;"><strong>Email:</strong> ${escapeHtml(email)}</p>
      <p style="margin: 0 0 16px;"><strong>Subject:</strong> ${escapeHtml(subject)}</p>
      <div style="background: #ffffff; padding: 16px; border-radius: 8px; border: 1px solid #e2daf3; white-space: pre-wrap;">${escapeHtml(message)}</div>
    </div>
  `;

  try {
    const result = await sendEmailViaResend({
      subject: emailSubject,
      html,
      text,
      replyTo: email,
    });
    return sendJson(res, 200, { ok: true, id: result.id || null });
  } catch (err) {
    return sendJson(res, 502, {
      ok: false,
      error: "Email service could not deliver the message. Please try again later.",
    });
  }
};
