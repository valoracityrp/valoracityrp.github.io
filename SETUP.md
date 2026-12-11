# Valora City Roleplay website — setup guide

The site has three parts:

| Part | Where it runs | Folder |
|---|---|---|
| Website pages | GitHub Pages → `https://valoracityrp.github.io` | repo root |
| Backend (Discord login, chat, admin panel, images) | Cloudflare Worker `valora-api` + D1 database + KV storage | `api/` |
| Server link (status, player count, playtime) | Your FiveM server | `fivem/valora_web/` |

The backend deploys itself through GitHub Actions every time `api/` changes. You only set it up once.

---

## 1. GitHub
1. Create the GitHub organization (or account) **valoracityrp**.
2. Inside it, create a **public** repository named exactly **valoracityrp.github.io**.
3. After the files are pushed: repo **Settings → Pages → Build and deployment → Source: Deploy from a branch → `main` / root**.

## 2. Discord application (for "Continue with Discord")
1. Go to <https://discord.com/developers/applications> → **New Application** → name it *Valora City Roleplay*.
2. **OAuth2** page: copy the **Client ID** and press **Reset Secret** to get the **Client Secret**.
3. Under **Redirects**, add (after step 3 you'll know your workers.dev name):
   `https://valora-api.<your-subdomain>.workers.dev/auth/callback`
4. Your own Discord user ID (Discord → Settings → Advanced → Developer Mode on → right-click your name → *Copy User ID*). This makes you **Owner** on the site.

## 3. Cloudflare
Use the same Cloudflare account as the NODE site.
1. Note your **Account ID** (Workers & Pages overview, right side).
2. **My Profile → API Tokens → Create Token → "Edit Cloudflare Workers" template**, then **add one more permission: Account → D1 → Edit**. Create it and copy the token.
3. Your workers.dev subdomain is shown under **Workers & Pages → Subdomain**.

## 4. GitHub secrets
In the repo: **Settings → Secrets and variables → Actions → New repository secret**:

| Name | Value |
|---|---|
| `CLOUDFLARE_API_TOKEN` | token from step 3 |
| `CLOUDFLARE_ACCOUNT_ID` | account ID from step 3 |
| `DISCORD_CLIENT_ID` | from step 2 |
| `DISCORD_CLIENT_SECRET` | from step 2 |
| `OWNER_DISCORD_ID` | your Discord user ID |
| `SERVER_KEY` | any long random password (also goes in server.cfg) |

Then **Actions → Deploy backend → Run workflow**. It creates the database and image storage, loads the starter content and deploys `valora-api`.

## 5. Connect the website to the backend
Edit `assets/js/config.js` and set `API` to `https://valora-api.<your-subdomain>.workers.dev`.

## 6. FiveM server
1. Copy `fivem/valora_web` into your server's `resources` folder.
2. In `server.cfg`:
   ```
   set valora_api "https://valora-api.<your-subdomain>.workers.dev"
   set valora_key "<the same SERVER_KEY>"
   ensure valora_web
   ```
3. Within a minute the Home page shows **ONLINE** and the player count. Playtime for the leaderboard counts every minute a player is in.

## 7. First login
Open the site → **Sign in** → Continue with Discord. Because your ID is `OWNER_DISCORD_ID`, you become **Owner** and the **Admin** link appears. In **Admin → Site & server**, set the server IP/port and your Discord invite link. Give other staff their roles in **Admin → Users & moderation**.

---

### Free-tier notes
- Images are stored in Cloudflare KV (no card needed): about **1,000 uploads per day** and 1 GB total on the free plan. Images are shrunk in the browser before upload.
- D1 free: 5 million reads/day — plenty for a roleplay community.
- The live chat uses one Durable Object (free plan supported).
