(function () {
  var dialog = document.getElementById("lightbox");
  var img = document.getElementById("lb-img");
  var caption = document.getElementById("lb-caption");
  var count = document.getElementById("lb-count");
  var links = Array.prototype.slice.call(document.querySelectorAll("[data-lightbox]"));
  var index = 0;
  var swipe = null;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fine = window.matchMedia("(pointer: fine)").matches;

  function show(next) {
    if (!links.length || !img) return;
    index = (next + links.length) % links.length;
    var item = links[index];
    img.classList.remove("is-shown");
    img.src = item.getAttribute("data-full");
    img.width = Number(item.getAttribute("data-w"));
    img.height = Number(item.getAttribute("data-h"));
    img.alt = item.getAttribute("data-alt") || "";
    caption.textContent = item.getAttribute("data-caption") || "";
    count.textContent = index + 1 + " / " + links.length;
    window.requestAnimationFrame(function () {
      img.classList.add("is-shown");
    });
  }

  if (dialog && typeof dialog.showModal === "function") {
    document.addEventListener("click", function (event) {
      var link = event.target.closest("[data-lightbox]");
      if (!link) return;
      event.preventDefault();
      show(links.indexOf(link));
      if (!dialog.open) dialog.showModal();
    });

    dialog.querySelector("[data-close]").addEventListener("click", function () {
      dialog.close();
    });
    dialog.querySelector("[data-prev]").addEventListener("click", function () {
      show(index - 1);
    });
    dialog.querySelector("[data-next]").addEventListener("click", function () {
      show(index + 1);
    });

    dialog.addEventListener("keydown", function (event) {
      if (event.key === "ArrowRight") {
        event.preventDefault();
        show(index + 1);
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        show(index - 1);
      }
    });

    dialog.addEventListener("click", function (event) {
      if (event.target.closest("button, a, img, figcaption, .lb__top, .lb__nav")) return;
      dialog.close();
    });

    dialog.addEventListener(
      "pointerdown",
      function (event) {
        if (event.pointerType !== "touch") return;
        if (event.target.closest("button")) {
          swipe = null;
          return;
        }
        swipe = event.clientX;
      },
      { passive: true }
    );

    dialog.addEventListener(
      "pointerup",
      function (event) {
        if (swipe == null || event.pointerType !== "touch") return;
        var delta = event.clientX - swipe;
        swipe = null;
        if (Math.abs(delta) < 48) return;
        show(index + (delta < 0 ? 1 : -1));
      },
      { passive: true }
    );
  }

  document.querySelectorAll("[data-letters]").forEach(function (el) {
    var text = el.textContent;
    el.setAttribute("aria-label", text);
    el.textContent = "";
    Array.prototype.forEach.call(text, function (ch, i) {
      var span = document.createElement("span");
      span.className = "char";
      span.textContent = ch;
      span.style.setProperty("--i", String(i));
      span.setAttribute("aria-hidden", "true");
      el.appendChild(span);
    });
  });

  [".features__list li", ".facts li", ".gallery__item", ".legend li", ".specs tr"].forEach(function (selector) {
    document.querySelectorAll(selector).forEach(function (el, i) {
      el.style.setProperty("--d", i * 75 + "ms");
    });
  });

  var bar = document.querySelector(".progress__bar");
  var parallaxImgs = Array.prototype.slice.call(document.querySelectorAll("[data-parallax]"));
  var ticking = false;

  function onScroll() {
    if (!bar && !parallaxImgs.length) return;
    var doc = document.documentElement;
    var max = doc.scrollHeight - window.innerHeight;
    var p = max > 0 ? window.scrollY / max : 0;
    if (bar) bar.style.width = Math.min(100, Math.max(0, p * 100)).toFixed(2) + "%";

    if (!reduce) {
      parallaxImgs.forEach(function (image) {
        var host = image.closest(".frame") || image.parentElement;
        if (!host) return;
        var rect = host.getBoundingClientRect();
        var mid = rect.top + rect.height / 2 - window.innerHeight / 2;
        var shift = Math.max(-18, Math.min(18, mid * -0.04));
        image.style.transform = "translate3d(0, " + shift.toFixed(2) + "px, 0) scale(1.1)";
      });
    }
  }

  function requestScroll() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(function () {
      onScroll();
      ticking = false;
    });
  }

  window.addEventListener("scroll", requestScroll, { passive: true });
  window.addEventListener("resize", requestScroll);
  onScroll();

  if (!reduce && fine) {
    document.querySelectorAll("[data-tilt]").forEach(function (el) {
      var currentX = 0;
      var currentY = 0;
      var targetX = 0;
      var targetY = 0;
      var raf = 0;

      function loop() {
        currentX += (targetX - currentX) * 0.12;
        currentY += (targetY - currentY) * 0.12;
        el.style.transform =
          "perspective(900px) rotateX(" +
          currentY.toFixed(2) +
          "deg) rotateY(" +
          currentX.toFixed(2) +
          "deg)";
        if (Math.abs(targetX - currentX) > 0.01 || Math.abs(targetY - currentY) > 0.01) {
          raf = window.requestAnimationFrame(loop);
        } else {
          raf = 0;
        }
      }

      el.addEventListener("pointermove", function (event) {
        var rect = el.getBoundingClientRect();
        var x = (event.clientX - rect.left) / rect.width - 0.5;
        var y = (event.clientY - rect.top) / rect.height - 0.5;
        targetX = x * 7;
        targetY = y * -7;
        if (!raf) raf = window.requestAnimationFrame(loop);
      });

      el.addEventListener("pointerleave", function () {
        targetX = 0;
        targetY = 0;
        if (!raf) raf = window.requestAnimationFrame(loop);
      });
    });
  }

  var nodes = Array.prototype.slice.call(document.querySelectorAll("[data-reveal]"));
  if (reduce || !("IntersectionObserver" in window)) {
    nodes.forEach(function (node) {
      node.classList.add("is-in");
    });
    return;
  }

  var observer = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-in");
        observer.unobserve(entry.target);
      });
    },
    { threshold: 0, rootMargin: "0px 0px -8% 0px" }
  );

  nodes.forEach(function (node) {
    var rect = node.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.92 && rect.bottom > 0) {
      window.requestAnimationFrame(function () {
        window.requestAnimationFrame(function () {
          node.classList.add("is-in");
        });
      });
    } else {
      observer.observe(node);
    }
  });
})();
