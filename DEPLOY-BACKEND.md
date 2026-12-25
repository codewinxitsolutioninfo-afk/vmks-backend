# Put the Vyasan Mukti BACKEND + DATABASE on Hostinger

This zip (`vyasan-mukti-backend.zip`) is the API (login, patients, billing...) plus the database file.
Do these steps **before** the frontend, because the frontend needs the backend's address.

**What you need:** a Hostinger plan that can run **Node.js apps** (Business or Cloud web hosting, or a VPS).
The basic "Single / Premium" PHP-only plans **cannot** run this. If you are not sure, in hPanel go to
**Websites > Add website**: if you see **Node.js Apps**, your plan works.

---

## Step 1. Create the MySQL database (5 minutes)

1. Log in to **hpanel.hostinger.com**.
2. Open your website's dashboard, then on the left **Databases > Management** (sometimes called *MySQL Databases*).
3. Fill in:
   - **Database name:** `vyasan` (Hostinger adds a prefix, so it becomes something like `u123456789_vyasan`)
   - **Username:** `vyasan` (becomes like `u123456789_vyasan`)
   - **Password:** make one with **only letters and numbers** (for example `Vyasan2026Mukti`). Write it down.
4. Click **Create**. Write down the **full** database name and **full** username shown in the list.

## Step 2. Put the tables and demo data in the database (3 minutes)

1. Unzip `vyasan-mukti-backend.zip` on your computer. Inside you will find **`database.sql`**.
2. In hPanel, in the database list, click **Enter phpMyAdmin** next to your new database.
3. In phpMyAdmin click the **Import** tab at the top.
4. Click **Choose file**, pick `database.sql`, scroll down, click **Import** (or **Go**).
5. You should see a green message, and on the left about 22 tables (Center, Patient, User, Bed...).

> Do this only once. If you import it twice you will get "already exists" errors; that is harmless.

## Step 3. Make your "database address" (DATABASE_URL)

Fill your 3 values into this line (keep everything else the same):

```
mysql://FULL_USERNAME:PASSWORD@localhost:3306/FULL_DATABASE_NAME
```

Example: `mysql://u123456789_vyasan:Vyasan2026Mukti@localhost:3306/u123456789_vyasan`

## Step 4. Create the Node.js app (10 minutes)

1. In hPanel go to **Websites > Add website > Node.js Apps**.
2. Choose **Upload your website files** and upload **`vyasan-mukti-backend.zip`** (the whole zip, do not unzip it).
3. Pick the domain for the backend. Best: a subdomain like **`api.yourdomain.com`**
   (add it first under **Domains > Subdomains** if needed). A temporary Hostinger domain also works for testing.
4. On the **Build settings** screen set:
   | Setting | Value |
   |---|---|
   | Framework | **Express** (or "Other") |
   | Node.js version | **22** (20 or newer is fine) |
   | Root directory | `./` (leave as is) |
   | Build command | `npm run build` |
   | Start command / Entry file | `npm start`  (if it asks for a *file*, type `dist/server.js`) |
5. Open **Environment variables** and add these (name on the left, value on the right).
   The file `.env.example` inside the zip explains each one.

   | Name | Value |
   |---|---|
   | `NODE_ENV` | `production` |
   | `DATABASE_URL` | the line you made in Step 3 |
   | `JWT_SECRET` | any long random text, 40+ letters/numbers, e.g. mash your keyboard: `k3j4h5g6f7d8s9a0qwertyuiopzxcvbnm1234567` |
   | `FRONTEND_URL` | for now `https://example.com` (you will change it after the frontend is live) |

   If you will use your own domain for both (app.yourdomain.com + api.yourdomain.com), also add
   `COOKIE_DOMAIN` = `.yourdomain.com` and `COOKIE_SAMESITE` = `lax`. Otherwise leave those out.
6. Click **Deploy** and wait until it says it is running (a few minutes).

## Step 5. Check it works

Open in your browser: **`https://api.yourdomain.com/health`** (use your backend domain).
You should see something like `{"ok":true,"time":"..."}`. Copy this address **without `/health`**,
for example `https://api.yourdomain.com`. That is your **backend URL**; the frontend needs it.

Now do the frontend (see `DEPLOY-FRONTEND.md` in the other zip), then come back for Step 6.

## Step 6. Tell the backend where the frontend is

After Vercel gives you the frontend address (e.g. `https://vyasan-mukti.vercel.app`):

1. hPanel > your Node.js app > **Environment variables**.
2. Change `FRONTEND_URL` to that address (https, **no slash at the end**).
   Two addresses? Separate with a comma: `https://vyasan-mukti.vercel.app,https://app.yourdomain.com`
3. Save and **Redeploy / Restart** the app.

## Updating to a newer version

Redeploy the app in hPanel. New database tables (patient photos, consent forms, Aadhaar numbers) are created by
themselves when the server starts, so there is nothing to import in phpMyAdmin.

**Never change `JWT_SECRET` after you start saving Aadhaar numbers**: it also encrypts them, and the old numbers
could not be read any more. If you ever need to change it, first add `AADHAAR_KEY` with the *old* `JWT_SECRET` value.

## Demo logins (change these passwords after you log in!)

| Role | Email | Password |
|---|---|---|
| Super Admin (you) | owner@vyasanmukti.in | Owner@123 |
| Centre Admin | admin@vyasanmukti.in | Admin@123 |
| Doctor | doctor@vyasanmukti.in | Doctor@123 |
| Counsellor | counsellor@vyasanmukti.in | Counsellor@123 |
| Nurse | nurse@vyasanmukti.in | Nurse@123 |
| Accountant | accounts@vyasanmukti.in | Accounts@123 |

---

## If something goes wrong

- **Deploy fails with `DATABASE_URL is required` or `JWT_SECRET must be at least 32 characters`**: an environment variable is missing or too short. Fix it in Step 4.5 and redeploy.
- **`Access denied for user`**: username or password in `DATABASE_URL` is wrong. Use the *full* names with the `u123..._` prefix.
- **`Table ... doesn't exist`**: Step 2 (import `database.sql`) was not done.
- **The website shows "CORS" errors or login does nothing**: `FRONTEND_URL` does not exactly match the Vercel address (check https, and no `/` at the end). Restart the app after changing it.
- **Login works on computer but not on iPhone/Safari**: Safari blocks login cookies between two different domains. Use your own domain for both: frontend `app.yourdomain.com` (add it in Vercel > Settings > Domains) and backend `api.yourdomain.com`, then set `COOKIE_DOMAIN=.yourdomain.com` and `COOKIE_SAMESITE=lax`.

---

## Other way: Hostinger VPS (for people comfortable with a terminal)

```bash
# on the VPS (Ubuntu), one time
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs nginx mariadb-server unzip
sudo npm i -g pm2
sudo mysql -e "CREATE DATABASE vyasan_mukti; CREATE USER 'vyasan'@'localhost' IDENTIFIED BY 'ChooseAPassword123'; GRANT ALL ON vyasan_mukti.* TO 'vyasan'@'localhost';"

# upload the zip (e.g. with FileZilla), then
unzip vyasan-mukti-backend.zip -d vyasan-backend && cd vyasan-backend
cp .env.example .env && nano .env        # fill in the values, save with Ctrl+O, Enter, Ctrl+X
npm install
npm run build
npm run setup-db                         # creates tables + demo data (instead of database.sql)
pm2 start ecosystem.config.cjs && pm2 save && pm2 startup
# web address + https: see nginx-api.conf.example, then: sudo certbot --nginx -d api.yourdomain.com
```
