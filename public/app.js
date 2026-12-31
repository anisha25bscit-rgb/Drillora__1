const state = {
  token: localStorage.getItem('drillora_token') || null,
  user: JSON.parse(localStorage.getItem('drillora_user') || 'null'),
  alerts: [],
  drills: [],
  incidents: [],
  resources: [],
  modalType: null
};

const API = '/api';

// ================= HELPERS =================
function showToast(message, type = 'success') {
  const el = document.getElementById('toast');
  el.textContent = message;
  el.className = `toast ${type}`;
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => el.classList.add('hidden'), 3200);
}

async function apiFetch(path, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (state.token) headers.Authorization = `Bearer ${state.token}`;
  const res = await fetch(`${API}${path}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || 'Request failed');
  return data;
}

function escapeHtml(str) {
  return String(str || '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

function severityBadge(sev) {
  const map = { Critical: 'badge-critical', High: 'badge-high', Moderate: 'badge-moderate', Low: 'badge-low' };
  return `<span class="badge ${map[sev] || 'badge-moderate'}">${escapeHtml(sev)}</span>`;
}

// ================= VIEW ROUTING =================
function showView(view) {
  document.getElementById('landing-view').classList.toggle('hidden', view !== 'landing');
  document.getElementById('auth-view').classList.toggle('hidden', view !== 'auth');
  document.getElementById('dashboard-view').classList.toggle('hidden', view !== 'dashboard');
}

function openAuth(tab = 'login') {
  showView('auth');
  switchAuthTab(tab);
}

function switchAuthTab(tab) {
  const isLogin = tab === 'login';
  document.getElementById('tab-login').classList.toggle('active', isLogin);
  document.getElementById('tab-register').classList.toggle('active', !isLogin);
  document.getElementById('login-form').classList.toggle('hidden', !isLogin);
  document.getElementById('register-form').classList.toggle('hidden', isLogin);
}

function fillDemo() {
  document.getElementById('login-email').value = 'demo@drillora.app';
  document.getElementById('login-password').value = 'drillora123';
}

function switchSection(section) {
  document.querySelectorAll('.nav-item').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.section === section);
  });
  ['overview', 'alerts', 'drills', 'incidents', 'resources'].forEach((s) => {
    document.getElementById(`section-${s}`).classList.toggle('hidden', s !== section);
  });
  const titles = {
    overview: ['Command Overview', 'Real-time readiness, active alerts, and upcoming emergency drills'],
    alerts: ['Disaster Alerts', 'Monitor, broadcast, acknowledge, and resolve live warnings'],
    drills: ['Emergency Drills', 'Schedule preparedness exercises and track completion'],
    incidents: ['Incident Reports', 'Community hazard reports and responder dispatch tracking'],
    resources: ['Resource Inventory', 'Manage critical emergency supplies across depots']
  };
  document.getElementById('section-title').textContent = titles[section][0];
  document.getElementById('section-subtitle').textContent = titles[section][1];
}

// ================= AUTH =================
document.getElementById('login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    const data = await apiFetch('/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        email: document.getElementById('login-email').value,
        password: document.getElementById('login-password').value
      })
    });
    saveSession(data);
    showToast('Welcome back to Drillora!');
    await enterDashboard();
  } catch (err) {
    showToast(err.message, 'error');
  }
});

document.getElementById('register-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    const data = await apiFetch('/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        name: document.getElementById('reg-name').value,
        email: document.getElementById('reg-email').value,
        password: document.getElementById('reg-password').value,
        role: document.getElementById('reg-role').value,
        location: document.getElementById('reg-location').value
      })
    });
    saveSession(data);
    showToast('Account created successfully!');
    await enterDashboard();
  } catch (err) {
    showToast(err.message, 'error');
  }
});

function saveSession(data) {
  state.token = data.token;
  state.user = data.user;
  localStorage.setItem('drillora_token', data.token);
  localStorage.setItem('drillora_user', JSON.stringify(data.user));
}

function logout() {
  state.token = null;
  state.user = null;
  localStorage.removeItem('drillora_token');
  localStorage.removeItem('drillora_user');
  showView('landing');
  showToast('Signed out safely.');
}

async function enterDashboard() {
  if (state.user) {
    document.getElementById('user-name').textContent = state.user.name;
    document.getElementById('user-role').textContent = state.user.role;
    document.getElementById('user-avatar').textContent = (state.user.name || 'U')[0].toUpperCase();
  }
  showView('dashboard');
  await refreshDashboard();
}

// ================= DASHBOARD DATA =================
async function refreshDashboard() {
  try {
    const data = await apiFetch('/dashboard');
    state.alerts = data.alerts;
    state.drills = data.drills;
    state.incidents = data.incidents;
    state.resources = data.resources;
    renderStats(data.stats);
    renderAlerts();
    renderDrills();
    renderIncidents();
    renderResources();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function renderStats(stats) {
  document.getElementById('kpi-alerts').textContent = stats.activeAlerts;
  document.getElementById('kpi-critical').textContent = `${stats.criticalAlerts} critical`;
  document.getElementById('kpi-drills').textContent = stats.upcomingDrills;
  document.getElementById('kpi-completed-drills').textContent = `${stats.completedDrills} completed`;
  document.getElementById('kpi-incidents').textContent = stats.openIncidents;
  document.getElementById('kpi-resources').textContent = stats.availableResources;

  const pct = stats.readinessScore;
  const circumference = 402;
  document.getElementById('readiness-ring').style.strokeDashoffset = circumference - (circumference * pct) / 100;
  document.getElementById('readiness-text').textContent = `${pct}%`;
}

function renderAlerts() {
  const html = state.alerts.length
    ? state.alerts.map((a) => `
      <div class="item-row">
        <div>
          <div class="item-title">${escapeHtml(a.title)} ${severityBadge(a.severity)}</div>
          <div class="item-meta">${escapeHtml(a.type)} • ${escapeHtml(a.region)} • Status: <strong>${escapeHtml(a.status)}</strong></div>
          ${a.description ? `<div class="item-meta">${escapeHtml(a.description)}</div>` : ''}
        </div>
        <div class="item-actions">
          ${a.status !== 'Resolved' ? `<button class="btn btn-teal btn-sm" onclick="updateAlert('${a._id}', 'Resolved')">Resolve</button>` : ''}
          <button class="btn btn-danger-ghost btn-sm" onclick="deleteAlert('${a._id}')">Delete</button>
        </div>
      </div>`).join('')
    : '<p class="item-meta">No alerts recorded yet.</p>';

  document.getElementById('alerts-list').innerHTML = html;
  document.getElementById('overview-alerts-list').innerHTML = state.alerts.slice(0, 3).map((a) => `
    <div class="item-row">
      <div>
        <div class="item-title">${escapeHtml(a.title)} ${severityBadge(a.severity)}</div>
        <div class="item-meta">${escapeHtml(a.type)} • ${escapeHtml(a.region)} • ${escapeHtml(a.status)}</div>
      </div>
    </div>`).join('') || '<p class="item-meta">All clear — no active alerts.</p>';
}

function renderDrills() {
  document.getElementById('drills-list').innerHTML = state.drills.length
    ? state.drills.map((d) => `
      <div class="item-row">
        <div>
          <div class="item-title">${escapeHtml(d.title)} <span class="badge badge-moderate">${escapeHtml(d.category)}</span></div>
          <div class="item-meta">📍 ${escapeHtml(d.location)} • 📅 ${new Date(d.scheduledDate).toLocaleDateString()} • 👥 ${d.participants} participants • <strong>${escapeHtml(d.status)}</strong></div>
          ${d.notes ? `<div class="item-meta">${escapeHtml(d.notes)}</div>` : ''}
        </div>
        <div class="item-actions">
          ${d.status !== 'Completed' ? `<button class="btn btn-teal btn-sm" onclick="updateDrill('${d._id}', 'Completed')">Mark Done</button>` : ''}
          <button class="btn btn-danger-ghost btn-sm" onclick="deleteDrill('${d._id}')">Remove</button>
        </div>
      </div>`).join('')
    : '<p class="item-meta">No drills scheduled yet.</p>';
}

function renderIncidents() {
  document.getElementById('incidents-list').innerHTML = state.incidents.length
    ? state.incidents.map((i) => `
      <div class="item-row">
        <div>
          <div class="item-title">${escapeHtml(i.title)} ${severityBadge(i.severity)}</div>
          <div class="item-meta">${escapeHtml(i.type)} • 📍 ${escapeHtml(i.location)} • Reported by ${escapeHtml(i.reporterName)} • <strong>${escapeHtml(i.status)}</strong></div>
          <div class="item-meta">${escapeHtml(i.description)}</div>
        </div>
        <div class="item-actions">
          ${i.status === 'Open' ? `<button class="btn btn-secondary btn-sm" onclick="updateIncident('${i._id}', 'Dispatched')">Dispatch</button>` : ''}
          ${i.status !== 'Resolved' ? `<button class="btn btn-teal btn-sm" onclick="updateIncident('${i._id}', 'Resolved')">Resolve</button>` : ''}
        </div>
      </div>`).join('')
    : '<p class="item-meta">No incident reports logged.</p>';
}

function renderResources() {
  document.getElementById('resources-table').innerHTML = state.resources.length
    ? state.resources.map((r) => `
      <tr>
        <td><strong>${escapeHtml(r.name)}</strong></td>
        <td>${escapeHtml(r.category)}</td>
        <td>${r.quantity} ${escapeHtml(r.unit)}</td>
        <td>${escapeHtml(r.location)}</td>
        <td><span class="badge ${r.status === 'Available' ? 'badge-ok' : r.status === 'Low Stock' ? 'badge-high' : 'badge-critical'}">${escapeHtml(r.status)}</span></td>
        <td>
          <button class="btn btn-secondary btn-sm" onclick="adjustResource('${r._id}', ${r.quantity + 10})">+10</button>
          <button class="btn btn-danger-ghost btn-sm" onclick="deleteResource('${r._id}')">Delete</button>
        </td>
      </tr>`).join('')
    : '<tr><td colspan="6" class="item-meta">No resources added yet.</td></tr>';
}

// ================= ITEM ACTIONS =================
async function updateAlert(id, status) {
  await apiFetch(`/alerts/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) });
  showToast('Alert updated.'); refreshDashboard();
}
async function deleteAlert(id) {
  await apiFetch(`/alerts/${id}`, { method: 'DELETE' });
  showToast('Alert deleted.'); refreshDashboard();
}
async function updateDrill(id, status) {
  await apiFetch(`/drills/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) });
  showToast('Drill marked complete!'); refreshDashboard();
}
async function deleteDrill(id) {
  await apiFetch(`/drills/${id}`, { method: 'DELETE' });
  showToast('Drill removed.'); refreshDashboard();
}
async function updateIncident(id, status) {
  await apiFetch(`/incidents/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) });
  showToast(`Incident marked ${status}.`); refreshDashboard();
}
async function adjustResource(id, quantity) {
  await apiFetch(`/resources/${id}`, { method: 'PATCH', body: JSON.stringify({ quantity }) });
  showToast('Stock updated.'); refreshDashboard();
}
async function deleteResource(id) {
  await apiFetch(`/resources/${id}`, { method: 'DELETE' });
  showToast('Resource deleted.'); refreshDashboard();
}

