import axiosClient from './axiosClient';

export const kidsEventsApi = {
  // Dashboard & Reports & Audit
  getDashboard: (params) => axiosClient.get('/admin/kids-events/dashboard', { params }),
  getAuditLogs: (params) => axiosClient.get('/admin/kids-events/audit-logs', { params }),

  exportRegistrationsCsv: (params) =>
    axiosClient.get('/admin/kids-events/reports/registrations.csv', {
      params,
      responseType: 'blob',
    }),

  exportPaymentsCsv: (params) =>
    axiosClient.get('/admin/kids-events/reports/payments.csv', {
      params,
      responseType: 'blob',
    }),

  // Events & Games (games are embedded subdocuments inside event)
  listAdminEvents: (params) => axiosClient.get('/admin/kids-events', { params }),
  getAdminEvent: (id) => axiosClient.get(`/admin/kids-events/${id}`),
  getEventStats: (id) => axiosClient.get(`/admin/kids-events/${id}/stats`),
  createEvent: (payload) => axiosClient.post('/admin/kids-events', payload),
  updateEvent: (id, payload) => axiosClient.put(`/admin/kids-events/${id}`, payload),
  archiveEvent: (id) => axiosClient.delete(`/admin/kids-events/${id}`),

  // Registrations
  createRegistration: (payload) => axiosClient.post('/kids-events/registrations', payload),
  listRegistrations: (params) => axiosClient.get('/admin/kids-events/registrations', { params }),
  getRegistration: (id) => axiosClient.get(`/admin/kids-events/registrations/${id}`),
  updateRegistrationStatus: (id, payload) =>
    axiosClient.patch(`/admin/kids-events/registrations/${id}/status`, payload),
  lookupRegistration: (registrationNumber) =>
    axiosClient.get(`/kids-events/registrations/lookup/${encodeURIComponent(registrationNumber)}`),

  // Check-in
  checkIn: (checkInCode) => axiosClient.post('/admin/kids-events/check-in', { checkInCode }),

  // Payments
  createDummyPaymentOrder: (registrationId) =>
    axiosClient.post('/kids-events/payments/order', { registrationId }),
  listPayments: (params) => axiosClient.get('/admin/kids-events/payments', { params }),
  manualVerifyPayment: (payload) =>
    axiosClient.post('/admin/kids-events/payments/manual-verify', payload),
};
