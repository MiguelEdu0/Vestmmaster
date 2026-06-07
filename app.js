/* ═══════════════════════════════════════════════════════════════
   VestMaster — Lógica Principal do Aplicativo
   Todas as funcionalidades: Dashboard, Matérias, Planejamento,
   Assuntos, Revisões, Simulados, Anotações, Metas e Conquistas.
   Persistência: LocalStorage
═══════════════════════════════════════════════════════════════ */

/* ── Estado Global ──────────────────────────────────────────── */
const STATE = {
  profile: { name: 'Estudante', vestibular: 'ENEM' },
  materias: [],
  assuntos: [],
  sessoes: [],     // sessões de estudo registradas
  simulados: [],
  notas: [],
  metas: [],
  revisoes: [],    // revisões agendadas
  timer: { active: false, start: null, materia: null, assunto: null, elapsed: 0, interval: null, paused: false },
  currentPage: 'dashboard',
  currentFilter: 'all',
  currentMetaTab: 'diarias',
  currentRevTab: 'hoje',
  calendarDate: new Date(),
  xp: 0,
  streak: 0,
  lastStudyDate: null,
  activeNota: null,
  weekChartInstance: null,
  simChartInstance: null,
};

/* ── Paleta de cores para matérias ─────────────────────────── */
const MATERIA_COLORS = [
  '#5b6ef5','#22c55e','#f59e0b','#ef4444','#a855f7',
  '#06b6d4','#ec4899','#84cc16','#f97316','#14b8a6','#8b5cf6'
];

const MATERIA_EMOJIS = ['📐','⚗️','🔬','🌿','📜','🌍','📝','📚','🧠','👥','🌐','⚡','🎨','🏛️','🔢'];

/* Matérias padrão para vestibulares */
const MATERIAS_PADRAO = [
  { nome: 'Matemática',   emoji: '📐', cor: '#5b6ef5' },
  { nome: 'Física',       emoji: '⚡', cor: '#06b6d4' },
  { nome: 'Química',      emoji: '⚗️', cor: '#22c55e' },
  { nome: 'Biologia',     emoji: '🔬', cor: '#84cc16' },
  { nome: 'História',     emoji: '📜', cor: '#f59e0b' },
  { nome: 'Geografia',    emoji: '🌍', cor: '#14b8a6' },
  { nome: 'Português',    emoji: '📝', cor: '#ef4444' },
  { nome: 'Literatura',   emoji: '📚', cor: '#ec4899' },
  { nome: 'Filosofia',    emoji: '🧠', cor: '#a855f7' },
  { nome: 'Sociologia',   emoji: '👥', cor: '#f97316' },
  { nome: 'Inglês',       emoji: '🌐', cor: '#8b5cf6' },
];

/* Conquistas disponíveis */
const ACHIEVEMENTS_DEF = [
  { id: 'primeiro_dia',    icon: '🌅', nome: 'Primeiro Passo',     desc: 'Complete sua primeira sessão de estudo', xpMin: 1 },
  { id: 'streak_7',        icon: '🔥', nome: 'Semana em Chamas',   desc: 'Estude 7 dias seguidos', streakMin: 7 },
  { id: 'streak_30',       icon: '💎', nome: 'Diamante',           desc: 'Estude 30 dias seguidos', streakMin: 30 },
  { id: 'xp_500',          icon: '⭐', nome: 'Estrela Nascente',   desc: 'Acumule 500 XP', xpMin: 500 },
  { id: 'xp_2000',         icon: '🚀', nome: 'Decolagem',          desc: 'Acumule 2000 XP', xpMin: 2000 },
  { id: 'simulado_5',      icon: '📊', nome: 'Analítico',          desc: 'Registre 5 simulados', simMin: 5 },
  { id: 'assunto_10',      icon: '✅', nome: 'Dedicado',           desc: 'Conclua 10 assuntos', assuntosMin: 10 },
  { id: 'nota_5',          icon: '📓', nome: 'Anotador',           desc: 'Crie 5 notas de estudo', notasMin: 5 },
  { id: 'meta_20',         icon: '🎯', nome: 'Focado',             desc: 'Complete 20 metas', metasMin: 20 },
  { id: 'horas_100',       icon: '⏱️', nome: 'Centenário',         desc: 'Acumule 100h estudadas', horasMin: 6000 },
  { id: 'revisao_mestre',  icon: '🔄', nome: 'Revisor Mestre',     desc: 'Complete 30 revisões', revisoesMin: 30 },
  { id: 'nivel_10',        icon: '👑', nome: 'Elite',              desc: 'Alcance o nível 10', nivelMin: 10 },
];

/* Títulos por nível */
const LEVEL_TITLES = [
  'Calouro','Estudante','Dedicado','Focado','Aplicado',
  'Avançado','Expert','Mestre','Veterano','Elite','Aprovado'
];

/* ── LocalStorage helpers ───────────────────────────────────── */
function save() {
  const data = {
    profile: STATE.profile,
    materias: STATE.materias,
    assuntos: STATE.assuntos,
    sessoes: STATE.sessoes,
    simulados: STATE.simulados,
    notas: STATE.notas,
    metas: STATE.metas,
    revisoes: STATE.revisoes,
    xp: STATE.xp,
    streak: STATE.streak,
    lastStudyDate: STATE.lastStudyDate,
  };
  localStorage.setItem('vestmaster_data', JSON.stringify(data));
}

function load() {
  const raw = localStorage.getItem('vestmaster_data');
  if (!raw) return;
  try {
    const data = JSON.parse(raw);
    Object.assign(STATE, data);
    // Garantir arrays
    ['materias','assuntos','sessoes','simulados','notas','metas','revisoes'].forEach(k => {
      if (!Array.isArray(STATE[k])) STATE[k] = [];
    });
  } catch(e) { console.warn('Erro ao carregar dados:', e); }
}

/* ── Utilidades ─────────────────────────────────────────────── */
function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function toast(msg, type = 'info', duration = 3000) {
  const container = document.getElementById('toastContainer');
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  const icons = { success:'✅', error:'❌', info:'ℹ️' };
  el.innerHTML = `<span>${icons[type]||'ℹ️'}</span> ${msg}`;
  container.appendChild(el);
  setTimeout(() => {
    el.classList.add('out');
    setTimeout(() => el.remove(), 300);
  }, duration);
}

function formatTime(seconds) {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
}

