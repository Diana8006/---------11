var allProducts = [];
var currentProduct = null;
var currentSlideIndex = 0;
var selectedQty = 1;
var cartCounts = {};
var favoriteIds = {};
var toastTimer = null;

function getInitialProductSlug() {
  var params = new URLSearchParams(window.location.search);
  return params.get("id") || window.DEFAULT_PRODUCT_ID || "love-hearts";
}

function loadSavedState() {
  try {
    cartCounts = JSON.parse(localStorage.getItem("sweetverse_cart") || "{}");
    favoriteIds = JSON.parse(localStorage.getItem("sweetverse_favs") || "{}");
  } catch (err) {
    cartCounts = {};
    favoriteIds = {};
  }
}

function saveState() {
  try {
    localStorage.setItem("sweetverse_cart", JSON.stringify(cartCounts));
    localStorage.setItem("sweetverse_favs", JSON.stringify(favoriteIds));
  } catch (err) {}
}

function showToast(msg) {
  var el = document.getElementById("toastNotice");
  if (!el) return;
  el.textContent = msg;
  el.classList.add("show");
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(function () {
    el.classList.remove("show");
  }, 2400);
}

function renderMeterTrack(containerId, level) {
  var track = document.getElementById(containerId);
  if (!track) return;
  track.innerHTML = "";
  for (var i = 1; i <= 5; i++) {
    var pip = document.createElement("span");
    pip.className = i <= level ? "meter-pip filled" : "meter-pip";
    track.appendChild(pip);
  }
}

function renderSlider() {
  if (!currentProduct) return;
  var imgs = currentProduct.images && currentProduct.images.length > 0
    ? currentProduct.images
    : [currentProduct.image];

  if (currentSlideIndex < 0) currentSlideIndex = imgs.length - 1;
  if (currentSlideIndex >= imgs.length) currentSlideIndex = 0;

  var mainImg = document.getElementById("sliderMainImg");
  mainImg.src = imgs[currentSlideIndex];
  mainImg.alt = currentProduct.name + " — фото " + (currentSlideIndex + 1);

  var dotsWrap = document.getElementById("sliderDots");
  dotsWrap.innerHTML = "";
  for (var i = 0; i < imgs.length; i++) {
    var dot = document.createElement("button");
    dot.type = "button";
    dot.className = i === currentSlideIndex ? "slider-dot active" : "slider-dot";
    dot.setAttribute("data-slide-idx", String(i));
    dotsWrap.appendChild(dot);
  }

  var thumbsWrap = document.getElementById("sliderThumbs");
  thumbsWrap.innerHTML = "";
  for (var j = 0; j < imgs.length; j++) {
    var thumbBtn = document.createElement("button");
    thumbBtn.type = "button";
    thumbBtn.className = j === currentSlideIndex ? "thumb-btn active" : "thumb-btn";
    thumbBtn.setAttribute("data-slide-idx", String(j));
    thumbBtn.innerHTML = '<img src="' + imgs[j] + '" alt="" />';
    thumbsWrap.appendChild(thumbBtn);
  }
}