// ================= MODALS =================
function openModal(type) {
  state.modalType = type;
  const form = document.getElementById('modal-form');
  const title = document.getElementById('modal-title');
  document.getElementById('modal-backdrop').classList.remove('hidden');

  if (type === 'alert') {
    title.textContent = 'Broadcast New Alert';
    form.innerHTML = `
      <div class="form-group"><label>Title</label><input name="title" required placeholder="Flash Flood Warning"/></div>
      <div class="form-row">
        <div class="form-group"><label>Type</label><select name="type"><option>Flood</option><option>Earthquake</option><option>Cyclone</option><option>Fire</option><option>Heatwave</option><option>Medical</option></select></div>
        <div class="form-group"><label>Severity</label><select name="severity"><option>Moderate</option><option>Low</option><option>High</option><option>Critical</option></select></div>
      </div>
      <div class="form-group"><label>Region</label><input name="region" required placeholder="East Bay District"/></div>
      <div class="form-group"><label>Description</label><textarea name="description" rows="3" placeholder="Safety instructions..."></textarea></div>
      <button type="submit" class="btn btn-primary" style="width:100%;">Publish Alert</button>`;
  } else if (type === 'drill') {
    title.textContent = 'Schedule Emergency Drill';
    form.innerHTML = `
      <div class="form-group"><label>Title</label><input name="title" required placeholder="Tower B Evacuation Drill"/></div>
      <div class="form-row">
        <div class="form-group"><label>Category</label><select name="category"><option>Evacuation</option><option>Fire Safety</option><option>First Aid</option><option>Earthquake</option><option>Flood Rescue</option></select></div>
        <div class="form-group"><label>Date</label><input name="scheduledDate" type="date" required/></div>
      </div>
      <div class="form-row">
        <div class="form-group"><label>Location</label><input name="location" required placeholder="Civic Plaza"/></div>
        <div class="form-group"><label>Participants</label><input name="participants" type="number" value="50"/></div>
      </div>
      <div class="form-group"><label>Notes</label><textarea name="notes" rows="2"></textarea></div>
      <button type="submit" class="btn btn-primary" style="width:100%;">Save Drill</button>`;
  } else if (type === 'incident') {
    title.textContent = 'Report Incident';
    form.innerHTML = `
      <div class="form-group"><label>Title</label><input name="title" required placeholder="Downed power line"/></div>
      <div class="form-row">
        <div class="form-group"><label>Type</label><select name="type"><option>Flood</option><option>Fire</option><option>Earthquake</option><option>Power Outage</option><option>Road Block</option><option>Medical</option></select></div>
        <div class="form-group"><label>Severity</label><select name="severity"><option>Moderate</option><option>Low</option><option>High</option><option>Critical</option></select></div>
      </div>
      <div class="form-group"><label>Location</label><input name="location" required placeholder="Main St & 2nd Ave"/></div>
      <div class="form-group"><label>Description</label><textarea name="description" rows="3" required></textarea></div>
      <button type="submit" class="btn btn-primary" style="width:100%;">Submit Report</button>`;
  } else if (type === 'resource') {
    title.textContent = 'Add Supply Resource';
    form.innerHTML = `
      <div class="form-group"><label>Resource Name</label><input name="name" required placeholder="Water Purification Tablets"/></div>
      <div class="form-row">
        <div class="form-group"><label>Category</label><select name="category"><option>Water</option><option>Medical</option><option>Shelter</option><option>Power</option><option>Food</option><option>Rescue Gear</option></select></div>
        <div class="form-group"><label>Quantity</label><input name="quantity" type="number" required value="50"/></div>
      </div>
      <div class="form-row">
        <div class="form-group"><label>Unit</label><input name="unit" value="packs"/></div>
        <div class="form-group"><label>Location</label><input name="location" value="Central Depot"/></div>
      </div>
      <button type="submit" class="btn btn-teal" style="width:100%;">Add Resource</button>`;
  }
}

function closeModal() {
  document.getElementById('modal-backdrop').classList.add('hidden');
}

function closeModalOnBackdrop(e) {
  if (e.target.id === 'modal-backdrop') closeModal();
}

document.getElementById('modal-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const payload = Object.fromEntries(new FormData(e.target).entries());
  const endpointMap = { alert: '/alerts', drill: '/drills', incident: '/incidents', resource: '/resources' };
  try {
    await apiFetch(endpointMap[state.modalType], { method: 'POST', body: JSON.stringify(payload) });
    closeModal();
    showToast('Saved successfully!');
    await refreshDashboard();
  } catch (err) {
    showToast(err.message, 'error');
  }
});

// ================= INIT =================
if (state.token && state.user) {
  enterDashboard();
} else {
  showView('landing');
}
