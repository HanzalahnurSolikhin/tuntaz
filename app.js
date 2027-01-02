const STORE_KEY = "tuntaz.tasks.v1";
const LEGACY_STORE_KEY = "ruangtugas.tasks.v1";
const SUPABASE_URL = "https://hwwouauwoguoxsjfybnl.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable__Yg2SwedFyF5yAcq8T8v2A_tiVo0ITC";
const GOOGLE_CLIENT_ID = window.TUNTAZ_GOOGLE_CLIENT_ID || "269405506334-2pn565d3peej4649lffpr2llgrttcvvb.apps.googleusercontent.com";
const supabaseClient = window.supabase?.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
const STATUS = {
  notStarted: { label: "Belum dimulai", className: "status-notStarted", color: "#98a1b2" },
  inProgress: { label: "Sedang dikerjakan", className: "status-progress", color: "#3d78de" },
  onHold: { label: "Ditunda", className: "status-onHold", color: "#eda12d" },
  completed: { label: "Selesai", className: "status-completed", color: "#159a6a" },
};
const PRIORITY = {
  high: { label: "Tinggi", className: "priority-high", color: "#df4c4d" },
  medium: { label: "Sedang", className: "priority-medium", color: "#ea9823" },
  low: { label: "Rendah", className: "priority-low", color: "#179669" },
  none: { label: "Belum diatur", className: "priority-none", color: "#9aa4b6" },
};
const PIC_PROFILES = {
  hanz: { name: "Hanz", initials: "HA", photo: "assets/profiles/hanz.jpg" },
  gabriel: { name: "Gabriel", initials: "GA", photo: "assets/profiles/gabriel.jpg" },
  fajar: { name: "Fajar", initials: "FA", photo: "assets/profiles/fajar.jpg" },
  gab: { name: "Gabriel", initials: "GA", photo: "assets/profiles/gabriel.jpg" },
};
const SEED_TASKS = [
  ["SENIMAN", "Portal dan navigasi", "gab", "Migrasi portal dari Google Sites. Siapkan Beranda, Profil Admin TU, Bank Data, Survei, Galeri, Saran, dan halaman Admin.", "completed"],
  ["SENIMAN", "Login dan akses", "gab", "Login Google untuk email staf terdaftar. Bedakan peran staf dan admin, serta simpan data portal di Firestore.", "completed"],
  ["SENIMAN", "Kelola konten dan impor", "gab", "Kelola konten dari halaman Admin. Impor Excel dengan pratinjau dan pemeriksaan duplikat, lalu pindahkan data situs lama.", "completed"],
  ["SENIMAN", "Profil, Bank Data, dan galeri", "gab", "Tampilkan profil Admin TU, kategori Bank Data, survei, pengumuman, dan album galeri. Terapkan tema Sabbe yang responsif.", "completed"],
  ["SENIMAN", "Hosting dan asistensi", "gab", "Terbitkan portal di Firebase Hosting dan asistensikan hasil kepada pembimbing.", "completed"],
  ["SENIMAN", "Arsip kepegawaian", "gab", "Tautkan setiap arsip ke profil pegawai masing-masing. Periksa kebutuhan menu profil khusus untuk membuka arsipnya.", "completed"],
  ["Absensi Magang", "Pencatatan tiga peserta", "hanz", "Sediakan login Google, masuk/pulang, pencatatan GPS dan foto, serta pengajuan izin/sakit.", "completed"],
  ["Absensi Magang", "Rekap dan administrasi", "hanz", "Sediakan persetujuan akun, riwayat masuk/pulang, koreksi dengan jejak audit, serta ekspor rekap XLSX.", "completed"],
  ["Pemantauan Minum Obat", "Pemantauan oleh dokter", "fajar", "Siapkan tampilan bagi dokter untuk melihat status minum obat ibu setelah melahirkan, sudah atau belum.", "inProgress"],
  ["Manajemen Mahasiswa", "Registrasi peserta", "gab", "Sediakan registrasi awal untuk penelitian, praktik kerja, dan magang minimal satu bulan. Himpun data registrasi ke basis data.", "completed"],
  ["Manajemen Mahasiswa", "Pengelolaan oleh puskesmas", "gab", "Sediakan akses petugas untuk melihat dan mengelola data registrasi mahasiswa sesuai jenis kegiatan.", "completed"],
  ["Manajemen Mahasiswa", "Persyaratan dan contoh surat", "gab", "Tampilkan persyaratan pengajuan surat dan contoh surat magang. Sediakan akses surat keterangan penelitian bagi peserta yang memenuhi persyaratan.", "completed"],
  ["Manajemen Mahasiswa", "Arsip kegiatan peserta magang", "gab", "Buat folder arsip per peserta setelah registrasi. Peserta magang mengisi catatan pekerjaan masing-masing di arsipnya.", "completed"],
  ["Manajemen Mahasiswa", "Pengambilan surat magang", "gab", "Hubungkan pengambilan surat dengan kelengkapan arsip kegiatan peserta magang. Cek alur pada akun mahasiswa dan petugas.", "completed"],
  ["SIRAPI", "Cek kelengkapan barang tiap ruangan", "hanz", "Inventaris ruangan terdata lengkap dan bisa diedit oleh admin.", "inProgress"],
  ["SIRAPI", "Menu pengadaan barang", "hanz", "Semua barang yang dibutuhkan tiap ruangan terdata di sistem.", "inProgress"],
  ["Semua web", "Luaran magang", "", "Rekap hasil tujuh pekan dan siapkan tautan web serta luaran yang diminta untuk Sikola.", "notStarted"],
].map(([project, title, owner, description, status], index) => ({
  id: `seed-${String(index + 1).padStart(3, "0")}`,
  project,
  title,
  owner,
  description,
  status,
  priority: "",
  progress: status === "completed" ? 100 : status === "inProgress" ? 35 : 0,
  dueDate: "",
  githubUrl: "",
  prdUrl: "",
  docsUrl: "",
  webUrl: "",
}));

let tasks = loadTasks();
let selectedProject = "all";
let toastTimer;
let cloudUser = null;
let cloudAllowed = false;
let cloudSnapshot = [];
let cloudQueue = Promise.resolve();
let cloudChannel = null;
let cloudAuthReady = false;
let cloudHydrationPromise = null;
let githubFetchPending = false;
let githubProgressTimer = null;
const requiredForNewTask = ["task-title", "task-description", "task-project", "task-owner", "task-priority", "task-status", "task-progress", "task-due-date", "task-github-url", "task-prd-url"];
const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

