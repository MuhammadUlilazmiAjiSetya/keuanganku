"use strict";

const STORAGE_KEY = "keuanganku.v1";
const $ = (id) => document.getElementById(id);

const CATEGORIES = {
  in: ["Uang Bulanan", "Kerja / Freelance", "Hadiah", "Lainnya"],
  out: ["Makan", "Transport", "Kuliah", "Kos / Tempat Tinggal", "Pulsa / Internet",
        "Belanja", "Hiburan", "Kesehatan", "Lainnya"]
};

const CATEGORY_ICONS = {
  "Uang Bulanan": "💸", "Kerja / Freelance": "💼", "Hadiah": "🎁",
  "Makan": "🍜", "Transport": "🚌", "Kuliah": "🎓",
  "Kos / Tempat Tinggal": "🏠", "Pulsa / Internet": "📱",
  "Belanja": "🛍️", "Hiburan": "🎮", "Kesehatan": "💊", "Lainnya": "🧾"
};

let state = loadState();
let currentMonth = monthKey(new Date());
let formType = "out";
let deferredInstallPrompt = null;

function loadState() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (parsed && Array.isArray(parsed.transactions) && parsed.budgets) return parsed;
  } catch (_) { /* data rusak: mulai kosong */ }
  return { transactions: [], budgets: {} };
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[ch]));
}

const rupiah = new Intl.NumberFormat("id-ID", {
  style: "currency", currency: "IDR", maximumFractionDigits: 0
});
const fmtRp = (n) => rupiah.format(Math.round(n || 0));

