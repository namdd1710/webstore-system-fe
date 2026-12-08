import { z } from 'zod';

export const ORDER_REQUEST_STATUSES = [
  'new',
  'contacted',
  'quoted',
  'converted',
  'rejected',
  'spam',
] as const;
export const CONTACT_REQUEST_STATUSES = ['new', 'replied', 'closed', 'spam'] as const;
const REQUEST_STATUSES = [...ORDER_REQUEST_STATUSES, 'replied', 'closed'] as const;

export type RequestKind = 'order' | 'contact';
export type RequestStatus = (typeof REQUEST_STATUSES)[number];

export const requestStatusLabels: Record<RequestStatus, string> = {
  new: 'Mới',
  contacted: 'Đã liên hệ',
  quoted: 'Đã báo giá',
  converted: 'Đã chốt',
  rejected: 'Từ chối',
  replied: 'Đã phản hồi',
  closed: 'Đã đóng',
  spam: 'Spam',
};

export function requestStatuses(kind: RequestKind): readonly RequestStatus[] {
  return kind === 'order' ? ORDER_REQUEST_STATUSES : CONTACT_REQUEST_STATUSES;
}

export function requestPermission(kind: RequestKind, action: 'read' | 'update' | 'delete') {
  return `${kind === 'order' ? 'order_request' : 'contact_request'}:${action}`;
}

export function editableRequestStatuses(
  kind: RequestKind,
  currentStatus: RequestStatus,
): readonly RequestStatus[] {
  if (kind === 'contact') return CONTACT_REQUEST_STATUSES;
  const transitions: Partial<Record<RequestStatus, readonly RequestStatus[]>> = {
    new: ['contacted', 'rejected', 'spam'],
    contacted: ['quoted', 'rejected', 'spam'],
    quoted: ['converted', 'rejected', 'spam'],
  };
  return [currentStatus, ...(transitions[currentStatus] ?? [])];
}

const requestUpdateSchema = z.object({
  status: z.enum(REQUEST_STATUSES),
  adminNote: z.string().max(4000, 'Ghi chú không được vượt quá 4.000 ký tự.'),
});
const orderRequestUpdateSchema = requestUpdateSchema.extend({
  assignedToId: z.string().min(1, 'Vui lòng chọn người phụ trách hợp lệ.').nullable().optional(),
});

export type RequestUpdateValues = z.infer<typeof orderRequestUpdateSchema>;

export function requestFormSchema(kind: RequestKind, currentStatus: RequestStatus) {
  const schema = kind === 'order' ? orderRequestUpdateSchema : requestUpdateSchema;
  return schema.refine(
    ({ status }) => editableRequestStatuses(kind, currentStatus).includes(status),
    { path: ['status'], message: 'Không thể chuyển sang trạng thái này.' },
  );
}
