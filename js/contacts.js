function updateLiveStoreStatus() {
  var hour = new Date().getHours();
  var textEl = document.getElementById("liveStatusText");
  var dotEl = document.getElementById("statusDot");

  if (hour >= 10 && hour < 21) {
    textEl.textContent = "БАР СЕЙЧАС ОТКРЫТ • ДО 21:00";
    dotEl.classList.remove("closed");
  } else {
    textEl.textContent = "БАР СЕЙЧАС ЗАКРЫТ • ОТКРОЕМСЯ В 10:00";
    dotEl.classList.add("closed");
  }
}


function initFaqAccordion() {
  var questions = document.querySelectorAll(".faq-question");
  for (var i = 0; i < questions.length; i++) {
    questions[i].addEventListener("click", function () {
      this.parentElement.classList.toggle("open");
    });
  }
}

updateLiveStoreStatus();
initFaqAccordion();