(() => {
  const navButtons = document.querySelectorAll("[data-section]");
  const goButtons = document.querySelectorAll("[data-go]");
  const sections = document.querySelectorAll(".page-section");
  const breadcrumb = document.getElementById("breadcrumbCurrent");
  const sidebar = document.getElementById("sidebar");
  const scrim = document.getElementById("sidebarScrim");
  const mobileMenu = document.getElementById("mobileMenu");

  const labels = {
    inicio: "Inicio",
    insumos: "Insumos",
    productos: "Productos",
    costos: "Calculadora de costos",
    catalogo: "Catálogo",
    pedidos: "Pedidos",
    informes: "Informes",
    configuracion: "Configuración"
  };

  function showSection(name) {
    sections.forEach(section => section.classList.toggle("active", section.id === `section-${name}`));
    navButtons.forEach(button => button.classList.toggle("active", button.dataset.section === name));
    breadcrumb.textContent = labels[name] || "Inicio";
    sidebar.classList.remove("open");
    scrim.classList.remove("show");
    window.location.hash = name === "inicio" ? "inicio" : name;
  }

  navButtons.forEach(button => button.addEventListener("click", () => showSection(button.dataset.section)));
  goButtons.forEach(button => button.addEventListener("click", () => showSection(button.dataset.go)));

  mobileMenu.addEventListener("click", () => {
    sidebar.classList.toggle("open");
    scrim.classList.toggle("show");
  });
  scrim.addEventListener("click", () => {
    sidebar.classList.remove("open");
    scrim.classList.remove("show");
  });

  const initial = window.location.hash.replace("#", "");
  showSection(labels[initial] ? initial : "inicio");
})();
