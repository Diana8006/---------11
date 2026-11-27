// Настройки тем и слоганов для каждого настроения (UI-оформление витрины)
var MOOD_THEMES = {
  ALL: {
    tag: "★ CANDY LAB • ВСЕ КОЛЛЕКЦИИ",
    desc: "Нажмите на любое настроение — вся страница переключится в его атмосферу, цвет и вкус!",
    ticker: "SWEETVERSE CANDY LAB ★ 4 ВСЕЛЕННЫЕ ВКУСА ★ ВЫБЕРИ СВОЁ НАСТРОЕНИЕ"
  },
  ENERGY: {
    tag: "⚡ ENERGY MODE • ЦИТРУСОВЫЙ ЗАРЯД",
    desc: "Солнечная коллекция со вкусом апельсина, манго и маракуйи для яркого настроения!",
    ticker: "⚡ ENERGY MODE ★ ЗАРЯД ЦИТРУСА И МАНГО ★ СОЛНЕЧНЫЙ ВЗРЫВ ВКУСА"
  },
  LOVE: {
    tag: "❤️ LOVE MODE • ЯГОДНАЯ НЕЖНОСТЬ",
    desc: "Клубничные мармеладные мишки и подарочные боксы для самых тёплых моментов!",
    ticker: "♥ LOVE MODE ★ НЕЖНАЯ КЛУБНИКА И ПЕРСИК ★ ИДЕАЛЬНО ДЛЯ ПОДАРКА"
  },
  FRESH: {
    tag: "🍏 FRESH MODE • МЯТНАЯ ПРОХЛАДА",
    desc: "Бодрящие кислые ленты с лаймом и киви — максимум свежести и приятной кислинки!",
    ticker: "🍏 FRESH MODE ★ ЛАЙМ, КИВИ И МЯТА ★ МАКСИМУМ КИСЛИНКИ"
  },
  MAGIC: {
    tag: "✨ MAGIC MODE • КОСМИЧЕСКИЙ ВКУС",
    desc: "Загадочные 3D-планеты и звёздные кристаллы со вкусом голубики и винограда!",
    ticker: "✨ MAGIC MODE ★ КОСМИЧЕСКИЕ 3D-ПЛАНЕТЫ ★ ВКУС ГОЛУБИКИ И ЗВЁЗД"
  }
};

// Товары подгружаются с сервера из MS SQL Server (/api/products)
var productsList = [];

var selectedMood = "ALL";
var maxPrice = 1600;
var sortBy = "popular";
var onlyFavorites = false;
var highlightedId = "";
var cartCounts = {};
var favoriteIds = {};

function readUrlParams() {
  var params = new URLSearchParams(window.location.search);
  var mood = params.get("mood");
  if (mood && MOOD_THEMES[mood.toUpperCase()]) {
    selectedMood = mood.toUpperCase();
  }
  if (params.get("fav") === "1") {
    onlyFavorites = true;
  }
}

function loadSavedData() {
  try {
    cartCounts = JSON.parse(localStorage.getItem("sweetverse_cart") || "{}");
    favoriteIds = JSON.parse(localStorage.getItem("sweetverse_favs") || "{}");
  } catch (err) {
    cartCounts = {};
    favoriteIds = {};
  }
}

function saveCurrentData() {
  try {
    localStorage.setItem("sweetverse_cart", JSON.stringify(cartCounts));
    localStorage.setItem("sweetverse_favs", JSON.stringify(favoriteIds));
  } catch (err) {}
}

function buildSournessDots(level) {
  var dots = "";
  for (var i = 1; i <= 5; i++) {
    dots += i <= level ? "●" : "○";
  }
  return dots;
}