function formatHours(seconds) {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (h === 0) return `${m}m`;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

function today() {
  return new Date().toISOString().slice(0, 10);
}

function dateStr(date) {
  return new Date(date).toLocaleDateString('pt-BR', { day:'2-digit', month:'2-digit', year:'numeric' });
}

/* ── Inicialização ──────────────────────────────────────────── */
function init() {
  load();

  // Se não tiver matérias, carrega as padrão
  if (STATE.materias.length === 0) {
    STATE.materias = MATERIAS_PADRAO.map(m => ({
      id: uid(), nome: m.nome, emoji: m.emoji, cor: m.cor,
      criadoEm: new Date().toISOString()
    }));
    save();
  }

  updateStreak();
  renderAll();
  setupEventListeners();
  lucide.createIcons();
  updateGreeting();
}

/* ── Atualizar streak ───────────────────────────────────────── */
function updateStreak() {
  const t = today();
  if (!STATE.lastStudyDate) return;
  const last = new Date(STATE.lastStudyDate);
  const now  = new Date(t);
  const diff = Math.round((now - last) / (1000*60*60*24));
  if (diff > 1) { STATE.streak = 0; save(); }
}

/* ── Adicionar XP ───────────────────────────────────────────── */
function addXp(amount, reason = '') {
  STATE.xp += amount;
  if (reason) toast(`+${amount} XP — ${reason}`, 'success');
  checkAchievements();
  save();
  renderSidebarProfile();
  renderConquistas();
}

/* ── Calcular nível ─────────────────────────────────────────── */
function calcLevel(xp) {
  // Cada nível requer 500 * nível de XP
  let level = 1, acc = 0;
  while (true) {
    const needed = 500 * level;
    if (acc + needed > xp) {
      return { level, current: xp - acc, needed, pct: Math.round(((xp-acc)/needed)*100) };
    }
    acc += needed;
    level++;
    if (level > 50) return { level: 50, current: 0, needed: 1, pct: 100 };
  }
}

/* ── Check conquistas ───────────────────────────────────────── */
function checkAchievements() {
  const { level } = calcLevel(STATE.xp);
  const totalHoras = STATE.sessoes.reduce((a, s) => a + (s.duracao || 0), 0);
  const assuntosConcluidos = STATE.assuntos.filter(a => a.status === 'concluido').length;
  const revisoesFeitas = STATE.revisoes.filter(r => r.feita).length;
  const metasFeitas = STATE.metas.filter(m => m.concluida).length;

  ACHIEVEMENTS_DEF.forEach(def => {
    const jaDesbloqueou = (STATE.conquistas || []).includes(def.id);
    if (jaDesbloqueou) return;

    let unlock = false;
    if (def.xpMin && STATE.xp >= def.xpMin) unlock = true;
    if (def.streakMin && STATE.streak >= def.streakMin) unlock = true;
    if (def.simMin && STATE.simulados.length >= def.simMin) unlock = true;
    if (def.assuntosMin && assuntosConcluidos >= def.assuntosMin) unlock = true;
    if (def.notasMin && STATE.notas.length >= def.notasMin) unlock = true;
    if (def.metasMin && metasFeitas >= def.metasMin) unlock = true;
    if (def.horasMin && totalHoras >= def.horasMin) unlock = true;
    if (def.revisoesMin && revisoesFeitas >= def.revisoesMin) unlock = true;
    if (def.nivelMin && level >= def.nivelMin) unlock = true;

    if (unlock) {
      if (!STATE.conquistas) STATE.conquistas = [];
      STATE.conquistas.push(def.id);
      toast(`🏆 Conquista desbloqueada: ${def.nome}!`, 'success', 4000);
    }
  });
}

/* ── Render tudo ─────────────────────────────────────────────── */
function renderAll() {
  renderSidebarProfile();
  renderDashboard();
  renderMaterias();
  renderPlanejamento();
  renderAssuntos();
  renderRevisoes();
  renderSimulados();
  renderNotas();
  renderMetas();
  renderConquistas();
}

/* ── Sidebar profile ─────────────────────────────────────────── */
function renderSidebarProfile() {
  const { level } = calcLevel(STATE.xp);
  document.getElementById('sidebarName').textContent = STATE.profile.name;
  document.getElementById('sidebarXp').textContent = `${STATE.xp} XP`;
  document.getElementById('sidebarLevel').textContent = level;
  document.getElementById('avatarInitial').textContent = STATE.profile.name[0].toUpperCase();
  document.getElementById('streakDisplay').textContent = `${STATE.streak} dias`;

  // Badge de revisões pendentes
  const pendentes = contarRevisoesPendentes();
  const badge = document.getElementById('revisoesCount');
  badge.textContent = pendentes > 0 ? pendentes : '';
}

function contarRevisoesPendentes() {
  const t = today();
  return STATE.revisoes.filter(r => !r.feita && r.dataAgendada <= t).length;
}

/* ── DASHBOARD ───────────────────────────────────────────────── */
function renderDashboard() {
  updateGreeting();

  // Horas de hoje
  const t = today();
  const hojeSegs = STATE.sessoes
    .filter(s => s.data === t)
    .reduce((a, s) => a + (s.duracao || 0), 0);
  document.getElementById('hojeHoras').textContent = formatHours(hojeSegs);

  // Horas da semana
  const semanaSegs = getSemanaSessoes().reduce((a,s) => a + (s.duracao||0), 0);
  document.getElementById('semanaHoras').textContent = formatHours(semanaSegs);

  document.getElementById('dashXp').textContent = STATE.xp;
  document.getElementById('dashStreak').textContent = `${STATE.streak} dias`;

  renderWeekChart();
  renderDashMaterias();
  renderDashRevisoes();
  renderDashMetas();
}

function updateGreeting() {
  const h = new Date().getHours();
  const saudacao = h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
  const emoji = ['🌅','☀️','🚀','⭐','🌙'][Math.floor(Math.random()*5)];
  const el = document.getElementById('dashGreeting');
  if (el) el.textContent = `${saudacao}, ${STATE.profile.name}! ${emoji}`;
}

function getSemanaSessoes() {
  const now = new Date();
  const dow = now.getDay(); // 0=dom
  const startOfWeek = new Date(now);
  startOfWeek.setDate(now.getDate() - dow);
  startOfWeek.setHours(0,0,0,0);

  return STATE.sessoes.filter(s => {
    const d = new Date(s.data + 'T00:00:00');
    return d >= startOfWeek;
  });
}

function renderWeekChart() {
  const ctx = document.getElementById('weekChart');
  if (!ctx) return;

  const dias = ['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'];
  const now = new Date();
  const dow = now.getDay();

  const data = Array(7).fill(0);
  for (let i = 0; i < 7; i++) {
    const d = new Date(now);
    d.setDate(now.getDate() - dow + i);
    const ds = d.toISOString().slice(0,10);
    data[i] = STATE.sessoes
      .filter(s => s.data === ds)
      .reduce((a, s) => a + (s.duracao || 0), 0) / 3600; // horas
  }

  const isDark = document.documentElement.getAttribute('data-theme') !== 'light';
  const gridColor = isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)';
  const textColor = isDark ? '#8b92b0' : '#6b7280';

  if (STATE.weekChartInstance) STATE.weekChartInstance.destroy();
  STATE.weekChartInstance = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: dias,
      datasets: [{
        label: 'Horas',
        data,
        backgroundColor: data.map((v, i) => i === dow ? '#5b6ef5' : 'rgba(91,110,245,0.3)'),
        borderRadius: 8,
        borderSkipped: false,
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { display: false }, tooltip: {
        callbacks: { label: ctx => `${ctx.parsed.y.toFixed(1)}h` }
      }},
      scales: {
        x: { grid: { color: gridColor }, ticks: { color: textColor } },
        y: { grid: { color: gridColor }, ticks: { color: textColor, callback: v => `${v}h` }, beginAtZero: true }
      }
    }
  });
}

function renderDashMaterias() {
  const container = document.getElementById('dashMaterias');
  if (!container) return;

  const top5 = STATE.materias.slice(0, 5);
  if (top5.length === 0) {
    container.innerHTML = '<div class="empty-state"><p>Nenhuma matéria cadastrada.</p></div>';
    return;
  }

  container.innerHTML = top5.map(m => {
    const pct = calcMateriaPct(m.id);
    return `
      <div class="materia-progress-item">
        <div class="materia-progress-header">
          <span class="materia-progress-name">${m.emoji} ${m.nome}</span>
          <span class="materia-progress-pct">${pct}%</span>
        </div>
        <div class="progress-bar">
          <div class="progress-fill" style="width:${pct}%;background:${m.cor}"></div>
        </div>
      </div>`;
  }).join('');
}

function calcMateriaPct(materiaId) {
  const assuntos = STATE.assuntos.filter(a => a.materiaId === materiaId);
  if (assuntos.length === 0) return 0;
  const pts = assuntos.reduce((a, s) => {
    const map = { 'nao-iniciado': 0, 'estudando': 33, 'revisando': 67, 'concluido': 100 };
    return a + (map[s.status] || 0);
  }, 0);
  return Math.round(pts / assuntos.length);
}

function renderDashRevisoes() {
  const container = document.getElementById('dashRevisoes');
  if (!container) return;
  const t = today();
  const pendentes = STATE.revisoes
    .filter(r => !r.feita && r.dataAgendada <= t)
    .slice(0, 5);

  if (pendentes.length === 0) {
    container.innerHTML = `<div class="empty-state" style="padding:20px"><p>Nenhuma revisão pendente 🎉</p></div>`;
    return;
  }

  container.innerHTML = pendentes.map(r => {
    const mat = STATE.materias.find(m => m.id === r.materiaId);
    const urgente = r.dataAgendada < t;
    return `
      <div class="revision-item">
        <div class="rev-dot" style="background:${mat?.cor||'#5b6ef5'}"></div>
        <div class="rev-info">
          <div class="rev-name">${r.assuntoNome}</div>
          <div class="rev-meta">${mat?.nome || '?'} • ${r.tipo}</div>
        </div>
        <span class="rev-badge ${urgente ? 'urgente' : 'hoje'}">${urgente ? 'Atrasada' : 'Hoje'}</span>
      </div>`;
  }).join('');
}

function renderDashMetas() {
  const container = document.getElementById('dashMetas');
  if (!container) return;
  const t = today();
  const diarias = STATE.metas
    .filter(m => m.tipo === 'diarias' && (m.data === t || !m.data))
    .slice(0, 5);

  if (diarias.length === 0) {
    container.innerHTML = `<div class="empty-state" style="padding:20px"><p>Sem metas para hoje. <button class="text-btn" onclick="navigateTo('metas')">Criar meta</button></p></div>`;
    return;
  }

  container.innerHTML = diarias.map(meta => `
    <div class="meta-item-dash">
      <div class="meta-check ${meta.concluida ? 'done' : ''}" onclick="toggleMeta('${meta.id}')"></div>
      <span class="meta-text ${meta.concluida ? 'done' : ''}">${meta.titulo}</span>
    </div>
  `).join('');
}

