import React, { useState } from 'react';
import { kidsEventsApi } from '../../api/kidsEvents.api';
import StatusBadge from '../../components/ui/StatusBadge';
import { formatCurrency, formatDateTime } from '../../utils/helpers';

export default function CheckInPage() {
  const [checkInCode, setCheckInCode] = useState('');
  const [checkingIn, setCheckingIn] = useState(false);
  const [checkInResult, setCheckInResult] = useState(null);
  const [checkInError, setCheckInError] = useState('');

  // Optional lookup by Registration Number (e.g. KID-2026-XXXX)
  const [regNumber, setRegNumber] = useState('');
  const [lookupData, setLookupData] = useState(null);
  const [lookupError, setLookupError] = useState('');
  const [lookingUp, setLookingUp] = useState(false);

  const handleCheckInSubmit = async (e) => {
    e.preventDefault();
    const code = checkInCode.trim().toUpperCase();
    if (!code) return;

    setCheckingIn(true);
    setCheckInResult(null);
    setCheckInError('');

    try {
      const res = await kidsEventsApi.checkIn(code);
      setCheckInResult(res.data?.data);
      setCheckInCode('');
    } catch (err) {
      setCheckInError(err.friendlyMessage || 'Check-in विफल रहा।');
    } finally {
      setCheckingIn(false);
    }
  };

  const handleLookupSubmit = async (e) => {
    e.preventDefault();
    const num = regNumber.trim().toUpperCase();
    if (!num) return;

    setLookingUp(true);
    setLookupData(null);
    setLookupError('');

    try {
      const res = await kidsEventsApi.lookupRegistration(num);
      setLookupData(res.data?.data);
    } catch (err) {
      setLookupError(err.friendlyMessage || 'Registration नहीं मिला।');
    } finally {
      setLookingUp(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Gate Entry Check-in</h1>
          <p className="text-muted">
            Approved प्रतिभागी का Check-in Code डालकर प्रवेश दर्ज करें (One-time atomic entry)
          </p>
        </div>
      </div>

      <div className="two-col-grid">
        {/* Primary Check-in Box */}
        <div className="card">
          <h3>1. Verify Check-in Code</h3>
          <p className="text-xs text-muted" style={{ marginBottom: 14 }}>
            केवल <strong>Approved</strong> प्रतिभागी ही Check-in हो सकते हैं। एक बार Check-in होने के बाद दोबारा एंट्री ब्लॉक रहेगी।
          </p>

          <form onSubmit={handleCheckInSubmit} className="form-stack">
            <div className="form-group">
              <label htmlFor="checkInCode">Check-in Code (12-char Hex)</label>
              <input
                id="checkInCode"
                type="text"
                className="input-lg-code"
                value={checkInCode}
                onChange={(e) => setCheckInCode(e.target.value.toUpperCase())}
                placeholder="उदा. A1B2C3D4E5F6"
                autoFocus
                required
              />
            </div>

            <button type="submit" className="btn btn-primary btn-block" disabled={checkingIn}>
              {checkingIn ? 'Verifying...' : '✅ Confirm Entry Check-in'}
            </button>
          </form>

          {checkInError && (
            <div className="alert alert-error" style={{ marginTop: 16 }}>
              ❌ {checkInError}
            </div>
          )}

          {checkInResult && (
            <div className="alert alert-success" style={{ marginTop: 16 }}>
              <h4>✅ Entry Confirmed!</h4>
              <p>
                <strong>Participant:</strong> {checkInResult.participant}
              </p>
              <p>
                <strong>Registration No:</strong> {checkInResult.registrationNumber}
              </p>
              <p>
                <strong>Checked-in At:</strong> {formatDateTime(checkInResult.checkedInAt)}
              </p>
            </div>
          )}
        </div>

        {/* Registration Number Quick Lookup */}
        <div className="card">
          <h3>2. Lookup by Registration Number</h3>
          <p className="text-xs text-muted" style={{ marginBottom: 14 }}>
            यदि बच्चे के पास केवल Registration Number (जैसे <code>KID-2026-...</code>) है, तो उसकी स्थिति यहाँ जाँचें।
          </p>

          <form onSubmit={handleLookupSubmit} className="form-stack">
            <div className="form-group">
              <label htmlFor="regNumber">Registration Number</label>
              <input
                id="regNumber"
                type="text"
                value={regNumber}
                onChange={(e) => setRegNumber(e.target.value.toUpperCase())}
                placeholder="KID-2026-XXXXXXXX"
                required
              />
            </div>

            <button type="submit" className="btn btn-outline btn-block" disabled={lookingUp}>
              {lookingUp ? 'Searching...' : '🔍 Lookup Status'}
            </button>
          </form>

          {lookupError && (
            <div className="alert alert-error" style={{ marginTop: 16 }}>
              {lookupError}
            </div>
          )}

          {lookupData && (
            <div className="detail-box" style={{ marginTop: 16 }}>
              <p>
                <strong>Reg No:</strong> {lookupData.registrationNumber}
              </p>
              <p>
                <strong>Child:</strong> {lookupData.participant?.fullName}
              </p>
              <p>
                <strong>Event:</strong> {lookupData.event?.title}
              </p>
              <p>
                <strong>Status:</strong> <StatusBadge status={lookupData.status} />
              </p>
              <p>
                <strong>Payment:</strong> <StatusBadge status={lookupData.paymentStatus} /> (
                {formatCurrency(lookupData.amountDue, lookupData.currency)})
              </p>
              <p>
                <strong>Games:</strong>{' '}
                {(lookupData.selectedGames || []).map((g) => g.name).join(', ')}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
