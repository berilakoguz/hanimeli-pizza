const {onDocumentCreated}=require("firebase-functions/v2/firestore");
const {initializeApp}=require("firebase-admin/app");
const {getFirestore}=require("firebase-admin/firestore");
const {getMessaging}=require("firebase-admin/messaging");
initializeApp();
async function tokens(){const snap=await getFirestore().collection("deviceTokens").get();return snap.docs.map(d=>d.data().token).filter(Boolean);}
async function send(title,body,data={}){const list=await tokens();if(!list.length)return;for(let i=0;i<list.length;i+=500){await getMessaging().sendEachForMulticast({tokens:list.slice(i,i+500),notification:{title,body},data});}}
exports.orderCreated=onDocumentCreated("orders/{id}",async event=>{const o=event.data.data();await send("🍕 Yeni Sipariş",`${o.orderNo} · ${o.total} TL · ${o.customer?.name||''}`,{type:"order",id:event.params.id,url:"/isletme.html"});});
exports.reservationCreated=onDocumentCreated("reservations/{id}",async event=>{const r=event.data.data();await send("📅 Yeni Rezervasyon",`${r.date} ${r.time} · ${r.guests} kişi · ${r.name}`,{type:"reservation",id:event.params.id,url:"/isletme.html"});});