/* ── MATÉRIAS ─────────────────────────────────────────────────── */
function renderMaterias() {
  const grid = document.getElementById('materiaGrid');
  if (!grid) return;

  if (STATE.materias.length === 0) {
    grid.innerHTML = `
      <div class="empty-state" style="grid-column:1/-1">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>
        <p>Nenhuma matéria cadastrada. Clique em "Nova Matéria" para começar.</p>
      </div>`;
    return;
  }

  grid.innerHTML = STATE.materias.map(m => {
    const pct = calcMateriaPct(m.id);
    const totalAssuntos = STATE.assuntos.filter(a => a.materiaId === m.id).length;
    const horas = formatHours(
      STATE.sessoes.filter(s => s.materiaId === m.id).reduce((a,s) => a + (s.duracao||0), 0)
    );
    return `
      <div class="materia-card" style="border-left-color:${m.cor}">
        <div class="materia-card-top">
          <div class="materia-icon-wrap" style="background:${m.cor}22; color:${m.cor}">
            <span style="font-size:1.5rem">${m.emoji}</span>
          </div>
          <div class="materia-actions">
            <button onclick="editMateria('${m.id}')" title="Editar"><i data-lucide="pencil"></i></button>
            <button class="del" onclick="deleteMateria('${m.id}')" title="Excluir"><i data-lucide="trash-2"></i></button>
          </div>
        </div>
        <div>
          <div class="materia-name">${m.nome}</div>
          <div class="materia-meta">${totalAssuntos} assuntos • ${horas} estudadas</div>
        </div>
        <div class="materia-progress">
          <div class="materia-pct-row">
            <span>Progresso</span>
            <span class="materia-pct" style="color:${m.cor}">${pct}%</span>
          </div>
          <div class="progress-bar">
            <div class="progress-fill" style="width:${pct}%;background:${m.cor}"></div>
          </div>
        </div>
        <div style="display:flex;gap:8px">
          <button class="btn btn-ghost btn-sm w-full" onclick="navigateTo('assuntos');filterByMateria('${m.id}')">
            <i data-lucide="list-checks"></i> Assuntos
          </button>
        </div>
      </div>`;
  }).join('');

  lucide.createIcons();
}

function openAddMateriaModal(editId = null) {
  const mat = editId ? STATE.materias.find(m => m.id === editId) : null;
  const colorOpts = MATERIA_COLORS.map(c =>
    `<div class="color-opt ${(mat?.cor||MATERIA_COLORS[0])===c?'selected':''}" style="background:${c}" data-color="${c}" onclick="selectColor(this,'${c}')"></div>`
  ).join('');
  const emojiOpts = MATERIA_EMOJIS.map(e =>
    `<span class="emoji-opt ${(mat?.emoji||'📚')===e?'selected':''}" onclick="selectEmoji(this,'${e}')">${e}</span>`
  ).join('');

  showModal(`
    <h2 class="modal-title">${editId ? 'Editar' : 'Nova'} Matéria</h2>
    <input type="hidden" id="mEditId" value="${editId||''}">
    <div class="form-group">
      <label>Nome</label>
      <input type="text" id="mNome" placeholder="Ex: Matemática" value="${mat?.nome||''}">
    </div>
    <div class="form-group">
      <label>Emoji</label>
      <div class="emoji-picker-row">${emojiOpts}</div>
      <input type="hidden" id="mEmoji" value="${mat?.emoji||'📚'}">
    </div>
    <div class="form-group">
      <label>Cor</label>
      <div class="color-picker-row">${colorOpts}</div>
      <input type="hidden" id="mCor" value="${mat?.cor||MATERIA_COLORS[0]}">
    </div>
    <div class="modal-actions">
      <button class="btn btn-ghost" onclick="closeModal()">Cancelar</button>
      <button class="btn btn-primary" onclick="saveMateria()">Salvar</button>
    </div>
  `);
}

function selectEmoji(el, emoji) {
  document.querySelectorAll('.emoji-opt').forEach(e => e.classList.remove('selected'));
  el.classList.add('selected');
  document.getElementById('mEmoji').value = emoji;
}

function selectColor(el, color) {
  document.querySelectorAll('.color-opt').forEach(e => e.classList.remove('selected'));
  el.classList.add('selected');
  document.getElementById('mCor').value = color;
}

function saveMateria() {
  const nome = document.getElementById('mNome').value.trim();
  const emoji = document.getElementById('mEmoji').value;
  const cor   = document.getElementById('mCor').value;
  const editId= document.getElementById('mEditId').value;

  if (!nome) return toast('Informe o nome da matéria.', 'error');

  if (editId) {
    const mat = STATE.materias.find(m => m.id === editId);
    if (mat) { mat.nome = nome; mat.emoji = emoji; mat.cor = cor; }
    toast('Matéria atualizada!', 'success');
  } else {
    STATE.materias.push({ id: uid(), nome, emoji, cor, criadoEm: new Date().toISOString() });
    toast('Matéria adicionada!', 'success');
    addXp(10, 'Nova matéria');
  }

  save(); closeModal(); renderMaterias(); renderDashMaterias(); renderSidebarProfile();
  populateMateriaSelects();
}

function editMateria(id) { openAddMateriaModal(id); }

function deleteMateria(id) {
  if (!confirm('Excluir esta matéria? Todos os assuntos e notas serão removidos.')) return;
  STATE.materias = STATE.materias.filter(m => m.id !== id);
  STATE.assuntos = STATE.assuntos.filter(a => a.materiaId !== id);
  STATE.notas    = STATE.notas.filter(n => n.materiaId !== id);
  save(); renderMaterias(); renderAssuntos(); renderNotas();
  toast('Matéria removida.', 'info');
}

/* ── PLANEJAMENTO ──────────────────────────────────────────────── */
function renderPlanejamento() {
  renderWeeklyGrid();
  renderMonthlyCalendar();
}

function renderWeeklyGrid() {
  const grid = document.getElementById('weeklyGrid');
  if (!grid) return;

  const dias = ['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'];
  const now = new Date();
  const dow = now.getDay();

  grid.innerHTML = dias.map((dia, i) => {
    const d = new Date(now);
    d.setDate(now.getDate() - dow + i);
    const ds = d.toISOString().slice(0,10);
    const isToday = i === dow;

    const sessoes = STATE.sessoes.filter(s => s.data === ds && s.agendada);
    const sessHtml = sessoes.map(s => {
      const mat = STATE.materias.find(m => m.id === s.materiaId);
      return `
        <div class="session-pill" style="background:${mat?.cor||'#5b6ef5'}22;color:${mat?.cor||'#5b6ef5'}">
          ${mat?.emoji||'📚'} ${mat?.nome||'?'}
          ${s.horario ? `<div class="s-time">${s.horario}</div>` : ''}
          <button class="s-del" onclick="deleteSessao('${s.id}')">✕</button>
        </div>`;
    }).join('');

    return `
      <div class="week-day ${isToday ? 'today' : ''}">
        <div class="week-day-header">
          <div class="week-day-name">${dia}</div>
          <div class="week-day-num">${d.getDate()}</div>
        </div>
        <div class="week-sessions" id="ws-${ds}">${sessHtml}</div>
        <button class="text-btn" style="margin-top:8px;font-size:0.75rem" onclick="addSessaoNoDia('${ds}')">+ Adicionar</button>
      </div>`;
  }).join('');
}

