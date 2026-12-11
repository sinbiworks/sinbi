type Credentials = { email: string; password: string };
type SessionUser = { email: string };
type SuccessResponse = { ok: true };

export type ContactAttachment = { filename: string; content: string };

type ContactMail = {
  reply_to: string;
  message: string;
  request_id: string;
  attachments: ContactAttachment[];
};

export type Inquiry = {
  id: number;
  title: string;
  date: string;
  status: "답변 대기" | "답변 완료";
};

export type InquiryOverview = {
  inquiries: Inquiry[];
  total_count: number;
  waiting_count: number;
};

export type TitanicSummary = {
  steps: string[];
  train_count: number;
  test_count: number;
  survivor_count: number;
  survival_rate: number;
  model_accuracies: { name: string; accuracy: number }[];
};

export type TitanicPassenger = {
  sex: "female" | "male";
  age: number;
  passenger_class: number;
};

type ApiRequests = {
  "/login": Credentials;
  "/logout": Record<string, never>;
  "/chat": { question: string };
  "/contact-mail": ContactMail;
  "/titanic/predict": TitanicPassenger;
};

export type ApiResponses = {
  "/login": SessionUser;
  "/logout": SuccessResponse;
  "/me": SessionUser;
  "/session": SessionUser | null;
  "/admin/inquiries": Inquiry[];
  "/admin/inquiries/overview": InquiryOverview;
  "/chat": { answer: string };
  "/contact-mail": SuccessResponse;
  "/titanic": TitanicSummary;
  "/titanic/predict": { survives: boolean };
};

export type ApiPath = keyof ApiResponses;
export type ApiArgs<Path extends ApiPath> = Path extends keyof ApiRequests ? [body: ApiRequests[Path]] : [];

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isSessionUser(value: unknown): value is SessionUser {
  return isRecord(value) && typeof value.email === "string" && value.email.length > 0;
}

function isSuccessResponse(value: unknown): value is SuccessResponse {
  return isRecord(value) && value.ok === true;
}

function isInquiryList(value: unknown): value is Inquiry[] {
  return Array.isArray(value) && value.every((inquiry: unknown) =>
    isRecord(inquiry) && typeof inquiry.id === "number" && typeof inquiry.title === "string" &&
    typeof inquiry.date === "string" && (inquiry.status === "답변 대기" || inquiry.status === "답변 완료"),
  );
}

export const responseValidators: { [Path in ApiPath]: (value: unknown) => value is ApiResponses[Path] } = {
  "/login": isSessionUser,
  "/logout": isSuccessResponse,
  "/me": isSessionUser,
  "/session": (value): value is SessionUser | null => value === null || isSessionUser(value),
  "/admin/inquiries": isInquiryList,
  "/admin/inquiries/overview": (value): value is InquiryOverview =>
    isRecord(value) && isInquiryList(value.inquiries) &&
    typeof value.total_count === "number" && typeof value.waiting_count === "number",
  "/chat": (value): value is ApiResponses["/chat"] => isRecord(value) && typeof value.answer === "string",
  "/contact-mail": isSuccessResponse,
  "/titanic": (value): value is TitanicSummary =>
    isRecord(value) && Array.isArray(value.steps) && value.steps.every((step) => typeof step === "string") &&
    typeof value.train_count === "number" && typeof value.test_count === "number" &&
    typeof value.survivor_count === "number" && typeof value.survival_rate === "number" &&
    Array.isArray(value.model_accuracies) && value.model_accuracies.every((model: unknown) =>
      isRecord(model) && typeof model.name === "string" && typeof model.accuracy === "number",
    ),
  "/titanic/predict": (value): value is ApiResponses["/titanic/predict"] =>
    isRecord(value) && typeof value.survives === "boolean",
};
