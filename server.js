
require('dotenv').config();
const express = require('express');
const helmet = require('helmet');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(helmet({
  contentSecurityPolicy: false
}));
app.use(express.json({ limit: '200kb' }));
app.use(express.static(path.join(__dirname, 'public')));

const notifyNumbers = (process.env.NOTIFY_NUMBERS || '')
  .split(',')
  .map(x => x.trim())
  .filter(Boolean);

function sanitizeText(value, max = 500) {
  return String(value || '').trim().slice(0, max);
}

function buildMessage(order) {
  const lines = order.items
    .map(item => `• ${item.qty} x ${sanitizeText(item.name, 80)} — ${item.price * item.qty} TL`)
    .join('\n');

  return [
    '🍕 YENİ HANIMELİ PIZZA SİPARİŞİ',
    '',
    lines,
    '',
    `Toplam: ${order.total} TL`,
    `Müşteri: ${sanitizeText(order.customer.name, 100)}`,
    `Telefon: ${sanitizeText(order.customer.phone, 30)}`,
    `Teslimat: ${sanitizeText(order.customer.delivery, 50)}`,
    `Ödeme: ${sanitizeText(order.customer.payment, 50)}`,
    `Adres: ${sanitizeText(order.customer.address, 300)}`,
    `Not: ${sanitizeText(order.customer.note || 'Yok', 300)}`,
    '',
    `Sipariş No: ${order.orderNo}`
  ].join('\n');
}

async function sendNotifications(message) {
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  const smsFrom = process.env.TWILIO_FROM_NUMBER;
  const messagingServiceSid = process.env.TWILIO_MESSAGING_SERVICE_SID;
  const whatsappFrom = process.env.TWILIO_WHATSAPP_FROM;
  const enableSms = String(process.env.ENABLE_SMS || 'true').toLowerCase() === 'true';
  const enableWhatsapp = String(process.env.ENABLE_WHATSAPP || 'false').toLowerCase() === 'true';

  if (!sid || !token || notifyNumbers.length === 0) {
    console.log('\n--- BİLDİRİM DEMO MODU ---\n' + message + '\n--------------------------\n');
    return {
      mode: 'demo',
      sent: 0,
      failed: 0,
      reason: 'Twilio hesap bilgileri veya bildirim numaraları eksik.'
    };
  }

  if (enableSms && !smsFrom && !messagingServiceSid) {
    console.warn('SMS açık ancak TWILIO_FROM_NUMBER veya TWILIO_MESSAGING_SERVICE_SID tanımlı değil.');
  }

  if (enableWhatsapp && !whatsappFrom) {
    console.warn('WhatsApp açık ancak TWILIO_WHATSAPP_FROM tanımlı değil.');
  }

  const client = require('twilio')(sid, token);
  const jobs = [];

  for (const number of notifyNumbers) {
    if (enableSms && (smsFrom || messagingServiceSid)) {
      const smsPayload = {
        body: message,
        to: number
      };

      if (messagingServiceSid) {
        smsPayload.messagingServiceSid = messagingServiceSid;
      } else {
        smsPayload.from = smsFrom;
      }

      jobs.push({
        channel: 'sms',
        number,
        promise: client.messages.create(smsPayload)
      });
    }

    if (enableWhatsapp && whatsappFrom) {
      jobs.push({
        channel: 'whatsapp',
        number,
        promise: client.messages.create({
          body: message,
          from: whatsappFrom.startsWith('whatsapp:')
            ? whatsappFrom
            : `whatsapp:${whatsappFrom}`,
          to: `whatsapp:${number}`
        })
      });
    }
  }

  if (jobs.length === 0) {
    return {
      mode: 'demo',
      sent: 0,
      failed: 0,
      reason: 'Aktif bir SMS veya WhatsApp gönderim kanalı yapılandırılmamış.'
    };
  }

  const results = await Promise.allSettled(jobs.map(job => job.promise));
  const details = results.map((result, index) => ({
    channel: jobs[index].channel,
    number: jobs[index].number,
    ok: result.status === 'fulfilled',
    sid: result.status === 'fulfilled' ? result.value.sid : null,
    error: result.status === 'rejected'
      ? String(result.reason?.message || result.reason || 'Bilinmeyen hata')
      : null
  }));

  const sent = details.filter(x => x.ok).length;
  const failed = details.length - sent;

  if (failed > 0) {
    console.error('Bazı bildirimler gönderilemedi:', details.filter(x => !x.ok));
  }

  return {
    mode: sent > 0 ? 'live' : 'failed',
    sent,
    failed,
    details
  };
}

