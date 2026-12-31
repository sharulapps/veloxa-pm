// VELOXA Worker (veloxa-email-worker): email via Resend, R2 files, AI (/ai) and AI agent (/agent).
// Synced from the live Worker on 2026-12-31. Deploy by pasting this whole file into
// Cloudflare → Workers & Pages → veloxa-email-worker → Edit code → Deploy.
var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// worker.js
var ALLOWED_ORIGINS = [
  "https://veloxa-pm.pages.dev",
  "https://veloxa-mnsb.pages.dev",
  "https://veloxa-email-worker.snsgoldresources.workers.dev",
  "https://veloxa-manage.pages.dev",
  "http://localhost",
  "http://127.0.0.1",
  "null"
];
// Cloudflare Pages preview deploys (https://<hash or branch>.veloxa-manage.pages.dev) and local dev ports
var isAllowedOrigin = /* @__PURE__ */ __name((origin) => ALLOWED_ORIGINS.includes(origin) || /^https:\/\/[a-z0-9-]+\.veloxa-manage\.pages\.dev$/.test(origin) || /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin), "isAllowedOrigin");
var corsHeaders = /* @__PURE__ */ __name((origin) => ({
  "Access-Control-Allow-Origin": isAllowedOrigin(origin) ? origin : ALLOWED_ORIGINS[0],
  "Vary": "Origin",
  "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-File-Name, X-File-Type, X-Project-Id, X-User-Id",
  "Content-Type": "application/json"
}), "corsHeaders");
var worker_default = {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const url = new URL(request.url);
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }
    if (request.method === "GET" && url.pathname === "/files") {
      return await listFiles(request, env, origin);
    }
    if (request.method === "DELETE" && url.pathname === "/delete") {
      return await deleteFile(request, env, origin);
    }
    if (request.method === "POST" && url.pathname === "/upload") {
      return await uploadFile(request, env, origin);
    }
    if (request.method === "POST" && url.pathname === "/filemeta") {
      return await saveFileLabel(request, env, origin);
    }
    if (request.method === "POST" && url.pathname === "/ai") {
      return await handleAI(request, env, origin);
    }
    if (request.method === "POST" && url.pathname === "/agent") {
      return await handleAgent(request, env, origin);
    }
    if (request.method !== "POST") {
      return new Response(JSON.stringify({ error: "Method not allowed" }), {
        status: 405,
        headers: corsHeaders(origin)
      });
    }
    try {
      const body = await request.json();
      const { type } = body;
      if (type === "welcome") {
        return await sendWelcome(body, env, origin);
      } else if (type === "reset") {
        return await sendReset(body, env, origin);
      } else if (type === "mom") {
        return await sendMomEmail(body, env, origin);
      } else {
        return new Response(JSON.stringify({ error: "Unknown email type" }), {
          status: 400,
          headers: corsHeaders(origin)
        });
      }
    } catch (err) {
      return new Response(JSON.stringify({ error: err.message }), {
        status: 500,
        headers: corsHeaders(origin)
      });
    }
  }
};
async function sendWelcome(data, env, origin) {
  const { to_name, to_email, temp_pass, role, company, login_url } = data;
  const html = `
<!DOCTYPE html>
<html>
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"></head>
<body style="margin:0;padding:0;background:#f4f6fb;font-family:'Inter',Arial,sans-serif">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f6fb;padding:40px 20px">
    <tr><td align="center">
      <table width="560" cellpadding="0" cellspacing="0" style="background:white;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(13,21,38,0.1)">

        <!-- Header -->
        <tr>
          <td style="background:linear-gradient(135deg,#0d1526,#1a2d4a);padding:32px 40px;text-align:center">
            <table cellpadding="0" cellspacing="0" align="center">
              <tr>
                <td style="padding-right:12px">
                  <div style="width:44px;height:44px;background:#0a1628;border-radius:12px;display:inline-flex;align-items:center;justify-content:center">
                    <svg width="28" height="28" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <rect width="100" height="100" rx="22" fill="#0a1628"/>
                      <path d="M15,15 L36,15 L50,68 L40,68 Z" fill="#1a56db"/>
                      <path d="M85,15 L64,15 L50,68 L60,68 Z" fill="#60a5fa"/>
                    </svg>
                  </div>
                </td>
                <td>
                  <span style="font-family:Arial,sans-serif;font-size:22px;font-weight:700;letter-spacing:3px;color:white">VELOXA</span>
                </td>
              </tr>
            </table>
            <p style="color:rgba(255,255,255,0.5);font-size:13px;margin:10px 0 0">Project & Operations Management Platform</p>
          </td>
        </tr>

        <!-- Body -->
        <tr>
          <td style="padding:36px 40px">
            <h2 style="color:#0d1526;font-size:22px;margin:0 0 8px">Selamat datang, ${to_name}! \u{1F44B}</h2>
            <p style="color:#4a5578;font-size:14px;line-height:1.6;margin:0 0 24px">
              Akaun VELOXA anda telah berjaya dicipta oleh admin <strong>${company}</strong>. 
              Gunakan maklumat di bawah untuk log masuk buat pertama kali.
            </p>

            <!-- Credentials Box -->
            <div style="background:#f4f6fb;border:1px solid #dde2f0;border-radius:12px;padding:20px 24px;margin-bottom:24px">
              <p style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.8px;color:#8896b8;margin:0 0 14px">Maklumat Log Masuk</p>
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td style="padding-bottom:10px">
                    <span style="font-size:12px;color:#8896b8;display:block;margin-bottom:3px">Email</span>
                    <span style="font-size:15px;font-weight:600;color:#0d1526">${to_email}</span>
                  </td>
                </tr>
                <tr>
                  <td style="padding-bottom:10px">
                    <span style="font-size:12px;color:#8896b8;display:block;margin-bottom:3px">Password Sementara</span>
                    <span style="font-size:15px;font-weight:700;color:#1a56db;font-family:'Courier New',monospace;background:#dbeafe;padding:4px 10px;border-radius:6px">${temp_pass}</span>
                  </td>
                </tr>
                <tr>
                  <td>
                    <span style="font-size:12px;color:#8896b8;display:block;margin-bottom:3px">Role</span>
                    <span style="font-size:13px;font-weight:600;color:white;background:#1a56db;padding:3px 12px;border-radius:20px;display:inline-block">${role}</span>
                  </td>
                </tr>
              </table>
            </div>

            <p style="color:#dc2626;font-size:12px;background:#fee2e2;border-radius:8px;padding:10px 14px;margin:0 0 24px">
              \u26A0\uFE0F <strong>Tukar password anda</strong> sebaik sahaja log masuk buat pertama kali.
            </p>

            <!-- CTA Button -->
            <div style="text-align:center;margin-bottom:24px">
              <a href="${login_url}" style="display:inline-block;background:linear-gradient(135deg,#1a56db,#2563eb);color:white;text-decoration:none;padding:14px 36px;border-radius:10px;font-size:15px;font-weight:700;letter-spacing:0.3px;box-shadow:0 4px 14px rgba(26,86,219,0.3)">
                Log Masuk ke VELOXA \u2192
              </a>
            </div>

            <p style="color:#8896b8;font-size:12px;text-align:center;margin:0">
              Jika ada masalah, hubungi admin di <a href="mailto:${data.admin_email || ""}" style="color:#1a56db">${data.admin_email || company}</a>
            </p>
          </td>
        </tr>

        <!-- Footer -->
        <tr>
          <td style="background:#f4f6fb;border-top:1px solid #dde2f0;padding:20px 40px;text-align:center">
            <p style="color:#8896b8;font-size:11px;margin:0">\xA9 ${(/* @__PURE__ */ new Date()).getFullYear()} VELOXA \xB7 ${company} \xB7 Email ini dijana secara automatik</p>
          </td>
        </tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`;
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${env.RESEND_API_KEY}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      from: `${company} VELOXA <noreply@${env.FROM_DOMAIN || "veloxa.mnsb.com"}>`,
      to: [to_email],
      subject: `Selamat datang ke VELOXA, ${to_name}! \u{1F389}`,
      html
    })
  });
  const result = await res.json();
  if (!res.ok) throw new Error(result.message || "Resend error");
  return new Response(JSON.stringify({ success: true, id: result.id }), {
    status: 200,
    headers: corsHeaders(origin)
  });
}
__name(sendWelcome, "sendWelcome");
async function sendReset(data, env, origin) {
  const { to_name, to_email, reset_link, company } = data;
  const html = `
<!DOCTYPE html>
<html>
<head><meta charset="UTF-8"></head>
<body style="margin:0;padding:0;background:#f4f6fb;font-family:Arial,sans-serif">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f6fb;padding:40px 20px">
    <tr><td align="center">
      <table width="520" cellpadding="0" cellspacing="0" style="background:white;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(13,21,38,0.1)">
        <tr>
          <td style="background:linear-gradient(135deg,#0d1526,#1a2d4a);padding:28px 40px;text-align:center">
            <span style="font-family:Arial,sans-serif;font-size:20px;font-weight:700;letter-spacing:3px;color:white">VELOXA</span>
          </td>
        </tr>
        <tr>
          <td style="padding:36px 40px">
            <h2 style="color:#0d1526;font-size:20px;margin:0 0 12px">Reset Password \u{1F511}</h2>
            <p style="color:#4a5578;font-size:14px;line-height:1.6;margin:0 0 24px">
              Hi <strong>${to_name}</strong>, kami terima permintaan reset password untuk akaun VELOXA anda.
              Klik butang di bawah untuk set password baru.
            </p>
            <div style="text-align:center;margin-bottom:24px">
              <a href="${reset_link}" style="display:inline-block;background:linear-gradient(135deg,#1a56db,#2563eb);color:white;text-decoration:none;padding:14px 36px;border-radius:10px;font-size:15px;font-weight:700;box-shadow:0 4px 14px rgba(26,86,219,0.3)">
                Reset Password \u2192
              </a>
            </div>
            <p style="color:#8896b8;font-size:12px;text-align:center;margin:0 0 8px">
              Link ini akan tamat tempoh dalam <strong>1 jam</strong>.
            </p>
            <p style="color:#8896b8;font-size:12px;text-align:center;margin:0">
              Jika anda tidak meminta reset password, abaikan email ini.
            </p>
          </td>
        </tr>
        <tr>
          <td style="background:#f4f6fb;border-top:1px solid #dde2f0;padding:16px 40px;text-align:center">
            <p style="color:#8896b8;font-size:11px;margin:0">\xA9 ${(/* @__PURE__ */ new Date()).getFullYear()} VELOXA \xB7 ${company}</p>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${env.RESEND_API_KEY}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      from: `${company} VELOXA <noreply@${env.FROM_DOMAIN || "veloxa.mnsb.com"}>`,
      to: [to_email],
      subject: `Reset Password VELOXA`,
      html
    })
  });
  const result = await res.json();
  if (!res.ok) throw new Error(result.message || "Resend error");
  return new Response(JSON.stringify({ success: true, id: result.id }), {
    status: 200,
    headers: corsHeaders(origin)
  });
}
__name(sendReset, "sendReset");
async function sendMomEmail(data, env, origin) {
  const { to_name, to_email, subject, html, company } = data;
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${env.RESEND_API_KEY}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      from: `${company} VELOXA <noreply@${env.FROM_DOMAIN || "resend.dev"}>`,
      to: [to_email],
      subject: subject || "Minit Mesyuarat VELOXA",
      html
    })
  });
  const result = await res.json();
  if (!res.ok) throw new Error(result.message || "Resend error");
  return new Response(JSON.stringify({ success: true, id: result.id }), {
    status: 200,
    headers: corsHeaders(origin)
  });
}
__name(sendMomEmail, "sendMomEmail");
async function uploadFile(request, env, origin) {
  try {
    if (!env.R2) return jsonRes({ error: "R2 not bound" }, 500, origin);
    const fileName = request.headers.get("X-File-Name") || "untitled";
    const fileType = request.headers.get("X-File-Type") || "application/octet-stream";
    const projectId = request.headers.get("X-Project-Id") || "general";
    const userId = request.headers.get("X-User-Id") || "";
    const key = `${projectId}/${Date.now()}_${sanitizeFileName(fileName)}`;
    const body = await request.arrayBuffer();
    await env.R2.put(key, body, {
      httpMetadata: { contentType: fileType },
      customMetadata: { originalName: fileName, uploadedBy: userId, projectId }
    });
    const fileUrl = `${env.R2_PUBLIC_URL}/${key}`;
    return jsonRes({ success: true, key, url: fileUrl, name: fileName, size: body.byteLength }, 200, origin);
  } catch (e) {
    return jsonRes({ error: e.message }, 500, origin);
  }
}
__name(uploadFile, "uploadFile");
async function listFiles(request, env, origin) {
  try {
    if (!env.R2) return jsonRes({ error: "R2 not bound" }, 500, origin);
    const url = new URL(request.url);
    const projectId = url.searchParams.get("projectId") || "";
    if (!projectId) return jsonRes({ error: "Missing projectId" }, 400, origin);
    // customMetadata is only returned by list() when asked for. Without it the
    // file name fell back to the storage key ("1789..._LR_20LIFTING_20UNIT.pdf").
    const objects = [];
    let cursor;
    do {
      const listed = await env.R2.list({ prefix: `${projectId}/`, include: ["customMetadata"], cursor });
      objects.push(...listed.objects);
      cursor = listed.truncated ? listed.cursor : undefined;
    } while (cursor && objects.length < 5000);
    const decode = (v) => { try { return decodeURIComponent(v); } catch { return v; } };
    const labels = await readLabels(env, projectId);
    const files = objects.map((obj) => ({
      label: labels[obj.key] || null,
      key: obj.key,
      name: decode(obj.customMetadata?.originalName || obj.key.split("/").pop().replace(/^\d{13}_/, "")),
      size: obj.size,
      uploaded: obj.uploaded,
      url: `${env.R2_PUBLIC_URL}/${obj.key}`,
      uploadedBy: decode(obj.customMetadata?.uploadedBy || "")
    }));
    return jsonRes({ files }, 200, origin);
  } catch (e) {
    return jsonRes({ error: e.message }, 500, origin);
  }
}
__name(listFiles, "listFiles");
async function deleteFile(request, env, origin) {
  try {
    if (!env.R2) return jsonRes({ error: "R2 not bound" }, 500, origin);
    const { key } = await request.json();
    if (!key) return jsonRes({ error: "Missing key" }, 400, origin);
    await env.R2.delete(key);
    // Drop the file's label too (labels live in _labels/{projectId}.json)
    try {
      const pid = String(key).split("/")[0];
      const labels = await readLabels(env, pid);
      if (labels[key]) { delete labels[key]; await writeLabels(env, pid, labels); }
    } catch (_) {}
    return jsonRes({ success: true }, 200, origin);
  } catch (e) {
    return jsonRes({ error: e.message }, 500, origin);
  }
}
__name(deleteFile, "deleteFile");
// ── Docs labels (title / category / note per file) ──
// Stored in R2 next to the files, so they do not depend on Firestore rules.
// Reading comes with GET /files; writing needs a Firebase ID token.
async function readLabels(env, projectId) {
  try {
    const obj = await env.R2.get(`_labels/${projectId}.json`);
    return obj ? (await obj.json()) || {} : {};
  } catch (_) { return {}; }
}
__name(readLabels, "readLabels");
async function writeLabels(env, projectId, labels) {
  await env.R2.put(`_labels/${projectId}.json`, JSON.stringify(labels), { httpMetadata: { contentType: "application/json" } });
}
__name(writeLabels, "writeLabels");
async function saveFileLabel(request, env, origin) {
  try {
    if (!env.R2) return jsonRes({ error: "R2 not bound" }, 500, origin);
    let user;
    try {
      user = await verifyFirebaseToken((request.headers.get("Authorization") || "").replace(/^Bearer\s+/i, ""), env.FIREBASE_PROJECT_ID || FIREBASE_PROJECT_ID_DEFAULT);
    } catch (e) {
      return jsonRes({ error: "Not signed in: " + e.message }, 401, origin);
    }
    const body = await request.json();
    const items = Array.isArray(body.items) ? body.items : [body];
    if (!items.length || items.length > 50) return jsonRes({ error: "Send 1-50 labels" }, 400, origin);
    const str = (v, n) => String(v ?? "").trim().slice(0, n);
    const byProject = {};
    for (const it of items) {
      const key = String(it.key || "");
      const pid = key.split("/")[0];
      if (!pid || pid.startsWith("_") || !/^[^/]+\/[^/]+$/.test(key) || key.length > 600) return jsonRes({ error: "Invalid file key" }, 400, origin);
      if (!(await env.R2.head(key))) return jsonRes({ error: "File not found: " + key }, 404, origin);
      (byProject[pid] = byProject[pid] || []).push({ key, title: str(it.title, 120), category: str(it.category, 40), note: str(it.note, 500) });
    }
    const saved = {};
    for (const [pid, list] of Object.entries(byProject)) {
      const labels = await readLabels(env, pid);
      for (const l of list) {
        if (!l.title && !l.category && !l.note) delete labels[l.key];
        else labels[l.key] = { title: l.title, category: l.category, note: l.note, updatedBy: user.user_id || user.sub || "", updatedByName: str(body.byName, 80), updatedAt: new Date().toISOString() };
        saved[l.key] = labels[l.key] || null;
      }
      await writeLabels(env, pid, labels);
    }
    return jsonRes({ success: true, labels: saved }, 200, origin);
  } catch (e) {
    return jsonRes({ error: e.message }, 500, origin);
  }
}
__name(saveFileLabel, "saveFileLabel");
async function handleAI(request, env, origin) {
  try {
    if (!env.GEMINI_API_KEY) return jsonRes({ error: "Gemini API key not configured" }, 500, origin);
    const body = await request.json();
    const { type, data } = body;
    let prompt = "";
    switch (type) {
      case "mom_summarize":
        prompt = `Kamu adalah AI assistant untuk sistem pengurusan projek VELOXA syarikat Malaysia.
Tugas: Ubah nota kasar meeting di bawah kepada minit mesyuarat yang proper dalam format JSON.

Nota kasar:
${data.notes}

Maklumat meeting:
- Tajuk: ${data.title || "Mesyuarat"}
- Tarikh: ${data.date || "Tidak dinyatakan"}
- Projek: ${data.project || "Tidak dinyatakan"}

Jawab HANYA dalam JSON format ini, tiada teks lain:
{
  "items": [
    {
      "no": 1,
      "item": "Tajuk perkara perbincangan",
      "action": "Tindakan yang perlu diambil",
      "pic": "Nama PIC",
      "date": "YYYY-MM-DD atau kosong"
    }
  ],
  "summary": "Ringkasan keseluruhan meeting dalam 2-3 ayat"
}`;
        break;
      case "task_suggest":
        prompt = `Kamu adalah AI assistant untuk sistem pengurusan projek VELOXA.
Berikan cadangan untuk task berikut dalam format JSON.

Task: ${data.title}
Deskripsi: ${data.description || "Tiada"}
Projek: ${data.project || "Tidak dinyatakan"}
Tasks sedia ada dalam projek: ${JSON.stringify(data.existingTasks || []).substring(0, 500)}

Jawab HANYA dalam JSON format ini:
{
  "priority": "Critical/High/Medium/Low",
  "priority_reason": "Sebab cadangan priority",
  "suggested_duration_days": 3,
  "start_date_suggestion": "cadangan bila mula (relative, e.g. 'Boleh mula segera' atau 'Selepas task X selesai')",
  "tags": ["tag1", "tag2"],
  "notes": "Nota atau cadangan tambahan"
}`;
        break;
      case "project_summary":
        prompt = `Kamu adalah AI assistant untuk sistem pengurusan projek VELOXA.
Berikan ringkasan status projek berikut dalam Bahasa Malaysia.

Nama Projek: ${data.projectName}
Tasks:
${JSON.stringify(data.tasks || []).substring(0, 2e3)}

Jawab HANYA dalam JSON format ini:
{
  "overall_status": "On Track/At Risk/Behind Schedule/Completed",
  "progress_percentage": 45,
  "summary": "Ringkasan status projek dalam 2-3 ayat",
  "highlights": ["pencapaian atau isu penting 1", "pencapaian atau isu penting 2"],
  "recommendations": ["cadangan tindakan 1", "cadangan tindakan 2"],
  "risk_level": "Low/Medium/High",
  "risk_reason": "Sebab risk level ini"
}`;
        break;
      case "sidekick_chat":
        const history = (data.history || []).map((h) => ({
          role: h.role === "user" ? "user" : "model",
          parts: [{ text: h.text }]
        }));
        const chatPrompt = `Kamu adalah Sidekick AI untuk VELOXA, sistem pengurusan projek MNSB (Menang Nusantara Sdn Bhd), syarikat pembuatan Malaysia.

Context projek semasa:
- Projek: ${data.project || "Tidak dinyatakan"}
- Bilangan tasks: ${data.taskCount || 0}
- Tasks: ${JSON.stringify(data.recentTasks || []).substring(0, 1e3)}

Kamu boleh membantu dengan:
- Menjawab soalan pasal projek
- Mencadangkan cara organize tasks
- Memberikan tips pengurusan projek
- Menganalisis status projek

Jawab dalam Bahasa Malaysia (Bahasa Rojak ok). Jawapan mestilah ringkas dan berguna. Jangan terlalu panjang.

Soalan user: ${data.message}`;
        const chatRes = await geminiFetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent?key=${env.GEMINI_API_KEY}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              contents: [
                ...history,
                { role: "user", parts: [{ text: chatPrompt }] }
              ],
              generationConfig: { maxOutputTokens: 500, temperature: 0.7 }
            })
          }
        );
        const chatData = await chatRes.json();
        if (!chatRes.ok) throw new Error(chatData.error?.message || "Gemini error");
        const chatReply = chatData.candidates?.[0]?.content?.parts?.[0]?.text || "Maaf, tiada respons.";
        return jsonRes({ success: true, type: "chat", reply: chatReply }, 200, origin);
      default:
        return jsonRes({ error: "Unknown AI type" }, 400, origin);
    }
    const gemRes = await geminiFetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent?key=${env.GEMINI_API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: { maxOutputTokens: 1e3, temperature: 0.3 }
        })
      }
    );
    const gemData = await gemRes.json();
    console.log("Gemini raw:", JSON.stringify(gemData).substring(0, 600));
    if (!gemRes.ok) throw new Error(gemData.error?.message || "Gemini API error");
    let rawText = gemData.candidates?.[0]?.content?.parts?.[0]?.text || gemData.candidates?.[0]?.output || gemData.text || "";
    if (!rawText) {
      return jsonRes({ success: false, type, debug: JSON.stringify(gemData).substring(0, 500) }, 200, origin);
    }
    const cleanText = rawText.replace(/^```json\s*/gm, "").replace(/^```\s*/gm, "").trim();
    let parsed;
    try {
      parsed = JSON.parse(cleanText);
    } catch (e) {
      return jsonRes({ success: true, type, raw: cleanText }, 200, origin);
    }
    return jsonRes({ success: true, type, result: parsed }, 200, origin);
  } catch (e) {
    console.error("AI error:", e);
    return jsonRes({ error: e.message }, 500, origin);
  }
}
__name(handleAI, "handleAI");
// Gemini sometimes takes very long. Cloudflare cuts a request at ~100 s (error 524, plain text),
// so give each attempt 45 s, retry once on timeout / 429 / 5xx, then return a clean JSON error.
async function geminiFetch(url, init) {
  let last;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(url, { ...init, signal: AbortSignal.timeout(45e3) });
      if ((res.status === 429 || res.status >= 500) && attempt === 0) { last = new Error("Gemini HTTP " + res.status); continue; }
      return res;
    } catch (e) {
      last = e.name === "TimeoutError" || e.name === "AbortError" ? new Error("The AI took too long to answer. Please try again.") : e;
    }
  }
  throw last;
}
function jsonRes(data, status, origin) {
  const cors = corsHeaders(origin);
  cors["Content-Type"] = "application/json";
  return new Response(JSON.stringify(data), { status, headers: cors });
}
__name(jsonRes, "jsonRes");
function sanitizeFileName(name) {
  return name.replace(/[^a-zA-Z0-9.\-_]/g, "_");
}
__name(sanitizeFileName, "sanitizeFileName");

// ============================================================
// AI AGENT (/agent) — Sidekick with tools
// The model only *proposes* tool calls. app.html runs them in the browser with the
// signed-in user's own Firestore access, and every write needs the user's Confirm.
// This Worker never reads or writes Firestore.
// ============================================================
var FIREBASE_PROJECT_ID_DEFAULT = "veloxa-pm";
var JWKS_URL = "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com";
var jwksCache = { keys: null, exp: 0 };
function b64urlToBytes(s) {
  s = s.replace(/-/g, "+").replace(/_/g, "/");
  while (s.length % 4) s += "=";
  const bin = atob(s);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
async function getJwks() {
  if (jwksCache.keys && Date.now() < jwksCache.exp) return jwksCache.keys;
  const res = await fetch(JWKS_URL);
  if (!res.ok) throw new Error("Could not load Firebase signing keys");
  const maxAge = parseInt((res.headers.get("cache-control") || "").match(/max-age=(\d+)/)?.[1] || "3600", 10);
  jwksCache = { keys: (await res.json()).keys || [], exp: Date.now() + maxAge * 1e3 };
  return jwksCache.keys;
}
// Verifies a Firebase Auth ID token (RS256). Returns its payload or throws.
async function verifyFirebaseToken(token, projectId) {
  const parts = (token || "").split(".");
  if (parts.length !== 3) throw new Error("Missing or malformed token");
  const dec = (p) => JSON.parse(new TextDecoder().decode(b64urlToBytes(p)));
  const header = dec(parts[0]), payload = dec(parts[1]);
  if (header.alg !== "RS256") throw new Error("Bad token algorithm");
  const now = Math.floor(Date.now() / 1e3);
  if (payload.aud !== projectId || payload.iss !== `https://securetoken.google.com/${projectId}`) throw new Error("Token is for another project");
  if (!payload.sub || payload.exp < now || payload.iat > now + 300) throw new Error("Token expired");
  const jwk = (await getJwks()).find((k) => k.kid === header.kid);
  if (!jwk) throw new Error("Unknown token key");
  const key = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
  const ok = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, b64urlToBytes(parts[2]), new TextEncoder().encode(parts[0] + "." + parts[1]));
  if (!ok) throw new Error("Bad token signature");
  return payload;
}
var DATE = { type: "string", description: "Date as YYYY-MM-DD" };
var STATUS = { type: "string", enum: ["todo", "progress", "review", "stuck", "done"], description: "todo = Not Started, progress = In Progress, review = In Review, stuck = Stuck, done = Done" };
var PRIORITY = { type: "string", enum: ["Low", "Medium", "High", "Critical"] };
var NAMES = { type: "array", items: { type: "string" }, description: "People's names as the user wrote them. Replaces the current assignees." };
var AGENT_TOOLS = [
  { name: "list_tasks", description: "List tasks in the current project. Use filters to keep results small.", parameters: { type: "object", properties: {
    status: STATUS, overdue_only: { type: "boolean" }, due_within_days: { type: "integer", description: "Only tasks due from today up to this many days ahead" },
    assignee_name: { type: "string" }, search: { type: "string", description: "Text to find in the title" },
    include_subtasks: { type: "boolean", description: "Also return level-2 subtasks of each task (slower)" } } } },
  { name: "get_task", description: "Get one task with its subtasks and sub-subtasks.", parameters: { type: "object", properties: { task_id: { type: "string" } }, required: ["task_id"] } },
  { name: "find_people", description: "Find VELOXA users by name, to check who a name refers to before assigning.", parameters: { type: "object", properties: { name: { type: "string" } }, required: ["name"] } },
  { name: "create_task", description: "Propose a new main task in the current project. Not saved until the user confirms.", parameters: { type: "object", properties: {
    title: { type: "string" }, start_date: DATE, due_date: DATE, assignee_names: NAMES, priority: PRIORITY, status: STATUS, description: { type: "string" } }, required: ["title"] } },
  { name: "create_subtask", description: "Propose a new subtask under a main task (or a sub-subtask under a subtask when parent_subtask_id is given). Not saved until the user confirms.", parameters: { type: "object", properties: {
    task_id: { type: "string" }, parent_subtask_id: { type: "string" }, title: { type: "string" }, start_date: DATE, due_date: DATE, assignee_names: NAMES, priority: PRIORITY }, required: ["task_id", "title"] } },
  { name: "update_task", description: "Propose changes to a task, subtask (give subtask_id) or sub-subtask (give subtask_id and subsubtask_id). Only include fields that change. Not saved until the user confirms.", parameters: { type: "object", properties: {
    task_id: { type: "string" }, subtask_id: { type: "string" }, subsubtask_id: { type: "string" },
    title: { type: "string" }, status: STATUS, progress: { type: "integer", description: "0-100" }, start_date: DATE, due_date: DATE, assignee_names: NAMES, priority: PRIORITY }, required: ["task_id"] } }
];
function agentSystemPrompt(ctx) {
  return `You are "My Buddy", the AI agent inside VELOXA, the project management app of MNSB (Menang Nusantara Sdn Bhd), a Malaysian automotive parts manufacturer. Most work is maintenance and preventive maintenance (PM) for the M1 plant.

Today is ${ctx.today || "unknown"} (Malaysia time). The user is ${ctx.userName || "a user"} (role: ${ctx.role || "unknown"}). Current project: "${ctx.project || "none"}".

How to work:
- Use the tools to look things up. Never guess task ids, dates or names: call list_tasks / get_task / find_people first.
- create_task, create_subtask and update_task only PROPOSE changes. The app shows them to the user with Confirm / Cancel. After proposing, tell the user briefly what you proposed and that they need to press Confirm. Never say a change is saved.
- You cannot delete anything. If asked, tell the user to delete it themselves in VELOXA.
- Dates are YYYY-MM-DD. A due date must not be before the start date. Work out relative dates ("next Friday", "1 Feb") from today.
- If a name matches several people or nobody, ask the user which person they mean.
- Propose at most 20 changes per request. For bigger jobs, ask the user to split it.
- Only the current project is available. If the user asks about another project, tell them to open it first.
- The app has tabs: Table, Kanban and Timeline all show tasks; Dashboard shows task stats, budget and OT; Minutes holds meeting minutes; Docs holds uploaded files. Each tool's description says which tab it covers. You can only read file names in Docs, not file contents.
- Reply in the same language the user writes in (Malay, English or a mix). Keep answers short and practical. Plain text only, no markdown tables.`;
}
async function handleAgent(request, env, origin) {
  try {
    if (!env.GEMINI_API_KEY) return jsonRes({ error: "Gemini API key not configured" }, 500, origin);
    const auth = request.headers.get("Authorization") || "";
    let user;
    try {
      user = await verifyFirebaseToken(auth.replace(/^Bearer\s+/i, ""), env.FIREBASE_PROJECT_ID || FIREBASE_PROJECT_ID_DEFAULT);
    } catch (e) {
      return jsonRes({ error: "Not signed in: " + e.message }, 401, origin);
    }
    const raw = await request.text();
    if (raw.length > 200000) return jsonRes({ error: "Conversation too long. Start a new chat." }, 413, origin);
    const { contents, context, tools } = JSON.parse(raw);
    // The app sends its own tool list (so new tools only need an app update). Fall back to the built-in list.
    const decls = Array.isArray(tools) && tools.length && tools.length <= 30 && tools.every((t) => t && typeof t.name === "string" && /^[a-z_]{1,40}$/.test(t.name)) ? tools : AGENT_TOOLS;
    if (!Array.isArray(contents) || !contents.length) return jsonRes({ error: "Missing contents" }, 400, origin);
    const model = env.AGENT_MODEL || "gemini-3.1-flash-lite";
    const gemRes = await geminiFetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${env.GEMINI_API_KEY}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: agentSystemPrompt(context || {}) }] },
        contents: contents.slice(-40),
        tools: [{ functionDeclarations: decls }],
        toolConfig: { functionCallingConfig: { mode: "AUTO" } },
        generationConfig: { temperature: 0.2, maxOutputTokens: 2048 }
      })
    });
    const gem = await gemRes.json();
    if (!gemRes.ok) throw new Error(gem.error?.message || "Gemini API error");
    const cand = gem.candidates?.[0];
    if (!cand?.content) return jsonRes({ error: "No answer from the model (" + (cand?.finishReason || gem.promptFeedback?.blockReason || "unknown") + ")" }, 502, origin);
    console.log("[agent]", user.sub, cand.finishReason, (cand.content.parts || []).map((p) => p.functionCall ? "call:" + p.functionCall.name : "text").join(","));
    // Return the model turn verbatim: Gemini needs its parts (incl. thought signatures) echoed back next round
    return jsonRes({ success: true, content: cand.content, finishReason: cand.finishReason }, 200, origin);
  } catch (e) {
    console.error("Agent error:", e);
    return jsonRes({ error: e.message }, 500, origin);
  }
}
export {
  worker_default as default
};