function renderMonthlyCalendar() {
  const cal = document.getElementById('monthlyCalendar');
  if (!cal) return;

  const d = STATE.calendarDate;
  const year = d.getFullYear();
  const month = d.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month+1, 0).getDate();
  const monthNames = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];

  const dayNames = ['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'];
  const dayNamesHtml = dayNames.map(d => `<div class="cal-day-name">${d}</div>`).join('');

  let cells = '';
  // Células vazias antes do primeiro dia
  for (let i = 0; i < firstDay; i++) {
    const pd = new Date(year, month, -firstDay+i+1);
    cells += `<div class="cal-day other-month"><div class="cal-day-num">${pd.getDate()}</div></div>`;
  }

  const t = today();
  for (let day = 1; day <= daysInMonth; day++) {
    const ds = `${year}-${String(month+1).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
    const isToday = ds === t;
    const sessoes = STATE.sessoes.filter(s => s.data === ds && s.agendada).slice(0,2);
    const events = sessoes.map(s => {
      const mat = STATE.materias.find(m => m.id === s.materiaId);
      return `<div class="cal-event" style="background:${mat?.cor||'#5b6ef5'}33;color:${mat?.cor||'#5b6ef5'}">${mat?.emoji||'📚'} ${mat?.nome||'?'}</div>`;
    }).join('');

    cells += `
      <div class="cal-day ${isToday ? 'today' : ''}" onclick="addSessaoNoDia('${ds}')">
        <div class="cal-day-num">${day}</div>
        <div class="cal-events">${events}</div>
      </div>`;
  }

  // Completar última semana
  const totalCells = firstDay + daysInMonth;
  const remaining = totalCells % 7 === 0 ? 0 : 7 - (totalCells % 7);
  for (let i = 1; i <= remaining; i++) {
    cells += `<div class="cal-day other-month"><div class="cal-day-num">${i}</div></div>`;
  }

  cal.innerHTML = `
    <div class="cal-header">
      <button class="cal-nav" onclick="changeMonth(-1)"><i data-lucide="chevron-left"></i></button>
      <h3>${monthNames[month]} ${year}</h3>
      <button class="cal-nav" onclick="changeMonth(1)"><i data-lucide="chevron-right"></i></button>
    </div>
    <div class="cal-grid">${dayNamesHtml}${cells}</div>`;

  lucide.createIcons();
}

function changeMonth(dir) {
  const d = STATE.calendarDate;
  STATE.calendarDate = new Date(d.getFullYear(), d.getMonth() + dir, 1);
  renderMonthlyCalendar();
}

function addSessaoNoDia(ds) {
  const matOptions = STATE.materias.map(m =>
    `<option value="${m.id}">${m.emoji} ${m.nome}</option>`
  ).join('');

  showModal(`
    <h2 class="modal-title">Agendar Sessão</h2>
    <div class="form-group">
      <label>Data</label>
      <input type="date" id="sessData" value="${ds}">
    </div>
    <div class="form-group">
      <label>Matéria</label>
      <select id="sessMateria">${matOptions}</select>
    </div>
    <div class="form-row">
      <div class="form-group">
        <label>Horário</label>
        <input type="time" id="sessHorario">
      </div>
      <div class="form-group">
        <label>Duração (min)</label>
        <input type="number" id="sessDuracao" placeholder="60" min="15" step="15">
      </div>
    </div>
    <div class="form-group">
      <label>Prioridade</label>
      <select id="sessPrioridade">
        <option value="alta">🔴 Alta</option>
        <option value="media" selected>🟡 Média</option>
        <option value="baixa">🟢 Baixa</option>
      </select>
    </div>
    <div class="modal-actions">
      <button class="btn btn-ghost" onclick="closeModal()">Cancelar</button>
      <button class="btn btn-primary" onclick="saveSessaoAgendada()">Agendar</button>
    </div>
  `);
}

function saveSessaoAgendada() {
  const data       = document.getElementById('sessData').value;
  const materiaId  = document.getElementById('sessMateria').value;
  const horario    = document.getElementById('sessHorario').value;
  const durMin     = parseInt(document.getElementById('sessDuracao').value) || 60;
  const prioridade = document.getElementById('sessPrioridade').value;

  if (!data || !materiaId) return toast('Preencha data e matéria.', 'error');

  STATE.sessoes.push({
    id: uid(), data, materiaId, horario, duracao: durMin * 60,
    prioridade, agendada: true, feita: false
  });
  save(); closeModal(); renderPlanejamento();
  toast('Sessão agendada!', 'success');
}

function deleteSessao(id) {
  STATE.sessoes = STATE.sessoes.filter(s => s.id !== id);
  save(); renderPlanejamento();
}

/* ── ASSUNTOS ─────────────────────────────────────────────────── */
let _assuntoMateriaFilter = null;

function filterByMateria(id) { _assuntoMateriaFilter = id; renderAssuntos(); }

function renderAssuntos() {
  const container = document.getElementById('assuntosContainer');
  if (!container) return;

  const search = (document.getElementById('searchAssunto')?.value || '').toLowerCase();
  const filter = STATE.currentFilter;

  // Agrupar por matéria
  let materias = STATE.materias;
  if (_assuntoMateriaFilter) materias = materias.filter(m => m.id === _assuntoMateriaFilter);

  const groupsHtml = materias.map(mat => {
    let assuntos = STATE.assuntos.filter(a => a.materiaId === mat.id);
    if (filter !== 'all') assuntos = assuntos.filter(a => a.status === filter);
    if (search) assuntos = assuntos.filter(a => a.nome.toLowerCase().includes(search));

    if (assuntos.length === 0) return '';

    const assuntosHtml = assuntos.map(a => `
      <div class="assunto-item" id="assunto-${a.id}">
        <div class="assunto-status">
          <span class="status-badge ${a.status}" onclick="cycleStatus('${a.id}')">${statusLabel(a.status)}</span>
        </div>
        <div class="assunto-info">
          <div class="assunto-name">${a.nome}</div>
          <div class="assunto-progress-mini">
            <div class="assunto-progress-fill" style="width:${statusPct(a.status)}%;background:${mat.cor}"></div>
          </div>
        </div>
        <div class="assunto-actions">
          <button onclick="editAssunto('${a.id}')" title="Editar"><i data-lucide="pencil"></i></button>
          <button onclick="agendarRevisao('${a.id}')" title="Agendar revisão"><i data-lucide="refresh-cw"></i></button>
          <button class="del" onclick="deleteAssunto('${a.id}')" title="Excluir"><i data-lucide="trash-2"></i></button>
        </div>
      </div>`).join('');

    return `
      <div class="assuntos-materia-group">
        <div class="assuntos-materia-title">
          <div class="dot" style="background:${mat.cor}"></div>
          <h3>${mat.emoji} ${mat.nome}</h3>
          <span style="font-size:0.75rem;color:var(--text-muted)">${assuntos.length} assuntos</span>
        </div>
        <div class="assuntos-list">${assuntosHtml}</div>
      </div>`;
  }).join('');

  container.innerHTML = groupsHtml || `
    <div class="empty-state">
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>
      <p>Nenhum assunto encontrado.</p>
    </div>`;

  lucide.createIcons();
}

function statusLabel(s) {
  const map = { 'nao-iniciado': 'Não Iniciado', 'estudando': 'Estudando', 'revisando': 'Revisando', 'concluido': 'Concluído' };
  return map[s] || s;
}

function statusPct(s) {
  const map = { 'nao-iniciado': 0, 'estudando': 33, 'revisando': 67, 'concluido': 100 };
  return map[s] || 0;
}

function cycleStatus(id) {
  const order = ['nao-iniciado', 'estudando', 'revisando', 'concluido'];
  const a = STATE.assuntos.find(x => x.id === id);
  if (!a) return;
  const idx = order.indexOf(a.status);
  a.status = order[(idx + 1) % order.length];
  if (a.status === 'concluido') {
    addXp(20, 'Assunto concluído');
    agendarRevisaoAutomatica(a);
  }
  save(); renderAssuntos(); renderDashMaterias();
}

function agendarRevisaoAutomatica(assunto) {
  const mat = STATE.materias.find(m => m.id === assunto.materiaId);
  const tipos = [
    { tipo: 'Revisão 1 dia',  dias: 1  },
    { tipo: 'Revisão 7 dias', dias: 7  },
    { tipo: 'Revisão 30 dias',dias: 30 },
  ];
  tipos.forEach(t => {
    const data = new Date();
    data.setDate(data.getDate() + t.dias);
    STATE.revisoes.push({
      id: uid(),
      assuntoId: assunto.id,
      assuntoNome: assunto.nome,
      materiaId: assunto.materiaId,
      materiaNome: mat?.nome || '',
      tipo: t.tipo,
      dataAgendada: data.toISOString().slice(0,10),
      feita: false,
    });
  });
  save();
}

function agendarRevisao(assuntoId) {
  const a = STATE.assuntos.find(x => x.id === assuntoId);
  if (!a) return;

  showModal(`
    <h2 class="modal-title">Agendar Revisão Manual</h2>
    <p style="margin-bottom:16px;font-size:0.9rem;color:var(--text-muted)">Assunto: <strong>${a.nome}</strong></p>
    <div class="form-group">
      <label>Tipo de Revisão</label>
      <select id="revTipo">
        <option value="Revisão 1 dia">Revisão 1 dia</option>
        <option value="Revisão 7 dias">Revisão 7 dias</option>
        <option value="Revisão 30 dias">Revisão 30 dias</option>
        <option value="Revisão personalizada">Personalizada</option>
      </select>
    </div>
    <div class="form-group">
      <label>Data</label>
      <input type="date" id="revData" value="${today()}">
    </div>
    <div class="modal-actions">
      <button class="btn btn-ghost" onclick="closeModal()">Cancelar</button>
      <button class="btn btn-primary" onclick="saveRevisaoManual('${assuntoId}')">Agendar</button>
    </div>
  `);
}

function saveRevisaoManual(assuntoId) {
  const a   = STATE.assuntos.find(x => x.id === assuntoId);
  const mat = STATE.materias.find(m => m.id === a?.materiaId);
  const tipo = document.getElementById('revTipo').value;
  const data = document.getElementById('revData').value;

  STATE.revisoes.push({
    id: uid(),
    assuntoId, assuntoNome: a?.nome || '',
    materiaId: a?.materiaId, materiaNome: mat?.nome || '',
    tipo, dataAgendada: data, feita: false,
  });
  save(); closeModal(); renderRevisoes();
  toast('Revisão agendada!', 'success');
}

function openAddAssuntoModal(editId = null) {
  const a = editId ? STATE.assuntos.find(x => x.id === editId) : null;
  const matOptions = STATE.materias.map(m =>
    `<option value="${m.id}" ${(a?.materiaId === m.id || (!a && _assuntoMateriaFilter === m.id)) ? 'selected' : ''}>${m.emoji} ${m.nome}</option>`
  ).join('');

  showModal(`
    <h2 class="modal-title">${editId ? 'Editar' : 'Novo'} Assunto</h2>
    <input type="hidden" id="aEditId" value="${editId||''}">
    <div class="form-group">
      <label>Matéria</label>
      <select id="aMateria">${matOptions}</select>
    </div>
    <div class="form-group">
      <label>Nome do Assunto</label>
      <input type="text" id="aNome" placeholder="Ex: Funções do 2º grau" value="${a?.nome||''}">
    </div>
    <div class="form-group">
      <label>Status</label>
      <select id="aStatus">
        <option value="nao-iniciado" ${(a?.status||'nao-iniciado')==='nao-iniciado'?'selected':''}>Não Iniciado</option>
        <option value="estudando" ${a?.status==='estudando'?'selected':''}>Estudando</option>
        <option value="revisando" ${a?.status==='revisando'?'selected':''}>Revisando</option>
        <option value="concluido" ${a?.status==='concluido'?'selected':''}>Concluído</option>
      </select>
    </div>
    <div class="modal-actions">
      <button class="btn btn-ghost" onclick="closeModal()">Cancelar</button>
      <button class="btn btn-primary" onclick="saveAssunto()">Salvar</button>
    </div>
  `);
}

function saveAssunto() {
  const editId   = document.getElementById('aEditId').value;
  const materiaId= document.getElementById('aMateria').value;
  const nome     = document.getElementById('aNome').value.trim();
  const status   = document.getElementById('aStatus').value;

  if (!nome || !materiaId) return toast('Preencha todos os campos.', 'error');

  if (editId) {
    const a = STATE.assuntos.find(x => x.id === editId);
    if (a) { a.nome = nome; a.materiaId = materiaId; a.status = status; }
    toast('Assunto atualizado!', 'success');
  } else {
    STATE.assuntos.push({ id: uid(), nome, materiaId, status, criadoEm: new Date().toISOString() });
    addXp(5, 'Novo assunto cadastrado');
    toast('Assunto adicionado!', 'success');
  }

  save(); closeModal(); renderAssuntos(); renderDashMaterias();
}

function editAssunto(id) { openAddAssuntoModal(id); }

function deleteAssunto(id) {
  if (!confirm('Excluir este assunto?')) return;
  STATE.assuntos = STATE.assuntos.filter(a => a.id !== id);
  STATE.revisoes = STATE.revisoes.filter(r => r.assuntoId !== id);
  save(); renderAssuntos(); renderRevisoes();
  toast('Assunto removido.', 'info');
}

/* ── REVISÕES ─────────────────────────────────────────────────── */
function renderRevisoes() {
  const container = document.getElementById('revisoesContainer');
  if (!container) return;

  const t = today();
  let revisoes = STATE.revisoes;
  const tab = STATE.currentRevTab;

  if (tab === 'hoje') revisoes = revisoes.filter(r => !r.feita && r.dataAgendada <= t);
  else if (tab === 'proximas') revisoes = revisoes.filter(r => !r.feita && r.dataAgendada > t);
  else revisoes = revisoes.filter(r => r.feita);

  // Atualizar badge
  const hojeCount = STATE.revisoes.filter(r => !r.feita && r.dataAgendada <= t).length;
  document.getElementById('revHojeCount').textContent = hojeCount > 0 ? hojeCount : '';
  document.getElementById('revisoesCount').textContent = hojeCount > 0 ? hojeCount : '';

  if (revisoes.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M1 4v6h6"/><path d="M3.51 15a9 9 0 1 0 .49-6.84"/></svg>
        <p>${tab === 'hoje' ? 'Sem revisões para hoje! 🎉' : tab === 'proximas' ? 'Sem revisões futuras.' : 'Nenhuma revisão concluída.'}</p>
      </div>`;
    return;
  }

  container.innerHTML = revisoes.map(r => {
    const mat = STATE.materias.find(m => m.id === r.materiaId);
    const tipoCor = { 'Revisão 1 dia': '#ef4444', 'Revisão 7 dias': '#f59e0b', 'Revisão 30 dias': '#22c55e' };
    const cor = tipoCor[r.tipo] || '#5b6ef5';

    return `
      <div class="revisao-card">
        <div class="rev-icon" style="background:${mat?.cor||cor}22;color:${mat?.cor||cor}">
          <span>${mat?.emoji||'📚'}</span>
        </div>
        <div class="rev-content">
          <div class="rev-title">${r.assuntoNome}</div>
          <div class="rev-sub">${mat?.nome||'?'} • ${r.tipo} • ${dateStr(r.dataAgendada)}</div>
        </div>
        <div class="rev-action">
          ${!r.feita ? `<button class="btn btn-primary btn-sm" onclick="concluirRevisao('${r.id}')"><i data-lucide="check"></i> Feita</button>` : `<span style="color:var(--green);font-size:0.8rem">✅ Concluída</span>`}
          <button class="btn btn-ghost btn-sm" onclick="deleteRevisao('${r.id}')"><i data-lucide="trash-2"></i></button>
        </div>
      </div>`;
  }).join('');

  lucide.createIcons();
}

