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

  // Fichas de productos y asociación con el inventario de insumos
  const PRODUCT_KEY = "milDetalles.productos.v1";
  const productForm = document.getElementById("productForm");
  const materialsContainer = document.getElementById("productMaterials");
  const addMaterialButton = document.getElementById("addMaterial");
  const productPreview = document.getElementById("productCostPreview");
  const productHelp = document.getElementById("materialsHelp");
  const productTable = document.getElementById("productTableBody");
  const productSearch = document.getElementById("productSearch");
  let products = [];
  try { const saved = JSON.parse(localStorage.getItem(PRODUCT_KEY) || "[]"); products = Array.isArray(saved) ? saved : []; } catch { products = []; }
  function saveProducts(){localStorage.setItem(PRODUCT_KEY,JSON.stringify(products));}
  function currentSupplies(){try{const list=JSON.parse(localStorage.getItem(STORAGE_KEY)||"[]");return Array.isArray(list)?list:[];}catch{return [];}}
  function productMoney(value){return new Intl.NumberFormat("es-CL",{style:"currency",currency:"CLP",maximumFractionDigits:2}).format(value||0);}
  function addMaterialRow(selectedId="",amount=""){
    const suppliesNow=currentSupplies();
    const row=document.createElement("div");row.className="product-material-row";
    const label=document.createElement("label");label.textContent="Insumo";
    const select=document.createElement("select");select.className="material-select";
    const empty=document.createElement("option");empty.value="";empty.textContent=suppliesNow.length?"Selecciona un insumo":"No hay insumos registrados";select.appendChild(empty);
    suppliesNow.forEach(item=>{const option=document.createElement("option");option.value=item.id;option.textContent=`${item.name} · ${productMoney(item.unitCost)}/${item.unit}`;select.appendChild(option);});
    select.value=selectedId;label.appendChild(select);
    const quantityLabel=document.createElement("label");quantityLabel.textContent="Cantidad utilizada";
    const quantity=document.createElement("input");quantity.type="number";quantity.min="0.0001";quantity.step="any";quantity.placeholder="Ej. 1";quantity.className="material-quantity";quantity.value=amount;quantityLabel.appendChild(quantity);
    const remove=document.createElement("button");remove.type="button";remove.className="remove-material";remove.textContent="Quitar";remove.addEventListener("click",()=>{row.remove();updateProductCost();});
    row.append(label,quantityLabel,remove);materialsContainer.appendChild(row);
    select.addEventListener("change",updateProductCost);quantity.addEventListener("input",updateProductCost);
    updateProductCost();
  }
  function readMaterialRows(){
    const list=currentSupplies();
    return [...materialsContainer.querySelectorAll(".product-material-row")].map(row=>{
      const id=row.querySelector(".material-select").value;
      const amount=Number(row.querySelector(".material-quantity").value);
      const supply=list.find(item=>item.id===id);
      return supply&&amount>0?{supplyId:supply.id,name:supply.name,unit:supply.unit,quantity:amount,unitCost:Number(supply.unitCost),cost:amount*Number(supply.unitCost)}:null;
    }).filter(Boolean);
  }
  function updateProductCost(){
    const chosen=readMaterialRows();const total=chosen.reduce((sum,item)=>sum+item.cost,0);
    productPreview.textContent=productMoney(total);
    productHelp.textContent=currentSupplies().length?"El costo se calcula usando el costo unitario de cada insumo.":"Primero registra insumos en el módulo Insumos para poder asociarlos a tus productos.";
  }
  function renderProducts(){
    const term=(productSearch.value||"").trim().toLocaleLowerCase("es-CL");
    const filtered=products.filter(item=>[item.name,item.category,item.description].join(" ").toLocaleLowerCase("es-CL").includes(term));
    productTable.innerHTML="";
    if(!filtered.length){const row=document.createElement("tr"),cell=document.createElement("td");cell.colSpan=6;cell.className="table-empty";cell.textContent=products.length?"No hay productos que coincidan con tu búsqueda.":"Aún no has creado productos.";row.appendChild(cell);productTable.appendChild(row);}
    else filtered.forEach(item=>{
      const row=document.createElement("tr");
      const values=[
        `<strong>${escapeHtml(item.name)}</strong><small>${escapeHtml(item.category)}</small>`,
        `${item.materials.length} material(es)<small>${escapeHtml(item.description||"Sin descripción")}</small>`,
        item.minutes?item.minutes+" min":"—",
        `<strong>${productMoney(item.materialCost)}</strong>`,
        item.salePrice?productMoney(item.salePrice):"—",
        `<button class="delete-supply" type="button" data-delete-product="${item.id}">Eliminar</button>`
      ];
      values.forEach(value=>{const cell=document.createElement("td");cell.innerHTML=value;row.appendChild(cell);});productTable.appendChild(row);
    });
    document.getElementById("productCount").textContent=products.length;
    document.getElementById("productSupplyCount").textContent=currentSupplies().length;
    document.getElementById("productMaterialTotal").textContent=productMoney(products.reduce((sum,item)=>sum+Number(item.materialCost||0),0));
    const dashboardCount=document.querySelector("#section-inicio .stats-grid .stat-card:nth-child(2)>strong");
    if(dashboardCount)dashboardCount.textContent=products.length;
  }
  addMaterialButton.addEventListener("click",()=>addMaterialRow());
  productForm.addEventListener("submit",event=>{
    event.preventDefault();
    const name=document.getElementById("productName").value.trim();
    if(!name)return;
    const materials=readMaterialRows();
    const materialCost=materials.reduce((sum,item)=>sum+item.cost,0);
    products.push({id:(crypto.randomUUID?crypto.randomUUID():String(Date.now())),name,category:document.getElementById("productCategory").value,description:document.getElementById("productDescription").value.trim(),materials,materialCost,minutes:Number(document.getElementById("productMinutes").value)||0,salePrice:Number(document.getElementById("productSalePrice").value)||0,createdAt:new Date().toISOString()});
    saveProducts();renderProducts();productForm.reset();materialsContainer.innerHTML="";addMaterialRow();updateProductCost();
  });
  productForm.addEventListener("reset",()=>setTimeout(()=>{materialsContainer.innerHTML="";addMaterialRow();updateProductCost();},0));
  productSearch.addEventListener("input",renderProducts);
  productTable.addEventListener("click",event=>{
    const button=event.target.closest("[data-delete-product]");if(!button)return;
    const item=products.find(product=>product.id===button.dataset.deleteProduct);
    if(!item||!confirm(`¿Eliminar el producto "${item.name}"?`))return;
    products=products.filter(product=>product.id!==item.id);saveProducts();renderProducts();
  });
  addMaterialRow();renderProducts();


  // Calculadora de costos basada en fichas de productos e insumos
  const costProductSelect=document.getElementById("costProduct");
  const laborRateInput=document.getElementById("laborRate");
  const overheadRateInput=document.getElementById("overheadRate");
  const profitRateInput=document.getElementById("profitRate");
  const priceMethodSelect=document.getElementById("priceMethod");
  const methodHelp=document.getElementById("methodHelp");
  const savePriceButton=document.getElementById("saveCalculatedPrice");
  let selectedCostProduct=null;
  let latestCostResult=null;
  function loadProductList(){try{const data=JSON.parse(localStorage.getItem(PRODUCT_KEY)||"[]");return Array.isArray(data)?data:[];}catch{return [];}}
  function refreshCostProducts(){
    const current=costProductSelect.value;
    const list=loadProductList();
    costProductSelect.innerHTML='<option value="">Selecciona un producto registrado</option>';
    list.forEach(product=>{const option=document.createElement("option");option.value=product.id;option.textContent=product.name;costProductSelect.appendChild(option);});
    if(list.some(product=>product.id===current))costProductSelect.value=current;
    updateCostCalculation();
  }
  function calculateCurrentMaterialCost(product){
    const stock=currentSupplies();
    return (product.materials||[]).reduce((sum,material)=>{
      const current=stock.find(item=>item.id===material.supplyId);
      const unitCost=current?Number(current.unitCost):Number(material.unitCost||0);
      return sum+Number(material.quantity||0)*unitCost;
    },0);
  }
  function updateCostCalculation(){
    const list=loadProductList();
    selectedCostProduct=list.find(product=>product.id===costProductSelect.value)||null;
    const help=document.getElementById("costProductHelp");
    if(!selectedCostProduct){
      help.textContent=list.length?"Selecciona un producto para ver su costo y calcular el precio.":"Primero crea un producto y agrega sus materiales en el módulo Productos.";
      ["resultMaterials","resultLabor","resultOverhead","resultTotal","resultProfit"].forEach(id=>document.getElementById(id).textContent=productMoney(0));
      document.getElementById("suggestedPrice").textContent=productMoney(0);
      document.getElementById("priceExplanation").textContent="Selecciona un producto para comenzar.";
      document.getElementById("resultExistingPrice").textContent="—";
      savePriceButton.disabled=true;latestCostResult=null;return;
    }
    help.textContent=`Producto seleccionado: ${selectedCostProduct.name}. Tiempo registrado: ${selectedCostProduct.minutes||0} minutos.`;
    const materials=calculateCurrentMaterialCost(selectedCostProduct);
    const labor=(Number(selectedCostProduct.minutes||0)/60)*Math.max(0,Number(laborRateInput.value)||0);
    const overheadBase=materials+labor;
    const overhead=overheadBase*(Math.max(0,Number(overheadRateInput.value)||0)/100);
    const total=materials+labor+overhead;
    const rate=Math.min(95,Math.max(0,Number(profitRateInput.value)||0));
    let price=total;
    if(priceMethodSelect.value==="margin"&&rate>0)price=total/(1-rate/100);
    else if(priceMethodSelect.value==="markup")price=total*(1+rate/100);
    const profit=price-total;
    document.getElementById("resultMaterials").textContent=productMoney(materials);
    document.getElementById("resultLabor").textContent=productMoney(labor);
    document.getElementById("resultOverhead").textContent=productMoney(overhead);
    document.getElementById("resultTotal").textContent=productMoney(total);
    document.getElementById("resultProfit").textContent=productMoney(profit);
    document.getElementById("suggestedPrice").textContent=productMoney(price);
    document.getElementById("resultExistingPrice").textContent=selectedCostProduct.salePrice?productMoney(selectedCostProduct.salePrice):"Sin registrar";
    methodHelp.textContent=priceMethodSelect.value==="markup"?"El porcentaje se suma directamente al costo total.":"El porcentaje representa la ganancia como parte del precio final.";
    document.getElementById("priceExplanation").textContent=priceMethodSelect.value==="markup"?`Costo total + ${rate}% de recargo.`:`Precio calculado para obtener un margen de ${rate}% sobre la venta.`;
    latestCostResult={productId:selectedCostProduct.id,materials,labor,overhead,total,price,profit};
    savePriceButton.disabled=false;
  }
  [laborRateInput,overheadRateInput,profitRateInput,priceMethodSelect].forEach(input=>input.addEventListener("input",updateCostCalculation));
  costProductSelect.addEventListener("change",updateCostCalculation);
  savePriceButton.addEventListener("click",()=>{
    if(!latestCostResult)return;
    const list=loadProductList();
    const index=list.findIndex(product=>product.id===latestCostResult.productId);
    if(index<0)return;
    list[index].salePrice=Math.round(latestCostResult.price);
    localStorage.setItem(PRODUCT_KEY,JSON.stringify(list));
    products=list;renderProducts();updateCostCalculation();
    savePriceButton.textContent="Precio guardado";
    setTimeout(()=>{savePriceButton.textContent="Guardar precio en producto";},1800);
  });
  refreshCostProducts();

  const initial = window.location.hash.replace("#","");
  showSection(labels[initial] ? initial : "inicio");
  renderSupplies(); updatePreview();
})();