
const cfg = window.GROXYN_CONFIG || {};

const ready =
  cfg.SUPABASE_URL?.startsWith("https://") &&
  cfg.SUPABASE_ANON_KEY &&
  !cfg.SUPABASE_ANON_KEY.startsWith("PASTE_");

const db = ready
  ? window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY)
  : null;

const functionBase = ready
  ? `${cfg.SUPABASE_URL.replace(/\/+$/, "")}/functions/v1`
  : "";

let products = [];
let activeCategory = "Semua";
let activeAudio = null;
let editingProductId = null;
let cart = [];
let paymentBusy = false;

const $ = id => document.getElementById(id);
const cartKey = "groxyn-cart-v1";
const languageKey = "groxyn-language";
const paymentOrderKey = "groxyn-pending-payment";
const whatsappNumber = "6285954622878";

const translations = {
  id: {
    visitors: "Pengunjung", totalProducts: "Total Produk", products: "Produk",
    cart: "Keranjang", all: "Semua", search: "Cari produk...",
    loading: "Memuat produk...", loadingDB: "Mengambil produk...",
    official: "TOKO RESMI", free: "✦ Welcome",
    intro: "Selamat datang di Surya Groxyn Music.",
    introDesc: "Apakah kamu seorang DJ? Beli atau request lagu untuk kebutuhanmu!\nApakah kamu seorang produser?\nBeli sample pack, file FLP, dan lainnya untuk meningkatkan kualitas musikmu!",
    cartSelection: "PILIHAN KAMU", clearCart: "Kosongkan Keranjang",
    emptyCart: "Belum ada produk di keranjang.",
    emptyProducts: "Produk belum tersedia untuk kategori atau pencarian ini.",
    add: "＋ KERANJANG", added: "Produk ditambahkan ke keranjang",
    already: "Produk sudah ada di keranjang", remove: "Hapus",
    editForm: "EDIT FORM", fillForm: "ISI FORM", saveForm: "SIMPAN FORM",
    formTitle: "Form Request Song", buyer: "Nama Pembeli / Pemesan",
    song: "Judul lagu yang ingin dibuat", link: "Link lagu", genre: "Genre",
    buyerPlaceholder: "Masukkan nama kamu...", songPlaceholder: "Masukkan judul lagu...",
    genrePlaceholder: "Contoh: Pop, EDM, R&B...", order: "PESANAN GROXYN",
    formSaved: "Form pemesanan berhasil disimpan!", formRequired: "Isi form terlebih dahulu",
    cartEmpty: "Keranjang masih kosong!", cartCleared: "Keranjang dikosongkan",
    checkout: "CHECKOUT VIA WHATSAPP", buy: "BELI SEKARANG",
    preview: "▶ DENGAR PREVIEW", pause: "Ⅱ PAUSE PREVIEW",
    noPreview: "Preview belum tersedia.", noAudio: "Preview audio belum tersedia.",
    audioError: "Audio gagal diputar. Periksa file preview.",
    audioBlocked: "Audio tidak dapat diputar.", noPrice: "Harga produk belum tersedia.",
    contact: "Hubungi admin", directOnly: "Hanya link langsung",
    digital: "Download digital", footer: "Tempat terbaik untuk membeli kebutuhan lagu Anda.",
    dbError: "Website belum terhubung ke database. Periksa config.js.",
    loadError: "Gagal memuat produk", download: "Download",
    request: "Request", buySong: "Beli Lagu", samples: "Samples",
    flp: "FLP", anyGenre: "Album", soundcloud: "↗ Soundcloud Preview",
    whatsappIntro: "Halo GROXYN! Saya tertarik membeli produk berikut.",
    whatsappCategory: "Kategori", whatsappPrice: "Harga",
    whatsappPay: "Mohon informasi pembayaran dan proses pembelian selanjutnya.",
    whatsappOrder: "Halo GROXYN! Saya ingin melakukan pemesanan.",
    orderList: "DAFTAR PESANAN", orderTotal: "Total",
    buyerName: "Nama Pemesan", songTitle: "Judul Lagu",
    songLink: "Link Lagu", orderGenre: "Genre", thanks: "Terima kasih!",
    checkoutEnd: "Mohon informasi pembayaran dan proses selanjutnya.",
    paymentTitle: "Status Pembayaran GROXYN",
    paymentChecking: "Sedang memverifikasi pembayaran...",
    paymentSuccess: "Pembayaran berhasil!",
    paymentPending: "Pembayaran belum terkonfirmasi.",
    paymentFailed: "Pembayaran belum berhasil.",
    paymentError: "Gagal memeriksa pembayaran. Coba lagi.",
    paymentRetry: "PERIKSA LAGI",
    paymentClose: "TUTUP",
    paymentDownload: "DOWNLOAD PRODUK",
    paymentWait: "Jika kamu sudah membayar, tunggu sebentar lalu periksa kembali.",
    paymentEmpty: "Informasi download belum tersedia."
  },

  en: {
    visitors: "Visitors", totalProducts: "Total Products", products: "Products",
    cart: "Cart", all: "All", search: "Search products...",
    loading: "Loading products...", loadingDB: "Fetching products...",
    official: "OFFICIAL STORE", free: "✦ Welcome",
    intro: "Welcome to Surya Groxyn Music.",
    introDesc: "Are you a DJ? Buy or request tracks for your gear!\nAre you a producer?\nBuy sample packs, FLP files, and more to take your tracks to the next level!",
    cartSelection: "YOUR SELECTION", clearCart: "Clear Cart",
    emptyCart: "Your cart is empty.",
    emptyProducts: "No products found in this category or search.",
    add: "＋ ADD TO CART", added: "Product added to cart",
    already: "Product is already in your cart", remove: "Remove",
    editForm: "EDIT FORM", fillForm: "FILL FORM", saveForm: "SAVE FORM",
    formTitle: "Request Song Form", buyer: "Buyer Name",
    song: "Requested Song Title", link: "Song Link", genre: "Genre",
    buyerPlaceholder: "Enter your name...", songPlaceholder: "Enter song title...",
    genrePlaceholder: "Example: Pop, EDM, R&B...", order: "GROXYN ORDER",
    formSaved: "Order form saved successfully!", formRequired: "Please complete the form first",
    cartEmpty: "Your cart is empty!", cartCleared: "Cart cleared",
    checkout: "CHECKOUT VIA WHATSAPP", buy: "BUY NOW",
    preview: "▶ LISTEN TO PREVIEW", pause: "Ⅱ PAUSE PREVIEW",
    noPreview: "Preview not available.", noAudio: "Audio preview is not available.",
    audioError: "Unable to play audio. Check the preview file.",
    audioBlocked: "Audio playback failed.", noPrice: "Product price is not available.",
    contact: "Contact admin", directOnly: "Direct link only",
    digital: "Digital download", footer: "The best place to buy your music essentials.",
    dbError: "Website is not connected to the database. Check config.js.",
    loadError: "Failed to load products", download: "Downloads",
    request: "Request", buySong: "Buy Song", samples: "Samples",
    flp: "FLP", anyGenre: "Album", soundcloud: "↗ Soundcloud Preview",
    whatsappIntro: "Hello GROXYN! I am interested in buying this product.",
    whatsappCategory: "Category", whatsappPrice: "Price",
    whatsappPay: "Please provide payment information and the next steps.",
    whatsappOrder: "Hello GROXYN! I would like to place an order.",
    orderList: "ORDER LIST", orderTotal: "Total",
    buyerName: "Buyer Name", songTitle: "Song Title",
    songLink: "Song Link", orderGenre: "Genre", thanks: "Thank you!",
    checkoutEnd: "Please provide payment information and the next steps.",
    paymentTitle: "GROXYN Payment Status",
    paymentChecking: "Verifying your payment...",
    paymentSuccess: "Payment successful!",
    paymentPending: "Payment has not been confirmed yet.",
    paymentFailed: "Payment was not successful.",
    paymentError: "Unable to check payment. Please try again.",
    paymentRetry: "CHECK AGAIN",
    paymentClose: "CLOSE",
    paymentDownload: "DOWNLOAD PRODUCT",
    paymentWait: "If you have paid, wait a moment and check again.",
    paymentEmpty: "Download information is unavailable."
  },

  ja: {
    visitors: "訪問者", totalProducts: "商品数", products: "商品",
    cart: "カート", all: "すべて", search: "商品を検索...",
    loading: "商品を読み込み中...", loadingDB: "商品を取得中...",
    official: "公式ストア", free: "✦ Welcome",
    intro: "Surya Groxyn Musicへようこそ。",
    introDesc: "DJですか？あなたの機材用のトラックを購入またはリクエスト！\nプロデューサーですか？\nサンプルパックやFLPファイルなどを購入して、音楽をさらにレベルアップしましょう！",
    cartSelection: "選択した商品", clearCart: "カートを空にする",
    emptyCart: "カートは空です。", emptyProducts: "商品が見つかりません。",
    add: "＋ カートに追加", added: "カートに追加しました",
    already: "すでにカートにあります", remove: "削除",
    editForm: "フォームを編集", fillForm: "フォームを入力", saveForm: "フォームを保存",
    formTitle: "楽曲リクエストフォーム", buyer: "購入者名",
    song: "希望する曲名", link: "楽曲リンク", genre: "ジャンル",
    buyerPlaceholder: "名前を入力...", songPlaceholder: "曲名を入力...",
    genrePlaceholder: "例：Pop、EDM、R&B...", order: "GROXYN 注文",
    formSaved: "注文フォームを保存しました！", formRequired: "先にフォームを入力してください",
    cartEmpty: "カートは空です！", cartCleared: "カートを空にしました",
    checkout: "WhatsAppで注文", buy: "今すぐ購入",
    preview: "▶ プレビューを聴く", pause: "Ⅱ 一時停止",
    noPreview: "プレビューはありません。", noAudio: "音声プレビューはありません。",
    audioError: "音声を再生できません。ファイルを確認してください。",
    audioBlocked: "音声を再生できません。", noPrice: "価格が設定されていません。",
    contact: "管理者にお問い合わせ", directOnly: "直接リンクのみ",
    digital: "デジタルダウンロード", footer: "音楽に必要なものを購入するのに最適な場所。",
    dbError: "データベースに接続できません。config.jsを確認してください。",
    loadError: "商品の読み込みに失敗しました", download: "ダウンロード",
    request: "リクエスト", buySong: "楽曲購入", samples: "サンプル",
    flp: "FLP", anyGenre: "アルバム", soundcloud: "↗ Soundcloud プレビュー",
    whatsappIntro: "こんにちは GROXYN！この商品を購入したいです。",
    whatsappCategory: "カテゴリー", whatsappPrice: "価格",
    whatsappPay: "支払い方法と購入手順を教えてください。",
    whatsappOrder: "こんにちは GROXYN！注文をお願いします。",
    orderList: "注文リスト", orderTotal: "合計",
    buyerName: "注文者名", songTitle: "曲名", songLink: "曲のリンク",
    orderGenre: "ジャンル", thanks: "ありがとうございます！",
    checkoutEnd: "支払い方法と次の手順を教えてください。",
    paymentTitle: "GROXYN 支払い状況",
    paymentChecking: "支払いを確認しています...",
    paymentSuccess: "支払いが完了しました！",
    paymentPending: "支払いはまだ確認されていません。",
    paymentFailed: "支払いは完了していません。",
    paymentError: "支払いを確認できません。もう一度お試しください。",
    paymentRetry: "もう一度確認",
    paymentClose: "閉じる",
    paymentDownload: "商品をダウンロード",
    paymentWait: "支払い済みの場合は、少し待ってから再確認してください。",
    paymentEmpty: "ダウンロード情報がありません。"
  },

  ko: {
    visitors: "방문자", totalProducts: "전체 상품", products: "개 상품",
    cart: "장바구니", all: "전체", search: "상품 검색...",
    loading: "상품 불러오는 중...", loadingDB: "상품을 가져오는 중...",
    official: "공식 스토어", free: "✦ Welcome",
    intro: "Surya Groxyn Music에 오신 것을 환영합니다.",
    introDesc: "DJ인가요? 장비에 사용할 트랙을 구매하거나 요청하세요!\n프로듀서인가요?\n샘플 팩, FLP 파일 등을 구매하여 음악을 한 단계 더 발전시키세요!",
    cartSelection: "선택한 상품", clearCart: "장바구니 비우기",
    emptyCart: "장바구니가 비어 있습니다.", emptyProducts: "상품을 찾을 수 없습니다.",
    add: "＋ 장바구니 담기", added: "장바구니에 상품을 추가했습니다",
    already: "이미 장바구니에 있습니다", remove: "삭제",
    editForm: "양식 수정", fillForm: "양식 작성", saveForm: "양식 저장",
    formTitle: "곡 요청 양식", buyer: "구매자 이름",
    song: "요청할 곡 제목", link: "곡 링크", genre: "장르",
    buyerPlaceholder: "이름을 입력하세요...", songPlaceholder: "곡 제목을 입력하세요...",
    genrePlaceholder: "예: Pop, EDM, R&B...", order: "GROXYN 주문",
    formSaved: "주문 양식이 저장되었습니다!", formRequired: "먼저 양식을 작성해주세요",
    cartEmpty: "장바구니가 비어 있습니다!", cartCleared: "장바구니를 비웠습니다",
    checkout: "WHATSAPP 결제", buy: "지금 구매",
    preview: "▶ 미리 듣기", pause: "Ⅱ 일시정지",
    noPreview: "미리 듣기가 없습니다.", noAudio: "오디오 미리 듣기가 없습니다.",
    audioError: "오디오를 재생할 수 없습니다. 파일을 확인하세요.",
    audioBlocked: "오디오 재생에 실패했습니다.", noPrice: "상품 가격이 없습니다.",
    contact: "관리자에게 문의", directOnly: "직접 링크만 제공",
    digital: "디지털 다운로드", footer: "음악에 필요한 모든 것을 구매할 수 있는 최고의 공간.",
    dbError: "데이터베이스에 연결되지 않았습니다. config.js를 확인하세요.",
    loadError: "상품을 불러오지 못했습니다", download: "다운로드",
    request: "요청", buySong: "곡 구매", samples: "샘플",
    flp: "FLP", anyGenre: "앨범", soundcloud: "↗ Soundcloud 미리 듣기",
    whatsappIntro: "안녕하세요 GROXYN! 이 상품을 구매하고 싶습니다.",
    whatsappCategory: "카테고리", whatsappPrice: "가격",
    whatsappPay: "결제 방법과 다음 구매 절차를 알려주세요.",
    whatsappOrder: "안녕하세요 GROXYN! 주문하고 싶습니다.",
    orderList: "주문 목록", orderTotal: "합계",
    buyerName: "주문자 이름", songTitle: "곡 제목", songLink: "곡 링크",
    orderGenre: "장르", thanks: "감사합니다!",
    checkoutEnd: "결제 방법과 다음 절차를 알려주세요.",
    paymentTitle: "GROXYN 결제 상태",
    paymentChecking: "결제를 확인하고 있습니다...",
    paymentSuccess: "결제가 완료되었습니다!",
    paymentPending: "결제가 아직 확인되지 않았습니다.",
    paymentFailed: "결제가 완료되지 않았습니다.",
    paymentError: "결제를 확인할 수 없습니다. 다시 시도하세요.",
    paymentRetry: "다시 확인",
    paymentClose: "닫기",
    paymentDownload: "상품 다운로드",
    paymentWait: "결제했다면 잠시 기다린 후 다시 확인하세요.",
    paymentEmpty: "다운로드 정보를 사용할 수 없습니다."
  },

  zh: {
    visitors: "访客", totalProducts: "商品总数", products: "件商品",
    cart: "购物车", all: "全部", search: "搜索商品...",
    loading: "正在加载商品...", loadingDB: "正在获取商品...",
    official: "官方商店", free: "✦ Welcome",
    intro: "欢迎来到 Surya Groxyn Music。",
    introDesc: "你是 DJ 吗？购买或请求适合你设备的音乐！\n你是音乐制作人吗？\n购买采样包、FLP 文件等，让你的音乐更上一层楼！",
    cartSelection: "你的选择", clearCart: "清空购物车",
    emptyCart: "购物车是空的。", emptyProducts: "没有找到商品。",
    add: "＋ 加入购物车", added: "商品已加入购物车",
    already: "商品已在购物车中", remove: "删除",
    editForm: "编辑表单", fillForm: "填写表单", saveForm: "保存表单",
    formTitle: "歌曲请求表单", buyer: "买家姓名",
    song: "请求歌曲名称", link: "歌曲链接", genre: "音乐类型",
    buyerPlaceholder: "输入你的名字...", songPlaceholder: "输入歌曲名称...",
    genrePlaceholder: "例如：Pop、EDM、R&B...", order: "GROXYN 订单",
    formSaved: "订单表单保存成功！", formRequired: "请先填写表单",
    cartEmpty: "购物车是空的！", cartCleared: "购物车已清空",
    checkout: "通过 WHATSAPP 结账", buy: "立即购买",
    preview: "▶ 收听试听", pause: "Ⅱ 暂停试听",
    noPreview: "暂无试听。", noAudio: "暂无音频试听。",
    audioError: "无法播放音频，请检查试听文件。",
    audioBlocked: "音频无法播放。", noPrice: "商品价格尚未设置。",
    contact: "联系管理员", directOnly: "仅提供直接链接",
    digital: "数字下载", footer: "购买音乐所需资源的最佳平台。",
    dbError: "网站尚未连接数据库，请检查 config.js。",
    loadError: "加载商品失败", download: "下载",
    request: "请求", buySong: "购买歌曲", samples: "采样",
    flp: "FLP", anyGenre: "专辑", soundcloud: "↗ Soundcloud 试听",
    whatsappIntro: "你好 GROXYN！我想购买以下商品。",
    whatsappCategory: "类别", whatsappPrice: "价格",
    whatsappPay: "请告知付款方式和后续购买流程。",
    whatsappOrder: "你好 GROXYN！我想下订单。",
    orderList: "订单列表", orderTotal: "总计",
    buyerName: "订购人姓名", songTitle: "歌曲名称",
    songLink: "歌曲链接", orderGenre: "音乐类型", thanks: "谢谢！",
    checkoutEnd: "请告知付款方式和后续流程。",
    paymentTitle: "GROXYN 付款状态",
    paymentChecking: "正在验证付款...",
    paymentSuccess: "付款成功！",
    paymentPending: "付款尚未确认。",
    paymentFailed: "付款未成功。",
    paymentError: "无法检查付款，请重试。",
    paymentRetry: "再次检查",
    paymentClose: "关闭",
    paymentDownload: "下载商品",
    paymentWait: "如果已经付款，请稍等片刻再检查。",
    paymentEmpty: "暂无下载信息。"
  },

  es: {
    visitors: "Visitantes", totalProducts: "Productos totales", products: "Productos",
    cart: "Carrito", all: "Todos", search: "Buscar productos...",
    loading: "Cargando productos...", loadingDB: "Obteniendo productos...",
    official: "TIENDA OFICIAL", free: "✦ Welcome",
    intro: "Bienvenido a Surya Groxyn Music.",
    introDesc: "¿Eres DJ? ¡Compra o solicita pistas para tu equipo!\n¿Eres productor?\n¡Compra paquetes de samples, archivos FLP y más para llevar tu música al siguiente nivel!",
    cartSelection: "TU SELECCIÓN", clearCart: "Vaciar carrito",
    emptyCart: "Tu carrito está vacío.",
    emptyProducts: "No se encontraron productos.",
    add: "＋ AÑADIR AL CARRITO", added: "Producto añadido al carrito",
    already: "El producto ya está en tu carrito", remove: "Eliminar",
    editForm: "EDITAR FORMULARIO", fillForm: "LLENAR FORMULARIO",
    saveForm: "GUARDAR FORMULARIO", formTitle: "Formulario de solicitud de canción",
    buyer: "Nombre del comprador", song: "Título de la canción solicitada",
    link: "Enlace de la canción", genre: "Género",
    buyerPlaceholder: "Introduce tu nombre...", songPlaceholder: "Introduce el título...",
    genrePlaceholder: "Ejemplo: Pop, EDM, R&B...", order: "PEDIDO GROXYN",
    formSaved: "¡Formulario guardado correctamente!", formRequired: "Completa primero el formulario",
    cartEmpty: "¡Tu carrito está vacío!", cartCleared: "Carrito vaciado",
    checkout: "PAGAR POR WHATSAPP", buy: "COMPRAR AHORA",
    preview: "▶ ESCUCHAR VISTA PREVIA", pause: "Ⅱ PAUSAR VISTA PREVIA",
    noPreview: "Vista previa no disponible.", noAudio: "No hay vista previa de audio.",
    audioError: "No se pudo reproducir el audio. Revisa el archivo.",
    audioBlocked: "No se pudo reproducir el audio.",
    noPrice: "El precio del producto no está disponible.",
    contact: "Contactar al administrador", directOnly: "Solo enlace directo",
    digital: "Descarga digital", footer: "El mejor lugar para comprar todo lo que necesitas para tu música.",
    dbError: "El sitio no está conectado a la base de datos. Revisa config.js.",
    loadError: "Error al cargar productos", download: "Descargas",
    request: "Solicitud", buySong: "Comprar canción", samples: "Samples",
    flp: "FLP", anyGenre: "Álbum", soundcloud: "↗ Vista previa de Soundcloud",
    whatsappIntro: "¡Hola GROXYN! Me interesa comprar este producto.",
    whatsappCategory: "Categoría", whatsappPrice: "Precio",
    whatsappPay: "Por favor, indícame cómo realizar el pago y los siguientes pasos.",
    whatsappOrder: "¡Hola GROXYN! Me gustaría realizar un pedido.",
    orderList: "LISTA DE PEDIDOS", orderTotal: "Total",
    buyerName: "Nombre del comprador", songTitle: "Título de la canción",
    songLink: "Enlace de la canción", orderGenre: "Género",
    thanks: "¡Gracias!",
    checkoutEnd: "Por favor, indícame cómo realizar el pago y los siguientes pasos.",
    paymentTitle: "Estado del pago GROXYN",
    paymentChecking: "Verificando tu pago...",
    paymentSuccess: "¡Pago realizado correctamente!",
    paymentPending: "El pago aún no está confirmado.",
    paymentFailed: "El pago no se ha completado.",
    paymentError: "No se pudo comprobar el pago. Inténtalo de nuevo.",
    paymentRetry: "COMPROBAR DE NUEVO",
    paymentClose: "CERRAR",
    paymentDownload: "DESCARGAR PRODUCTO",
    paymentWait: "Si ya pagaste, espera un momento y vuelve a comprobarlo.",
    paymentEmpty: "La información de descarga no está disponible."
  }
};

