  const btn = document.getElementById("scrollTopBtn");

  window.addEventListener("scroll", () => {
    btn.style.display = window.scrollY > 200 ? "flex" : "none";
  });

  btn.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  // Hover effect: darker black
  btn.addEventListener("mouseenter", () => {
    btn.style.background = "rgba(0,0,0,0.6)";
  });
  btn.addEventListener("mouseleave", () => {
    btn.style.background = "rgba(0,0,0,0.4)";
  });
