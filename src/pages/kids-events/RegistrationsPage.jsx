import React, { useEffect, useMemo, useState } from 'react';
import { kidsEventsApi } from '../../api/kidsEvents.api';
import StatusBadge from '../../components/ui/StatusBadge';
import { useToast } from '../../components/ui/ToastContext';
import {
  calculateAge,
  formatCurrency,
  formatDate,
  formatDateTime,
  getAgeGroup,
} from '../../utils/helpers';

export default function RegistrationsPage() {
  const { showToast } = useToast();
  const [events, setEvents] = useState([]);
  const [registrations, setRegistrations] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);

  // Filters
  const [filters, setFilters] = useState({
    eventId: '',
    status: '',
    paymentStatus: '',
    search: '',
    page: 1,
  });

  // Detail & Approval Modal
  const [selectedReg, setSelectedReg] = useState(null);
  const [adminNote, setAdminNote] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  // New Registration Desk Modal
  const [createOpen, setCreateOpen] = useState(false);
  const [regForm, setRegForm] = useState({
    eventId: '',
    childName: '',
    dateOfBirth: '',
    school: '',
    guardianName: '',
    guardianMobile: '',
    guardianEmail: '',
    guardianAddress: '',
    selectedGames: [],
    consent: true,
  });
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    kidsEventsApi
      .listAdminEvents({ limit: 50 })
      .then((res) => setEvents(res.data?.data || []))
      .catch(() => {});
  }, []);

  const loadRegistrations = async () => {
    setLoading(true);
    try {
      const params = { page: filters.page, limit: 20 };
      if (filters.eventId) params.eventId = filters.eventId;
      if (filters.status) params.status = filters.status;
      if (filters.paymentStatus) params.paymentStatus = filters.paymentStatus;
      if (filters.search.trim()) params.search = filters.search.trim();

      const res = await kidsEventsApi.listRegistrations(params);
      setRegistrations(res.data?.data || []);
      setPagination(res.data?.pagination || { page: 1, pages: 1, total: 0 });
    } catch (err) {
      showToast(err.friendlyMessage || 'Registrations लोड नहीं हो सके।', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRegistrations();
  }, [filters.eventId, filters.status, filters.paymentStatus, filters.page]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setFilters((prev) => ({ ...prev, page: 1 }));
    loadRegistrations();
  };

  const openDetailModal = async (regId) => {
    try {
      const res = await kidsEventsApi.getRegistration(regId);
      const data = res.data?.data;
      setSelectedReg(data);
      setAdminNote(data?.adminNote || '');
    } catch (err) {
      showToast(err.friendlyMessage || 'डिटेल लोड नहीं हो सकी।', 'error');
    }
  };

  const handleStatusUpdate = async (status) => {
    if (!selectedReg) return;
    if ((status === 'rejected' || status === 'cancelled') && !adminNote.trim()) {
      showToast('Reject या Cancel करने के लिए Admin Note में कारण लिखें।', 'error');
      return;
    }

    setActionLoading(true);
    try {
      await kidsEventsApi.updateRegistrationStatus(selectedReg._id, {
        status,
        adminNote: adminNote.trim(),
      });
      showToast(`Registration को ${status.toUpperCase()} कर दिया गया है।`, 'success');
      setSelectedReg(null);
      loadRegistrations();
    } catch (err) {
      showToast(err.friendlyMessage || 'Status अपडेट नहीं हो सका।', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleCreateDummyOrder = async (registrationId) => {
    setActionLoading(true);
    try {
      const res = await kidsEventsApi.createDummyPaymentOrder(registrationId);
      const orderId = res.data?.data?.order?.id;
      showToast(`Dummy Payment Order (${orderId}) बन गया है।`, 'success');
      openDetailModal(registrationId);
      loadRegistrations();
    } catch (err) {
      showToast(err.friendlyMessage || 'Dummy order नहीं बन सका।', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  // New Registration Desk Logic (Age Validation 8-12 & 13-17 + Max 3 Games)
  const selectedEventObj = useMemo(
    () => events.find((e) => e._id === regForm.eventId) || null,
    [events, regForm.eventId]
  );

  const computedAge = useMemo(() => calculateAge(regForm.dateOfBirth), [regForm.dateOfBirth]);
  const computedAgeGroup = useMemo(() => getAgeGroup(computedAge), [computedAge]);

  const eligibleGames = useMemo(() => {
    if (!selectedEventObj) return [];
    return (selectedEventObj.games || []).filter((g) => {
      if (!g.isActive) return false;
      if (!computedAgeGroup) return true;
      return (g.ageGroups || []).includes(computedAgeGroup);
    });
  }, [selectedEventObj, computedAgeGroup]);

  const maxGamesLimit = selectedEventObj?.maxGamesPerChild || 3;

  const toggleSelectGame = (gameId) => {
    setRegForm((prev) => {
      const exists = prev.selectedGames.includes(gameId);
      if (exists) {
        return {
          ...prev,
          selectedGames: prev.selectedGames.filter((id) => id !== gameId),
        };
      }
      if (prev.selectedGames.length >= maxGamesLimit) {
        showToast(`अधिकतम ${maxGamesLimit} गेम ही चुने जा सकते हैं।`, 'error');
        return prev;
      }
      return {
        ...prev,
        selectedGames: [...prev.selectedGames, gameId],
      };
    });
  };

  const estimatedFee = useMemo(() => {
    if (!selectedEventObj || !selectedEventObj.paymentRequired) return 0;
    return (selectedEventObj.games || [])
      .filter((g) => regForm.selectedGames.includes(g._id))
      .reduce((sum, g) => sum + Number(g.fee || 0), 0);
  }, [selectedEventObj, regForm.selectedGames]);

  const handleCreateRegistrationSubmit = async (e) => {
    e.preventDefault();
    if (!regForm.eventId) {
      showToast('कृपया पहले Published Event चुनें।', 'error');
      return;
    }
    if (!computedAgeGroup) {
      showToast('बच्चे की आयु 8–12 या 13–17 वर्ष के बीच होनी चाहिए।', 'error');
      return;
    }
    if (regForm.selectedGames.length === 0) {
      showToast('कम से कम 1 गेम चुनें।', 'error');
      return;
    }
    if (regForm.selectedGames.length > maxGamesLimit) {
      showToast(`अधिकतम ${maxGamesLimit} गेम ही चुने जा सकते हैं।`, 'error');
      return;
    }

    setCreating(true);
    try {
      const res = await kidsEventsApi.createRegistration({
        eventId: regForm.eventId,
        participant: {
          fullName: regForm.childName.trim(),
          dateOfBirth: regForm.dateOfBirth,
          school: regForm.school.trim(),
        },
        guardian: {
          fullName: regForm.guardianName.trim(),
          mobile: regForm.guardianMobile.trim(),
          email: regForm.guardianEmail.trim(),
          address: regForm.guardianAddress.trim(),
        },
        selectedGames: regForm.selectedGames,
        consent: true,
      });

      const regNo = res.data?.data?.registrationNumber;
      showToast(`Registration सफल! Reg No: ${regNo}`, 'success');
      setCreateOpen(false);
      setRegForm({
        eventId: '',
        childName: '',
        dateOfBirth: '',
        school: '',
        guardianName: '',
        guardianMobile: '',
        guardianEmail: '',
        guardianAddress: '',
        selectedGames: [],
        consent: true,
      });
      loadRegistrations();
    } catch (err) {
      showToast(err.friendlyMessage || 'Registration विफल रहा।', 'error');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Registrations & Approvals</h1>
          <p className="text-muted">
            कुल रिकॉर्ड: <strong>{pagination.total}</strong> | बच्चों का रजिस्ट्रेशन, भुगतान स्थिति और Approve/Reject/Cancel प्रबंधन
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => setCreateOpen(true)}
        >
          + New Child Registration
        </button>
      </div>

      {/* Filters */}
      <div className="card filter-bar">
        <form onSubmit={handleSearchSubmit} className="filter-grid">
          <input
            type="text"
            placeholder="Search Reg No, Child Name, Mobile..."
            value={filters.search}
            onChange={(e) => setFilters((p) => ({ ...p, search: e.target.value }))}
          />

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
            <option value="">सभी Reg Status</option>
            <option value="payment_pending">Payment Pending</option>
            <option value="pending_approval">Pending Approval</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
            <option value="cancelled">Cancelled</option>
          </select>

          <select
            value={filters.paymentStatus}
            onChange={(e) =>
              setFilters((p) => ({ ...p, paymentStatus: e.target.value, page: 1 }))
            }
          >
            <option value="">सभी Payment Status</option>
            <option value="unpaid">Unpaid</option>
            <option value="pending">Pending</option>
            <option value="paid">Paid</option>
            <option value="not_required">Not Required</option>
          </select>

          <button type="submit" className="btn btn-outline">
            Search
          </button>
        </form>
      </div>

      {/* Table */}
      <div className="card">
        <div className="table-responsive">
          <table className="table">
            <thead>
              <tr>
                <th>Reg Number</th>
                <th>Child & Age</th>
                <th>Guardian</th>
                <th>Games</th>
                <th>Fee / Payment</th>
                <th>Status</th>
                <th>Check-in</th>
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
              ) : registrations.length === 0 ? (
                <tr>
                  <td colSpan="8" className="text-center text-muted">
                    कोई रजिस्ट्रेशन नहीं मिला।
                  </td>
                </tr>
              ) : (
                registrations.map((r) => (
                  <tr key={r._id}>
                    <td>
                      <strong>{r.registrationNumber}</strong>
                      <div className="text-xs text-muted">{r.event?.title}</div>
                    </td>
                    <td>
                      <div>{r.participant?.fullName}</div>
                      <span className="tag-pill">{r.participant?.ageGroup} yrs</span>
                    </td>
                    <td>
                      <div>{r.guardian?.fullName}</div>
                      <div className="text-xs text-muted">{r.guardian?.mobile}</div>
                    </td>
                    <td>
                      {(r.selectedGames || []).map((g) => (
                        <div key={g._id || g.code} className="text-xs">
                          • {g.name}
                        </div>
                      ))}
                    </td>
                    <td>
                      <div>
                        <strong>{formatCurrency(r.amountDue, r.currency)}</strong>
                      </div>
                      <StatusBadge status={r.paymentStatus} />
                    </td>
                    <td>
                      <StatusBadge status={r.status} />
                    </td>
                    <td>
                      {r.checkedInAt ? (
                        <span className="text-xs text-success">
                          ✅ {formatDateTime(r.checkedInAt)}
                        </span>
                      ) : (
                        <span className="text-xs text-muted">Not yet</span>
                      )}
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => openDetailModal(r._id)}
                      >
                        Manage
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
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

      {/* Registration Detail & Approval Modal */}
      {selectedReg && (
        <div className="modal-overlay">
          <div className="modal modal-lg">
            <div className="modal-header">
              <h2>Registration: {selectedReg.registrationNumber}</h2>
              <button
                type="button"
                className="btn-icon"
                onClick={() => setSelectedReg(null)}
              >
                ✕
              </button>
            </div>

            <div className="modal-body">
              <div className="detail-grid">
                <div className="detail-box">
                  <h4>Child Details</h4>
                  <p>
                    <strong>Name:</strong> {selectedReg.participant?.fullName}
                  </p>
                  <p>
                    <strong>DOB:</strong> {formatDate(selectedReg.participant?.dateOfBirth)} (
                    {selectedReg.participant?.ageGroup} yrs)
                  </p>
                  <p>
                    <strong>School:</strong> {selectedReg.participant?.school || '—'}
                  </p>
                  <p>
                    <strong>Check-in Code:</strong>{' '}
                    <code className="code-highlight">{selectedReg.checkInCode}</code>
                  </p>
                </div>

                <div className="detail-box">
                  <h4>Guardian Details</h4>
                  <p>
                    <strong>Name:</strong> {selectedReg.guardian?.fullName}
                  </p>
                  <p>
                    <strong>Mobile:</strong> {selectedReg.guardian?.mobile}
                  </p>
                  <p>
                    <strong>Email:</strong> {selectedReg.guardian?.email || '—'}
                  </p>
                  <p>
                    <strong>Address:</strong> {selectedReg.guardian?.address || '—'}
                  </p>
                </div>
              </div>

              <div className="detail-box" style={{ marginTop: 12 }}>
                <h4>Status & Payment</h4>
                <div className="status-summary-row">
                  <span>
                    Registration Status: <StatusBadge status={selectedReg.status} />
                  </span>
                  <span>
                    Payment Status: <StatusBadge status={selectedReg.paymentStatus} />
                  </span>
                  <span>
                    Amount Due:{' '}
                    <strong>{formatCurrency(selectedReg.amountDue, selectedReg.currency)}</strong>
                  </span>
                </div>

                {selectedReg.amountDue > 0 && selectedReg.paymentStatus !== 'paid' && (
                  <div className="alert alert-info" style={{ marginTop: 10 }}>
                    <div>
                      <strong>Dummy Payment Order:</strong> यदि अभी तक पेमेंट ऑर्डर नहीं बना है, तो नीचे से Dummy Order बनाएँ और फिर Payments पेज से Verify करें।
                    </div>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      style={{ marginTop: 8 }}
                      disabled={actionLoading}
                      onClick={() => handleCreateDummyOrder(selectedReg._id)}
                    >
                      + Create Dummy Payment Order
                    </button>
                  </div>
                )}
              </div>

              <div className="form-group" style={{ marginTop: 14 }}>
                <label>Admin Note (Approve / Reject / Cancel के लिए टिप्पणी)</label>
                <textarea
                  rows="2"
                  value={adminNote}
                  onChange={(e) => setAdminNote(e.target.value)}
                  placeholder="उदाहरण: Verified documents and fee receipt..."
                />
              </div>
            </div>

            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-success"
                disabled={actionLoading}
                onClick={() => handleStatusUpdate('approved')}
              >
                ✅ Approve
              </button>
              <button
                type="button"
                className="btn btn-danger"
                disabled={actionLoading}
                onClick={() => handleStatusUpdate('rejected')}
              >
                ❌ Reject
              </button>
              <button
                type="button"
                className="btn btn-outline"
                disabled={actionLoading}
                onClick={() => handleStatusUpdate('cancelled')}
              >
                Cancel Reg
              </button>
            </div>
          </div>
        </div>
      )}

      {/* New Child & Guardian Registration Modal */}
      {createOpen && (
        <div className="modal-overlay">
          <div className="modal modal-lg">
            <div className="modal-header">
              <h2>New Child & Guardian Registration</h2>
              <button type="button" className="btn-icon" onClick={() => setCreateOpen(false)}>
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateRegistrationSubmit} className="modal-body">
              <div className="form-group">
                <label>Select Published Event *</label>
                <select
                  value={regForm.eventId}
                  onChange={(e) =>
                    setRegForm((p) => ({
                      ...p,
                      eventId: e.target.value,
                      selectedGames: [],
                    }))
                  }
                  required
                >
                  <option value="">-- Event चुनें --</option>
                  {events
                    .filter((ev) => ev.status === 'published')
                    .map((ev) => (
                      <option key={ev._id} value={ev._id}>
                        {ev.title} (Max {ev.maxGamesPerChild} games)
                      </option>
                    ))}
                </select>
              </div>

              <div className="form-grid-2" style={{ marginTop: 12 }}>
                <div className="form-group">
                  <label>Child Full Name *</label>
                  <input
                    type="text"
                    value={regForm.childName}
                    onChange={(e) => setRegForm((p) => ({ ...p, childName: e.target.value }))}
                    placeholder="Aarav Sharma"
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Date of Birth * (Age 8–17 only)</label>
                  <input
                    type="date"
                    value={regForm.dateOfBirth}
                    onChange={(e) =>
                      setRegForm((p) => ({
                        ...p,
                        dateOfBirth: e.target.value,
                        selectedGames: [],
                      }))
                    }
                    required
                  />
                  {regForm.dateOfBirth && (
                    <div className="text-xs" style={{ marginTop: 4 }}>
                      {computedAgeGroup ? (
                        <span className="text-success">
                          ✅ आयु: {computedAge} वर्ष | पात्र वर्ग (Age Group):{' '}
                          <strong>{computedAgeGroup}</strong>
                        </span>
                      ) : (
                        <span className="text-danger">
                          ❌ आयु: {computedAge} वर्ष — केवल 8–12 और 13–17 वर्ष के बच्चे पात्र हैं।
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div className="form-group">
                  <label>School Name</label>
                  <input
                    type="text"
                    value={regForm.school}
                    onChange={(e) => setRegForm((p) => ({ ...p, school: e.target.value }))}
                    placeholder="School Name"
                  />
                </div>

                <div className="form-group">
                  <label>Guardian Full Name *</label>
                  <input
                    type="text"
                    value={regForm.guardianName}
                    onChange={(e) => setRegForm((p) => ({ ...p, guardianName: e.target.value }))}
                    placeholder="Parent / Guardian Name"
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Guardian Mobile *</label>
                  <input
                    type="tel"
                    value={regForm.guardianMobile}
                    onChange={(e) =>
                      setRegForm((p) => ({ ...p, guardianMobile: e.target.value }))
                    }
                    placeholder="9876543210"
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Guardian Email</label>
                  <input
                    type="email"
                    value={regForm.guardianEmail}
                    onChange={(e) =>
                      setRegForm((p) => ({ ...p, guardianEmail: e.target.value }))
                    }
                    placeholder="parent@example.com"
                  />
                </div>
              </div>

              <div className="form-group" style={{ marginTop: 10 }}>
                <label>Address</label>
                <input
                  type="text"
                  value={regForm.guardianAddress}
                  onChange={(e) =>
                    setRegForm((p) => ({ ...p, guardianAddress: e.target.value }))
                  }
                  placeholder="City / Address"
                />
              </div>

              {/* Game Selection (Max 3 Games) */}
              {selectedEventObj && (
                <div style={{ marginTop: 14 }}>
                  <label>
                    Select Games (Selected: {regForm.selectedGames.length} / {maxGamesLimit} max) *
                  </label>
                  {eligibleGames.length === 0 ? (
                    <p className="text-muted text-sm">
                      इस आयु वर्ग के लिए कोई सक्रिय गेम उपलब्ध नहीं है।
                    </p>
                  ) : (
                    <div className="game-select-grid">
                      {eligibleGames.map((g) => {
                        const checked = regForm.selectedGames.includes(g._id);
                        return (
                          <label
                            key={g._id}
                            className={`game-select-card ${checked ? 'selected' : ''}`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleSelectGame(g._id)}
                            />
                            <div>
                              <strong>{g.name}</strong> ({g.code})
                              <div className="text-xs text-muted">
                                Fee: {formatCurrency(g.fee, selectedEventObj.currency)} | Age:{' '}
                                {(g.ageGroups || []).join(', ')}
                              </div>
                            </div>
                          </label>
                        );
                      })}
                    </div>
                  )}

                  <div className="fee-banner">
                    कुल देय शुल्क (Estimated Fee):{' '}
                    <strong>{formatCurrency(estimatedFee, selectedEventObj.currency)}</strong>
                  </div>
                </div>
              )}

              <div style={{ marginTop: 12 }}>
                <label className="checkbox-pill">
                  <input
                    type="checkbox"
                    checked={regForm.consent}
                    onChange={(e) => setRegForm((p) => ({ ...p, consent: e.target.checked }))}
                    required
                  />
                  <span>Guardian Consent प्राप्त है (Mandatory)</span>
                </label>
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setCreateOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={creating}>
                  {creating ? 'Submitting...' : 'Submit Registration'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