function concluirRevisao(id) {
  const r = STATE.revisoes.find(x => x.id === id);
  if (r) { r.feita = true; r.feitaEm = new Date().toISOString(); }
  addXp(15, 'Revisão concluída');
  save(); renderRevisoes(); renderDashRevisoes(); renderSidebarProfile();
  toast('Revisão marcada como concluída!', 'success');
}

function deleteRevisao(id) {
  STATE.revisoes = STATE.revisoes.filter(r => r.id !== id);
  save(); renderRevisoes();
}

/* ── SIMULADOS ────────────────────────────────────────────────── */
function renderSimulados() {
  const t = STATE.simulados.reduce((a, s) => a + s.total, 0);
  const ac = STATE.simulados.reduce((a, s) => a + s.acertos, 0);
  const taxa = t > 0 ? Math.round((ac/t)*100) : 0;
  const melhor = STATE.simulados.length > 0
    ? Math.max(...STATE.simulados.map(s => Math.round((s.acertos/s.total)*100))) + '%'
    : '—';

  document.getElementById('totalQuestoes').textContent = t;
  document.getElementById('taxaAcerto').textContent = taxa + '%';
  document.getElementById('totalSimulados').textContent = STATE.simulados.length;
  document.getElementById('melhorResultado').textContent = melhor;

  renderSimChart();
  renderSimuladosList();
}

function renderSimChart() {
  const ctx = document.getElementById('simChart');
  if (!ctx) return;

  // Agrupar por matéria
  const materias = STATE.materias.slice(0, 8);
  const labels = materias.map(m => m.nome);
  const data = materias.map(m => {
    const sims = STATE.simulados.filter(s => s.materiaId === m.id);
    if (sims.length === 0) return 0;
    const t = sims.reduce((a,s) => a+s.total,0);
    const ac = sims.reduce((a,s) => a+s.acertos,0);
    return t > 0 ? Math.round((ac/t)*100) : 0;
  });

  const isDark = document.documentElement.getAttribute('data-theme') !== 'light';
  const gridColor = isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)';
  const textColor = isDark ? '#8b92b0' : '#6b7280';

  if (STATE.simChartInstance) STATE.simChartInstance.destroy();
  STATE.simChartInstance = new Chart(ctx, {
    type: 'radar',
    data: {
      labels,
      datasets: [{
        label: 'Taxa de Acerto (%)',
        data,
        borderColor: '#5b6ef5',
        backgroundColor: 'rgba(91,110,245,0.15)',
        pointBackgroundColor: '#5b6ef5',
        pointRadius: 4,
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        r: {
          min: 0, max: 100,
          ticks: { color: textColor, font: { size: 10 } },
          grid: { color: gridColor },
          pointLabels: { color: textColor, font: { size: 11 } }
        }
      }
    }
  });
}

