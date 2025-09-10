/* Frontend logic — connected to backend at http://localhost:3000 */
const API = "http://localhost:3000";

let books = [];
let genres = [];
let types = [];
let activeGenreFilter = "";
let activeTypeFilter = "";
let currentSearch = "";
let chartStatus = null;
let chartType = null;

/* ---------- init/load ---------- */
async function loadData(){
  try{
    const res = await fetch(`${API}/data`);
    const data = await res.json();
    books = data.books || [];
    genres = data.genres || [];
    types = data.types || [];
    renderAll();
  }catch(err){
    console.error("Gagal load data:", err);
    alert("Gagal terhubung ke backend. Pastikan server berjalan di http://localhost:3000");
  }
}

/* ---------- render ---------- */
function renderAll(){
  renderSelects();
  renderGenreList();
  renderTypeList();
  renderBooks();
  renderCharts();
}

function renderSelects(){
  const gSel = document.getElementById("genre");
  const tSel = document.getElementById("type");
  const fG = document.getElementById("filterGenre");
  const fT = document.getElementById("filterType");

  gSel.innerHTML = ""; tSel.innerHTML = "";
  fG.innerHTML = `<option value="">--Genre--</option>`; fT.innerHTML = `<option value="">--Tipe--</option>`;

  genres.forEach(g=>{
    gSel.innerHTML += `<option value="${escapeHtml(g)}">${escapeHtml(g)}</option>`;
    fG.innerHTML += `<option value="${escapeHtml(g)}">${escapeHtml(g)}</option>`;
  });
  types.forEach(t=>{
    tSel.innerHTML += `<option value="${escapeHtml(t)}">${escapeHtml(t)}</option>`;
    fT.innerHTML += `<option value="${escapeHtml(t)}">${escapeHtml(t)}</option>`;
  });

  // keep filter selection persistent
  fG.value = activeGenreFilter || "";
  fT.value = activeTypeFilter || "";
}

/* render center list */
function renderBooks(){
  const container = document.getElementById("bookList");
  container.innerHTML = "";

  // apply filters/search
  let list = books.filter(b=>{
    if(activeGenreFilter && (!Array.isArray(b.genre) || !b.genre.includes(activeGenreFilter))) return false;
    if(activeTypeFilter && (!Array.isArray(b.type) || !b.type.includes(activeTypeFilter))) return false;
    if(currentSearch){
      const s = currentSearch.toLowerCase();
      if(!(b.title.toLowerCase().includes(s) || (b.author||"").toLowerCase().includes(s))) return false;
    }
    return true;
  });

  if(list.length === 0){
    container.innerHTML = `<div class="book-card" style="justify-content:center; color:var(--muted)">Tidak ada buku.</div>`;
    return;
  }

  list.forEach((b, idx)=>{
    const card = document.createElement("div");
    card.className = "book-card";
    // thumbnail
    const img = document.createElement("img");
    img.src = b.photo || "https://via.placeholder.com/120x160?text=No+Photo";
    img.alt = b.title;
    // meta
    const meta = document.createElement("div");
    meta.className = "book-meta";
    const title = document.createElement("div");
    title.className = "title"; title.textContent = b.title;
    const m = document.createElement("div");
    m.className = "meta";
    m.innerHTML = `${(b.type||[]).join(", ")} • ${(b.genre||[]).join(", ")} • <strong>${b.status||"Tersedia"}</strong>`;
    meta.appendChild(title); meta.appendChild(m);

    // actions on click open modal with actual index in full books array
    card.onclick = ()=> openModalByObject(b);

    card.appendChild(img); card.appendChild(meta);
    container.appendChild(card);

    // separator
    const sep = document.createElement("div");
    sep.className = "separator";
    container.appendChild(sep);
  });
}

