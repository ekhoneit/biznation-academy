# biznation-academy

Landing page, admin panel ar API: ekta Next.js app. Database Supabase (`academy` schema, Prisma client), cache Redis, chobi Cloudinary.

- Landing: `/`
- WhatsApp page: `/join` (form submit-er por-i khule)
- Admin: `/ekhone-admin`

## Prothombar setup (nijer computer-e)

```sh
npm install
npx supabase login
npx supabase link --project-ref yddudtexftqcmsvdonqk
npx supabase db push --dry-run   # ki change hobe dekhun
npx supabase db push
npm run setup                    # .env ar admin account banay
npm run dev                      # http://localhost:3000
```

Admin panel-e login kore **নিরাপত্তা** theke 2FA chalu korun, tarpor **সেটিংস**-e WhatsApp link din.
Chobi upload-er jonno `.env`-e `CLOUDINARY_CLOUD_NAME` ar `CLOUDINARY_UPLOAD_PRESET` (Unsigned preset) lage.
Password vule gele: `npm run admin:reset`.

## VPS-e deploy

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
