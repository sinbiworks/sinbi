import { AGENT_CHARACTERS, TEAM_ROLES } from "./team-roles";
import type { AgentCharacterId, TeamRoleId } from "./team-roles";

type Credentials = { email: string; password: string };
export type SessionUser = { email: string; is_admin: boolean };
type SuccessResponse = { ok: true };

export type ContactAttachment = { filename: string; content: string };

type ContactMail = {
  reply_to: string;
  subject: string;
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

export type AdminMail = {
  id: string;
  subject: string;
  from_email: string;
  received_at: string;
};

export type AdminMailList = { mails: AdminMail[] };

// 게임 관리자 페이지에 저장한 루틴 지시문. 저장만 하고 실행하지 않는다.
export type Routine = { id: string; title: string; content: string; updated_at: string };
export type RoutineList = { routines: Routine[] };
export type RoutineSave = { id: string | null; title: string; content: string };

// game@sinbiworks.com으로 받은 개발일지(아침 보고).
export type GameReport = {
  id: string;
  subject: string;
  from_email: string;
  body_html: string;
  body_text: string;
  received_at: string;
};
export type GameReportList = { reports: GameReport[] };

export type Student = {
  id: number;
  name: string;
  email: string;
  team: string;
  role: string;
  last_login_at: string | null;
};

export type StudentList = { students: Student[] };

export type TeamInviteRequest = { student_ids: number[]; request_id: string };

export type TeamInviteResult = { student_id: number; name: string; email: string; ok: boolean; message: string };

export type TeamInviteResponse = { results: TeamInviteResult[] };

export type PasswordChange = { current_password: string; new_password: string };

export type TeamAccess = { name: string; team: string };

export type WorkshopMember = {
  agent_name: string;
  role: TeamRoleId;
  character: AgentCharacterId;
  is_me: boolean;
  is_online: boolean;
  lounge_position: RoomPosition | null;
  workshop_position: RoomPosition | null;
};

// 라운지·작업장 그림(1672 × 941px) 기준 에이전트 발끝 위치와 상호작용 중인 물건 id.
export type RoomPosition = { x: number; y: number; spot: string | null };

export type WorkshopAgentRequest = { agent_name: string; role: TeamRoleId; character: AgentCharacterId };

export type LoungeCall = { id: string; agent_name: string; is_mine: boolean };

export type WorkshopRoleList = {
  members: WorkshopMember[];
  gathered: boolean;
  lounge_call: LoungeCall | null;
  // 관리자가 모았거나 접속한 팀원이 모두 원탁 의자에 앉으면 true다. 백엔드가 판단한다.
  chat_open: boolean;
};

// 작업장 원탁 채팅 메시지. 보낸 사람은 에이전트 이름으로만 보인다.
export type WorkshopMessage = { id: string; agent_name: string; body: string; is_mine: boolean; created_at: string };

export type WorkshopMessageList = { chat_open: boolean; messages: WorkshopMessage[] };

export type AdminSendMail = {
  to: string;
  subject: string;
  message: string;
  request_id: string;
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

export type TitanicHandling =
  | "keep" | "fill_mean" | "fill_median" | "fill_mode" | "drop_missing_rows" | "remove_outliers" | "clip_outliers"
  | "binning" | "standardize" | "label_encode" | "one_hot_encode" | "extract";

export type TitanicPreprocessRequest = { features: { name: string; handling: TitanicHandling }[] };

export type TitanicPreprocessResult = {
  row_count_before: number;
  row_count_after: number;
  column_count: number;
  missing_count_after: number;
  excluded_features: { name: string; label: string }[];
  feature_results: {
    name: string;
    label: string;
    handling: TitanicHandling;
    missing_before: number;
    missing_after: number;
    outlier_before: number | null;
    outlier_after: number | null;
    result_columns: string[];
  }[];
  preview: { column_total: number; columns: string[]; rows: string[][] };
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

export type CrimeMapMetricKey = "crime_count" | "crime_per_10k" | "arrest_count" | "cctv_count" | "population";

export type CrimeMap = {
  metrics: { key: CrimeMapMetricKey; label: string }[];
  colors: string[];
  districts: {
    name: string;
    rings: number[][][];
    values: Record<CrimeMapMetricKey, number>;
    levels: Record<CrimeMapMetricKey, number>;
  }[];
  police_stations: { name: string; district: string; latitude: number; longitude: number }[];
};

export type AllocationStrategyName = "equal" | "proportional" | "weighted" | "greedy" | "integer_programming";

export type AllocationSettingsRequest = {
  year: number;
  target_count: number;
  min_per_district: number;
  max_per_district: number;
  strategy: AllocationStrategyName;
};

export type DistrictAllocation = {
  district: string;
  allocated_count: number;
  allocation_level: number;
  cctv_count: number;
  current_arrest_rate: number;
  expected_arrest_rate: number;
};

export type AllocationOptimizationResponse = AllocationSettingsRequest & {
  district_count: number;
  current_arrest_rate: number;
  expected_arrest_rate: number;
  allocations: DistrictAllocation[];
};

type ApiRequests = {
  "/login": Credentials;
  "/logout": Record<string, never>;
  "/chat": { question: string };
  "/contact-mail": ContactMail;
  "/send-email": AdminSendMail;
  "/titanic/predict": TitanicPassenger;
  "/titanic/preprocess": TitanicPreprocessRequest;
  "/feature/upload": { files: FeatureUploadFile[] };
  "/seoul/allocation": AllocationSettingsRequest;
  "/workshop/agent": WorkshopAgentRequest;
  "/workshop/role": { role: TeamRoleId };
  "/admin/routines/save": RoutineSave;
  "/admin/routines/delete": { id: string };
  "/workshop/position": RoomPosition & { room: "lounge" | "workshop" };
  "/workshop/meeting": { gathered: boolean };
  "/workshop/lounge-call": Record<string, never>;
  "/workshop/messages/send": { body: string };
  "/admin/team-invites": TeamInviteRequest;
  "/account/password": PasswordChange;
};

export type ApiResponses = {
  "/login": SessionUser;
  "/logout": SuccessResponse;
  "/me": SessionUser;
  "/session": SessionUser | null;
  "/admin/inquiries": Inquiry[];
  "/admin/inquiries/overview": InquiryOverview;
  "/admin/mails": AdminMailList;
  "/admin/students": StudentList;
  "/admin/routines": RoutineList;
  "/admin/game-reports": GameReportList;
  "/admin/routines/save": SuccessResponse;
  "/admin/routines/delete": SuccessResponse;
  "/team-access": TeamAccess;
  "/workshop/agent": SuccessResponse;
  "/workshop/role": SuccessResponse;
  "/workshop/position": SuccessResponse;
  "/workshop/meeting": SuccessResponse;
  "/workshop/lounge-call": SuccessResponse;
  "/workshop/messages": WorkshopMessageList;
  "/workshop/messages/send": SuccessResponse;
  "/admin/team-invites": TeamInviteResponse;
  "/account/password": SuccessResponse;
  "/workshop/roles": WorkshopRoleList;
  "/chat": { answer: string };
  "/contact-mail": SuccessResponse;
  "/send-email": SuccessResponse;
  "/titanic": TitanicSummary;
  "/titanic/model-scores": TitanicModelScores;
  "/titanic/features": TitanicFeature[];
  "/titanic/derived-features": TitanicDerivedFeature[];
  "/titanic/predict": { survives: boolean };
  "/titanic/preprocess": TitanicPreprocessResult;
  "/feature/upload": { saved_files: FeatureSavedFile[] };
  "/cctv/map": CrimeMap;
  "/seoul/allocation": AllocationOptimizationResponse;
};

export type ApiPath = keyof ApiResponses;
export type ApiArgs<Path extends ApiPath> = Path extends keyof ApiRequests ? [body: ApiRequests[Path]] : [];

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNullableString(value: unknown): value is string | null {
  return value === null || typeof value === "string";
}

function isSessionUser(value: unknown): value is SessionUser {
  return isRecord(value) && typeof value.email === "string" && value.email.length > 0
    && typeof value.is_admin === "boolean";
}

const isRoomPosition = (value: unknown): value is RoomPosition | null =>
  value === null ||
  (isRecord(value) && typeof value.x === "number" && typeof value.y === "number" && (value.spot === null || typeof value.spot === "string"));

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

const TITANIC_HANDLINGS: TitanicHandling[] = [
  "keep", "fill_mean", "fill_median", "fill_mode", "drop_missing_rows", "remove_outliers", "clip_outliers",
  "binning", "standardize", "label_encode", "one_hot_encode", "extract",
];

export const isTitanicHandling = (value: unknown): value is TitanicHandling =>
  TITANIC_HANDLINGS.some((handling) => handling === value);

const isCountOrNull = (value: unknown) => value === null || typeof value === "number";

function isTitanicPreprocessResult(value: unknown): value is TitanicPreprocessResult {
  return isRecord(value) &&
    ["row_count_before", "row_count_after", "column_count", "missing_count_after"].every((key) => typeof value[key] === "number") &&
    Array.isArray(value.excluded_features) && value.excluded_features.every((feature: unknown) =>
      isRecord(feature) && typeof feature.name === "string" && typeof feature.label === "string",
    ) &&
    Array.isArray(value.feature_results) && value.feature_results.every((feature: unknown) =>
      isRecord(feature) && typeof feature.name === "string" && typeof feature.label === "string" &&
      isTitanicHandling(feature.handling) && typeof feature.missing_before === "number" &&
      typeof feature.missing_after === "number" && isCountOrNull(feature.outlier_before) &&
      isCountOrNull(feature.outlier_after) && isStringList(feature.result_columns),
    ) &&
    isRecord(value.preview) && typeof value.preview.column_total === "number" &&
    isStringList(value.preview.columns) && Array.isArray(value.preview.rows) && value.preview.rows.every(isStringList);
}

const CRIME_MAP_METRIC_KEYS: CrimeMapMetricKey[] = ["crime_count", "crime_per_10k", "arrest_count", "cctv_count", "population"];

const isNumberRecord = (value: unknown): value is Record<CrimeMapMetricKey, number> =>
  isRecord(value) && CRIME_MAP_METRIC_KEYS.every((key) => typeof value[key] === "number");

function isCrimeMap(value: unknown): value is CrimeMap {
  return isRecord(value) && isStringList(value.colors) &&
    Array.isArray(value.metrics) && value.metrics.every((metric: unknown) =>
      isRecord(metric) && CRIME_MAP_METRIC_KEYS.some((key) => key === metric.key) && typeof metric.label === "string",
    ) &&
    Array.isArray(value.districts) && value.districts.every((district: unknown) =>
      isRecord(district) && typeof district.name === "string" &&
      isNumberRecord(district.values) && isNumberRecord(district.levels) &&
      Array.isArray(district.rings) && district.rings.every((ring: unknown) =>
        Array.isArray(ring) && ring.every((point: unknown) =>
          Array.isArray(point) && point.length === 2 && point.every((coordinate: unknown) => typeof coordinate === "number"),
        ),
      ),
    ) &&
    Array.isArray(value.police_stations) && value.police_stations.every((station: unknown) =>
      isRecord(station) && typeof station.name === "string" && typeof station.district === "string" &&
      typeof station.latitude === "number" && typeof station.longitude === "number",
    );
}

export const responseValidators: { [Path in ApiPath]: (value: unknown) => value is ApiResponses[Path] } = {
  "/login": isSessionUser,
  "/logout": isSuccessResponse,
  "/me": isSessionUser,
  "/session": (value): value is SessionUser | null => value === null || isSessionUser(value),
  "/admin/inquiries": isInquiryList,
  "/admin/mails": (value): value is AdminMailList =>
    isRecord(value) && Array.isArray(value.mails) && value.mails.every((mail: unknown) =>
      isRecord(mail) && typeof mail.id === "string" && typeof mail.subject === "string" &&
      typeof mail.from_email === "string" && typeof mail.received_at === "string",
    ),
  "/admin/routines": (value): value is RoutineList =>
    isRecord(value) && Array.isArray(value.routines) && value.routines.every((routine: unknown) =>
      isRecord(routine) && typeof routine.id === "string" && typeof routine.title === "string" &&
      typeof routine.content === "string" && typeof routine.updated_at === "string",
    ),
  "/admin/game-reports": (value): value is GameReportList =>
    isRecord(value) && Array.isArray(value.reports) && value.reports.every((report: unknown) =>
      isRecord(report) && typeof report.id === "string" && typeof report.subject === "string" &&
      typeof report.from_email === "string" && typeof report.body_html === "string" &&
      typeof report.body_text === "string" && typeof report.received_at === "string",
    ),
  "/admin/routines/save": isSuccessResponse,
  "/admin/routines/delete": isSuccessResponse,
  "/admin/students": (value): value is StudentList =>
    isRecord(value) && Array.isArray(value.students) && value.students.every((student: unknown) =>
      isRecord(student) && typeof student.id === "number" && typeof student.name === "string" &&
      typeof student.email === "string" && typeof student.team === "string" &&
      typeof student.role === "string" && isNullableString(student.last_login_at),
    ),
  "/team-access": (value): value is TeamAccess =>
    isRecord(value) && typeof value.name === "string" && typeof value.team === "string",
  "/workshop/agent": isSuccessResponse,
  "/workshop/role": isSuccessResponse,
  "/workshop/position": isSuccessResponse,
  "/workshop/meeting": isSuccessResponse,
  "/workshop/lounge-call": isSuccessResponse,
  "/workshop/messages": (value): value is WorkshopMessageList =>
    isRecord(value) && typeof value.chat_open === "boolean" &&
    Array.isArray(value.messages) && value.messages.every((message: unknown) =>
      isRecord(message) && typeof message.id === "string" && typeof message.agent_name === "string" &&
      typeof message.body === "string" && typeof message.is_mine === "boolean" && typeof message.created_at === "string",
    ),
  "/workshop/messages/send": isSuccessResponse,
  "/admin/team-invites": (value): value is TeamInviteResponse =>
    isRecord(value) && Array.isArray(value.results) && value.results.every((result: unknown) =>
      isRecord(result) && typeof result.student_id === "number" && typeof result.name === "string" &&
      typeof result.email === "string" && typeof result.ok === "boolean" && typeof result.message === "string",
    ),
  "/account/password": isSuccessResponse,
  "/workshop/roles": (value): value is WorkshopRoleList =>
    isRecord(value) && typeof value.gathered === "boolean" && typeof value.chat_open === "boolean" &&
    (value.lounge_call === null || (isRecord(value.lounge_call) && typeof value.lounge_call.id === "string" &&
      typeof value.lounge_call.agent_name === "string" && typeof value.lounge_call.is_mine === "boolean")) &&
    Array.isArray(value.members) && value.members.every((member: unknown) =>
      isRecord(member) && typeof member.agent_name === "string" &&
      typeof member.is_me === "boolean" && typeof member.is_online === "boolean" && TEAM_ROLES.some((role) => role.id === member.role) &&
      isRoomPosition(member.lounge_position) && isRoomPosition(member.workshop_position) &&
      AGENT_CHARACTERS.some((character) => character.id === member.character),
    ),
  "/admin/inquiries/overview": (value): value is InquiryOverview =>
    isRecord(value) && isInquiryList(value.inquiries) &&
    typeof value.total_count === "number" && typeof value.waiting_count === "number",
  "/chat": (value): value is ApiResponses["/chat"] => isRecord(value) && typeof value.answer === "string",
  "/contact-mail": isSuccessResponse,
  "/send-email": isSuccessResponse,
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
  "/titanic/preprocess": isTitanicPreprocessResult,
  "/feature/upload": (value): value is ApiResponses["/feature/upload"] =>
    isRecord(value) && Array.isArray(value.saved_files) && value.saved_files.every((file: unknown) =>
      isRecord(file) && typeof file.filename === "string" && typeof file.size === "number" &&
      (file.preview === null || isFeaturePreview(file.preview)) &&
      (file.preview_error === null || typeof file.preview_error === "string"),
    ),
  "/cctv/map": isCrimeMap,
  "/seoul/allocation": (value): value is AllocationOptimizationResponse =>
    isRecord(value) && typeof value.strategy === "string" &&
    ["equal", "proportional", "weighted", "greedy", "integer_programming"].includes(value.strategy) &&
    ["year", "target_count", "min_per_district", "max_per_district", "district_count", "current_arrest_rate", "expected_arrest_rate"]
      .every((key) => typeof value[key] === "number") &&
    Array.isArray(value.allocations) && value.allocations.every((allocation: unknown) =>
      isRecord(allocation) && typeof allocation.district === "string" &&
      ["allocated_count", "allocation_level", "cctv_count", "current_arrest_rate", "expected_arrest_rate"]
        .every((key) => typeof allocation[key] === "number"),
    ),
};
