(() => {
  const navButtons = document.querySelectorAll("[data-section]");
  const goButtons = document.querySelectorAll("[data-go]");
  const sections = document.querySelectorAll(".page-section");
  const breadcrumb = document.getElementById("breadcrumbCurrent");
  const sidebar = document.getElementById("sidebar");
  const scrim = document.getElementById("sidebarScrim");
  const mobileMenu = document.getElementById("mobileMenu");
  const labels = {inicio:"Inicio",insumos:"Insumos",productos:"Productos",empaques:"Empaques",costos:"Calculadora de costos",catalogo:"Catálogo",pedidos:"Pedidos",informes:"Informes",configuracion:"Configuración"};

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
  const usageYieldInput = document.getElementById("supplyUsageYield");
  const usageUnitInput = document.getElementById("supplyUsageUnit");
  const priceInput = document.getElementById("supplyPrice");
  const shippingInput = document.getElementById("supplyShipping");
  const notesInput = document.getElementById("supplyNotes");
  const preview = document.getElementById("unitCostPreview");
  const formula = document.getElementById("costFormula");
  const tableBody = document.getElementById("supplyTableBody");
  const search = document.getElementById("supplySearch");
  let supplies = loadSupplies();
  let editingSupplyId = null;

  function loadSupplies() {
    try { const data = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"); return Array.isArray(data) ? data : []; }
    catch { return []; }
  }
  function saveSupplies() { localStorage.setItem(STORAGE_KEY, JSON.stringify(supplies)); queueCloudBackup(); }
  function money(value) { return new Intl.NumberFormat("es-CL",{style:"currency",currency:"CLP",maximumFractionDigits:2}).format(value); }
  function updatePreview() {
    const qty = Number(quantityInput.value), price = Number(priceInput.value), shipping = Math.max(0,Number(shippingInput.value)||0), usageYield=Math.max(0,Number(usageYieldInput.value)||0);
    if (qty > 0 && price > 0 && usageYield > 0) {
      const landedTotal=price+shipping, totalUsageUnits=qty*usageYield;
      preview.textContent = money(landedTotal / totalUsageUnits);
      formula.textContent = `(${money(price)} compra + ${money(shipping)} envío) ÷ ${qty.toLocaleString("es-CL")} ${unitInput.value} × ${usageYield.toLocaleString("es-CL")} ${usageUnitInput.value} = costo por ${usageUnitInput.value}`;
    } else {
      preview.textContent = money(0);
      formula.textContent = "Ingresa el contenido y el precio para calcularlo automáticamente.";
    }
  }
  [quantityInput,priceInput,shippingInput,unitInput,usageYieldInput,usageUnitInput].forEach(input => input.addEventListener("input",updatePreview));
  usageUnitInput.addEventListener("change",updatePreview);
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
          `${money(item.price)}<small>Envío: ${money(item.shipping||0)}</small>`,
          `<strong>${money(item.unitCost)}</strong><small>por ${escapeHtml(item.unit)}</small>`,
          escapeHtml(item.provider || "—"),
          `<div class="supply-row-actions"><button class="edit-supply" type="button" data-edit="${item.id}" aria-label="Editar ${escapeHtml(item.name)}">Editar</button><button class="delete-supply" type="button" data-delete="${item.id}" aria-label="Eliminar ${escapeHtml(item.name)}">Eliminar</button></div>`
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
  const supplySubmitButton=form.querySelector('button[type="submit"]');
  const cancelSupplyEdit=document.getElementById("cancelSupplyEdit");
  function stopSupplyEdit(resetForm=true){
    editingSupplyId=null;
    supplySubmitButton.textContent="＋ Guardar insumo";
    cancelSupplyEdit.hidden=true;
    if(resetForm)form.reset();
    updatePreview();
  }
  function startSupplyEdit(item){
    editingSupplyId=item.id;
    nameInput.value=item.name||"";
    categoryInput.value=item.category||"Otros";
    providerInput.value=item.provider||"";
    formatInput.value=item.format||"";
    quantityInput.value=item.quantity??"";
    unitInput.value=item.purchaseUnit||item.unit||"unidad(es)";
    usageYieldInput.value=item.usageYield??1;
    usageUnitInput.value=item.usageUnit||item.unit||"unidad(es)";
    priceInput.value=item.price??"";
    shippingInput.value=item.shipping??0;
    notesInput.value=item.notes||"";
    supplySubmitButton.textContent="Guardar cambios";
    cancelSupplyEdit.hidden=false;
    updatePreview();
    form.scrollIntoView({behavior:"smooth",block:"start"});
    nameInput.focus({preventScroll:true});
  }
  const supplyFormStatus=document.createElement("p");
  supplyFormStatus.id="supplyFormStatus";
  supplyFormStatus.setAttribute("role","status");
  supplyFormStatus.style.cssText="margin:10px 0 0;font-size:13px;color:#7b285d;";
  form.querySelector(".form-actions").insertAdjacentElement("afterend",supplyFormStatus);
  form.addEventListener("input",()=>{supplyFormStatus.textContent="";});
  form.addEventListener("submit", event => {
    event.preventDefault();
    const quantity=Number(quantityInput.value),price=Number(priceInput.value),shipping=Math.max(0,Number(shippingInput.value)||0),usageYield=Number(usageYieldInput.value);
    if(!nameInput.value.trim()||!formatInput.value.trim()||!Number.isFinite(quantity)||quantity<=0||!Number.isFinite(price)||price<=0||!Number.isFinite(usageYield)||usageYield<=0){
      supplyFormStatus.textContent="Revisa los campos obligatorios: nombre, formato, contenido, unidades de uso y precio. Todos deben tener valores mayores que cero.";
      return;
    }
    const values={
      name:nameInput.value.trim(),category:categoryInput.value,provider:providerInput.value.trim(),
      format:formatInput.value.trim(),quantity,purchaseUnit:unitInput.value,usageYield,usageUnit:usageUnitInput.value,unit:usageUnitInput.value,price,shipping,unitCost:(price+shipping)/(quantity*usageYield),
      notes:notesInput.value.trim()
    };
    try{
      if(editingSupplyId){
        const index=supplies.findIndex(item=>item.id===editingSupplyId);
        if(index>=0)supplies[index]={...supplies[index],...values,updatedAt:new Date().toISOString()};
      }else{
        supplies.push({...values,id:(window.crypto&&window.crypto.randomUUID?window.crypto.randomUUID():String(Date.now())),createdAt:new Date().toISOString()});
      }
      saveSupplies();
      renderSupplies();
      stopSupplyEdit();
      supplyFormStatus.textContent="Insumo guardado correctamente.";
      nameInput.focus();
    }catch(error){
      supplyFormStatus.textContent="No se pudo guardar en este navegador. "+(error&&error.message?error.message:"Comprueba el almacenamiento del navegador.");
    }
  });
  form.addEventListener("reset",()=>setTimeout(()=>{if(editingSupplyId)stopSupplyEdit(false);updatePreview();},0));
  cancelSupplyEdit.addEventListener("click",()=>stopSupplyEdit());
  tableBody.addEventListener("click",event=>{
    const editButton=event.target.closest("[data-edit]");
    if(editButton){
      const item=supplies.find(supply=>supply.id===editButton.dataset.edit);
      if(item)startSupplyEdit(item);
      return;
    }
    const button=event.target.closest("[data-delete]");
    if(!button)return;
    const item=supplies.find(supply=>supply.id===button.dataset.delete);
    if(!item||!confirm("¿Eliminar el insumo \""+item.name+"\"?"))return;
    if(editingSupplyId===item.id)stopSupplyEdit();
    supplies=supplies.filter(supply=>supply.id!==item.id);saveSupplies();renderSupplies();
  });
  search.addEventListener("input",renderSupplies);

  // Fichas de productos y asociación con el inventario de insumos
  const PRODUCT_KEY = "milDetalles.productos.v1";
  const PACKAGING_KEY = "milDetalles.empaques.v1";
  let packagings=[];
  const productForm = document.getElementById("productForm");
  const materialsContainer = document.getElementById("productMaterials");
  const addMaterialButton = document.getElementById("addMaterial");
  const productPreview = document.getElementById("productCostPreview");
  const productHelp = document.getElementById("materialsHelp");
  const productTable = document.getElementById("productTableBody");
  const productSearch = document.getElementById("productSearch");
  let products = [];
  try { const saved = JSON.parse(localStorage.getItem(PRODUCT_KEY) || "[]"); products = Array.isArray(saved) ? saved : []; } catch { products = []; }
  function saveProducts(){localStorage.setItem(PRODUCT_KEY,JSON.stringify(products));queueCloudBackup();}
  function currentSupplies(){try{const list=JSON.parse(localStorage.getItem(STORAGE_KEY)||"[]");return Array.isArray(list)?list:[];}catch{return [];}}
  function productMoney(value){return new Intl.NumberFormat("es-CL",{style:"currency",currency:"CLP",maximumFractionDigits:2}).format(value||0);}
  function addMaterialRow(selectedId="",amount="",yieldCount="1"){
    const suppliesNow=currentSupplies();
    const row=document.createElement("div");row.className="product-material-row";
    const label=document.createElement("label");label.textContent="Insumo";
    const select=document.createElement("select");select.className="material-select";
    const empty=document.createElement("option");empty.value="";empty.textContent=suppliesNow.length?"Selecciona un insumo":"No hay insumos registrados";select.appendChild(empty);
    suppliesNow.forEach(item=>{const option=document.createElement("option");option.value=item.id;option.textContent=`${item.name} · ${productMoney(item.unitCost)}/${item.unit}`;select.appendChild(option);});
    select.value=selectedId;label.appendChild(select);
    const quantityLabel=document.createElement("label");quantityLabel.textContent="Cantidad utilizada";
    const quantity=document.createElement("input");quantity.type="number";quantity.min="0.0001";quantity.step="any";quantity.placeholder="Ej. 1";quantity.className="material-quantity";quantity.value=amount;quantityLabel.appendChild(quantity);
    const yieldLabel=document.createElement("label");yieldLabel.textContent="Unidades obtenidas";
    const yieldInput=document.createElement("input");yieldInput.type="number";yieldInput.min="1";yieldInput.step="1";yieldInput.value=yieldCount;yieldInput.className="material-yield";yieldLabel.appendChild(yieldInput);
    const remove=document.createElement("button");remove.type="button";remove.className="remove-material";remove.textContent="Quitar";remove.addEventListener("click",()=>{row.remove();updateProductCost();});
    row.append(label,quantityLabel,yieldLabel,remove);materialsContainer.appendChild(row);
    select.addEventListener("change",updateProductCost);quantity.addEventListener("input",updateProductCost);yieldInput.addEventListener("input",updateProductCost);
    updateProductCost();
  }
  function readMaterialRows(){
    const list=currentSupplies();
    return [...materialsContainer.querySelectorAll(".product-material-row")].map(row=>{
      const id=row.querySelector(".material-select").value;
      const amount=Number(row.querySelector(".material-quantity").value);
      const yieldCount=Math.max(1,Number(row.querySelector(".material-yield")?.value)||1);
      const supply=list.find(item=>item.id===id);
      return supply&&amount>0?{supplyId:supply.id,name:supply.name,unit:supply.unit,quantity:amount,yieldCount,unitCost:Number(supply.unitCost),cost:amount*Number(supply.unitCost)/yieldCount}:null;
    }).filter(Boolean);
  }
  function updateProductCost(){
    const chosen=readMaterialRows();const total=chosen.reduce((sum,item)=>sum+item.cost,0);
    const labelSupply=currentSupplies().find(item=>item.id===document.getElementById("productLabelSupply").value);
    const labelsYield=Math.max(1,Number(document.getElementById("productLabelsYield").value)||1);
    const labelsPerUnit=Math.max(0,Number(document.getElementById("productLabelsPerUnit").value)||0);
    const labelCost=labelSupply?(Number(labelSupply.unitCost)/labelsYield)*labelsPerUnit:0;
    document.getElementById("productLabelCost").textContent=productMoney(labelCost);
    productPreview.textContent=productMoney(total);
    const assignedPackaging=packagings.find(item=>item.id===document.getElementById("productPackaging").value);
    document.getElementById("productPackagingCost").textContent="Costo de empaque: "+productMoney(assignedPackaging?assignedPackaging.unitCost:0);
    if(typeof updatePresentationCosts==="function")updatePresentationCosts(total+labelCost+(assignedPackaging?Number(assignedPackaging.unitCost)||0:0));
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
    const packagingId=document.getElementById("productPackaging").value;
    const selectedPackaging=packagings.find(item=>item.id===packagingId)||null;
    const labelSupply=currentSupplies().find(item=>item.id===document.getElementById("productLabelSupply").value);
    const labelYield=Math.max(1,Number(document.getElementById("productLabelsYield").value)||1);
    const labelsPerUnit=Math.max(0,Number(document.getElementById("productLabelsPerUnit").value)||0);
    const labelCost=labelSupply?(Number(labelSupply.unitCost)/labelYield)*labelsPerUnit:0;
    const presentations=readProductPresentations(materialCost+labelCost+(selectedPackaging?Number(selectedPackaging.unitCost)||0:0));
    products.push({id:(crypto.randomUUID?crypto.randomUUID():String(Date.now())),name,category:document.getElementById("productCategory").value,description:document.getElementById("productDescription").value.trim(),materials,materialCost,packagingId:packagingId||"",packagingCost:selectedPackaging?Number(selectedPackaging.unitCost)||0:0,labelSupplyId:labelSupply?labelSupply.id:"",labelsYield:labelYield,labelsPerUnit,labelCost,presentations,minutes:Number(document.getElementById("productMinutes").value)||0,salePrice:Number(document.getElementById("productSalePrice").value)||0,createdAt:new Date().toISOString()});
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
  // Etiquetas y presentaciones configurables por producto.
  const labelSupplySelect=document.getElementById("productLabelSupply");
  function refreshLabelSupplies(){const selected=labelSupplySelect.value;labelSupplySelect.innerHTML="<option value=\"\">Sin etiquetas</option>";currentSupplies().forEach(item=>{const option=document.createElement("option");option.value=item.id;option.textContent=item.name+" · "+productMoney(item.unitCost)+"/"+item.unit;labelSupplySelect.appendChild(option);});labelSupplySelect.value=selected;}
  function addProductPresentation(quantity="",price=""){const row=document.createElement("div");row.className="product-material-row presentation-row";const qLabel=document.createElement("label");qLabel.textContent="Unidades en la presentación";const q=document.createElement("input");q.type="number";q.min="1";q.step="1";q.value=quantity;q.className="presentation-quantity";qLabel.appendChild(q);const pLabel=document.createElement("label");pLabel.textContent="Precio de venta (CLP)";const p=document.createElement("input");p.type="number";p.min="0";p.step="1";p.value=price;p.className="presentation-price";pLabel.appendChild(p);const cost=document.createElement("span");cost.className="presentation-cost";cost.textContent="Costo: $0";const remove=document.createElement("button");remove.type="button";remove.className="remove-material";remove.textContent="Quitar";remove.addEventListener("click",()=>row.remove());row.append(qLabel,pLabel,cost,remove);document.getElementById("productPresentations").appendChild(row);const update=()=>{const base=Number(productPreview.textContent.replace(/[^0-9,.-]/g,"").replace(/\./g,"").replace(",", "."))||0;cost.textContent="Completa el producto para calcular";};q.addEventListener("input",update);p.addEventListener("input",update);}
  function readProductPresentations(unitCost){return [...document.querySelectorAll("#productPresentations .presentation-row")].map(row=>({quantity:Math.max(1,Number(row.querySelector(".presentation-quantity").value)||1),salePrice:Math.max(0,Number(row.querySelector(".presentation-price").value)||0),unitCost:unitCost*Math.max(1,Number(row.querySelector(".presentation-quantity").value)||1)}));}
  document.getElementById("addProductPresentation").addEventListener("click",()=>addProductPresentation());
  [labelSupplySelect,document.getElementById("productLabelsYield"),document.getElementById("productLabelsPerUnit")].forEach(input=>input.addEventListener("input",updateProductCost));
  refreshLabelSupplies();addProductPresentation();
  // Módulo de empaques reutilizables.
  try{const data=JSON.parse(localStorage.getItem(PACKAGING_KEY)||"[]");packagings=Array.isArray(data)?data:[];}catch{packagings=[];}
  const packagingForm=document.getElementById("packagingForm");
  const packagingMaterials=document.getElementById("packagingMaterials");
  const packagingSelect=document.getElementById("productPackaging");
  function savePackagings(){localStorage.setItem(PACKAGING_KEY,JSON.stringify(packagings));queueCloudBackup();}
  function addPackagingMaterialRow(selectedId="",amount=""){
    const row=document.createElement("div");row.className="product-material-row";
    const label=document.createElement("label");label.textContent="Insumo";
    const select=document.createElement("select");select.className="packaging-material-select";
    const empty=document.createElement("option");empty.value="";empty.textContent=currentSupplies().length?"Selecciona un insumo":"No hay insumos registrados";select.appendChild(empty);
    currentSupplies().forEach(item=>{const option=document.createElement("option");option.value=item.id;option.textContent=`${item.name} · ${productMoney(item.unitCost)}/${item.unit}`;select.appendChild(option);});
    select.value=selectedId;label.appendChild(select);
    const qtyLabel=document.createElement("label");qtyLabel.textContent="Cantidad utilizada";
    const qty=document.createElement("input");qty.type="number";qty.min="0.0001";qty.step="any";qty.value=amount;qty.className="packaging-material-quantity";qtyLabel.appendChild(qty);
    const remove=document.createElement("button");remove.type="button";remove.className="remove-material";remove.textContent="Quitar";remove.addEventListener("click",()=>{row.remove();updatePackagingCost();});
    row.append(label,qtyLabel,remove);packagingMaterials.appendChild(row);select.addEventListener("change",updatePackagingCost);qty.addEventListener("input",updatePackagingCost);updatePackagingCost();
  }
  function readPackagingMaterials(){return [...packagingMaterials.querySelectorAll(".product-material-row")].map(row=>{const supply=currentSupplies().find(item=>item.id===row.querySelector(".packaging-material-select").value);const quantity=Number(row.querySelector(".packaging-material-quantity").value);return supply&&quantity>0?{supplyId:supply.id,name:supply.name,unit:supply.unit,quantity,unitCost:Number(supply.unitCost),cost:quantity*Number(supply.unitCost)}:null;}).filter(Boolean);}
  function updatePackagingCost(){const total=readPackagingMaterials().reduce((sum,item)=>sum+item.cost,0);const count=Math.max(1,Number(document.getElementById("packagingYield").value)||1);document.getElementById("packagingTotalCost").textContent=productMoney(total);document.getElementById("packagingUnitCost").textContent=productMoney(total/count);}
  function refreshPackagingSelect(){const selected=packagingSelect.value;packagingSelect.innerHTML="<option value=\"\">Sin empaque</option>";packagings.forEach(item=>{const option=document.createElement("option");option.value=item.id;option.textContent=item.name+" · "+productMoney(item.unitCost)+" c/u";packagingSelect.appendChild(option);});packagingSelect.value=selected;updateProductCost();}
  function renderPackagings(){const term=document.getElementById("packagingSearch").value.trim().toLocaleLowerCase("es-CL");const list=packagings.filter(item=>item.name.toLocaleLowerCase("es-CL").includes(term));const body=document.getElementById("packagingTableBody");body.innerHTML="";if(!list.length){const row=document.createElement("tr"),cell=document.createElement("td");cell.colSpan=6;cell.className="table-empty";cell.textContent=packagings.length?"No hay coincidencias.":"Aún no has creado empaques.";row.appendChild(cell);body.appendChild(row);}list.forEach(item=>{const row=document.createElement("tr");const vals=[`<strong>${escapeHtml(item.name)}</strong><small>${escapeHtml(item.description||"")}</small>`,(item.materials||[]).length+" material(es)",item.yieldCount,productMoney(item.totalCost),"<strong>"+productMoney(item.unitCost)+"</strong>",`<button class="delete-supply" type="button" data-delete-packaging="${item.id}">Eliminar</button>`];vals.forEach(value=>{const cell=document.createElement("td");cell.innerHTML=value;row.appendChild(cell);});body.appendChild(row);});refreshPackagingSelect();}
  document.getElementById("addPackagingMaterial").addEventListener("click",()=>addPackagingMaterialRow());
  document.getElementById("packagingYield").addEventListener("input",updatePackagingCost);
  packagingForm.addEventListener("submit",event=>{event.preventDefault();const name=document.getElementById("packagingName").value.trim();if(!name)return;const materials=readPackagingMaterials();const totalCost=materials.reduce((sum,item)=>sum+item.cost,0);const yieldCount=Math.max(1,Number(document.getElementById("packagingYield").value)||1);packagings.push({id:(crypto.randomUUID?crypto.randomUUID():String(Date.now())),name,description:document.getElementById("packagingDescription").value.trim(),materials,yieldCount,totalCost,unitCost:totalCost/yieldCount,createdAt:new Date().toISOString()});savePackagings();renderPackagings();packagingForm.reset();packagingMaterials.innerHTML="";addPackagingMaterialRow();});
  packagingForm.addEventListener("reset",()=>setTimeout(()=>{packagingMaterials.innerHTML="";addPackagingMaterialRow();updatePackagingCost();},0));
  document.getElementById("packagingSearch").addEventListener("input",renderPackagings);
  document.getElementById("packagingTableBody").addEventListener("click",event=>{const button=event.target.closest("[data-delete-packaging]");if(!button)return;const item=packagings.find(entry=>entry.id===button.dataset.deletePackaging);if(!item||!confirm("¿Eliminar el empaque "+item.name+"?"))return;packagings=packagings.filter(entry=>entry.id!==item.id);savePackagings();renderPackagings();});
  packagingSelect.addEventListener("change",updateProductCost);
  addPackagingMaterialRow();renderPackagings();


  // Calculadora de costos basada en fichas de productos e insumos
  const costProductSelect=document.getElementById("costProduct");
  const laborRateInput=document.getElementById("laborRate");
  const overheadRateInput=document.getElementById("overheadRate");
  const profitRateInput=document.getElementById("profitRate");
  const savedCostDefaults=(()=>{try{return JSON.parse(localStorage.getItem("milDetalles.configuracion.v1")||"{}");}catch{return {};}})();
  if(savedCostDefaults.laborRate!=null)laborRateInput.value=savedCostDefaults.laborRate;
  if(savedCostDefaults.overhead!=null)overheadRateInput.value=savedCostDefaults.overhead;
  if(savedCostDefaults.profit!=null)profitRateInput.value=savedCostDefaults.profit;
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
      return sum+(Number(material.quantity||0)*unitCost)/Math.max(1,Number(material.yieldCount)||1);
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
    const packaging=Number(selectedCostProduct.packagingCost)||0;
    const labels=Number(selectedCostProduct.labelCost)||0;
    const materialsWithExtras=materials+packaging+labels;
    const labor=(Number(selectedCostProduct.minutes||0)/60)*Math.max(0,Number(laborRateInput.value)||0);
    const overheadBase=materialsWithExtras+labor;
    const overhead=overheadBase*(Math.max(0,Number(overheadRateInput.value)||0)/100);
    const total=materialsWithExtras+labor+overhead;
    const rate=Math.min(95,Math.max(0,Number(profitRateInput.value)||0));
    let price=total;
    if(priceMethodSelect.value==="margin"&&rate>0)price=total/(1-rate/100);
    else if(priceMethodSelect.value==="markup")price=total*(1+rate/100);
    const profit=price-total;
    document.getElementById("resultMaterials").textContent=productMoney(materialsWithExtras);
    document.getElementById("resultLabor").textContent=productMoney(labor);
    document.getElementById("resultOverhead").textContent=productMoney(overhead);
    document.getElementById("resultTotal").textContent=productMoney(total);
    document.getElementById("resultProfit").textContent=productMoney(profit);
    document.getElementById("suggestedPrice").textContent=productMoney(price);
    document.getElementById("resultExistingPrice").textContent=selectedCostProduct.salePrice?productMoney(selectedCostProduct.salePrice):"Sin registrar";
    methodHelp.textContent=priceMethodSelect.value==="markup"?"El porcentaje se suma directamente al costo total.":"El porcentaje representa la ganancia como parte del precio final.";
    document.getElementById("priceExplanation").textContent=priceMethodSelect.value==="markup"?`Costo total + ${rate}% de recargo.`:`Precio calculado para obtener un margen de ${rate}% sobre la venta.`;
    latestCostResult={productId:selectedCostProduct.id,materials:materialsWithExtras,labor,overhead,total,price,profit};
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
    localStorage.setItem(PRODUCT_KEY,JSON.stringify(list));queueCloudBackup();
    products=list;renderProducts();updateCostCalculation();
    savePriceButton.textContent="Precio guardado";
    setTimeout(()=>{savePriceButton.textContent="Guardar precio en producto";},1800);
  });
  refreshCostProducts();


  // Catálogo: presentación de productos sin mostrar información interna
  const catalogSearch=document.getElementById("catalogSearch");
  const catalogList=document.getElementById("catalogProducts");
  const catalogPreview=document.getElementById("catalogPreview");
  function saveCatalogProducts(){localStorage.setItem(PRODUCT_KEY,JSON.stringify(products));queueCloudBackup();}
  function catalogText(value){return escapeHtml(value||"");}
  function renderCatalog(){
    const term=(catalogSearch.value||"").trim().toLocaleLowerCase("es-CL");
    const filtered=products.filter(item=>[item.name,item.category,item.description,item.catalogDescription].join(" ").toLocaleLowerCase("es-CL").includes(term));
    catalogList.innerHTML="";
    if(!filtered.length){
      const empty=document.createElement("div");empty.className="catalog-empty";
      empty.textContent=products.length?"No hay productos que coincidan con tu búsqueda.":"Todavía no tienes productos. Primero crea una ficha en el módulo Productos.";
      catalogList.appendChild(empty);
    } else filtered.forEach(product=>{
      const item=document.createElement("article");item.className="catalog-item";
      const thumb=document.createElement("div");thumb.className="catalog-thumb";
      if(product.catalogImage){const img=document.createElement("img");img.src=product.catalogImage;img.alt=product.name;thumb.appendChild(img);}else thumb.textContent="✿";
      const info=document.createElement("div");info.className="catalog-item-info";
      const name=document.createElement("strong");name.textContent=product.name;
      const category=document.createElement("small");category.textContent=product.category||"Sin categoría";
      const desc=document.createElement("p");desc.textContent=product.catalogDescription||product.description||"Agrega una descripción pensada para tus clientes.";
      const price=document.createElement("small");price.className="catalog-price";price.textContent=Number(product.salePrice)>0?productMoney(product.salePrice):"Precio pendiente";
      info.append(name,category,desc,price);
      const actions=document.createElement("div");actions.className="catalog-item-actions";
      const status=document.createElement("span");status.className=product.catalogVisible?"catalog-visible-tag":"catalog-hidden-tag";status.textContent=product.catalogVisible?"Visible":"Oculto";
      const controls=document.createElement("div");controls.className="catalog-action-row";
      const photoLabel=document.createElement("label");photoLabel.textContent=product.catalogImage?"Cambiar foto":"Agregar foto";
      const photoInput=document.createElement("input");photoInput.type="file";photoInput.accept="image/*";
      photoInput.addEventListener("change",()=>handleCatalogPhoto(product.id,photoInput.files[0]));
      photoLabel.appendChild(photoInput);
      const descButton=document.createElement("button");descButton.type="button";descButton.textContent="Editar descripción";
      descButton.addEventListener("click",()=>{const next=prompt("Descripción para tus clientes:",product.catalogDescription||product.description||"");if(next===null)return;product.catalogDescription=next.trim();saveCatalogProducts();renderCatalog();});
      const toggle=document.createElement("button");toggle.type="button";toggle.className="catalog-toggle";toggle.textContent=product.catalogVisible?"Ocultar":"Mostrar en catálogo";
      toggle.addEventListener("click",()=>{product.catalogVisible=!product.catalogVisible;saveCatalogProducts();renderCatalog();});
      controls.append(photoLabel,descButton,toggle);actions.append(status,controls);
      item.append(thumb,info,actions);catalogList.appendChild(item);
    });
    const visible=products.filter(item=>item.catalogVisible);
    document.getElementById("catalogTotal").textContent=products.length;
    document.getElementById("catalogVisible").textContent=visible.length;
    document.getElementById("catalogPhotos").textContent=products.filter(item=>item.catalogImage).length;
    catalogPreview.innerHTML="";
    if(!visible.length){const empty=document.createElement("p");empty.className="catalog-empty";empty.textContent="Activa al menos un producto para verlo aquí.";catalogPreview.appendChild(empty);}
    visible.forEach(product=>{
      const card=document.createElement("article");card.className="catalog-client-card";
      const media=document.createElement("div");media.className="catalog-client-image";
      if(product.catalogImage){const img=document.createElement("img");img.src=product.catalogImage;img.alt=product.name;media.appendChild(img);}else media.textContent="✿";
      const copy=document.createElement("div");copy.className="catalog-client-copy";
      const category=document.createElement("span");category.textContent=product.category||"";
      const title=document.createElement("h3");title.textContent=product.name;
      const description=document.createElement("p");description.textContent=product.catalogDescription||product.description||"";
      const price=document.createElement("strong");price.textContent=Number(product.salePrice)>0?productMoney(product.salePrice):"Consultar precio";
      copy.append(category,title,description,price);card.append(media,copy);catalogPreview.appendChild(card);
    });
  }
  function handleCatalogPhoto(productId,file){
    if(!file)return;
    if(!file.type.startsWith("image/")){alert("Selecciona un archivo de imagen.");return;}
    const reader=new FileReader();
    reader.onload=()=>{
      const image=new Image();
      image.onload=()=>{
        const scale=Math.min(1,800/Math.max(image.width,image.height));
        const canvas=document.createElement("canvas");
        canvas.width=Math.max(1,Math.round(image.width*scale));canvas.height=Math.max(1,Math.round(image.height*scale));
        canvas.getContext("2d").drawImage(image,0,0,canvas.width,canvas.height);
        const product=products.find(item=>item.id===productId);if(!product)return;
        product.catalogImage=canvas.toDataURL("image/jpeg",0.78);
        try{saveCatalogProducts();renderCatalog();}
        catch(error){alert("La fotografía es demasiado pesada para guardarla en este navegador. Prueba con una imagen más pequeña.");}
      };
      image.onerror=()=>alert("No se pudo abrir esa imagen.");
      image.src=reader.result;
    };
    reader.readAsDataURL(file);
  }
  catalogSearch.addEventListener("input",renderCatalog);
  renderCatalog();


  // Pedidos: registro de clientes, encargos, abonos y fechas de entrega
  const ORDER_KEY="milDetalles.pedidos.v1";
  const orderForm=document.getElementById("orderForm");
  const orderProduct=document.getElementById("orderProduct");
  const orderName=document.getElementById("orderName");
  const orderQuantity=document.getElementById("orderQuantity");
  const orderUnitPrice=document.getElementById("orderUnitPrice");
  const orderAdvance=document.getElementById("orderAdvance");
  const orderSearch=document.getElementById("orderSearch");
  const orderStatusFilter=document.getElementById("orderStatusFilter");
  const orderTable=document.getElementById("orderTableBody");
  let orders=[];
  try{const saved=JSON.parse(localStorage.getItem(ORDER_KEY)||"[]");orders=Array.isArray(saved)?saved:[];}catch{orders=[];}
  const ORDER_FOLIO_KEY="milDetalles.folioPedidos.v1";
  const RECEIPT_NUMBER_KEY="milDetalles.numeroBoletas.v1";
  function readCounter(key){const value=Number(localStorage.getItem(key));return Number.isSafeInteger(value)&&value>=0?value:0;}
  function writeCounter(key,value){localStorage.setItem(key,String(value));}
  let orderFolioCounter=readCounter(ORDER_FOLIO_KEY);
  let receiptNumberCounter=readCounter(RECEIPT_NUMBER_KEY);
  // Asigna folios a pedidos antiguos que aún no tenían numeración correlativa.
  orders.forEach(order=>{
    const existing=Number(order.folio);
    if(Number.isSafeInteger(existing)&&existing>0){orderFolioCounter=Math.max(orderFolioCounter,existing);}
    else{orderFolioCounter+=1;order.folio=orderFolioCounter;}
    const receipt=Number(order.receiptNumber);
    if(Number.isSafeInteger(receipt)&&receipt>0)receiptNumberCounter=Math.max(receiptNumberCounter,receipt);
  });
  writeCounter(ORDER_FOLIO_KEY,orderFolioCounter);
  writeCounter(RECEIPT_NUMBER_KEY,receiptNumberCounter);
  if(orders.some(order=>!order.folio))localStorage.setItem(ORDER_KEY,JSON.stringify(orders));
  function saveOrders(){localStorage.setItem(ORDER_KEY,JSON.stringify(orders));queueCloudBackup();}
  function formattedNumber(value){return String(value).padStart(4,"0");}
  function orderMoney(value){return productMoney(Number(value)||0);}
  function orderTotal(){return Math.max(0,Number(orderQuantity.value)||0)*Math.max(0,Number(orderUnitPrice.value)||0);}
  function updateOrderPreview(){
    const total=orderTotal(),advance=Math.max(0,Number(orderAdvance.value)||0);
    document.getElementById("orderTotalPreview").textContent=orderMoney(total);
    document.getElementById("orderBalancePreview").textContent=orderMoney(Math.max(0,total-advance));
  }
  function refreshOrderProducts(){
    const selected=orderProduct.value;
    orderProduct.innerHTML='<option value="">Pedido personalizado / otro</option>';
    products.forEach(product=>{const option=document.createElement("option");option.value=product.id;option.textContent=product.name;orderProduct.appendChild(option);});
    orderProduct.value=selected;
  }
  orderProduct.addEventListener("change",()=>{
    const product=products.find(item=>item.id===orderProduct.value);
    if(product){orderName.value=product.name;orderUnitPrice.value=Number(product.salePrice)||0;}
    updateOrderPreview();
  });
  [orderQuantity,orderUnitPrice,orderAdvance].forEach(input=>input.addEventListener("input",updateOrderPreview));
  orderForm.addEventListener("submit",event=>{
    event.preventDefault();
    const customer=document.getElementById("orderCustomer").value.trim();
    const name=orderName.value.trim(),quantity=Number(orderQuantity.value),unitPrice=Number(orderUnitPrice.value);
    const total=quantity*unitPrice,advance=Math.max(0,Number(orderAdvance.value)||0);
    if(!customer||!name||quantity<1||unitPrice<0)return;
    if(advance>total){alert("El abono no puede ser mayor que el total del pedido.");return;}
    orderFolioCounter+=1;writeCounter(ORDER_FOLIO_KEY,orderFolioCounter);
    orders.push({
      id:(crypto.randomUUID?crypto.randomUUID():String(Date.now())),
      folio:orderFolioCounter,
      customer,contact:document.getElementById("orderContact").value.trim(),
      productId:orderProduct.value||"",name,quantity,unitPrice,total,advance,balance:total-advance,
      orderDate:document.getElementById("orderDate").value||new Date().toISOString().slice(0,10),
      dueDate:document.getElementById("orderDueDate").value,
      status:document.getElementById("orderStatus").value,
      notes:document.getElementById("orderNotes").value.trim(),createdAt:new Date().toISOString()
    });
    saveOrders();renderOrders();orderForm.reset();
    document.getElementById("orderQuantity").value="1";document.getElementById("orderUnitPrice").value="0";document.getElementById("orderAdvance").value="0";
    updateOrderPreview();refreshOrderProducts();
  });
  orderForm.addEventListener("reset",()=>setTimeout(updateOrderPreview,0));
  function printOrderDocument(order,type){
    const popup=window.open("","_blank","width=850,height=900");
    if(!popup){alert("El navegador bloqueó la ventana del documento. Permite las ventanas emergentes para esta página e inténtalo nuevamente.");return;}
    const isReceipt=type==="comprobante";
    const title=isReceipt?"Comprobante de pedido":"Boleta informal";
    if(isReceipt&&!order.folio){orderFolioCounter+=1;order.folio=orderFolioCounter;writeCounter(ORDER_FOLIO_KEY,orderFolioCounter);saveOrders();}
    if(!isReceipt&&!order.receiptNumber){receiptNumberCounter+=1;order.receiptNumber=receiptNumberCounter;writeCounter(RECEIPT_NUMBER_KEY,receiptNumberCounter);saveOrders();}
    const folio=formattedNumber(order.folio||0);
    const receiptNumber=formattedNumber(order.receiptNumber||0);
    const date=order.orderDate?new Date(order.orderDate+"T12:00:00").toLocaleDateString("es-CL"):new Date().toLocaleDateString("es-CL");
    const due=order.dueDate?new Date(order.dueDate+"T12:00:00").toLocaleDateString("es-CL"):"No especificada";
    const safe=value=>escapeHtml(value==null?"":String(value));
    const rows=[["Producto / encargo",safe(order.name)],["Cantidad",String(Number(order.quantity)||0)],["Precio unitario",orderMoney(order.unitPrice)],["Total",orderMoney(order.total)]];
    const details=rows.map(pair=>"<tr><td>"+pair[0]+"</td><td>"+pair[1]+"</td></tr>").join("");
    const paymentRows="<div class=\"amount-line\"><span>Total del pedido</span><strong>"+orderMoney(order.total)+"</strong></div><div class=\"amount-line\"><span>Abono recibido</span><strong>"+orderMoney(order.advance)+"</strong></div><div class=\"amount-line balance\"><span>Saldo pendiente</span><strong>"+orderMoney(order.balance)+"</strong></div>";
    const notes=order.notes?"<section class=\"notes\"><b>Detalles y personalización</b><p>"+safe(order.notes)+"</p></section>":"";
    const contact=order.contact?"<p><b>Contacto:</b> "+safe(order.contact)+"</p>":"";
    const disclaimer=isReceipt?"Este documento confirma los datos del encargo registrados por MIL DETALLES. No constituye comprobante de pago ni documento tributario.":"Documento informativo de venta y pago. No es una boleta electrónica ni reemplaza un documento tributario autorizado por el SII.";
    const styles="*{box-sizing:border-box}body{font-family:Arial,sans-serif;color:#392740;margin:0;background:#f5f1f5;padding:28px}.sheet{max-width:720px;margin:0 auto;background:#fff;padding:42px;border:1px solid #eee4ec;border-radius:12px}.brand{display:flex;align-items:center;gap:18px;border-bottom:2px solid #f6d8e8;padding-bottom:20px}.brand img{width:104px;height:104px;object-fit:contain}.brand h1{font-family:Georgia,serif;font-size:25px;color:#b52c7b;margin:0 0 5px}.brand p{font-size:10px;letter-spacing:1px;margin:0;color:#766a7c}.doc-title{display:flex;justify-content:space-between;gap:15px;align-items:flex-start;margin:26px 0}.doc-title h2{font-size:20px;margin:0}.folio{font-size:11px;color:#8c7d91;text-align:right}.client{background:#fff6fa;padding:15px 17px;border-radius:9px;margin-bottom:20px;font-size:12px;line-height:1.8}.client p{margin:0}table{width:100%;border-collapse:collapse;margin:15px 0}td{padding:12px 9px;border-bottom:1px solid #eee8ef;font-size:12px}td:last-child{text-align:right;font-weight:600}.amounts{width:min(100%,360px);margin:18px 0 18px auto}.amount-line{display:flex;justify-content:space-between;padding:8px 0;font-size:12px;border-bottom:1px solid #eee8ef}.amount-line.balance{font-weight:700;color:#b52c7b;font-size:14px;border-top:2px solid #eaddea}.notes{margin:22px 0;padding:14px;background:#f8f5f9;border-radius:8px;font-size:12px;line-height:1.6}.notes p{margin:6px 0 0;white-space:pre-wrap}.meta{font-size:11px;line-height:1.8;color:#6e6274}.disclaimer{border-top:1px solid #eee8ef;padding-top:14px;margin-top:30px;font-size:9px;line-height:1.5;color:#95899a;text-align:center}.signature{margin-top:32px;text-align:center;font-family:Georgia,serif;font-style:italic;color:#a64c83}.actions{max-width:720px;margin:14px auto;display:flex;justify-content:flex-end;gap:8px}.actions button{border:0;border-radius:8px;padding:10px 15px;background:#f52d91;color:#fff;font-weight:600;cursor:pointer}.actions button.secondary{background:#eae3ed;color:#57495d}@media print{body{background:#fff;padding:0}.sheet{border:0;border-radius:0;padding:12mm;max-width:none}.actions{display:none}}@page{size:A4;margin:12mm}";
    const doc="<!DOCTYPE html><html lang=\"es\"><head><meta charset=\"UTF-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>"+title+" - MIL DETALLES</title><style>"+styles+"</style></head><body><main class=\"sheet\">"+
      "<header class=\"brand\"><img src=\"logo%20mil%20detalles.png\" alt=\"Logo MIL DETALLES\"><div><h1>"+safe(readSettings().businessName||"MIL DETALLES")+"</h1><p>"+safe(readSettings().descriptor||"REGALOS Y CREACIONES PERSONALIZADAS")+"</p><p style=\"margin-top:8px\">"+safe(readSettings().owner||"Por Kim")+"</p></div></header>"+
      "<section class=\"meta\">"+[readSettings().phone,readSettings().email,readSettings().instagram,readSettings().address].filter(Boolean).map(safe).join(" · ")+"</section>"+
      "<div class=\"doc-title\"><h2>"+title+"</h2><div class=\"folio\">Folio de pedido: "+folio+(isReceipt?"":"<br>N.º de boleta: "+receiptNumber)+"<br>Fecha: "+date+"</div></div>"+
      "<section class=\"client\"><p><b>Cliente:</b> "+safe(order.customer)+"</p>"+contact+"<p><b>Fecha de entrega:</b> "+due+"</p><p><b>Estado:</b> "+safe(order.status)+"</p></section>"+
      "<table><thead><tr><td><b>Detalle</b></td><td><b>Información</b></td></tr></thead><tbody>"+details+"</tbody></table>"+
      "<div class=\"amounts\">"+paymentRows+"</div>"+notes+"<p class=\"meta\">Gracias por preferir nuestras creaciones personalizadas.</p><div class=\"signature\">MIL DETALLES · Por Kim</div><footer class=\"disclaimer\">"+disclaimer+"</footer></main>"+
      "<div class=\"actions\"><button class=\"secondary\" onclick=\"window.close()\">Cerrar</button><button onclick=\"window.print()\">Imprimir / Guardar PDF</button></div></body></html>";
    popup.document.open();popup.document.write(doc);popup.document.close();
  }

  function renderOrders(){
    const term=(orderSearch.value||"").trim().toLocaleLowerCase("es-CL"),status=orderStatusFilter.value;
    const filtered=orders.filter(order=>(!status||order.status===status)&&[order.customer,order.contact,order.name,order.notes].join(" ").toLocaleLowerCase("es-CL").includes(term));
    orderTable.innerHTML="";
    if(!filtered.length){
      const row=document.createElement("tr"),cell=document.createElement("td");cell.colSpan=7;cell.className="table-empty";cell.textContent=orders.length?"No hay pedidos que coincidan con los filtros.":"Aún no has registrado pedidos.";row.appendChild(cell);orderTable.appendChild(row);
    }else filtered.slice().sort((a,b)=>(a.dueDate||"9999").localeCompare(b.dueDate||"9999")).forEach(order=>{
      const row=document.createElement("tr");
      const first=document.createElement("td");const title=document.createElement("strong");title.textContent=order.name;const customer=document.createElement("small");customer.textContent=order.customer+(order.contact?" · "+order.contact:"");first.append(title,customer);
      const due=document.createElement("td");due.textContent=order.dueDate?new Date(order.dueDate+"T12:00:00").toLocaleDateString("es-CL"):"Sin fecha";
      const total=document.createElement("td");total.textContent=orderMoney(order.total);
      const advance=document.createElement("td");advance.textContent=orderMoney(order.advance);
      const balance=document.createElement("td");balance.textContent=orderMoney(order.balance);if(order.balance>0)balance.className="order-due-soon";
      const statusCell=document.createElement("td");const select=document.createElement("select");select.className="order-status-select";
      ["Pendiente","En preparación","Listo para entregar","Entregado","Cancelado"].forEach(value=>{const option=document.createElement("option");option.value=value;option.textContent=value;select.appendChild(option);});
      select.value=order.status;select.addEventListener("change",()=>{order.status=select.value;saveOrders();renderOrders();});statusCell.appendChild(select);
      const actions=document.createElement("td");actions.className="order-row-actions";
      const receipt=document.createElement("button");receipt.type="button";receipt.className="order-document";receipt.textContent="Comprobante PDF";receipt.addEventListener("click",()=>printOrderDocument(order,"comprobante"));
      const informal=document.createElement("button");informal.type="button";informal.className="order-document";informal.textContent="Boleta informal";informal.addEventListener("click",()=>printOrderDocument(order,"boleta"));
      const remove=document.createElement("button");remove.type="button";remove.className="order-delete";remove.textContent="Eliminar";remove.addEventListener("click",()=>{if(!confirm("¿Eliminar este pedido?"))return;orders=orders.filter(item=>item.id!==order.id);saveOrders();renderOrders();});
      actions.append(receipt,informal,remove);
      row.append(first,due,total,advance,balance,statusCell,actions);orderTable.appendChild(row);
    });
    document.getElementById("orderCount").textContent=orders.length;
    document.getElementById("orderInProgress").textContent=orders.filter(item=>item.status==="En preparación").length;
    document.getElementById("orderBalance").textContent=orderMoney(orders.filter(item=>!["Entregado","Cancelado"].includes(item.status)).reduce((sum,item)=>sum+Number(item.balance||0),0));
    const dashboardOrders=document.querySelector("#section-inicio .stats-grid .stat-card:nth-child(3)>strong");
    if(dashboardOrders)dashboardOrders.textContent=orders.filter(item=>!["Entregado","Cancelado"].includes(item.status)).length;
  }
  orderSearch.addEventListener("input",renderOrders);
  orderStatusFilter.addEventListener("change",renderOrders);
  refreshOrderProducts();updateOrderPreview();renderOrders();


  // Informes: resumen de pedidos por fecha de ingreso
  const reportStart=document.getElementById("reportStart");
  const reportEnd=document.getElementById("reportEnd");
  const reportMoney=value=>productMoney(Number(value)||0);
  function renderReports(){
    const allOrders=(()=>{try{const data=JSON.parse(localStorage.getItem(ORDER_KEY)||"[]");return Array.isArray(data)?data:[];}catch{return [];}})();
    const start=reportStart.value,end=reportEnd.value;
    const filtered=allOrders.filter(order=>{
      const date=order.orderDate||String(order.createdAt||"").slice(0,10);
      return (!start||date>=start)&&(!end||date<=end);
    });
    const delivered=filtered.filter(order=>order.status==="Entregado");
    const active=filtered.filter(order=>!["Entregado","Cancelado"].includes(order.status));
    const sum=(list,key)=>list.reduce((total,item)=>total+Number(item[key]||0),0);
    document.getElementById("reportOrders").textContent=filtered.length;
    document.getElementById("reportOrdersNote").textContent=allOrders.length+" pedido(s) registrados en total";
    document.getElementById("reportSales").textContent=reportMoney(sum(delivered,"total"));
    document.getElementById("reportAdvances").textContent=reportMoney(sum(filtered,"advance"));
    document.getElementById("reportPending").textContent=reportMoney(sum(active,"balance"));
    const statusNames=["Pendiente","En preparación","Listo para entregar","Entregado","Cancelado"];
    const statusBox=document.getElementById("reportStatuses");statusBox.innerHTML="";
    statusNames.forEach(name=>{
      const count=filtered.filter(order=>order.status===name).length;
      const row=document.createElement("div");row.className="report-status-row";
      const label=document.createElement("span");label.textContent=name;
      const value=document.createElement("strong");value.textContent=count;
      const track=document.createElement("div");track.className="report-track";
      const fill=document.createElement("span");fill.style.width=(filtered.length?count/filtered.length*100:0)+"%";track.appendChild(fill);
      row.append(label,value,track);statusBox.appendChild(row);
    });
    const productBox=document.getElementById("reportProducts");productBox.innerHTML="";
    if(!products.length){const empty=document.createElement("p");empty.className="catalog-empty";empty.textContent="Aún no hay productos registrados.";productBox.appendChild(empty);}
    else products.forEach(product=>{
      const row=document.createElement("div");row.className="report-product-row";
      const label=document.createElement("span");label.textContent=product.name;
      const value=document.createElement("strong");value.textContent=reportMoney(product.salePrice);
      const note=document.createElement("small");note.textContent=product.category||"Sin categoría";
      row.append(label,value,note);productBox.appendChild(row);
    });
    const body=document.getElementById("reportTableBody");body.innerHTML="";
    if(!filtered.length){const row=document.createElement("tr"),cell=document.createElement("td");cell.colSpan=7;cell.className="table-empty";cell.textContent="No hay pedidos en el período seleccionado.";row.appendChild(cell);body.appendChild(row);}
    else filtered.slice().sort((a,b)=>(b.orderDate||"").localeCompare(a.orderDate||"")).forEach(order=>{
      const row=document.createElement("tr");
      [order.orderDate?new Date(order.orderDate+"T12:00:00").toLocaleDateString("es-CL"):"—",order.customer,order.name,order.status,reportMoney(order.total),reportMoney(order.advance),reportMoney(order.balance)].forEach(value=>{const cell=document.createElement("td");cell.textContent=value||"—";row.appendChild(cell);});
      body.appendChild(row);
    });
  }
  document.getElementById("refreshReports").addEventListener("click",renderReports);
  [reportStart,reportEnd].forEach(input=>input.addEventListener("change",renderReports));
  document.getElementById("printReports").addEventListener("click",()=>window.print());
  renderReports();

  // Configuración general del negocio y valores predeterminados
  const SETTINGS_KEY="milDetalles.configuracion.v1";
  const defaultSettings={businessName:"MIL DETALLES",descriptor:"REGALOS Y CREACIONES PERSONALIZADAS",owner:"Por Kim",phone:"",email:"",instagram:"",address:"",laborRate:0,overhead:0,profit:30};
  function readSettings(){try{return {...defaultSettings,...JSON.parse(localStorage.getItem(SETTINGS_KEY)||"{}")};}catch{return {...defaultSettings};}}
  function saveSettings(values){localStorage.setItem(SETTINGS_KEY,JSON.stringify({...readSettings(),...values}));queueCloudBackup();}
  const settings=readSettings();
  const settingsFields={settingBusinessName:"businessName",settingDescriptor:"descriptor",settingOwner:"owner",settingPhone:"phone",settingEmail:"email",settingInstagram:"instagram",settingAddress:"address",settingLaborRate:"laborRate",settingOverhead:"overhead",settingProfit:"profit"};
  Object.entries(settingsFields).forEach(([id,key])=>{const field=document.getElementById(id);if(field)field.value=settings[key]??"";});
  document.getElementById("settingsForm").addEventListener("submit",event=>{
    event.preventDefault();const values={};
    ["settingBusinessName","settingDescriptor","settingOwner","settingPhone","settingEmail","settingInstagram","settingAddress"].forEach(id=>{values[settingsFields[id]]=document.getElementById(id).value.trim();});
    saveSettings(values);const status=document.getElementById("settingsSaved");status.textContent="Datos guardados correctamente.";setTimeout(()=>status.textContent="",2500);
  });
  document.getElementById("costSettingsForm").addEventListener("submit",event=>{
    event.preventDefault();
    const values={laborRate:Math.max(0,Number(document.getElementById("settingLaborRate").value)||0),overhead:Math.max(0,Math.min(500,Number(document.getElementById("settingOverhead").value)||0)),profit:Math.max(0,Math.min(95,Number(document.getElementById("settingProfit").value)||0))};
    saveSettings(values);laborRateInput.value=values.laborRate;overheadRateInput.value=values.overhead;profitRateInput.value=values.profit;updateCostCalculation();
    const status=document.getElementById("costSettingsSaved");status.textContent="Preferencias guardadas y aplicadas a la calculadora.";setTimeout(()=>status.textContent="",3000);
  });

  // Respaldo automático en Google Drive mediante Google Apps Script
  const DRIVE_URL_KEY="milDetalles.driveUrl.v1";
  const DRIVE_TOKEN_KEY="milDetalles.driveToken.v1";
  let cloudBackupTimer=null;
  let cloudBackupBusy=false;
  let cloudBackupPending=false;
  function driveConnection(){return {url:(localStorage.getItem("milDetalles.driveUrl.v1")||"").trim(),token:(localStorage.getItem("milDetalles.driveToken.v1")||"").trim()};}
  function queueCloudBackup(){
    const connection=driveConnection();
    if(!connection.url||!connection.token)return;
    cloudBackupPending=true;
    clearTimeout(cloudBackupTimer);
    cloudBackupTimer=setTimeout(sendCloudBackup,2500);
  }
  function sendCloudBackup(){
    const connection=driveConnection();
    if(!connection.url||!connection.token||cloudBackupBusy)return;
    cloudBackupBusy=true;cloudBackupPending=false;
    try{
      const backup={};
      BACKUP_KEYS.forEach(key=>{const value=localStorage.getItem(key);if(value!==null)backup[key]=value;});
      const payload={token:connection.token,backup};
      let frame=document.getElementById("driveBackupFrame");
      if(!frame){frame=document.createElement("iframe");frame.name="driveBackupFrame";frame.id="driveBackupFrame";frame.hidden=true;document.body.appendChild(frame);}
      const form=document.createElement("form");
      form.method="POST";form.action=connection.url;form.target="driveBackupFrame";form.hidden=true;
      const field=document.createElement("input");field.type="hidden";field.name="payload";field.value=JSON.stringify(payload);
      form.appendChild(field);document.body.appendChild(form);
      backupStatus.textContent="Enviando copia de seguridad a Google Drive…";
      frame.onload=()=>{
        backupStatus.textContent="Solicitud de respaldo enviada. Revisa la carpeta de Drive para confirmar que el archivo se haya creado.";
        cloudBackupBusy=false;
        form.remove();
        if(cloudBackupPending)queueCloudBackup();
      };
      form.submit();
      setTimeout(()=>{if(cloudBackupBusy){cloudBackupBusy=false;form.remove();backupStatus.textContent="Se envió la solicitud. Comprueba en Drive si apareció un nuevo archivo de respaldo.";if(cloudBackupPending)queueCloudBackup();}},10000);
    }catch(error){
      cloudBackupBusy=false;
      backupStatus.textContent="No se pudo enviar el respaldo: "+(error.message||"error desconocido");
    }
  }
  const driveUrlInput=document.getElementById("driveBackupUrl");
  const driveTokenInput=document.getElementById("driveBackupToken");
  const saveDriveButton=document.getElementById("saveDriveConnection");
  const sendDriveButton=document.getElementById("sendDriveBackup");
  driveUrlInput.value=localStorage.getItem(DRIVE_URL_KEY)||"https://script.google.com/macros/s/AKfycbwrof9QTKJO5gsZSFd-OWSqE1cdzXOBr1Kzf42trwS0yu40uXtAAZBkvCuqeEX-ebBTIg/exec";
  driveTokenInput.value=localStorage.getItem(DRIVE_TOKEN_KEY)||"";
  saveDriveButton.addEventListener("click",()=>{
    const url=driveUrlInput.value.trim(),token=driveTokenInput.value.trim();
    if(url&&!/^https:\/\/script\.google\.com\/macros\/s\/.+\/exec$/.test(url)){backupStatus.textContent="La dirección debe ser la URL de implementación de Apps Script terminada en /exec.";return;}
    if(Boolean(url)!==Boolean(token)){backupStatus.textContent="Ingresa tanto la dirección como la clave de respaldo.";return;}
    localStorage.setItem(DRIVE_URL_KEY,url);localStorage.setItem(DRIVE_TOKEN_KEY,token);
    backupStatus.textContent=url?"Conexión guardada en este navegador. Se enviará un respaldo cuando cambies datos.":"Conexión con Drive desactivada.";
    if(url)sendCloudBackup();
  });
  sendDriveButton.addEventListener("click",()=>{
    const connection=driveConnection();
    if(!connection.url||!connection.token){backupStatus.textContent="Primero ingresa y guarda la dirección y la clave de Apps Script.";return;}
    sendCloudBackup();
  });

  // Respaldo y restauración de los datos guardados localmente
  const BACKUP_KEYS=["milDetalles.insumos.v1","milDetalles.productos.v1","milDetalles.empaques.v1","milDetalles.pedidos.v1","milDetalles.configuracion.v1","milDetalles.folioPedidos.v1","milDetalles.numeroBoletas.v1"];
  const backupStatus=document.getElementById("backupStatus");
  document.getElementById("exportBackup").addEventListener("click",()=>{
    try{
      const data={app:"MIL DETALLES",formatVersion:1,exportedAt:new Date().toISOString(),data:{}};
      BACKUP_KEYS.forEach(key=>{const value=localStorage.getItem(key);if(value!==null)data.data[key]=value;});
      queueCloudBackup();
      const blob=new Blob([JSON.stringify(data,null,2)],{type:"application/json;charset=utf-8"});
      const url=URL.createObjectURL(blob);
      const link=document.createElement("a");
      link.href=url;
      link.download="respaldo-mil-detalles-"+new Date().toISOString().slice(0,10)+".json";
      link.style.display="none";
      document.body.appendChild(link);
      link.click();
      link.remove();
      // Chrome necesita conservar la URL del archivo durante el inicio de la descarga.
      setTimeout(()=>URL.revokeObjectURL(url),60000);
      backupStatus.textContent="Se preparó el respaldo. Revisa las descargas de Chrome (Ctrl + J).";
    }catch(error){
      backupStatus.textContent="No se pudo generar el respaldo: "+(error&&error.message?error.message:"error desconocido");
    }
  });
  const backupFile=document.getElementById("backupFile");
  document.getElementById("importBackup").addEventListener("click",()=>backupFile.click());
  backupFile.addEventListener("change",async()=>{
    const file=backupFile.files&&backupFile.files[0];if(!file)return;
    try{
      const parsed=JSON.parse(await file.text());
      if(parsed.app!=="MIL DETALLES"||parsed.formatVersion!==1||!parsed.data||typeof parsed.data!=="object")throw new Error("El archivo no corresponde a un respaldo compatible de MIL DETALLES.");
      const valid=BACKUP_KEYS.every(key=>parsed.data[key]===undefined||typeof parsed.data[key]==="string");
      if(!valid)throw new Error("El archivo contiene datos con un formato no válido.");
      for(const key of ["milDetalles.insumos.v1","milDetalles.productos.v1","milDetalles.pedidos.v1"]){
        if(parsed.data[key]!==undefined&&!Array.isArray(JSON.parse(parsed.data[key])))throw new Error("El respaldo contiene una lista de datos inválida.");
      }
      if(!confirm("Al restaurar, los datos actuales de MIL DETALLES en este navegador serán reemplazados. ¿Deseas continuar?"))return;
      BACKUP_KEYS.forEach(key=>{if(parsed.data[key]===undefined)localStorage.removeItem(key);else localStorage.setItem(key,parsed.data[key]);});
      backupStatus.textContent="Respaldo restaurado. La aplicación se actualizará.";
      setTimeout(()=>window.location.reload(),900);
    }catch(error){backupStatus.textContent=error.message||"No se pudo leer el respaldo.";}
    finally{backupFile.value="";}
  });

  const initial = window.location.hash.replace("#","");
  showSection(labels[initial] ? initial : "inicio");
  renderSupplies(); updatePreview();
})();