import React from 'react';

const LABELS = {
  draft: 'Draft',
  published: 'Published',
  registration_closed: 'Reg Closed',
  completed: 'Completed',
  archived: 'Archived',
  payment_pending: 'Payment Pending',
  pending_approval: 'Pending Approval',
  approved: 'Approved',
  rejected: 'Rejected',
  cancelled: 'Cancelled',
  not_required: 'Not Required',
  unpaid: 'Unpaid',
  pending: 'Pending',
  paid: 'Paid',
  failed: 'Failed',
  refunded: 'Refunded',
  created: 'Created',
};

export default function StatusBadge({ status }) {
  const key = String(status || 'unknown').toLowerCase();
  return <span className={`badge badge-${key}`}>{LABELS[key] || status}</span>;
}
