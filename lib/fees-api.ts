import { apiFetch } from "@/lib/fetch";

const API_ORIGIN =
  import.meta.env.VITE_API_ORIGIN ?? "http://localhost:3000";
const API_BASE_PATH = import.meta.env.VITE_API_BASE_PATH ?? "/api/v2";
const DEFAULT_API_BASE = `${API_ORIGIN}${API_BASE_PATH}`;

// ─── Types ────────────────────────────────────────────────────────────────────

export type FeeTypeKind = "ONE_TIME" | "RECURRING";
export type PaymentMethod = "CASH" | "BANK_TRANSFER" | "UPI" | "CHEQUE" | "OTHER";
export type FeePaymentStatus = "PENDING" | "PAID" | "PARTIAL" | "OVERDUE" | "WAIVED";

export interface FeeType {
  id: string;
  name: string;
  description: string | null;
  amount: string;
  isDonation: boolean;
  isParentBased: boolean;
  kind: FeeTypeKind;
  frequency: string | null;
  dueDay: number | null;
  targetClassIds: string[];
  academicYearId: string | null;
  startDate: string | null;
  endDate: string | null;
  status: "ACTIVE" | "INACTIVE";
  createdAt: string;
  _count?: { payments: number };
}

export interface FeePayment {
  id: string;
  virtual?: boolean;
  dueAmount: string;
  paidAmount: string | null;
  dueDate: string;
  paidAt: string | null;
  method: PaymentMethod | null;
  reference: string | null;
  notes: string | null;
  status: FeePaymentStatus;
  academicYearId: string | null;
  createdAt: string;
  student: { id: string; name: string; adno: string; class?: { id: string; name: string } | null };
  feeType: { id: string; name: string; kind: FeeTypeKind; isDonation?: boolean; isParentBased?: boolean };
  recordedBy?: string | null;
  collectedBy?: string | null;
}

export interface ReceiptData {
  id: string;
  dueAmount: string;
  paidAmount: string | null;
  dueDate: string;
  paidAt: string | null;
  method: PaymentMethod | null;
  reference: string | null;
  notes: string | null;
  status: FeePaymentStatus;
  student: { id: string; name: string; adno: string; class?: { name: string } | null };
  feeType: { id: string; name: string; kind: FeeTypeKind; isDonation?: boolean; isParentBased?: boolean };
  client: { name: string; arabicName: string | null; address: string | null; phone: string | null };
}

export interface StudentFeeSummary {
  studentId: string;
  feeTypes: (Pick<FeeType, "id" | "name" | "amount" | "kind" | "frequency" | "dueDay" | "isDonation" | "isParentBased"> & {
    overrideAmount?: number | null;
  })[];
  payments: Omit<FeePayment, "student">[];
  totalDue: number;
  totalPaid: number;
  pendingCount: number;
}

export interface StudentFeeOverride {
  id: string;
  studentId: string;
  feeTypeId: string;
  amount: number;
  notes?: string | null;
  updatedAt: string;
}

export interface PaymentsListResponse {
  total: number;
  skip: number;
  take: number;
  payments: FeePayment[];
}

export interface CreateFeeTypePayload {
  name: string;
  amount?: number;
  isDonation?: boolean;
  isParentBased?: boolean;
  kind: FeeTypeKind;
  description?: string;
  frequency?: string;
  dueDay?: number;
  targetClassIds?: string[];
  academicYearId?: string;
  startDate?: string;
  endDate?: string;
}

export interface RecordPaymentPayload {
  studentId: string;
  feeTypeId: string;
  paidAmount: number;
  dueAmount?: number;
  status?: FeePaymentStatus;
  dueDate?: string;
  method?: PaymentMethod;
  reference?: string;
  notes?: string;
  academicYearId?: string;
}

export interface UpdatePaymentPayload {
  status?: FeePaymentStatus;
  paidAmount?: number;
  dueAmount?: number;
  method?: PaymentMethod;
  reference?: string;
  notes?: string;
  paidAt?: string;
  collectedBy?: string;
}

export class FeesApiError extends Error {
  statusCode?: number;
  code?: string;
  constructor(message: string, opts?: { statusCode?: number; code?: string }) {
    super(message);
    this.name = "FeesApiError";
    this.statusCode = opts?.statusCode;
    this.code = opts?.code;
  }
}

// ─── Fee Types ────────────────────────────────────────────────────────────────

