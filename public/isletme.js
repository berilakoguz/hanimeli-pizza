const cfg = window.HANIMELI_FIREBASE_CONFIG || {};
const configured = Boolean(cfg.apiKey && !String(cfg.apiKey).startsWith("BURAYA_"));
const login = document.getElementById("loginScreen");
const dash = document.getElementById("dashboard");
const loading = document.getElementById("authLoading");
const loginError = document.getElementById("loginError");
const loginBtn = document.getElementById("loginBtn");

function showOnly(which) {
  loading.style.display = which === "loading" ? "grid" : "none";
  login.style.display = which === "login" ? "grid" : "none";
  dash.style.display = which === "dashboard" ? "block" : "none";
}

showOnly("loading");

if (!configured) {
  loginError.textContent = "Firebase proje bilgileri henüz girilmemiş.";
  showOnly("login");
}

if (configured && !firebase.apps.length) firebase.initializeApp(cfg);
const auth = configured ? firebase.auth() : null;
const db = configured ? firebase.firestore() : null;

if (auth) {
  auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL).catch(console.error);
}

const money = n => `${Number(n || 0).toLocaleString("tr-TR")} TL`;
const esc = v => String(v ?? "").replace(/[&<>"']/g, m => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[m]));
let orders = [], reservations = [], unsubs = [];

document.getElementById("loginForm").addEventListener("submit", async e => {
  e.preventDefault();
  if (!auth) return;
  const f = new FormData(e.currentTarget);
  loginError.textContent = "";
  loginBtn.disabled = true;
  loginBtn.textContent = "Giriş yapılıyor…";
  try {
    await auth.signInWithEmailAndPassword(String(f.get("email")).trim(), String(f.get("password")));
  } catch (err) {
    loginError.textContent = "Giriş başarısız. E-posta veya şifreyi kontrol edin.";
  } finally {
    loginBtn.disabled = false;
    loginBtn.textContent = "Giriş Yap";
  }
});

document.getElementById("logoutBtn").addEventListener("click", () => auth?.signOut());

auth?.onAuthStateChanged(user => {
  unsubs.forEach(fn => fn());
  unsubs = [];
  loginError.textContent = "";
  if (!user) {
    showOnly("login");
    return;
  }
  showOnly("dashboard");
  startListeners();
});

function startListeners(){unsubs.push(db.collection("orders").orderBy("createdAtClient","desc").limit(100).onSnapshot(s=>{orders=s.docs.map(d=>({id:d.id,...d.data()}));renderOrders();stats();}));unsubs.push(db.collection("reservations").orderBy("createdAtClient","desc").limit(100).onSnapshot(s=>{reservations=s.docs.map(d=>({id:d.id,...d.data()}));renderReservations();stats();}));}
function renderOrders(){const box=document.getElementById("ordersList");if(!orders.length){box.innerHTML='<div class="empty">Henüz sipariş yok.</div>';return;}box.innerHTML=orders.map(o=>`<article class="card"><div class="cardHead"><div><b>${esc(o.orderNo)}</b><div class="meta">${esc(o.customer?.name)} · ${esc(o.customer?.phone)}<br>${esc(o.customer?.address)}</div></div><span class="badge">${money(o.total)}</span></div><div class="items">${(o.items||[]).map(i=>`${i.qty} × ${esc(i.name)} — ${money(i.qty*i.price)}`).join("\n")}</div><div class="meta">${esc(o.customer?.delivery)} · ${esc(o.customer?.payment)}<br>Not: ${esc(o.customer?.note||"Yok")}</div><div class="actions"><select data-order-status="${o.id}">${["Yeni","Onaylandı","Hazırlanıyor","Hazır","Yola Çıktı","Tamamlandı","İptal"].map(x=>`<option ${x===o.status?'selected':''}>${x}</option>`).join('')}</select><a href="tel:${esc(o.customer?.phone)}">Müşteriyi Ara</a><a target="_blank" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(o.customer?.address||'')}">Haritada Aç</a></div></article>`).join('');document.querySelectorAll('[data-order-status]').forEach(s=>s.onchange=()=>db.collection('orders').doc(s.dataset.orderStatus).update({status:s.value,updatedAt:firebase.firestore.FieldValue.serverTimestamp()}));}
function renderReservations(){const box=document.getElementById("reservationsList");if(!reservations.length){box.innerHTML='<div class="empty">Henüz rezervasyon yok.</div>';return;}box.innerHTML=reservations.map(r=>`<article class="card"><div class="cardHead"><div><b>${esc(r.reservationNo)}</b><div class="meta">${esc(r.name)} · ${esc(r.phone)}<br>${esc(r.date)} · ${esc(r.time)} · ${esc(r.guests)} kişi</div></div><span class="badge">${esc(r.status)}</span></div><p>Not: ${esc(r.note||"Yok")}</p><div class="actions"><select data-res-status="${r.id}">${["Yeni","Onaylandı","Reddedildi","Tamamlandı"].map(x=>`<option ${x===r.status?'selected':''}>${x}</option>`).join('')}</select><a href="tel:${esc(r.phone)}">Müşteriyi Ara</a></div></article>`).join('');document.querySelectorAll('[data-res-status]').forEach(s=>s.onchange=()=>db.collection('reservations').doc(s.dataset.resStatus).update({status:s.value,updatedAt:firebase.firestore.FieldValue.serverTimestamp()}));}
function stats(){const today=new Date().toISOString().slice(0,10);document.getElementById('newOrderCount').textContent=orders.filter(o=>o.status==='Yeni').length;document.getElementById('newReservationCount').textContent=reservations.filter(r=>r.status==='Yeni').length;document.getElementById('todayRevenue').textContent=money(orders.filter(o=>(o.createdAtClient||'').startsWith(today)&&o.status!=='İptal').reduce((s,o)=>s+Number(o.total||0),0));}
document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{document.querySelectorAll('[data-tab]').forEach(x=>x.classList.remove('active'));b.classList.add('active');document.getElementById('ordersPanel').style.display=b.dataset.tab==='orders'?'block':'none';document.getElementById('reservationsPanel').style.display=b.dataset.tab==='reservations'?'block':'none';});
async function waitForActiveServiceWorker(registration) {
  if (registration.active) return registration;
  const worker = registration.installing || registration.waiting;
  if (!worker) {
    await navigator.serviceWorker.ready;
    return registration;
  }
  await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error('Servis çalışanı etkinleşemedi. Sayfayı yenileyip tekrar deneyin.')), 15000);
    const check = () => {
      if (worker.state === 'activated') {
        clearTimeout(timeout);
        resolve();
      } else if (worker.state === 'redundant') {
        clearTimeout(timeout);
        reject(new Error('Servis çalışanı kurulamadı.'));
      }
    };
    worker.addEventListener('statechange', check);
    check();
  });
  return registration;
}

