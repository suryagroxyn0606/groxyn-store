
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

let products = [];
let activeCategory = "Semua";

const $ = id => document.getElementById(id);
const cartKey = "groxyn-cart-v1";
const whatsappNumber = "6285954622878";

let cart = [];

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

function esc(value = "") {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[char]));
}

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
      category: product.category || ""
    });

    saveCart();
    toast("Produk ditambahkan ke keranjang");
  } else {
    toast("Produk sudah ada di keranjang");
  }
}

function checkoutWhatsApp() {
  if (!cart.length) {
    toast("Keranjang masih kosong!");
    return;
  }

  const productList = cart.map((product, index) => {
    return `${index + 1}. ${product.name}` +
      (product.category ? ` (${product.category})` : "");
  }).join("\n");

  const message =
`Halo GROXYN! Saya ingin melakukan pemesanan.

Daftar produk:
${productList}

Total: ${cart.length} Produk

Mohon informasi pembayaran dan proses selanjutnya. Terima kasih!`;

  const url =
    `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;

  window.open(url, "_blank", "noopener,noreferrer");
}

function renderCart() {
  $("cartItems").innerHTML = cart.length
    ? cart.map(product => `
        <div class="cart-row">
          <div>
            <b>${esc(product.name)}</b>
            <small>${esc(product.size || "Digital download")}</small>
          </div>
          <button class="icon-btn" data-remove="${esc(product.id)}">
            Hapus
          </button>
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

  // Tombol checkout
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
          ${items.map(product => `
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
                  ↗ LINK
                </a>
              </div>

            </article>
          `).join("")}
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
}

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
  render();
}

$("search").addEventListener("input", render);

$("filters").querySelectorAll("button").forEach(button => {
  button.onclick = () => {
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

saveCart();
load();
