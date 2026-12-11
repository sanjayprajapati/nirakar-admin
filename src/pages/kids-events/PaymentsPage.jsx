import React, { useEffect, useState } from 'react';
import { kidsEventsApi } from '../../api/kidsEvents.api';
import StatusBadge from '../../components/ui/StatusBadge';
import { useToast } from '../../components/ui/ToastContext';
import { formatCurrency, formatDateTime } from '../../utils/helpers';

export default function PaymentsPage() {
  const { showToast } = useToast();
  const [events, setEvents] = useState([]);
  const [payments, setPayments] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);

  const [filters, setFilters] = useState({
    eventId: '',
    status: '',
    page: 1,
  });

  // Dummy Order Creation Box
  const [regIdInput, setRegIdInput] = useState('');
  const [creatingOrder, setCreatingOrder] = useState(false);

  // Manual Verify Modal
  const [verifyModal, setVerifyModal] = useState(null);
  const [providerPaymentId, setProviderPaymentId] = useState('');
  const [verifyReason, setVerifyReason] = useState('');
  const [verifying, setVerifying] = useState(false);

  useEffect(() => {
    kidsEventsApi
      .listAdminEvents({ limit: 50 })
      .then((res) => setEvents(res.data?.data || []))
      .catch(() => {});
  }, []);

  const loadPayments = async () => {
    setLoading(true);
    try {
      const params = { page: filters.page, limit: 20 };
      if (filters.eventId) params.eventId = filters.eventId;
      if (filters.status) params.status = filters.status;
      const res = await kidsEventsApi.listPayments(params);
      setPayments(res.data?.data || []);
      setPagination(res.data?.pagination || { page: 1, pages: 1, total: 0 });
    } catch (err) {
      showToast(err.friendlyMessage || 'Payments लोड नहीं हो सके।', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPayments();
  }, [filters.eventId, filters.status, filters.page]);

  const handleCreateDummyOrder = async (e) => {
    e.preventDefault();
    if (!regIdInput.trim()) return;
    setCreatingOrder(true);
    try {
      const res = await kidsEventsApi.createDummyPaymentOrder(regIdInput.trim());
      const order = res.data?.data?.order;
      showToast(`Dummy Order बना: ${order?.id} (No real money collected)`, 'success');
      setRegIdInput('');
      loadPayments();
    } catch (err) {
      showToast(err.friendlyMessage || 'Dummy Order नहीं बन सका।', 'error');
    } finally {
      setCreatingOrder(false);
    }
  };

  const openVerifyModal = (payment) => {
    setVerifyModal(payment);
    setProviderPaymentId(`DUMMY_PAY_${Date.now()}`);
    setVerifyReason('');
  };

  const handleManualVerify = async (e) => {
    e.preventDefault();
    if (verifyReason.trim().length < 8) {
      showToast('कृपया कम से कम 8 अक्षरों का स्पष्ट सत्यापन कारण (Reason) लिखें।', 'error');
      return;
    }

    setVerifying(true);
    try {
      await kidsEventsApi.manualVerifyPayment({
        paymentId: verifyModal._id,
        providerPaymentId: providerPaymentId.trim(),
        reason: verifyReason.trim(),
      });
      showToast('Payment को Verified & Paid मार्क कर दिया गया है।', 'success');
      setVerifyModal(null);
      loadPayments();
    } catch (err) {
      showToast(err.friendlyMessage || 'Verification विफल रहा।', 'error');
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Payments & Ledger</h1>
          <p className="text-muted">
            Dummy Payment Order बनाएँ, ट्रांज़ैक्शन लेजर देखें और राशि पुष्टि के बाद मैनुअल वेरिफाई करें
          </p>
        </div>
      </div>

      {/* Dummy Payment Order Generator */}
      <div className="card" style={{ marginBottom: 16 }}>
        <h3>Generate Dummy Payment Order</h3>
        <p className="text-xs text-muted" style={{ marginBottom: 10 }}>
          किसी Unpaid Registration का MongoDB Registration ID डालकर टेस्ट/डमी पेमेंट ऑर्डर जनरेट करें।
        </p>
        <form onSubmit={handleCreateDummyOrder} className="inline-form">
          <input
            type="text"
            placeholder="Registration MongoDB ID (e.g. 674a...)"
            value={regIdInput}
            onChange={(e) => setRegIdInput(e.target.value)}
            style={{ maxWidth: 380 }}
            required
          />
          <button type="submit" className="btn btn-primary" disabled={creatingOrder}>
            {creatingOrder ? 'Creating...' : 'Create Dummy Order'}
          </button>
        </form>
      </div>

      {/* Filters */}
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
            value={filters.status}
            onChange={(e) => setFilters((p) => ({ ...p, status: e.target.value, page: 1 }))}
          >
            <option value="">सभी Payment Status</option>
            <option value="created">Created</option>
            <option value="pending">Pending</option>
            <option value="paid">Paid</option>
            <option value="failed">Failed</option>
            <option value="refunded">Refunded</option>
          </select>
        </div>
      </div>

      {/* Ledger Table */}
      <div className="card">
        <div className="table-responsive">
          <table className="table">
            <thead>
              <tr>
                <th>Order / Payment ID</th>
                <th>Registration</th>
                <th>Event</th>
                <th>Provider</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Created At</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="8" className="text-center">
                    लोड हो रहा है...
                  </td>
                </tr>
              ) : payments.length === 0 ? (
                <tr>
                  <td colSpan="8" className="text-center text-muted">
                    कोई पेमेंट रिकॉर्ड उपलब्ध नहीं है।
                  </td>
                </tr>
              ) : (
                payments.map((p) => (
                  <tr key={p._id}>
                    <td>
                      <code className="text-xs">{p.providerOrderId || p._id}</code>
                      {p.providerPaymentId && (
                        <div className="text-xs text-muted">PayID: {p.providerPaymentId}</div>
                      )}
                    </td>
                    <td>
                      <strong>{p.registration?.registrationNumber || '—'}</strong>
                      <div className="text-xs text-muted">
                        {p.registration?.participant?.fullName} ({p.registration?.guardian?.mobile})
                      </div>
                    </td>
                    <td>{p.event?.title || '—'}</td>
                    <td className="uppercase">{p.provider}</td>
                    <td>
                      <strong>{formatCurrency(p.amount, p.currency)}</strong>
                    </td>
                    <td>
                      <StatusBadge status={p.status} />
                    </td>
                    <td className="text-xs">{formatDateTime(p.createdAt)}</td>
                    <td>
                      {p.status !== 'paid' && p.status !== 'refunded' ? (
                        <button
                          type="button"
                          className="btn btn-success btn-sm"
                          onClick={() => openVerifyModal(p)}
                        >
                          Verify Paid
                        </button>
                      ) : (
                        <span className="text-xs text-success">
                          {p.verified ? '✔ Verified' : '—'}
                        </span>
                      )}
                    </td>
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

      {/* Manual Verify Modal */}
      {verifyModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2>Manual Payment Verification</h2>
              <button
                type="button"
                className="btn-icon"
                onClick={() => setVerifyModal(null)}
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleManualVerify} className="modal-body">
              <div className="alert alert-info">
                Order: <strong>{verifyModal.providerOrderId}</strong> | Amount:{' '}
                <strong>{formatCurrency(verifyModal.amount, verifyModal.currency)}</strong>
                <div className="text-xs" style={{ marginTop: 4 }}>
                  ध्यान दें: यह क्रिया Audit Log में रिकॉर्ड होगी। राशि प्राप्त होने की पुष्टि के बाद ही सत्यापित करें।
                </div>
              </div>

              <div className="form-group" style={{ marginTop: 12 }}>
                <label>Reference / Provider Payment ID</label>
                <input
                  type="text"
                  value={providerPaymentId}
                  onChange={(e) => setProviderPaymentId(e.target.value)}
                  required
                />
              </div>

              <div className="form-group" style={{ marginTop: 12 }}>
                <label>Verification Reason (Min 8 chars) *</label>
                <textarea
                  rows="3"
                  value={verifyReason}
                  onChange={(e) => setVerifyReason(e.target.value)}
                  placeholder="उदाहरण: Cash/UPI receipt #104 verified at event counter"
                  required
                />
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setVerifyModal(null)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-success" disabled={verifying}>
                  {verifying ? 'Verifying...' : 'Confirm & Mark Paid'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
