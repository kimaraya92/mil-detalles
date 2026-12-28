(() => {
  const navButtons = document.querySelectorAll("[data-section]");
  const goButtons = document.querySelectorAll("[data-go]");
  const sections = document.querySelectorAll(".page-section");
  const breadcrumb = document.getElementById("breadcrumbCurrent");
  const sidebar = document.getElementById("sidebar");
  const scrim = document.getElementById("sidebarScrim");
  const mobileMenu = document.getElementById("mobileMenu");
  const labels = {inicio:"Inicio",insumos:"Insumos",productos:"Productos",costos:"Calculadora de costos",catalogo:"Catálogo",pedidos:"Pedidos",informes:"Informes",configuracion:"Configuración"};

  function showSection(name) {
    sections.forEach(section => section.classList.toggle("active", section.id === `section-${name}`));
    navButtons.forEach(button => button.classList.toggle("active", button.dataset.section === name));
    breadcrumb.textContent = labels[name] || "Inicio";
    sidebar.classList.remove("open"); scrim.classList.remove("show");
    window.location.hash = name;
  }
  navButtons.forEach(button => button.addEventListener("click", () => showSection(button.dataset.section)));
  goButtons.forEach(button => button.addEventListener("click", () => showSection(button.dataset.go)));
  mobileMenu.addEventListener("click", () => {sidebar.classList.toggle("open");scrim.classList.toggle("show");});
  scrim.addEventListener("click", () => {sidebar.classList.remove("open");scrim.classList.remove("show");});

  const STORAGE_KEY = "milDetalles.insumos.v1";
  const form = document.getElementById("supplyForm");
  const nameInput = document.getElementById("supplyName");
  const categoryInput = document.getElementById("supplyCategory");
  const providerInput = document.getElementById("supplyProvider");
  const formatInput = document.getElementById("supplyFormat");
  const quantityInput = document.getElementById("supplyQuantity");
  const unitInput = document.getElementById("supplyUnit");
  const priceInput = document.getElementById("supplyPrice");
  const notesInput = document.getElementById("supplyNotes");
  const preview = document.getElementById("unitCostPreview");
  const formula = document.getElementById("costFormula");
  const tableBody = document.getElementById("supplyTableBody");
  const search = document.getElementById("supplySearch");
  let supplies = loadSupplies();

  function loadSupplies() {
    try { const data = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"); return Array.isArray(data) ? data : []; }
    catch { return []; }
  }
  function saveSupplies() { localStorage.setItem(STORAGE_KEY, JSON.stringify(supplies)); }
  function money(value) { return new Intl.NumberFormat("es-CL",{style:"currency",currency:"CLP",maximumFractionDigits:2}).format(value); }
  function updatePreview() {
    const qty = Number(quantityInput.value), price = Number(priceInput.value);
    if (qty > 0 && price > 0) {
      preview.textContent = money(price / qty);
      formula.textContent = `${money(price)} ÷ ${qty.toLocaleString("es-CL")} ${unitInput.value} = costo por ${unitInput.value}`;
    } else {
      preview.textContent = money(0);
      formula.textContent = "Ingresa el contenido y el precio para calcularlo automáticamente.";
    }
  }
  [quantityInput,priceInput,unitInput].forEach(input => input.addEventListener("input",updatePreview));
  function renderSupplies() {
    const term = (search.value || "").trim().toLocaleLowerCase("es-CL");
    const visible = supplies.filter(item => [item.name,item.category,item.provider,item.format].join(" ").toLocaleLowerCase("es-CL").includes(term));
    tableBody.innerHTML = "";
    if (!visible.length) {
      const row = document.createElement("tr"), cell = document.createElement("td");
      cell.colSpan = 6; cell.className = "table-empty";
      cell.textContent = supplies.length ? "No hay insumos que coincidan con tu búsqueda." : "Aún no has registrado insumos.";
      row.appendChild(cell); tableBody.appendChild(row);
    } else {
      visible.forEach(item => {
        const row = document.createElement("tr");
        const cells = [
          `<strong>${escapeHtml(item.name)}</strong><small>${escapeHtml(item.category)}${item.notes ? " · " + escapeHtml(item.notes) : ""}</small>`,
          `${escapeHtml(item.format)}<small>${Number(item.quantity).toLocaleString("es-CL")} ${escapeHtml(item.unit)}</small>`,
          money(item.price),
          `<strong>${money(item.unitCost)}</strong><small>por ${escapeHtml(item.unit)}</small>`,
          escapeHtml(item.provider || "—"),
          `<button class="delete-supply" type="button" data-delete="${item.id}" aria-label="Eliminar ${escapeHtml(item.name)}">Eliminar</button>`
        ];
        cells.forEach(value => {const cell=document.createElement("td");cell.innerHTML=value;row.appendChild(cell);});
        tableBody.appendChild(row);
      });
    }
    document.getElementById("supplyCount").textContent = supplies.length;
    document.getElementById("categoryCount").textContent = new Set(supplies.map(item=>item.category)).size;
    document.getElementById("lastSupply").textContent = supplies.length ? new Date(supplies[supplies.length-1].createdAt).toLocaleDateString("es-CL") : "—";
    const dashboardCount = document.querySelector("#section-inicio .stats-grid .stat-card:first-child>strong");
    if (dashboardCount) dashboardCount.textContent = supplies.length;
  }
  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
  }
  form.addEventListener("submit", event => {
    event.preventDefault();
    const quantity = Number(quantityInput.value), price = Number(priceInput.value);
    if (!nameInput.value.trim() || !formatInput.value.trim() || quantity <= 0 || price <= 0) return;
    supplies.push({
      id: (crypto.randomUUID ? crypto.randomUUID() : String(Date.now())),
      name:nameInput.value.trim(),category:categoryInput.value,provider:providerInput.value.trim(),
      format:formatInput.value.trim(),quantity,unit:unitInput.value,price,unitCost:price/quantity,
      notes:notesInput.value.trim(),createdAt:new Date().toISOString()
    });
    saveSupplies(); renderSupplies(); form.reset(); updatePreview();
    nameInput.focus();
  });
  form.addEventListener("reset", () => setTimeout(updatePreview,0));
  tableBody.addEventListener("click", event => {
    const button = event.target.closest("[data-delete]");
    if (!button) return;
    const item = supplies.find(supply => supply.id === button.dataset.delete);
    if (!item || !confirm(`¿Eliminar el insumo "${item.name}"?`)) return;
    supplies = supplies.filter(supply => supply.id !== item.id); saveSupplies(); renderSupplies();
  });
  search.addEventListener("input",renderSupplies);
  const initial = window.location.hash.replace("#","");
  showSection(labels[initial] ? initial : "inicio");
  renderSupplies(); updatePreview();
})();