(() => {
  document.documentElement.removeAttribute("data-vtab");
  document.querySelectorAll("[data-vsec]").forEach((el) => {
    el.removeAttribute("data-vsec");
    el.hidden = false;
    el.style.display = "";
  });
})();
