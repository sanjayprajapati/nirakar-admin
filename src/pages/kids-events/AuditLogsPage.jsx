import React, { useEffect, useState } from 'react';
import { kidsEventsApi } from '../../api/kidsEvents.api';
import { useToast } from '../../components/ui/ToastContext';
import { formatDateTime } from '../../utils/helpers';

const ACTION_OPTIONS = [
  'EVENT_CREATED',
  'EVENT_UPDATED',
  'EVENT_ARCHIVED',
  'REGISTRATION_APPROVED',
  'REGISTRATION_REJECTED',
  'REGISTRATION_CANCELLED',
  'PARTICIPANT_CHECKED_IN',
  'PAYMENT_MANUALLY_VERIFIED',
];

export default function AuditLogsPage() {
  const { showToast } = useToast();
  const [events, setEvents] = useState([]);
  const [logs, setLogs] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);

  const [filters, setFilters] = useState({
    eventId: '',
    action: '',
    page: 1,
  });

  useEffect(() => {
    kidsEventsApi
      .listAdminEvents({ limit: 50 })
      .then((res) => setEvents(res.data?.data || []))
      .catch(() => {});
  }, []);

  const loadLogs = async () => {
    setLoading(true);
    try {
      const params = { page: filters.page, limit: 25 };
      if (filters.eventId) params.eventId = filters.eventId;
      if (filters.action) params.action = filters.action;
      const res = await kidsEventsApi.getAuditLogs(params);
      setLogs(res.data?.data || []);
      setPagination(res.data?.pagination || { page: 1, pages: 1, total: 0 });
    } catch (err) {
      showToast(err.friendlyMessage || 'Audit Logs लोड नहीं हो सके।', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLogs();
  }, [filters.eventId, filters.action, filters.page]);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Admin Audit Logs</h1>
          <p className="text-muted">
            किस Admin ने कब, किस रिकॉर्ड पर क्या बदलाव किया — संपूर्ण सुरक्षा लॉग ({pagination.total})
          </p>
        </div>
      </div>

      <div className="card filter-bar">
        <div className="filter-grid">
          <select
            value={filters.eventId}
            onChange={(e) => setFilters((p) => ({ ...p, eventId: e.target.value, page: 1 }))}
          >
            <option value="">सभी Events</option>
            {events.map((ev) => (
              <option key={ev._id} value={ev._id}>
                {ev.title}
              </option>
            ))}
          </select>

          <select
            value={filters.action}
            onChange={(e) => setFilters((p) => ({ ...p, action: e.target.value, page: 1 }))}
          >
            <option value="">सभी Actions</option>
            {ACTION_OPTIONS.map((act) => (
              <option key={act} value={act}>
                {act}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="card">
        <div className="table-responsive">
          <table className="table">
            <thead>
              <tr>
                <th>Time</th>
                <th>Admin Actor</th>
                <th>Action</th>
                <th>Summary</th>
                <th>Resource</th>
                <th>IP Address</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="6" className="text-center">
                    लोड हो रहा है...
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan="6" className="text-center text-muted">
                    कोई Audit Log उपलब्ध नहीं है।
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log._id}>
                    <td className="text-xs">{formatDateTime(log.createdAt)}</td>
                    <td>
                      <strong>{log.actor?.name || log.actor?.email || 'Admin'}</strong>
                      <div className="text-xs text-muted">{log.actorRole}</div>
                    </td>
                    <td>
                      <code className="tag-pill">{log.action}</code>
                    </td>
                    <td>{log.summary}</td>
                    <td className="text-xs">
                      {log.resourceType}
                      <div className="text-muted">{String(log.resourceId || '').slice(-8)}</div>
                    </td>
                    <td className="text-xs text-muted">{log.ip || '—'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {pagination.pages > 1 && (
          <div className="pagination-bar">
            <button
              type="button"
              className="btn btn-outline btn-sm"
              disabled={pagination.page <= 1}
              onClick={() => setFilters((p) => ({ ...p, page: p.page - 1 }))}
            >
              ← Prev
            </button>
            <span>
              Page {pagination.page} of {pagination.pages}
            </span>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              disabled={pagination.page >= pagination.pages}
              onClick={() => setFilters((p) => ({ ...p, page: p.page + 1 }))}
            >
              Next →
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