// Pastikan tulisan Welcome sama di semua bahasa.
Object.values(translations).forEach(language => {
  language.free = "✦ Welcome";
});

function detectLanguage() {
  const saved = localStorage.getItem(languageKey);

  if (saved && translations[saved]) return saved;

  const browserLanguage = (
    navigator.languages?.[0] ||
    navigator.language ||
    "en"
  ).toLowerCase();

  if (browserLanguage.startsWith("id")) return "id";
  if (browserLanguage.startsWith("ja")) return "ja";
  if (browserLanguage.startsWith("ko")) return "ko";
  if (browserLanguage.startsWith("zh")) return "zh";
  if (browserLanguage.startsWith("es")) return "es";

  return "en";
}

let currentLanguage = detectLanguage();

function t(key) {
  return translations[currentLanguage]?.[key] ||
    translations.en[key] ||
    key;
}

function categoryName(category) {
  const map = {
    "Semua": "all",
    "FLP": "flp",
    "Request": "request",
    "Buy Song": "buySong",
    "Any Genre": "anyGenre",
    "Samples": "samples"
  };

  const key = map[category];
  return key ? t(key) : category;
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
// LANGUAGE SYSTEM
// ===============================

function applyLanguage() {
  document.documentElement.lang = currentLanguage;

  if ($("languageSelect")) {
    $("languageSelect").value = currentLanguage;
  }

  const textMap = {
    visitorLabel: "visitors",
    productLabel: "totalProducts",
    cartLabel: "cart",
    introEyebrow: "official",
    freeDownloads: "free",
    cartEyebrow: "cartSelection",
    cartTitle: "cart",
    clearCart: "clearCart",
    footerDescription: "footer"
  };

  Object.entries(textMap).forEach(([id, key]) => {
    if ($(id)) $(id).textContent = t(key);
  });

  if ($("introTitle")) {
    $("introTitle").innerHTML = esc(t("intro"));
  }

  if ($("introDescription")) {
    $("introDescription").textContent = t("introDesc");
    $("introDescription").style.whiteSpace = "pre-line";
  }

  if ($("search")) {
    $("search").placeholder = t("search");
  }

  if ($("filters")) {
    $("filters").querySelectorAll("button").forEach(button => {
      button.textContent = categoryName(button.dataset.cat);
    });
  }

  if ($("productSections")) {
    render();
  }

  if ($("loadingText")) {
    $("loadingText").textContent = t("loading");
  }

  if ($("requestFormModal")) {
    updateFormLanguage();
  }

  saveCart();
}

function changeLanguage(language) {
  if (!translations[language]) return;

  currentLanguage = language;
  localStorage.setItem(languageKey, language);

  applyLanguage();
  toast("Language: " + language.toUpperCase());
}

// ===============================
// TOAST
// ===============================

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
      Number(data).toLocaleString(currentLanguage);

  } catch (error) {
    console.error("Visitor counter error:", error);
  }
}