function updatePageMoodTheme(items) {
  document.body.className = "";
  var showcase = document.getElementById("catalogShowcase");
  showcase.className = "catalog-showcase";

  if (selectedMood !== "ALL") {
    document.body.classList.add("mood-" + selectedMood);
    showcase.classList.add("theme-" + selectedMood);
  }

  var themeInfo = MOOD_THEMES[selectedMood] || MOOD_THEMES.ALL;
  document.getElementById("showcaseMoodTag").textContent = themeInfo.tag;
  document.getElementById("showcaseDescText").textContent = themeInfo.desc;

  var tickerTrack = document.getElementById("moodTickerTrack");
  var groupHtml =
    '<div class="mood-ticker-group"><span>' +
    themeInfo.ticker +
    "</span><span>★</span><span>" +
    themeInfo.ticker +
    "</span><span>★</span></div>";
  tickerTrack.innerHTML = groupHtml + groupHtml;

  if (items.length > 0) {
    var spotlightItem = items[0];
    document.getElementById("spotlightMoodLabel").textContent = spotlightItem.mood;
    document.getElementById("spotlightImg").src = spotlightItem.image;
    document.getElementById("spotlightTitle").textContent = spotlightItem.name;
    document.getElementById("spotlightPrice").textContent = spotlightItem.price + " ₽";
  }
}

function getFilteredProducts() {
  var filtered = [];
  for (var i = 0; i < productsList.length; i++) {
    var item = productsList[i];
    var matchMood = selectedMood === "ALL" || item.mood === selectedMood;
    var matchPrice = Number(item.price) <= maxPrice;
    var matchFav = !onlyFavorites || Boolean(favoriteIds[item.slug || item.id]);
    if (matchMood && matchPrice && matchFav) {
      filtered.push(item);
    }
  }

  if (sortBy === "cheap") {
    filtered.sort(function (a, b) { return a.price - b.price; });
  } else if (sortBy === "expensive") {
    filtered.sort(function (a, b) { return b.price - a.price; });
  } else {
    filtered.sort(function (a, b) { return (b.popularity || 0) - (a.popularity || 0); });
  }
  return filtered;
}

function renderCatalogGrid() {
  loadSavedData();
  var grid = document.getElementById("productsGrid");
  var items = getFilteredProducts();
  grid.innerHTML = "";

  document.getElementById("foundCountText").textContent = "Найдено сладостей: " + items.length;
  updatePageMoodTheme(items);

  if (productsList.length === 0) {
    grid.innerHTML =
      '<div class="empty-state">Каталог готов к подключению базы данных SQL Server — запустите server.js, чтобы загрузить сладости!</div>';
    return;
  }

  if (items.length === 0) {
    grid.innerHTML =
      '<div class="empty-state">По выбранным фильтрам сладости не найдены — попробуйте сбросить фильтры!</div>';
    return;
  }

  for (var i = 0; i < items.length; i++) {
    var item = items[i];
    var key = item.slug || item.id;
    var isFav = Boolean(favoriteIds[key]);
    var favClass = isFav ? "product-fav-btn active" : "product-fav-btn";
    var favSymbol = isFav ? "♥" : "♡";

    var inCartQty = cartCounts[key] || 0;
    var btnText = inCartQty > 0 ? "В корзине (" + inCartQty + ")" : "В корзину";
    var btnClass = inCartQty > 0 ? "add-cart-btn added" : "add-cart-btn";
    var sourDots = buildSournessDots(item.sourness || 1);

    var card = document.createElement("article");
    card.className = "product-card";
    if (String(key) === String(highlightedId)) {
      card.classList.add("highlighted");
    }
    card.setAttribute("data-card-id", key);

    card.innerHTML =
      '<div class="card-top-ribbon ribbon-' + item.mood + '">' +
        '<span>' + (item.moodLabel || item.mood) + '</span>' +
        '<span>+ ' + (item.badge || 'HIT') + '</span>' +
      '</div>' +
      '<div class="card-body">' +
        '<div>' +
          '<a href="product-' + key + '.html" class="product-img-wrap">' +
            '<img src="' + item.image + '" alt="' + item.name + '" />' +
            '<span class="price-sticker">' + item.price + ' ₽</span>' +
            '<button type="button" class="' + favClass + '" data-fav-id="' + key + '" aria-label="Добавить в избранное">' + favSymbol + '</button>' +
          '</a>' +
          '<a href="product-' + key + '.html"><h2 class="product-name">' + item.name + '</h2></a>' +
          '<p class="product-desc">' + item.desc + '</p>' +
          '<div class="taste-meters">' +
            '<span>Кислинка:</span>' +
            '<span class="meter-dots">' + sourDots + '</span>' +
          '</div>' +
        '</div>' +
        '<div class="product-footer">' +
          '<span class="product-weight">' + item.weight + '</span>' +
          '<div class="product-btns-group">' +
            '<a href="product-' + key + '.html" class="more-info-btn">Подробнее</a>' +
            '<button type="button" class="' + btnClass + '" data-add-id="' + key + '">' + btnText + '</button>' +
          '</div>' +
        '</div>' +
      '</div>';

    grid.appendChild(card);
  }
}

