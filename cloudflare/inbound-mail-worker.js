// Cloudflare Email Worker: hello@sinbiworks.com으로 온 메일을 개인 메일함으로 전달하고,
// 제목·보낸 사람을 백엔드(POST /api/inbound-mail)에 알려 사이트 '받은 메일' 목록에 쌓는다.
// game@sinbiworks.com으로 온 메일은 전달하지 않고 원본을 백엔드로 보내 게임 관리자 '아침 보고'에 쌓는다.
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

const GAME_REPORT_EMAIL = "game@sinbiworks.com";
const RAW_LIMIT = 2 * 1024 * 1024;

async function rawBase64(message) {
  // 원본 메일(MIME)을 base64로 바꾼다. 본문 해석은 백엔드가 한다.
  const bytes = new Uint8Array(await new Response(message.raw).arrayBuffer());
  let binary = "";
  for (let index = 0; index < bytes.length; index += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(index, index + 0x8000));
  }
  return btoa(binary);
}

export default {
  async email(message, env) {
    // game@로 온 개발일지는 사이트에서만 보므로 개인 메일함으로 전달하지 않는다.
    const isGameReport = message.to.toLowerCase() === GAME_REPORT_EMAIL;
    if (isGameReport && message.rawSize > RAW_LIMIT) {
      message.setReject("Message too large");
      return;
    }
    if (!isGameReport) await message.forward(env.FORWARD_TO);

    try {
      const payload = {
        subject: decodeWords(message.headers.get("subject") || "").slice(0, 300),
        from_email: senderAddress(message),
        to_email: message.to,
      };
      if (isGameReport) payload.raw_base64 = await rawBase64(message);
      const response = await fetch(env.INBOUND_MAIL_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Inbound-Secret": env.INBOUND_MAIL_SECRET },
        body: JSON.stringify(payload),
      });
      if (!response.ok) console.error("inbound-mail failed", response.status, await response.text());
    } catch (error) {
      console.error("inbound-mail error", error);
    }
  },
};
