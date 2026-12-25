
const products = [
  {id:1,name:"Kaşar Altı Mantar",category:"Pizza",price:260,image:"/assets/products/kasar-alti-mantar-real.png",desc:"Özel sos, kaşar, mantar, salam, sucuk, sosis, domates, biber, zeytin ve kekik."},
  {id:2,name:"Spesial Karışık",category:"Pizza",price:260,image:"/assets/products/spesial-karisik-real.png",desc:"Özel sos, kaşar, mantar, salam, sucuk, sosis, domates, biber, mısır, zeytin ve kekik."},
  {id:3,name:"Sosisli Pizza",category:"Pizza",price:260,image:"/assets/products/sosisli-real.png",desc:"Özel sos, kaşar, mantar, bol sosis, domates, biber, mısır ve kekik."},
  {id:4,name:"Margarita Pizza",category:"Pizza",price:260,image:"/assets/products/margarita-real.png",desc:"Özel sos, kaşar, domates ve taze fesleğen."},
  {id:5,name:"Vejetaryen Pizza",category:"Pizza",price:260,image:"/assets/products/vejetaryen-real.png",desc:"Özel sos, bol kaşar, mantar, domates, biber, zeytin, mısır ve kekik."},
  {id:6,name:"Tonlu Pizza",category:"Pizza",price:260,image:"/assets/products/tonlu-real.png",desc:"Özel sos, kaşar, soğan, ton balık, domates, biber, mantar ve kekik."},
  {id:7,name:"Sucuklu Pizza",category:"Pizza",price:275,image:"/assets/products/sucuklu-premium.png",desc:"Özel sos, kaşar, mantar, bol sucuk, domates, biber, mısır ve kekik."},
  {id:8,name:"Kavurmalı Pizza",category:"Pizza",price:340,image:"/assets/products/kavurmali-premium.png",desc:"Özel sos, kaşar, kavurma, soğan, domates, biber ve kekik."},
  {id:9,name:"Etobur Pizza",category:"Pizza",price:340,image:"/assets/products/etobur-premium.png",desc:"Özel sos, kaşar, mantar, dana sucuk, dana döner, domates, biber, mısır ve kekik."},

  {id:10,name:"Hamburger Menü",category:"Atıştırmalık",price:250,image:"/assets/products/hamburger-menu-premium.png",desc:"Hamburger (isteğe göre kaşarlı) ve yanında patates cipsi."},
  {id:11,name:"Yengen",category:"Atıştırmalık",price:250,image:"/assets/products/yengen-premium.png",desc:"Bol sosis, sucuk, salam, kaşar, turşu, patates cipsi, ketçap ve mayonez."},
  {id:12,name:"Patates Porsiyon",category:"Atıştırmalık",price:150,image:"/assets/products/patates-premium.png",desc:"Altın renkli, sıcak ve çıtır patates porsiyonu."},
  {id:13,name:"6’lı Soğan Halkası",category:"Atıştırmalık",price:75,image:"/assets/products/sogan-halkasi-premium.png",desc:"Dışı çıtır, içi yumuşak altı adet soğan halkası."},
  {id:14,name:"Çıtır Tavuk Porsiyon",category:"Atıştırmalık",price:200,image:"/assets/products/tavuk-premium.png",desc:"Sıcak, çıtır kaplamalı tavuk porsiyonu."},

  {id:15,name:"1.5 Litre Kola",category:"İçecek",price:null,priceLabel:"Fiyat için ara",canAdd:false,image:"/assets/products/kola-1_5l.png",desc:"Buz gibi Coca-Cola 1.5 litre."},
  {id:16,name:"1 Litrelik İçecekler",category:"İçecek",price:null,priceLabel:"Fiyat için ara",canAdd:false,image:"/assets/products/icecekler-1l.png",desc:"1 litrelik Coca-Cola ve Fanta seçenekleri."},
  {id:17,name:"Kutu İçecekler",category:"İçecek",price:null,priceLabel:"Fiyat için ara",canAdd:false,image:"/assets/products/kutu-icecekler.png",desc:"Kutu Coca-Cola, Sprite, Fanta ve Fuse Tea seçenekleri."},
  {id:18,name:"Şişe İçecekler",category:"İçecek",price:null,priceLabel:"Fiyat için ara",canAdd:false,image:"/assets/products/sise-icecekler.png",desc:"Şişe Coca-Cola, Fanta ve Sprite seçenekleri."},
  {id:19,name:"Ayran",category:"İçecek",price:null,priceLabel:"Fiyat için ara",canAdd:false,image:"/assets/products/ayran-yorukoglu.png",desc:"Soğuk Yörükoğlu ayran."},
  {id:20,name:"Meyve Suyu",category:"İçecek",price:null,priceLabel:"Fiyat için ara",canAdd:false,image:"/assets/products/meyve-suyu.png",desc:"Şeftali ve vişne meyve suyu seçenekleri."},
  {id:21,name:"Soda Çeşitleri",category:"İçecek",price:null,priceLabel:"Fiyat için ara",canAdd:false,image:"/assets/products/soda-cesitleri.png",desc:"Sade, elma ve limon soda seçenekleri."}
];

