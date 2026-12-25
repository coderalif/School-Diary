# Deployment & Pre-Launch QA Guide — School Diary

## 1. Hosting & Edge Protection
1. **Deploy `main` branch** on Vercel (`https://vercel.com/new`), Render, or Railway.
2. **Edge Bot Defense (Mandatory Manual Step):**
   - **Vercel:** Project → **Firewall / Security** → Enable **Attack Challenge Mode** to block automated scrapers before CDN/Function invocations accrue.
   - **Cloudflare (if custom domain):** Enable Orange-Cloud Proxy → **Security → Bots → Enable Bot Fight Mode**.
3. **MongoDB Atlas:**
   - Use an **M0+ Replica Set** URI (required for `withTransaction()`).
   - Restrict database user to `readWrite` on `school_diary` only and enable scheduled backups.

---

## 2. Environment Variables
Set all required variables in your host dashboard (never commit `.env*` files):
- `MONGODB_URI`, `SESSION_SECRET` (32+ chars), `PAYMENT_WEBHOOK_SECRET`
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` (for logo/attachment uploads)
- `AI_AGENTS_ENABLED=true`, `AI_PROVIDER=openrouter`, `OPENROUTER_API_KEY`, `OPENROUTER_MODEL=openrouter/free` (optional; app runs in deterministic fallback when disabled)

---

## 3. Seed Demo Data & Smoke Test
Run once against your target `MONGODB_URI`:
```bash
node --experimental-strip-types scripts/seed.ts
```
Verify on the live URL:
1. Log in as `teacher@dhakaideal.edu.bd` (`DemoPass#2026`) → Mark attendance, publish diary, run **Generate Daily Brief**.
2. Log in as `parent@dhakaideal.edu.bd` → View linked child's diary/attendance/results/fees and run **Plan My Week**.
3. Log in as `accountant@dhakaideal.edu.bd` → Approve a pending Cash/Bank-slip payment and verify `/teacher/marks` is blocked.
4. Log in as `admin@ctgport.edu.bd` → Confirm School 2 (`CPA-02`) sees zero records from School 1 (`DIMS-01`) despite identical `STU-001` / `rollNo: 1`.