export const getFeeTypes = (clientId: string, token: string, academicYearId?: string, signal?: AbortSignal) =>
  apiFetch<FeeType[]>(`${DEFAULT_API_BASE}/${clientId}/fees/fee-types${academicYearId ? `?academicYearId=${academicYearId}` : ""}`, token, { signal });

export const createFeeType = (clientId: string, token: string, data: CreateFeeTypePayload, signal?: AbortSignal) =>
  apiFetch<FeeType>(`${DEFAULT_API_BASE}/${clientId}/fees/fee-types`, token, { method: "POST", body: JSON.stringify(data), signal });

export const updateFeeType = (clientId: string, token: string, id: string, data: Partial<CreateFeeTypePayload & { status?: string }>, signal?: AbortSignal) =>
  apiFetch<FeeType>(`${DEFAULT_API_BASE}/${clientId}/fees/fee-types/${id}`, token, { method: "PATCH", body: JSON.stringify(data), signal });

export const deleteFeeType = (clientId: string, token: string, id: string, signal?: AbortSignal) =>
  apiFetch<{ message: string }>(`${DEFAULT_API_BASE}/${clientId}/fees/fee-types/${id}`, token, { method: "DELETE", signal });

// ─── Payments ─────────────────────────────────────────────────────────────────

export interface GetPaymentsParams {
  feeTypeId?: string; studentId?: string; classId?: string;
  status?: FeePaymentStatus; academicYearId?: string;
  collectedBy?: string;
  skip?: number; take?: number; signal?: AbortSignal;
}

export const getPayments = (clientId: string, token: string, params: GetPaymentsParams = {}) => {
  const { signal, ...rest } = params;
  const q = new URLSearchParams();
  Object.entries(rest).forEach(([k, v]) => { if (v !== undefined) q.set(k, String(v)); });
  const qs = q.toString();
  return apiFetch<PaymentsListResponse>(`${DEFAULT_API_BASE}/${clientId}/fees/payments${qs ? `?${qs}` : ""}`, token, { signal });
};

export const recordPayment = (clientId: string, token: string, data: RecordPaymentPayload, signal?: AbortSignal) =>
  apiFetch<FeePayment>(`${DEFAULT_API_BASE}/${clientId}/fees/payments`, token, { method: "POST", body: JSON.stringify(data), signal });

export const updatePayment = (clientId: string, token: string, id: string, data: UpdatePaymentPayload, signal?: AbortSignal) =>
  apiFetch<FeePayment>(`${DEFAULT_API_BASE}/${clientId}/fees/payments/${id}`, token, { method: "PATCH", body: JSON.stringify(data), signal });

export const getPaymentReceipt = (clientId: string, token: string, id: string, signal?: AbortSignal) =>
  apiFetch<ReceiptData>(`${DEFAULT_API_BASE}/${clientId}/fees/payments/${id}/receipt`, token, { signal });

export const getStudentFees = (clientId: string, token: string, studentId: string, signal?: AbortSignal) =>
  apiFetch<StudentFeeSummary>(`${DEFAULT_API_BASE}/${clientId}/fees/student/${studentId}`, token, { signal });

export const getFeeSummary = (clientId: string, token: string, academicYearId?: string, signal?: AbortSignal) =>
  apiFetch<FeeSummaryResponse>(
    `${DEFAULT_API_BASE}/${clientId}/fees/summary${academicYearId ? `?academicYearId=${academicYearId}` : ""}`,
    token, { signal }
  );

export const cancelPayment = (clientId: string, token: string, id: string, reason?: string, signal?: AbortSignal) =>
  apiFetch<FeePayment>(`${DEFAULT_API_BASE}/${clientId}/fees/payments/${id}/cancel`, token, { method: "POST", body: JSON.stringify({ reason }), signal });

export const undoCancelPayment = (clientId: string, token: string, id: string, signal?: AbortSignal) =>
  apiFetch<FeePayment>(`${DEFAULT_API_BASE}/${clientId}/fees/payments/${id}/undo-cancel`, token, { method: "POST", signal });

export const generatePayments = (clientId: string, token: string, data: { feeTypeId: string; academicYearId?: string; classIds?: string[] }, signal?: AbortSignal) =>
  apiFetch<{ generated: number; total?: number; dueDate?: string; message?: string }>(
    `${DEFAULT_API_BASE}/${clientId}/fees/generate`, token, { method: "POST", body: JSON.stringify(data), signal }
  );

// ─── Student Fee Overrides (All Intervals) ──────────────────────────────────

