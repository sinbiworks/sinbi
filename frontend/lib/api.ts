const API_BASE = (process.env.NEXT_PUBLIC_API_BASE ?? "/api").replace(/\/$/, "");

export class ApiError extends Error {
  constructor(public readonly status: number, message: string) {
    super(message);
  }
}

export async function api<T>(path: string, body?: unknown): Promise<T> {
  let response: Response;

  try {
    response = await fetch(`${API_BASE}${path}`, {
      method: body === undefined ? "GET" : "POST",
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      credentials: "include",
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new Error("백엔드에 연결할 수 없습니다.");
  }

  if (!response.ok) {
    const errorBody = await response.json().catch(() => null);
    const detail =
      typeof errorBody?.detail === "string"
        ? errorBody.detail
        : response.status >= 500
          ? "백엔드에 연결할 수 없습니다. 서버가 실행 중인지 확인하세요."
          : "요청에 실패했습니다.";
    throw new ApiError(response.status, detail);
  }

  try {
    return (await response.json()) as T;
  } catch {
    throw new Error("백엔드 응답을 읽을 수 없습니다. API 주소를 확인하세요.");
  }
}