// ===============================
// CART
// ===============================

function saveCart() {
  localStorage.setItem(cartKey, JSON.stringify(cart));

  if ($("cartCount")) {
    $("cartCount").textContent = cart.length;
  }

  if ($("cartSummary")) {
    $("cartSummary").textContent =
      `${cart.length} ${t("products")}`;
  }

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
    toast(t("added"));
  } else {
    toast(t("already"));
  }
}

// ===============================
// MIDTRANS PAYMENT
// ===============================

async function startPayment(productId) {
  if (paymentBusy) return;

  const product = products.find(
    item => String(item.id) === String(productId)
  );

  if (!product) return;

  if (!["Buy Song", "Any Genre"].includes(product.category)) {
    toast(t("noPrice"));
    return;
  }

  if (!ready || !functionBase) {
    toast(t("dbError"));
    return;
  }

  const price = Number(product.price);

  if (
    product.price === null ||
    product.price === "" ||
    !Number.isSafeInteger(price) ||
    price <= 0
  ) {
    toast(t("noPrice"));
    return;
  }

  paymentBusy = true;

  const button = document.querySelector(
    `[data-buy="${CSS.escape(String(productId))}"], [data-album-buy="${CSS.escape(String(productId))}"]`
  );

  if (button) {
    button.disabled = true;
    button.textContent = t("paymentChecking");
  }

  try {
    const response = await fetch(`${functionBase}/create-payment`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "apikey": cfg.SUPABASE_ANON_KEY
      },
      body: JSON.stringify({
        product_ids: [String(product.id)]
      })
    });

    const result = await response.json();

    if (!response.ok || !result.success || !result.redirect_url || !result.order_id) {
      throw new Error(result.error || "Unable to start payment.");
    }

    // Simpan Order ID sebelum berpindah ke halaman Midtrans.
    localStorage.setItem(paymentOrderKey, result.order_id);

    // Buka halaman pembayaran resmi Midtrans.
    window.location.assign(result.redirect_url);

  } catch (error) {
    console.error("Payment initialization error:", error);
    toast(error.message || t("paymentError"));

    if (button) {
      button.disabled = false;
      button.textContent = t("buy");
    }

    paymentBusy = false;
  }
}