function syncMoodButtons() {
  var moodButtons = document.querySelectorAll("#moodFilterButtons .mood-pill-btn");
  for (var i = 0; i < moodButtons.length; i++) {
    if (moodButtons[i].getAttribute("data-mood") === selectedMood) {
      moodButtons[i].classList.add("active");
    } else {
      moodButtons[i].classList.remove("active");
    }
  }
}

function loadProductsFromServer() {
  fetch("/api/products")
    .then(function (r) {
      if (!r.ok) throw new Error("API offline");
      return r.json();
    })
    .then(function (data) {
      productsList = Array.isArray(data) ? data : [];
      renderCatalogGrid();
    })
    .catch(function () {
      productsList = [];
      renderCatalogGrid();
    });
}

function initCatalogPage() {
  var moodButtons = document.querySelectorAll("#moodFilterButtons .mood-pill-btn");
  for (var i = 0; i < moodButtons.length; i++) {
    moodButtons[i].addEventListener("click", function () {
      selectedMood = this.getAttribute("data-mood");
      onlyFavorites = false;
      highlightedId = "";
      syncMoodButtons();
      renderCatalogGrid();
    });
  }

  var priceSlider = document.getElementById("priceRangeInput");
  priceSlider.addEventListener("input", function () {
    maxPrice = Number(this.value);
    document.getElementById("priceRangeValue").textContent = "до " + maxPrice + " ₽";
    renderCatalogGrid();
  });

  var sortSelect = document.getElementById("sortSelect");
  sortSelect.addEventListener("change", function () {
    sortBy = this.value;
    renderCatalogGrid();
  });

  document.getElementById("resetFiltersBtn").addEventListener("click", function () {
    selectedMood = "ALL";
    maxPrice = 1600;
    sortBy = "popular";
    onlyFavorites = false;
    highlightedId = "";
    priceSlider.value = "1600";
    document.getElementById("priceRangeValue").textContent = "до 1600 ₽";
    sortSelect.value = "popular";
    syncMoodButtons();
    renderCatalogGrid();
  });

  document.getElementById("surpriseBtn").addEventListener("click", function () {
    var moodsList = ["ENERGY", "LOVE", "FRESH", "MAGIC"];
    selectedMood = moodsList[Math.floor(Math.random() * moodsList.length)];
    maxPrice = 1600;
    onlyFavorites = false;
    priceSlider.value = "1600";
    document.getElementById("priceRangeValue").textContent = "до 1600 ₽";
    syncMoodButtons();

    var filtered = getFilteredProducts();
    if (filtered.length > 0) {
      var randomItem = filtered[Math.floor(Math.random() * filtered.length)];
      highlightedId = randomItem.slug || randomItem.id;
    }
    renderCatalogGrid();

    var targetCard = document.querySelector('[data-card-id="' + highlightedId + '"]');
    if (targetCard) {
      targetCard.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  });

  document.getElementById("productsGrid").addEventListener("click", function (event) {
    var addId = event.target.getAttribute("data-add-id");
    var favId = event.target.getAttribute("data-fav-id");

    if (addId) {
      event.preventDefault();
      cartCounts[addId] = (cartCounts[addId] || 0) + 1;
      saveCurrentData();
      if (window.SweetverseApp) window.SweetverseApp.updateHeaderBadges();
      renderCatalogGrid();
    }

    if (favId) {
      event.preventDefault();
      favoriteIds[favId] = !favoriteIds[favId];
      saveCurrentData();
      if (window.SweetverseApp) window.SweetverseApp.updateHeaderBadges();
      renderCatalogGrid();
    }
  });
}

window.SWEETVERSE_TOGGLE_FAV = function () {
  onlyFavorites = !onlyFavorites;
  renderCatalogGrid();
};
window.SWEETVERSE_RERENDER_CATALOG = renderCatalogGrid;

readUrlParams();
loadSavedData();
syncMoodButtons();
initCatalogPage();
loadProductsFromServer();
