
const cfg = window.GROXYN_CONFIG || {};

const ready =
  cfg.SUPABASE_URL?.startsWith("https://") &&
  cfg.SUPABASE_ANON_KEY &&
  !cfg.SUPABASE_ANON_KEY.startsWith("PASTE_");

const db = ready
  ? window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY)
  : null;

const $ = id => document.getElementById(id);

let products = [];
let selectedImage = null;
let selectedAudio = null;
let existingAudioUrl = null;

const imageBucket = "product-covers";
const audioBucket = "song-previews";
const paidTable = "groxyn_paid_downloads";

function isPaidCategory(category) {
  return category === "Buy Song" || category === "Any Genre";
}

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

  const { data, error } = await db.auth.getSession();

  if (error) {
    msg("loginMsg", error.message);
    return;
  }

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
// KATEGORI ALBUM & BUY SONG
// ===============================

function updateSongFields() {
  const category = $("category").value;
  const isPaid = isPaidCategory(category);

  $("songAudioFields").hidden = !isPaid;
  $("price").required = isPaid;

  $("download").required = true;

  $("download").placeholder = isPaid
    ? "Link Google Drive produk berbayar"
    : "Link download / tujuan https://...";
}

$("category").onchange = updateSongFields;

// ===============================
// FOTO COVER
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

  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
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
// AUDIO ALBUM & BUY SONG
// ===============================

function clearAudioSelection() {
  selectedAudio = null;
  $("audioFile").value = "";
  $("audioPreview").pause();
  $("audioPreview").removeAttribute("src");
  $("audioPreview").load();
  $("audioPreview").hidden = true;
}

$("audioFile").onchange = () => {
  const file = $("audioFile").files[0];

  if (!file) {
    clearAudioSelection();
    return;
  }

  const allowed = [
    "audio/mpeg",
    "audio/mp3",
    "audio/wav",
    "audio/x-wav",
    "audio/mp4",
    "audio/aac",
    "audio/ogg",
    "audio/webm"
  ];

  if (!allowed.includes(file.type)) {
    toast("Format audio tidak didukung. Gunakan MP3 atau WAV.");
    clearAudioSelection();
    return;
  }

  if (file.size > 20 * 1024 * 1024) {
    toast("Ukuran audio maksimal 20 MB.");
    clearAudioSelection();
    return;
  }

  selectedAudio = file;

  const localUrl = URL.createObjectURL(file);
  $("audioPreview").src = localUrl;
  $("audioPreview").hidden = false;
  $("audioPreview").load();
};

$("removeAudio").onclick = () => {
  clearAudioSelection();
  existingAudioUrl = null;
  toast("Audio pilihan dihapus. Simpan produk untuk menerapkan perubahan.");
};

// ===============================
// UPLOAD STORAGE
// ===============================

async function uploadFile(bucket, file) {
  const extension = file.name.split(".").pop().toLowerCase();
  const fileName = `${Date.now()}-${crypto.randomUUID()}.${extension}`;

  const { error } = await db.storage.from(bucket).upload(fileName, file, {
    cacheControl: "3600",
    upsert: false,
    contentType: file.type
  });

  if (error) throw error;

  const { data } = db.storage.from(bucket).getPublicUrl(fileName);
  return data.publicUrl;
}

// ===============================
// RESET
// ===============================

function reset() {
  $("productForm").reset();

  $("productId").value = "";
  $("formTitle").textContent = "Tambah Produk";
  $("saveBtn").textContent = "Simpan Produk";

  clearImageSelection();
  clearAudioSelection();

  existingAudioUrl = null;

  $("price").required = false;
  $("previewDuration").value = 30;

  updateSongFields();
}

$("resetForm").onclick = reset;

// ===============================
// SIMPAN PRODUK
// ===============================