// ===============================
// PAYMENT RESULT MODAL
// ===============================

function createPaymentModal() {
  if ($("groxynPaymentModal")) return;

  const modal = document.createElement("div");
  modal.id = "groxynPaymentModal";

  modal.style.cssText = `
    position:fixed;
    inset:0;
    z-index:10010;
    display:none;
    align-items:center;
    justify-content:center;
    padding:18px;
    background:rgba(0,0,0,.82);
    box-sizing:border-box;
  `;

  modal.innerHTML = `
    <div style="
      width:100%;
      max-width:460px;
      max-height:85vh;
      overflow-y:auto;
      box-sizing:border-box;
      padding:25px;
      border-radius:18px;
      background:var(--card,#171717);
      color:var(--text,#fff);
      border:1px solid rgba(255,255,255,.13);
      box-shadow:0 20px 70px rgba(0,0,0,.5);
    ">
      <div style="text-align:center">
        <div id="paymentStatusIcon" style="font-size:42px;margin-bottom:10px">⌛</div>
        <h2 id="paymentModalTitle" style="margin:0 0 12px"></h2>
        <p id="paymentModalMessage" style="line-height:1.6;opacity:.8"></p>
      </div>

      <div id="paymentDownloadList" style="margin-top:18px"></div>

      <button id="paymentRetryButton" class="btn primary"
        type="button"
        style="display:none;width:100%;margin-top:16px">
      </button>

      <button id="paymentCloseButton" class="btn"
        type="button"
        style="width:100%;margin-top:10px">
      </button>
    </div>
  `;

  document.body.appendChild(modal);

  $("paymentCloseButton").onclick = () => {
    modal.style.display = "none";
  };

  $("paymentRetryButton").onclick = async () => {
    const orderId = localStorage.getItem(paymentOrderKey);
    if (orderId) await verifyPayment(orderId);
  };
}

