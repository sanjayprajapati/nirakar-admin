import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../auth/AuthContext';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!form.name.trim() || !form.email.trim()) {
      setError('नाम और ईमेल अनिवार्य हैं।');
      return;
    }
    if (form.password.length < 8) {
      setError('पासवर्ड कम से कम 8 अक्षरों का होना चाहिए।');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Password और Confirm Password मेल नहीं खा रहे हैं।');
      return;
    }

    setSubmitting(true);
    try {
      await register({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        password: form.password,
      });

      setSuccess(
        'अकाउंट पंजीकृत हो गया है। यदि आपके बैकएंड में नया यूज़र डिफ़ॉल्ट रूप से USER रोल में बनता है, तो MongoDB/Admin से उसे ADMIN रोल दें और फिर लॉगिन करें।'
      );
      setTimeout(() => navigate('/login'), 2500);
    } catch (err) {
      setError(err.friendlyMessage || 'पंजीकरण विफल रहा।');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-card">
        <div className="auth-header">
          <h1>Admin Registration</h1>
          <p>नया एडमिन यूज़र अकाउंट बनाएँ</p>
        </div>

        {error && <div className="alert alert-error">{error}</div>}
        {success && <div className="alert alert-success">{success}</div>}

        <form onSubmit={handleSubmit} className="form-stack">
          <div className="form-group">
            <label htmlFor="name">Full Name *</label>
            <input
              id="name"
              type="text"
              name="name"
              value={form.name}
              onChange={handleChange}
              placeholder="Sanjay Kumar"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="email">Email Address *</label>
            <input
              id="email"
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              placeholder="admin@nirakarsatguru.org"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="phone">Mobile Number</label>
            <input
              id="phone"
              type="tel"
              name="phone"
              value={form.phone}
              onChange={handleChange}
              placeholder="9876543210"
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Password (Min 8 chars) *</label>
            <input
              id="password"
              type="password"
              name="password"
              value={form.password}
              onChange={handleChange}
              placeholder="••••••••"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="confirmPassword">Confirm Password *</label>
            <input
              id="confirmPassword"
              type="password"
              name="confirmPassword"
              value={form.confirmPassword}
              onChange={handleChange}
              placeholder="••••••••"
              required
            />
          </div>

          <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
            {submitting ? 'Creating Account...' : 'Register Account'}
          </button>
        </form>

        <div className="auth-footer">
          पहले से अकाउंट है? <Link to="/login">Login करें</Link>
        </div>
      </div>
    </div>
  );
}
