// Cloudflare Email Worker: hello@sinbiworks.com으로 온 메일을 개인 메일함으로 전달하고,
// 제목·보낸 사람을 백엔드(POST /api/inbound-mail)에 알려 사이트 '받은 메일' 목록에 쌓는다.
// 환경 변수: FORWARD_TO(전달받을 메일 주소), INBOUND_MAIL_URL(백엔드 주소), INBOUND_MAIL_SECRET(비밀값)

function decodeWords(value) {
  // "=?UTF-8?B?...?=" 처럼 인코딩된 제목(한글 등)을 읽을 수 있는 글자로 바꾼다.
  return value
    .replace(/\?=\s+=\?/g, "?==?")
    .replace(/=\?([^?]+)\?([BbQq])\?([^?]*)\?=/g, (word, charset, encoding, text) => {
      try {
        const bytes = encoding.toUpperCase() === "B"
          ? Uint8Array.from(atob(text), (char) => char.charCodeAt(0))
          : Uint8Array.from(
            text.replace(/_/g, " ").replace(/=([0-9A-Fa-f]{2})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16))),
            (char) => char.charCodeAt(0),
          );
        return new TextDecoder(charset).decode(bytes);
      } catch {
        return word;
      }
    });
}

function senderAddress(message) {
  const from = message.headers.get("from") || "";
  const match = from.match(/<([^<>\s]+@[^<>\s]+)>/) || from.match(/([^\s<>"]+@[^\s<>"]+)/);
  return match ? match[1] : message.from;
}

export default {
  async email(message, env) {
    await message.forward(env.FORWARD_TO);

    try {
      const response = await fetch(env.INBOUND_MAIL_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Inbound-Secret": env.INBOUND_MAIL_SECRET },
        body: JSON.stringify({
          subject: decodeWords(message.headers.get("subject") || "").slice(0, 300),
          from_email: senderAddress(message),
        }),
      });
      if (!response.ok) console.error("inbound-mail failed", response.status, await response.text());
    } catch (error) {
      console.error("inbound-mail error", error);
    }
  },
};