function showPaymentModal() {
  createPaymentModal();
  $("groxynPaymentModal").style.display = "flex";
}

function paymentModalState(type, message = "") {
  createPaymentModal();
  showPaymentModal();

  $("paymentDownloadList").innerHTML = "";
  $("paymentRetryButton").style.display = "none";
  $("paymentCloseButton").textContent = t("paymentClose");

  if (type === "checking") {
    $("paymentStatusIcon").textContent = "⌛";
    $("paymentModalTitle").textContent = t("paymentTitle");
    $("paymentModalMessage").textContent = t("paymentChecking");
  }

  if (type === "pending") {
    $("paymentStatusIcon").textContent = "⌛";
    $("paymentModalTitle").textContent = t("paymentPending");
    $("paymentModalMessage").textContent =
      message || t("paymentWait");

    $("paymentRetryButton").textContent = t("paymentRetry");
    $("paymentRetryButton").style.display = "block";
  }

  if (type === "failed") {
    $("paymentStatusIcon").textContent = "✕";
    $("paymentModalTitle").textContent = t("paymentFailed");
    $("paymentModalMessage").textContent =
      message || t("paymentFailed");
  }

  if (type === "error") {
    $("paymentStatusIcon").textContent = "⚠";
    $("paymentModalTitle").textContent = t("paymentTitle");
    $("paymentModalMessage").textContent =
      message || t("paymentError");

    $("paymentRetryButton").textContent = t("paymentRetry");
    $("paymentRetryButton").style.display = "block";
  }
}