document.getElementById('notificationBtn').onclick = async () => {
  const button = document.getElementById('notificationBtn');
  if (!('Notification' in window) || !('serviceWorker' in navigator)) {
    alert('Bu tarayıcı bildirim desteklemiyor. Android telefonda Chrome kullanın.');
    return;
  }
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') {
    alert('Bildirim izni verilmedi. Tarayıcı ayarlarından bu site için bildirimlere izin verin.');
    return;
  }
  button.disabled = true;
  button.textContent = 'Bildirim kuruluyor…';
  try {
    const reg = await navigator.serviceWorker.register('/firebase-messaging-sw.js', { scope: '/' });
    await reg.update();
    await waitForActiveServiceWorker(reg);
    const readyReg = await navigator.serviceWorker.ready;
    const messaging = firebase.messaging();
    const token = await messaging.getToken({
      vapidKey: window.HANIMELI_FIREBASE_VAPID_KEY,
      serviceWorkerRegistration: readyReg
    });
    if (!token) throw new Error('Bildirim anahtarı alınamadı.');
    await db.collection('deviceTokens').doc(token).set({
      token,
      uid: auth.currentUser.uid,
      userAgent: navigator.userAgent,
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    }, { merge: true });
    button.textContent = 'Bildirimler Açık';
    alert('Bu cihazda bildirimler başarıyla açıldı.');
  } catch (e) {
    console.error(e);
    button.disabled = false;
    button.textContent = 'Bildirimleri Aç';
    alert('Bildirim kurulamadı: ' + e.message + '\n\nSayfayı Ctrl+F5 ile yenileyip tekrar deneyin.');
  }
};