function renderSimuladosList() {
  const container = document.getElementById('simuladosList');
  if (!container) return;

  if (STATE.simulados.length === 0) {
    container.innerHTML = `<div class="empty-state" style="padding:24px"><p>Nenhum simulado registrado.</p></div>`;
    return;
  }

  const sorted = [...STATE.simulados].sort((a,b) => b.data.localeCompare(a.data));
  container.innerHTML = `<div class="simulados-list">${
    sorted.map(s => {
      const mat = STATE.materias.find(m => m.id === s.materiaId);
      const pct = Math.round((s.acertos/s.total)*100);
      const cor = pct >= 70 ? '#22c55e' : pct >= 50 ? '#f59e0b' : '#ef4444';
      return `
        <div class="simulado-item">
          <div class="simulado-info">
            <div class="simulado-name">${mat?.emoji||'📊'} ${s.nome}</div>
            <div class="simulado-date">${dateStr(s.data)} • ${s.acertos}/${s.total} questões</div>
          </div>
          <div class="simulado-score" style="color:${cor}">${pct}%</div>
          <button class="btn btn-ghost btn-sm" onclick="deleteSimulado('${s.id}')"><i data-lucide="trash-2"></i></button>
        </div>`;
    }).join('')
  }</div>`;

  lucide.createIcons();
}

function openAddSimuladoModal() {
  const matOptions = STATE.materias.map(m =>
    `<option value="${m.id}">${m.emoji} ${m.nome}</option>`
  ).join('');

  showModal(`
    <h2 class="modal-title">Registrar Simulado / Questões</h2>
    <div class="form-group">
      <label>Nome / Descrição</label>
      <input type="text" id="simNome" placeholder="Ex: ENEM 2023 — Matemática">
    </div>
    <div class="form-group">
      <label>Matéria</label>
      <select id="simMateria">${matOptions}</select>
    </div>
    <div class="form-row">
      <div class="form-group">
        <label>Total de Questões</label>
        <input type="number" id="simTotal" placeholder="45" min="1">
      </div>
      <div class="form-group">
        <label>Acertos</label>
        <input type="number" id="simAcertos" placeholder="30" min="0">
      </div>
    </div>
    <div class="form-group">
      <label>Data</label>
      <input type="date" id="simData" value="${today()}">
    </div>
    <div class="modal-actions">
      <button class="btn btn-ghost" onclick="closeModal()">Cancelar</button>
      <button class="btn btn-primary" onclick="saveSimulado()">Salvar</button>
    </div>
  `);
}

function saveSimulado() {
  const nome     = document.getElementById('simNome').value.trim();
  const materiaId= document.getElementById('simMateria').value;
  const total    = parseInt(document.getElementById('simTotal').value);
  const acertos  = parseInt(document.getElementById('simAcertos').value);
  const data     = document.getElementById('simData').value;

  if (!nome || !total || isNaN(acertos)) return toast('Preencha todos os campos.', 'error');
  if (acertos > total) return toast('Acertos não pode ser maior que o total.', 'error');

  STATE.simulados.push({ id: uid(), nome, materiaId, total, acertos, data });
  const pct = Math.round((acertos/total)*100);
  addXp(pct / 2 | 0, 'Simulado registrado');
  save(); closeModal(); renderSimulados();
  toast('Simulado registrado!', 'success');
}

function deleteSimulado(id) {
  STATE.simulados = STATE.simulados.filter(s => s.id !== id);
  save(); renderSimulados();
}

/* ── ANOTAÇÕES ────────────────────────────────────────────────── */
function renderNotas() {
  const list = document.getElementById('notasList');
  if (!list) return;

  if (STATE.notas.length === 0) {
    list.innerHTML = `<div class="empty-state" style="padding:24px;height:200px"><p>Nenhuma nota.</p></div>`;
    return;
  }

  const sorted = [...STATE.notas].sort((a,b) => b.updatedAt.localeCompare(a.updatedAt));
  list.innerHTML = sorted.map(n => {
    const mat = STATE.materias.find(m => m.id === n.materiaId);
    return `
      <div class="nota-list-item ${n.id === STATE.activeNota ? 'active' : ''}" onclick="openNota('${n.id}')">
        <div class="nota-list-title">${n.titulo || 'Sem título'}</div>
        <div class="nota-list-preview">${n.conteudo?.slice(0,60) || 'Nota vazia'}</div>
        <div class="nota-list-meta">${mat?.nome || ''} • ${dateStr(n.updatedAt)}</div>
      </div>`;
  }).join('');

  if (STATE.activeNota) {
    const n = STATE.notas.find(x => x.id === STATE.activeNota);
    if (n) renderNotaEditor(n);
  }
}

function openNota(id) {
  STATE.activeNota = id;
  renderNotas();
}

function renderNotaEditor(nota) {
  const editor = document.getElementById('notaEditor');
  if (!editor) return;

  const mat = STATE.materias.find(m => m.id === nota.materiaId);
  const matOptions = STATE.materias.map(m =>
    `<option value="${m.id}" ${m.id === nota.materiaId ? 'selected' : ''}>${m.emoji} ${m.nome}</option>`
  ).join('');

  editor.innerHTML = `
    <div class="nota-editor-active">
      <div class="nota-editor-header">
        <input class="nota-title-input" id="notaTitleInput" value="${nota.titulo||''}" placeholder="Título da nota..." oninput="autoSaveNota('${nota.id}')">
        <div style="display:flex;align-items:center;gap:8px">
          <select style="background:var(--bg-elevated);border:1px solid var(--border);border-radius:6px;padding:4px 8px;font-size:0.8rem;color:var(--text-primary);cursor:pointer" onchange="changeNotaMateria('${nota.id}',this.value)">${matOptions}</select>
          <button class="btn btn-danger btn-sm" onclick="deleteNota('${nota.id}')"><i data-lucide="trash-2"></i></button>
        </div>
      </div>
      <textarea class="nota-content-area" id="notaContentArea" placeholder="Escreva seus resumos e anotações aqui..." oninput="autoSaveNota('${nota.id}')">${nota.conteudo||''}</textarea>
    </div>`;

  lucide.createIcons();
}

function autoSaveNota(id) {
  const nota = STATE.notas.find(n => n.id === id);
  if (!nota) return;
  nota.titulo    = document.getElementById('notaTitleInput')?.value || '';
  nota.conteudo  = document.getElementById('notaContentArea')?.value || '';
  nota.updatedAt = new Date().toISOString();
  save();
}

function changeNotaMateria(id, materiaId) {
  const nota = STATE.notas.find(n => n.id === id);
  if (nota) { nota.materiaId = materiaId; save(); }
}

function addNota() {
  const matOptions = STATE.materias.map(m =>
    `<option value="${m.id}">${m.emoji} ${m.nome}</option>`
  ).join('');

  showModal(`
    <h2 class="modal-title">Nova Nota</h2>
    <div class="form-group">
      <label>Matéria</label>
      <select id="notaMateria">${matOptions}</select>
    </div>
    <div class="form-group">
      <label>Título</label>
      <input type="text" id="notaTitulo" placeholder="Ex: Resumo de Cinemática">
    </div>
    <div class="modal-actions">
      <button class="btn btn-ghost" onclick="closeModal()">Cancelar</button>
      <button class="btn btn-primary" onclick="saveNovaNota()">Criar</button>
    </div>
  `);
}