app.post('/api/order', async (req, res) => {
  try {
    const body = req.body || {};
    const items = Array.isArray(body.items) ? body.items : [];

    if (!items.length) {
      return res.status(400).json({ ok: false, message: 'Sepet boş.' });
    }

    const normalizedItems = items.slice(0, 30).map(item => ({
      id: Number(item.id),
      name: sanitizeText(item.name, 80),
      qty: Math.max(1, Math.min(20, Number(item.qty) || 1)),
      price: Math.max(0, Number(item.price) || 0)
    }));

    const calculatedTotal = normalizedItems.reduce((sum, item) => sum + item.price * item.qty, 0);
    const orderNo = `HP-${Date.now().toString().slice(-8)}`;

    const order = {
      orderNo,
      items: normalizedItems,
      total: calculatedTotal,
      customer: {
        name: sanitizeText(body.customer?.name, 100),
        phone: sanitizeText(body.customer?.phone, 30),
        address: sanitizeText(body.customer?.address, 300),
        delivery: sanitizeText(body.customer?.delivery, 50),
        payment: sanitizeText(body.customer?.payment, 50),
        note: sanitizeText(body.customer?.note, 300)
      }
    };

    if (!order.customer.name || !order.customer.phone || !order.customer.address) {
      return res.status(400).json({ ok: false, message: 'Lütfen müşteri bilgilerini eksiksiz doldurun.' });
    }

    const ordersDir = path.join(__dirname, 'data');
    fs.mkdirSync(ordersDir, { recursive: true });
    fs.appendFileSync(path.join(ordersDir, 'orders.jsonl'), JSON.stringify({...order, createdAt:new Date().toISOString()}) + '\n');

    const message = buildMessage(order);
    const notification = await sendNotifications(message);

    res.json({
      ok: true,
      orderNo,
      notificationMode: notification.mode,
      message: notification.mode === 'live'
        ? `Siparişiniz alındı. ${notification.sent} otomatik bildirim gönderildi.`
        : notification.mode === 'failed'
          ? 'Siparişiniz kaydedildi ancak telefon bildirimi gönderilemedi. İşletme sizi arayacaktır.'
          : 'Siparişiniz kaydedildi. Telefon bildirimi için mesaj servisi ayarları tamamlanmalıdır.'
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ ok: false, message: 'Sipariş alınırken bir hata oluştu.' });
  }
});

app.post('/api/reservation', async (req, res) => {
  try {
    const b = req.body || {};
    const reservationNo = `HR-${Date.now().toString().slice(-8)}`;
    const reservation = {
      reservationNo,
      name: sanitizeText(b.name, 100),
      phone: sanitizeText(b.phone, 30),
      date: sanitizeText(b.date, 30),
      time: sanitizeText(b.time, 20),
      guests: Math.max(1, Math.min(30, Number(b.guests) || 1)),
      note: sanitizeText(b.note || 'Yok', 300),
      status: 'Yeni',
      createdAt: new Date().toISOString()
    };

    if (!reservation.name || !reservation.phone || !reservation.date || !reservation.time) {
      return res.status(400).json({ ok: false, message: 'Lütfen rezervasyon bilgilerini eksiksiz doldurun.' });
    }

    const dataDir = path.join(__dirname, 'data');
    fs.mkdirSync(dataDir, { recursive: true });
    fs.appendFileSync(path.join(dataDir, 'reservations.jsonl'), JSON.stringify(reservation) + '\n');

    const message = [
      '📅 YENİ HANIMELİ PIZZA REZERVASYONU',
      '',
      `Ad Soyad: ${reservation.name}`,
      `Telefon: ${reservation.phone}`,
      `Tarih: ${reservation.date}`,
      `Saat: ${reservation.time}`,
      `Kişi Sayısı: ${reservation.guests}`,
      `Not: ${reservation.note}`,
      '',
      `Rezervasyon No: ${reservationNo}`
    ].join('\n');

    const notification = await sendNotifications(message);
    res.json({
      ok: true,
      reservationNo,
      notificationMode: notification.mode,
      message: notification.mode === 'live'
        ? `Talebiniz alındı. ${notification.sent} otomatik bildirim gönderildi.`
        : notification.mode === 'failed'
          ? 'Talebiniz kaydedildi ancak telefon bildirimi gönderilemedi.'
          : 'Talebiniz kaydedildi. Telefon bildirimi için mesaj servisi ayarları tamamlanmalıdır.'
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ ok: false, message: 'Rezervasyon alınırken bir hata oluştu.' });
  }
});


app.get('/api/notification-status', (req, res) => {
  const smsConfigured = Boolean(
    process.env.TWILIO_ACCOUNT_SID &&
    process.env.TWILIO_AUTH_TOKEN &&
    (process.env.TWILIO_FROM_NUMBER || process.env.TWILIO_MESSAGING_SERVICE_SID)
  );

  const whatsappConfigured = Boolean(
    process.env.TWILIO_ACCOUNT_SID &&
    process.env.TWILIO_AUTH_TOKEN &&
    process.env.TWILIO_WHATSAPP_FROM
  );

  res.json({
    ok: true,
    smsConfigured,
    whatsappConfigured,
    recipientCount: notifyNumbers.length
  });
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, "127.0.0.1", () => {
  const smsReady = Boolean(
    process.env.TWILIO_ACCOUNT_SID &&
    process.env.TWILIO_AUTH_TOKEN &&
    (process.env.TWILIO_FROM_NUMBER || process.env.TWILIO_MESSAGING_SERVICE_SID)
  );
  const whatsappReady = Boolean(
    process.env.TWILIO_ACCOUNT_SID &&
    process.env.TWILIO_AUTH_TOKEN &&
    process.env.TWILIO_WHATSAPP_FROM
  );

  console.log(`Hanımeli Pizza sitesi http://localhost:${PORT} adresinde çalışıyor.`);
  console.log(`Bildirim alacak gizli numara sayısı: ${notifyNumbers.length}`);
  console.log(`SMS bildirimi: ${smsReady ? 'HAZIR' : 'AYAR BEKLİYOR'}`);
  console.log(`WhatsApp bildirimi: ${whatsappReady ? 'HAZIR' : 'AYAR BEKLİYOR'}`);
});