let cart = JSON.parse(localStorage.getItem("hanimeliCart") || "[]");
let activeCategory = "Tümü";
const money = n => `${n.toLocaleString("tr-TR")} TL`;
const displayPrice = p => typeof p.price === "number" ? money(p.price) : (p.priceLabel || "Fiyat bilgisi yok");

function saveCart(){ localStorage.setItem("hanimeliCart", JSON.stringify(cart)); }

function renderCategories(){
  const cats = ["Tümü", ...new Set(products.map(p=>p.category))];
  document.getElementById("categoryBar").innerHTML = cats.map(c =>
    `<button class="${c===activeCategory?"active":""}" data-cat="${c}">${c}</button>`
  ).join("");
  document.querySelectorAll("[data-cat]").forEach(btn => btn.onclick = () => {
    activeCategory = btn.dataset.cat;
    renderCategories(); renderProducts();
  });
}

function renderProducts(){
  const list = activeCategory==="Tümü" ? products : products.filter(p=>p.category===activeCategory);
  document.getElementById("productGrid").innerHTML = list.map(p=>`
    <article class="productCard reveal visible">
      <div class="productImage"><img loading="lazy" src="${p.image}" alt="${p.name}"></div>
      <div class="productBody">
        <div class="productTop"><h3>${p.name}</h3><span class="price ${typeof p.price !== "number" ? "priceMuted" : ""}">${displayPrice(p)}</span></div>
        <p>${p.desc}</p>
        <div class="productFoot">
          <span class="tag">${p.category}</span>
          ${p.canAdd === false
            ? `<a class="callButton" href="#order" aria-label="${p.name} için ara">Ara</a>`
            : `<button class="addButton" data-add="${p.id}" aria-label="${p.name} sepete ekle">+</button>`}
        </div>
      </div>
    </article>`).join("");
  document.querySelectorAll("[data-add]").forEach(btn => btn.onclick = () => addToCart(Number(btn.dataset.add)));
}

function addToCart(id){
  const p = products.find(x=>x.id===id);
  if(!p || typeof p.price !== "number") return;
  const row = cart.find(x=>x.id===id);
  if(row) row.qty++;
  else cart.push({id:p.id,name:p.name,price:p.price,qty:1});
  saveCart(); renderCart();
}

function changeQty(id, delta){
  const row = cart.find(x=>x.id===id);
  if(!row) return;
  row.qty += delta;
  if(row.qty<=0) cart = cart.filter(x=>x.id!==id);
  saveCart(); renderCart();
}

function renderCart(){
  const box = document.getElementById("cartItems");
  const count = cart.reduce((s,x)=>s+x.qty,0);
  const total = cart.reduce((s,x)=>s+x.price*x.qty,0);

  box.innerHTML = cart.length ? cart.map(x=>`
    <div class="cartRow">
      <div><b>${x.name}</b><br><small>${money(x.price)} × ${x.qty}</small></div>
      <div class="qty"><button type="button" data-minus="${x.id}">−</button><b>${x.qty}</b><button type="button" data-plus="${x.id}">+</button></div>
      <strong>${money(x.price*x.qty)}</strong>
    </div>`).join("") : `<div class="emptyCart">Henüz ürün eklemediniz.</div>`;

  document.querySelectorAll("[data-minus]").forEach(b=>b.onclick=()=>changeQty(Number(b.dataset.minus),-1));
  document.querySelectorAll("[data-plus]").forEach(b=>b.onclick=()=>changeQty(Number(b.dataset.plus),1));

  document.getElementById("subtotal").textContent = money(total);
  document.getElementById("grandTotal").textContent = money(total);
  document.getElementById("cartCountText").textContent = `${count} ürün`;
  document.getElementById("floatingCount").textContent = count;
  document.getElementById("floatingTotal").textContent = money(total);
  document.getElementById("floatingCart").hidden = count===0;
  document.getElementById("floatingCart").classList.toggle("show",count>0);
}

