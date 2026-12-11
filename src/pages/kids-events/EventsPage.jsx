import React, { useEffect, useState } from 'react';
import { kidsEventsApi } from '../../api/kidsEvents.api';
import StatusBadge from '../../components/ui/StatusBadge';
import { useToast } from '../../components/ui/ToastContext';
import {
  formatCurrency,
  formatDateTime,
  slugify,
  toDateTimeLocalInput,
} from '../../utils/helpers';

const EMPTY_GAME = {
  name: '',
  code: '',
  description: '',
  ageGroups: ['8-12', '13-17'],
  capacity: 100,
  fee: 50,
  isActive: true,
  order: 1,
};

const EMPTY_EVENT = {
  title: '',
  slug: '',
  description: '',
  venue: '',
  startsAt: '',
  endsAt: '',
  registrationOpensAt: '',
  registrationClosesAt: '',
  ageGroups: ['8-12', '13-17'],
  maxGamesPerChild: 3,
  currency: 'INR',
  paymentRequired: true,
  approvalRequired: true,
  status: 'draft',
  games: [],
};

export default function EventsPage() {
  const { showToast } = useToast();
  const [events, setEvents] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);

  // Modal state for Event Create/Edit
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_EVENT);
  const [saving, setSaving] = useState(false);

  // Modal state for Event Stats
  const [statsModal, setStatsModal] = useState(null);

  const loadEvents = async () => {
    setLoading(true);
    try {
      const params = { limit: 50 };
      if (statusFilter) params.status = statusFilter;
      const res = await kidsEventsApi.listAdminEvents(params);
      setEvents(res.data?.data || []);
    } catch (err) {
      showToast(err.friendlyMessage || 'Events लोड नहीं हो सके।', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEvents();
  }, [statusFilter]);

  const openCreateModal = () => {
    setEditingId(null);
    setForm({
      ...EMPTY_EVENT,
      games: [{ ...EMPTY_GAME, code: 'GAME01', order: 1 }],
    });
    setModalOpen(true);
  };

  const openEditModal = (ev) => {
    setEditingId(ev._id);
    setForm({
      title: ev.title || '',
      slug: ev.slug || '',
      description: ev.description || '',
      venue: ev.venue || '',
      startsAt: toDateTimeLocalInput(ev.startsAt),
      endsAt: toDateTimeLocalInput(ev.endsAt),
      registrationOpensAt: toDateTimeLocalInput(ev.registrationOpensAt),
      registrationClosesAt: toDateTimeLocalInput(ev.registrationClosesAt),
      ageGroups: ev.ageGroups?.length ? ev.ageGroups : ['8-12', '13-17'],
      maxGamesPerChild: ev.maxGamesPerChild || 3,
      currency: ev.currency || 'INR',
      paymentRequired: Boolean(ev.paymentRequired),
      approvalRequired: Boolean(ev.approvalRequired),
      status: ev.status || 'draft',
      games: (ev.games || []).map((g, idx) => ({
        _id: g._id,
        name: g.name || '',
        code: g.code || '',
        description: g.description || '',
        ageGroups: g.ageGroups?.length ? g.ageGroups : ['8-12', '13-17'],
        capacity: g.capacity ?? '',
        fee: g.fee ?? 0,
        isActive: g.isActive !== false,
        order: g.order ?? idx + 1,
      })),
    });
    setModalOpen(true);
  };

  const toggleEventAgeGroup = (group) => {
    setForm((prev) => {
      const exists = prev.ageGroups.includes(group);
      const next = exists
        ? prev.ageGroups.filter((g) => g !== group)
        : [...prev.ageGroups, group];
      return { ...prev, ageGroups: next.length ? next : [group] };
    });
  };

  // Game subdocument handlers
  const addGameRow = () => {
    const nextNum = form.games.length + 1;
    setForm((prev) => ({
      ...prev,
      games: [
        ...prev.games,
        {
          ...EMPTY_GAME,
          code: `GAME0${nextNum}`,
          order: nextNum,
        },
      ],
    }));
  };

  const removeGameRow = (index) => {
    setForm((prev) => ({
      ...prev,
      games: prev.games.filter((_, idx) => idx !== index),
    }));
  };

  const updateGameRow = (index, field, value) => {
    setForm((prev) => {
      const updated = [...prev.games];
      updated[index] = { ...updated[index], [field]: value };
      return { ...prev, games: updated };
    });
  };

  const toggleGameAgeGroup = (index, group) => {
    setForm((prev) => {
      const updated = [...prev.games];
      const current = updated[index].ageGroups || [];
      const next = current.includes(group)
        ? current.filter((g) => g !== group)
        : [...current, group];
      updated[index] = {
        ...updated[index],
        ageGroups: next.length ? next : [group],
      };
      return { ...prev, games: updated };
    });
  };

  const handleSaveEvent = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.startsAt || !form.endsAt) {
      showToast('Event Title, Start Date और End Date अनिवार्य हैं।', 'error');
      return;
    }
    if (new Date(form.endsAt) <= new Date(form.startsAt)) {
      showToast('End Date हमेशा Start Date के बाद की होनी चाहिए।', 'error');
      return;
    }

    for (let i = 0; i < form.games.length; i++) {
      const g = form.games[i];
      if (!g.name.trim() || !g.code.trim()) {
        showToast(`Game #${i + 1} का Name और Code अनिवार्य है।`, 'error');
        return;
      }
    }

    const payload = {
      title: form.title.trim(),
      slug: slugify(form.slug || form.title),
      description: form.description.trim(),
      venue: form.venue.trim(),
      startsAt: new Date(form.startsAt).toISOString(),
      endsAt: new Date(form.endsAt).toISOString(),
      registrationOpensAt: form.registrationOpensAt
        ? new Date(form.registrationOpensAt).toISOString()
        : null,
      registrationClosesAt: form.registrationClosesAt
        ? new Date(form.registrationClosesAt).toISOString()
        : null,
      ageGroups: form.ageGroups,
      maxGamesPerChild: Math.min(Math.max(Number(form.maxGamesPerChild) || 3, 1), 3),
      currency: form.currency || 'INR',
      paymentRequired: Boolean(form.paymentRequired),
      approvalRequired: Boolean(form.approvalRequired),
      status: form.status,
      games: form.games.map((g, idx) => ({
        ...(g._id ? { _id: g._id } : {}),
        name: g.name.trim(),
        code: g.code.trim().toUpperCase(),
        description: g.description.trim(),
        ageGroups: g.ageGroups,
        capacity: g.capacity === '' || g.capacity === null ? null : Number(g.capacity),
        fee: Number(g.fee || 0),
        isActive: Boolean(g.isActive),
        order: Number(g.order ?? idx + 1),
      })),
    };

    setSaving(true);
    try {
      if (editingId) {
        await kidsEventsApi.updateEvent(editingId, payload);
        showToast('Event और Games सफलतापूर्वक अपडेट हो गए।', 'success');
      } else {
        await kidsEventsApi.createEvent(payload);
        showToast('नया Event सफलतापूर्वक बन गया।', 'success');
      }
      setModalOpen(false);
      loadEvents();
    } catch (err) {
      showToast(err.friendlyMessage || 'Event सेव करने में त्रुटि आई।', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickStatusChange = async (ev, nextStatus) => {
    if (nextStatus === 'archived') {
      const ok = window.confirm(
        `क्या आप वाकई "${ev.title}" को Archive करना चाहते हैं? इसके बाद यह पब्लिक को नहीं दिखेगा।`
      );
      if (!ok) return;
      try {
        await kidsEventsApi.archiveEvent(ev._id);
        showToast('Event को Archive कर दिया गया है।', 'success');
        loadEvents();
      } catch (err) {
        showToast(err.friendlyMessage || 'Archive विफल रहा।', 'error');
      }
      return;
    }

    try {
      await kidsEventsApi.updateEvent(ev._id, { status: nextStatus });
      showToast(`Event status अब "${nextStatus}" है।`, 'success');
      loadEvents();
    } catch (err) {
      showToast(err.friendlyMessage || 'Status अपडेट विफल रहा।', 'error');
    }
  };

  const openStatsModal = async (ev) => {
    try {
      const res = await kidsEventsApi.getEventStats(ev._id);
      setStatsModal(res.data?.data);
    } catch (err) {
      showToast(err.friendlyMessage || 'Stats लोड नहीं हो सके।', 'error');
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Events & Games Management</h1>
          <p className="text-muted">
            Event बनाएँ, Publish/Archive करें और प्रत्येक Event के अंदर Games, Fees, Age Group व Capacity सेट करें
          </p>
        </div>
        <div className="header-actions">
          <select
            className="select-input"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">सभी Status</option>
            <option value="draft">Draft</option>
            <option value="published">Published</option>
            <option value="registration_closed">Registration Closed</option>
            <option value="completed">Completed</option>
            <option value="archived">Archived</option>
          </select>
          <button type="button" className="btn btn-primary" onClick={openCreateModal}>
            + Create New Event
          </button>
        </div>
      </div>

      {loading ? (
        <div className="card">लोड हो रहा है...</div>
      ) : events.length === 0 ? (
        <div className="card text-center">
          <p className="text-muted">अभी कोई Event नहीं है। ऊपर "+ Create New Event" पर क्लिक करें।</p>
        </div>
      ) : (
        <div className="events-list">
          {events.map((ev) => (
            <div key={ev._id} className="card event-card">
              <div className="event-card-top">
                <div>
                  <div className="event-title-row">
                    <h3>{ev.title}</h3>
                    <StatusBadge status={ev.status} />
                  </div>
                  <div className="text-xs text-muted">
                    Slug: <code>{ev.slug}</code> | Venue: {ev.venue || 'N/A'} | Max Games/Child:{' '}
                    <strong>{ev.maxGamesPerChild}</strong> | Age Groups:{' '}
                    <strong>{(ev.ageGroups || []).join(', ')}</strong>
                  </div>
                  <div className="text-xs text-muted" style={{ marginTop: 4 }}>
                    Event: {formatDateTime(ev.startsAt)} से {formatDateTime(ev.endsAt)}
                  </div>
                </div>

                <div className="btn-group">
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => openEditModal(ev)}
                  >
                    ✏️ Edit & Games ({ev.games?.length || 0})
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => openStatsModal(ev)}
                  >
                    📈 Stats
                  </button>
                  {ev.status === 'draft' && (
                    <button
                      type="button"
                      className="btn btn-success btn-sm"
                      onClick={() => handleQuickStatusChange(ev, 'published')}
                    >
                      Publish
                    </button>
                  )}
                  {ev.status !== 'archived' && (
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => handleQuickStatusChange(ev, 'archived')}
                    >
                      Archive
                    </button>
                  )}
                </div>
              </div>

              {(ev.games || []).length > 0 && (
                <div className="table-responsive" style={{ marginTop: 12 }}>
                  <table className="table table-compact">
                    <thead>
                      <tr>
                        <th>Code</th>
                        <th>Game Name</th>
                        <th>Age Groups</th>
                        <th>Fee</th>
                        <th>Capacity</th>
                        <th>Active</th>
                      </tr>
                    </thead>
                    <tbody>
                      {ev.games.map((g) => (
                        <tr key={g._id || g.code}>
                          <td>
                            <code>{g.code}</code>
                          </td>
                          <td>
                            <strong>{g.name}</strong>
                          </td>
                          <td>{(g.ageGroups || []).join(', ')}</td>
                          <td>{formatCurrency(g.fee, ev.currency)}</td>
                          <td>{g.capacity ?? 'Unlimited'}</td>
                          <td>{g.isActive ? '✅ Yes' : '❌ No'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Event & Games Create/Edit Modal */}
      {modalOpen && (
        <div className="modal-overlay">
          <div className="modal modal-lg">
            <div className="modal-header">
              <h2>{editingId ? 'Edit Event & Manage Games' : 'Create New Kids Event'}</h2>
              <button type="button" className="btn-icon" onClick={() => setModalOpen(false)}>
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveEvent} className="modal-body">
              <div className="form-grid-2">
                <div className="form-group">
                  <label>Event Title *</label>
                  <input
                    type="text"
                    value={form.title}
                    onChange={(e) => {
                      const title = e.target.value;
                      setForm((prev) => ({
                        ...prev,
                        title,
                        slug: editingId ? prev.slug : slugify(title),
                      }));
                    }}
                    placeholder="Holi Kids Games 2027"
                    required
                  />
                </div>

                <div className="form-group">
                  <label>URL Slug *</label>
                  <input
                    type="text"
                    value={form.slug}
                    onChange={(e) => setForm((prev) => ({ ...prev, slug: slugify(e.target.value) }))}
                    placeholder="holi-kids-games-2027"
                    disabled={Boolean(editingId)}
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Venue</label>
                  <input
                    type="text"
                    value={form.venue}
                    onChange={(e) => setForm((prev) => ({ ...prev, venue: e.target.value }))}
                    placeholder="Satsang Bhawan Ground, Kanpur"
                  />
                </div>

                <div className="form-group">
                  <label>Event Status</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm((prev) => ({ ...prev, status: e.target.value }))}
                  >
                    <option value="draft">Draft (Hidden)</option>
                    <option value="published">Published (Live)</option>
                    <option value="registration_closed">Registration Closed</option>
                    <option value="completed">Completed</option>
                    <option value="archived">Archived</option>
                  </select>
                </div>

                <div className="form-group">
                  <label>Event Starts At *</label>
                  <input
                    type="datetime-local"
                    value={form.startsAt}
                    onChange={(e) => setForm((prev) => ({ ...prev, startsAt: e.target.value }))}
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Event Ends At *</label>
                  <input
                    type="datetime-local"
                    value={form.endsAt}
                    onChange={(e) => setForm((prev) => ({ ...prev, endsAt: e.target.value }))}
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Registration Opens At (Optional)</label>
                  <input
                    type="datetime-local"
                    value={form.registrationOpensAt}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, registrationOpensAt: e.target.value }))
                    }
                  />
                </div>

                <div className="form-group">
                  <label>Registration Closes At (Optional)</label>
                  <input
                    type="datetime-local"
                    value={form.registrationClosesAt}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, registrationClosesAt: e.target.value }))
                    }
                  />
                </div>

                <div className="form-group">
                  <label>Max Games Per Child (1–3)</label>
                  <input
                    type="number"
                    min="1"
                    max="3"
                    value={form.maxGamesPerChild}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, maxGamesPerChild: e.target.value }))
                    }
                  />
                </div>

                <div className="form-group">
                  <label>Allowed Age Groups</label>
                  <div className="checkbox-row">
                    {['8-12', '13-17'].map((grp) => (
                      <label key={grp} className="checkbox-pill">
                        <input
                          type="checkbox"
                          checked={form.ageGroups.includes(grp)}
                          onChange={() => toggleEventAgeGroup(grp)}
                        />
                        <span>{grp} yrs</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>

              <div className="form-group" style={{ marginTop: 10 }}>
                <label>Description</label>
                <textarea
                  rows="2"
                  value={form.description}
                  onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
                  placeholder="इवेंट के नियम और विवरण..."
                />
              </div>

              <div className="checkbox-row" style={{ marginTop: 10 }}>
                <label className="checkbox-pill">
                  <input
                    type="checkbox"
                    checked={form.paymentRequired}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, paymentRequired: e.target.checked }))
                    }
                  />
                  <span>Payment Required (Fee applicable)</span>
                </label>
                <label className="checkbox-pill">
                  <input
                    type="checkbox"
                    checked={form.approvalRequired}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, approvalRequired: e.target.checked }))
                    }
                  />
                  <span>Admin Approval Required</span>
                </label>
              </div>

              <hr className="divider" />

              {/* Embedded Game Management */}
              <div className="section-header-inline">
                <h3>Games Configuration ({form.games.length})</h3>
                <button type="button" className="btn btn-outline btn-sm" onClick={addGameRow}>
                  + Add Game
                </button>
              </div>

              {form.games.length === 0 ? (
                <p className="text-muted text-sm">कोई गेम नहीं जोड़ा गया है। "+ Add Game" दबाएँ।</p>
              ) : (
                <div className="games-editor-list">
                  {form.games.map((g, idx) => (
                    <div key={g._id || idx} className="game-editor-box">
                      <div className="game-editor-head">
                        <strong>Game #{idx + 1}</strong>
                        <button
                          type="button"
                          className="btn btn-danger btn-xs"
                          onClick={() => removeGameRow(idx)}
                        >
                          Remove
                        </button>
                      </div>

                      <div className="form-grid-3">
                        <div className="form-group">
                          <label>Game Name *</label>
                          <input
                            type="text"
                            value={g.name}
                            onChange={(e) => updateGameRow(idx, 'name', e.target.value)}
                            placeholder="100m Race / Chess / Painting"
                            required
                          />
                        </div>

                        <div className="form-group">
                          <label>Code *</label>
                          <input
                            type="text"
                            value={g.code}
                            onChange={(e) =>
                              updateGameRow(idx, 'code', e.target.value.toUpperCase())
                            }
                            placeholder="GAME01"
                            required
                          />
                        </div>

                        <div className="form-group">
                          <label>Fee (INR) *</label>
                          <input
                            type="number"
                            min="0"
                            value={g.fee}
                            onChange={(e) => updateGameRow(idx, 'fee', e.target.value)}
                            required
                          />
                        </div>

                        <div className="form-group">
                          <label>Capacity (Max Seats)</label>
                          <input
                            type="number"
                            min="1"
                            value={g.capacity}
                            onChange={(e) => updateGameRow(idx, 'capacity', e.target.value)}
                            placeholder="100"
                          />
                        </div>

                        <div className="form-group">
                          <label>Age Groups</label>
                          <div className="checkbox-row">
                            {['8-12', '13-17'].map((grp) => (
                              <label key={grp} className="checkbox-pill">
                                <input
                                  type="checkbox"
                                  checked={(g.ageGroups || []).includes(grp)}
                                  onChange={() => toggleGameAgeGroup(idx, grp)}
                                />
                                <span>{grp}</span>
                              </label>
                            ))}
                          </div>
                        </div>

                        <div className="form-group">
                          <label>Status</label>
                          <label className="checkbox-pill" style={{ marginTop: 4 }}>
                            <input
                              type="checkbox"
                              checked={g.isActive}
                              onChange={(e) => updateGameRow(idx, 'isActive', e.target.checked)}
                            />
                            <span>Active for Registration</span>
                          </label>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setModalOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : editingId ? 'Update Event & Games' : 'Create Event'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Event Stats Modal */}
      {statsModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2>Stats: {statsModal.event?.title}</h2>
              <button type="button" className="btn-icon" onClick={() => setStatsModal(null)}>
                ✕
              </button>
            </div>
            <div className="modal-body">
              <h4>Registration Breakdown</h4>
              <ul className="simple-list">
                {(statsModal.registrationStats || []).map((s) => (
                  <li key={s._id}>
                    <StatusBadge status={s._id} /> : <strong>{s.count}</strong>
                  </li>
                ))}
                {(statsModal.registrationStats || []).length === 0 && (
                  <li className="text-muted">No registrations yet.</li>
                )}
              </ul>

              <h4 style={{ marginTop: 16 }}>Payment Breakdown</h4>
              <ul className="simple-list">
                {(statsModal.paymentStats || []).map((p) => (
                  <li key={p._id}>
                    <StatusBadge status={p._id} /> : <strong>{p.count}</strong> orders (
                    {formatCurrency(p.amount)})
                  </li>
                ))}
                {(statsModal.paymentStats || []).length === 0 && (
                  <li className="text-muted">No payments yet.</li>
                )}
              </ul>
            </div>
            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setStatsModal(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
