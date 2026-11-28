    // Данные для 4 интерактивных этапов истории SWEETVERSE
    var STORY_STEPS = [
      {
        badge: "ЭТАП 01 • ВДОХНОВЕНИЕ",
        heading: "Сначала придумываем эмоцию, а потом вкус",
        text: "Каждый мармелад начинается с вопроса: какое настроение он подарит? Так появились наши четыре вселенные — солнечный ENERGY, нежный LOVE, освежающий FRESH и загадочный MAGIC.",
        fact: "ФАКТ: на разработку одной коллекции уходит до 30 дегустаций!",
        photo: "images/about-step1.jpg",
        caption: "4 авторские вселенные вкуса"
      },
      {
        badge: "ЭТАП 02 • ИНГРЕДИЕНТЫ",
        heading: "Отбираем спелые фрукты и мягкий пектин",
        text: "Мы сотрудничаем с проверенными кондитерами и используем натуральные фруктовые соки манго, клубники, лайма и голубики, чтобы вкус был ярким и настоящим.",
        fact: "ФАКТ: в каждой пачке — концентрированный ягодный и цитрусовый сок.",
        photo: "images/about-step2.jpg",
        caption: "Только сочные натуральные вкусы"
      },
      {
        badge: "ЭТАП 03 • ФОРМА И ТЕКСТУРА",
        heading: "Отливаем 3D-планеты, мишек и кислые ленты",
        text: "Нам важно, чтобы мармелад радовал ещё до первого укуса: глянцевые мишки, объёмные космические планеты и хрустящая сахарная посыпка с приятной кислинкой.",
        fact: "ФАКТ: наши 3D-планеты собираются в две половинки с фруктовой начинкой.",
        photo: "images/about-step3.jpg",
        caption: "Уникальные 3D-формы и текстуры"
      },
      {
        badge: "ЭТАП 04 • ЗАБОТА",
        heading: "Собираем боксы и отправляем радость",
        text: "Каждую коробочку мы упаковываем вручную, добавляем фирменные открытки и следим, чтобы сладости приехали свежими и целыми.",
        fact: "ФАКТ: 8 из 10 боксов покупатели заказывают в подарок друзьям!",
        photo: "images/about-step4.jpg",
        caption: "Сделано с любовью для тебя"
      }
    ];

    // Обновление счётчика корзины из localStorage
    function syncCartBadge() {
      try {
        var savedCart = localStorage.getItem("sweetverse_cart");
        if (savedCart) {
          var cartObj = JSON.parse(savedCart);
          var total = 0;
          var keys = Object.keys(cartObj);
          for (var i = 0; i < keys.length; i++) {
            total = total + cartObj[keys[i]];
          }
          document.getElementById("cartCountBadge").textContent = String(total);
        }
      } catch (err) {
        // Игнорируем ошибку хранилища
      }
    }

    // Отображение выбранного этапа маршрута
    function showStoryStep(stepIndex) {
      var step = STORY_STEPS[stepIndex];
      if (!step) {
        return;
      }
      document.getElementById("stageBadge").textContent = step.badge;
      document.getElementById("stageHeading").textContent = step.heading;
      document.getElementById("stageText").textContent = step.text;
      document.getElementById("stageFact").textContent = step.fact;
      document.getElementById("stagePhoto").src = step.photo;
      document.getElementById("stageCaption").textContent = step.caption;
    }

    // Подключение кликов по шагам маршрута
    function initAboutPage() {
      var stepButtons = document.querySelectorAll("#journeyTabs .journey-step-btn");
      for (var i = 0; i < stepButtons.length; i++) {
        stepButtons[i].addEventListener("click", function () {
          var index = Number(this.getAttribute("data-step"));
          for (var j = 0; j < stepButtons.length; j++) {
            stepButtons[j].classList.remove("active");
          }
          this.classList.add("active");
          showStoryStep(index);
        });
      }
    }

    syncCartBadge();
    initAboutPage();