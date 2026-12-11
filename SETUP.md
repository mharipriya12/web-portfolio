# Portfolio Setup & Deployment Guide

This portfolio runs as a static single-page site (`index.html`, `styles.css`, `script.js`, `profile.png`) paired with two zero-dependency Node.js serverless endpoints:

- `api/visit.js` — Sends a visitor alert email (timestamp, page path, referrer, browser/device category) once per browser session with server-side rate limiting.
- `api/contact.js` — Validates and sends Contact Form submissions to your email.

---

## 1. Add Your Original Resume PDF

Place your original two-page resume PDF in the project root folder (`c:\antigravity\`) named:

```text
resume.pdf
```

The **Download Resume** buttons on the hero section and inside the Resume Overview modal will automatically download `resume.pdf` as `Hari_Priya_Muthukrishnan_Resume.pdf`.

---

## 2. Configure Resend (Email Delivery Service)

1. Sign up or log in at [https://resend.com](https://resend.com).
2. Go to **API Keys** and create a new API key (`re_...`).
3. **Sender Address (`SENDER_EMAIL`)**:
   - For testing with your own Resend account email (`haripriya61912@gmail.com`), Resend provides `onboarding@resend.dev`.
   - For production delivery from any domain, verify your domain in Resend and set e.g. `Portfolio <notifications@yourdomain.com>`.
4. **Recipient Address (`RECIPIENT_EMAIL`)**:
   - Set to `haripriya61912@gmail.com`.

---

## 3. Run & Test Locally

1. Copy `.env.example` to `.env`:
   ```powershell
   Copy-Item .env.example .env
   ```
2. Fill in your real `RESEND_API_KEY`, `SENDER_EMAIL`, and `RECIPIENT_EMAIL` inside `.env` (never commit `.env` to Git!).
3. Start the local server (requires Node.js 18+):
   ```powershell
   node server.js
   ```
4. Open `http://localhost:3000` in your browser:
   - Opening the page triggers `POST /api/visit` once per session.
   - Submitting the Contact form triggers `POST /api/contact`.

---

## 4. Deploy to Vercel (Recommended Free Static + Serverless Hosting)

Vercel natively hosts static files and `api/*.js` serverless functions with zero extra build configuration:

1. Push your project folder to GitHub (make sure `.env` is ignored via `.gitignore`).
2. Import the repository at [https://vercel.com](https://vercel.com).
3. In **Project Settings -> Environment Variables**, add:
   - `RESEND_API_KEY` = your Resend key
   - `SENDER_EMAIL` = your verified Resend sender address
   - `RECIPIENT_EMAIL` = `haripriya61912@gmail.com`
4. Deploy! Your portfolio will serve at `https://your-project.vercel.app` with live `/api/visit` and `/api/contact` endpoints.
