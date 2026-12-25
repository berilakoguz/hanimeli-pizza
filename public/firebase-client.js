(() => {
  const cfg = window.HANIMELI_FIREBASE_CONFIG || {};
  const configured = cfg.apiKey && !cfg.apiKey.startsWith("BURAYA_");

  if (!configured || typeof firebase === "undefined") {
    window.HanimeliCloud = { configured: false };
    console.warn("Firebase yapılandırılmamış. Yerel API yedek modu kullanılacak.");
    return;
  }

  if (!firebase.apps.length) firebase.initializeApp(cfg);
  const db = firebase.firestore();
  const auth = firebase.auth();

  const clean = (value, max = 500) => String(value || "").trim().slice(0, max);
  const orderNumber = () => `HP-${Date.now().toString().slice(-8)}`;
  const reservationNumber = () => `HR-${Date.now().toString().slice(-8)}`;

  window.HanimeliCloud = {
    configured: true,
    db,
    auth,
    async createOrder(payload) {
      const items = Array.isArray(payload.items) ? payload.items.slice(0, 30).map(item => ({
        id: Number(item.id),
        name: clean(item.name, 80),
        qty: Math.max(1, Math.min(20, Number(item.qty) || 1)),
        price: Math.max(0, Number(item.price) || 0)
      })) : [];
      if (!items.length) throw new Error("Sepet boş.");
      const total = items.reduce((sum, item) => sum + item.price * item.qty, 0);
      const orderNo = orderNumber();
      const customer = {
        name: clean(payload.customer?.name, 100),
        phone: clean(payload.customer?.phone, 30),
        address: clean(payload.customer?.address, 300),
        delivery: clean(payload.customer?.delivery, 50),
        payment: clean(payload.customer?.payment, 50),
        note: clean(payload.customer?.note || "Yok", 300)
      };
      if (!customer.name || !customer.phone || !customer.address) throw new Error("Müşteri bilgilerini eksiksiz doldurun.");

      await db.collection("orders").add({
        orderNo, items, total, customer,
        status: "Yeni",
        createdAt: firebase.firestore.FieldValue.serverTimestamp(),
        createdAtClient: new Date().toISOString()
      });
      return { ok: true, orderNo, message: "Siparişiniz işletmeye iletildi." };
    },
    async createReservation(data) {
      const reservationNo = reservationNumber();
      const record = {
        reservationNo,
        name: clean(data.name, 100),
        phone: clean(data.phone, 30),
        date: clean(data.date, 30),
        time: clean(data.time, 20),
        guests: Math.max(1, Math.min(30, Number(data.guests) || 1)),
        note: clean(data.note || "Yok", 300),
        status: "Yeni",
        createdAt: firebase.firestore.FieldValue.serverTimestamp(),
        createdAtClient: new Date().toISOString()
      };
      if (!record.name || !record.phone || !record.date || !record.time) throw new Error("Rezervasyon bilgilerini eksiksiz doldurun.");
      await db.collection("reservations").add(record);
      return { ok: true, reservationNo, message: "Rezervasyon talebiniz işletmeye iletildi." };
    }
  };
})();
