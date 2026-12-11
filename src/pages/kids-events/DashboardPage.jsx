import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { kidsEventsApi } from '../../api/kidsEvents.api';
import StatusBadge from '../../components/ui/StatusBadge';
import { formatCurrency, formatDateTime } from '../../utils/helpers';

export default function DashboardPage() {
  const [events, setEvents] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState('');
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    kidsEventsApi
      .listAdminEvents({ limit: 50 })
      .then((res) => setEvents(res.data?.data || []))
      .catch(() => {});
  }, []);

  const loadDashboard = async (eventId = '') => {
    setLoading(true);
    setError('');
    try {
      const params = eventId ? { eventId } : {};
      const res = await kidsEventsApi.getDashboard(params);
      setStats(res.data?.data || null);
    } catch (err) {
      setError(err.friendlyMessage || 'डैशबोर्ड डेटा लोड नहीं हो सका।');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard(selectedEventId);
  }, [selectedEventId]);

  const regMap = {};
  (stats?.registrations || []).forEach((r) => {
    regMap[r._id] = r.count;
  });
  const totalRegistrations = Object.values(regMap).reduce((a, b) => a + b, 0);

  const payMap = {};
  (stats?.payments || []).forEach((p) => {
    payMap[p._id] = p;
  });
  const paidRevenue = payMap.paid?.amount || 0;
  const paidCount = payMap.paid?.count || 0;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Kids Events Dashboard</h1>
          <p className="text-muted">इवेंट्स, रजिस्ट्रेशन, अप्रूवल और पेमेंट का संक्षिप्त विवरण</p>
        </div>
        <div className="header-actions">
          <select
            className="select-input"
            value={selectedEventId}
            onChange={(e) => setSelectedEventId(e.target.value)}
          >
            <option value="">सभी Events (All Events)</option>
            {events.map((ev) => (
              <option key={ev._id} value={ev._id}>
                {ev.title}
              </option>
            ))}
          </select>
          <Link to="/events" className="btn btn-primary">
            + Manage Events
          </Link>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <div className="card">लोड हो रहा है...</div>
      ) : (
        <>
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-label">Active Events</div>
              <div className="stat-value">{stats?.totalActiveEvents ?? 0}</div>
              <div className="stat-sub">Non-archived events</div>
            </div>

            <div className="stat-card">
              <div className="stat-label">Total Registrations</div>
              <div className="stat-value">{totalRegistrations}</div>
              <div className="stat-sub">
                Approved: <strong>{regMap.approved || 0}</strong> | Pending Approval:{' '}
                <strong>{regMap.pending_approval || 0}</strong>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-label">Verified Payments</div>
              <div className="stat-value">{formatCurrency(paidRevenue)}</div>
              <div className="stat-sub">
                Paid Orders: <strong>{paidCount}</strong> | Pending:{' '}
                <strong>{payMap.pending?.count || 0}</strong>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-label">Payment Pending Regs</div>
              <div className="stat-value">{regMap.payment_pending || 0}</div>
              <div className="stat-sub">
                Rejected/Cancelled: {(regMap.rejected || 0) + (regMap.cancelled || 0)}
              </div>
            </div>
          </div>

          <div className="quick-links-bar">
            <Link to="/registrations" className="btn btn-outline">
              👧 Registrations & Approvals
            </Link>
            <Link to="/check-in" className="btn btn-outline">
              ✅ Gate Check-in Desk
            </Link>
            <Link to="/payments" className="btn btn-outline">
              💳 Payment Ledger
            </Link>
            <Link to="/reports" className="btn btn-outline">
              📥 Download CSV Reports
            </Link>
          </div>

          <div className="two-col-grid">
            <div className="card">
              <div className="card-header">
                <h3>हालिया Registrations</h3>
                <Link to="/registrations" className="link-sm">
                  सभी देखें →
                </Link>
              </div>
              <div className="table-responsive">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Reg No.</th>
                      <th>Child</th>
                      <th>Fee</th>
                      <th>Payment</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(stats?.recentRegistrations || []).length === 0 ? (
                      <tr>
                        <td colSpan="5" className="text-center text-muted">
                          कोई रजिस्ट्रेशन उपलब्ध नहीं है।
                        </td>
                      </tr>
                    ) : (
                      stats.recentRegistrations.map((r) => (
                        <tr key={r._id}>
                          <td>
                            <strong>{r.registrationNumber}</strong>
                            <div className="text-xs text-muted">{r.event?.title}</div>
                          </td>
                          <td>{r.participant?.fullName}</td>
                          <td>{formatCurrency(r.amountDue)}</td>
                          <td>
                            <StatusBadge status={r.paymentStatus} />
                          </td>
                          <td>
                            <StatusBadge status={r.status} />
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="card">
              <div className="card-header">
                <h3>हालिया Payments</h3>
                <Link to="/payments" className="link-sm">
                  सभी देखें →
                </Link>
              </div>
              <div className="table-responsive">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Event</th>
                      <th>Provider</th>
                      <th>Amount</th>
                      <th>Status</th>
                      <th>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(stats?.recentPayments || []).length === 0 ? (
                      <tr>
                        <td colSpan="5" className="text-center text-muted">
                          कोई पेमेंट रिकॉर्ड उपलब्ध नहीं है।
                        </td>
                      </tr>
                    ) : (
                      stats.recentPayments.map((p) => (
                        <tr key={p._id}>
                          <td>{p.event?.title || '—'}</td>
                          <td className="uppercase">{p.provider}</td>
                          <td>
                            <strong>{formatCurrency(p.amount, p.currency)}</strong>
                          </td>
                          <td>
                            <StatusBadge status={p.status} />
                          </td>
                          <td className="text-xs">{formatDateTime(p.createdAt)}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