async function verifyPayment(orderId) {
  if (!orderId || !ready || !functionBase) {
    paymentModalState("error", t("paymentError"));
    return;
  }

  paymentModalState("checking");

  try {
    const response = await fetch(`${functionBase}/check-payment`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "apikey": cfg.SUPABASE_ANON_KEY
      },
      body: JSON.stringify({
        order_id: orderId
      })
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
      throw new Error(result.error || t("paymentError"));
    }

    if (!result.paid) {
      if (["failed", "expired", "cancelled"].includes(result.status)) {
        localStorage.removeItem(paymentOrderKey);
        paymentModalState("failed", t("paymentFailed"));
      } else {
        paymentModalState("pending", t("paymentWait"));
      }

      return;
    }

    if (!Array.isArray(result.downloads) || !result.downloads.length) {
      paymentModalState("error", t("paymentEmpty"));
      return;
    }

    const validDownloads = result.downloads.filter(item =>
      item &&
      typeof item.name === "string" &&
      typeof item.download_url === "string" &&
      item.download_url.startsWith("https://")
    );

    if (!validDownloads.length) {
      paymentModalState("error", t("paymentEmpty"));
      return;
    }

    $("paymentStatusIcon").textContent = "✓";
    $("paymentModalTitle").textContent = t("paymentSuccess");
    $("paymentModalMessage").textContent = t("thanks");
    $("paymentRetryButton").style.display = "none";

    $("paymentDownloadList").innerHTML = validDownloads.map(item => `
      <div style="
        padding:13px;
        margin-top:10px;
        border:1px solid rgba(255,255,255,.15);
        border-radius:12px;
      ">
        <b style="display:block;margin-bottom:10px">
          ${esc(item.name)}
        </b>

        <a
          class="btn primary"
          href="${esc(item.download_url)}"
          target="_blank"
          rel="noopener noreferrer"
          style="
            display:block;
            text-align:center;
            text-decoration:none;
            box-sizing:border-box;
            width:100%;
          "
        >
          ${t("paymentDownload")}
        </a>
      </div>
    `).join("");

    // Pesanan sudah diverifikasi. Hapus ID lokal setelah link ditampilkan.
    localStorage.removeItem(paymentOrderKey);

  } catch (error) {
    console.error("Payment verification error:", error);
    paymentModalState("error", error.message || t("paymentError"));
  }
}

function handlePaymentReturn() {
  const params = new URLSearchParams(window.location.search);
  const paymentStatus = params.get("payment");
  const orderId = params.get("order_id");

  if (paymentStatus === "finish" && orderId) {
    localStorage.setItem(paymentOrderKey, orderId);

    // Bersihkan parameter URL setelah Order ID disimpan.
    window.history.replaceState(
      {},
      document.title,
      window.location.pathname + window.location.hash
    );
  }

  const savedOrderId = localStorage.getItem(paymentOrderKey);

  if (savedOrderId) {
    verifyPayment(savedOrderId);
  }
}

// ===============================
// AUDIO PLAYERS
// ===============================

function stopActiveAudio(exceptAlbum = null) {
  if (activeAudio) {
    activeAudio.pause();
    activeAudio.currentTime = 0;
    activeAudio = null;
  }

  document.querySelectorAll("[data-preview]").forEach(button => {
    button.dataset.playing = "false";
    button.textContent = t("preview");
  });

  document.querySelectorAll(".album-audio-player").forEach(audio => {
    if (audio !== exceptAlbum) {
      audio.pause();
      audio.currentTime = 0;
    }
  });
}