/* ---------- genre/type lists ---------- */
function renderGenreList(){
  const ul = document.getElementById("genreList");
  ul.innerHTML = "";
  genres.forEach(g=>{
    const li = document.createElement("li");
    const span = document.createElement("span");
    span.className = "name";
    span.textContent = g;
    span.onclick = ()=> {
      activeGenreFilter = (activeGenreFilter === g) ? "" : g;
      document.getElementById("filterGenre").value = activeGenreFilter;
      renderBooks();
    };
    const btn = document.createElement("button");
    btn.textContent = "✖";
    btn.onclick = async (ev)=> { ev.stopPropagation(); await deleteGenre(g); };
    li.appendChild(span); li.appendChild(btn);
    ul.appendChild(li);
  });
}
function renderTypeList(){
  const ul = document.getElementById("typeList");
  ul.innerHTML = "";
  types.forEach(t=>{
    const li = document.createElement("li");
    const span = document.createElement("span");
    span.className = "name";
    span.textContent = t;
    span.onclick = ()=> {
      activeTypeFilter = (activeTypeFilter === t) ? "" : t;
      document.getElementById("filterType").value = activeTypeFilter;
      renderBooks();
    };
    const btn = document.createElement("button");
    btn.textContent = "✖";
    btn.onclick = async (ev)=> { ev.stopPropagation(); await deleteType(t); };
    li.appendChild(span); li.appendChild(btn);
    ul.appendChild(li);
  });
}

/* ---------- modal: show by object (find index then show) ---------- */
function openModalByObject(bookObj){
  const idx = books.indexOf(bookObj);
  if(idx === -1) return;
  openModal(idx);
}

function openModal(idx){
  const book = books[idx];
  const modal = document.getElementById("bookModal");
  const content = document.getElementById("modalContent");
  content.innerHTML = "";

  // show details
  const html = document.createElement("div");
  html.innerHTML = `
    <h3 style="margin:0 0 8px">📖 ${escapeHtml(book.title)}</h3>
    <div style="display:flex;gap:14px;align-items:flex-start">
      <div style="min-width:140px">
        <img src="${book.photo || 'https://via.placeholder.com/140x180?text=No+Photo'}" alt="" style="width:140px;height:180px;object-fit:cover;border-radius:8px"/>
      </div>
      <div style="flex:1">
        <p><strong>Pengarang:</strong> ${escapeHtml(book.author||"-")}</p>
        <p><strong>Genre:</strong> ${(book.genre||[]).map(escapeHtml).join(", ") || "-"}</p>
        <p><strong>Tipe:</strong> ${(book.type||[]).map(escapeHtml).join(", ") || "-"}</p>
        <p><strong>Sinopsis:</strong><br>${escapeHtml(book.synopsis||"-")}</p>
        <p><strong>Status:</strong> ${book.status || "Tersedia"}</p>
      </div>
    </div>
  `;
  content.appendChild(html);

  // actions area
  const actions = document.createElement("div");
  actions.style.marginTop = "12px"; actions.style.display = "flex"; actions.style.gap = "8px"; actions.style.flexWrap = "wrap";

  // borrow / custom / return / mark not available
  if((book.status||"Tersedia") === "Tersedia"){
    const normalBtn = createBtn("📕 Pinjam Normal (7d)", async ()=> {
      await borrowFlow(idx, "normal");
      closeModal();
    });
    const customBtn = createBtn("📕 Pinjam Custom", ()=> openBorrowForm(idx));
    const pendingBtn = createBtn("⏳ Tandai Pending", async ()=> { await setStatus(idx,"Pending"); closeModal(); });
    const notAvailBtn = createBtn("❌ Tandai Tidak tersedia", async ()=> { await setStatus(idx,"Tidak tersedia"); closeModal(); });

    actions.appendChild(normalBtn);
    actions.appendChild(customBtn);
    actions.appendChild(pendingBtn);
    actions.appendChild(notAvailBtn);
  } else if(book.status === "Dipinjam" || book.status === "Pending"){
    const returnBtn = createBtn("✅ Kembalikan", async ()=> { await returnBook(idx); closeModal(); });
    actions.appendChild(returnBtn);
  } else if(book.status === "Tidak tersedia"){
    const makeAvail = createBtn("🔄 Ubah jadi Tersedia", async ()=> { await setStatus(idx,"Tersedia"); closeModal(); });
    actions.appendChild(makeAvail);
  }

  // edit and delete
  const editBtn = createBtn("✏️ Edit", ()=> openEditForm(idx));
  const delBtn = createBtn("🗑️ Hapus", async ()=> { if(confirm("Hapus buku?")){ await deleteBook(idx); closeModal(); } });
  actions.appendChild(editBtn); actions.appendChild(delBtn);
  content.appendChild(actions);

  modal.style.display = "flex";
}

