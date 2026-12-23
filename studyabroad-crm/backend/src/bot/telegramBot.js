const fs = require('fs');
const path = require('path');
const https = require('https');
const { Telegraf, Markup, session } = require('telegraf');
const env = require('../config/env');
const { readStore, updateStore, getNextId } = require('../data/store');

let botInstance = null;

function downloadFile(url, destPath) {
  return new Promise((resolve, reject) => {
    fs.mkdirSync(path.dirname(destPath), { recursive: true });
    const file = fs.createWriteStream(destPath);
    https
      .get(url, (res) => {
        res.pipe(file);
        file.on('finish', () => {
          file.close(() => resolve(destPath));
        });
      })
      .on('error', (err) => {
        fs.unlink(destPath, () => {});
        reject(err);
      });
  });
}

function formatUZS(val) {
  return `${Number(val || 0).toLocaleString('en-US')} so‘m`;
}

function paymentStatusUz(status) {
  const map = {
    paid: '✅ To‘langan',
    pending: '⏳ Tekshirilmoqda',
    unpaid: '⚠️ To‘lanmagan',
    overdue: '🔴 Muddati o‘tgan',
  };
  return map[status] || status;
}

function appStatusUz(status) {
  const map = {
    pending: '⏳ Ko‘rib chiqilmoqda',
    approved: '✅ Tasdiqlangan',
    rejected: '❌ Rad etilgan',
    contacted: '📞 Bog‘lanildi',
  };
  return map[status] || status;
}

async function notifyAdminNewApplication(appRecord) {
  if (!botInstance || !env.ADMIN_TELEGRAM_CHAT_ID) return;
  const text = [
    `📩 *Yangi ariza (#${appRecord.id}) — AFAN&Aboard*`,
    `👤 Ism: ${appRecord.fullName}`,
    `📞 Telefon: ${appRecord.phone}`,
    `📍 Viloyat: ${appRecord.region}`,
    `🎓 Dastur: ${appRecord.program}`,
    `🌐 Manba: ${appRecord.source}`,
    appRecord.notes ? `📝 Izoh: ${appRecord.notes}` : null,
  ]
    .filter(Boolean)
    .join('\n');

  await botInstance.telegram.sendMessage(env.ADMIN_TELEGRAM_CHAT_ID, text, {
    parse_mode: 'Markdown',
    ...Markup.inlineKeyboard([
      [
        Markup.button.callback('Tasdiqlash ✅', `app_approve_${appRecord.id}`),
        Markup.button.callback('Rad etish ❌', `app_reject_${appRecord.id}`),
      ],
    ]),
  });
}

async function notifyStudentApplicationDecision(appRecord, decision, extra = {}) {
  if (!botInstance || !appRecord?.telegramChatId) {
    return { sent: false, reason: !botInstance ? 'Bot is not active' : 'No Telegram chatId linked to this application' };
  }

  let message = '';
  if (decision === 'approved') {
    message = [
      `🎉 *Tabriklaymiz, ${appRecord.fullName}!*`,
      '',
      `Siz *AFAN&Aboard* markaziga *o‘qishga qabul qilindingiz!* ✅`,
      extra.groupName ? `👥 Guruhingiz: *${extra.groupName}*` : null,
      appRecord.program ? `🎓 Yo‘nalish: *${appRecord.program}*` : null,
      extra.passportId ? `🆔 Talaba Passport ID: \`${extra.passportId}\`` : null,
      '',
      `Tez orada kuratorimiz dars jadvali bo‘yicha siz bilan bog‘lanadi. Savollar bo‘lsa: /contact`,
    ]
      .filter(Boolean)
      .join('\n');
  } else if (decision === 'waitlisted') {
    message = [
      `⏳ *Hurmatli ${appRecord.fullName},*`,
      '',
      `Sizning *${appRecord.program}* dasturi bo‘yicha arizangiz (#${appRecord.id}) *kutish rejimiga* olindi.`,
      extra.notes ? `📝 Izoh: ${extra.notes}` : null,
      '',
      `Yangi guruhda joy ochilishi bilan sizga albatta xabar beramiz. Sabringiz uchun rahmat!`,
    ]
      .filter(Boolean)
      .join('\n');
  } else if (decision === 'rejected') {
    message = [
      `ℹ️ *Hurmatli ${appRecord.fullName},*`,
      '',
      `Afsuski, sizning *${appRecord.program}* dasturi bo‘yicha arizangiz (#${appRecord.id}) hozirgi qabulda *rad etildi*.`,
      extra.notes ? `📝 Sabab / izoh: ${extra.notes}` : null,
      '',
      `Keyingi qabulda qaytadan ariza topshirishingiz (/apply) yoki batafsil ma’lumot uchun admin bilan bog‘lanishingiz (/contact) mumkin.`,
    ]
      .filter(Boolean)
      .join('\n');
  } else {
    return { sent: false, reason: 'Unsupported decision' };
  }

  try {
    await botInstance.telegram.sendMessage(appRecord.telegramChatId, message, { parse_mode: 'Markdown' });
    return { sent: true };
  } catch (err) {
    console.warn('[Bot] Failed to notify student:', err.message);
    return { sent: false, reason: err.message };
  }
}

