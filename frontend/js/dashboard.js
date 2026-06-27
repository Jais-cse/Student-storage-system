import { requireAuth, logout, apiFetch, getToken } from "./auth.js";

requireAuth();

const API_BASE = "http://localhost:3000";

// ─── DOM refs ─────────────────────────────────────────────────────────────────
const fileInput    = document.getElementById("file-input");
const uploadZone   = document.getElementById("upload-zone");
const progressWrap = document.getElementById("progress-wrap");
const progressBar  = document.getElementById("progress-bar");
const fileTableBody= document.getElementById("file-table-body");
const fileListArea = document.getElementById("file-list-area");
const userEmailEl  = document.getElementById("user-email");
const logoutBtn    = document.getElementById("logout-btn");

// ─── Init ─────────────────────────────────────────────────────────────────────
(async () => {
  try {
    const me = await apiFetch("/api/auth/me");
    if (userEmailEl) userEmailEl.textContent = me.email;
  } catch (_) { /* token may be expired */ }
  loadFiles();
})();

logoutBtn?.addEventListener("click", logout);

// ─── File list ────────────────────────────────────────────────────────────────
async function loadFiles() {
  fileListArea.innerHTML = `<div class="spinner"></div>`;
  try {
    const files = await apiFetch("/api/files");
    renderFiles(files);
  } catch (err) {
    fileListArea.innerHTML = `<div class="empty-state"><div class="icon">⚠️</div><p>${err.message}</p></div>`;
  }
}

function renderFiles(files) {
  if (!files.length) {
    fileListArea.innerHTML = `<div class="empty-state"><div class="icon">📂</div><p>No files yet. Upload your first file above!</p></div>`;
    return;
  }
  fileListArea.innerHTML = `
    <table class="file-table">
      <thead>
        <tr>
          <th>Name</th><th>Size</th><th>Uploaded</th><th>Actions</th>
        </tr>
      </thead>
      <tbody id="file-table-body"></tbody>
    </table>`;
  const tbody = document.getElementById("file-table-body");
  files.forEach(f => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td class="file-name">📄 ${escHtml(f.filename)}</td>
      <td class="file-size">${formatBytes(f.size)}</td>
      <td class="file-date">${new Date(f.uploadedAt).toLocaleString()}</td>
      <td class="actions">
        <button class="btn btn-ghost btn-sm" onclick="downloadFile('${f.fileId}', '${escHtml(f.filename)}')">⬇ Download</button>
        <button class="btn btn-danger btn-sm" onclick="deleteFile('${f.fileId}', this)">🗑 Delete</button>
      </td>`;
    tbody.appendChild(tr);
  });
}

// ─── Upload ───────────────────────────────────────────────────────────────────
uploadZone.addEventListener("click", () => fileInput.click());
fileInput.addEventListener("change", () => {
  if (fileInput.files[0]) uploadFile(fileInput.files[0]);
});

uploadZone.addEventListener("dragover", e => { e.preventDefault(); uploadZone.classList.add("drag-over"); });
uploadZone.addEventListener("dragleave", () => uploadZone.classList.remove("drag-over"));
uploadZone.addEventListener("drop", e => {
  e.preventDefault();
  uploadZone.classList.remove("drag-over");
  if (e.dataTransfer.files[0]) uploadFile(e.dataTransfer.files[0]);
});

async function uploadFile(file) {
  if (file.size > 50 * 1024 * 1024) {
    showToast("File exceeds 50 MB limit", "error"); return;
  }

  // Show progress bar (XHR gives real progress; fetch doesn't)
  progressWrap.style.display = "block";
  progressBar.style.width = "0%";

  const formData = new FormData();
  formData.append("file", file);

  try {
    await new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open("POST", `${API_BASE}/api/files/upload`);
      xhr.setRequestHeader("Authorization", `Bearer ${getToken()}`);
      xhr.upload.onprogress = e => {
        if (e.lengthComputable) progressBar.style.width = `${(e.loaded / e.total * 100).toFixed(0)}%`;
      };
      xhr.onload  = () => xhr.status < 300 ? resolve(JSON.parse(xhr.responseText)) : reject(new Error(JSON.parse(xhr.responseText).error));
      xhr.onerror = () => reject(new Error("Network error"));
      xhr.send(formData);
    });

    showToast(`"${file.name}" uploaded!`, "success");
    loadFiles();
  } catch (err) {
    showToast(err.message, "error");
  } finally {
    progressWrap.style.display = "none";
    fileInput.value = "";
  }
}

// ─── Download ─────────────────────────────────────────────────────────────────
window.downloadFile = async (fileId, filename) => {
  try {
    const { url } = await apiFetch(`/api/files/download/${fileId}`);
    const a = document.createElement("a");
    a.href = url; a.download = filename; a.click();
  } catch (err) {
    showToast(err.message, "error");
  }
};

// ─── Delete ───────────────────────────────────────────────────────────────────
window.deleteFile = async (fileId, btn) => {
  if (!confirm("Delete this file? This cannot be undone.")) return;
  btn.disabled = true;
  try {
    await apiFetch(`/api/files/${fileId}`, { method: "DELETE" });
    showToast("File deleted", "success");
    loadFiles();
  } catch (err) {
    showToast(err.message, "error");
    btn.disabled = false;
  }
};

// ─── Helpers ──────────────────────────────────────────────────────────────────
function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
}

function escHtml(s) {
  return s.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
}

function showToast(msg, type = "success") {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.className = `show ${type}`;
  setTimeout(() => t.className = "", 3500);
}
