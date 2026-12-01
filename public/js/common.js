// Общая логика шапки, модальных окон (Вход/Регистрация, Корзина, Поиск), валидации и подписки на клуб
(function () {
  var cachedProducts = [];

  // Состояние оформления заказа в корзине
  var checkoutState = {
    step: 1,             // 1 — список товаров, 2 — доставка и оплата
    delivery: "courier", // "courier" или "pickup"
    payment: "card"      // "card" или "cash"
  };

  function getToken() {
    return localStorage.getItem("sweetverse_token") || "";
  }

  function getUser() {
    try {
      return JSON.parse(localStorage.getItem("sweetverse_user") || "null");
    } catch (e) {
      return null;
    }
  }

  function saveAuth(token, user) {
    localStorage.setItem("sweetverse_token", token);
    localStorage.setItem("sweetverse_user", JSON.stringify(user));
  }

  function clearAuth() {
    localStorage.removeItem("sweetverse_token");
    localStorage.removeItem("sweetverse_user");
  }

  function getCart() {
    try {
      return JSON.parse(localStorage.getItem("sweetverse_cart") || "{}");
    } catch (e) {
      return {};
    }
  }

  function saveCart(cart) {
    try {
      localStorage.setItem("sweetverse_cart", JSON.stringify(cart));
    } catch (e) {}
  }

  function getFavs() {
    try {
      return JSON.parse(localStorage.getItem("sweetverse_favs") || "{}");
    } catch (e) {
      return {};
    }
  }

  function updateHeaderBadges() {
    var cart = getCart();
    var totalCart = 0;
    Object.keys(cart).forEach(function (k) {
      totalCart += Number(cart[k]) || 0;
    });
    var cartBadge = document.getElementById("cartCountBadge");
    if (cartBadge) {
      cartBadge.textContent = String(totalCart);
    }

    var favs = getFavs();
    var totalFav = 0;
    Object.keys(favs).forEach(function (k) {
      if (favs[k]) totalFav += 1;
    });
    var favDot = document.getElementById("favCountDot");
    if (favDot) {
      favDot.textContent = String(totalFav);
      if (totalFav > 0) favDot.classList.add("visible");
      else favDot.classList.remove("visible");
    }
  }

  // Загружаем список товаров из API (для поиска и отображения названий/цен в корзине)
  function ensureProductsLoaded(callback) {
    if (cachedProducts.length > 0) {
      if (callback) callback(cachedProducts);
      return;
    }
    fetch("/api/products")
      .then(function (r) {
        if (!r.ok) throw new Error("API offline");
        return r.json();
      })
      .then(function (data) {
        cachedProducts = Array.isArray(data) ? data : [];
        if (callback) callback(cachedProducts);
      })
      .catch(function () {
        cachedProducts = [];
        if (callback) callback(cachedProducts);
      });
  }

  // ================= МАСКИ И ВАЛИДАЦИЯ =================

  // Маска телефона: убирает буквы и форматирует в +7 (999) 000-00-00
  function formatPhoneMask(input) {
    var digits = input.value.replace(/\D/g, "");
    if (!digits) {
      input.value = "";
      return;
    }

    if (digits[0] === "8") digits = "7" + digits.slice(1);
    if (digits[0] !== "7") digits = "7" + digits;
    digits = digits.slice(0, 11);

    var result = "+7";
    if (digits.length > 1) result += " (" + digits.slice(1, 4);
    if (digits.length >= 5) result += ") " + digits.slice(4, 7);
    if (digits.length >= 8) result += "-" + digits.slice(7, 9);
    if (digits.length >= 10) result += "-" + digits.slice(9, 11);

    input.value = result;
  }

  // Маска номера карты: 0000 0000 0000 0000
  function formatCardNumber(input) {
    var digits = input.value.replace(/\D/g, "").slice(0, 16);
    var parts = [];
    for (var i = 0; i < digits.length; i += 4) {
      parts.push(digits.slice(i, i + 4));
    }
    input.value = parts.join(" ");
  }

  // Маска срока действия карты: ММ/ГГ
  function formatCardExpiry(input) {
    var digits = input.value.replace(/\D/g, "").slice(0, 4);
    if (digits.length >= 3) {
      input.value = digits.slice(0, 2) + "/" + digits.slice(2);
    } else {
      input.value = digits;
    }
  }

  // Маска CVC: только 3 цифры
  function formatCardCvc(input) {
    input.value = input.value.replace(/\D/g, "").slice(0, 3);
  }

  // Проверки полей
  function isValidName(name) {
    return /^[а-яА-ЯёЁa-zA-Z\s-]{2,}$/.test(name);
  }

  function isValidPhone(phone) {
    return phone.replace(/\D/g, "").length === 11;
  }

  function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }

  // ================= МОДАЛЬНЫЕ ОКНА =================

  function injectModals() {
    var html =
      // 1. Модалка Вход / Регистрация
      '<div class="sv-modal-backdrop" id="svAuthModal">' +
        '<div class="sv-modal-box">' +
          '<div class="sv-modal-header">' +
            '<span class="sv-modal-title">Личный кабинет SWEETVERSE</span>' +
            '<button type="button" class="sv-modal-close" data-close-modal="svAuthModal">×</button>' +
          '</div>' +
          '<div class="sv-modal-body">' +
            '<div class="sv-auth-tabs">' +
              '<button type="button" class="sv-auth-tab active" id="svTabLogin">Вход</button>' +
              '<button type="button" class="sv-auth-tab" id="svTabRegister">Регистрация</button>' +
            '</div>' +
            '<form id="svLoginForm" class="sv-form-group">' +
              '<div class="sv-form-group"><label class="sv-form-label">Email</label><input type="email" id="svLoginEmail" class="sv-modal-input" placeholder="sweet@mail.ru" required /></div>' +
              '<div class="sv-form-group"><label class="sv-form-label">Пароль</label><input type="password" id="svLoginPass" class="sv-modal-input" placeholder="••••••••" required /></div>' +
              '<button type="submit" class="sv-modal-primary-btn">Войти</button>' +
            '</form>' +
            '<form id="svRegisterForm" class="sv-form-group" style="display:none;">' +
              '<div class="sv-form-group"><label class="sv-form-label">Имя и фамилия</label><input type="text" id="svRegName" class="sv-modal-input" placeholder="Иван Иванов" required /></div>' +
              '<div class="sv-form-group"><label class="sv-form-label">Телефон</label><input type="tel" id="svRegPhone" class="sv-modal-input" placeholder="+7 (999) 000-00-00" required /></div>' +
              '<div class="sv-form-group"><label class="sv-form-label">Email</label><input type="email" id="svRegEmail" class="sv-modal-input" placeholder="sweet@mail.ru" required /></div>' +
              '<div class="sv-form-group"><label class="sv-form-label">Пароль</label><input type="password" id="svRegPass" class="sv-modal-input" placeholder="Минимум 6 символов" minlength="6" required /></div>' +
              '<button type="submit" class="sv-modal-primary-btn">Зарегистрироваться</button>' +
            '</form>' +
            '<div id="svAuthMsg"></div>' +
          '</div>' +
        '</div>' +
      '</div>' +

      // 2. Модалка Корзины и Оплаты
      '<div class="sv-modal-backdrop" id="svCartModal">' +
        '<div class="sv-modal-box">' +
          '<div class="sv-modal-header">' +
            '<span class="sv-modal-title" id="svCartModalTitle">Ваша корзина</span>' +
            '<button type="button" class="sv-modal-close" data-close-modal="svCartModal">×</button>' +
          '</div>' +
          '<div class="sv-modal-body" id="svCartBody"></div>' +
          '<div class="sv-modal-footer" id="svCartFooter"></div>' +
        '</div>' +
      '</div>' +

      // 3. Модалка Поиска
      '<div class="sv-modal-backdrop" id="svSearchModal">' +
        '<div class="sv-modal-box">' +
          '<div class="sv-modal-header">' +
            '<span class="sv-modal-title">Поиск сладостей</span>' +
            '<button type="button" class="sv-modal-close" data-close-modal="svSearchModal">×</button>' +
          '</div>' +
          '<div class="sv-modal-body">' +
            '<input type="text" id="svSearchInput" class="sv-modal-input" placeholder="Например: манго, клубника, лайм..." />' +
            '<div id="svSearchResults" class="sv-form-group"></div>' +
          '</div>' +
        '</div>' +
      '</div>';

    document.body.insertAdjacentHTML("beforeend", html);
  }

  function openModal(id) {
    var el = document.getElementById(id);
    if (el) el.classList.add("open");
  }

  function closeModal(id) {
    var el = document.getElementById(id);
    if (el) el.classList.remove("open");
  }

  function switchAuthTab(mode) {
    var loginForm = document.getElementById("svLoginForm");
    var regForm = document.getElementById("svRegisterForm");
    var tabL = document.getElementById("svTabLogin");
    var tabR = document.getElementById("svTabRegister");
    var msg = document.getElementById("svAuthMsg");
    if (msg) msg.textContent = "";

    if (mode === "register") {
      loginForm.style.display = "none";
      regForm.style.display = "flex";
      tabL.classList.remove("active");
      tabR.classList.add("active");
    } else {
      loginForm.style.display = "flex";
      regForm.style.display = "none";
      tabL.classList.add("active");
      tabR.classList.remove("active");
    }
  }

  // ================= ОТРИСОВКА КОРЗИНЫ (2 ШАГА) =================

  function renderCartModal() {
    var titleEl = document.getElementById("svCartModalTitle");
    var body = document.getElementById("svCartBody");
    var footer = document.getElementById("svCartFooter");
    var cart = getCart();
    var keys = Object.keys(cart).filter(function (k) {
      return cart[k] > 0;
    });

    if (keys.length === 0) {
      checkoutState.step = 1;
      if (titleEl) titleEl.textContent = "Ваша корзина";
      body.innerHTML = '<div style="text-align:center;font-weight:700;padding:18px 0;">Корзина пока пуста — загляните в каталог!</div>';
      footer.innerHTML = '<a href="catalog.html" class="sv-modal-primary-btn" style="text-align:center;">Перейти в каталог</a>';
      return;
    }

    ensureProductsLoaded(function (products) {
      var map = {};
      products.forEach(function (p) {
        map[p.id] = p;
        if (p.slug) map[p.slug] = p;
      });

      var total = 0;
      keys.forEach(function (id) {
        var item = map[id];
        var price = item ? Number(item.price) : 0;
        total += price * cart[id];
      });

      // ----- ШАГ 1: СПИСОК ТОВАРОВ -----
      if (checkoutState.step === 1) {
        if (titleEl) titleEl.textContent = "Ваша корзина";

        var html = "";
        keys.forEach(function (id) {
          var qty = cart[id];
          var item = map[id];
          var name = item ? item.name : "Товар (" + id + ")";
          var price = item ? Number(item.price) : 0;

          html +=
            '<div class="sv-cart-item">' +
              '<div class="sv-cart-item-info">' +
                '<div class="sv-cart-item-name">' + name + '</div>' +
                '<div class="sv-cart-item-price">' + (price > 0 ? price + " ₽ × " + qty + " = " + (price * qty) + " ₽" : qty + " шт.") + '</div>' +
              '</div>' +
              '<div class="sv-cart-qty-controls">' +
                '<button type="button" class="sv-qty-btn" data-cart-dec="' + id + '">−</button>' +
                '<strong>' + qty + '</strong>' +
                '<button type="button" class="sv-qty-btn" data-cart-inc="' + id + '">+</button>' +
              '</div>' +
            '</div>';
        });

        body.innerHTML = html;

        var isAuth = Boolean(getToken());
        if (!isAuth) {
          footer.innerHTML =
            '<div class="sv-total-row"><span>Итого:</span><span>' + total + ' ₽</span></div>' +
            '<div style="font-size:12.5px;font-weight:600;text-align:center;">Для оформления заказа необходимо войти или зарегистрироваться</div>' +
            '<button type="button" class="sv-modal-primary-btn" id="svCheckoutAuthBtn">Войти и перейти к оформлению</button>';
        } else {
          footer.innerHTML =
            '<div class="sv-total-row"><span>Итого:</span><span>' + total + ' ₽</span></div>' +
            '<button type="button" class="sv-modal-primary-btn" id="svGoCheckoutBtn">Перейти к оформлению →</button>';
        }
        return;
      }

      // ----- ШАГ 2: ДОСТАВКА И ОПЛАТА -----
      if (titleEl) titleEl.textContent = "Оформление заказа";

      var deliveryHtml = "";
      if (checkoutState.delivery === "courier") {
        deliveryHtml =
          '<div class="sv-input-grid-2">' +
            '<input type="text" id="svStreetInput" class="sv-field" placeholder="Улица и дом *" />' +
            '<input type="text" id="svAptInput" class="sv-field" placeholder="Кв. / подъезд" />' +
          '</div>';
      } else {
        deliveryHtml =
          '<div class="sv-pickup-note">Самовывоз: г. Оренбург, пр-т Гагарина, 34 (ежедневно с 10:00 до 21:00).</div>';
      }

      var paymentHtml = "";
      if (checkoutState.payment === "card") {
        paymentHtml =
          '<div class="sv-card-box">' +
            '<input type="text" id="svCardNumber" class="sv-field" placeholder="Номер карты (0000 0000 0000 0000)" />' +
            '<div class="sv-input-grid-2">' +
              '<input type="text" id="svCardExpiry" class="sv-field" placeholder="ММ/ГГ" />' +
              '<input type="password" id="svCardCvc" class="sv-field" placeholder="CVC (3 цифры)" />' +
            '</div>' +
          '</div>';
      } else {
        paymentHtml =
          '<div class="sv-pickup-note">Оплата наличными или картой курьеру / на кассе при получении.</div>';
      }

      body.innerHTML =
        '<div class="sv-checkout-step">' +
          '<button type="button" class="sv-back-link" id="svBackToCartBtn">← Вернуться в корзину</button>' +

          '<div class="sv-checkout-block">' +
            '<span class="sv-checkout-label">1. Способ получения</span>' +
            '<div class="sv-toggle-row">' +
              '<button type="button" class="sv-toggle-btn ' + (checkoutState.delivery === "courier" ? "active" : "") + '" data-delivery="courier">Курьером</button>' +
              '<button type="button" class="sv-toggle-btn ' + (checkoutState.delivery === "pickup" ? "active" : "") + '" data-delivery="pickup">Самовывоз</button>' +
            '</div>' +
            deliveryHtml +
          '</div>' +

          '<div class="sv-checkout-block">' +
            '<span class="sv-checkout-label">2. Способ оплаты</span>' +
            '<div class="sv-toggle-row">' +
              '<button type="button" class="sv-toggle-btn ' + (checkoutState.payment === "card" ? "active" : "") + '" data-payment="card">Картой онлайн</button>' +
              '<button type="button" class="sv-toggle-btn ' + (checkoutState.payment === "cash" ? "active" : "") + '" data-payment="cash">При получении</button>' +
            '</div>' +
            paymentHtml +
          '</div>' +
        '</div>';

      var btnText = checkoutState.payment === "card"
        ? "Оплатить " + total + " ₽"
        : "Подтвердить заказ (" + total + " ₽)";

      footer.innerHTML =
        '<div id="svOrderMsg"></div>' +
        '<button type="button" class="sv-modal-primary-btn" id="svConfirmOrderBtn">' + btnText + '</button>';

      // Подключаем маски к полям карты
      var cardNum = document.getElementById("svCardNumber");
      var cardExp = document.getElementById("svCardExpiry");
      var cardCvc = document.getElementById("svCardCvc");
      if (cardNum) cardNum.addEventListener("input", function () { formatCardNumber(this); });
      if (cardExp) cardExp.addEventListener("input", function () { formatCardExpiry(this); });
      if (cardCvc) cardCvc.addEventListener("input", function () { formatCardCvc(this); });
    });
  }

  function renderSearchResults(query) {
    var box = document.getElementById("svSearchResults");
    var q = (query || "").trim().toLowerCase();
    ensureProductsLoaded(function (products) {
      if (products.length === 0) {
        box.innerHTML = '<div style="font-size:13px;font-weight:600;">Подключите базу данных SQL Server, чтобы искать товары по каталогу.</div>';
        return;
      }
      var matches = products.filter(function (p) {
        return !q || p.name.toLowerCase().indexOf(q) !== -1 || (p.desc && p.desc.toLowerCase().indexOf(q) !== -1);
      });
      if (matches.length === 0) {
        box.innerHTML = '<div style="font-size:13px;font-weight:600;">Ничего не найдено.</div>';
        return;
      }
      box.innerHTML = matches.slice(0, 6).map(function (p) {
        var slug = p.slug || p.id;
        return '<a href="product-' + slug + '.html" class="sv-search-result-link"><span>' + p.name + '</span><span>' + p.price + ' ₽</span></a>';
      }).join("");
    });
  }

  function bindGlobalEvents() {
    // Кнопка Поиска
    var searchBtn = document.getElementById("searchHeaderBtn");
    if (searchBtn) {
      searchBtn.addEventListener("click", function () {
        openModal("svSearchModal");
        renderSearchResults("");
        var inp = document.getElementById("svSearchInput");
        if (inp) inp.focus();
      });
    }

    // Кнопка Избранного
    var favBtn = document.getElementById("favHeaderBtn");
    if (favBtn) {
      favBtn.addEventListener("click", function () {
        if (typeof window.SWEETVERSE_TOGGLE_FAV === "function") {
          window.SWEETVERSE_TOGGLE_FAV();
        } else {
          window.location.href = "catalog.html?fav=1";
        }
      });
    }

    // Кнопка Профиля / Входа
    var profBtn = document.getElementById("profileHeaderBtn");
    if (profBtn) {
      profBtn.addEventListener("click", function () {
        if (getToken()) {
          window.location.href = "profile.html";
        } else {
          switchAuthTab("login");
          openModal("svAuthModal");
        }
      });
    }

    // Кнопка Корзины (всегда открываем с шага 1)
    var cartBtn = document.getElementById("cartHeaderBtn");
    if (cartBtn) {
      cartBtn.addEventListener("click", function () {
        checkoutState.step = 1;
        renderCartModal();
        openModal("svCartModal");
      });
    }

    // Маска телефона на поле регистрации
    var regPhoneInput = document.getElementById("svRegPhone");
    if (regPhoneInput) {
      regPhoneInput.addEventListener("input", function () {
        formatPhoneMask(this);
      });
    }

    // Клики внутри модалок и корзины
    document.addEventListener("click", function (e) {
      var closeId = e.target.getAttribute && e.target.getAttribute("data-close-modal");
      if (closeId) {
        closeModal(closeId);
      }
      if (e.target.classList && e.target.classList.contains("sv-modal-backdrop")) {
        e.target.classList.remove("open");
      }

      // +/- в корзине
      var incId = e.target.getAttribute && e.target.getAttribute("data-cart-inc");
      var decId = e.target.getAttribute && e.target.getAttribute("data-cart-dec");
      if (incId || decId) {
        var cart = getCart();
        var key = incId || decId;
        cart[key] = (cart[key] || 0) + (incId ? 1 : -1);
        if (cart[key] <= 0) delete cart[key];
        saveCart(cart);
        updateHeaderBadges();
        renderCartModal();
        if (typeof window.SWEETVERSE_RERENDER_CATALOG === "function") {
          window.SWEETVERSE_RERENDER_CATALOG();
        }
        return;
      }

      // Кнопка «Войти и перейти к оформлению»
      if (e.target && e.target.id === "svCheckoutAuthBtn") {
        closeModal("svCartModal");
        switchAuthTab("login");
        openModal("svAuthModal");
        return;
      }

      // Переход на шаг 2 (оформление) и обратно на шаг 1 (корзина)
      if (e.target && e.target.id === "svGoCheckoutBtn") {
        checkoutState.step = 2;
        renderCartModal();
        return;
      }
      if (e.target && e.target.id === "svBackToCartBtn") {
        checkoutState.step = 1;
        renderCartModal();
        return;
      }

      // Переключение способа доставки
      var delBtn = e.target.closest ? e.target.closest("[data-delivery]") : null;
      if (delBtn) {
        checkoutState.delivery = delBtn.getAttribute("data-delivery");
        renderCartModal();
        return;
      }

      // Переключение способа оплаты
      var payBtn = e.target.closest ? e.target.closest("[data-payment]") : null;
      if (payBtn) {
        checkoutState.payment = payBtn.getAttribute("data-payment");
        renderCartModal();
        return;
      }

      // Кнопка «Оплатить / Подтвердить заказ»
      if (e.target && e.target.id === "svConfirmOrderBtn") {
        var msgEl = document.getElementById("svOrderMsg");
        var finalAddress = "";

        if (checkoutState.delivery === "pickup") {
          finalAddress = "Самовывоз: г. Оренбург, пр-т Гагарина, 34";
        } else {
          var streetEl = document.getElementById("svStreetInput");
          var aptEl = document.getElementById("svAptInput");
          var street = streetEl ? streetEl.value.trim() : "";
          var apt = aptEl ? aptEl.value.trim() : "";

          if (street.length < 4) {
            msgEl.className = "sv-msg-err";
            msgEl.textContent = "Укажите улицу и номер дома (минимум 4 символа).";
            return;
          }
          finalAddress = "г. Оренбург, " + street + (apt ? ", кв./подъезд " + apt : "");
        }

        // Проверка банковской карты (данные карты в БД не отправляются)
        if (checkoutState.payment === "card") {
          var cNum = document.getElementById("svCardNumber").value.replace(/\D/g, "");
          var cExp = document.getElementById("svCardExpiry").value.trim();
          var cCvc = document.getElementById("svCardCvc").value.replace(/\D/g, "");

          if (cNum.length !== 16) {
            msgEl.className = "sv-msg-err";
            msgEl.textContent = "Введите 16 цифр номера карты.";
            return;
          }
          if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(cExp)) {
            msgEl.className = "sv-msg-err";
            msgEl.textContent = "Введите корректный срок действия карты (ММ/ГГ).";
            return;
          }
          if (cCvc.length !== 3) {
            msgEl.className = "sv-msg-err";
            msgEl.textContent = "Введите 3 цифры CVC-кода.";
            return;
          }
        }

        var currentCart = getCart();
        var items = [];
        Object.keys(currentCart).forEach(function (k) {
          if (currentCart[k] > 0) {
            var found = cachedProducts.find(function (p) {
              return String(p.id) === String(k) || p.slug === k;
            });
            items.push({
              productId: found ? found.dbId || found.id : k,
              quantity: currentCart[k],
              price: found ? Number(found.price) : 0
            });
          }
        });

        fetch("/api/orders", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": "Bearer " + getToken()
          },
          body: JSON.stringify({ deliveryAddress: finalAddress, items: items })
        })
          .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, data: d }; }); })
          .then(function (res) {
            if (!res.ok) {
              msgEl.className = "sv-msg-err";
              msgEl.textContent = res.data.error || "Ошибка оформления заказа";
              return;
            }
            saveCart({});
            checkoutState.step = 1;
            updateHeaderBadges();
            msgEl.className = "sv-msg-ok";
            msgEl.textContent = "Заказ №" + res.data.orderId + " успешно оформлен! Переходим в личный кабинет...";
            setTimeout(function () {
              window.location.href = "profile.html";
            }, 1400);
          })
          .catch(function () {
            msgEl.className = "sv-msg-err";
            msgEl.textContent = "Сервер и база данных SQL Server пока не подключены.";
          });
      }
    });

    // Переключение вкладок Вход / Регистрация
    document.getElementById("svTabLogin").addEventListener("click", function () { switchAuthTab("login"); });
    document.getElementById("svTabRegister").addEventListener("click", function () { switchAuthTab("register"); });

    // Отправка формы Входа с валидацией
    document.getElementById("svLoginForm").addEventListener("submit", function (e) {
      e.preventDefault();
      var msg = document.getElementById("svAuthMsg");
      var email = document.getElementById("svLoginEmail").value.trim();
      var password = document.getElementById("svLoginPass").value;

      if (!isValidEmail(email)) {
        msg.className = "sv-msg-err";
        msg.textContent = "Введите корректный Email.";
        return;
      }
      if (password.length < 6) {
        msg.className = "sv-msg-err";
        msg.textContent = "Пароль должен содержать минимум 6 символов.";
        return;
      }

      fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email, password: password })
      })
        .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, data: d }; }); })
        .then(function (res) {
          if (!res.ok) {
            msg.className = "sv-msg-err";
            msg.textContent = res.data.error || "Ошибка входа";
            return;
          }
          saveAuth(res.data.token, res.data.user);
          msg.className = "sv-msg-ok";
          msg.textContent = "Добро пожаловать, " + res.data.user.FullName + "!";
          setTimeout(function () {
            closeModal("svAuthModal");
            window.location.href = "profile.html";
          }, 900);
        })
        .catch(function () {
          msg.className = "sv-msg-err";
          msg.textContent = "Сервер и база данных SQL Server пока не подключены.";
        });
    });

    // Отправка формы Регистрации с валидацией
    document.getElementById("svRegisterForm").addEventListener("submit", function (e) {
      e.preventDefault();
      var msg = document.getElementById("svAuthMsg");
      var fullName = document.getElementById("svRegName").value.trim();
      var phone = document.getElementById("svRegPhone").value.trim();
      var email = document.getElementById("svRegEmail").value.trim();
      var password = document.getElementById("svRegPass").value;

      if (!isValidName(fullName)) {
        msg.className = "sv-msg-err";
        msg.textContent = "Имя должно содержать только буквы (минимум 2 символа).";
        return;
      }
      if (!isValidPhone(phone)) {
        msg.className = "sv-msg-err";
        msg.textContent = "Введите номер телефона полностью.";
        return;
      }
      if (!isValidEmail(email)) {
        msg.className = "sv-msg-err";
        msg.textContent = "Введите корректный Email (например, sweet@mail.ru).";
        return;
      }
      if (password.length < 6) {
        msg.className = "sv-msg-err";
        msg.textContent = "Пароль должен быть не короче 6 символов.";
        return;
      }

      fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName: fullName, phone: phone, email: email, password: password })
      })
        .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, data: d }; }); })
        .then(function (res) {
          if (!res.ok) {
            msg.className = "sv-msg-err";
            msg.textContent = res.data.error || "Ошибка регистрации";
            return;
          }
          saveAuth(res.data.token, res.data.user);
          msg.className = "sv-msg-ok";
          msg.textContent = "Регистрация успешна! Переходим в личный кабинет...";
          setTimeout(function () {
            closeModal("svAuthModal");
            window.location.href = "profile.html";
          }, 900);
        })
        .catch(function () {
          msg.className = "sv-msg-err";
          msg.textContent = "Сервер и база данных SQL Server пока не подключены.";
        });
    });

    // Поиск по вводу текста
    document.getElementById("svSearchInput").addEventListener("input", function () {
      renderSearchResults(this.value);
    });

    // Форма подписки на мармеладный клуб (на главной)
    var clubForm = document.getElementById("clubSubscribeForm");
    if (clubForm) {
      clubForm.addEventListener("submit", function (e) {
        e.preventDefault();
        var inp = document.getElementById("clubEmailInput");
        var lbl = document.getElementById("clubFormLabel");
        var email = inp.value.trim();

        if (!isValidEmail(email)) {
          lbl.textContent = "Введите корректный Email!";
          return;
        }

        fetch("/api/subscribe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: email })
        })
          .then(function () {
            lbl.textContent = "Ура! Вы в мармеладном клубе ♡";
            inp.value = "";
          })
          .catch(function () {
            lbl.textContent = "Спасибо! Подписка сохранится после подключения БД ♡";
            inp.value = "";
          });
      });
    }
  }

  // Экспортируем утилиты для остальных скриптов
  window.SweetverseApp = {
    getToken: getToken,
    getUser: getUser,
    clearAuth: clearAuth,
    updateHeaderBadges: updateHeaderBadges,
    openAuthModal: function (mode) {
      switchAuthTab(mode || "login");
      openModal("svAuthModal");
    }
  };

  injectModals();
  updateHeaderBadges();
  bindGlobalEvents();
})();