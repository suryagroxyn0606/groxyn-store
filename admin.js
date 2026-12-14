
const cfg = window.GROXYN_CONFIG || {};

const ready =
  cfg.SUPABASE_URL?.startsWith("https://") &&
  cfg.SUPABASE_ANON_KEY &&
  !cfg.SUPABASE_ANON_KEY.startsWith("PASTE_");

const db = ready
  ? window.supabase.createClient(
      cfg.SUPABASE_URL,
      cfg.SUPABASE_ANON_KEY
    )
  : null;

const $ = id => document.getElementById(id);

let products = [];
let selectedImage = null;
const bucketName = "product-covers";

function esc(s = "") {
  return String(s).replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));
}

function msg(id, text) {
  $(id).textContent = text;
}

function toast(text) {
  const el = $("toast");
  el.textContent = text;
  el.classList.add("show");
  setTimeout(() => el.classList.remove("show"), 2200);
}

function showSession(session) {
  $("loginView").hidden = !!session;
  $("dashboard").hidden = !session;
  $("logout").hidden = !session;

  if (session) load();
}

async function init() {
  if (!db) {
    msg("loginMsg", "Isi config.js terlebih dahulu, lalu muat ulang halaman.");
    return;
  }

  const { data } = await db.auth.getSession();
  showSession(data.session);

  db.auth.onAuthStateChange((_event, session) => {
    showSession(session);
  });
}

$("loginForm").onsubmit = async event => {
  event.preventDefault();
  if (!db) return;

  msg("loginMsg", "Memeriksa akun...");

  const { error } = await db.auth.signInWithPassword({
    email: $("email").value,
    password: $("password").value
  });

  msg("loginMsg", error ? error.message : "Login berhasil.");
};

$("logout").onclick = async () => {
  await db.auth.signOut();
  showSession(null);
};

// ===============================
// PREVIEW FOTO
// ===============================

function clearImageSelection() {
  selectedImage = null;
  $("imageFile").value = "";
  $("imagePreview").src = "";
  $("imagePreviewBox").hidden = true;
}

$("imageFile").onchange = () => {
  const file = $("imageFile").files[0];

  if (!file) {
    clearImageSelection();
    return;
  }

  const allowedTypes = [
    "image/jpeg",
    "image/png",
    "image/webp"
  ];

  if (!allowedTypes.includes(file.type)) {
    toast("Format foto harus JPG, PNG, atau WEBP.");
    clearImageSelection();
    return;
  }

  if (file.size > 5 * 1024 * 1024) {
    toast("Ukuran foto maksimal 5 MB.");
    clearImageSelection();
    return;
  }

  selectedImage = file;

  const reader = new FileReader();

  reader.onload = event => {
    $("imagePreview").src = event.target.result;
    $("imagePreviewBox").hidden = false;
  };

  reader.readAsDataURL(file);
};

$("removeImage").onclick = clearImageSelection;

// ===============================
// UPLOAD KE SUPABASE STORAGE
// ===============================

async function uploadImage(file) {
  const extension = file.name.split(".").pop().toLowerCase();
  const fileName =
    `${Date.now()}-${crypto.randomUUID()}.${extension}`;

  const { error } = await db.storage
    .from(bucketName)
    .upload(fileName, file, {
      cacheControl: "3600",
      upsert: false,
      contentType: file.type
    });

  if (error) throw error;

  const { data } = db.storage
    .from(bucketName)
    .getPublicUrl(fileName);

  return data.publicUrl;
}

// ===============================
// RESET FORM
// ===============================

function reset() {
  $("productForm").reset();
  $("productId").value = "";
  $("formTitle").textContent = "Tambah Produk";
  $("saveBtn").textContent = "Simpan Produk";

  selectedImage = null;
  $("imagePreview").src = "";
  $("imagePreviewBox").hidden = true;
}

$("resetForm").onclick = reset;

// ===============================
// SIMPAN / UPDATE PRODUK
// ===============================

