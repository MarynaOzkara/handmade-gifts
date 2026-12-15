var _oqStep = 0;
var _oqAnswers = [];
var OQ_URL =
  "https://vabcrkeaboessvcqsexp.supabase.co/functions/v1/quiz-notify";
var OQ_KEY = "sb_publishable_xxMv73seH3m6lP2dkPQPIg_DZZqOASj";
function openOrderQuiz() {
  _oqStep = 0;
  _oqAnswers = [];
  var steps = ["oqs0", "oqs1", "oqs2", "oqs3", "oqs-ok"];
  steps.forEach(function (id) {
    var el = document.getElementById(id);
    if (el) {
      el.classList.remove("oq-show");
    }
  });
  var s0 = document.getElementById("oqs0");
  if (s0) s0.classList.add("oq-show");
  _oqDots();
  _oqNav();
  var ov = document.getElementById("orderQuizOverlay");
  ov.style.display = "flex";
  document.body.style.overflow = "hidden";
}
function closeOrderQuiz() {
  document.getElementById("orderQuizOverlay").style.display = "none";
  document.body.style.overflow = "";
}
function handleOQClick(e) {
  if (e.target === document.getElementById("orderQuizOverlay"))
    closeOrderQuiz();
}
function oqSel(step, btn) {
  document.querySelectorAll("#oqs" + step + " .oq-opt").forEach(function (b) {
    b.classList.remove("oq-sel");
  });
  btn.classList.add("oq-sel");
  var qEl = document.querySelector("#oqs" + step + " .quiz-step-title");
  var aEl = btn.querySelector("span");
  _oqAnswers[step] = {
    q: qEl ? qEl.textContent.trim() : "Питання " + (step + 1),
    a: aEl ? aEl.textContent.trim() : btn.textContent.trim(),
  };
  setTimeout(function () {
    _oqStep = step + 1;
    _oqShowStep();
  }, 280);
}
function oqBack() {
  if (_oqStep > 0) {
    _oqStep--;
    _oqShowStep();
  }
}
function _oqShowStep() {
  var ids = ["oqs0", "oqs1", "oqs2", "oqs3"];
  ids.forEach(function (id, i) {
    var el = document.getElementById(id);
    if (el) el.classList.toggle("oq-show", i === _oqStep);
  });
  _oqDots();
  _oqNav();
}
function _oqDots() {
  var dots = document.querySelectorAll("#oqDots .oq-dot");
  dots.forEach(function (d, i) {
    d.classList.toggle("oq-dot-a", i === _oqStep);
    d.setAttribute("aria-current", i === _oqStep ? "step" : "false");
  });
}
function _oqNav() {
  var bk = document.getElementById("oqBackBtn");
  if (bk) bk.style.display = _oqStep > 0 ? "inline-block" : "none";
}
function oqSubmit() {
  var name = ((document.getElementById("oqName") || {}).value || "").trim();
  var phone = ((document.getElementById("oqPhone") || {}).value || "").trim();
  var social = ((document.getElementById("oqSocial") || {}).value || "").trim();
  if (!name || !phone) {
    showToast("Будь ласка, заповніть ім&#39;я і телефон");
    return;
  }

  var btn = document.querySelector("#oqs3 .btn-primary");
  var oldLabel = btn ? btn.innerHTML : "";
  if (btn) {
    btn.disabled = true;
    btn.textContent = "Відправляємо...";
  }

  fetch(OQ_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + OQ_KEY,
      apikey: OQ_KEY,
    },
    body: JSON.stringify({
      name: name,
      phone: phone,
      social: social,
      answers: _oqAnswers.filter(Boolean),
      website: (document.getElementById("oqWebsite") || {}).value || "",
    }),
  })
    .then(function (res) {
      if (!res.ok) throw new Error("HTTP " + res.status);
      return res.json();
    })
    .then(function (data) {
      if (!data.ok) throw new Error(data.error || "error");
      _oqShowDone();
    })
    .catch(function (err) {
      console.error("[quiz]", err);
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = oldLabel;
      }
      showToast("Не вдалося відправити заявку. Спробуйте ще раз.", 5000);
    });
}
function _oqShowDone() {
  ["oqs0", "oqs1", "oqs2", "oqs3"].forEach(function (id) {
    var el = document.getElementById(id);
    if (el) el.classList.remove("oq-show");
  });
  var nav = document.getElementById("oqNav");
  if (nav) nav.style.display = "none";
  var ok = document.getElementById("oqs-ok");
  if (ok) ok.classList.add("oq-show");
  var dots = document.querySelectorAll("#oqDots .oq-dot");
  dots.forEach(function (d, i) {
    d.classList.toggle("oq-dot-a", i === 3);
    d.setAttribute("aria-current", i === 3 ? "step" : "false");
  });
}
