const b = document.querySelector(".menu"), n = document.getElementById("nav");
b.addEventListener("click", () => {
  const open = n.classList.toggle("open");
  b.setAttribute("aria-expanded", open);
});
document.addEventListener("click", (e) => {
  if (!e.target.closest("#nav")) n.querySelectorAll("details[open]").forEach((d) => (d.open = false));
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") n.querySelectorAll("details[open]").forEach((d) => (d.open = false));
});