$("productForm").onsubmit = async event => {
  event.preventDefault();
  if (!db) return;

  const id = $("productId").value;

  const existingProduct = id
    ? products.find(product => String(product.id) === String(id))
    : null;

  $("saveBtn").disabled = true;
  msg("saveMsg", "Menyiapkan produk...");

  try {
    let imageUrl = $("image").value.trim() || null;

    // Jika ada foto baru, upload terlebih dahulu.
    if (selectedImage) {
      msg("saveMsg", "Mengunggah foto ke Supabase...");
      imageUrl = await uploadImage(selectedImage);
    } else if (existingProduct && !imageUrl) {
      // Pertahankan foto lama jika tidak memilih foto baru.
      imageUrl = existingProduct.image_url || null;
    }

    const row = {
      name: $("name").value.trim(),
      category: $("category").value,
      description: $("description").value.trim(),
      size: $("size").value.trim(),
      image_url: imageUrl,
      download_url: $("download").value.trim(),
      is_active: true
    };

    msg("saveMsg", "Menyimpan produk ke database...");

    const result = id
      ? await db.from("products").update(row).eq("id", id)
      : await db.from("products").insert(row);

    if (result.error) throw result.error;

    msg("saveMsg", "Produk berhasil disimpan!");
    toast("Produk berhasil disimpan!");

    reset();
    await load();

  } catch (error) {
    msg("saveMsg", error.message || "Terjadi kesalahan.");
  } finally {
    $("saveBtn").disabled = false;
  }
};

// ===============================
// LOAD PRODUK
// ===============================

async function load() {
  const { data, error } = await db
    .from("products")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    $("adminProducts").innerHTML =
      `<p class="muted">${esc(error.message)}</p>`;
    return;
  }

  products = data || [];

  $("adminCount").textContent =
    `${products.length} produk`;

  $("adminProducts").innerHTML = products.map(product => `
    <div class="admin-product">
      <img
        class="admin-thumb"
        src="${esc(product.image_url || "")}"
        onerror="this.style.visibility='hidden'"
      >

      <div class="admin-product-info">
        <b>${esc(product.name)}</b>
        <small>
          ${esc(product.category)} ·
          ${esc(product.size || "Tanpa ukuran")}
          ${product.is_active ? "" : " · Disembunyikan"}
        </small>
      </div>

      <div class="admin-actions">
        <button data-edit="${esc(product.id)}">Edit</button>
        <button class="delete" data-delete="${esc(product.id)}">
          Hapus
        </button>
      </div>
    </div>
  `).join("") ||
    '<p class="muted">Belum ada produk. Tambahkan produk pertama di formulir.</p>';

  document.querySelectorAll("[data-edit]").forEach(button => {
    button.onclick = () => edit(button.dataset.edit);
  });

  document.querySelectorAll("[data-delete]").forEach(button => {
    button.onclick = () => removeProduct(button.dataset.delete);
  });
}

// ===============================
// EDIT PRODUK
// ===============================

function edit(id) {
  const product = products.find(
    item => String(item.id) === String(id)
  );

  if (!product) return;

  $("productId").value = product.id;
  $("name").value = product.name;
  $("category").value = product.category;
  $("description").value = product.description || "";
  $("size").value = product.size || "";
  $("image").value = product.image_url || "";
  $("download").value = product.download_url;

  selectedImage = null;
  $("imageFile").value = "";

  if (product.image_url) {
    $("imagePreview").src = product.image_url;
    $("imagePreviewBox").hidden = false;
  } else {
    $("imagePreviewBox").hidden = true;
  }

  $("formTitle").textContent = "Edit Produk";
  $("saveBtn").textContent = "Update Produk";

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });
}

// ===============================
// HAPUS PRODUK
// ===============================

async function removeProduct(id) {
  const product = products.find(
    item => String(item.id) === String(id)
  );

  if (!product || !confirm(`Hapus "${product.name}"?`)) return;

  const { error } = await db
    .from("products")
    .delete()
    .eq("id", id);

  if (error) {
    toast(error.message);
    return;
  }

  toast("Produk dihapus");
  load();
}

// ===============================
// PENCARIAN ADMIN
// ===============================

$("adminSearch").oninput = () => {
  const query = $("adminSearch").value.toLowerCase();

  document.querySelectorAll(".admin-product").forEach(element => {
    element.hidden =
      !element.textContent.toLowerCase().includes(query);
  });
};

init();
