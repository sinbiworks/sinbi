type Credentials = { email: string; password: string };
export type SessionUser = { email: string; is_admin: boolean };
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

export type TitanicModelScores = {
  model_scores: { rank: number; name: string; accuracy: number }[];
  baseline_accuracy: number;
};

export type TitanicFeature = {
  name: string;
  label: string;
  data_type: "integer" | "float" | "string";
  scale: "nominal" | "ordinal" | "interval" | "ratio";
  missing_count: number;
  outlier_count: number | null;
};

export type TitanicDerivedFeature = Pick<TitanicFeature, "name" | "label" | "data_type" | "scale"> & {
  method: string | null;
};

export type FeatureUploadFile = { filename: string; content: string };

export type FeaturePreview = {
  row_count: number;
  column_count: number;
  columns: string[];
  rows: string[][];
};

export type FeatureSavedFile = {
  filename: string;
  size: number;
  preview: FeaturePreview | null;
  preview_error: string | null;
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
  "/feature/upload": { files: FeatureUploadFile[] };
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
  "/titanic/model-scores": TitanicModelScores;
  "/titanic/features": TitanicFeature[];
  "/titanic/derived-features": TitanicDerivedFeature[];
  "/titanic/predict": { survives: boolean };
  "/feature/upload": { saved_files: FeatureSavedFile[] };
};

export type ApiPath = keyof ApiResponses;
export type ApiArgs<Path extends ApiPath> = Path extends keyof ApiRequests ? [body: ApiRequests[Path]] : [];

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isSessionUser(value: unknown): value is SessionUser {
  return isRecord(value) && typeof value.email === "string" && value.email.length > 0
    && typeof value.is_admin === "boolean";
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

function isFeatureBase(feature: unknown): feature is Record<string, unknown> {
  return isRecord(feature) && typeof feature.name === "string" && typeof feature.label === "string" &&
    (feature.data_type === "integer" || feature.data_type === "float" || feature.data_type === "string") &&
    (feature.scale === "nominal" || feature.scale === "ordinal" || feature.scale === "interval" || feature.scale === "ratio");
}

function isTitanicFeatureList(value: unknown): value is TitanicFeature[] {
  return Array.isArray(value) && value.every((feature: unknown) =>
    isFeatureBase(feature) && typeof feature.missing_count === "number" &&
    (feature.outlier_count === null || typeof feature.outlier_count === "number"),
  );
}

function isTitanicDerivedFeatureList(value: unknown): value is TitanicDerivedFeature[] {
  return Array.isArray(value) && value.every((feature: unknown) =>
    isFeatureBase(feature) && (feature.method === null || typeof feature.method === "string"),
  );
}

const isStringList = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((item: unknown) => typeof item === "string");

function isFeaturePreview(value: unknown): value is FeaturePreview {
  return isRecord(value) && typeof value.row_count === "number" && typeof value.column_count === "number" &&
    isStringList(value.columns) && Array.isArray(value.rows) && value.rows.every(isStringList);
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
  "/titanic/model-scores": (value): value is TitanicModelScores =>
    isRecord(value) && typeof value.baseline_accuracy === "number" &&
    Array.isArray(value.model_scores) && value.model_scores.every((score: unknown) =>
      isRecord(score) && typeof score.rank === "number" && typeof score.name === "string" &&
      typeof score.accuracy === "number",
    ),
  "/titanic/features": isTitanicFeatureList,
  "/titanic/derived-features": isTitanicDerivedFeatureList,
  "/titanic/predict": (value): value is ApiResponses["/titanic/predict"] =>
    isRecord(value) && typeof value.survives === "boolean",
  "/feature/upload": (value): value is ApiResponses["/feature/upload"] =>
    isRecord(value) && Array.isArray(value.saved_files) && value.saved_files.every((file: unknown) =>
      isRecord(file) && typeof file.filename === "string" && typeof file.size === "number" &&
      (file.preview === null || isFeaturePreview(file.preview)) &&
      (file.preview_error === null || typeof file.preview_error === "string"),
    ),
};