export const getStudentFeeOverrides = (
  clientId: string,
  token: string,
  params: { feeTypeId?: string; studentId?: string } = {},
  signal?: AbortSignal,
) => {
  const q = new URLSearchParams();
  if (params.feeTypeId) q.set("feeTypeId", params.feeTypeId);
  if (params.studentId) q.set("studentId", params.studentId);
  const qs = q.toString();
  return apiFetch<StudentFeeOverride[]>(
    `${DEFAULT_API_BASE}/${clientId}/fees/student-overrides${qs ? `?${qs}` : ""}`,
    token,
    { signal },
  );
};

export const setStudentFeeOverride = (
  clientId: string,
  token: string,
  data: { studentId: string; feeTypeId: string; amount: number; notes?: string },
  signal?: AbortSignal,
) =>
  apiFetch<StudentFeeOverride & { updatedPayments: number }>(
    `${DEFAULT_API_BASE}/${clientId}/fees/student-overrides`,
    token,
    { method: "POST", body: JSON.stringify(data), signal },
  );

export const deleteStudentFeeOverride = (
  clientId: string,
  token: string,
  feeTypeId: string,
  studentId: string,
  signal?: AbortSignal,
) =>
  apiFetch<{ deleted: boolean; restoredAmount: number; updatedPayments: number }>(
    `${DEFAULT_API_BASE}/${clientId}/fees/student-overrides/${feeTypeId}/${studentId}`,
    token,
    { method: "DELETE", signal },
  );

// ─── Teacher → Admin Transactions ───────────────────────────────────────────

export interface FeeTransaction {
  id: string;
  amount: number;
  feeTypeId: string;
  date: string;
  teacherId: string;
  adminId: string;
  createdAt: string;
  updatedAt: string;
  teacher: { id: string; name: string };
  admin: { id: string; name: string };
  feeType: { id: string; name: string };
}

export interface TransactionsListResponse {
  total: number;
  skip: number;
  take: number;
  totalAmount: number;
  transactions: FeeTransaction[];
}

export interface CreateFeeTransactionPayload {
  amount: number;
  feeTypeId: string;
  date: string;
  teacherId: string;
  adminId: string;
}

export interface GetTransactionsParams {
  feeTypeId?: string;
  teacherId?: string;
  adminId?: string;
  fromDate?: string;
  toDate?: string;
  skip?: number;
  take?: number;
  signal?: AbortSignal;
}

export interface FeeSummaryResponse {
  byStatus: any[];
  byFeeType: any[];
  totals: {
    studentDue: number;
    studentCollected: number;
    studentPending: number;
    fromTeachers: number;
    teacherTransactionCount: number;
  };
}

export interface TransactionSummary {
  totalAmount: number;
  transactionCount: number;
  byTeacher: Array<{
    teacherId: string;
    teacherName: string | null;
    totalAmount: number;
    count: number;
  }>;
  byFeeType: Array<{
    feeTypeId: string;
    feeTypeName: string | null;
    totalAmount: number;
    count: number;
  }>;
}

export const getTransactions = (clientId: string, token: string, params: GetTransactionsParams = {}) => {
  const { signal, ...rest } = params;
  const q = new URLSearchParams();
  Object.entries(rest).forEach(([k, v]) => { if (v !== undefined) q.set(k, String(v)); });
  const qs = q.toString();
  return apiFetch<TransactionsListResponse>(
    `${DEFAULT_API_BASE}/${clientId}/fees/transactions${qs ? `?${qs}` : ""}`,
    token,
    { signal },
  );
};

export const createFeeTransaction = (
  clientId: string,
  token: string,
  data: CreateFeeTransactionPayload,
  signal?: AbortSignal,
) =>
  apiFetch<FeeTransaction>(
    `${DEFAULT_API_BASE}/${clientId}/fees/transactions`,
    token,
    { method: "POST", body: JSON.stringify(data), signal },
  );

export const deleteFeeTransaction = (clientId: string, token: string, id: string, signal?: AbortSignal) =>
  apiFetch<{ message: string }>(
    `${DEFAULT_API_BASE}/${clientId}/fees/transactions/${id}`,
    token,
    { method: "DELETE", signal },
  );

export const getTransactionSummary = (clientId: string, token: string, signal?: AbortSignal) =>
  apiFetch<TransactionSummary>(
    `${DEFAULT_API_BASE}/${clientId}/fees/transactions/summary`,
    token,
    { signal },
  );
