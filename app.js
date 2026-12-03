/* 스코어캐디 — landing behaviour
   1) header / reveal / mobile bar
   2) 사전 신청 폼 검증 + 구글폼 전송 (iframe POST, CORS 없이 동작)
   ------------------------------------------------------------- */

/* ===== 신청서 연결 설정 =====
   폼을 새로 만들면 아래 세 줄만 바꾸면 됩니다.
   formAction : 구글폼 formResponse 주소
   entries    : 문항별 entry ID (없는 항목은 null 로 두면 전송에서 빠집니다)
*/
const CONFIG = {
  mode: "googleForm",            // "googleForm" 이면 실제 전송, "local" 이면 전송 없이 안내만
  formAction: "https://docs.google.com/forms/d/e/1FAIpQLSci1NADBlYK1Dltlu_BM6ivqBlvUPsY_ckMsMDvt5pZCTrOhg/formResponse",
  formViewUrl: "https://docs.google.com/forms/d/e/1FAIpQLSci1NADBlYK1Dltlu_BM6ivqBlvUPsY_ckMsMDvt5pZCTrOhg/viewform",
  entries: {
    brand: "entry.1612880983",
    score: "entry.1696383193",
    curious: "entry.1896977172",
    price: "entry.460398537",
    email: "entry.34650126",
    consent: "entry.212339764",
  },
};