document.getElementById("clearCart").onclick = () => {
  cart=[]; saveCart(); renderCart();
};

document.getElementById("floatingCart").onclick = () => {
  document.getElementById("order").scrollIntoView({behavior:"smooth"});
};

document.getElementById("orderForm").addEventListener("submit", async e => {
  e.preventDefault();
  const result = document.getElementById("orderResult");
  const submit = document.getElementById("orderSubmit");
  if(!cart.length){ result.hidden=false; result.className="resultBox error"; result.textContent="Lütfen önce sepete ürün ekleyin."; return; }

  const f = new FormData(e.target);
  submit.disabled=true; submit.textContent="Sipariş gönderiliyor…";
  result.hidden=true;

  try{
    const payload = {
      items:cart,
      customer:{
        name:f.get("name"), phone:f.get("phone"), address:f.get("address"),
        delivery:f.get("delivery"), payment:f.get("payment"), note:f.get("note")
      }
    };
    let data;
    if (window.HanimeliCloud?.configured) {
      data = await window.HanimeliCloud.createOrder(payload);
    } else {
      const response = await fetch("/api/order",{
        method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify(payload)
      });
      data = await response.json();
      if(!response.ok) throw new Error(data.message || "Sipariş gönderilemedi.");
    }
    result.hidden=false; result.className="resultBox success";
    result.innerHTML=`<b>Siparişiniz alındı.</b><br>${data.message}<br><small>Sipariş numarası: ${data.orderNo}</small>`;
    cart=[]; saveCart(); renderCart(); e.target.reset();
  }catch(err){
    result.hidden=false; result.className="resultBox error"; result.textContent=err.message;
  }finally{
    submit.disabled=false; submit.textContent="Siparişi Tamamla";
  }
});


document.getElementById("menuToggle").onclick=()=>document.getElementById("nav").classList.toggle("open");
document.querySelectorAll("nav a").forEach(a=>a.onclick=()=>document.getElementById("nav").classList.remove("open"));

const dateInput=document.querySelector('input[type="date"]');
if(dateInput) dateInput.min=new Date().toISOString().split("T")[0];

const observer=new IntersectionObserver(entries=>{
  entries.forEach(entry=>{if(entry.isIntersecting)entry.target.classList.add("visible")})
},{threshold:.12});
document.querySelectorAll(".reveal").forEach(el=>observer.observe(el));

renderCategories(); renderProducts(); renderCart();


document.getElementById("reservationForm").addEventListener("submit", async e => {
  e.preventDefault();
  const form = e.currentTarget;
  const submit = document.getElementById("reservationSubmit");
  const result = document.getElementById("reservationResult");
  const f = new FormData(form);

  submit.disabled = true;
  submit.textContent = "Talebiniz gönderiliyor…";
  result.hidden = true;

  try {
    const payload = Object.fromEntries(f.entries());
    let data;
    if (window.HanimeliCloud?.configured) {
      data = await window.HanimeliCloud.createReservation(payload);
    } else {
      const response = await fetch("/api/reservation", {
        method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify(payload)
      });
      data = await response.json();
      if (!response.ok) throw new Error(data.message || "Rezervasyon gönderilemedi.");
    }

    result.hidden = false;
    result.className = "resultBox success";
    result.innerHTML = `<b>Rezervasyon talebiniz alındı.</b><br>${data.message}<br><small>Rezervasyon numarası: ${data.reservationNo}</small>`;
    form.reset();
  } catch (error) {
    result.hidden = false;
    result.className = "resultBox error";
    result.textContent = error.message;
  } finally {
    submit.disabled = false;
    submit.textContent = "Rezervasyon Talebi Gönder";
  }
});

const reservationDate = document.querySelector('#reservationForm input[type="date"]');
if (reservationDate) reservationDate.min = new Date().toISOString().split("T")[0];
