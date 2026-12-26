// npm run setup        -> database table, .env ar admin account
// npm run admin:reset  -> sudhu admin email/password bodlay
import { spawnSync } from "node:child_process";
import { randomBytes, randomUUID } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline";
import { Writable } from "node:stream";
import { hashPassword } from "better-auth/crypto";
import { fileURLToPath } from "node:url";
import pg from "pg";
import { SUPABASE_CA } from "../lib/supabase-ca.mjs";

const REF = "yddudtexftqcmsvdonqk";
const HOST = "aws-0-eu-west-1.pooler.supabase.com:5432";
const FILE = process.env.SETUP_ENV_FILE ?? ".env";
const adminOnly = process.argv.includes("--admin-only");

let hidden = false;
const output = new Writable({ write(chunk, _e, done) { if (!hidden) process.stdout.write(chunk); done(); } });
const rl = createInterface({ input: process.stdin, output, terminal: process.stdin.isTTY });
const lines = rl[Symbol.asyncIterator]();
async function ask(question, secret = false) {
  process.stdout.write(question);
  hidden = secret;
  const { value, done } = await lines.next();
  hidden = false;
  if (secret) process.stdout.write("\n");
  if (done) throw new Error("Input bondho hoye geche");
  return secret ? value : value.trim();
}

const connect = async (connectionString) => {
  const client = new pg.Client({
    connectionString, connectionTimeoutMillis: 15_000,
    ssl: new URL(connectionString).hostname.endsWith(".supabase.com") ? { ca: SUPABASE_CA } : undefined,
  });
  await client.connect();
  return client;
};

const env = existsSync(FILE)
  ? Object.fromEntries(readFileSync(FILE, "utf8").split(/\r?\n/).filter((l) => /^[A-Z_]+=/.test(l)).map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1)]))
  : {};

async function setupDatabase() {
  // Sudhu limited role-er URL rakha hoy; dashboard theke copy kora postgres URL bodle dey
  if (/^"?postgres(ql)?:\/\/academy_app[.:]/.test(env.DATABASE_URL ?? "")) return console.log("DATABASE_URL age thekei ache, seta rakha holo.");
  console.log(`Database password (vule gele reset: https://supabase.com/dashboard/project/${REF}/database/settings)`);
  const owner = process.env.SETUP_OWNER_URL
    ?? `postgresql://postgres.${REF}:${encodeURIComponent(await ask("Database password (likhle dekha jabe na): ", true))}@${HOST}/postgres`;
  const client = await connect(owner);
  const password = randomBytes(32).toString("hex");
  try {
    const { rowCount } = await client.query("select 1 from pg_tables where schemaname = 'academy' and tablename = 'leads'");
    if (!rowCount) {
      console.log("academy schema-r table banano hocche...");
      const cli = new URL("../node_modules/supabase/dist/supabase.js", import.meta.url);
      const { status } = spawnSync(process.execPath, [fileURLToPath(cli), "db", "push", "--yes", `--remote=${owner}`], {
        cwd: fileURLToPath(new URL("..", import.meta.url)), stdio: ["ignore", "ignore", "inherit"],
        env: { ...process.env, ...(owner.includes(HOST) && { PGSSLMODE: "require" }) },
      });
      if (status !== 0) throw new Error("Table banano jay nai. Uporer error ta dekhun.");
    }
    await client.query(`alter role academy_app login password '${password}'`);
  } finally { await client.end(); }
  const url = new URL(owner);
  url.username = url.username.includes(".") ? `academy_app.${REF}` : "academy_app";
  url.password = password;
  env.DATABASE_URL = url.href;
}

async function createAdmin() {
  const email = (await ask("Admin email: ")).toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(email)) throw new Error("Email thik nai");
  const password = await ask("Notun admin password (kom pokkhe 12 okkhor, likhle dekha jabe na): ", true);
  if (password.length < 12 || password.length > 128) throw new Error("Password 12 theke 128 okkhor hote hobe");
  if (password !== await ask("Password abar: ", true)) throw new Error("Password duibar ek hoy nai");
  const hash = await hashPassword(password);

  let client;
  for (let i = 0; !client; i++) {
    try { client = await connect(env.DATABASE_URL); } // notun role pooler-e ashte koyek second lagte pare
    catch (error) { if (i === 5) throw error; await new Promise((r) => setTimeout(r, 3000)); }
  }
  try {
    await client.query("begin");
    await client.query('delete from academy."user"'); // ekta-i admin; purono login/2FA/session bad
    const id = randomUUID();
    await client.query('insert into academy."user" (id, name, email, "emailVerified") values ($1, $2, $3, true)', [id, "Admin", email]);
    await client.query('insert into academy."account" (id, "accountId", "providerId", "userId", password, "updatedAt") values ($1, $2, $3, $2, $4, now())', [randomUUID(), id, "credential", hash]);
    await client.query("commit");
  } catch (error) { await client.query("rollback"); throw error; } finally { await client.end(); }
}

try {
  if (adminOnly && !env.DATABASE_URL) throw new Error('.env nai. Age "npm run setup" chalan.');
  if (!adminOnly) {
    await setupDatabase();
    env.REDIS_URL ??= "redis://redis:6379";
    env.APP_URL ??= "https://academy.biznationbd.com";
    env.BETTER_AUTH_SECRET ??= randomBytes(32).toString("hex");
    env.ENCRYPTION_KEY ??= randomBytes(32).toString("hex");
    env.CLOUDINARY_CLOUD_NAME ??= "";
    env.CLOUDINARY_UPLOAD_PRESET ??= "";
    env.TUNNEL_TOKEN ??= "";
    writeFileSync(FILE, "# Ei file kauke diben na, Git-e diben na.\n" + Object.entries(env).map(([k, v]) => `${k}=${v}`).join("\n") + "\n", { mode: 0o600 });
    console.log(`${FILE} toiri hoyeche.`);
  }
  await createAdmin();
  console.log("Admin ready. Login: /ekhone-admin");
} catch (error) {
  const wrong = error.code === "28P01";
  console.error("\nHoy nai:", wrong ? `Database password vul. Notun password nin: https://supabase.com/dashboard/project/${REF}/database/settings` : error.message);
  if (wrong) console.error("Tarpor abar din: npm run setup");
  process.exitCode = 1;
} finally { rl.close(); }
