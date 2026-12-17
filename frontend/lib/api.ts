import { isRecord, responseValidators } from "./api-contract";
import type { ApiArgs, ApiPath, ApiResponses } from "./api-contract";

export const API_BASE = (process.env.NEXT_PUBLIC_API_BASE ?? "/api").replace(/\/$/, "");

export class ApiError extends Error {
  constructor(public readonly status: number, message: string) {
    super(message);
  }
}

export async function api<Path extends ApiPath>(path: Path, ...[body]: ApiArgs<Path>): Promise<ApiResponses[Path]> {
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
    const errorBody: unknown = await response.json().catch(() => null);
    const detail =
      isRecord(errorBody) && typeof errorBody.detail === "string"
        ? errorBody.detail
        : response.status >= 500
          ? "백엔드에 연결할 수 없습니다. 서버가 실행 중인지 확인하세요."
          : "요청에 실패했습니다.";
    throw new ApiError(response.status, detail);
  }

  let data: unknown;
  try {
    data = await response.json();
  } catch {
    throw new Error("백엔드 응답을 읽을 수 없습니다. API 주소를 확인하세요.");
  }
  if (!responseValidators[path](data)) {
    throw new Error("백엔드 응답 형식이 올바르지 않습니다.");
  }
  return data;
}