function loadTasks() {
  try {
    const saved = localStorage.getItem(STORE_KEY) || localStorage.getItem(LEGACY_STORE_KEY);
    if (!saved) return structuredClone(SEED_TASKS);
    const migrated = JSON.parse(saved).map((task) => ({ webUrl: "", ...task }));
    if (!localStorage.getItem(STORE_KEY)) localStorage.setItem(STORE_KEY, JSON.stringify(migrated));
    return migrated;
  } catch {
    return structuredClone(SEED_TASKS);
  }
}
function saveTasks() {
  localStorage.setItem(STORE_KEY, JSON.stringify(tasks));
  renderAll();
  if (cloudUser && cloudAllowed) queueCloudSync();
}
function requireLogin() {
  if (!supabaseClient) { showToast("Supabase belum termuat. Periksa koneksi internet."); return false; }
  if (!cloudUser || !cloudAllowed) { openAuthDialog(); return false; }
  return true;
}
function renderAuthState(message = "") {
  const button = $("#auth-open");
  button.textContent = cloudUser ? "Keluar" : "Masuk";
  button.title = cloudUser ? "Keluar dari workspace" : "Masuk dengan Google anggota";
  const metadata = cloudUser?.user_metadata || {};
  const email = String(cloudUser?.email || "").toLowerCase();
  const googleName = metadata.full_name || metadata.name || metadata.user_name || "";
  const knownProfile = email.includes("gabrieltan306") ? ["gabriel", PIC_PROFILES.gabriel]
    : email.includes("fajarrezkii07") ? ["fajar", PIC_PROFILES.fajar]
      : email.includes("hanzalahhanz373") ? ["hanz", PIC_PROFILES.hanz] : null;
  const displayName = cloudUser ? (googleName || knownProfile?.[1].name || email.split("@")[0] || "Anggota Tuntaz") : "Tamu";
  const profileInitials = initials(displayName) || "T";
  const matchedPic = knownProfile || (cloudUser ? Object.entries(PIC_PROFILES).find(([, profile]) => displayName.toLowerCase().includes(profile.name.toLowerCase())) : null);
  const profile = matchedPic?.[1];
  $("#profile-name").textContent = displayName;
  $("#sidebar-profile-name").textContent = displayName;
  for (const avatar of [$("#profile-avatar"), $("#sidebar-profile-avatar")]) {
    avatar.innerHTML = cloudUser && profile?.photo ? `<img src="${escapeHtml(profile.photo)}" alt="" class="avatar-photo">` : profileInitials;
    avatar.dataset.pic = cloudUser ? (matchedPic?.[0] || "hanz") : "guest";
    avatar.classList.add("profile-photo-trigger");
  }
  $("#auth-message").textContent = message;
  $("#auth-message").classList.toggle("error", Boolean(message && /belum diizinkan|gagal|error/i.test(message)));
  $("#sync-state").textContent = message || (cloudAllowed ? "Tersinkron dengan Supabase" : "Masuk untuk menyinkronkan task");
  $("#add-task-button").disabled = !cloudUser || !cloudAllowed;
  $("#add-task-button-2").disabled = !cloudUser || !cloudAllowed;
  $("#board-add-button").disabled = !cloudUser || !cloudAllowed;
  $("#manage-projects").disabled = !cloudUser || !cloudAllowed;
}
function openAuthDialog(message = "") {
  renderAuthState(message);
  $("#auth-backdrop")?.classList.add("open");
  if (!$("#auth-dialog").open) $("#auth-dialog").showModal();
}
function closeAuthDialog() {
  $("#auth-backdrop")?.classList.remove("open");
  if ($("#auth-dialog").open) $("#auth-dialog").close();
}
function getPicProfile(value = "") {
  const key = String(value).trim().toLowerCase();
  return PIC_PROFILES[key] || { name: value || "Belum ada PIC", initials: initials(value), photo: "" };
}
function renderPic(value = "", compact = false) {
  const profile = getPicProfile(value);
  const avatar = profile.photo
    ? `<img class="pic-avatar" src="${escapeHtml(profile.photo)}" alt="" loading="lazy">`
    : `<span class="pic-avatar" aria-hidden="true">${escapeHtml(profile.initials || "?")}</span>`;
  const key = String(value).trim().toLowerCase();
  return `<button type="button" class="pic-chip ${compact ? "pic-compact" : ""}" data-pic="${escapeHtml(key)}" aria-label="Lihat profil ${escapeHtml(profile.name)}">${avatar}<span class="pic-name">${escapeHtml(profile.name)}</span></button>`;
}
function openPicProfile(key) {
  if (key === "guest") return;
  const profile = PIC_PROFILES[key] || PIC_PROFILES.hanz;
  $("#pic-profile-name").textContent = profile.name;
  $("#pic-profile-image").src = profile.photo;
  $("#pic-profile-image").alt = `Foto profil ${profile.name}`;
  $("#pic-profile-dialog").showModal();
}
function createNonce() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
async function hashNonce(value) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}
function waitForGoogleIdentity() {
  if (window.google?.accounts?.id) return Promise.resolve(window.google.accounts.id);
  return new Promise((resolve, reject) => {
    const script = document.querySelector('script[src="https://accounts.google.com/gsi/client"]');
    if (!script) return reject(new Error("Script Google Identity Services tidak ditemukan."));
    const timeout = setTimeout(() => reject(new Error("Google Identity Services gagal dimuat. Periksa koneksi lalu muat ulang halaman.")), 12000);
    script.addEventListener("load", () => { clearTimeout(timeout); window.google?.accounts?.id ? resolve(window.google.accounts.id) : reject(new Error("Google Identity Services tidak tersedia di browser ini.")); }, { once: true });
    script.addEventListener("error", () => { clearTimeout(timeout); reject(new Error("Script Google Identity Services gagal dimuat.")); }, { once: true });
  });
}
async function signInWithGoogle() {
  if (!supabaseClient) return renderAuthState("Supabase belum termuat. Coba muat ulang halaman.");
  const host = $("#google-button-host");
  host.replaceChildren();
  try {
    if (!GOOGLE_CLIENT_ID || GOOGLE_CLIENT_ID === "<GOOGLE_CLIENT_ID>") throw new Error("Google Client ID belum diatur di app.js.");
    const googleId = await waitForGoogleIdentity();
    const rawNonce = createNonce();
    const hashed = await hashNonce(rawNonce);
    googleId.initialize({
      client_id: GOOGLE_CLIENT_ID,
      nonce: hashed,
      auto_select: false,
      cancel_on_tap_outside: true,
      callback: async ({ credential, error: googleError }) => {
        if (!credential) {
          renderAuthState(googleError || "Login Google dibatalkan. Silakan coba lagi.");
          return;
        }
        const { error } = await supabaseClient.auth.signInWithIdToken({ provider: "google", token: credential, nonce: rawNonce });
        if (error) renderAuthState(/allowlist|not authorized|member/i.test(error.message) ? "Akun Google ini belum terdaftar sebagai anggota Tuntaz." : `Login Google gagal: ${error.message}`);
      },
    });
    googleId.renderButton(host, { type: "standard", theme: "outline", size: "large", text: "signin_with", shape: "rectangular", width: 260, locale: "id" });
    renderAuthState("Pilih akun Google di tombol ini.");
  } catch (error) {
    renderAuthState(error.message || "Google sign-in belum siap. Periksa konfigurasi Google Client ID dan Supabase.");
  }
}
async function hydrateCloudTasks() {
  if (!cloudUser) return;
  if (cloudHydrationPromise) return cloudHydrationPromise;
  cloudHydrationPromise = hydrateCloudTasksNow();
  try { await cloudHydrationPromise; } finally { cloudHydrationPromise = null; }
}
async function hydrateCloudTasksNow() {
  if (!cloudUser) return;
  cloudAllowed = false;
  renderAuthState("Memeriksa akses anggota…");
  const membership = await supabaseClient.rpc("is_tuntaz_member");
  if (membership.error) {
    renderAuthState("Database Tuntaz belum disiapkan. Jalankan supabase/schema.sql di SQL Editor.");
    return;
  }
  if (membership.data !== true) {
    renderAuthState("Email ini belum diizinkan mengakses workspace Tuntaz.");
    return;
  }
  const { data, error } = await supabaseClient.from("tuntaz_tasks").select("id,payload").order("updated_at", { ascending: true });
  if (error) { renderAuthState(`Gagal memuat task: ${error.message}`); return; }
  cloudAllowed = true;
  if (data.length) {
    tasks = data.map((row) => ({ ...row.payload, id: row.id }));
    cloudSnapshot = structuredClone(tasks);
    localStorage.setItem(STORE_KEY, JSON.stringify(tasks));
    renderAll();
  } else {
    cloudSnapshot = [];
    queueCloudSync();
  }
  renderAuthState("Tersambung · perubahan tersinkron realtime");
  if (cloudChannel) await supabaseClient.removeChannel(cloudChannel);
  cloudChannel = supabaseClient.channel("tuntaz-shared-tasks").on("postgres_changes", { event: "*", schema: "public", table: "tuntaz_tasks" }, applyCloudChange).subscribe((status) => {
    if (status === "SUBSCRIBED") renderAuthState("Tersambung · perubahan tersinkron realtime");
  });
  closeAuthDialog();
}
function applyCloudChange(change) {
  if (!cloudAllowed) return;
  if (change.eventType === "DELETE") tasks = tasks.filter((task) => task.id !== change.old.id);
  else {
    const task = { ...change.new.payload, id: change.new.id };
    const index = tasks.findIndex((item) => item.id === task.id);
    if (index < 0) tasks.push(task); else tasks[index] = task;
  }
  cloudSnapshot = structuredClone(tasks);
  localStorage.setItem(STORE_KEY, JSON.stringify(tasks));
  renderAll();
}
function queueCloudSync() {
  cloudQueue = cloudQueue.then(async () => {
    if (!cloudAllowed) return;
    const desired = structuredClone(tasks);
    const prior = new Map(cloudSnapshot.map((task) => [task.id, task]));
    const next = new Map(desired.map((task) => [task.id, task]));
    const changed = desired.filter((task) => JSON.stringify(prior.get(task.id)) !== JSON.stringify(task));
    const removed = [...prior.keys()].filter((id) => !next.has(id));
    if (changed.length) {
      const { error } = await supabaseClient.from("tuntaz_tasks").upsert(changed.map((task) => ({ id: task.id, payload: task, updated_at: new Date().toISOString() })));
      if (error) throw error;
    }
    if (removed.length) {
      const { error } = await supabaseClient.from("tuntaz_tasks").delete().in("id", removed);
      if (error) throw error;
    }
    cloudSnapshot = desired;
  }).catch((error) => showToast(`Perubahan tersimpan di perangkat ini, sinkron gagal: ${error.message}`));
}
async function initializeSupabase() {
  if (!supabaseClient) { renderAuthState("Supabase tidak termuat. Login dan sinkronisasi belum tersedia."); return; }
  supabaseClient.auth.onAuthStateChange((_event, session) => {
    cloudUser = session?.user || null;
    cloudAllowed = false;
    renderAuthState();
    if (cloudUser) queueMicrotask(() => hydrateCloudTasks());
    else if (cloudChannel) { supabaseClient.removeChannel(cloudChannel); cloudChannel = null; }
  });
  const { data, error } = await supabaseClient.auth.getSession();
  cloudAuthReady = true;
  if (error) renderAuthState(`Gagal memeriksa sesi: ${error.message}`);
  cloudUser = data.session?.user || null;
  renderAuthState();
  if (cloudUser) await hydrateCloudTasks();
}
function dateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}
function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);
}
function safeUrl(value = "") {
  try {
    const url = new URL(String(value).trim());
    return ["http:", "https:"].includes(url.protocol) ? url.href : "";
  } catch {
    return "";
  }
}
function displayDate(value, options = { day: "numeric", month: "short" }) {
  if (!value) return "Belum diatur";
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  return new Intl.DateTimeFormat("id-ID", options).format(date);
}
function initials(name) {
  const words = String(name || "").trim().split(/\s+/).filter(Boolean);
  if (!words.length || /^(belum ada|belum diatur|—)$/i.test(String(name).trim())) return "—";
  return (words.length > 1 ? words[0][0] + words[words.length - 1][0] : words[0]?.slice(0, 2) || "—").toUpperCase();
}
function statusOf(task) { return STATUS[task.status] || STATUS.notStarted; }
function priorityOf(task) { return PRIORITY[task.priority] || PRIORITY.none; }
function isOverdue(task) {
  return Boolean(task.dueDate && task.dueDate < dateKey(new Date()) && task.status !== "completed");
}
function filteredTasks() {
  const query = $("#task-search").value.trim().toLowerCase();
  const status = $("#status-filter").value;
  const priority = $("#priority-filter").value;
  return tasks.filter((task) => {
    const content = `${task.title} ${task.project} ${task.owner} ${task.description}`.toLowerCase();
    const matchesQuery = !query || content.includes(query);
    const matchesStatus = status === "all" || task.status === status;
    const matchesPriority = priority === "all" || (priority === "none" ? !task.priority : task.priority === priority);
    const matchesProject = selectedProject === "all" || task.project === selectedProject;
    return matchesQuery && matchesStatus && matchesPriority && matchesProject;
  });
}
function taskProgress(task) {
  if (Number.isFinite(Number(task.progress)) && task.progress !== null && task.progress !== "") return Math.max(0, Math.min(100, Number(task.progress)));
  return task.status === "completed" ? 100 : task.status === "notStarted" ? 0 : task.status === "inProgress" ? 10 : 0;
}
function githubIssueApiUrl(value = "") {
  try {
    const url = new URL(value);
    const match = url.hostname === "github.com" && url.pathname.match(/^\/([^/]+)\/([^/]+)\/(?:issues|pull)\/(\d+)/);
    return match ? `https://api.github.com/repos/${match[1]}/${match[2]}/issues/${match[3]}` : "";
  } catch { return ""; }
}
async function syncGitHubProgress() {
  if (githubFetchPending || !navigator.onLine) return;
  const linked = tasks.filter((task) => githubIssueApiUrl(task.githubIssueUrl));
  if (!linked.length) return;
  githubFetchPending = true;
  let changed = false;
  try {
    for (const task of linked) {
      const response = await fetch(githubIssueApiUrl(task.githubIssueUrl), { headers: { Accept: "application/vnd.github+json" } });
      if (!response.ok) continue;
      const issue = await response.json();
      const checks = [...(issue.body || "").matchAll(/^\s*[-*]\s+\[([ xX])\]/gm)];
      const progress = issue.state === "closed" ? 100 : checks.length ? Math.round(checks.filter((check) => check[1].toLowerCase() === "x").length * 100 / checks.length) : 0;
      if (task.progress !== progress) { task.progress = progress; changed = true; }
    }
    if (changed) saveTasks();
  } catch (error) { console.warn("GitHub progress sync failed", error); }
  finally { githubFetchPending = false; }
}
function renderAll() {
  renderHeader();
  renderMetrics();
  renderProjects();
  renderStatusOverview();
  renderProjectProgress();
  renderTaskTable();
  renderBoard();
}
function renderHeader() {
  $("#today-label").textContent = new Intl.DateTimeFormat("id-ID", { weekday: "short", day: "numeric", month: "short", year: "numeric" }).format(new Date());
  const activeCount = tasks.filter((task) => task.status !== "completed").length;
  $("#nav-task-count").textContent = activeCount;
  $("#nav-task-count").parentElement.title = `${activeCount} task belum selesai`;
  $("#nav-task-count").parentElement.setAttribute("aria-label", `${activeCount} task aktif`);
}
function renderMetrics() {
  const total = tasks.length;
  const completed = tasks.filter((task) => task.status === "completed").length;
  const progress = tasks.filter((task) => task.status === "inProgress").length;
  const onHold = tasks.filter((task) => task.status === "onHold").length;
  const overdue = tasks.filter(isOverdue).length;
  const percent = total ? Math.round((completed / total) * 100) : 0;
  $("#metric-total").textContent = total;
  $("#metric-done").textContent = completed;
  $("#metric-progress").textContent = progress;
  $("#metric-hold").textContent = onHold;
  $("#metric-overdue").textContent = overdue;
  $("#metric-total-mini").textContent = `di ${new Set(tasks.map((task) => task.project).filter(Boolean)).size} proyek`;
  $("#metric-done-copy").textContent = `${percent}% dari seluruh task`;
  $("#metric-done-bar").style.width = `${percent}%`;
  $("#table-count").textContent = `Menampilkan ${filteredTasks().length} dari ${total} task`;
  $("#board-total").textContent = `${total - completed} aktif · ${completed} selesai`;
}
function renderProjects() {
  const projects = [...new Set(tasks.map((task) => task.project).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  const counts = new Map(projects.map((project) => [project, tasks.filter((task) => task.project === project).length]));
  const colors = ["#6d8fea", "#dd8c51", "#36a580", "#a276ce", "#d45b73", "#55a4af", "#c69b3c"];
  $("#project-list").innerHTML = projects.map((project, index) => `<div class="project-row"><button class="project-item" data-project="${escapeHtml(project)}"><i class="project-dot" style="background:${colors[index % colors.length]}"></i><span>${escapeHtml(project)}</span><small class="project-count">${counts.get(project)}</small></button><button class="project-edit" data-project="${escapeHtml(project)}" aria-label="Ubah nama ${escapeHtml(project)}" title="Ubah nama project">✎</button></div>`).join("");
  $("#project-list").innerHTML = `<div class="project-list-label">FILTER</div><button class="project-item ${selectedProject === "all" ? "project-selected" : ""}" data-project="all"><i class="project-dot" style="background:#a7b1c9"></i><span>Semua proyek</span><small class="project-count">${tasks.length}</small></button><div class="project-list-label project-web-label">DAFTAR PROYEK</div>` + $("#project-list").innerHTML;
  const allButton = $("#project-list .project-item[data-project=all]");
  if (allButton) allButton.classList.toggle("project-selected", selectedProject === "all");
  $$(".project-item").forEach((button) => {
    if (button.dataset.project === selectedProject) button.classList.add("project-selected");
    button.addEventListener("click", () => { selectedProject = button.dataset.project; renderProjects(); renderTaskTable(); renderBoard(); renderMetrics(); });
  });
  $$(".project-edit").forEach((button) => button.addEventListener("click", () => openProjectDialog(button.dataset.project)));
  $("#project-options").innerHTML = projects.map((project) => `<option value="${escapeHtml(project)}"></option>`).join("");
  $("#rename-project-source").innerHTML = projects.map((project) => `<option value="${escapeHtml(project)}">${escapeHtml(project)}</option>`).join("");
}
function openProjectDialog(project = "") {
  if (!requireLogin()) return;
  const names = [...new Set(tasks.map((task) => task.project).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  if (!names.length) { showToast("Belum ada project untuk diubah."); return; }
  $("#rename-project-source").innerHTML = names.map((name) => `<option value="${escapeHtml(name)}">${escapeHtml(name)}</option>`).join("");
  $("#rename-project-source").value = names.includes(project) ? project : names[0];
  $("#rename-project-name").value = $("#rename-project-source").value;
  $("#project-dialog").showModal();
}
function renameProject(event) {
  event.preventDefault();
  if (!requireLogin()) return;
  const source = $("#rename-project-source").value;
  const next = $("#rename-project-name").value.trim();
  if (!next) return;
  if (source === next) { $("#project-dialog").close(); return; }
  if (tasks.some((task) => task.project === next)) { showToast("Nama itu sudah dipakai project lain."); return; }
  tasks.forEach((task) => { if (task.project === source) task.project = next; });
  if (selectedProject === source) selectedProject = next;
  $("#project-dialog").close();
  saveTasks();
  showToast(`Project diubah menjadi “${next}”.`);
}
function renderStatusOverview() {
  const keys = ["notStarted", "inProgress", "onHold", "completed"];
  const counts = keys.map((key) => tasks.filter((task) => task.status === key).length);
  const total = tasks.length || 1;
  let start = 0;
  const pieces = keys.map((key, index) => {
    const end = start + (counts[index] / total) * 360;
    const piece = `${STATUS[key].color} ${start}deg ${end}deg`;
    start = end;
    return piece;
  });
  $("#status-donut").style.background = `conic-gradient(${pieces.join(",")})`;
  $("#donut-total").textContent = tasks.length;
  const done = tasks.filter((task) => task.status === "completed").length;
  $("#progress-summary").textContent = `${tasks.length ? Math.round((done / tasks.length) * 100) : 0}% selesai`;
  $("#status-legend").innerHTML = keys.map((key, index) => `<div class="status-legend-item"><i class="legend-dot ${key === "completed" ? "dot-done" : key === "inProgress" ? "dot-progress" : key === "onHold" ? "dot-hold" : "dot-todo"}"></i><span>${STATUS[key].label}</span><strong>${counts[index]}</strong></div>`).join("");
}
function renderProjectProgress() {
  const names = [...new Set(tasks.map((task) => task.project).filter(Boolean))];
  $("#project-progress-list").innerHTML = names.map((project) => {
    const rows = tasks.filter((task) => task.project === project);
    const known = rows.map(taskProgress).filter((value) => value !== null);
    const percent = known.length ? Math.round(known.reduce((sum, value) => sum + value, 0) / known.length) : 0;
    return `<div class="project-progress-row"><span class="project-progress-name" title="${escapeHtml(project)}">${escapeHtml(project)}</span><div class="project-progress-track"><span style="width:${percent}%"></span></div><span class="project-progress-percent">${known.length ? `${percent}%` : "—"}</span></div>`;
  }).join("");
}
function renderTaskTable() {
  const view = filteredTasks();
  const body = $("#task-table-body");
  const grouped = new Map();
  view.forEach((task) => { const name = task.project || "Tanpa project"; if (!grouped.has(name)) grouped.set(name, []); grouped.get(name).push(task); });
  const projectNames = [...grouped.keys()].sort((a, b) => Number(grouped.get(a).every((task) => task.status === "completed")) - Number(grouped.get(b).every((task) => task.status === "completed")) || a.localeCompare(b));
  body.innerHTML = projectNames.flatMap((project) => {
    const rows = grouped.get(project).sort((a, b) => Number(a.status === "completed") - Number(b.status === "completed") || a.title.localeCompare(b.title));
    const projectLinks = renderProjectLinks(rows);
    return rows.map((task, index) => {
      const status = statusOf(task);
      const priority = priorityOf(task);
      const progress = taskProgress(task);
      const overdue = isOverdue(task);
      return `<tr class="task-row ${task.status === "completed" ? "completed" : ""}" data-id="${escapeHtml(task.id)}">
      ${index === 0 ? `<td class="project-group-cell" rowspan="${rows.length}"><span class="project-cell" title="${escapeHtml(project)}">${escapeHtml(project)}</span></td>` : ""}
      <td class="check-col"><input class="task-check" type="checkbox" aria-label="Tandai ${escapeHtml(task.title)} selesai" ${task.status === "completed" ? "checked" : ""}></td>
      <td><div class="task-main"><span class="task-title" title="${escapeHtml(task.title)}">${escapeHtml(task.title)}</span><span class="task-description" title="${escapeHtml(task.description)}">${escapeHtml(task.description || "Tanpa deskripsi")}</span></div></td>
      <td>${renderPic(task.owner)}</td>
      <td class="state-cell"><span class="status-pill ${status.className}">${status.label}</span>${task.priority ? `<span class="priority-pill ${priority.className}" title="Prioritas: ${priority.label}">${priority.label}</span>` : ""}</td>
      <td><span class="due-date ${overdue ? "overdue" : ""}">${task.dueDate ? escapeHtml(displayDate(task.dueDate)) : "—"}${overdue ? " !" : ""}</span></td>
      <td class="progress-cell"><div class="progress-value-line"><span class="progress-track"><span class="progress-fill ${task.status === "completed" ? "done" : progress === 0 ? "zero" : ""}" style="width:${progress}%"></span></span><span class="progress-number">${progress}%</span></div></td>
      ${index === 0 ? `<td class="resources-cell" rowspan="${rows.length}">${projectLinks}</td>` : ""}
      <td class="action-col"><button class="row-more" aria-label="Edit ${escapeHtml(task.title)}" title="Edit task">···</button></td>
    </tr>`;
    });
  }).join("");
  $("#task-card-groups").innerHTML = projectNames.map((project) => {
    const rows = grouped.get(project).sort((a, b) => Number(a.status === "completed") - Number(b.status === "completed") || a.title.localeCompare(b.title));
    return `<section class="task-project-group"><header class="task-project-header"><strong>${escapeHtml(project)}</strong>${renderProjectLinks(rows)}</header><div class="task-project-cards">${rows.map((task) => {
      const status = statusOf(task); const progress = taskProgress(task); const priority = priorityOf(task);
      return `<article class="task-mobile-card ${task.status === "completed" ? "completed" : ""}" data-id="${escapeHtml(task.id)}"><input class="task-check" type="checkbox" aria-label="Tandai ${escapeHtml(task.title)} selesai" ${task.status === "completed" ? "checked" : ""}><div class="task-mobile-main"><strong class="task-title">${escapeHtml(task.title)}</strong>${renderPic(task.owner, true)}<div class="task-mobile-pills"><span class="status-pill ${status.className}">${status.label}</span>${task.priority ? `<span class="priority-pill ${priority.className}">${priority.label}</span>` : ""}</div><div class="task-mobile-progress"><span class="progress-track"><span class="progress-fill ${task.status === "completed" ? "done" : ""}" style="width:${progress}%"></span></span><b>${progress}%</b></div></div><button class="row-more" aria-label="Edit ${escapeHtml(task.title)}" title="Edit task">···</button></article>`;
    }).join("")}</div></section>`;
  }).join("");
  $("#empty-state").classList.toggle("hidden", view.length > 0);
  body.querySelectorAll(".task-row").forEach((row) => {
    row.querySelector(".task-check").addEventListener("change", () => toggleCompleted(row.dataset.id));
    row.querySelector(".row-more").addEventListener("click", () => openTaskDialog(row.dataset.id));
    row.querySelector(".task-main").addEventListener("click", () => openTaskDialog(row.dataset.id));
  });
  $$(".pic-chip").forEach((button) => button.addEventListener("click", (event) => { event.stopPropagation(); openPicProfile(button.dataset.pic); }));
  $("#task-card-groups").querySelectorAll(".task-mobile-card").forEach((card) => {
    card.querySelector(".task-check").addEventListener("change", () => toggleCompleted(card.dataset.id));
    card.querySelector(".row-more").addEventListener("click", () => openTaskDialog(card.dataset.id));
    card.querySelector(".task-mobile-main").addEventListener("click", () => openTaskDialog(card.dataset.id));
  });
}
function renderProjectLinks(rows) {
  const first = rows.find((task) => safeUrl(task.webUrl) || safeUrl(task.githubUrl) || safeUrl(task.prdUrl) || safeUrl(task.docsUrl)) || rows[0] || {};
  const links = [[`Buka ${first.project || "project"}`, first.webUrl, "resource-web"], ["GitHub", first.githubUrl, "resource-github"], ["PRD", first.prdUrl, "resource-prd"], ["Docs", first.docsUrl, "resource-docs"]].filter(([, url]) => safeUrl(url));
  return links.length ? `<span class="task-resources">${links.map(([label, url, cls]) => `<a class="task-resource ${cls}" href="${escapeHtml(safeUrl(url))}" target="_blank" rel="noopener noreferrer">${escapeHtml(label)}</a>`).join("")}</span>` : `<span class="resource-empty">—</span>`;
}
function renderTaskLinks(task) {
  const links = [
    ["GitHub", task.githubUrl, "resource-github"],
    ["PRD", task.prdUrl, "resource-prd"],
    ["Docs", task.docsUrl, "resource-docs"],
  ].filter(([, url]) => safeUrl(url));
  return links.length ? `<span class="task-resources">${links.map(([label, url, className]) => `<a class="task-resource ${className}" href="${escapeHtml(safeUrl(url))}" target="_blank" rel="noopener noreferrer">${label}</a>`).join("")}</span>` : `<span class="resource-empty">—</span>`;
}
function getBoardGroups() {
  const groups = [
    { key: "high", title: "Tinggi", color: "#df4c4d", items: [] },
    { key: "medium", title: "Sedang", color: "#ea9823", items: [] },
    { key: "low", title: "Rendah", color: "#179669", items: [] },
    { key: "other", title: "Belum diatur / ditunda", color: "#9aa4b6", items: [] },
  ];
  for (const task of filteredTasks()) {
    if (task.status === "completed") continue;
    const key = task.status === "onHold" ? "other" : task.priority || "other";
    groups.find((group) => group.key === key).items.push(task);
  }
  return groups;
}
function renderBoard() {
  const groups = getBoardGroups();
  $("#priority-board-columns").innerHTML = groups.map((group) => `<section class="board-column" aria-label="${group.title}"><div class="board-column-head"><i class="board-column-indicator" style="background:${group.color}"></i><span class="board-column-name">${group.title}</span><span class="board-column-count">${group.items.length}</span></div><div class="board-cards">${group.items.length ? group.items.map((task) => renderBoardCard(task)).join("") : `<div class="board-empty">Kosong</div>`}</div></section>`).join("");
  const completed = filteredTasks().filter((task) => task.status === "completed");
  $("#completed-board-summary").textContent = `Selesai (${completed.length})`;
  $("#completed-board-cards").innerHTML = completed.map((task) => renderBoardCard(task)).join("") || `<div class="board-empty">Belum ada task selesai</div>`;
  $$(".board-card").forEach((card) => card.addEventListener("click", () => openTaskDialog(card.dataset.id)));
  $$(".board-card .pic-chip").forEach((button) => button.addEventListener("click", (event) => { event.stopPropagation(); openPicProfile(button.dataset.pic); }));
}
function renderBoardCard(task) {
  const priorityClass = task.priority ? `prio-${task.priority}` : "";
  const progress = taskProgress(task);
  return `<article class="board-card ${priorityClass} ${task.status === "completed" ? "completed" : ""}" data-id="${escapeHtml(task.id)}"><strong class="board-card-title" title="${escapeHtml(task.title)}">${escapeHtml(task.title)}</strong><span class="board-card-project">${escapeHtml(task.project || "Tanpa project")}</span><div class="board-card-meta"><span class="board-card-date">${task.dueDate ? `◷ ${escapeHtml(displayDate(task.dueDate, { day: "numeric", month: "short" }))}` : "Tanpa tenggat"}</span>${renderPic(task.owner, true)}</div><div class="board-card-progress"><span class="progress-track"><span class="progress-fill ${task.status === "completed" ? "done" : ""}" style="width:${progress}%"></span></span><span>${progress}%</span></div></article>`;
}
function showToast(message) {
  const toast = $("#toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
}
function toggleCompleted(id) {
  if (!requireLogin()) { renderAll(); return; }
  const task = tasks.find((item) => item.id === id);
  if (!task) return;
  if (task.status === "completed") {
    task.status = task.previousStatus || "inProgress";
    task.progress = task.previousProgress ?? (task.status === "inProgress" ? 10 : 0);
    delete task.previousStatus;
    delete task.previousProgress;
  } else {
    task.previousStatus = task.status;
    task.previousProgress = taskProgress(task);
    task.status = "completed";
    task.progress = 100;
  }
  saveTasks();
  showToast(task.status === "completed" ? "Task ditandai selesai." : "Task dibuka kembali.");
}
function openTaskDialog(id = "") {
  if (!requireLogin()) return;
  const task = tasks.find((item) => item.id === id);
  $("#task-form").reset();
  requiredForNewTask.forEach((fieldId) => { $(`#${fieldId}`).required = !task; });
  $$(".create-required").forEach((marker) => marker.classList.toggle("hidden", Boolean(task)));
  $("#task-id").value = task?.id || "";
  $("#dialog-title").textContent = task ? "Edit task" : "Tambah task baru";
  $("#task-title").value = task?.title || "";
  $("#task-description").value = task?.description || "";
  $("#task-project").value = task?.project || "";
  $("#task-owner").value = task?.owner || "";
  $("#task-priority").value = task?.priority || "";
  $("#task-status").value = task?.status || "notStarted";
  $("#task-progress").value = task?.progress ?? "";
  $("#task-due-date").value = task?.dueDate || "";
  $("#task-github-url").value = task?.githubUrl || "";
  $("#task-github-issue-url").value = task?.githubIssueUrl || "";
  $("#task-prd-url").value = task?.prdUrl || "";
  $("#task-docs-url").value = task?.docsUrl || "";
  $("#task-web-url").value = task?.webUrl || "";
  $("#apply-project-links").checked = false;
  $("#delete-task").classList.toggle("hidden", !task);
  $("#task-dialog").showModal();
  setTimeout(() => $("#task-title").focus(), 20);
}
function saveTaskFromForm(event) {
  event.preventDefault();
  if (!requireLogin()) return;
  const id = $("#task-id").value;
  const status = $("#task-status").value;
  const progressText = $("#task-progress").value;
  let progress = progressText === "" ? null : Math.max(0, Math.min(100, Number(progressText)));
  if (status === "completed") progress = 100;
  if (status === "notStarted" && progress === null) progress = 0;
  if (status === "inProgress" && progress === null) progress = id ? (tasks.find((task) => task.id === id)?.progress ?? 10) : 10;
  const values = {
    project: $("#task-project").value.trim(),
    title: $("#task-title").value.trim(),
    description: $("#task-description").value.trim(),
    owner: $("#task-owner").value.trim(),
    priority: $("#task-priority").value,
    status,
    progress,
    dueDate: $("#task-due-date").value,
    githubUrl: $("#task-github-url").value.trim(),
    githubIssueUrl: $("#task-github-issue-url").value.trim(),
    prdUrl: $("#task-prd-url").value.trim(),
    docsUrl: $("#task-docs-url").value.trim(),
    webUrl: $("#task-web-url").value.trim(),
  };
  if (!values.title) return;
  if (id) {
    const index = tasks.findIndex((task) => task.id === id);
    if (index >= 0) tasks[index] = { ...tasks[index], ...values };
  } else {
    tasks.unshift({ id: `task-${crypto.randomUUID()}`, ...values });
  }
  if ($("#apply-project-links").checked && values.project) tasks.filter((task) => task.project === values.project).forEach((task) => { task.webUrl = values.webUrl; task.githubUrl = values.githubUrl; task.prdUrl = values.prdUrl; task.docsUrl = values.docsUrl; });
  $("#task-dialog").close();
  selectedProject = "all";
  saveTasks();
  showToast(id ? "Task berhasil diperbarui." : "Task baru berhasil ditambahkan.");
}
async function deleteCurrentTask() {
  if (!requireLogin()) return;
  const id = $("#task-id").value;
  const task = tasks.find((item) => item.id === id);
  if (!task || !await askConfirm({ title: "Hapus task?", message: `Task “${task.title}” akan dihapus dari workspace.`, confirmLabel: "Hapus task" })) return;
  tasks = tasks.filter((item) => item.id !== id);
  $("#task-dialog").close();
  saveTasks();
  showToast("Task berhasil dihapus.");
}
function askConfirm({ title, message, confirmLabel = "Lanjutkan" }) {
  const dialog = $("#confirm-dialog");
  $("#confirm-title").textContent = title;
  $("#confirm-message").textContent = message;
  $("#confirm-accept").textContent = confirmLabel;
  dialog.returnValue = "cancel";
  dialog.showModal();
  return new Promise((resolve) => {
    dialog.addEventListener("close", () => resolve(dialog.returnValue === "accept"), { once: true });
  });
}
function mapStatus(value) {
  const text = String(value || "").toLowerCase();
  if (text.includes("hold") || text.includes("tunda")) return "onHold";
  if (text.includes("selesai") || text.includes("complete") || text.includes("sudah dibuat") || text === "done") return "completed";
  if (text.includes("sedang") || text.includes("progress") || text.includes("dibuat")) return "inProgress";
  return "notStarted";
}
function parseImportDate(value) {
  if (!value) return "";
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  if (typeof value === "number" && window.XLSX?.SSF) {
    const parsed = XLSX.SSF.parse_date_code(value);
    if (parsed) return `${parsed.y}-${String(parsed.m).padStart(2, "0")}-${String(parsed.d).padStart(2, "0")}`;
  }
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? "" : dateKey(parsed);
}
function importWorkbook(file) {
  if (!requireLogin()) { $("#excel-file").value = ""; return; }
  if (!window.XLSX) {
    showToast("Fitur Excel belum siap. Periksa koneksi internet, lalu coba lagi.");
    return;
  }
  const reader = new FileReader();
  reader.onload = async (event) => {
    try {
      const workbook = XLSX.read(event.target.result, { type: "array", cellDates: true });
      const candidates = workbook.SheetNames.map((name) => {
        const rows = XLSX.utils.sheet_to_json(workbook.Sheets[name], { header: 1, defval: "", raw: true });
        const headerIndex = rows.findIndex((row) => row.some((value) => String(value).trim().toLowerCase() === "fitur") && row.some((value) => String(value).trim().toLowerCase() === "status"));
        const header = headerIndex < 0 ? [] : rows[headerIndex].map((value) => String(value).trim().toLowerCase());
        const score = ["project", "judul web", "link web (url)", "progress %", "github utama project", "link prd", "dokumen pendukung", "jobdesc pic"].filter((label) => header.includes(label)).length;
        return { name, rows, headerIndex, header, score };
      }).sort((a, b) => b.score - a.score);
      const selected = candidates.find((candidate) => candidate.headerIndex >= 0);
      if (!selected) throw new Error("Tidak menemukan kolom Fitur dan Status.");
      const { rows, headerIndex, header, name: sheetName } = selected;
      const worksheet = workbook.Sheets[sheetName];
      const column = (name) => header.indexOf(name.toLowerCase());
      const featureCol = column("Fitur");
      const projectCol = column("Project") >= 0 ? column("Project") : column("Judul Web");
      const statusCol = column("Status");
      const ownerCol = column("PIC") >= 0 ? column("PIC") : column("Owner");
      const descriptionCol = column("Checkpoint") >= 0 ? column("Checkpoint") : column("Jobdesc PIC") >= 0 ? column("Jobdesc PIC") : column("Description");
      const priorityCol = column("Priority") >= 0 ? column("Priority") : column("Prioritas");
      const progressCol = column("Progress %") >= 0 ? column("Progress %") : column("Progress");
      const dueCol = column("Due Date") >= 0 ? column("Due Date") : column("Due date");
      const githubCol = column("GitHub utama project");
      const prdCol = column("Link PRD");
      const docsCol = column("Dokumen pendukung");
      const webCol = column("Link Web (URL)") >= 0 ? column("Link Web (URL)") : column("Link Web");
      let previousProject = "";
      let previousWeb = "";
      let previousGithub = "";
      let previousPrd = "";
      let previousDocs = "";
      const imported = [];
      for (const [offset, row] of rows.slice(headerIndex + 1).entries()) {
        const title = String(row[featureCol >= 0 ? featureCol : column("Task")] || "").trim();
        if (row[projectCol]) previousProject = String(row[projectCol]).trim();
        const webAddress = webCol >= 0 ? XLSX.utils.encode_cell({ r: headerIndex + 1 + offset, c: webCol }) : "";
        const webCell = webAddress && worksheet[webAddress]?.l?.Target ? worksheet[webAddress].l.Target : webCol >= 0 ? row[webCol] : "";
        if (webCell) previousWeb = String(webCell).trim();
        if (githubCol >= 0 && row[githubCol]) previousGithub = String(row[githubCol]).trim();
        if (prdCol >= 0 && row[prdCol]) previousPrd = String(row[prdCol]).trim();
        if (docsCol >= 0 && row[docsCol]) previousDocs = String(row[docsCol]).trim();
        if (!title || title.toLowerCase() === "fitur") continue;
        const status = mapStatus(statusCol >= 0 ? row[statusCol] : "");
        const rawProgress = progressCol >= 0 ? row[progressCol] : "";
        let progress = rawProgress === "" || rawProgress === null ? (status === "completed" ? 100 : status === "notStarted" ? 0 : status === "inProgress" ? 10 : 0) : Number(rawProgress);
        if (typeof rawProgress === "string" && rawProgress.includes("%")) progress = Number(rawProgress.replace("%", ""));
        if (progress !== null && progress <= 1 && progress > 0) progress *= 100;
        imported.push({
          id: `import-${crypto.randomUUID()}`,
          project: previousProject,
          title,
          description: String(descriptionCol >= 0 ? row[descriptionCol] || "" : ""),
          owner: String(ownerCol >= 0 ? row[ownerCol] || "" : "").trim(),
          priority: priorityCol >= 0 ? normalizePriority(row[priorityCol]) : "",
          status,
          progress,
          dueDate: dueCol >= 0 ? parseImportDate(row[dueCol]) : "",
          webUrl: previousWeb,
          githubUrl: previousGithub,
          prdUrl: previousPrd,
          docsUrl: previousDocs,
        });
      }
      if (!imported.length) throw new Error("File terbaca, tetapi tidak ada task pada tabel.");
      if (tasks.length && !await askConfirm({ title: "Ganti daftar task?", message: `Impor ${imported.length} task dan ganti daftar task yang tersimpan saat ini?`, confirmLabel: "Impor task" })) return;
      tasks = imported;
      selectedProject = "all";
      saveTasks();
      showToast(`${imported.length} task berhasil diimpor.`);
    } catch (error) {
      showToast(`Impor gagal: ${error.message}`);
    } finally {
      $("#excel-file").value = "";
    }
  };
  reader.onerror = () => showToast("File tidak bisa dibaca.");
  reader.readAsArrayBuffer(file);
}
function normalizePriority(value) {
  const text = String(value || "").toLowerCase();
  if (text.includes("high") || text.includes("tinggi")) return "high";
  if (text.includes("medium") || text.includes("sedang")) return "medium";
  if (text.includes("low") || text.includes("rendah")) return "low";
  return "";
}
function exportWorkbook() {
  if (!window.XLSX) {
    showToast("Fitur Excel belum siap. Periksa koneksi internet, lalu coba lagi.");
    return;
  }
  const headers = ["Project", "Fitur", "Jobdesc PIC", "PIC", "Priority", "Status", "Progress %", "Start Date", "Due Date", "Link Web (URL)", "GitHub utama project", "Link PRD", "Dokumen pendukung"];
  const rows = tasks.map((task) => [task.project, task.title, task.description, task.owner, PRIORITY[task.priority]?.label || "", STATUS[task.status]?.label || task.status, `${taskProgress(task)}%`, task.startDate || "", task.dueDate || "", task.webUrl || "", task.githubUrl || "", task.prdUrl || "", task.docsUrl || ""]);
  const workbook = XLSX.utils.book_new();
  const sheet = XLSX.utils.aoa_to_sheet([headers, ...rows]);
  sheet["!cols"] = [{ wch: 24 }, { wch: 34 }, { wch: 70 }, { wch: 18 }, { wch: 16 }, { wch: 23 }, { wch: 14 }, { wch: 16 }, { wch: 16 }, { wch: 42 }, { wch: 34 }, { wch: 36 }];
  XLSX.utils.book_append_sheet(workbook, sheet, "Task Tracker");
  const guide = XLSX.utils.aoa_to_sheet([["Tuntaz"], ["Task dibagikan melalui workspace Supabase. Impor dan ekspor Excel digunakan untuk bertukar salinan file."], ["Status", "Priority", "Progress %", "Due Date"], ["Belum dimulai / Sedang dikerjakan / Ditunda / Selesai", "Tinggi / Sedang / Rendah", "0% sampai 100%", "YYYY-MM-DD"]]);
  XLSX.utils.book_append_sheet(workbook, guide, "Panduan");
  XLSX.writeFile(workbook, `Tuntaz-${dateKey(new Date())}.xlsx`);
  showToast("File Excel berhasil disiapkan.");
}
function wireEvents() {
  $("#auth-open").addEventListener("click", async () => {
    if (cloudUser) {
      await supabaseClient.auth.signOut();
      cloudUser = null; cloudAllowed = false; cloudSnapshot = []; renderAuthState("Kamu sudah keluar dari workspace.");
    } else { openAuthDialog(); signInWithGoogle(); }
  });
  $("#auth-close").addEventListener("click", closeAuthDialog);
  $("#auth-cancel").addEventListener("click", closeAuthDialog);
  [$("#profile-avatar"), $("#sidebar-profile-avatar")].forEach((button) => button.addEventListener("click", () => openPicProfile(button.dataset.pic || "hanz")));
  $("#pic-profile-close").addEventListener("click", () => $("#pic-profile-dialog").close());
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && $("#auth-dialog").open) closeAuthDialog();
  });
  $("#manage-projects").addEventListener("click", () => openProjectDialog());
  $("#project-form").addEventListener("submit", renameProject);
  $("#project-close").addEventListener("click", () => $("#project-dialog").close());
  $("#project-cancel").addEventListener("click", () => $("#project-dialog").close());
  $("#add-task-button").addEventListener("click", () => openTaskDialog());
  $("#add-task-button-2").addEventListener("click", () => openTaskDialog());
  $("#board-add-button").addEventListener("click", () => openTaskDialog());
  $("#task-form").addEventListener("submit", saveTaskFromForm);
  $("#delete-task").addEventListener("click", deleteCurrentTask);
  $("#confirm-cancel").addEventListener("click", () => $("#confirm-dialog").close("cancel"));
  $("#confirm-accept").addEventListener("click", () => $("#confirm-dialog").close("accept"));
  $("#cancel-task").addEventListener("click", () => $("#task-dialog").close());
  $("#dialog-close").addEventListener("click", () => $("#task-dialog").close());
  $("#task-search").addEventListener("input", () => { renderTaskTable(); renderBoard(); renderMetrics(); });
  $("#status-filter").addEventListener("change", () => { renderTaskTable(); renderBoard(); renderMetrics(); });
  $("#priority-filter").addEventListener("change", () => { renderTaskTable(); renderBoard(); renderMetrics(); });
  $("#reset-filters").addEventListener("click", () => { $("#task-search").value = ""; $("#status-filter").value = "all"; $("#priority-filter").value = "all"; selectedProject = "all"; renderAll(); });
  $("#task-status").addEventListener("change", (event) => { const input = $("#task-progress"); if (event.target.value === "completed") input.value = 100; else if (event.target.value === "notStarted") input.value = 0; else if (event.target.value === "inProgress") input.value = 10; });
  $("#sidebar-toggle").addEventListener("click", () => $(".app-shell").classList.toggle("sidebar-open"));
  $("#sidebar-close").addEventListener("click", () => $(".app-shell").classList.remove("sidebar-open"));
  $$(".primary-nav .nav-item").forEach((link) => link.addEventListener("click", () => $(".app-shell").classList.remove("sidebar-open")));
  $("#import-button").addEventListener("click", () => $("#excel-file").click());
  $("#excel-file").addEventListener("change", (event) => { if (event.target.files[0]) importWorkbook(event.target.files[0]); });
  $("#export-button").addEventListener("click", exportWorkbook);
  $("#help-button").addEventListener("click", () => showToast("Gunakan task baru untuk mengatur prioritas, PIC, progres, dan due date. Selesai bisa dibuka kembali lewat checkbox."));
  if ("IntersectionObserver" in window) {
    const sections = ["overview", "task-tracker", "priority-board"].map((id) => document.getElementById(id));
    const observer = new IntersectionObserver((entries) => { const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0]; if (!visible) return; $$(".primary-nav .nav-item").forEach((link) => link.classList.toggle("active", link.getAttribute("href") === `#${visible.target.id}`)); }, { rootMargin: "-18% 0px -62% 0px", threshold: [0, .2, .5] });
    sections.forEach((section) => observer.observe(section));
  }
}
wireEvents();
renderAll();
renderAuthState();
initializeSupabase();
syncGitHubProgress();
githubProgressTimer = setInterval(syncGitHubProgress, 5 * 60 * 1000);
