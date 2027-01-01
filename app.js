const STORE_KEY = "ruangtugas.tasks.v1";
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
  progress: status === "completed" ? 100 : status === "notStarted" ? 0 : null,
  dueDate: "",
  githubUrl: "",
  prdUrl: "",
  docsUrl: "",
}));

let tasks = loadTasks();
let selectedProject = "all";
let selectedDate = dateKey(new Date());
let visibleMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
let toastTimer;
const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

function loadTasks() {
  try {
    const saved = localStorage.getItem(STORE_KEY);
    return saved ? JSON.parse(saved) : structuredClone(SEED_TASKS);
  } catch {
    return structuredClone(SEED_TASKS);
  }
}
function saveTasks() {
  localStorage.setItem(STORE_KEY, JSON.stringify(tasks));
  renderAll();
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
  const words = String(name || "Owner").trim().split(/\s+/).filter(Boolean);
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
  return null;
}
function renderAll() {
  renderHeader();
  renderMetrics();
  renderProjects();
  renderStatusOverview();
  renderProjectProgress();
  renderTaskTable();
  renderBoard();
  renderCalendar();
}
function renderHeader() {
  $("#today-label").textContent = new Intl.DateTimeFormat("id-ID", { weekday: "short", day: "numeric", month: "short", year: "numeric" }).format(new Date());
  $("#nav-task-count").textContent = tasks.filter((task) => task.status !== "completed").length;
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
  $("#board-total").textContent = `${total} task`;
}
function renderProjects() {
  const projects = [...new Set(tasks.map((task) => task.project).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  const counts = new Map(projects.map((project) => [project, tasks.filter((task) => task.project === project).length]));
  const colors = ["#6d8fea", "#dd8c51", "#36a580", "#a276ce", "#d45b73", "#55a4af", "#c69b3c"];
  $("#project-list").innerHTML = projects.map((project, index) => `<button class="project-item" data-project="${escapeHtml(project)}"><i class="project-dot" style="background:${colors[index % colors.length]}"></i><span>${escapeHtml(project)}</span><small class="project-count">${counts.get(project)}</small></button>`).join("");
  $("#project-list").insertAdjacentHTML("afterbegin", `<button class="project-item ${selectedProject === "all" ? "project-selected" : ""}" data-project="all"><i class="project-dot" style="background:#a7b1c9"></i><span>Semua proyek</span><small class="project-count">${tasks.length}</small></button>`);
  $$(".project-item").forEach((button) => {
    if (button.dataset.project === selectedProject) button.classList.add("project-selected");
    button.addEventListener("click", () => { selectedProject = button.dataset.project; renderProjects(); renderTaskTable(); renderBoard(); renderMetrics(); });
  });
  $("#project-options").innerHTML = projects.map((project) => `<option value="${escapeHtml(project)}"></option>`).join("");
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
  $("#project-progress-list").innerHTML = names.slice(0, 5).map((project) => {
    const rows = tasks.filter((task) => task.project === project);
    const known = rows.map(taskProgress).filter((value) => value !== null);
    const percent = known.length ? Math.round(known.reduce((sum, value) => sum + value, 0) / known.length) : 0;
    return `<div class="project-progress-row"><span class="project-progress-name" title="${escapeHtml(project)}">${escapeHtml(project)}</span><div class="project-progress-track"><span style="width:${percent}%"></span></div><span class="project-progress-percent">${known.length ? `${percent}%` : "—"}</span></div>`;
  }).join("");
}
function renderTaskTable() {
  const view = filteredTasks();
  const body = $("#task-table-body");
  body.innerHTML = view.map((task) => {
    const status = statusOf(task);
    const priority = priorityOf(task);
    const progress = taskProgress(task);
    const overdue = isOverdue(task);
    return `<tr class="task-row ${task.status === "completed" ? "completed" : ""}" data-id="${escapeHtml(task.id)}">
      <td class="check-col"><input class="task-check" type="checkbox" aria-label="Tandai ${escapeHtml(task.title)} selesai" ${task.status === "completed" ? "checked" : ""}></td>
      <td><div class="task-main"><span class="task-title" title="${escapeHtml(task.title)}">${escapeHtml(task.title)}</span><span class="task-description" title="${escapeHtml(task.description)}">${escapeHtml(task.description || "Tanpa deskripsi")}</span></div></td>
      <td><span class="project-cell" title="${escapeHtml(task.project)}">${escapeHtml(task.project || "—")}</span></td>
      <td><span class="owner-cell"><i class="owner-avatar">${escapeHtml(initials(task.owner))}</i>${escapeHtml(task.owner || "Belum ada")}</span></td>
      <td><span class="priority-pill ${priority.className}">${priority.label}</span></td>
      <td><span class="status-pill ${status.className}">${status.label}</span></td>
      <td><span class="due-date ${overdue ? "overdue" : ""}">${task.dueDate ? escapeHtml(displayDate(task.dueDate)) : "—"}${overdue ? " !" : ""}</span></td>
      <td class="progress-cell"><div class="progress-value-line"><span class="progress-track"><span class="progress-fill ${task.status === "completed" ? "done" : progress === 0 ? "zero" : ""}" style="width:${progress ?? 0}%"></span></span><span class="progress-number">${progress === null ? "—" : `${progress}%`}</span></div></td>
      <td class="resources-cell">${renderTaskLinks(task)}</td>
      <td class="action-col"><button class="row-more" aria-label="Edit ${escapeHtml(task.title)}" title="Edit task">···</button></td>
    </tr>`;
  }).join("");
  $("#empty-state").classList.toggle("hidden", view.length > 0);
  body.querySelectorAll(".task-row").forEach((row) => {
    row.querySelector(".task-check").addEventListener("change", () => toggleCompleted(row.dataset.id));
    row.querySelector(".row-more").addEventListener("click", () => openTaskDialog(row.dataset.id));
    row.querySelector(".task-main").addEventListener("click", () => openTaskDialog(row.dataset.id));
  });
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
    { key: "high", title: "PRIORITAS TINGGI", color: "#df4c4d", items: [] },
    { key: "medium", title: "PRIORITAS SEDANG", color: "#ea9823", items: [] },
    { key: "low", title: "PRIORITAS RENDAH", color: "#179669", items: [] },
    { key: "onHold", title: "DITUNDA", color: "#7e8798", items: [] },
    { key: "completed", title: "SELESAI", color: "#159a6a", items: [] },
    { key: "none", title: "BELUM DIATUR", color: "#9aa4b6", items: [] },
  ];
  for (const task of filteredTasks()) {
    const key = task.status === "completed" ? "completed" : task.status === "onHold" ? "onHold" : task.priority || "none";
    groups.find((group) => group.key === key).items.push(task);
  }
  return groups;
}
function renderBoard() {
  const groups = getBoardGroups();
  $("#priority-board-columns").innerHTML = groups.map((group) => `<section class="board-column" aria-label="${group.title}"><div class="board-column-head"><i class="board-column-indicator" style="background:${group.color}"></i><span class="board-column-name">${group.title}</span><span class="board-column-count">${group.items.length}</span></div><div class="board-cards">${group.items.length ? group.items.map((task) => renderBoardCard(task)).join("") : `<div class="board-empty">Belum ada task di sini</div>`}</div></section>`).join("");
  $$(".board-card").forEach((card) => card.addEventListener("click", () => openTaskDialog(card.dataset.id)));
}
function renderBoardCard(task) {
  const priorityClass = task.priority ? `prio-${task.priority}` : "";
  const progress = taskProgress(task);
  return `<article class="board-card ${priorityClass}" data-id="${escapeHtml(task.id)}"><strong class="board-card-title" title="${escapeHtml(task.title)}">${escapeHtml(task.title)}</strong><span class="board-card-project">${escapeHtml(task.project || "Tanpa project")}</span><div class="board-card-meta"><span class="board-card-date">${task.dueDate ? `◷ ${escapeHtml(displayDate(task.dueDate, { day: "numeric", month: "short" }))}` : "Belum ada due date"}</span><i class="board-card-owner" title="${escapeHtml(task.owner || "Owner belum diatur")}">${escapeHtml(initials(task.owner))}</i></div><div class="board-card-progress"><span class="progress-track"><span class="progress-fill ${task.status === "completed" ? "done" : ""}" style="width:${progress ?? 0}%"></span></span><span>${progress === null ? "—" : `${progress}%`}</span></div></article>`;
}
function renderCalendar() {
  $("#calendar-month").textContent = new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric" }).format(visibleMonth);
  const year = visibleMonth.getFullYear();
  const month = visibleMonth.getMonth();
  const firstDay = new Date(year, month, 1);
  const offset = (firstDay.getDay() + 6) % 7;
  const start = new Date(year, month, 1 - offset);
  const weekdays = ["SEN", "SEL", "RAB", "KAM", "JUM", "SAB", "MIN"];
  let html = weekdays.map((day) => `<div class="weekday" role="columnheader">${day}</div>`).join("");
  const today = dateKey(new Date());
  for (let index = 0; index < 42; index += 1) {
    const date = new Date(start.getFullYear(), start.getMonth(), start.getDate() + index);
    const key = dateKey(date);
    const inMonth = date.getMonth() === month;
    const hasTask = tasks.some((task) => task.dueDate === key);
    const classes = ["calendar-day", inMonth ? "" : "muted", key === today ? "today" : "", key === selectedDate ? "selected" : "", hasTask ? "has-task" : ""].filter(Boolean).join(" ");
    html += `<button class="${classes}" role="gridcell" aria-label="${escapeHtml(displayDate(key, { weekday: "long", day: "numeric", month: "long", year: "numeric" }))}" aria-pressed="${key === selectedDate}" data-date="${key}">${date.getDate()}</button>`;
  }
  $("#calendar-grid").innerHTML = html;
  $("#calendar-selected-label").textContent = displayDate(selectedDate, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const due = tasks.filter((task) => task.dueDate === selectedDate);
  $("#calendar-events").innerHTML = due.length ? due.slice(0, 3).map((task) => `<div class="calendar-event">${escapeHtml(task.title)}</div>`).join("") : `<div class="calendar-empty">Tidak ada task dengan tenggat pada tanggal ini</div>`;
  $$(".calendar-day").forEach((button) => button.addEventListener("click", () => { selectedDate = button.dataset.date; if (new Date(`${selectedDate}T12:00:00`).getMonth() !== visibleMonth.getMonth()) visibleMonth = new Date(Number(selectedDate.slice(0, 4)), Number(selectedDate.slice(5, 7)) - 1, 1); renderCalendar(); }));
}
function showToast(message) {
  const toast = $("#toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
}
function toggleCompleted(id) {
  const task = tasks.find((item) => item.id === id);
  if (!task) return;
  task.status = task.status === "completed" ? "inProgress" : "completed";
  if (task.status === "completed") task.progress = 100;
  else if (task.progress === 100) task.progress = 0;
  saveTasks();
  showToast(task.status === "completed" ? "Task ditandai selesai." : "Task dibuka kembali.");
}
function openTaskDialog(id = "") {
  const task = tasks.find((item) => item.id === id);
  $("#task-form").reset();
  $("#task-id").value = task?.id || "";
  $("#dialog-title").textContent = task ? "Edit task" : "Tambah task baru";
  $("#task-title").value = task?.title || "";
  $("#task-description").value = task?.description || "";
  $("#task-project").value = task?.project || "";
  $("#task-owner").value = task?.owner || "";
  $("#task-priority").value = task?.priority || (task ? "" : "medium");
  $("#task-status").value = task?.status || "notStarted";
  $("#task-progress").value = task?.progress ?? "";
  $("#task-due-date").value = task?.dueDate || "";
  $("#task-github-url").value = task?.githubUrl || "";
  $("#task-prd-url").value = task?.prdUrl || "";
  $("#task-docs-url").value = task?.docsUrl || "";
  $("#delete-task").classList.toggle("hidden", !task);
  $("#task-dialog").showModal();
  setTimeout(() => $("#task-title").focus(), 20);
}
function saveTaskFromForm(event) {
  event.preventDefault();
  const id = $("#task-id").value;
  const status = $("#task-status").value;
  const progressText = $("#task-progress").value;
  let progress = progressText === "" ? null : Math.max(0, Math.min(100, Number(progressText)));
  if (status === "completed") progress = 100;
  if (status === "notStarted" && progress === null) progress = 0;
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
    prdUrl: $("#task-prd-url").value.trim(),
    docsUrl: $("#task-docs-url").value.trim(),
  };
  if (!values.title) return;
  if (id) {
    const index = tasks.findIndex((task) => task.id === id);
    if (index >= 0) tasks[index] = { ...tasks[index], ...values };
  } else {
    tasks.unshift({ id: `task-${crypto.randomUUID()}`, ...values, githubUrl: "", prdUrl: "", docsUrl: "" });
  }
  $("#task-dialog").close();
  selectedProject = "all";
  saveTasks();
  showToast(id ? "Task berhasil diperbarui." : "Task baru berhasil ditambahkan.");
}
function deleteCurrentTask() {
  const id = $("#task-id").value;
  const task = tasks.find((item) => item.id === id);
  if (!task || !window.confirm(`Hapus task “${task.title}”?`)) return;
  tasks = tasks.filter((item) => item.id !== id);
  $("#task-dialog").close();
  saveTasks();
  showToast("Task berhasil dihapus.");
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
  if (!window.XLSX) {
    showToast("Fitur Excel belum siap. Periksa koneksi internet, lalu coba lagi.");
    return;
  }
  const reader = new FileReader();
  reader.onload = (event) => {
    try {
      const workbook = XLSX.read(event.target.result, { type: "array", cellDates: true });
      const candidates = workbook.SheetNames.map((name) => {
        const rows = XLSX.utils.sheet_to_json(workbook.Sheets[name], { header: 1, defval: "", raw: true });
        const headerIndex = rows.findIndex((row) => row.some((value) => String(value).trim().toLowerCase() === "fitur") && row.some((value) => String(value).trim().toLowerCase() === "status"));
        const header = headerIndex < 0 ? [] : rows[headerIndex].map((value) => String(value).trim().toLowerCase());
        const score = ["project", "judul web", "progress %", "github utama project", "link prd", "dokumen pendukung", "jobdesc pic"].filter((label) => header.includes(label)).length;
        return { name, rows, headerIndex, header, score };
      }).sort((a, b) => b.score - a.score);
      const selected = candidates.find((candidate) => candidate.headerIndex >= 0);
      if (!selected) throw new Error("Tidak menemukan kolom Fitur dan Status.");
      const { rows, headerIndex, header } = selected;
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
      let previousProject = "";
      const imported = [];
      for (const row of rows.slice(headerIndex + 1)) {
        const title = String(row[featureCol >= 0 ? featureCol : column("Task")] || "").trim();
        if (row[projectCol]) previousProject = String(row[projectCol]).trim();
        if (!title || title.toLowerCase() === "fitur") continue;
        const status = mapStatus(statusCol >= 0 ? row[statusCol] : "");
        const rawProgress = progressCol >= 0 ? row[progressCol] : "";
        let progress = rawProgress === "" || rawProgress === null ? (status === "completed" ? 100 : status === "notStarted" ? 0 : null) : Number(rawProgress);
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
          githubUrl: String(githubCol >= 0 ? row[githubCol] || "" : ""),
          prdUrl: String(prdCol >= 0 ? row[prdCol] || "" : ""),
          docsUrl: String(docsCol >= 0 ? row[docsCol] || "" : ""),
        });
      }
      if (!imported.length) throw new Error("File terbaca, tetapi tidak ada task pada tabel.");
      if (tasks.length && !window.confirm(`Impor ${imported.length} task dan ganti daftar yang tersimpan di browser ini?`)) return;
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
  const headers = ["Project", "Fitur", "Jobdesc PIC", "PIC", "Priority", "Status", "Progress %", "Start Date", "Due Date", "GitHub utama project", "Link PRD", "Dokumen pendukung"];
  const rows = tasks.map((task) => [task.project, task.title, task.description, task.owner, PRIORITY[task.priority]?.label || "", STATUS[task.status]?.label || task.status, task.progress === null ? "" : `${task.progress}%`, task.startDate || "", task.dueDate || "", task.githubUrl || "", task.prdUrl || "", task.docsUrl || ""]);
  const workbook = XLSX.utils.book_new();
  const sheet = XLSX.utils.aoa_to_sheet([headers, ...rows]);
  sheet["!cols"] = [{ wch: 24 }, { wch: 34 }, { wch: 70 }, { wch: 18 }, { wch: 16 }, { wch: 23 }, { wch: 14 }, { wch: 16 }, { wch: 16 }, { wch: 42 }, { wch: 34 }, { wch: 36 }];
  XLSX.utils.book_append_sheet(workbook, sheet, "Task Tracker");
  const guide = XLSX.utils.aoa_to_sheet([["RuangTugas"], ["Progress disimpan dalam localStorage browser. Gunakan Impor Excel dan Ekspor Excel untuk bertukar file."], ["Status", "Priority", "Progress %", "Due Date"], ["Belum dimulai / Sedang dikerjakan / Ditunda / Selesai", "Tinggi / Sedang / Rendah", "0% sampai 100%", "YYYY-MM-DD"]]);
  XLSX.utils.book_append_sheet(workbook, guide, "Panduan");
  XLSX.writeFile(workbook, `RuangTugas-${dateKey(new Date())}.xlsx`);
  showToast("File Excel berhasil disiapkan.");
}
function wireEvents() {
  $("#add-task-button").addEventListener("click", () => openTaskDialog());
  $("#add-task-button-2").addEventListener("click", () => openTaskDialog());
  $("#board-add-button").addEventListener("click", () => openTaskDialog());
  $("#task-form").addEventListener("submit", saveTaskFromForm);
  $("#delete-task").addEventListener("click", deleteCurrentTask);
  $("#cancel-task").addEventListener("click", () => $("#task-dialog").close());
  $("#dialog-close").addEventListener("click", () => $("#task-dialog").close());
  $("#task-search").addEventListener("input", () => { renderTaskTable(); renderBoard(); renderMetrics(); });
  $("#status-filter").addEventListener("change", () => { renderTaskTable(); renderBoard(); renderMetrics(); });
  $("#priority-filter").addEventListener("change", () => { renderTaskTable(); renderBoard(); renderMetrics(); });
  $("#calendar-prev").addEventListener("click", () => { visibleMonth = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() - 1, 1); renderCalendar(); });
  $("#calendar-next").addEventListener("click", () => { visibleMonth = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() + 1, 1); renderCalendar(); });
  $("#calendar-today").addEventListener("click", () => { selectedDate = dateKey(new Date()); visibleMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1); renderCalendar(); });
  $("#import-button").addEventListener("click", () => $("#excel-file").click());
  $("#excel-file").addEventListener("change", (event) => { if (event.target.files[0]) importWorkbook(event.target.files[0]); });
  $("#export-button").addEventListener("click", exportWorkbook);
  $("#help-button").addEventListener("click", () => showToast("Gunakan task baru untuk mengatur prioritas, owner, progres, dan due date. Selesai bisa dibuka kembali lewat checkbox."));
}
wireEvents();
renderAll();