function saveNovaNota() {
  const materiaId = document.getElementById('notaMateria').value;
  const titulo    = document.getElementById('notaTitulo').value.trim();

  const nota = {
    id: uid(), materiaId, titulo,
    conteudo: '',
    criadoEm: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  STATE.notas.push(nota);
  STATE.activeNota = nota.id;
  addXp(5, 'Nova nota criada');
  save(); closeModal(); renderNotas();
  toast('Nota criada!', 'success');
}

function deleteNota(id) {
  if (!confirm('Excluir esta nota?')) return;
  STATE.notas = STATE.notas.filter(n => n.id !== id);
  STATE.activeNota = null;
  save(); renderNotas();
  toast('Nota excluída.', 'info');
}

/* ── METAS ────────────────────────────────────────────────────── */
function renderMetas() {
  const container = document.getElementById('metasContainer');
  if (!container) return;

  const t = today();
  let metas = STATE.metas.filter(m => m.tipo === STATE.currentMetaTab);

  // Para diárias, filtrar pelo dia ou sem data
  if (STATE.currentMetaTab === 'diarias') {
    metas = metas.filter(m => !m.data || m.data === t);
  }

  if (metas.length === 0) {
    container.innerHTML = `
      <div class="empty-state" style="grid-column:1/-1">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>
        <p>Nenhuma meta cadastrada. Crie uma nova meta!</p>
      </div>`;
    return;
  }

  container.innerHTML = metas.map(meta => {
    const pct = meta.atual != null
      ? Math.min(100, Math.round((meta.atual / meta.meta) * 100))
      : (meta.concluida ? 100 : 0);

    return `
      <div class="meta-card">
        <div class="meta-card-header">
          <div>
            <div class="meta-title">${meta.titulo}</div>
            ${meta.descricao ? `<div class="meta-description">${meta.descricao}</div>` : ''}
          </div>
          <div class="meta-card-actions">
            <button onclick="toggleMeta('${meta.id}')" title="Marcar como feita">
              <i data-lucide="${meta.concluida ? 'check-circle' : 'circle'}"></i>
            </button>
            <button class="del" onclick="deleteMeta('${meta.id}')">
              <i data-lucide="trash-2"></i>
            </button>
          </div>
        </div>
        <div class="meta-progress-info">
          <span class="meta-progress-label">${meta.atual != null ? `${meta.atual} / ${meta.meta} ${meta.unidade||''}` : (meta.concluida ? 'Concluída ✅' : 'Pendente')}</span>
          <span class="meta-progress-val">${pct}%</span>
        </div>
        <div class="progress-bar">
          <div class="progress-fill" style="width:${pct}%;background:${pct>=100?'var(--green)':'var(--accent)'}"></div>
        </div>
        ${meta.atual != null ? `
          <div style="display:flex;gap:8px;margin-top:4px">
            <button class="btn btn-ghost btn-sm" onclick="updateMetaProgress('${meta.id}',-1)">−</button>
            <button class="btn btn-primary btn-sm" onclick="updateMetaProgress('${meta.id}',1)">+</button>
          </div>` : ''}
      </div>`;
  }).join('');

  lucide.createIcons();
}

function toggleMeta(id) {
  const m = STATE.metas.find(x => x.id === id);
  if (!m) return;
  m.concluida = !m.concluida;
  if (m.concluida) addXp(10, 'Meta concluída');
  save(); renderMetas(); renderDashMetas();
}

function updateMetaProgress(id, delta) {
  const m = STATE.metas.find(x => x.id === id);
  if (!m) return;
  m.atual = Math.max(0, Math.min(m.meta, (m.atual || 0) + delta));
  if (m.atual >= m.meta) { m.concluida = true; addXp(15, 'Meta atingida'); }
  save(); renderMetas();
}

function deleteMeta(id) {
  STATE.metas = STATE.metas.filter(m => m.id !== id);
  save(); renderMetas();
}

function openAddMetaModal() {
  showModal(`
    <h2 class="modal-title">Nova Meta</h2>
    <div class="form-group">
      <label>Tipo</label>
      <select id="metaTipo">
        <option value="diarias">Diária</option>
        <option value="semanais">Semanal</option>
        <option value="mensais">Mensal</option>
      </select>
    </div>
    <div class="form-group">
      <label>Título</label>
      <input type="text" id="metaTitulo" placeholder="Ex: Estudar 4 horas">
    </div>
    <div class="form-group">
      <label>Descrição (opcional)</label>
      <input type="text" id="metaDesc" placeholder="Detalhes da meta">
    </div>
    <div class="form-row">
      <div class="form-group">
        <label>Meta quantitativa (opcional)</label>
        <input type="number" id="metaQtd" placeholder="Ex: 10" min="1">
      </div>
      <div class="form-group">
        <label>Unidade</label>
        <input type="text" id="metaUnid" placeholder="Ex: questões, horas">
      </div>
    </div>
    <div class="modal-actions">
      <button class="btn btn-ghost" onclick="closeModal()">Cancelar</button>
      <button class="btn btn-primary" onclick="saveMeta()">Salvar</button>
    </div>
  `);
}

function saveMeta() {
  const tipo     = document.getElementById('metaTipo').value;
  const titulo   = document.getElementById('metaTitulo').value.trim();
  const descricao= document.getElementById('metaDesc').value.trim();
  const qtd      = parseInt(document.getElementById('metaQtd').value);
  const unidade  = document.getElementById('metaUnid').value.trim();

  if (!titulo) return toast('Informe o título da meta.', 'error');

  const meta = {
    id: uid(), tipo, titulo, descricao,
    meta: isNaN(qtd) ? null : qtd,
    atual: isNaN(qtd) ? null : 0,
    unidade: unidade || '',
    concluida: false,
    data: tipo === 'diarias' ? today() : null,
  };

  STATE.metas.push(meta);
  save(); closeModal(); renderMetas(); renderDashMetas();
  toast('Meta criada!', 'success');
}

/* ── CONQUISTAS ───────────────────────────────────────────────── */
function renderConquistas() {
  const grid = document.getElementById('achievementsGrid');
  if (!grid) return;

  const unlocked = STATE.conquistas || [];
  const { level, current, needed, pct } = calcLevel(STATE.xp);
  const title = LEVEL_TITLES[Math.min(level-1, LEVEL_TITLES.length-1)] || 'Mestre';

  document.getElementById('levelNumber').textContent = level;
  document.getElementById('levelTitle').textContent = title;
  document.getElementById('levelXpInfo').textContent = `${current} / ${needed} XP`;
  document.getElementById('levelProgressFill').style.width = pct + '%';

  document.getElementById('sidebarLevel').textContent = level;

  grid.innerHTML = ACHIEVEMENTS_DEF.map(def => {
    const isUnlocked = unlocked.includes(def.id);
    return `
      <div class="achievement-card ${isUnlocked ? 'unlocked' : 'locked'}">
        <div class="achievement-icon">${def.icon}</div>
        <div class="achievement-name">${def.nome}</div>
        <div class="achievement-desc">${def.desc}</div>
        <span class="achievement-status">${isUnlocked ? '✅ Desbloqueada' : '🔒 Bloqueada'}</span>
      </div>`;
  }).join('');
}

/* ── TIMER DE ESTUDOS ─────────────────────────────────────────── */
function populateMateriaSelects() {
  const sel = document.getElementById('timerMateriaSelect');
  if (!sel) return;
  sel.innerHTML = STATE.materias.map(m =>
    `<option value="${m.id}">${m.emoji} ${m.nome}</option>`
  ).join('');
}

function openTimerModal() {
  populateMateriaSelects();
  document.getElementById('timerModalOverlay').classList.add('open');
}

function closeTimerModal() {
  document.getElementById('timerModalOverlay').classList.remove('open');
}

function startTimer() {
  const materiaId = document.getElementById('timerMateriaSelect').value;
  const assunto   = document.getElementById('timerAssuntoInput').value.trim();
  if (!materiaId) return toast('Selecione uma matéria.', 'error');

  const mat = STATE.materias.find(m => m.id === materiaId);
  STATE.timer = {
    active: true,
    start: Date.now(),
    materiaId,
    assunto: assunto || mat?.nome || 'Estudo',
    elapsed: 0,
    paused: false,
    interval: null,
  };

  closeTimerModal();
  document.getElementById('timerFloat').style.display = 'block';
  document.getElementById('timerSubject').textContent = `${mat?.emoji||'📚'} ${assunto||mat?.nome||'Estudo'}`;

  STATE.timer.interval = setInterval(() => {
    if (!STATE.timer.paused) {
      STATE.timer.elapsed = Math.floor((Date.now() - STATE.timer.start) / 1000);
      document.getElementById('timerDisplay').textContent = formatTime(STATE.timer.elapsed);
    }
  }, 1000);

  toast(`Sessão iniciada! 🚀`, 'success');
}

function pauseTimer() {
  STATE.timer.paused = !STATE.timer.paused;
  if (STATE.timer.paused) {
    STATE.timer._pausedAt = Date.now();
    document.getElementById('timerPause').innerHTML = '<i data-lucide="play"></i>';
  } else {
    STATE.timer.start += (Date.now() - STATE.timer._pausedAt);
    document.getElementById('timerPause').innerHTML = '<i data-lucide="pause"></i>';
  }
  lucide.createIcons();
}

function stopTimer() {
  if (!STATE.timer.active) return;
  clearInterval(STATE.timer.interval);

  const duracao = STATE.timer.elapsed;
  if (duracao > 60) {
    // Registrar sessão
    STATE.sessoes.push({
      id: uid(),
      data: today(),
      materiaId: STATE.timer.materiaId,
      assunto: STATE.timer.assunto,
      duracao,
      agendada: false,
    });

    // Atualizar streak
    const t = today();
    if (STATE.lastStudyDate !== t) {
      const last = STATE.lastStudyDate ? new Date(STATE.lastStudyDate) : null;
      const now  = new Date(t);
      const diff = last ? Math.round((now - last) / (1000*60*60*24)) : 2;
      STATE.streak = diff === 1 ? STATE.streak + 1 : 1;
      STATE.lastStudyDate = t;
    }

    const xpGanho = Math.floor(duracao / 60) * 2; // 2 XP por minuto
    addXp(xpGanho, `${formatHours(duracao)} de estudo`);
    toast(`Sessão encerrada! ${formatHours(duracao)} registradas.`, 'success');
  } else {
    toast('Sessão muito curta. Nada registrado.', 'info');
  }

  STATE.timer = { active: false };
  document.getElementById('timerFloat').style.display = 'none';
  save(); renderDashboard(); renderSidebarProfile();
}

/* ── Modal helpers ─────────────────────────────────────────────── */
function showModal(html) {
  document.getElementById('modalContent').innerHTML = html;
  document.getElementById('modalOverlay').classList.add('open');
  lucide.createIcons();
}

function closeModal() {
  document.getElementById('modalOverlay').classList.remove('open');
}

/* ── Navegação ─────────────────────────────────────────────────── */
function navigateTo(page) {
  STATE.currentPage = page;

  // Atualizar nav
  document.querySelectorAll('.nav-item').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.page === page);
  });

  // Mostrar página
  document.querySelectorAll('.page').forEach(p => {
    p.classList.toggle('active', p.id === `page-${page}`);
  });

  // Topbar title
  const titles = {
    dashboard: 'Dashboard', materias: 'Matérias', planejamento: 'Planejamento',
    assuntos: 'Assuntos', revisoes: 'Revisões', simulados: 'Simulados',
    anotacoes: 'Anotações', metas: 'Metas', conquistas: 'Conquistas',
  };
  document.getElementById('topbarTitle').textContent = titles[page] || page;

  // Fechar sidebar no mobile
  if (window.innerWidth < 768) {
    document.getElementById('sidebar').classList.remove('mobile-open');
    document.getElementById('sidebarOverlay').classList.remove('open');
  }

  // Re-render página específica
  const renders = {
    dashboard: renderDashboard,
    materias: renderMaterias,
    planejamento: renderPlanejamento,
    assuntos: renderAssuntos,
    revisoes: renderRevisoes,
    simulados: renderSimulados,
    anotacoes: renderNotas,
    metas: renderMetas,
    conquistas: renderConquistas,
  };
  if (renders[page]) renders[page]();
}

