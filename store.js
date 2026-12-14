
const cfg = window.GROXYN_CONFIG || {};

const ready =
  cfg.SUPABASE_URL?.startsWith("https://") &&
  cfg.SUPABASE_ANON_KEY &&
  !cfg.SUPABASE_ANON_KEY.startsWith("PASTE_");

const db = ready
  ? window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY)
  : null;

let products = [];
let activeCategory = "Semua";

const $ = id => document.getElementById(id);
const cartKey = "groxyn-cart-v1";
const whatsappNumber = "6285954622878";

let cart = [];
let editingProductId = null;
let activeAudio = null;

try {
  cart = JSON.parse(localStorage.getItem(cartKey) || "[]");
  if (!Array.isArray(cart)) cart = [];
} catch {
  cart = [];
}

function toast(message) {
  const el = $("toast");
  if (!el) return;

  el.textContent = message;
  el.classList.add("show");
  setTimeout(() => el.classList.remove("show"), 2200);
}

// ===============================
// GLOBAL VISITOR COUNTER
// ===============================

async function trackVisitor() {
  if (!db || !$("visitorCount")) return;

  try {
    const { data, error } = await db.rpc("increment_site_visits");

    if (error) throw error;

    $("visitorCount").textContent =
      Number(data).toLocaleString("id-ID");

  } catch (error) {
    console.error("Visitor counter error:", error);
  }
}

function esc(value = "") {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[char]));
}

// ===============================
// KERANJANG
// ===============================

function saveCart() {
  localStorage.setItem(cartKey, JSON.stringify(cart));

  $("cartCount").textContent = cart.length;
  $("cartSummary").textContent = `${cart.length} Produk`;

  renderCart();
}

function addCart(product) {
  if (!product) return;

  if (!cart.some(item => String(item.id) === String(product.id))) {
    cart.push({
      id: product.id,
      name: product.name,
      size: product.size || "",
      category: product.category || "",
      formData: null
    });

    saveCart();
    toast("Produk ditambahkan ke keranjang");
  } else {
    toast("Produk sudah ada di keranjang");
  }
}

// ===============================
// BELI LAGU LANGSUNG VIA WHATSAPP
// ===============================