function renderProductPage(slug) {
  currentProduct = allProducts.find(function (p) {
    return (p.slug || p.id) === slug;
  }) || allProducts[0];

  if (!currentProduct) {
    document.getElementById("productFullDesc").textContent =
      "Подключите базу данных SQL Server (server.js), чтобы загрузить информацию о товаре.";
    return;
  }

  var key = currentProduct.slug || currentProduct.id;
  currentSlideIndex = 0;
  selectedQty = 1;

  document.body.className = "mood-" + currentProduct.mood;
  document.title = currentProduct.name + " — SWEETVERSE";

  document.getElementById("productBadgeSticker").textContent = "+ " + currentProduct.badge;
  document.getElementById("productMoodBadge").textContent = currentProduct.moodLabel;
  document.getElementById("productWeightBadge").textContent = currentProduct.weight;
  document.getElementById("productTitleBack").textContent = currentProduct.name;
  document.getElementById("productTitleFront").textContent = currentProduct.name;
  document.getElementById("productPriceTag").textContent = currentProduct.price + " ₽";
  document.getElementById("productFullDesc").textContent = currentProduct.desc;
  document.getElementById("productIngredients").textContent = currentProduct.ingredients || "";
  document.getElementById("qtyValue").textContent = "1";

  var notesWrap = document.getElementById("productNotesList");
  notesWrap.innerHTML = "";
  (currentProduct.notes || []).forEach(function (n) {
    var chip = document.createElement("span");
    chip.className = "note-chip";
    chip.textContent = n;
    notesWrap.appendChild(chip);
  });

  document.getElementById("sweetnessVal").textContent = (currentProduct.sweetness || 4) + " / 5";
  document.getElementById("sournessVal").textContent = (currentProduct.sourness || 2) + " / 5";
  renderMeterTrack("sweetnessTrack", currentProduct.sweetness || 4);
  renderMeterTrack("sournessTrack", currentProduct.sourness || 2);

  var favBtn = document.getElementById("toggleFavBtn");
  if (favoriteIds[key]) {
    favBtn.classList.add("active");
    favBtn.textContent = "♥";
  } else {
    favBtn.classList.remove("active");
    favBtn.textContent = "♡";
  }

  document.getElementById("productSwitcherSelect").value = key;
  renderSlider();
}

function initProductSwitcher() {
  var select = document.getElementById("productSwitcherSelect");
  select.innerHTML = "";
  allProducts.forEach(function (p) {
    var opt = document.createElement("option");
    opt.value = p.slug || p.id;
    opt.textContent = p.name;
    select.appendChild(opt);
  });
  select.addEventListener("change", function () {
    window.location.href = "product-" + this.value + ".html";
  });
}

function initEvents() {
  document.getElementById("sliderPrevBtn").addEventListener("click", function () {
    currentSlideIndex -= 1;
    renderSlider();
  });

  document.getElementById("sliderNextBtn").addEventListener("click", function () {
    currentSlideIndex += 1;
    renderSlider();
  });

  document.getElementById("sliderDots").addEventListener("click", function (e) {
    var idx = e.target.getAttribute("data-slide-idx");
    if (idx !== null) {
      currentSlideIndex = Number(idx);
      renderSlider();
    }
  });

  document.getElementById("sliderThumbs").addEventListener("click", function (e) {
    var btn = e.target.closest("[data-slide-idx]");
    if (btn) {
      currentSlideIndex = Number(btn.getAttribute("data-slide-idx"));
      renderSlider();
    }
  });

  document.getElementById("qtyMinusBtn").addEventListener("click", function () {
    if (selectedQty > 1) {
      selectedQty -= 1;
      document.getElementById("qtyValue").textContent = String(selectedQty);
    }
  });

  document.getElementById("qtyPlusBtn").addEventListener("click", function () {
    selectedQty += 1;
    document.getElementById("qtyValue").textContent = String(selectedQty);
  });

  document.getElementById("addToCartBtn").addEventListener("click", function () {
    if (!currentProduct) return;
    var key = currentProduct.slug || currentProduct.id;
    cartCounts[key] = (cartCounts[key] || 0) + selectedQty;
    saveState();
    if (window.SweetverseApp) window.SweetverseApp.updateHeaderBadges();
    showToast("Добавлено в корзину: " + currentProduct.name + " (" + selectedQty + " шт.)");
  });

  document.getElementById("toggleFavBtn").addEventListener("click", function () {
    if (!currentProduct) return;
    var key = currentProduct.slug || currentProduct.id;
    favoriteIds[key] = !favoriteIds[key];
    saveState();
    if (window.SweetverseApp) window.SweetverseApp.updateHeaderBadges();
    if (favoriteIds[key]) {
      this.classList.add("active");
      this.textContent = "♥";
      showToast("Добавлено в избранное!");
    } else {
      this.classList.remove("active");
      this.textContent = "♡";
    }
  });
}

loadSavedState();
initEvents();

fetch("/api/products")
  .then(function (r) {
    if (!r.ok) throw new Error("API offline");
    return r.json();
  })
  .then(function (data) {
    allProducts = Array.isArray(data) ? data : [];
    initProductSwitcher();
    renderProductPage(getInitialProductSlug());
  })
  .catch(function () {
    allProducts = [];
    renderProductPage(getInitialProductSlug());
  });
