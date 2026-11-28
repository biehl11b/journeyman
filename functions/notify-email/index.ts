// TradeStart: emails a copy of an in-app message.
// Called by the database (private.on_note_email) right after a message is
// created, with a shared secret. Sends through the Coastline Code mailbox.
import nodemailer from "npm:nodemailer@6.9.16";

const APP_URL = "https://biehl11b.github.io/journeyman/";
const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

const mail = nodemailer.createTransport({
  host: Deno.env.get("SMTP_HOST"),
  port: Number(Deno.env.get("SMTP_PORT") || 465),
  secure: true,
  auth: { user: Deno.env.get("SMTP_USER"), pass: Deno.env.get("SMTP_PASS") },
});

Deno.serve(async (req) => {
  const secret = Deno.env.get("WEBHOOK_SECRET");
  if (!secret || req.headers.get("x-tradestart-secret") !== secret) return new Response("not allowed", { status: 401 });
  let m: { to?: string; name?: string; title?: string; body?: string; reply_to?: string; long?: boolean };
  try { m = await req.json(); } catch { return new Response("bad request", { status: 400 }); }
  if (!m.to || !m.title) return new Response("missing fields", { status: 400 });

  const first = (m.name || "").trim().split(/\s+/)[0];
  const title = String(m.title).slice(0, 160), body = String(m.body || "").slice(0, m.long ? 2400 : 400);
  const text = `${first ? "Hi " + first + ",\n\n" : ""}${title}\n${body}\n\nOpen TradeStart: ${APP_URL}\n\n` +
    "You get this because email copies are on in TradeStart. To stop them, open Account > Notifications in the app.\n" +
    "TradeStart by Coastline Code LLC, Pass Christian, MS";
  const html = `<div style="font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.5;color:#1d2427;max-width:520px">
  ${first ? `<p>Hi ${esc(first)},</p>` : ""}
  <p style="font-size:19px;font-weight:bold;margin:0 0 6px">${esc(title)}</p>
  <p style="margin:0 0 20px;white-space:pre-wrap">${esc(body)}</p>
  <p><a href="${APP_URL}" style="background:#B04512;color:#fff;text-decoration:none;padding:12px 20px;border-radius:8px;display:inline-block;font-weight:bold">Open TradeStart</a></p>
  <p style="font-size:13px;color:#5b6468;margin-top:28px">You get this because email copies are on in TradeStart. To stop them, open Account &gt; Notifications in the app.<br>TradeStart by Coastline Code LLC, Pass Christian, MS</p></div>`;
  try {
    const replyTo = m.reply_to && /^[^\s@<>]+@[^\s@<>]+$/.test(m.reply_to) ? m.reply_to : undefined;
    await mail.sendMail({ from: `"TradeStart" <${Deno.env.get("SMTP_USER")}>`, to: m.to, replyTo, subject: title, text, html });
    return new Response("sent");
  } catch (e) {
    console.error("send failed", String(e));
    return new Response("send failed", { status: 502 });
  }
});
