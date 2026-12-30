const TOKEN_KEY = 'internshield_token';

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

export async function apiFetch(path, options = {}) {
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(path, {
    ...options,
    headers,
  });

  if (options.raw) {
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(errText || `Request failed (${res.status})`);
    }
    return res;
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

export const api = {
  health: () => apiFetch('/api/health'),
  stack: () => apiFetch('/api/stack'),
  samples: () => apiFetch('/api/samples'),
  stats: () => apiFetch('/api/stats'),

  register: (payload) =>
    apiFetch('/api/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  loginUser: (payload) =>
    apiFetch('/api/auth/user/login', { method: 'POST', body: JSON.stringify(payload) }),
  loginAdmin: (payload) =>
    apiFetch('/api/auth/admin/login', { method: 'POST', body: JSON.stringify(payload) }),
  logout: () => apiFetch('/api/auth/logout', { method: 'POST' }),
  me: () => apiFetch('/api/auth/me'),

  analyze: (payload) =>
    apiFetch('/api/scans/analyze', { method: 'POST', body: JSON.stringify(payload) }),
  listScans: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.q) qs.set('q', params.q);
    if (params.verdict && params.verdict !== 'All') qs.set('verdict', params.verdict);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return apiFetch(`/api/scans${suffix}`);
  },
  getScan: (id) => apiFetch(`/api/scans/${id}`),
  deleteScan: (id) => apiFetch(`/api/scans/${id}`, { method: 'DELETE' }),
  downloadHistoryCsv: async () => {
    const res = await apiFetch('/api/scans/export/csv', { raw: true });
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'internshield-scan-history.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },

  listReports: (q = '') => apiFetch(`/api/reports${q ? `?q=${encodeURIComponent(q)}` : ''}`),
  createReport: (payload) =>
    apiFetch('/api/reports', { method: 'POST', body: JSON.stringify(payload) }),

  listInternships: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '' && v !== 'All') {
        qs.set(k, String(v));
      }
    });
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return apiFetch(`/api/internships${suffix}`);
  },
  createInternship: (payload) =>
    apiFetch('/api/internships', { method: 'POST', body: JSON.stringify(payload) }),

  admin: {
    overview: () => apiFetch('/api/admin/overview'),
    users: (q = '') => apiFetch(`/api/admin/users${q ? `?q=${encodeURIComponent(q)}` : ''}`),
    updateUserStatus: (id, payload) =>
      apiFetch(`/api/admin/users/${id}/status`, { method: 'PATCH', body: JSON.stringify(payload) }),
    reports: () => apiFetch('/api/admin/reports'),
    moderateReport: (id, status) =>
      apiFetch(`/api/admin/reports/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) }),
    deleteReport: (id) => apiFetch(`/api/admin/reports/${id}`, { method: 'DELETE' }),
    deleteInternship: (id) => apiFetch(`/api/admin/internships/${id}`, { method: 'DELETE' }),
    auditLogs: (status = '') =>
      apiFetch(`/api/admin/audit-logs${status && status !== 'All' ? `?status=${status}` : ''}`),
  },
};