/* ---------- borrow flow ---------- */
async function borrowFlow(idx, mode){
  const book = books[idx];
  if(mode==="normal"){
    const borrower = prompt("Nama peminjam:");
    if(!borrower) return;
    book.status = "Dipinjam";
    book.borrower = borrower;
    book.startDate = new Date().toISOString();
    const end = new Date(); end.setDate(end.getDate()+7);
    book.endDate = end.toISOString();
    await updateBookOnServer(idx, book);
    await loadData();
  } else {
    // handled via separate custom form modal
  }
}
function openBorrowForm(idx){
  const content = document.getElementById("modalContent");
  content.innerHTML = `
    <h3>Pinjam (Custom)</h3>
    <form id="borrowForm">
      <label>Nama Peminjam</label>
      <input id="borrowName" required />
      <label>Tanggal Mulai</label>
      <input id="borrowStart" type="date" required />
      <label>Tanggal Kembali</label>
      <input id="borrowEnd" type="date" required />
      <label>Foto Peminjam (opsional)</label>
      <input id="borrowPhoto" type="file" accept="image/*" capture="environment" />
      <div style="margin-top:10px; display:flex; gap:8px;">
        <button type="submit">Pinjam</button>
        <button type="button" id="borrowCancel">Batal</button>
      </div>
    </form>
  `;
  document.getElementById("borrowCancel").onclick = ()=> { closeModal(); };
  document.getElementById("borrowForm").onsubmit = async (e)=>{
    e.preventDefault();
    const borrower = document.getElementById("borrowName").value.trim();
    const s = document.getElementById("borrowStart").value;
    const en = document.getElementById("borrowEnd").value;
    if(!borrower || !s || !en) return alert("Lengkapi data");
    const file = document.getElementById("borrowPhoto").files[0];
    const book = books[idx];
    book.status = "Dipinjam";
    book.borrower = borrower;
    book.startDate = new Date(s).toISOString();
    book.endDate = new Date(en).toISOString();
    if(file){
      const rd = new FileReader();
      rd.onload = async (ev)=>{ book.borrowerPhoto = ev.target.result; await updateBookOnServer(idx,book); await loadData(); closeModal(); };
      rd.readAsDataURL(file);
    } else {
      await updateBookOnServer(idx,book); await loadData(); closeModal();
    }
  };
}

