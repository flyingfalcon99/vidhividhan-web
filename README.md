# Vidhividhan 2.0 (`vidhividhan-web`)

Modern Next.js App Router portal for **vidhividhan.com** — online Vedic rituals, astrology & Vastu consultations, and pooja samagri e-commerce.

Built on **Architecture Option A** (Next.js 15 + React 19 + Tailwind CSS v4 + PostgreSQL/Drizzle + Redis + Better Auth + Resend + Cloudflare R2) with all **4 Day-1 Guardrails** in place for a low-effort evolution to **Option E (Hybrid A + B with Payload CMS 3.0)**.

---

## Quick Start (Local Development with Neon + Upstash)

### 1. Install Dependencies
```bash
pnpm install
```

### 2. Configure `.env.local`
Copy `.env.example` to `.env.local` and fill in your free-tier keys:
```bash
cp .env.example .env.local
```

| Variable | Where to get it |
| :--- | :--- |
| `DATABASE_URL` | **Neon** (`neon.tech`) → Project → Connection String (`?sslmode=require`) |
| `UPSTASH_REDIS_REST_URL` & `TOKEN` | **Upstash** (`upstash.com`) → Create Redis DB → REST API tab |
| `BETTER_AUTH_SECRET` | Generate locally: `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"` |
| `RESEND_API_KEY` | **Resend** (`resend.com`) → API Keys (use `EMAIL_FROM="Vidhividhan <onboarding@resend.dev>"` in dev) |
| `GOOGLE_CLIENT_ID` & `SECRET` | **Google Cloud Console** → APIs & Services → Credentials → OAuth 2.0 Web Client. Authorized redirect URI: `http://localhost:3000/api/auth/callback/google` |
| `R2_*` | **Cloudflare** → R2 Object Storage → Create bucket `vidhividhan-media` → Manage R2 API Tokens |

### 3. Push the `commerce` Schema to Neon PostgreSQL
```bash
pnpm db:push
```

### 4. Verify & Run Locally
```bash
pnpm typecheck
pnpm test
pnpm dev
```

Visit:
- Storefront: `http://localhost:3000`
- System Health (DB + Redis): `http://localhost:3000/api/health`
- Sign In (Email OTP / Password / Google): `http://localhost:3000/login`
- Devotee Account Portal: `http://localhost:3000/account`
- Admin Ops Portal (requires `admin`, `manager`, `pandit`, or `astrologer` role): `http://localhost:3000/admin`

> **Promoting your first Admin user in Neon SQL Editor:**
> ```sql
> UPDATE commerce."user" SET role = 'admin' WHERE email = 'your-email@example.com';
> ```

---

## Deploying Staging to Vercel
1. Push this repo to a private GitHub repository (`vidhividhan-web`) with `main` and `staging` branches.
2. Import the repository in **Vercel** and add the `.env.local` keys (setting `NEXT_PUBLIC_APP_URL` and `BETTER_AUTH_URL` to your Vercel staging URL, and adding `{STAGING_URL}/api/auth/callback/google` to Google Cloud OAuth redirect URIs).
3. Every pull request automatically runs GitHub Actions CI (`typecheck`, `lint`, `test`, `build`) and generates a Vercel Preview URL.