(function () {
  const hdr = document.getElementById("hdr");
  const mobar = document.getElementById("mobar");
  const form = document.getElementById("signup");
  const done = document.getElementById("done");
  const errBox = document.getElementById("formError");
  const submitBtn = document.getElementById("submitBtn");
  const emailInput = document.getElementById("email");
  const agree = document.getElementById("agree");
  const againBtn = document.getElementById("againBtn");
  const applySec = document.getElementById("apply");

  /* ---------- header shadow ---------- */
  const onScroll = () => {
    if (hdr) hdr.classList.toggle("is-scrolled", window.scrollY > 4);
  };
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  /* ---------- reveal ---------- */
  const revealTargets = document.querySelectorAll(".sec > .wrap, .card, .step, .honest li, .form");
  revealTargets.forEach((el) => el.classList.add("rv"));
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("is-in");
            io.unobserve(e.target);
          }
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.06 }
    );
    revealTargets.forEach((el) => io.observe(el));
  } else {
    revealTargets.forEach((el) => el.classList.add("is-in"));
  }

  /* ---------- mobile bottom bar ---------- */
  const formEl = document.getElementById("signup");
  if (mobar && formEl && window.matchMedia("(max-width: 720px)").matches) {
    mobar.hidden = false;
    let formVisible = false;
    let finished = false;

    const updateBar = () => {
      const past = window.scrollY > 420;
      mobar.classList.toggle("is-on", !finished && past && !formVisible);
    };

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(
        (entries) => {
          formVisible = entries.some((e) => e.isIntersecting);
          updateBar();
        },
        { threshold: 0.08 }
      ).observe(formEl);
    }
    window.addEventListener("scroll", updateBar, { passive: true });
    window.addEventListener("resize", updateBar, { passive: true });
    updateBar();
    mobar.__stop = () => {
      finished = true;
      mobar.classList.remove("is-on");
    };
  }

  /* ---------- helpers ---------- */
  const checked = (name) =>
    Array.from(form.querySelectorAll(`input[name="${name}"]:checked`)).map((i) => i.value);

  function markBad(el, bad) {
    el.classList.toggle("is-bad", !!bad);
  }

  function showError(msg) {
    errBox.textContent = msg;
    errBox.hidden = false;
  }
  function clearError() {
    errBox.hidden = true;
    errBox.textContent = "";
  }

  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/;

  function validate() {
    const data = {
      brand: checked("brand")[0] || "",
      score: checked("score")[0] || "",
      curious: checked("curious"),
      price: checked("price")[0] || "",
      email: (emailInput.value || "").trim(),
    };

    if (!data.brand) return { error: "주로 치는 곳을 하나 골라 주세요.", focus: 'input[name="brand"]' };
    if (!data.score) return { error: "평균 타수를 하나 골라 주세요.", focus: 'input[name="score"]' };
    if (!data.curious.length)
      return { error: "가장 궁금한 분석을 하나 이상 골라 주세요.", focus: 'input[name="curious"]' };
    if (!data.price) return { error: "출시되면 쓸 가격을 하나 골라 주세요.", focus: 'input[name="price"]' };
    if (!data.email) return { error: "출시 알림을 받을 이메일을 적어 주세요.", focus: "#email" };
    if (!EMAIL_RE.test(data.email))
      return { error: "이메일 주소를 다시 확인해 주세요.", focus: "#email" };
    if (!agree.checked) return { error: "출시 안내를 받는 데 동의해 주세요.", focus: "#agree" };

    return { data };
  }

  function postToGoogleForm(data) {
    const { formAction, entries } = CONFIG;
    const frame = document.getElementById("sink");
    const pipe = document.createElement("form");
    pipe.method = "POST";
    pipe.action = formAction;
    pipe.target = frame ? frame.name : "_blank";
    pipe.style.display = "none";

    const add = (name, value) => {
      if (!name) return;
      const input = document.createElement("input");
      input.type = "hidden";
      input.name = name;
      input.value = value;
      pipe.appendChild(input);
    };

    add(entries.brand, data.brand);
    add(entries.score, data.score);
    data.curious.forEach((v) => add(entries.curious, v));
    add(entries.price, data.price);
    add(entries.email, data.email);
    add(entries.consent, "동의해요");

    // 구글폼이 요구하는 기본 값
    add("fvv", "1");
    add("pageHistory", "0");
    if (entries.fvv === undefined) add("fbzx", "");

    document.body.appendChild(pipe);
    pipe.submit();
    setTimeout(() => pipe.remove(), 3000);
  }

  function finish(data, opts) {
    document.getElementById("doneEmail").textContent = data.email;
    form.hidden = true;
    done.hidden = false;

    const title = document.getElementById("doneTitle");
    const sub = document.getElementById("doneSub");
    if (title && opts && opts.title) title.textContent = opts.title;
    if (sub && opts && opts.sub) sub.textContent = opts.sub;

    const doneNote = document.getElementById("doneNote");
    if (doneNote && opts && opts.note) {
      doneNote.hidden = false;
      doneNote.innerHTML = opts.note;
    }

    if (mobar) {
      mobar.classList.remove("is-on");
      if (mobar.__stop) mobar.__stop();
    }
    done.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function buildMailto(data) {
    const lines = [
      "[스코어캐디] 출시 전 사전 신청",
      "",
      "주로 치는 곳: " + data.brand,
      "평균 타수: " + data.score,
      "궁금한 분석: " + data.curious.join(", "),
      "희망 가격: " + data.price,
      "알림 받을 이메일: " + data.email,
    ];
    return (
      "mailto:" + CONFIG.mailto +
      "?subject=" + encodeURIComponent("[스코어캐디] 사전 신청") +
      "&body=" + encodeURIComponent(lines.join("\n"))
    );
  }

  if (form) {
    // 메일 발송 모드일 때는 보내기 전에 어떻게 되는지 먼저 알려 줍니다
    if (CONFIG.mode === "mailto") {
      const note = form.querySelector(".form__note");
      if (note) {
        note.textContent =
          "신청하면 메일 앱에 내용이 채워져요. 보내기를 누르면 접수되고, 결제는 없어요.";
      }
    }

    form.addEventListener("submit", (ev) => {
      ev.preventDefault();
      clearError();
      markBad(emailInput, false);

      const result = validate();
      if (result.error) {
        if (result.focus === "#email") markBad(emailInput, true);
        showError(result.error);
        const target = form.querySelector(result.focus);
        if (target) {
          target.focus({ preventScroll: true });
          target.scrollIntoView({ behavior: "smooth", block: "center" });
        }
        return;
      }

      submitBtn.disabled = true;
      submitBtn.textContent = "보내는 중…";

      try {
        if (CONFIG.mode === "googleForm" && CONFIG.formAction) {
          postToGoogleForm(result.data);
          setTimeout(() => finish(result.data), 1100);
        } else if (CONFIG.mode === "mailto" && CONFIG.mailto) {
          const link = buildMailto(result.data);
          window.location.href = link;
          setTimeout(
            () => finish(result.data, {
              title: "메일만 보내면 끝나요",
              sub: "지금 열린 메일에서 보내기를 눌러 주세요.",
              note:
                '메일 앱이 안 열리면 <a href="' + link + '">여기를 눌러 주세요</a>.',
            }),
            600
          );
        } else {
          // 폼 주소가 아직 연결되지 않은 상태 (개발용)
          setTimeout(() => finish(result.data), 350);
        }
      } catch (e) {
        submitBtn.disabled = false;
        submitBtn.textContent = "신청하기";
        showError("전송에 실패했어요. 잠시 뒤 다시 시도해 주세요.");
      }
    });

    emailInput.addEventListener("input", () => markBad(emailInput, false));
  }

  if (againBtn) {
    againBtn.addEventListener("click", () => {
      done.hidden = true;
      form.hidden = false;
      submitBtn.disabled = false;
      submitBtn.textContent = "신청하기";
      form.querySelector('input[name="brand"]').focus({ preventScroll: true });
    });
  }})();
