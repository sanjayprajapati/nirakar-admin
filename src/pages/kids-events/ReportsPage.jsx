import React, { useEffect, useState } from 'react';
import { kidsEventsApi } from '../../api/kidsEvents.api';
import { useToast } from '../../components/ui/ToastContext';
import { downloadBlobFile } from '../../utils/helpers';

export default function ReportsPage() {
  const { showToast } = useToast();
  const [events, setEvents] = useState([]);

  const [regFilter, setRegFilter] = useState({ eventId: '', status: '' });
  const [payFilter, setPayFilter] = useState({ eventId: '', status: '' });
  const [downloadingReg, setDownloadingReg] = useState(false);
  const [downloadingPay, setDownloadingPay] = useState(false);

  useEffect(() => {
    kidsEventsApi
      .listAdminEvents({ limit: 50 })
      .then((res) => setEvents(res.data?.data || []))
      .catch(() => {});
  }, []);

  const handleExportRegistrations = async () => {
    setDownloadingReg(true);
    try {
      const params = {};
      if (regFilter.eventId) params.eventId = regFilter.eventId;
      if (regFilter.status) params.status = regFilter.status;
      const res = await kidsEventsApi.exportRegistrationsCsv(params);
      downloadBlobFile(res.data, `kids-event-registrations-${Date.now()}.csv`);
      showToast('Registrations CSV डाउनलोड हो गई है।', 'success');
    } catch (err) {
      showToast(err.friendlyMessage || 'CSV एक्सपोर्ट विफल रहा।', 'error');
    } finally {
      setDownloadingReg(false);
    }
  };

  const handleExportPayments = async () => {
    setDownloadingPay(true);
    try {
      const params = {};
      if (payFilter.eventId) params.eventId = payFilter.eventId;
      if (payFilter.status) params.status = payFilter.status;
      const res = await kidsEventsApi.exportPaymentsCsv(params);
      downloadBlobFile(res.data, `kids-event-payments-${Date.now()}.csv`);
      showToast('Payments CSV डाउनलोड हो गई है।', 'success');
    } catch (err) {
      showToast(err.friendlyMessage || 'CSV एक्सपोर्ट विफल रहा।', 'error');
    } finally {
      setDownloadingPay(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Reports & CSV Export</h1>
          <p className="text-muted">
            Excel / Google Sheets के लिए UTF-8 BOM युक्त CSV रिपोर्ट्स डाउनलोड करें
          </p>
        </div>
      </div>

      <div className="two-col-grid">
        {/* Registrations CSV Card */}
        <div className="card">
          <h3>📥 Registrations CSV Export</h3>
          <p className="text-xs text-muted" style={{ marginBottom: 14 }}>
            इसमें Registration Number, Child Name, DOB, Age Group, Guardian Mobile/Email, Selected Games, Fee, Payment Status, Approval Status और Check-in टाइम शामिल रहता है।
          </p>

          <div className="form-stack">
            <div className="form-group">
              <label>Filter by Event</label>
              <select
                value={regFilter.eventId}
                onChange={(e) => setRegFilter((p) => ({ ...p, eventId: e.target.value }))}
              >
                <option value="">सभी Events</option>
                {events.map((ev) => (
                  <option key={ev._id} value={ev._id}>
                    {ev.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>Filter by Status</label>
              <select
                value={regFilter.status}
                onChange={(e) => setRegFilter((p) => ({ ...p, status: e.target.value }))}
              >
                <option value="">सभी Status</option>
                <option value="approved">Approved</option>
                <option value="pending_approval">Pending Approval</option>
                <option value="payment_pending">Payment Pending</option>
                <option value="rejected">Rejected</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>

            <button
              type="button"
              className="btn btn-primary"
              disabled={downloadingReg}
              onClick={handleExportRegistrations}
            >
              {downloadingReg ? 'Generating CSV...' : 'Download Registrations CSV'}
            </button>
          </div>
        </div>

        {/* Payments CSV Card */}
        <div className="card">
          <h3>💳 Payments Ledger CSV Export</h3>
          <p className="text-xs text-muted" style={{ marginBottom: 14 }}>
            इसमें Payment ID, Registration Number, Event, Provider, Order ID, Payment ID, Amount, Currency, Status और Verified स्थिति शामिल रहती है।
          </p>

          <div className="form-stack">
            <div className="form-group">
              <label>Filter by Event</label>
              <select
                value={payFilter.eventId}
                onChange={(e) => setPayFilter((p) => ({ ...p, eventId: e.target.value }))}
              >
                <option value="">सभी Events</option>
                {events.map((ev) => (
                  <option key={ev._id} value={ev._id}>
                    {ev.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>Filter by Payment Status</label>
              <select
                value={payFilter.status}
                onChange={(e) => setPayFilter((p) => ({ ...p, status: e.target.value }))}
              >
                <option value="">सभी Status</option>
                <option value="paid">Paid</option>
                <option value="pending">Pending</option>
                <option value="created">Created</option>
                <option value="failed">Failed</option>
                <option value="refunded">Refunded</option>
              </select>
            </div>

            <button
              type="button"
              className="btn btn-primary"
              disabled={downloadingPay}
              onClick={handleExportPayments}
            >
              {downloadingPay ? 'Generating CSV...' : 'Download Payments CSV'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