function monthKey(date) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}`;
}

function monthLabel(key) {
  const [y, m] = key.split("-").map(Number);
  return new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric" })
    .format(new Date(y, m - 1, 1));
}

function shiftMonth(key, delta) {
  const [y, m] = key.split("-").map(Number);
  return monthKey(new Date(y, m - 1 + delta, 1));
}

function todayKey() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function monthTransactions() {
  return state.transactions.filter((t) => t.date.startsWith(currentMonth));
}

function totals(list) {
  const masuk = list.filter((t) => t.type === "in").reduce((s, t) => s + t.amount, 0);
  const keluar = list.filter((t) => t.type === "out").reduce((s, t) => s + t.amount, 0);
  return { masuk, keluar, sisa: masuk - keluar };
}

function render() {
  $("monthPicker").value = currentMonth;
  const list = monthTransactions();
  const { masuk, keluar, sisa } = totals(list);

  $("statIn").textContent = fmtRp(masuk);
  $("statOut").textContent = fmtRp(keluar);
  $("statBalance").textContent = fmtRp(sisa);
  $("statBalance").style.color = sisa < 0 ? "#fecaca" : "#ffffff";

  renderBudget(keluar);
  renderCategories(list);
  renderList(list);
}

function renderBudget(keluar) {
  const budget = Number(state.budgets[currentMonth] || 0);
  const bar = $("budgetBar");
  if (!budget) {
    $("budgetText").textContent = `Belum diatur untuk ${monthLabel(currentMonth)}.`;
    $("budgetNote").textContent = "Atur jumlah uang bulananmu, nanti kelihatan sudah terpakai berapa dan sisa berapa.";
    bar.style.width = "0";
    bar.classList.remove("over");
    return;
  }
  const pct = Math.min(100, Math.round((keluar / budget) * 100));
  const sisaAnggaran = budget - keluar;
  $("budgetText").textContent = `Anggaran ${monthLabel(currentMonth)}: ${fmtRp(budget)}`;
  bar.style.width = pct + "%";
  bar.classList.toggle("over", keluar > budget);
  $("budgetNote").textContent = keluar > budget
    ? `Sudah terpakai ${fmtRp(keluar)} (${pct}%). Lewat anggaran ${fmtRp(Math.abs(sisaAnggaran))}.`
    : `Sudah terpakai ${fmtRp(keluar)} (${pct}%). Sisa anggaran ${fmtRp(sisaAnggaran)}.`;
}

function renderCategories(list) {
  const byCategory = {};
  list.filter((t) => t.type === "out").forEach((t) => {
    byCategory[t.category] = (byCategory[t.category] || 0) + t.amount;
  });
  const rows = Object.entries(byCategory).sort((a, b) => b[1] - a[1]).slice(0, 5);
  $("categoryBox").hidden = rows.length === 0;
  if (!rows.length) return;
  const max = rows[0][1];
  $("categoryBars").innerHTML = rows.map(([name, amount]) => `
    <div class="bar-row">
      <span>${escapeHtml(name)}</span>
      <div class="bar"><div style="width:${Math.max(4, Math.round((amount / max) * 100))}%"></div></div>
      <strong>${escapeHtml(fmtRp(amount))}</strong>
    </div>`).join("");
}

const dayFmt = new Intl.DateTimeFormat("id-ID", {
  weekday: "long", day: "numeric", month: "long", year: "numeric"
});

function renderList(list) {
  const query = $("search").value.trim().toLowerCase();
  const filter = $("filter").value;
  const shown = list
    .filter((t) => filter === "all" || t.type === filter)
    .filter((t) => !query || `${t.category} ${t.notes || ""}`.toLowerCase().includes(query))
    .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));

  $("empty").hidden = shown.length > 0;

  let html = "";
  let lastDate = "";
  for (const t of shown) {
    if (t.date !== lastDate) {
      lastDate = t.date;
      const label = t.date === todayKey() ? "Hari ini"
        : dayFmt.format(new Date(`${t.date}T00:00:00`));
      html += `<div class="day-head">${escapeHtml(label)}</div>`;
    }
    html += `
      <article class="tx ${t.type}">
        <div class="sign">${CATEGORY_ICONS[t.category] || "🧾"}</div>
        <div>
          <h3>${escapeHtml(t.notes || t.category)}</h3>
          <div class="meta">${escapeHtml(t.category)}${t.notes ? "" : ""}</div>
          <div class="tx-actions">
            <button class="small-btn" type="button" data-action="edit" data-id="${t.id}">Edit</button>
            <button class="small-btn danger" type="button" data-action="delete" data-id="${t.id}">Hapus</button>
          </div>
        </div>
        <div class="amount">${t.type === "in" ? "+" : "−"}${escapeHtml(fmtRp(t.amount))}</div>
      </article>`;
  }
  $("list").innerHTML = html;
}

function setFormType(type) {
  formType = type;
  $("typeIn").className = type === "in" ? "active-in" : "";
  $("typeOut").className = type === "out" ? "active-out" : "";
  const previous = $("txCategory").value;
  $("txCategory").innerHTML = CATEGORIES[type]
    .map((c) => `<option>${escapeHtml(c)}</option>`).join("");
  if (CATEGORIES[type].includes(previous)) $("txCategory").value = previous;
}

function openTxForm(type, tx) {
  $("txForm").reset();
  $("txId").value = tx?.id || "";
  $("txTitle").textContent = tx ? "Edit Catatan" : "Tambah Catatan";
  setFormType(tx?.type || type || "out");
  $("txAmount").value = tx?.amount || "";
  if (tx) $("txCategory").value = tx.category;
  $("txDate").value = tx?.date || (currentMonth === monthKey(new Date())
    ? todayKey() : `${currentMonth}-01`);
  $("txNotes").value = tx?.notes || "";
  $("txDialog").showModal();
  $("txAmount").focus();
}

document.addEventListener("click", (event) => {
  const add = event.target.closest("[data-add]");
  if (add) { openTxForm(add.dataset.add); return; }

  const closer = event.target.closest("[data-close]");
  if (closer) { closer.closest("dialog").close(); return; }

  const quick = event.target.closest("[data-amount]");
  if (quick) { $("txAmount").value = quick.dataset.amount; return; }

  const btn = event.target.closest("[data-action]");
  if (!btn) return;
  const tx = state.transactions.find((t) => t.id === btn.dataset.id);
  if (!tx) return;
  if (btn.dataset.action === "edit") { openTxForm(tx.type, tx); return; }
  if (btn.dataset.action === "delete") {
    if (!confirm(`Hapus catatan ${fmtRp(tx.amount)} (${tx.category})?`)) return;
    state.transactions = state.transactions.filter((t) => t.id !== tx.id);
    saveState();
    render();
  }
});

$("typeIn").addEventListener("click", () => setFormType("in"));
$("typeOut").addEventListener("click", () => setFormType("out"));

$("txForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const data = {
    id: $("txId").value || uid(),
    type: formType,
    amount: Math.round(Number($("txAmount").value) || 0),
    category: $("txCategory").value,
    date: $("txDate").value,
    notes: $("txNotes").value.trim()
  };
  if (!data.amount || !data.date) return;
  const index = state.transactions.findIndex((t) => t.id === data.id);
  if (index >= 0) state.transactions[index] = data;
  else state.transactions.push(data);
  currentMonth = data.date.slice(0, 7);
  saveState();
  render();
  $("txDialog").close();
});

$("budgetBtn").addEventListener("click", () => {
  $("budgetDialogText").textContent = `Untuk ${monthLabel(currentMonth)}.`;
  $("budgetAmount").value = state.budgets[currentMonth] || "";
  $("budgetDialog").showModal();
  $("budgetAmount").focus();
});

$("budgetForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const amount = Math.round(Number($("budgetAmount").value) || 0);
  if (amount > 0) state.budgets[currentMonth] = amount;
  else delete state.budgets[currentMonth];
  saveState();
  render();
  $("budgetDialog").close();
});

$("monthPicker").addEventListener("change", () => {
  if ($("monthPicker").value) {
    currentMonth = $("monthPicker").value;
    render();
  }
});
$("prevMonth").addEventListener("click", () => { currentMonth = shiftMonth(currentMonth, -1); render(); });
$("nextMonth").addEventListener("click", () => { currentMonth = shiftMonth(currentMonth, 1); render(); });
$("search").addEventListener("input", render);
$("filter").addEventListener("change", render);

$("seedBtn").addEventListener("click", () => {
  const today = todayKey();
  const month = today.slice(0, 7);
  currentMonth = month;
  state.budgets[month] = state.budgets[month] || 1500000;
  state.transactions.push(
    { id: uid(), type: "in", amount: 1500000, category: "Uang Bulanan", date: `${month}-01`, notes: "Contoh uang bulanan" },
    { id: uid(), type: "out", amount: 25000, category: "Makan", date: today, notes: "Contoh makan siang" },
    { id: uid(), type: "out", amount: 20000, category: "Transport", date: today, notes: "Contoh bensin" }
  );
  saveState();
  render();
});

window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  deferredInstallPrompt = event;
  $("installBtn").hidden = false;
});

$("installBtn").addEventListener("click", async () => {
  if (!deferredInstallPrompt) return;
  deferredInstallPrompt.prompt();
  await deferredInstallPrompt.userChoice;
  deferredInstallPrompt = null;
  $("installBtn").hidden = true;
});

window.addEventListener("appinstalled", () => { $("installBtn").hidden = true; });

if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("sw.js").catch(() => { /* tetap bisa dipakai tanpa offline */ });
  });
}

render();

/* Tombol Pasang disembunyikan kalau aplikasi sudah terpasang
   (dibuka dari ikon layar utama / mode standalone). */
(function hideInstallButtonWhenInstalled() {
  const btn = document.getElementById("installBtn");
  if (!btn) return;
  const isInstalled = () =>
    window.matchMedia("(display-mode: standalone)").matches ||
    window.matchMedia("(display-mode: fullscreen)").matches ||
    window.matchMedia("(display-mode: minimal-ui)").matches ||
    window.navigator.standalone === true;
  const apply = () => { if (isInstalled()) { btn.hidden = true; document.querySelectorAll(".shortcut-note").forEach((n) => { n.hidden = true; }); } };
  apply();
  window.addEventListener("appinstalled", () => { btn.hidden = true; document.querySelectorAll(".shortcut-note").forEach((n) => { n.hidden = true; }); });
  ["standalone","fullscreen","minimal-ui"].forEach((mode) => {
    const mq = window.matchMedia(`(display-mode: ${mode})`);
    if (mq.addEventListener) mq.addEventListener("change", apply);
  });
})();
