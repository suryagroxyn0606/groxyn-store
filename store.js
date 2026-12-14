
function buyAlbum(productId) {
  const product = products.find(
    item => String(item.id) === String(productId)
  );

  if (!product) return;

  const price = Number(product.price);

  if (
    product.price === null ||
    product.price === "" ||
    !Number.isFinite(price) ||
    price < 0
  ) {
    toast(t("noPrice"));
    return;
  }

  const message =
`${t("whatsappIntro")}

Album: ${product.name}
Kategori: Album
${t("whatsappPrice")}: Rp ${price.toLocaleString("id-ID")}

${t("whatsappPay")}

${t("thanks")}`;

  const url =
    `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;

  window.open(url, "_blank", "noopener,noreferrer");
}
