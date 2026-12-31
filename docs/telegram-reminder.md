# Telegram task reminder

Every morning (about 07:47 Malaysia time) GitHub Actions runs `scripts/telegram-reminder.mjs`. It reads every project's tasks and level-2 subtasks from Firestore and sends one message to a Telegram chat with three sections:

- 🔴 **Overdue**: not Done, and the due date has passed.
- 🟠 **Due today**
- 🟡 **Due in the next 3 days**

Items are grouped by project and show the assignees. Done tasks and tasks without a due date are skipped. If nothing is due, no message is sent.

## One-time setup

### 1. Create the bot
1. In Telegram, open **@BotFather** → `/newbot` → pick a name, e.g. `VELOXA Reminder`.
2. Copy the **bot token** (looks like `123456789:AA...`).

### 2. Get the chat id
- **Group (recommended):** create a group, add the bot, send any message in the group. Then open `https://api.telegram.org/bot<TOKEN>/getUpdates` in a browser and copy `"chat":{"id": -100...}`. The id is negative.
- **Yourself only:** send `/start` to the bot, open the same URL, and copy your positive `chat.id`.

### 3. Create a Firebase service account key
Firebase Console → ⚙ Project settings → **Service accounts** → **Generate new private key**. This downloads a JSON file. It gives full access to the project, so treat it like a password. Never commit it, and never put it in `public/`.

### 4. Add GitHub secrets
GitHub → repo **Settings → Secrets and variables → Actions → New repository secret**:

| Secret | Value |
|---|---|
| `FIREBASE_SERVICE_ACCOUNT` | the whole content of the JSON file |
| `TELEGRAM_BOT_TOKEN` | token from step 1 |
| `TELEGRAM_CHAT_ID` | id from step 2 |

Optional **Variables** (same page, Variables tab):

| Variable | Default |
|---|---|
| `DUE_SOON_DAYS` | `3` |
| `APP_URL` | `https://veloxa-manage.pages.dev` |
| `SEND_WHEN_EMPTY` | `false` (set `true` to get a "nothing due" message every day) |

### 5. Test
GitHub → **Actions → Telegram task reminder → Run workflow**.
- Tick **dry_run** first: the message is printed in the run log and nothing is sent.
- Then run it without dry_run: the message should arrive in Telegram.

## Notes
- Until the secrets are added, each run is skipped with a warning in the log (the run stays green), so merging before setup is safe.
- To change the time, edit the `cron` line in `.github/workflows/telegram-reminder.yml`. It is in UTC, so Malaysia time = UTC + 8.
- On a public repo, GitHub turns scheduled workflows off after 60 days without any commit. It emails a warning first; re-enable the workflow on the Actions tab.
- Workspace is `default`, the same as admin.html and exec.html.