/* ---------- edit form ---------- */
function openEditForm(idx){
  const book = books[idx];
  const content = document.getElementById("modalContent");
  content.innerHTML = `
    <h3>Edit Buku</h3>
    <form id="editForm">
      <label>Judul</label><input id="editTitle" value="${escapeHtml(book.title)}" required />
      <label>Pengarang</label><input id="editAuthor" value="${escapeHtml(book.author||'')}" required />
      <label>Genre (pilih banyak)</label>
      <select id="editGenre" multiple>${genres.map(g=>`<option value="${escapeHtml(g)}" ${ (book.genre||[]).includes(g) ? "selected":"" }>${escapeHtml(g)}</option>`).join("")}</select>
      <label>Tipe (pilih banyak)</label>
      <select id="editType" multiple>${types.map(t=>`<option value="${escapeHtml(t)}" ${ (book.type||[]).includes(t) ? "selected":"" }>${escapeHtml(t)}</option>`).join("")}</select>
      <label>Sinopsis</label><textarea id="editSynopsis">${escapeHtml(book.synopsis||"")}</textarea>
      <label>Ganti Foto Buku</label><input id="editPhoto" type="file" accept="image/*" capture="environment" />
      <div style="margin-top:10px; display:flex; gap:8px;">
        <button type="submit">Simpan</button>
        <button type="button" id="cancelEdit">Batal</button>
      </div>
    </form>
  `;
  document.getElementById("cancelEdit").onclick = ()=> loadData();
  document.getElementById("editForm").onsubmit = async (e)=>{
    e.preventDefault();
    const updated = {
      ...book,
      title: document.getElementById("editTitle").value,
      author: document.getElementById("editAuthor").value,
      genre: Array.from(document.getElementById("editGenre").selectedOptions).map(o=>o.value),
      type: Array.from(document.getElementById("editType").selectedOptions).map(o=>o.value),
      synopsis: document.getElementById("editSynopsis").value
    };
    const file = document.getElementById("editPhoto").files[0];
    if(file){
      const rd = new FileReader();
      rd.onload = async ev=>{ updated.photo = ev.target.result; await updateBookOnServer(idx, updated); await loadData(); closeModal(); };
      rd.readAsDataURL(file);
    } else {
      await updateBookOnServer(idx, updated); await loadData(); closeModal();
    }
  };
}

/* ---------- create small btn ---------- */
function createBtn(text, onClick){
  const b = document.createElement("button");
  b.textContent = text;
  b.style.padding = "8px 10px";
  b.style.borderRadius = "8px";
  b.style.border = "none";
  b.style.cursor = "pointer";
  b.style.background = "linear-gradient(90deg,var(--accent),var(--accent2))";
  b.style.color = "#fff";
  b.onclick = onClick;
  return b;
}

/* ---------- CRUD server calls ---------- */
async function addGenre(name){
  await fetch(`${API}/genres`, { method:"POST", headers:{"Content-Type":"application/json"}, body: JSON.stringify({ name })});
  await loadData();
}
async function deleteGenre(name){
  await fetch(`${API}/genres/${encodeURIComponent(name)}`, { method:"DELETE" });
  await loadData();
}
async function addType(name){
  await fetch(`${API}/types`, { method:"POST", headers:{"Content-Type":"application/json"}, body: JSON.stringify({ name })});
  await loadData();
}
async function deleteType(name){
  await fetch(`${API}/types/${encodeURIComponent(name)}`, { method:"DELETE" });
  await loadData();
}

async function createBook(bookObj){
  await fetch(`${API}/books`, { method:"POST", headers:{"Content-Type":"application/json"}, body: JSON.stringify(bookObj) });
  await loadData();
}
async function updateBookOnServer(index, bookObj){
  await fetch(`${API}/books/${index}`, { method:"PUT", headers:{"Content-Type":"application/json"}, body: JSON.stringify(bookObj) });
}
async function deleteBook(index){
  await fetch(`${API}/books/${index}`, { method:"DELETE" });
  await loadData();
}
async function setStatus(index, status){
  const b = books[index];
  b.status = status;
  await updateBookOnServer(index, b);
  await loadData();
}
async function returnBook(index){
  const b = books[index];
  b.status = "Tersedia";
  b.borrower = null; b.startDate = null; b.endDate = null; b.borrowerPhoto = null;
  await updateBookOnServer(index, b);
  await loadData();
}

