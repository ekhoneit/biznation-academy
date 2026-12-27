# biznation-academy

Landing page, admin panel ar API: ekta Next.js app. Database Supabase (`academy` schema, Prisma client), cache Redis, chobi Cloudinary.

- Landing: `/`
- WhatsApp page: `/join` (form submit-er por-i khule)
- Admin: `/ekhone-admin`

## Prothombar setup (nijer computer-e)

```sh
npm install
npm run setup                    # database password din: table, .env ar admin account banay
npm run dev                      # http://localhost:3000
```

Admin panel-e login kore **নিরাপত্তা** theke 2FA chalu korun, tarpor **সেটিংস**-e WhatsApp link, Meta Pixel ID ar Conversions API token din.
Chobi upload-er jonno `.env`-e `CLOUDINARY_CLOUD_NAME` ar `CLOUDINARY_UPLOAD_PRESET` (Unsigned preset) lage.
Password vule gele: `npm run admin:reset`.

## Dokploy-te deploy

1. Dokploy -> project -> **Create Service -> Database -> Redis**. Deploy kore "Internal Connection URL" copy korun.
2. **Create Service -> Application**. Provider: GitHub, repo `biznation-academy`, branch `main`. Build Type: **Dockerfile**, path `Dockerfile`.
3. **Environment** tab-e nijer `.env`-er shob line paste korun, `REDIS_URL`-e step 1-er URL din. `TUNNEL_TOKEN` lagbe na.
4. **Domains**: `academy.biznationbd.com`, container port `3000`, HTTPS on, Let's Encrypt.
5. Cloudflare DNS: `academy` namer A record -> VPS IP. SSL/TLS mode **Full (strict)**.
6. **Deploy**.

VPS provider-er firewall-e 80/443 sudhu [Cloudflare IP](https://www.cloudflare.com/ips/)-r jonno khola rakhle keu Cloudflare eriye server-e ashte ba nokol `CF-Connecting-IP` diye login limit eriye jete parbe na. Oi server-e Cloudflare chara onno site thakle eta korben na.

## Docker Compose + Cloudflare Tunnel (Dokploy chara)

1. Code clone korun, ar nijer computer-er `.env` file `scp` diye VPS-er project folder-e nin. `chmod 600 .env` din.
2. Cloudflare Zero Trust -> Networks -> Tunnels -> notun tunnel. Token-ta `.env`-er `TUNNEL_TOKEN`-e boshan.
3. Tunnel-er public hostname: `academy.biznationbd.com` -> `http://app:3000`.
4. Chalan:

```sh
docker compose --profile tunnel up -d --build
```

Tunnel use korle VPS-e 80/443 port khola lage na. Notun code ashle `git pull` kore same command abar din.

Tunnel chara nginx/Caddy use korle VPS firewall-e 80/443 sudhu Cloudflare IP-r jonno khulben. Na hole keu `CF-Connecting-IP` header baniye login limit eriye jete parbe.

Cloudflare-e:
- SSL/TLS mode: **Full (strict)**, "Always Use HTTPS" on.
- Rocket Loader **off** (security policy bairer script block kore).
- "Cache Everything" rule diben na. CSS/JS/font emnitei cache hoy.

## Database bodlate hole

Table, RLS ar role `supabase/migrations`-e thake. Notun change: `npx supabase migration new <name>`, SQL likhun, `npx supabase db push`, tarpor `prisma/schema.prisma` miliye `npx prisma generate`. `prisma migrate` ba `prisma db push` chalaben na.

## Test

```sh
npm test
npm run typecheck
```