/* ── Event listeners ─────────────────────────────────────────────── */
function setupEventListeners() {
  // Navegação sidebar
  document.querySelectorAll('.nav-item').forEach(btn => {
    btn.addEventListener('click', () => navigateTo(btn.dataset.page));
  });

  // text-btn com data-page
  document.querySelectorAll('.text-btn[data-page]').forEach(btn => {
    btn.addEventListener('click', () => navigateTo(btn.dataset.page));
  });

  // Sidebar toggle
  document.getElementById('sidebarToggle').addEventListener('click', () => {
    const sidebar = document.getElementById('sidebar');
    sidebar.classList.toggle('collapsed');
    document.getElementById('mainContent').classList.toggle('sidebar-collapsed');
    lucide.createIcons();
  });

  // Menu mobile
  document.getElementById('menuBtn').addEventListener('click', () => {
    document.getElementById('sidebar').classList.toggle('mobile-open');
    document.getElementById('sidebarOverlay').classList.toggle('open');
  });
  document.getElementById('sidebarOverlay').addEventListener('click', () => {
    document.getElementById('sidebar').classList.remove('mobile-open');
    document.getElementById('sidebarOverlay').classList.remove('open');
  });

  // Tema
  document.getElementById('themeToggle').addEventListener('click', () => {
    const html = document.documentElement;
    const isDark = html.getAttribute('data-theme') === 'dark';
    html.setAttribute('data-theme', isDark ? 'light' : 'dark');
    // Redesenhar charts
    if (STATE.weekChartInstance) renderWeekChart();
    if (STATE.simChartInstance)  renderSimChart();
    lucide.createIcons();
  });

  // Settings
  document.getElementById('settingsBtn').addEventListener('click', openSettings);

  // Modal fechar
  document.getElementById('modalClose').addEventListener('click', closeModal);
  document.getElementById('modalOverlay').addEventListener('click', (e) => {
    if (e.target === document.getElementById('modalOverlay')) closeModal();
  });

  // Botão adicionar matéria
  document.getElementById('addMateriaBtn').addEventListener('click', () => openAddMateriaModal());

  // Botão adicionar assunto
  document.getElementById('addAssuntoBtn').addEventListener('click', () => openAddAssuntoModal());

  // Busca assuntos
  document.getElementById('searchAssunto').addEventListener('input', () => renderAssuntos());

  // Filtros assuntos
  document.querySelectorAll('.filter-bar .filter').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.filter-bar .filter').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      STATE.currentFilter = btn.dataset.filter;
      renderAssuntos();
    });
  });

  // Tabs planejamento
  document.querySelectorAll('[data-tab]').forEach(btn => {
    btn.addEventListener('click', () => {
      const tab = btn.dataset.tab;
      document.querySelectorAll('[data-tab]').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
      document.getElementById(`tab-${tab}`)?.classList.add('active');
    });
  });

  // Tabs revisões
  document.querySelectorAll('[data-rev]').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-rev]').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      STATE.currentRevTab = btn.dataset.rev;
      renderRevisoes();
    });
  });

  // Tabs metas
  document.querySelectorAll('[data-meta]').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-meta]').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      STATE.currentMetaTab = btn.dataset.meta;
      renderMetas();
    });
  });

  // Planejamento - adicionar sessão
  document.getElementById('addSessaoBtn').addEventListener('click', () => addSessaoNoDia(today()));

  // Simulados
  document.getElementById('addSimuladoBtn').addEventListener('click', openAddSimuladoModal);

  // Anotações
  document.getElementById('addNotaBtn').addEventListener('click', addNota);

  // Metas
  document.getElementById('addMetaBtn').addEventListener('click', openAddMetaModal);

  // Timer
  document.getElementById('startTimerBtn').addEventListener('click', openTimerModal);
  document.getElementById('quickStudyBtn').addEventListener('click', openTimerModal);
  document.getElementById('cancelTimerModal').addEventListener('click', closeTimerModal);
  document.getElementById('confirmTimerStart').addEventListener('click', startTimer);
  document.getElementById('timerPause').addEventListener('click', pauseTimer);
  document.getElementById('timerStop').addEventListener('click', stopTimer);
  document.getElementById('timerModalOverlay').addEventListener('click', (e) => {
    if (e.target === document.getElementById('timerModalOverlay')) closeTimerModal();
  });
}

/* ── Configurações ─────────────────────────────────────────────── */
function openSettings() {
  showModal(`
    <h2 class="modal-title">Configurações</h2>
    <div class="form-group">
      <label>Nome do Estudante</label>
      <input type="text" id="cfgNome" value="${STATE.profile.name}" placeholder="Seu nome">
    </div>
    <div class="form-group">
      <label>Vestibular Foco</label>
      <select id="cfgVest">
        <option value="ENEM" ${STATE.profile.vestibular==='ENEM'?'selected':''}>ENEM</option>
        <option value="Fuvest" ${STATE.profile.vestibular==='Fuvest'?'selected':''}>Fuvest</option>
        <option value="Unicamp" ${STATE.profile.vestibular==='Unicamp'?'selected':''}>Unicamp</option>
        <option value="Unesp" ${STATE.profile.vestibular==='Unesp'?'selected':''}>Unesp</option>
        <option value="Outro" ${STATE.profile.vestibular==='Outro'?'selected':''}>Outro</option>
      </select>
    </div>
    <div class="form-group" style="margin-top:8px">
      <label style="color:var(--red)">Zona de Perigo</label>
      <button class="btn btn-danger w-full" onclick="clearAllData()" style="margin-top:8px">
        <i data-lucide="trash-2"></i> Apagar Todos os Dados
      </button>
    </div>
    <div class="modal-actions">
      <button class="btn btn-ghost" onclick="closeModal()">Cancelar</button>
      <button class="btn btn-primary" onclick="saveSettings()">Salvar</button>
    </div>
  `);
  lucide.createIcons();
}

function saveSettings() {
  STATE.profile.name = document.getElementById('cfgNome').value.trim() || 'Estudante';
  STATE.profile.vestibular = document.getElementById('cfgVest').value;
  save(); closeModal();
  renderSidebarProfile(); updateGreeting();
  toast('Configurações salvas!', 'success');
}

function clearAllData() {
  if (!confirm('⚠️ Isso vai apagar TODOS os seus dados. Tem certeza?')) return;
  localStorage.removeItem('vestmaster_data');
  location.reload();
}

/* ── Iniciar ─────────────────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', init);