async function notifyAdminNewReceipt(paymentRecord, student) {
  if (!botInstance || !env.ADMIN_TELEGRAM_CHAT_ID) return;
  const caption = [
    `💳 *To‘lov cheki yuborildi (#${paymentRecord.id})*`,
    `👤 Talaba: ${student.fullName} (${student.passportId})`,
    `📅 Oy: ${paymentRecord.month}`,
    `💰 Summa: ${formatUZS(paymentRecord.amount)}`,
    `Holati: Tekshirilmoqda`,
  ].join('\n');

  const inline = Markup.inlineKeyboard([
    [
      Markup.button.callback('Tasdiqlash ✅', `pay_approve_${paymentRecord.id}`),
      Markup.button.callback('Rad etish ❌', `pay_reject_${paymentRecord.id}`),
    ],
  ]);

  if (paymentRecord.receiptUrl) {
    const filePath = path.join(env.UPLOADS_DIR, paymentRecord.receiptUrl.replace(/^\/uploads\//, ''));
    if (fs.existsSync(filePath)) {
      await botInstance.telegram.sendPhoto(env.ADMIN_TELEGRAM_CHAT_ID, { source: filePath }, {
        caption,
        parse_mode: 'Markdown',
        ...inline,
      });
      return;
    }
  }

  await botInstance.telegram.sendMessage(env.ADMIN_TELEGRAM_CHAT_ID, caption, {
    parse_mode: 'Markdown',
    ...inline,
  });
}

function isTokenConfigured(token) {
  if (!token) return false;
  const lower = token.toLowerCase();
  if (lower.includes('your_') || lower.includes('placeholder') || lower.length < 20) return false;
  return true;
}

function initTelegramBot(expressApp = null) {
  if (!isTokenConfigured(env.TELEGRAM_BOT_TOKEN)) {
    console.log('[Bot] TELEGRAM_BOT_TOKEN not provided. Bot disabled. Server running normally.');
    return null;
  }

  try {
    const bot = new Telegraf(env.TELEGRAM_BOT_TOKEN);
    bot.use(session());

    const publicBaseUrl = (process.env.RENDER_EXTERNAL_URL || process.env.PUBLIC_URL || '').trim().replace(/\/$/, '');
    const miniAppUrl =
      env.MINI_APP_URL && env.MINI_APP_URL.startsWith('https://')
        ? env.MINI_APP_URL
        : publicBaseUrl.startsWith('https://')
        ? `${publicBaseUrl}/mini`
        : null;

    const menuRows = [
      ...(miniAppUrl ? [[Markup.button.webApp('📱 AFAN&Aboard Mini Sayt', miniAppUrl)]] : []),
      [
        Markup.button.callback('📝 Ariza topshirish', 'menu_apply'),
        Markup.button.callback('🔎 Holatni tekshirish', 'menu_status'),
      ],
      [
        Markup.button.callback('💳 To‘lov holati', 'menu_payment'),
        Markup.button.callback('🧾 Chek yuborish', 'menu_receipt'),
      ],
      [
        Markup.button.callback('📚 Dasturlar', 'menu_programs'),
        Markup.button.callback('📞 Admin aloqa', 'menu_contact'),
      ],
    ];

    const mainMenu = Markup.inlineKeyboard(menuRows);

    if (miniAppUrl) {
      bot.telegram
        .setChatMenuButton({
          menu_button: {
            type: 'web_app',
            text: 'Mini Sayt',
            web_app: { url: miniAppUrl },
          },
        })
        .catch((e) => console.warn('[Bot] setChatMenuButton warning:', e.message));
    }

    const programButtons = Markup.inlineKeyboard([
      [
        Markup.button.callback('🇰🇷 GKS Grant', 'apply_prog_GKS'),
        Markup.button.callback('🇬🇧 IELTS (Ingliz)', 'apply_prog_IELTS'),
      ],
      [
        Markup.button.callback('🇰🇷 TOPIK (Koreys)', 'apply_prog_TOPIK'),
        Markup.button.callback('🇩🇪 Nemis (Goethe)', 'apply_prog_German'),
      ],
      [
        Markup.button.callback('🇹🇷 Turk (TÖMER)', 'apply_prog_Turkish'),
        Markup.button.callback('🇨🇳 Xitoy (HSK)', 'apply_prog_Chinese'),
      ],
      [Markup.button.callback('🇺🇿 Mahalliy universitetlar', 'apply_prog_Local')],
    ]);

    const startApplyFlow = (ctx) => {
      ctx.session = { flow: 'apply', step: 'fullName', data: {} };
      return ctx.reply(
        '📝 *Chet elda o‘qish uchun ariza topshirish*\n\n1/4-qadam: Iltimos, *to‘liq ism-sharifingizni* kiriting:\n(Masalan: _Karimov Azizbek_)',
        { parse_mode: 'Markdown' }
      );
    };

    const startStatusFlow = (ctx) => {
      ctx.session = { flow: 'status' };
      return ctx.reply(
        '🔎 *Ariza yoki talaba holatini tekshirish*\n\nIltimos, *Passport ID* (masalan: `ZZ1000001`), *Telefon raqam* yoki *Ariza raqami*ni kiriting:',
        { parse_mode: 'Markdown' }
      );
    };

    const startPaymentCheckFlow = (ctx) => {
      ctx.session = { flow: 'payment_check' };
      return ctx.reply(
        '💳 *Oylik to‘lov holatini tekshirish*\n\nIltimos, *Passport ID* (masalan: `ZZ1000001`) yoki *Telefon raqamingizni* yuboring:',
        { parse_mode: 'Markdown' }
      );
    };

    const startReceiptFlow = (ctx) => {
      ctx.session = { flow: 'receipt', step: 'lookup' };
      return ctx.reply(
        '🧾 *To‘lov chekini yuborish*\n\nAvval o‘zingizni tasdiqlash uchun *Passport ID* (masalan: `ZZ1000001`) yoki *Telefon raqamingizni* kiriting:',
        { parse_mode: 'Markdown' }
      );
    };

    const sendProgramsOverview = async (ctx) => {
      const db = await readStore();
      const lines = db.programs.map(
        (p) => `• *${p.title}* (${p.code})\n  🌍 ${p.country} | ⏱ ${p.duration} | 💰 ${formatUZS(p.monthlyFee)}/oy`
      );
      return ctx.reply(
        `📚 *AFAN&Aboard o‘quv dasturlari (5 ta til)*\n\n${lines.join('\n\n')}\n\nBatafsil: /ielts • /topik • /gks\nAriza topshirish: /apply`,
        { parse_mode: 'Markdown', ...Markup.inlineKeyboard([[Markup.button.callback('📝 Ariza topshirish', 'menu_apply')]]) }
      );
    };

    const sendIeltsInfo = async (ctx) => {
      const db = await readStore();
      const p = db.programs.find((x) => x.code === 'IELTS');
      return ctx.reply(
        [
          '🇬🇧 *IELTS Academic — Ingliz tili kursi*',
          '',
          `⏱ Davomiyligi: *${p ? p.duration : '6 oy'}*`,
          `💰 Oylik to‘lov: *${formatUZS(p ? p.monthlyFee : 1100000)}*`,
          '🎯 Maqsad: Band 5.0 dan 7.5+ gacha',
          '👥 Guruh hajmi: maksimum 15 nafar talaba',
          '📌 Haftalik rasmiy mock imtihonlar va individual Writing / Speaking tahlili.',
          '',
          'Ro‘yxatdan o‘tish uchun /apply buyrug‘ini bosing!',
        ].join('\n'),
        { parse_mode: 'Markdown', ...Markup.inlineKeyboard([[Markup.button.callback('🇬🇧 IELTS ga yozilish', 'quick_apply_IELTS')]]) }
      );
    };

    const sendTopikInfo = async (ctx) => {
      const db = await readStore();
      const p = db.programs.find((x) => x.code === 'TOPIK');
      return ctx.reply(
        [
          '🇰🇷 *TOPIK — Koreys tili tayyorlov kursi*',
          '',
          `⏱ Davomiyligi: *${p ? p.duration : '9 oy'}*`,
          `💰 Oylik to‘lov: *${formatUZS(p ? p.monthlyFee : 1000000)}*`,
          '🎯 Maqsad: Hanguldan TOPIK II 5–6 darajagacha',
          '👨‍🏫 O‘qituvchilar: TOPIK Level 6 sertifikatli mutaxassislar',
          '📌 Eshitish, o‘qish va yozish (51–54-topshiriqlar) bo‘yicha intensiv mashg‘ulotlar.',
          '',
          'Ro‘yxatdan o‘tish uchun /apply buyrug‘ini bosing!',
        ].join('\n'),
        { parse_mode: 'Markdown', ...Markup.inlineKeyboard([[Markup.button.callback('🇰🇷 TOPIK ga yozilish', 'quick_apply_TOPIK')]]) }
      );
    };

    const sendGksInfo = async (ctx) => {
      const db = await readStore();
      const p = db.programs.find((x) => x.code === 'GKS');
      return ctx.reply(
        [
          '🎓 *GKS — Global Korea Scholarship grant dasturi*',
          '',
          `⏱ Davomiyligi: *${p ? p.duration : '12 oy'}*`,
          `💰 Oylik to‘lov: *${formatUZS(p ? p.monthlyFee : 1400000)}*`,
          '✨ Imkoniyatlar: 100% kontrakt to‘lovi, oylik stipendiya, aviachipta va til kursi.',
          '📌 Paket ichida: Koreys tili, universitet tanlash, SOP/Study Plan yozish va elchixona suhbatiga tayyorlov.',
          '',
          'Hoziroq ariza qoldirish uchun /apply buyrug‘ini bosing!',
        ].join('\n'),
        { parse_mode: 'Markdown', ...Markup.inlineKeyboard([[Markup.button.callback('🎓 GKS ga ariza topshirish', 'quick_apply_GKS')]]) }
      );
    };

    const sendContactInfo = (ctx) =>
      ctx.reply(
        [
          '📞 *AFAN&Aboard — Admin bilan bog‘lanish*',
          '',
          '📍 Manzil: Toshkent sh., Amir Temur shoh ko‘chasi 107B',
          '☎️ Telefon: `+998 71 200-00-00`',
          '📧 Email: `info@afanaboard.uz`',
          `🌐 Sayt: ${publicBaseUrl || 'https://afan-aboard.onrender.com'}`,
          '🕒 Ish vaqti: Dush–Shanba, 09:00–19:00',
        ].join('\n'),
        { parse_mode: 'Markdown' }
      );

    const sendWebsaytimiz = (ctx) => {
      if (miniAppUrl) {
        return ctx.reply(
          '🌐 *AFAN&Aboard Mini Sayti*\n\nKatta saytimizning qulay mobil nushasini ochish uchun quyidagi tugmani bosing:',
          {
            parse_mode: 'Markdown',
            ...Markup.inlineKeyboard([[Markup.button.webApp('📱 Mini saytni ochish', miniAppUrl)]]),
          }
        );
      }

      return ctx.reply(
        [
          '🌐 *AFAN&Aboard Mini Sayti*',
          '',
          'Mini saytimiz tayyor! Hozir brauzerda ochish uchun:',
          '👉 `http://localhost:5000/mini`',
          '',
          'ℹ️ _Telegram ichida oyna bo‘lib ochilishi uchun `backend/.env` ga `MINI_APP_URL=https://...` (ngrok / Cloudflare Tunnel) qo‘shib serverni qayta ishga tushiring._',
        ].join('\n'),
        { parse_mode: 'Markdown' }
      );
    };

    const sendHelpInfo = (ctx) =>
      ctx.reply(
        [
          '🆘 *Yordam va buyruqlar qo‘llanmasi*',
          '',
          '/start — Botni ishga tushirish va asosiy menyu',
          '/websaytimiz — AFAN&Aboard mini saytini ochish',
          '/apply — Chet elda o‘qish uchun ariza topshirish',
          '/status — Ariza holatini tekshirish',
          '/payment — Oylik to‘lov holatini tekshirish',
          '/receipt — To‘lov chekini yuborish',
          '/programs — O‘quv dasturlari haqida ma’lumot',
          '/ielts — IELTS kurslari haqida ma’lumot',
          '/topik — TOPIK kurslari haqida ma’lumot',
          '/gks — GKS grant dasturi haqida ma’lumot',
          '/contact — Admin bilan bog‘lanish',
          '/help — Yordam va qo‘llanma',
          '',
          '💡 *Maslahat:* /status, /payment yoki /receipt buyrug‘ida o‘zingizning `ZZ1000001` ko‘rinishidagi Passport ID yoki telefon raqamingizni yuboring.',
        ].join('\n'),
        { parse_mode: 'Markdown' }
      );

    // Register slash commands inside Telegram UI menu
    bot.telegram
      .setMyCommands([
        { command: 'start', description: 'Botni ishga tushirish va asosiy menyu' },
        { command: 'websaytimiz', description: 'AFAN&Aboard mini saytini ochish' },
        { command: 'apply', description: 'Chet elda o‘qish uchun ariza topshirish' },
        { command: 'status', description: 'Ariza holatini tekshirish' },
        { command: 'payment', description: 'Oylik to‘lov holatini tekshirish' },
        { command: 'receipt', description: 'To‘lov chekini yuborish' },
        { command: 'programs', description: 'O‘quv dasturlari haqida ma’lumot' },
        { command: 'ielts', description: 'IELTS kurslari haqida ma’lumot' },
        { command: 'topik', description: 'TOPIK kurslari haqida ma’lumot' },
        { command: 'gks', description: 'GKS grant dasturi haqida ma’lumot' },
        { command: 'contact', description: 'Admin bilan bog‘lanish' },
        { command: 'help', description: 'Yordam va qo‘llanma' },
      ])
      .catch((e) => console.warn('[Bot] setMyCommands warning:', e.message));

    // Slash Command Handlers
    bot.start((ctx) => {
      ctx.session = {};
      return ctx.reply(
        `Assalomu alaykum, *${ctx.from?.first_name || 'talaba'}*! 👋\n\n*AFAN&Aboard* xalqaro ta’lim va til markazi botiga xush kelibsiz!\n\nBu yerda siz *Ingliz, Koreys, Nemis, Turk va Xitoy* tillari hamda grant dasturlari bo‘yicha ma’lumot olishingiz, ariza topshirishingiz va oylik to‘lov chekini yuborishingiz mumkin.\n\nQuyidagi tugmalardan birini tanlang:`,
        { parse_mode: 'Markdown', ...mainMenu }
      );
    });

    bot.command('websaytimiz', sendWebsaytimiz);
    bot.command('apply', startApplyFlow);
    bot.command('status', startStatusFlow);
    bot.command('payment', startPaymentCheckFlow);
    bot.command('receipt', startReceiptFlow);
    bot.command('programs', sendProgramsOverview);
    bot.command('ielts', sendIeltsInfo);
    bot.command('topik', sendTopikInfo);
    bot.command('gks', sendGksInfo);
    bot.command('contact', sendContactInfo);
    bot.command('help', sendHelpInfo);

    // Inline Menu Callbacks
    bot.action('menu_apply', (ctx) => {
      ctx.answerCbQuery();
      return startApplyFlow(ctx);
    });
    bot.action('menu_status', (ctx) => {
      ctx.answerCbQuery();
      return startStatusFlow(ctx);
    });
    bot.action('menu_payment', (ctx) => {
      ctx.answerCbQuery();
      return startPaymentCheckFlow(ctx);
    });
    bot.action('menu_receipt', (ctx) => {
      ctx.answerCbQuery();
      return startReceiptFlow(ctx);
    });
    bot.action('menu_programs', (ctx) => {
      ctx.answerCbQuery();
      return sendProgramsOverview(ctx);
    });
    bot.action('menu_contact', (ctx) => {
      ctx.answerCbQuery();
      return sendContactInfo(ctx);
    });

    bot.action(/^quick_apply_(GKS|IELTS|TOPIK|German|Turkish|Chinese|Local)$/, (ctx) => {
      ctx.answerCbQuery();
      const prog = ctx.match[1];
      ctx.session = { flow: 'apply', step: 'fullName', data: { preselectedProgram: prog } };
      return ctx.reply(
        `📝 *${prog}* dasturiga ariza topshirish\n\nIltimos, *to‘liq ism-sharifingizni* kiriting:`,
        { parse_mode: 'Markdown' }
      );
    });

    bot.action(/^apply_prog_(GKS|IELTS|TOPIK|German|Turkish|Chinese|Local)$/, async (ctx) => {
      ctx.answerCbQuery();
      if (!ctx.session || ctx.session.flow !== 'apply') {
        return ctx.reply('Iltimos, avval /apply buyrug‘ini bosing.');
      }
      const program = ctx.match[1];
      const payload = {
        fullName: ctx.session.data.fullName,
        phone: ctx.session.data.phone,
        region: ctx.session.data.region,
        program,
        source: 'telegram',
        telegramChatId: ctx.chat?.id || null,
        notes: `Telegram orqali yuborildi (@${ctx.from.username || ctx.from.id})`,
      };
      ctx.session = {};

      const created = await updateStore((db) => {
        const record = {
          id: getNextId(db.applications),
          ...payload,
          documentUrl: null,
          status: 'pending',
          createdAt: new Date().toISOString(),
        };
        db.applications.unshift(record);
        return record;
      });

      await notifyAdminNewApplication(created).catch(() => {});
      return ctx.reply(
        `✅ Rahmat, *${created.fullName}*!\n\nSizning *${created.program}* dasturi bo‘yicha arizangiz qabul qilindi.\n🆔 Ariza raqami: *#${created.id}*\n📞 Aloqa raqamingiz: *${created.phone}*\n\nTez orada menejerlarimiz siz bilan bog‘lanishadi!`,
        { parse_mode: 'Markdown', ...mainMenu }
      );
    });

    // Text Handler for Multi-step Flows
    bot.on('text', async (ctx) => {
      const text = (ctx.message.text || '').trim();
      if (text.startsWith('/')) return undefined;
      const s = ctx.session;
      if (!s || !s.flow) return undefined;

      // 1. Application Flow
      if (s.flow === 'apply') {
        if (s.step === 'fullName') {
          s.data.fullName = text;
          s.step = 'phone';
          return ctx.reply('2/4-qadam: *Telefon raqamingizni* kiriting:\n(Masalan: `+998 90 123-45-67`)', { parse_mode: 'Markdown' });
        }
        if (s.step === 'phone') {
          s.data.phone = text;
          s.step = 'region';
          return ctx.reply('3/4-qadam: *Viloyatingizni* kiriting:\n(Masalan: Toshkent, Samarqand, Farg‘ona)', { parse_mode: 'Markdown' });
        }
        if (s.step === 'region') {
          s.data.region = text;
          if (s.data.preselectedProgram) {
            const program = s.data.preselectedProgram;
            const payload = {
              fullName: s.data.fullName,
              phone: s.data.phone,
              region: s.data.region,
              program,
              source: 'telegram',
              telegramChatId: ctx.chat?.id || null,
              notes: `Telegram orqali yuborildi (@${ctx.from.username || ctx.from.id})`,
            };
            ctx.session = {};
            const created = await updateStore((db) => {
              const record = { id: getNextId(db.applications), ...payload, documentUrl: null, status: 'pending', createdAt: new Date().toISOString() };
              db.applications.unshift(record);
              return record;
            });
            await notifyAdminNewApplication(created).catch(() => {});
            return ctx.reply(
              `✅ Rahmat, *${created.fullName}*!\n*${created.program}* arizangiz qabul qilindi (#${created.id}). Tez orada bog‘lanamiz!`,
              { parse_mode: 'Markdown', ...mainMenu }
            );
          }
          s.step = 'program';
          return ctx.reply('4/4-qadam: Qaysi *dastur / tilni* tanlaysiz?', { parse_mode: 'Markdown', ...programButtons });
        }
      }

      // 2. Status Lookup (Application OR Student)
      if (s.flow === 'status') {
        const db = await readStore();
        const normalized = text.replace(/\s|-/g, '').toLowerCase();
        const cleanId = Number(text.replace('#', ''));

        const app = db.applications.find(
          (a) =>
            (cleanId && a.id === cleanId) ||
            a.phone.replace(/\s|-/g, '').toLowerCase().includes(normalized) ||
            a.fullName.toLowerCase().includes(text.toLowerCase())
        );

        const student = db.students.find(
          (st) =>
            st.passportId.toLowerCase() === text.toLowerCase() ||
            st.phone.replace(/\s|-/g, '').toLowerCase().includes(normalized)
        );

        ctx.session = {};

        if (student) {
          const group = db.groups.find((g) => g.id === student.groupId);
          return ctx.reply(
            [
              `👤 *Talaba ma’lumoti topildi*`,
              `Ism: *${student.fullName}*`,
              `🆔 Passport: \`${student.passportId}\``,
              `🌐 Til / Dastur: *${student.language || 'English'} • ${student.program}*`,
              `👥 Guruh: *${group ? group.name : 'Belgilanmagan'}*`,
              `📈 Bosqich: *${student.studyStage}*`,
              `💳 To‘lov holati: *${paymentStatusUz(student.paymentStatus)}*`,
            ].join('\n'),
            { parse_mode: 'Markdown', ...mainMenu }
          );
        }

        if (app) {
          return ctx.reply(
            [
              `📩 *Ariza topildi (#${app.id})*`,
              `👤 Ism: *${app.fullName}*`,
              `🎓 Dastur: *${app.program}*`,
              `📍 Viloyat: *${app.region}*`,
              `📌 Holati: *${appStatusUz(app.status)}*`,
            ].join('\n'),
            { parse_mode: 'Markdown', ...mainMenu }
          );
        }

        return ctx.reply(
          'Afsuski, bu ma’lumot bo‘yicha ariza yoki talaba topilmadi. Qaytadan urinib ko‘ring: /status yoki yangi ariza: /apply'
        );
      }

      // 3. Payment Check OR Receipt Lookup
      if (s.flow === 'payment_check' || (s.flow === 'receipt' && s.step === 'lookup')) {
        const db = await readStore();
        const normalized = text.replace(/\s|-/g, '').toLowerCase();
        const student = db.students.find(
          (st) =>
            st.passportId.toLowerCase() === text.toLowerCase() ||
            st.phone.replace(/\s|-/g, '').toLowerCase().includes(normalized)
        );

        if (!student) {
          return ctx.reply('Bu Passport ID yoki telefon bo‘yicha talaba topilmadi. Masalan: `ZZ1000001` yuboring.', { parse_mode: 'Markdown' });
        }

        const group = db.groups.find((g) => g.id === student.groupId);

        if (s.flow === 'payment_check') {
          ctx.session = {};
          return ctx.reply(
            [
              `💳 *Oylik to‘lov holati*`,
              `👤 Talaba: *${student.fullName}*`,
              `🆔 Passport: \`${student.passportId}\``,
              `👥 Guruh: *${group ? group.name : 'Belgilanmagan'}*`,
              `💰 Oylik to‘lov: *${formatUZS(student.monthlyFee)}*`,
              `📌 Holati: *${paymentStatusUz(student.paymentStatus)}*`,
              '',
              student.paymentStatus !== 'paid' ? 'Chek yuborish uchun /receipt buyrug‘ini bosing.' : 'To‘lovingiz tasdiqlangan, rahmat! 🙌',
            ].join('\n'),
            { parse_mode: 'Markdown', ...mainMenu }
          );
        }

        s.step = 'receipt_photo';
        s.studentId = student.id;
        return ctx.reply(
          `✅ Talaba topildi: *${student.fullName}*\nOylik to‘lov: *${formatUZS(student.monthlyFee)}*\nHolati: *${paymentStatusUz(student.paymentStatus)}*\n\n📸 Endi to‘lov chekining *rasmini* shu yerga yuboring:`,
          { parse_mode: 'Markdown' }
        );
      }

      return undefined;
    });

    // Receipt Photo Handler
    bot.on('photo', async (ctx) => {
      const s = ctx.session;
      if (!s || s.flow !== 'receipt' || s.step !== 'receipt_photo' || !s.studentId) {
        return ctx.reply('Chek yuborish uchun avval /receipt buyrug‘ini bosing.');
      }

      const photos = ctx.message.photo;
      const best = photos[photos.length - 1];
      const fileLink = await ctx.telegram.getFileLink(best.file_id);
      const filename = `tg-receipt-${s.studentId}-${Date.now()}.jpg`;
      const destPath = path.join(env.UPLOADS_DIR, 'receipts', filename);
      await downloadFile(fileLink.href, destPath);
      const receiptUrl = `/uploads/receipts/${filename}`;

      const now = new Date();
      const month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

      const result = await updateStore((db) => {
        const student = db.students.find((st) => st.id === s.studentId);
        if (!student) return null;

        const record = {
          id: getNextId(db.payments),
          studentId: student.id,
          groupId: student.groupId,
          month,
          amount: student.monthlyFee,
          status: 'pending',
          method: 'Telegram Chek',
          receiptUrl,
          notes: `Telegram orqali yuklandi (@${ctx.from.username || ctx.from.id})`,
          paidAt: null,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        db.payments.unshift(record);
        student.paymentStatus = 'pending';
        student.updatedAt = new Date().toISOString();
        return { record, student };
      });

      ctx.session = {};
      if (!result) return ctx.reply('Talaba ma’lumoti topilmadi.');

      await notifyAdminNewReceipt(result.record, result.student).catch(() => {});
      return ctx.reply(
        '✅ *To‘lov chekingiz qabul qilindi!*\n\nAdmin panelga tekshirish uchun yuborildi. Holati: *Tekshirilmoqda* ⏳',
        { parse_mode: 'Markdown', ...mainMenu }
      );
    });

    // Admin Inline Callback Actions
    bot.action(/^(app|pay)_(approve|reject)_(\d+)$/, async (ctx) => {
      const [, kind, decision, rawId] = ctx.match;
      const id = Number(rawId);
      const status = decision === 'approve' ? (kind === 'app' ? 'approved' : 'paid') : kind === 'app' ? 'rejected' : 'unpaid';

      const updatedApp = await updateStore((db) => {
        if (kind === 'app') {
          const app = db.applications.find((a) => a.id === id);
          if (app) {
            app.status = status;
            return app;
          }
        } else {
          const pay = db.payments.find((p) => p.id === id);
          if (pay) {
            pay.status = status;
            pay.paidAt = status === 'paid' ? new Date().toISOString() : null;
            const student = db.students.find((s) => s.id === pay.studentId);
            if (student) student.paymentStatus = status;
          }
        }
        return null;
      });

      if (kind === 'app' && updatedApp) {
        await notifyStudentApplicationDecision(updatedApp, status).catch(() => {});
      }

      await ctx.answerCbQuery(`Holati yangilandi: ${status}`);
      return ctx.editMessageReplyMarkup(undefined).catch(() => {});
    });

    const webhookPath = '/api/telegram/webhook';

    if (expressApp && publicBaseUrl.startsWith('https://')) {
      expressApp.use(bot.webhookCallback(webhookPath));
      bot.telegram
        .setWebhook(`${publicBaseUrl}${webhookPath}`)
        .then(() => {
          console.log(`[Bot] AFAN&Aboard Telegram bot active 24/7 via webhook: ${publicBaseUrl}${webhookPath}`);
        })
        .catch((err) => {
          console.warn('[Bot] Webhook setup failed, falling back to polling:', err.message);
          bot.launch().catch(() => {});
        });
    } else {
      bot
        .launch()
        .then(() => {
          console.log('[Bot] AFAN&Aboard Telegram bot launched with all 11 commands (polling mode)!');
        })
        .catch((err) => {
          console.warn('[Bot] Bot polling failed (server continues running normally):', err.message);
        });
    }

    botInstance = bot;
    process.once('SIGINT', () => bot.stop('SIGINT'));
    process.once('SIGTERM', () => bot.stop('SIGTERM'));
    return bot;
  } catch (err) {
    console.warn('[Bot] Failed to initialize Telegram bot. Continuing without bot:', err.message);
    return null;
  }
}

module.exports = {
  initTelegramBot,
  notifyAdminNewApplication,
  notifyAdminNewReceipt,
  notifyStudentApplicationDecision,
};