function playPreview(productId) {
  const product = products.find(
    item => String(item.id) === String(productId)
  );

  if (!product || !product.preview_audio_url) {
    toast(t("noAudio"));
    return;
  }

  const button = document.querySelector(
    `[data-preview="${CSS.escape(String(productId))}"]`
  );

  if (!button) return;

  if (activeAudio && button.dataset.playing === "true") {
    activeAudio.pause();
    button.dataset.playing = "false";
    button.textContent = t("preview");
    activeAudio = null;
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
  button.textContent = t("pause");

  audio.addEventListener("timeupdate", () => {
    if (audio.currentTime >= duration) {
      audio.pause();
      audio.currentTime = 0;
      button.dataset.playing = "false";
      button.textContent = t("preview");
      activeAudio = null;
    }
  });

  audio.addEventListener("ended", () => {
    button.dataset.playing = "false";
    button.textContent = t("preview");
    activeAudio = null;
  });

  audio.addEventListener("error", () => {
    button.dataset.playing = "false";
    button.textContent = t("preview");
    activeAudio = null;
    toast(t("audioError"));
  });

  audio.play().catch(() => {
    button.dataset.playing = "false";
    button.textContent = t("preview");
    activeAudio = null;
    toast(t("audioBlocked"));
  });
}

function setupAlbumPlayers() {
  document.querySelectorAll(".album-audio-player").forEach(audio => {
    audio.addEventListener("play", () => {
      stopActiveAudio(audio);

      document.querySelectorAll(".album-audio-player").forEach(other => {
        if (other !== audio) {
          other.pause();
          other.currentTime = 0;
        }
      });
    });

    audio.addEventListener("error", () => {
      toast(t("audioError"));
    });
  });
}

// ===============================
// REQUEST FORM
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
          <h2 id="requestFormTitle" style="margin:5px 0 0"></h2>
        </div>

        <button type="button" id="closeRequestForm"
          style="font-size:23px;background:none;border:0;color:inherit;cursor:pointer">
          ✕
        </button>
      </div>

      <form id="requestForm">
        <label style="display:block;margin-bottom:14px">
          <span id="buyerLabel" style="display:block;margin-bottom:7px"></span>
          <input name="buyer" required maxlength="100"
            style="width:100%;box-sizing:border-box;padding:12px;border-radius:9px;border:1px solid #777;background:transparent;color:inherit">
        </label>

        <label style="display:block;margin-bottom:14px">
          <span id="songLabel" style="display:block;margin-bottom:7px"></span>
          <input name="song" required maxlength="150"
            style="width:100%;box-sizing:border-box;padding:12px;border-radius:9px;border:1px solid #777;background:transparent;color:inherit">
        </label>

        <label style="display:block;margin-bottom:14px">
          <span id="linkLabel" style="display:block;margin-bottom:7px"></span>
          <input name="link" type="url" required maxlength="1000"
            placeholder="https://..."
            style="width:100%;box-sizing:border-box;padding:12px;border-radius:9px;border:1px solid #777;background:transparent;color:inherit">
        </label>

        <label style="display:block;margin-bottom:20px">
          <span id="genreLabel" style="display:block;margin-bottom:7px"></span>
          <input name="genre" required maxlength="100"
            style="width:100%;box-sizing:border-box;padding:12px;border-radius:9px;border:1px solid #777;background:transparent;color:inherit">
        </label>

        <button type="submit" id="saveRequestForm"
          class="btn primary"
          style="width:100%;padding:13px;cursor:pointer">
        </button>
      </form>
    </div>
  `;

  modal.style.display = "none";
  document.body.appendChild(modal);

  updateFormLanguage();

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
    toast(t("formSaved"));
  };
}

function updateFormLanguage() {
  if (!$("requestFormTitle")) return;

  $("requestFormTitle").textContent = t("formTitle");
  $("buyerLabel").textContent = t("buyer") + " *";
  $("songLabel").textContent = t("song") + " *";
  $("linkLabel").textContent = t("link") + " *";
  $("genreLabel").textContent = t("genre") + " *";

  $("saveRequestForm").textContent = t("saveForm");

  const form = $("requestForm");

  form.elements.buyer.placeholder = t("buyerPlaceholder");
  form.elements.song.placeholder = t("songPlaceholder");
  form.elements.genre.placeholder = t("genrePlaceholder");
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

  updateFormLanguage();

  $("requestFormModal").style.display = "block";
}

function closeForm() {
  const modal = $("requestFormModal");
  if (modal) modal.style.display = "none";

  editingProductId = null;
}

// ===============================
// WHATSAPP CART CHECKOUT
// ===============================

function checkoutWhatsApp() {
  if (!cart.length) {
    toast(t("cartEmpty"));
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
    toast(`${t("formRequired")}: ${incomplete.name}`);
    openForm(incomplete.id);
    return;
  }

  const productList = cart.map((product, index) => {
    let detail = `${index + 1}. ${product.name}`;

    if (product.category === "Request" && product.formData) {
      detail +=
`
   ${t("buyerName")}: ${product.formData.buyer}
   ${t("songTitle")}: ${product.formData.song}
   ${t("songLink")}: ${product.formData.link}
   ${t("orderGenre")}: ${product.formData.genre}`;
    }

    return detail;
  }).join("\n\n");

  const message =
`${t("whatsappOrder")}

${t("orderList")}:
${productList}

${t("orderTotal")}: ${cart.length} ${t("products")}

${t("checkoutEnd")}
${t("thanks")}`;

  const url =
    `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;

  window.open(url, "_blank", "noopener,noreferrer");
}

// ===============================
// RENDER CART
// ===============================

