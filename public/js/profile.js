(function () {
  var main = document.getElementById("profileMain");

  function renderGuestView() {
    main.innerHTML =
      '<div class="guest-box">' +
        '<h2>Добро пожаловать в SWEETVERSE!</h2>' +
        '<p>Войдите в аккаунт или зарегистрируйтесь, чтобы видеть свои данные, историю покупок и быстро оформлять заказы.</p>' +
        '<div class="guest-actions">' +
          '<button type="button" class="sv-modal-primary-btn" style="max-width:200px;" id="profLoginBtn">Войти</button>' +
          '<button type="button" class="sv-modal-secondary-btn" style="max-width:200px;" id="profRegBtn">Регистрация</button>' +
        '</div>' +
      '</div>';

    document.getElementById("profLoginBtn").addEventListener("click", function () {
      window.SweetverseApp.openAuthModal("login");
    });
    document.getElementById("profRegBtn").addEventListener("click", function () {
      window.SweetverseApp.openAuthModal("register");
    });
  }

  function renderProfileView(user, orders) {
    var ordersHtml = "";
    if (!orders || orders.length === 0) {
      ordersHtml = '<div style="font-size:14px;font-weight:600;color:#6B3C65;">У вас пока нет оформленных заказов. Загляните в каталог сладостей!</div>';
    } else {
      ordersHtml = orders.map(function (o) {
        var dateStr = o.CreatedAt ? new Date(o.CreatedAt).toLocaleDateString("ru-RU") : "";
        return (
          '<div class="order-card">' +
            '<div class="order-top">' +
              '<span class="order-num">Заказ №' + o.OrderId + '</span>' +
              '<span class="order-status">' + (o.Status || "Оплачен") + '</span>' +
            '</div>' +
            '<div class="order-meta">Дата: ' + dateStr + ' • Адрес: ' + o.DeliveryAddress + '</div>' +
            '<div class="order-total">' + o.TotalAmount + ' ₽</div>' +
          '</div>'
        );
      }).join("");
    }

    main.innerHTML =
      '<section class="profile-banner">' +
        '<div>' +
          '<h1 class="profile-banner-title">Личный кабинет</h1>' +
          '<span class="profile-banner-sub">Привет, ' + user.FullName + '! ♡</span>' +
        '</div>' +
        '<button type="button" class="logout-btn" id="profileLogoutBtn">Выйти из аккаунта</button>' +
      '</section>' +
      '<section class="profile-grid">' +
        '<div class="profile-card">' +
          '<h2 class="profile-card-title">Мои данные</h2>' +
          '<div class="profile-info-list">' +
            '<div class="profile-info-row"><div class="profile-info-label">Имя и фамилия</div><div class="profile-info-val">' + user.FullName + '</div></div>' +
            '<div class="profile-info-row"><div class="profile-info-label">Электронная почта</div><div class="profile-info-val">' + user.Email + '</div></div>' +
            '<div class="profile-info-row"><div class="profile-info-label">Телефон</div><div class="profile-info-val">' + user.Phone + '</div></div>' +
          '</div>' +
        '</div>' +
        '<div class="profile-card">' +
          '<h2 class="profile-card-title">История заказов</h2>' +
          '<div class="orders-list">' + ordersHtml + '</div>' +
        '</div>' +
      '</section>';

    document.getElementById("profileLogoutBtn").addEventListener("click", function () {
      window.SweetverseApp.clearAuth();
      window.location.href = "index.html";
    });
  }

  var token = window.SweetverseApp ? window.SweetverseApp.getToken() : "";
  if (!token) {
    renderGuestView();
    return;
  }

  fetch("/api/profile", {
    headers: { "Authorization": "Bearer " + token }
  })
    .then(function (r) {
      if (!r.ok) throw new Error("Unauthorized");
      return r.json();
    })
    .then(function (data) {
      renderProfileView(data.user, data.orders);
    })
    .catch(function () {
      var localUser = window.SweetverseApp.getUser();
      if (localUser) {
        renderProfileView(localUser, []);
      } else {
        renderGuestView();
      }
    });
})();