/* ---------- charts ---------- */
function renderCharts(){
  const counts = { Dipinjam:0, Tersedia:0, Pending:0, "Tidak tersedia":0 };
  const typeCounts = {};
  books.forEach(b=>{
    const s = b.status || "Tersedia";
    counts[s] = (counts[s]||0)+1;
    (b.type||[]).forEach(t => typeCounts[t] = (typeCounts[t]||0)+1);
  });

  const ctx = document.getElementById("statusChart").getContext("2d");
  if(chartStatus) chartStatus.destroy();
  chartStatus = new Chart(ctx, {
    type:"doughnut",
    data:{ labels:Object.keys(counts), datasets:[{ data:Object.values(counts), backgroundColor:["#ff9aa2","#b9fbc0","#ffd97a","#d3d3d3"] }] }
  });

  const ctx2 = document.getElementById("typeChart").getContext("2d");
  if(chartType) chartType.destroy();
  chartType = new Chart(ctx2, {
    type:"bar",
    data:{ labels:Object.keys(typeCounts), datasets:[{ label:"Jumlah", data:Object.values(typeCounts), backgroundColor:"#a3c4f3" }] },
    options:{ plugins:{ legend:{ display:false } }, scales:{ y:{ beginAtZero:true, precision:0 } } }
  });
}

/* ---------- helpers ---------- */
function escapeHtml(s){ return (s||"").toString().replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":"&#39;"}[c])); }
function closeModal(){ document.getElementById("bookModal").style.display = "none"; }

/* ---------- UI wiring ---------- */
document.getElementById("addGenreBtn").onclick = ()=> {
  const v = document.getElementById("newGenre").value.trim();
  if(!v) return;
  addGenre(v);
  document.getElementById("newGenre").value = "";
};
document.getElementById("addTypeBtn").onclick = ()=> {
  const v = document.getElementById("newType").value.trim();
  if(!v) return;
  addType(v);
  document.getElementById("newType").value = "";
};
document.getElementById("addBookForm").onsubmit = async (e)=>{
  e.preventDefault();
  const title = document.getElementById("title").value.trim();
  const author = document.getElementById("author").value.trim();
  const genre = Array.from(document.getElementById("genre").selectedOptions).map(o=>o.value);
  const type = Array.from(document.getElementById("type").selectedOptions).map(o=>o.value);
  const synopsis = document.getElementById("synopsis").value;
  const file = document.getElementById("bookPhoto").files[0];
  const newBook = { title, author, genre, type, synopsis, status:"Tersedia" };

  if(file){
    const rd = new FileReader();
    rd.onload = async ev => { newBook.photo = ev.target.result; await createBook(newBook); document.getElementById("addBookForm").reset(); };
    rd.readAsDataURL(file);
  } else {
    await createBook(newBook); document.getElementById("addBookForm").reset();
  }
};

document.getElementById("clearFormBtn").onclick = ()=> document.getElementById("addBookForm").reset();

document.getElementById("filterGenre").onchange = (e)=>{ activeGenreFilter = e.target.value; renderBooks(); };
document.getElementById("filterType").onchange = (e)=>{ activeTypeFilter = e.target.value; renderBooks(); };
document.getElementById("resetFilterBtn").onclick = ()=> { activeGenreFilter=""; activeTypeFilter=""; currentSearch=""; document.getElementById("searchInput").value=""; document.getElementById("filterGenre").value=""; document.getElementById("filterType").value=""; renderBooks(); };

document.getElementById("searchInput").oninput = (e)=>{ currentSearch = e.target.value.trim(); renderBooks(); };

document.getElementById("closeModal").onclick = ()=> closeModal();
document.getElementById("bookModal").onclick = (ev)=> { if(ev.target.id==="bookModal") closeModal(); };

document.getElementById("toggleTheme").onclick = ()=>{
  document.body.classList.toggle("dark");
  // persist theme in localStorage
  localStorage.setItem("theme", document.body.classList.contains("dark") ? "dark" : "light");
};

/* restore theme */
if(localStorage.getItem("theme")==="dark"){ document.body.classList.add("dark"); }

/* ---------- start ---------- */
loadData();
