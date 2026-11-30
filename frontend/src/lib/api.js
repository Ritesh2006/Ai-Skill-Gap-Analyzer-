const normalizeBaseUrl = (rawUrl) => {
  const trimmed = (rawUrl || '').trim().replace(/\/+$/, '');
  if (!trimmed) return '';
  return trimmed.endsWith('/api/v1') ? trimmed : `${trimmed}/api/v1`;
};

const getApiBaseUrl = () => {
  const envBase = normalizeBaseUrl(import.meta.env.VITE_API_URL);
  if (envBase) {
    return envBase;
  }
  if (typeof window !== 'undefined') {
    if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
      return 'http://localhost:8000/api/v1';
    }
  }
  return '/api/v1';
};

const API_BASE_URL = getApiBaseUrl();

async function request(endpoint, options = {}) {
  const token = localStorage.getItem('nav_access_token');
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;
  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(options.headers || {}),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  const contentType = response.headers.get('content-type') || '';
  const rawText = await response.text();
  let json = null;

  if (rawText) {
    try {
      json = JSON.parse(rawText);
    } catch {
      json = null;
    }
  }

  if (!response.ok || (json && json.success === false)) {
    const message =
      json?.error?.message ||
      json?.detail ||
      (!contentType.includes('application/json')
        ? `API endpoint unavailable (HTTP ${response.status})`
        : `API Request Failed (HTTP ${response.status})`);
    throw new Error(message);
  }

  if (!json) {
    throw new Error(`Invalid JSON response from ${endpoint}`);
  }

  return json.data;
}

async function downloadBinaryFile(endpoint, payload, fallbackFilename) {
  const token = localStorage.getItem('nav_access_token');
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    let msg = 'Download failed';
    try {
      const errJson = await response.json();
      msg = errJson.detail || errJson.error?.message || msg;
    } catch {}
    throw new Error(msg);
  }

  const blob = await response.blob();
  const disp = response.headers.get('Content-Disposition') || '';
  const match = disp.match(/filename="?([^";]+)"?/i);
  const filename = match ? match[1] : fallbackFilename;

  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => window.URL.revokeObjectURL(url), 1500);
  return filename;
}

export const api = {
  // Auth
  login: (data) => request('/auth/login', { method: 'POST', body: JSON.stringify(data) }),
  register: (data) => request('/auth/register', { method: 'POST', body: JSON.stringify(data) }),

  // Profile & Onboarding
  submitOnboarding: (data) => request('/profile/onboarding', { method: 'POST', body: JSON.stringify(data) }),
  getProfile: () => request('/profile/me'),
  getCareerDNA: () => request('/profile/dna'),

  // Resume & ATS Intelligence
  uploadResume: (file, targetRole = 'Software Engineer') => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('target_role', targetRole);
    return request('/resume/upload', { method: 'POST', body: formData });
  },
  auditResumeText: (payload) => request('/resume/audit-text', { method: 'POST', body: JSON.stringify(payload) }),
  getResumeAnalysis: () => request('/resume/analysis'),
  downloadResumePdf: (payload) => downloadBinaryFile('/resume/export/pdf', payload, 'Resume.pdf'),
  downloadResumeDocx: (payload) => downloadBinaryFile('/resume/export/docx', payload, 'Resume.docx'),

  // Careers & Skills (Live AI)
  getCareers: (targetRole, refresh = false) => {
    const params = new URLSearchParams();
    if (targetRole) params.append('target_role', targetRole);
    if (refresh) params.append('refresh', 'true');
    const q = params.toString();
    return request(`/careers/recommendations${q ? `?${q}` : ''}`);
  },
  getSkillGap: (targetRole, refresh = false) => {
    const params = new URLSearchParams();
    if (targetRole) params.append('target_role', targetRole);
    if (refresh) params.append('refresh', 'true');
    return request(`/skills/gap-analysis?${params.toString()}`);
  },

  // Jobs
  getJobs: (query, category, location, experience) => {
    const params = new URLSearchParams();
    if (query) params.append('query', query);
    if (category && category !== 'All') params.append('category', category);
    if (location && location !== 'All') params.append('location', location);
    if (experience && experience !== 'All') params.append('experience', experience);
    const qStr = params.toString();
    return request(`/jobs${qStr ? `?${qStr}` : ''}`);
  },

  // Roadmap & Gemini Mind Map
  getRoadmap: (targetRole) => request(`/roadmap?target_role=${encodeURIComponent(targetRole || 'Machine Learning Engineer')}`),
  getMindMap: (targetRole) => request(`/roadmap/mindmap?target_role=${encodeURIComponent(targetRole || 'Machine Learning Engineer')}`),
  generateMindMap: (targetRole, customTopic) => request('/roadmap/mindmap/generate', {
    method: 'POST',
    body: JSON.stringify({ target_role: targetRole, custom_topic: customTopic, force_refresh: true }),
  }),

  // AI Command & Config
  sendAICommand: (prompt, context) => request('/ai/command', { method: 'POST', body: JSON.stringify({ prompt, context }) }),
  getAIConfig: () => request('/ai/config'),
  updateAIConfig: (payload) => request('/ai/config', { method: 'POST', body: JSON.stringify(payload) }),

  // Live AI Interview System (Llama 3 / Google Gemini)
  generateInterviewQuestions: (payload) => request('/interviews/questions/generate', {
    method: 'POST',
    body: JSON.stringify(payload),
  }),
  evaluateInterviewAnswer: (payload) => request('/interviews/evaluate-answer', {
    method: 'POST',
    body: JSON.stringify(payload),
  }),
  getLatestInterview: () => request('/interviews/latest'),
  getInterviewHistory: () => request('/interviews/history'),
  createInterview: (data) => request('/interviews', {
    method: 'POST',
    body: JSON.stringify(typeof data === 'string' ? { target_role: data } : data),
  }),

  // Admin Analytics & Telemetry
  getAdminAnalytics: () => request('/admin/analytics'),
};