function renderCart() {
  if (!$("cartItems")) return;

  $("cartItems").innerHTML = cart.length
    ? cart.map(product => `
        <div class="cart-row">
          <div>
            <b>${esc(product.name)}</b>
            <small>${esc(product.size || t("digital"))}</small>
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
                    ${product.formData ? t("editForm") : t("fillForm")}
                  </button>`
                : ""
            }

            <button class="icon-btn" data-remove="${esc(product.id)}">
              ${t("remove")}
            </button>
          </div>
        </div>
      `).join("")
    : `<p class="muted">${t("emptyCart")}</p>`;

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
    checkoutButton.style.width = "100%";
    checkoutButton.style.marginTop = "14px";

    $("cartItems").insertAdjacentElement("afterend", checkoutButton);
  }

  checkoutButton.textContent = t("checkout");
  checkoutButton.disabled = cart.length === 0;
  checkoutButton.style.opacity = cart.length ? "1" : "0.5";
  checkoutButton.style.cursor = cart.length ? "pointer" : "not-allowed";
  checkoutButton.onclick = checkoutWhatsApp;
}

// ===============================
// RENDER PRODUCTS
// ===============================

function render() {
  if (!$("productSections") || !$("search")) return;

  stopActiveAudio();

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

  if ($("productCount")) {
    $("productCount").textContent =
      `${products.length} ${t("products")}`;
  }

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

    const heading = `${categoryName(category)} ${t("download")}`;

    return `
      <section class="category-section">
        <div class="section-head">
          <h2>${esc(heading)}</h2>
          <span>${items.length} ${esc(categoryName(category))}</span>
        </div>

        <div class="product-grid">
          ${items.map(product => {
            const isSong = product.category === "Buy Song";
            const isAlbum = product.category === "Any Genre";
            const hasPreview = isSong && !!product.preview_audio_url;
            const hasAlbumAudio = isAlbum && !!product.preview_audio_url;

            const price = Number(product.price);

            const hasPrice =
              product.price !== null &&
              product.price !== "" &&
              Number.isFinite(price) &&
              price > 0;

            const priceText = hasPrice
              ? `Rp ${price.toLocaleString("id-ID")}`
              : t("contact");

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

                  <span class="tag">${esc(categoryName(product.category))}</span>
                </div>

                <h3 title="${esc(product.name)}">
                  ${esc(product.name)}
                </h3>

                <p class="desc">
                  ${esc(product.size || product.description || t("directOnly"))}
                </p>

                ${
                  isSong
                    ? `
                      <div style="
                        margin:12px 0;
                        font-size:17px;
                        font-weight:800;
                      ">
                        ${priceText}
                      </div>

                      ${
                        hasPreview
                          ? `<button
                              class="btn"
                              type="button"
                              data-preview="${esc(product.id)}"
                              style="width:100%;margin-bottom:9px"
                            >${t("preview")}</button>`
                          : `<p class="muted" style="font-size:12px;margin:8px 0">${t("noPreview")}</p>`
                      }

                      <button
                        class="btn primary"
                        type="button"
                        data-buy="${esc(product.id)}"
                        style="width:100%"
                        ${hasPrice ? "" : "disabled"}
                      >
                        ${t("buy")}
                      </button>
                    `
                    : isAlbum
                      ? `
                        <div style="
                          margin:12px 0;
                          font-size:17px;
                          font-weight:800;
                        ">
                          ${priceText}
                        </div>

                        ${
                          hasAlbumAudio
                            ? `<audio
                                class="album-audio-player"
                                controls
                                preload="metadata"
                                src="${esc(product.preview_audio_url)}"
                                style="display:block;width:100%;max-width:100%;margin:14px 0"
                              ></audio>`
                            : `<p class="muted" style="font-size:12px;margin:10px 0">${t("noAudio")}</p>`
                        }

                        <button
                          class="btn primary"
                          type="button"
                          data-album-buy="${esc(product.id)}"
                          style="width:100%"
                          ${hasPrice ? "" : "disabled"}
                        >
                          ${t("buy")}
                        </button>
                      `
                      : `
                        <div class="product-actions">
                          <button class="btn primary" data-add="${esc(product.id)}">
                            ${t("add")}
                          </button>

                          <a
                            class="btn"
                            href="${esc(product.download_url)}"
                            target="_blank"
                            rel="noopener"
                          >
                            ${t("soundcloud")}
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
    `<div class="empty">${t("emptyProducts")}</div>`;

  document.querySelectorAll("[data-add]").forEach(button => {
    button.onclick = () => {
      const product = products.find(
        item => String(item.id) === button.dataset.add
      );
      addCart(product);
    };
  });

  document.querySelectorAll("[data-buy]").forEach(button => {
    button.onclick = () => startPayment(button.dataset.buy);
  });

  document.querySelectorAll("[data-album-buy]").forEach(button => {
    button.onclick = () => startPayment(button.dataset.albumBuy);
  });

  document.querySelectorAll("[data-preview]").forEach(button => {
    button.onclick = () => playPreview(button.dataset.preview);
  });

  setupAlbumPlayers();
}

// ===============================
// LOAD DATABASE
// ===============================

async function load() {
  if (!db) {
    $("productSections").innerHTML =
      `<div class="empty">${t("dbError")}</div>`;
    return;
  }

  $("productSections").innerHTML =
    `<div class="loading">${t("loadingDB")}</div>`;

  const { data, error } = await db
    .from("products")
    .select("*")
    .eq("is_active", true)
    .order("created_at", { ascending: false });

  if (error) {
    $("productSections").innerHTML =
      `<div class="empty">${t("loadError")}: ${esc(error.message)}</div>`;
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

$("languageSelect")?.addEventListener("change", event => {
  stopActiveAudio();
  changeLanguage(event.target.value);
});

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
  toast(t("cartCleared"));
};

if ($("year")) {
  $("year").textContent = new Date().getFullYear();
}

// ===============================
// START WEBSITE
// ===============================

try {
  cart = JSON.parse(localStorage.getItem(cartKey) || "[]");
  if (!Array.isArray(cart)) cart = [];
} catch {
  cart = [];
}

applyLanguage();
createFormModal();
saveCart();
trackVisitor();
load();
handlePaymentReturn();