function buySong(productId) {
  const product = products.find(
    item => String(item.id) === String(productId)
  );

  if (!product) return;

  const price = Number(product.price);

  if (!Number.isFinite(price) || price < 0) {
    toast("Harga lagu belum tersedia.");
    return;
  }

  const message =
`Halo GROXYN! Saya tertarik membeli lagu berikut.

Nama Lagu: ${product.name}
Kategori: Buy Song
Harga: Rp ${price.toLocaleString("id-ID")}

Mohon informasi pembayaran dan proses pembelian selanjutnya.

Terima kasih!`;

  const url =
    `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;

  window.open(url, "_blank", "noopener,noreferrer");
}

// ===============================
// AUDIO PREVIEW
// ===============================

function stopActiveAudio() {
  if (activeAudio) {
    activeAudio.pause();
    activeAudio.currentTime = 0;
    activeAudio = null;
  }

  document.querySelectorAll("[data-preview]").forEach(button => {
    button.dataset.playing = "false";
    button.textContent = "▶ DENGAR PREVIEW";
  });
}

function playPreview(productId) {
  const product = products.find(
    item => String(item.id) === String(productId)
  );

  if (!product || !product.preview_audio_url) {
    toast("Preview audio belum tersedia.");
    return;
  }

  const button = document.querySelector(
    `[data-preview="${CSS.escape(String(productId))}"]`
  );

  if (!button) return;

  if (activeAudio && button.dataset.playing === "true") {
    activeAudio.pause();
    button.dataset.playing = "false";
    button.textContent = "▶ DENGAR PREVIEW";
    return;
  }

  stopActiveAudio();

  const audio = new Audio(product.preview_audio_url);
  const duration = Math.max(
    1,
    Number(product.preview_duration) || 30
  );

  activeAudio = audio;
  button.dataset.playing = "true";
  button.textContent = "Ⅱ PAUSE PREVIEW";

  audio.addEventListener("timeupdate", () => {
    if (audio.currentTime >= duration) {
      audio.pause();
      audio.currentTime = 0;
      button.dataset.playing = "false";
      button.textContent = "▶ DENGAR PREVIEW";
      activeAudio = null;
    }
  });

  audio.addEventListener("ended", () => {
    button.dataset.playing = "false";
    button.textContent = "▶ DENGAR PREVIEW";
    activeAudio = null;
  });

  audio.addEventListener("error", () => {
    button.dataset.playing = "false";
    button.textContent = "▶ DENGAR PREVIEW";
    activeAudio = null;
    toast("Audio gagal diputar. Coba periksa file preview.");
  });

  audio.play().catch(() => {
    button.dataset.playing = "false";
    button.textContent = "▶ DENGAR PREVIEW";
    activeAudio = null;
    toast("Audio tidak dapat diputar.");
  });
}

// ===============================
// FORM REQUEST SONG
// ===============================

function createFormModal() {
  if ($("requestFormModal")) return;

  const modal = document.createElement("div");
  modal.id = "requestFormModal";

  modal.innerHTML = `
    <div id="requestFormOverlay" style="
      position:fixed;
      inset:0;
      background:rgba(0,0,0,.75);
      z-index:9998;
    "></div>

    <div style="
      position:fixed;
      z-index:9999;
      top:50%;
      left:50%;
      transform:translate(-50%,-50%);
      width:calc(100% - 32px);
      max-width:440px;
      max-height:85vh;
      overflow-y:auto;
      background:var(--card,#171717);
      color:var(--text,#fff);
      border:1px solid rgba(255,255,255,.12);
      border-radius:18px;
      padding:22px;
      box-sizing:border-box;
      box-shadow:0 20px 70px rgba(0,0,0,.5);
    ">
      <div style="
        display:flex;
        justify-content:space-between;
        align-items:center;
        margin-bottom:18px;
      ">
        <div>
          <small style="opacity:.65">GROXYN ORDER</small>
          <h2 style="margin:5px 0 0">Form Request Song</h2>
        </div>

        <button type="button" id="closeRequestForm"
          style="font-size:23px;background:none;border:0;color:inherit;cursor:pointer">
          ✕
        </button>
      </div>

      <form id="requestForm">
        <label style="display:block;margin-bottom:14px">
          <span style="display:block;margin-bottom:7px">Nama Pembeli / Pemesan *</span>
          <input name="buyer" required maxlength="100"
            placeholder="Masukkan nama kamu..."
            style="width:100%;box-sizing:border-box;padding:12px;border-radius:9px;border:1px solid #777;background:transparent;color:inherit">
        </label>

        <label style="display:block;margin-bottom:14px">
          <span style="display:block;margin-bottom:7px">Judul lagu yang ingin dibuat *</span>
          <input name="song" required maxlength="150"
            placeholder="Masukkan judul lagu..."
            style="width:100%;box-sizing:border-box;padding:12px;border-radius:9px;border:1px solid #777;background:transparent;color:inherit">
        </label>

        <label style="display:block;margin-bottom:14px">
          <span style="display:block;margin-bottom:7px">Link lagu *</span>
          <input name="link" type="url" required maxlength="1000"
            placeholder="https://..."
            style="width:100%;box-sizing:border-box;padding:12px;border-radius:9px;border:1px solid #777;background:transparent;color:inherit">
        </label>

        <label style="display:block;margin-bottom:20px">
          <span style="display:block;margin-bottom:7px">Genre *</span>
          <input name="genre" required maxlength="100"
            placeholder="Contoh: Pop, EDM, R&B..."
            style="width:100%;box-sizing:border-box;padding:12px;border-radius:9px;border:1px solid #777;background:transparent;color:inherit">
        </label>

        <button type="submit" class="btn primary"
          style="width:100%;padding:13px;cursor:pointer">
          SIMPAN FORM
        </button>
      </form>
    </div>
  `;

  modal.style.display = "none";
  document.body.appendChild(modal);

  $("closeRequestForm").onclick = closeForm;
  $("requestFormOverlay").onclick = closeForm;

  $("requestForm").onsubmit = event => {
    event.preventDefault();

    const form = event.currentTarget;

    const formData = {
      buyer: form.elements.buyer.value.trim(),
      song: form.elements.song.value.trim(),
      link: form.elements.link.value.trim(),
      genre: form.elements.genre.value.trim()
    };

    if (!editingProductId) return;

    const product = cart.find(
      item => String(item.id) === String(editingProductId)
    );

    if (!product) return;

    product.formData = formData;

    saveCart();
    closeForm();
    toast("Form pemesanan berhasil disimpan!");
  };
}

function openForm(productId) {
  const product = cart.find(
    item => String(item.id) === String(productId)
  );

  if (!product) return;

  editingProductId = product.id;
  createFormModal();

  const form = $("requestForm");
  form.reset();

  if (product.formData) {
    form.elements.buyer.value = product.formData.buyer || "";
    form.elements.song.value = product.formData.song || "";
    form.elements.link.value = product.formData.link || "";
    form.elements.genre.value = product.formData.genre || "";
  }

  $("requestFormModal").style.display = "block";
}

function closeForm() {
  const modal = $("requestFormModal");
  if (modal) modal.style.display = "none";

  editingProductId = null;
}

// ===============================
// CHECKOUT WHATSAPP KERANJANG
// ===============================

function checkoutWhatsApp() {
  if (!cart.length) {
    toast("Keranjang masih kosong!");
    return;
  }

  const incomplete = cart.find(product =>
    product.category === "Request" &&
    (
      !product.formData ||
      !product.formData.buyer ||
      !product.formData.song ||
      !product.formData.link ||
      !product.formData.genre
    )
  );

  if (incomplete) {
    toast(`Isi form terlebih dahulu: ${incomplete.name}`);
    openForm(incomplete.id);
    return;
  }

  const productList = cart.map((product, index) => {
    let detail = `${index + 1}. ${product.name}`;

    if (product.category === "Request" && product.formData) {
      detail +=
`
   Nama Pemesan: ${product.formData.buyer}
   Judul Lagu: ${product.formData.song}
   Link Lagu: ${product.formData.link}
   Genre: ${product.formData.genre}`;
    }

    return detail;
  }).join("\n\n");

  const message =
`Halo GROXYN! Saya ingin melakukan pemesanan.

DAFTAR PESANAN:
${productList}

Total: ${cart.length} Produk

Mohon informasi pembayaran dan proses selanjutnya.
Terima kasih!`;

  const url =
    `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;

  window.open(url, "_blank", "noopener,noreferrer");
}

// ===============================
// RENDER KERANJANG
// ===============================

function renderCart() {
  $("cartItems").innerHTML = cart.length
    ? cart.map(product => `
        <div class="cart-row">
          <div>
            <b>${esc(product.name)}</b>
            <small>${esc(product.size || "Digital download")}</small>
          </div>

          <div style="
            display:flex;
            gap:6px;
            align-items:center;
            flex-wrap:wrap;
          ">
            ${
              product.category === "Request"
                ? `<button class="btn primary"
                    data-form="${esc(product.id)}"
                    style="padding:7px 10px;font-size:12px">
                    ${product.formData ? "EDIT FORM" : "ISI FORM"}
                  </button>`
                : ""
            }

            <button class="icon-btn" data-remove="${esc(product.id)}">
              Hapus
            </button>
          </div>
        </div>
      `).join("")
    : '<p class="muted">Belum ada produk di keranjang.</p>';

  $("cartItems").querySelectorAll("[data-remove]").forEach(button => {
    button.onclick = () => {
      cart = cart.filter(
        item => String(item.id) !== button.dataset.remove
      );
      saveCart();
    };
  });

  $("cartItems").querySelectorAll("[data-form]").forEach(button => {
    button.onclick = () => openForm(button.dataset.form);
  });

  let checkoutButton = $("checkoutWhatsApp");

  if (!checkoutButton) {
    checkoutButton = document.createElement("button");
    checkoutButton.id = "checkoutWhatsApp";
    checkoutButton.className = "btn primary";
    checkoutButton.textContent = "CHECKOUT VIA WHATSAPP";
    checkoutButton.style.width = "100%";
    checkoutButton.style.marginTop = "14px";

    $("cartItems").insertAdjacentElement("afterend", checkoutButton);
  }

  checkoutButton.disabled = cart.length === 0;
  checkoutButton.style.opacity = cart.length ? "1" : "0.5";
  checkoutButton.style.cursor = cart.length ? "pointer" : "not-allowed";
  checkoutButton.onclick = checkoutWhatsApp;
}

// ===============================
// RENDER PRODUK
// ===============================

function render() {
  const query = $("search").value.toLowerCase().trim();

  const visible = products.filter(product => {
    const categoryMatch =
      activeCategory === "Semua" ||
      product.category === activeCategory;

    const searchMatch =
      `${product.name} ${product.description || ""}`
        .toLowerCase()
        .includes(query);

    return categoryMatch && searchMatch;
  });

  $("productCount").textContent = `${products.length} Produk`;

  const categories = [
    ...new Set(products.map(product => product.category).filter(Boolean))
  ];

  const groups = activeCategory === "Semua"
    ? categories
    : [activeCategory];

  $("productSections").innerHTML = groups.map(category => {
    const items = visible.filter(
      product => product.category === category
    );

    if (!items.length) return "";

    const heading =
      category === "Plugins" ? "Plugins — VST" :
      category === "Tools" ? "Platform Aplikasi" :
      category === "Samples" ? "WAV Samples" :
      `${category} Downloads`;

    return `
      <section class="category-section">
        <div class="section-head">
          <h2>${esc(heading)}</h2>
          <span>${items.length} ${esc(category)}</span>
        </div>

        <div class="product-grid">
          ${items.map(product => {
            const isSong = product.category === "Buy Song";
            const hasPreview = isSong && !!product.preview_audio_url;
            const price = Number(product.price);

            return `
              <article class="product-card" data-cat="${esc(product.category)}">

                <div class="cover">
                  ${
                    product.image_url
                      ? `<img
                          src="${esc(product.image_url)}"
                          alt="${esc(product.name)}"
                          loading="lazy"
                          onerror="this.remove()"
                        >`
                      : '<span class="cover-placeholder">GROXYN</span>'
                  }

                  <span class="tag">${esc(product.category)}</span>
                </div>

                <h3 title="${esc(product.name)}">
                  ${esc(product.name)}
                </h3>

                <p class="desc">
                  ${esc(product.size || product.description || "Direct Link Only")}
                </p>

                ${
                  isSong
                    ? `
                      <div style="
                        margin:12px 0;
                        font-size:17px;
                        font-weight:800;
                      ">
                        ${
                          Number.isFinite(price) && price >= 0
                            ? `Rp ${price.toLocaleString("id-ID")}`
                            : "Hubungi admin"
                        }
                      </div>

                      ${
                        hasPreview
                          ? `<button
                              class="btn"
                              type="button"
                              data-preview="${esc(product.id)}"
                              style="width:100%;margin-bottom:9px"
                            >▶ DENGAR PREVIEW</button>`
                          : `<p class="muted" style="font-size:12px;margin:8px 0">Preview belum tersedia.</p>`
                      }

                      <button
                        class="btn primary"
                        type="button"
                        data-buy="${esc(product.id)}"
                        style="width:100%"
                      >
                        BELI VIA WHATSAPP
                      </button>
                    `
                    : `
                      <div class="product-actions">
                        <button class="btn primary" data-add="${esc(product.id)}">
                          ＋ KERANJANG
                        </button>

                        <a
                          class="btn"
                          href="${esc(product.download_url)}"
                          target="_blank"
                          rel="noopener"
                        >
                          ↗ Soundcloud Preview
                        </a>
                      </div>
                    `
                }

              </article>
            `;
          }).join("")}
        </div>
      </section>
    `;
  }).join("") ||
    '<div class="empty">Produk belum tersedia untuk kategori/pencarian ini.</div>';

  document.querySelectorAll("[data-add]").forEach(button => {
    button.onclick = () => {
      const product = products.find(
        item => String(item.id) === button.dataset.add
      );
      addCart(product);
    };
  });

  document.querySelectorAll("[data-buy]").forEach(button => {
    button.onclick = () => buySong(button.dataset.buy);
  });

  document.querySelectorAll("[data-preview]").forEach(button => {
    button.onclick = () => playPreview(button.dataset.preview);
  });
}

// ===============================
// LOAD DATABASE
// ===============================

async function load() {
  if (!db) {
    $("productSections").innerHTML =
      '<div class="empty">Website belum tersambung ke database. Periksa config.js.</div>';
    return;
  }

  $("productSections").innerHTML =
    '<div class="loading">Mengambil produk...</div>';

  const { data, error } = await db
    .from("products")
    .select("*")
    .eq("is_active", true)
    .order("created_at", { ascending: false });

  if (error) {
    $("productSections").innerHTML =
      `<div class="empty">Gagal memuat produk: ${esc(error.message)}</div>`;
    return;
  }

  products = data || [];

  cart.forEach(item => {
    const current = products.find(
      product => String(product.id) === String(item.id)
    );

    if (current) {
      item.category = current.category || item.category || "";
    }
  });

  saveCart();
  render();
}

// ===============================
// EVENT LISTENERS
// ===============================

$("search").addEventListener("input", render);

$("filters").querySelectorAll("button").forEach(button => {
  button.onclick = () => {
    stopActiveAudio();

    activeCategory = button.dataset.cat;

    $("filters").querySelectorAll("button").forEach(filter => {
      filter.classList.toggle("active", filter === button);
    });

    render();
  };
});

$("openCart").onclick = () => {
  $("cartPanel").hidden = false;
};

$("closeCart").onclick = () => {
  $("cartPanel").hidden = true;
};

$("clearCart").onclick = () => {
  cart = [];
  saveCart();
  toast("Keranjang dikosongkan");
};

$("year").textContent = new Date().getFullYear();

createFormModal();
saveCart();
trackVisitor();
load();