$("productForm").onsubmit = async event => {
  event.preventDefault();
  if (!db) return;

  const id = $("productId").value;
  const existing = id
    ? products.find(p => String(p.id) === String(id))
    : null;

  const category = $("category").value;
  const isPaid = isPaidCategory(category);
  const isSong = category === "Buy Song";
  const needsAudio = isPaid;
  const needsPrice = isPaid;

  const priceValue = $("price").value.trim();
  const downloadUrl = $("download").value.trim();
  const durationValue = Number($("previewDuration").value);

  if (
    needsPrice &&
    (!priceValue ||
      !Number.isSafeInteger(Number(priceValue)) ||
      Number(priceValue) <= 0)
  ) {
    msg("saveMsg", "Masukkan harga produk yang valid dan lebih dari Rp 0.");
    return;
  }

  if (
    !downloadUrl ||
    !/^https:\/\/\S+$/i.test(downloadUrl)
  ) {
    msg("saveMsg", "Masukkan link HTTPS yang valid.");
    return;
  }

  if (
    isSong &&
    (!Number.isInteger(durationValue) ||
      durationValue < 1 ||
      durationValue > 3600)
  ) {
    msg("saveMsg", "Durasi preview harus antara 1 sampai 3600 detik.");
    return;
  }

  $("saveBtn").disabled = true;
  msg("saveMsg", "Menyiapkan produk...");

  try {
    let imageUrl = $("image").value.trim() || null;

    if (selectedImage) {
      msg("saveMsg", "Mengunggah foto cover...");
      imageUrl = await uploadFile(imageBucket, selectedImage);
    } else if (existing && !imageUrl) {
      imageUrl = existing.image_url || null;
    }

    let audioUrl = needsAudio ? existingAudioUrl : null;

    if (needsAudio && selectedAudio) {
      msg("saveMsg", "Mengunggah audio...");
      audioUrl = await uploadFile(audioBucket, selectedAudio);
    }

    const row = {
      name: $("name").value.trim(),
      category,
      description: $("description").value.trim(),
      size: $("size").value.trim(),
      image_url: imageUrl,

      // Link berbayar tidak boleh disimpan di tabel publik.
      download_url: isPaid ? "" : downloadUrl,

      price: needsPrice ? Number(priceValue) : null,

      preview_audio_url: needsAudio ? audioUrl : null,
      preview_duration: isSong ? durationValue : null,
      is_active: true
    };

    msg("saveMsg", "Menyimpan produk ke database...");

    let productId = id;

    if (id) {
      const { error } = await db
        .from("products")
        .update(row)
        .eq("id", id);

      if (error) throw error;
    } else {
      const { data, error } = await db
        .from("products")
        .insert(row)
        .select("id")
        .single();

      if (error) throw error;

      productId = data.id;
    }

    // Simpan link Buy Song dan Album ke tabel privat.
    if (isPaid) {
      msg("saveMsg", "Menyimpan link download privat...");

      const { error } = await db
        .from(paidTable)
        .upsert({
          product_id: productId,
          download_url: downloadUrl,
          updated_at: new Date().toISOString()
        }, {
          onConflict: "product_id"
        });

      if (error) {
        throw new Error(
          "Produk tersimpan, tetapi link privat gagal disimpan: " +
          error.message
        );
      }
    } else {
      // Jika kategori diubah menjadi non-berbayar,
      // hapus link privat lama.
      const { error } = await db
        .from(paidTable)
        .delete()
        .eq("product_id", productId);

      if (error) {
        throw new Error(
          "Produk tersimpan, tetapi link privat lama gagal dihapus: " +
          error.message
        );
      }
    }

    toast("Produk berhasil disimpan!");
    msg("saveMsg", "Produk dan pengaturan download berhasil disimpan.");

    reset();
    await load();

  } catch (error) {
    console.error("GROXYN admin save error:", error);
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

  $("adminCount").textContent = `${products.length} produk`;

  $("adminProducts").innerHTML = products.map(product => {
    const isPaid = isPaidCategory(product.category);

    let detail = esc(product.size || "Tanpa ukuran");

    if (isPaid) {
      const priceText =
        product.price !== null && product.price !== ""
          ? `Rp ${Number(product.price).toLocaleString("id-ID")}`
          : "Harga belum diatur";

      const audioText = product.preview_audio_url
        ? "Ada Audio"
        : "Belum ada Audio";

      detail = `${priceText} · ${audioText}`;
    }

    return `
      <div class="admin-product">
        <img class="admin-thumb"
          src="${esc(product.image_url || "")}"
          onerror="this.style.visibility='hidden'">

        <div class="admin-product-info">
          <b>${esc(product.name)}</b>
          <small>
            ${esc(product.category)} ·
            ${detail}
            ${product.is_active ? "" : " · Disembunyikan"}
          </small>
        </div>

        <div class="admin-actions">
          <button data-edit="${esc(product.id)}">Edit</button>
          <button class="delete" data-delete="${esc(product.id)}">Hapus</button>
        </div>
      </div>
    `;
  }).join("") || '<p class="muted">Belum ada produk.</p>';

  document.querySelectorAll("[data-edit]").forEach(button => {
    button.onclick = () => edit(button.dataset.edit);
  });

  document.querySelectorAll("[data-delete]").forEach(button => {
    button.onclick = () => removeProduct(button.dataset.delete);
  });
}

// ===============================
// EDIT
// ===============================

async function edit(id) {
  const product = products.find(p => String(p.id) === String(id));
  if (!product) return;

  reset();

  $("productId").value = product.id;
  $("name").value = product.name;
  $("category").value = product.category;
  $("description").value = product.description || "";
  $("size").value = product.size || "";
  $("image").value = product.image_url || "";
  $("price").value = product.price ?? "";
  $("previewDuration").value = product.preview_duration || 30;

  existingAudioUrl = product.preview_audio_url || null;

  if (product.image_url) {
    $("imagePreview").src = product.image_url;
    $("imagePreviewBox").hidden = false;
  }

  if (existingAudioUrl) {
    $("audioPreview").src = existingAudioUrl;
    $("audioPreview").hidden = false;
    $("audioPreview").load();
  }

  updateSongFields();

  if (isPaidCategory(product.category)) {
    msg("saveMsg", "Memuat link download privat...");

    const { data, error } = await db
      .from(paidTable)
      .select("download_url")
      .eq("product_id", product.id)
      .maybeSingle();

    if (error) {
      msg(
        "saveMsg",
        "Gagal membaca link privat. Periksa login Admin dan aturan akses database: " +
        error.message
      );
      return;
    }

    $("download").value = data?.download_url || "";

    if (!data?.download_url) {
      msg(
        "saveMsg",
        "Produk ini belum memiliki link download privat. Masukkan link Google Drive sebelum menyimpan."
      );
    } else {
      msg("saveMsg", "Link privat berhasil dimuat.");
    }
  } else {
    $("download").value = product.download_url || "";
    msg("saveMsg", "");
  }

  $("formTitle").textContent = "Edit Produk";
  $("saveBtn").textContent = "Update Produk";

  window.scrollTo({ top: 0, behavior: "smooth" });
}

// ===============================
// HAPUS PRODUK
// ===============================

async function removeProduct(id) {
  const product = products.find(p => String(p.id) === String(id));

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
  await load();
}

// ===============================
// SEARCH
// ===============================

$("adminSearch").oninput = () => {
  const query = $("adminSearch").value.toLowerCase();

  document.querySelectorAll(".admin-product").forEach(element => {
    element.hidden =
      !element.textContent.toLowerCase().includes(query);
  });
};

updateSongFields();
init();
