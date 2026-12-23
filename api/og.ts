import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = process.env.VITE_SUPABASE_URL;
const SUPABASE_KEY = process.env.VITE_SUPABASE_ANON_KEY;

const BOT_UA =
  /(facebookexternalhit|Facebot|twitterbot|Twitterbot|TelegramBot|WhatsApp|Slackbot|Discordbot|LinkedInBot|bingbot|Googlebot|Applebot|crawler|spider|bot)/i;

function escapeHtml(text: string): string {
  return String(text ?? "").replace(/[&<>"']/g, (m) => {
    const map: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return map[m];
  });
}

function buildOgHtml(params: {
  publicId: string;
  senderName: string;
  recipientName: string;
  message: string;
  siteUrl: string;
}): string {
  const { publicId, senderName, recipientName, message, siteUrl } = params;
  const title = `Une surprise de Noël pour ${recipientName} !`;
  const description = `${senderName} t'a préparé un message spécial. Ouvre ce lien pour découvrir ta surprise.`;
  const url = `${siteUrl}/greeting/${publicId}`;
  const image = `${siteUrl}/icon.png`;

  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta property="og:title" content="${escapeHtml(title)}" />
  <meta property="og:description" content="${escapeHtml(description)}" />
  <meta property="og:url" content="${escapeHtml(url)}" />
  <meta property="og:type" content="website" />
  <meta property="og:image" content="${escapeHtml(image)}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${escapeHtml(title)}" />
  <meta name="twitter:description" content="${escapeHtml(description)}" />
  <meta name="twitter:image" content="${escapeHtml(image)}" />
  <title>${escapeHtml(title)}</title>
</head>
<body>
  <h1>${escapeHtml(title)}</h1>
  <p>${escapeHtml(description)}</p>
  <p>Message de <strong>${escapeHtml(senderName)}</strong> :</p>
  <p style="font-style:italic">${escapeHtml(message)}</p>
  <a href="${escapeHtml(url)}">Voir le message complet</a>
</body>
</html>`;
}

async function fetchGreeting(publicId: string): Promise<{
  sender_name: string;
  recipient_name: string;
  message: string;
} | null> {
  if (!SUPABASE_URL || !SUPABASE_KEY) return null;
  try {
    const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);
    const { data } = await supabase
      .from("greetings")
      .select("sender_name, recipient_name, message")
      .eq("public_id", publicId)
      .eq("is_active", true)
      .single();
    return data ?? null;
  } catch {
    return null;
  }
}

function isBot(userAgent: string | undefined): boolean {
  if (!userAgent) return false;
  return BOT_UA.test(userAgent);
}

export default async function OgHandler(req: any, res: any): Promise<void> {
  const publicId = req.query?.id ?? req.query?.publicId;
  const siteUrl = process.env.VERCEL_URL
    ? `https://${process.env.VERCEL_URL}`
    : req.headers?.origin ?? "https://christmassday.vercel.app";

  if (!isBot(req.headers?.["user-agent"])) {
    res.writeHead(302, { Location: `/greeting/${publicId}` });
    res.end();
    return;
  }

  let senderName = "Quelqu’un";
  let recipientName = "toi";
  let message = "Que cette fête remplisse ton cœur de joie.";

  if (publicId) {
    const g = await fetchGreeting(String(publicId));
    if (g) {
      senderName = g.sender_name;
      recipientName = g.recipient_name;
      message = g.message ?? message;
    }
  }

  const html = buildOgHtml({
    publicId: String(publicId ?? ""),
    senderName,
    recipientName,
    message,
    siteUrl,
  });

  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=300");
  res.writeHead(200);
  res.end(html);
}
