import { timingSafeEqual } from "node:crypto";

type ContactMail = {
  reply_to: string;
  message: string;
  request_id: string;
  attachments: { filename: string; content: string }[];
};

Deno.serve(async (request) => {
  if (request.method !== "POST") {
    return new Response(null, { status: 405, headers: { Allow: "POST" } });
  }

  const key = Deno.env.get("CONTACT_MAIL_KEY");
  const apiKey = Deno.env.get("RESEND_API_KEY");
  const from = Deno.env.get("CONTACT_FROM_EMAIL");
  if (!key || !apiKey || !from) {
    return new Response(null, { status: 503 });
  }

  const encoder = new TextEncoder();
  const suppliedKey = encoder.encode(request.headers.get("x-contact-mail-key") ?? "");
  const expectedKey = encoder.encode(key);
  if (suppliedKey.length !== expectedKey.length || !timingSafeEqual(suppliedKey, expectedKey)) {
    return new Response(null, { status: 401 });
  }

  try {
    const data: ContactMail = await request.json();
    const result = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + apiKey,
        "Content-Type": "application/json",
        "Idempotency-Key": "contact-mail/" + data.request_id,
      },
      body: JSON.stringify({
        from,
        to: ["worksinbi@gmail.com"],
        reply_to: data.reply_to,
        subject: "[Sinbi] 새 문의",
        text: data.message,
        attachments: data.attachments,
      }),
      signal: AbortSignal.timeout(9000),
    });

    if (result.status === 429) return new Response(null, { status: 429 });
    if (!result.ok || typeof (await result.json()).id !== "string") {
      return new Response(null, { status: 502 });
    }
    return Response.json({ ok: true });
  } catch {
    return new Response(null, { status: 502 });
  }
});
