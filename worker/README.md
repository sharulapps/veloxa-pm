# Cloudflare Worker — `veloxa-email-worker`

Deployed at `https://veloxa-email-worker.snsgoldresources.workers.dev`. **Not** deployed automatically: after changing `worker.js`, paste the whole file into Cloudflare → Workers & Pages → `veloxa-email-worker` → **Edit code** → **Deploy**.

`worker.js` was synced from the live Worker on 2026-12-31, then extended with `/agent` and the `veloxa-manage` CORS origins.

| Endpoint | Used by |
|---|---|
| `POST /` with `type: welcome \| reset \| mom` | admin.html (new user, reset), app.html (MOM email), via Resend |
| `GET /files?projectId=…`, `POST /upload`, `DELETE /delete` | Docs tab (R2 bucket binding `R2`, public URL `R2_PUBLIC_URL`) |
| `POST /ai` | AI task suggest, MOM summarize, project summary (Gemini). No auth. |
| `POST /agent` | My Buddy AI agent (Gemini function calling). Requires a Firebase ID token (`Authorization: Bearer …`). |

## Secrets / variables

| Name | What |
|---|---|
| `RESEND_API_KEY` | Resend |
| `FROM_DOMAIN` | sender domain |
| `GEMINI_API_KEY` | Gemini, used by `/ai` and `/agent` |
| `R2_PUBLIC_URL` | public base URL of the R2 bucket |
| `AGENT_MODEL` | optional, default `gemini-3.1-flash-lite` |
| `FIREBASE_PROJECT_ID` | optional, default `veloxa-pm` (used to check ID tokens) |

## How `/agent` works

The Worker only talks to Gemini. It verifies the caller's Firebase ID token, sends the conversation and the tool list, and returns the model's turn as-is. The tool list comes from app.html (`AGENT_TOOL_DECLS`), so new tools need no Worker redeploy. The Worker keeps a built-in list as a fallback. app.html runs the tools in the browser with the user's own Firestore access. Create and update calls are only shown as a proposal, and nothing is written until the user presses **Confirm**. There is no delete tool.

## CORS

Allowed origins: `veloxa-pm.pages.dev`, `veloxa-mnsb.pages.dev`, `veloxa-manage.pages.dev`, any `*.veloxa-manage.pages.dev` preview, and localhost.
