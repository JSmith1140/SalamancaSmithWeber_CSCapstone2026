//handles nav sidebar toggle
const sidebar = document.getElementById("sidebar");
const menuToggle = document.getElementById("menuToggle");

menuToggle.addEventListener("click", () => {

  sidebar.classList.toggle("expanded");

  const isExpanded = sidebar.classList.contains("expanded");

  menuToggle.setAttribute("aria-expanded", isExpanded);

});
