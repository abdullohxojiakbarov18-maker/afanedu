const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const env = require('../config/env');
const { writeStore, ensureUploadsDirs } = require('../data/store');

// Deterministic PRNG (Mulberry32) so seed output is reproducible every time
function createRng(seed) {
  let state = seed >>> 0;
  return function rand() {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const REGIONS_WITH_DISTRICTS = [
  { region: 'Tashkent City', districts: ['Chilanzar', 'Yunusabad', 'Mirzo Ulugbek', 'Shaykhontohur', 'Yakkasaray', 'Olmazor'] },
  { region: 'Tashkent Region', districts: ['Chirchiq', 'Angren', 'Olmaliq', 'Qibray', 'Zangiota', 'Yangiyul'] },
  { region: 'Samarkand', districts: ['Samarkand City', 'Urgut', 'Kattakurgan', 'Bulungur', 'Pastdargom', 'Jomboy'] },
  { region: 'Bukhara', districts: ['Bukhara City', 'Gijduvon', 'Kogon', 'Vobkent', 'Romitan', 'Shofirkon'] },
  { region: 'Andijan', districts: ['Andijan City', 'Asaka', 'Shahrikhon', 'Khojaobod', 'Baliqchi', 'Izboskan'] },
  { region: 'Fergana', districts: ['Fergana City', 'Kokand', 'Margilan', 'Kuva', 'Rishtan', 'Oltiariq'] },
  { region: 'Namangan', districts: ['Namangan City', 'Chust', 'Pop', 'Kosonsoy', 'Turakurgan', 'Uychi'] },
  { region: 'Kashkadarya', districts: ['Karshi', 'Shahrisabz', 'Kitob', 'Guzor', 'Koson', 'Yakkabog'] },
  { region: 'Surkhandarya', districts: ['Termez', 'Denov', 'Sherobod', 'Boysun', 'Jarqurgon', 'Sariosiyo'] },
  { region: 'Khorezm', districts: ['Urgench', 'Khiva', 'Khazarasp', 'Gurlan', 'Shovot', 'Bogot'] },
  { region: 'Navoi', districts: ['Navoi City', 'Zarafshan', 'Karmana', 'Nurota', 'Qiziltepa', 'Uchkuduk'] },
  { region: 'Jizzakh', districts: ['Jizzakh City', 'Zomin', 'Gallaorol', 'Dustlik', 'Paxtakor', 'Forish'] },
  { region: 'Syrdarya', districts: ['Guliston', 'Yangiyer', 'Shirin', 'Sirdaryo District', 'Boyovut', 'Sayxunobod'] },
  { region: 'Republic of Karakalpakstan', districts: ['Nukus', 'Kungrad', 'Beruniy', 'Turtkul', 'Chimbay', 'Moynak'] },
];

const MALE_FIRST_NAMES = [
  'Azizbek', 'Jasurbek', 'Sardor', 'Bekzod', 'Diyorbek', 'Shohjahon', 'Ulugbek', 'Rustam',
  'Bobur', 'Farrukh', 'Sherzod', 'Otabek', 'Islom', 'Timur', 'Javohir', 'Nodirbek',
  'Akmal', 'Mirzo', 'Sanjar', 'Jamshid', 'Murod', 'Shavkat', 'Kamron', 'Oybek',
  'Alisher', 'Asadbek', 'Behruz', 'Elbek', 'Firdavs', 'Ibrohim',
];

const FEMALE_FIRST_NAMES = [
  'Madina', 'Sevara', 'Nilufar', 'Malika', 'Dilnoza', 'Shahnoza', 'Zilola', 'Gulnora',
  'Farida', 'Kamola', 'Mohira', 'Nargiza', 'Rayhona', 'Sabina', 'Zarina', 'Diyora',
  'Munisa', 'Nozima', 'Ozoda', 'Ruxshona', 'Shirin', 'Umida', 'Aziza', 'Barno',
  'Charos', 'Feruza', 'Guzal', 'Hilola', 'Iroda', 'Lola',
];

const LAST_NAMES_MALE = [
  'Karimov', 'Rahimov', 'Toshmatov', 'Yusupov', 'Abdullaev', 'Nazarov', 'Ismoilov', 'Salimov',
  'Khasanov', 'Alimov', 'Mirzaev', 'Sultonov', 'Ergashev', 'Qodirov', 'Sharipov', 'Turaev',
  'Rustamov', 'Mamatov', 'Umarov', 'Xolmatov', 'Bozorov', 'Haydarov', 'Jalilov', 'Kamolov',
];

const LAST_NAMES_FEMALE = LAST_NAMES_MALE.map((n) => `${n}a`);

const PATRONYMIC_STEMS = [
  'Akram', 'Bahrom', 'Dilshod', 'Erkin', 'Farhod', 'Gafur', 'Hamid', 'Ilhom',
  'Jalol', 'Karim', 'Lutfi', 'Mansur', 'Nabijon', 'Olim', 'Pulat', 'Qobil',
  'Ravshan', 'Sobir', 'Tohir', 'Umid', 'Vali', 'Yusuf', 'Zafar', 'Anvar',
];

const STREETS = [
  'Amir Temur Avenue', 'Navoi Street', 'Mustaqillik Street', 'Bunyodkor Avenue',
  'Shota Rustaveli Street', 'Bobur Street', 'Istiqlol Street', 'Beruniy Avenue',
  'Ibn Sino Street', 'Al-Khwarizmi Street', 'Mirzo Ulugbek Street', 'Lutfi Street',
];

const PHONE_PREFIXES = ['90', '91', '93', '94', '97', '99'];

const TEACHER_PROFILES = [
  { firstName: 'Sardor', lastName: 'Karimov', specialty: 'GKS', language: 'Korean', experienceYears: 8, bio: 'Former GKS scholar at Seoul National University. Mentored 140+ successful Korean scholarship applicants.' },
  { firstName: 'Nilufar', lastName: 'Rahimova', specialty: 'IELTS', language: 'English', experienceYears: 7, bio: 'IELTS Band 8.5 certified instructor specializing in Academic Writing and Speaking.' },
  { firstName: 'Bekzod', lastName: 'Toshmatov', specialty: 'TOPIK', language: 'Korean', experienceYears: 6, bio: 'TOPIK Level 6 holder with graduate degree in Korean Linguistics from Yonsei University.' },
  { firstName: 'Malika', lastName: 'Yusupova', specialty: 'IELTS', language: 'English', experienceYears: 5, bio: 'CELTA-certified English mentor focused on Reading strategies and band jump bootcamps.' },
  { firstName: 'Ulugbek', lastName: 'Abdullaev', specialty: 'German', language: 'German', experienceYears: 9, bio: 'Goethe C1 certified instructor preparing students for Studienkolleg & German universities.' },
  { firstName: 'Dilnoza', lastName: 'Nazarova', specialty: 'Turkish', language: 'Turkish', experienceYears: 5, bio: 'TÖMER C1 specialist guiding students to top universities in Istanbul and Ankara.' },
  { firstName: 'Jasurbek', lastName: 'Ismoilov', specialty: 'Chinese', language: 'Chinese', experienceYears: 7, bio: 'HSK 6 instructor supporting scholarship applicants for Beijing and Shanghai universities.' },
  { firstName: 'Sevara', lastName: 'Salimova', specialty: 'IELTS', language: 'English', experienceYears: 6, bio: 'IELTS Band 8.0 coach focused on intensive exam simulations and structured feedback.' },
  { firstName: 'Farrukh', lastName: 'Khasanov', specialty: 'Local', language: 'English', experienceYears: 6, bio: 'Math & English entrance exam mentor for local international branch universities.' },
  { firstName: 'Shahnoza', lastName: 'Alimova', specialty: 'German', language: 'German', experienceYears: 4, bio: 'Specialist in TestDaF / Goethe B2 speaking and academic German preparation.' },
  { firstName: 'Otabek', lastName: 'Mirzaev', specialty: 'Turkish', language: 'Turkish', experienceYears: 8, bio: 'Turkish language & YÖS admissions coordinator with partner university ties.' },
];

const AVATAR_COLORS = ['#1A73E8', '#188038', '#E37400', '#A142F4', '#D93025', '#007B83', '#3C4043', '#1967D2'];

function buildInitialsAvatar(firstName, lastName, color) {
  const initials = `${(firstName || 'S')[0]}${(lastName || 'A')[0]}`.toUpperCase();
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128"><rect width="128" height="128" rx="64" fill="${color}"/><text x="64" y="76" font-family="Inter, Arial, sans-serif" font-size="46" font-weight="600" fill="#ffffff" text-anchor="middle">${initials}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function generateCompanyDocSvg({ title, subtitle, docNumber, category, accent }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="620" viewBox="0 0 900 620">
  <rect width="900" height="620" fill="#F8F9FA"/>
  <rect x="34" y="34" width="832" height="552" rx="18" fill="#FFFFFF" stroke="#DADCE0" stroke-width="2"/>
  <rect x="34" y="34" width="832" height="110" rx="18" fill="${accent}"/>
  <rect x="34" y="114" width="832" height="30" fill="${accent}"/>
  <text x="72" y="88" font-family="Inter, Arial, sans-serif" font-size="16" font-weight="600" fill="#E8F0FE" letter-spacing="2">AFAN&amp;Aboard CRM &amp; PORTAL • OFFICIAL RECORD</text>
  <text x="72" y="122" font-family="Inter, Arial, sans-serif" font-size="28" font-weight="700" fill="#FFFFFF">${title}</text>
  <text x="72" y="210" font-family="Inter, Arial, sans-serif" font-size="20" font-weight="600" fill="#202124">${subtitle}</text>
  <text x="72" y="248" font-family="Inter, Arial, sans-serif" font-size="15" fill="#5F6368">Category: ${category}   |   Document Ref: ${docNumber}</text>
  <line x1="72" y1="278" x2="828" y2="278" stroke="#E8EAED" stroke-width="2"/>
  <rect x="72" y="308" width="520" height="16" rx="8" fill="#E8EAED"/>
  <rect x="72" y="340" width="720" height="14" rx="7" fill="#F1F3F4"/>
  <rect x="72" y="368" width="680" height="14" rx="7" fill="#F1F3F4"/>
  <rect x="72" y="396" width="620" height="14" rx="7" fill="#F1F3F4"/>
  <rect x="72" y="424" width="500" height="14" rx="7" fill="#F1F3F4"/>
  <circle cx="740" cy="465" r="56" fill="none" stroke="${accent}" stroke-width="4" stroke-dasharray="6,4"/>
  <text x="740" y="460" font-family="Inter, Arial, sans-serif" font-size="13" font-weight="700" fill="${accent}" text-anchor="middle">VERIFIED</text>
  <text x="740" y="480" font-family="Inter, Arial, sans-serif" font-size="11" fill="#5F6368" text-anchor="middle">2026–2028</text>
  <text x="72" y="518" font-family="Inter, Arial, sans-serif" font-size="14" font-weight="600" fill="#3C4043">Authorized Signatory: Director, AFAN&amp;Aboard Education Center</text>
  <text x="72" y="544" font-family="Inter, Arial, sans-serif" font-size="12" fill="#80868B">Tashkent, Republic of Uzbekistan • Sample Demo Document for Presentation</text>
</svg>`;
}

function getPastDates(daysCount) {
  const dates = [];
  const today = new Date();
  for (let i = daysCount - 1; i >= 0; i -= 1) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    dates.push(d.toISOString().slice(0, 10));
  }
  return dates;
}

function formatMonth(dateObj) {
  const year = dateObj.getFullYear();
  const month = String(dateObj.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

async function generateSeedData() {
  await ensureUploadsDirs();
  const rand = createRng(20261223);

  const adminPasswordHash = await bcrypt.hash('admin123!', 10);
  const teacherPasswordHash = await bcrypt.hash('teacher123!', 10);

  const users = [
    {
      id: 1,
      name: 'Abdulloh Karimov (Admin)',
      email: 'admin&afan@gmail.com',
      passwordHash: adminPasswordHash,
      role: 'admin',
      teacherId: null,
      createdAt: new Date().toISOString(),
    },
  ];

  // 11 Teachers
  const teachers = TEACHER_PROFILES.map((profile, idx) => {
    const id = idx + 1;
    const prefix = PHONE_PREFIXES[idx % PHONE_PREFIXES.length];
    const phone = `+998 ${prefix} 000-${String(10 + idx).padStart(2, '0')}-${String(20 + idx * 3).padStart(2, '0')}`;
    const email = id === 1 ? 'teacher&afan@gmail.com' : `teacher${id}@studyabroad.uz`;
    const color = AVATAR_COLORS[idx % AVATAR_COLORS.length];

    users.push({
      id: id + 1,
      name: `${profile.firstName} ${profile.lastName}`,
      email,
      passwordHash: teacherPasswordHash,
      role: 'teacher',
      teacherId: id,
      createdAt: new Date().toISOString(),
    });

    return {
      id,
      firstName: profile.firstName,
      lastName: profile.lastName,
      fullName: `${profile.firstName} ${profile.lastName}`,
      email,
      phone,
      specialty: profile.specialty,
      language: profile.language,
      experienceYears: profile.experienceYears,
      bio: profile.bio,
      avatarUrl: buildInitialsAvatar(profile.firstName, profile.lastName, color),
      status: 'active',
      createdAt: new Date().toISOString(),
    };
  });

  // 22 Groups (2 groups per teacher, maxCapacity 15)
  const scheduleSlots = [
    'Mon / Wed / Fri • 09:00–11:00',
    'Tue / Thu / Sat • 09:00–11:00',
    'Mon / Wed / Fri • 14:00–16:00',
    'Tue / Thu / Sat • 14:00–16:00',
    'Mon / Wed / Fri • 16:30–18:30',
    'Tue / Thu / Sat • 16:30–18:30',
  ];

  const groups = [];
  for (let t = 0; t < teachers.length; t += 1) {
    const teacher = teachers[t];
    for (let g = 0; g < 2; g += 1) {
      const groupId = t * 2 + g + 1;
      const tier = g === 0 ? 'A' : 'B';
      groups.push({
        id: groupId,
        name: `${teacher.specialty}-${String(groupId).padStart(2, '0')}${tier}`,
        program: teacher.specialty,
        language: teacher.language,
        teacherId: teacher.id,
        room: `Room ${201 + (groupId % 10)}`,
        schedule: scheduleSlots[groupId % scheduleSlots.length],
        maxCapacity: 15,
        status: 'active',
        createdAt: new Date().toISOString(),
      });
    }
  }

  // 7 Pre-seeded Programs covering English, Korean, German, Turkish, Chinese & Local
  const programs = [
    {
      id: 1,
      code: 'GKS',
      language: 'Korean',
      title: 'Global Korea Scholarship (GKS)',
      country: 'South Korea',
      duration: '12 Months',
      monthlyFee: 1400000,
      currency: 'UZS',
      description: 'Comprehensive scholarship preparation covering Korean language foundation, university matching, personal statement coaching, and embassy interview prep.',
      highlights: ['Full tuition & stipend track', '1-on-1 SOP & study plan mentoring', 'TOPIK + Interview mock sessions', 'Partner universities in Seoul & Busan'],
      intake: 'Spring & Autumn',
      status: 'active',
    },
    {
      id: 2,
      code: 'IELTS',
      language: 'English',
      title: 'IELTS Academic (English)',
      country: 'UK / USA / Europe / Asia',
      duration: '6 Months',
      monthlyFee: 1100000,
      currency: 'UZS',
      description: 'Structured Academic English program designed to raise students from Band 5.0 to 7.5+ through weekly mock tests and speaking labs.',
      highlights: ['Target Band 7.0–8.5', 'Weekly official-style mock exams', 'Individual essay feedback', 'Small groups (max 15 students)'],
      intake: 'Monthly Rolling',
      status: 'active',
    },
    {
      id: 3,
      code: 'TOPIK',
      language: 'Korean',
      title: 'TOPIK Korean Language Track',
      country: 'South Korea',
      duration: '9 Months',
      monthlyFee: 1000000,
      currency: 'UZS',
      description: 'Intensive Korean proficiency curriculum from Hangul fundamentals to TOPIK II Level 5–6, tailored for Korean university admissions.',
      highlights: ['TOPIK I & II complete roadmap', 'Listening & Reading speed drills', 'Formal writing (51–54) workshops', 'Certified TOPIK Level 6 instructors'],
      intake: 'Every 2 Months',
      status: 'active',
    },
    {
      id: 4,
      code: 'German',
      language: 'German',
      title: 'German Language (Goethe / TestDaF)',
      country: 'Germany / Austria',
      duration: '9 Months',
      monthlyFee: 1200000,
      currency: 'UZS',
      description: 'Step-by-step German from A1 to B2/C1 preparing students for tuition-free German public universities and Studienkolleg entrance exams.',
      highlights: ['Goethe & TestDaF exam prep', 'Studienkolleg advising', 'Speaking & Hören intensive labs', 'C1 certified instructors'],
      intake: 'Monthly Rolling',
      status: 'active',
    },
    {
      id: 5,
      code: 'Turkish',
      language: 'Turkish',
      title: 'Turkish Language (TÖMER / YÖS)',
      country: 'Turkey',
      duration: '6 Months',
      monthlyFee: 900000,
      currency: 'UZS',
      description: 'Complete Turkish language course preparing students for TÖMER C1 certificates and Türkiye Bursları scholarship applications.',
      highlights: ['A1 to C1 structured path', 'Türkiye Bursları guidance', 'University YÖS support', 'Istanbul & Ankara partners'],
      intake: 'Monthly Rolling',
      status: 'active',
    },
    {
      id: 6,
      code: 'Chinese',
      language: 'Chinese',
      title: 'Chinese Language (HSK 1–6)',
      country: 'China',
      duration: '9 Months',
      monthlyFee: 1150000,
      currency: 'UZS',
      description: 'Intensive Mandarin Chinese track preparing students for HSK 4–5 certificates and CSC Chinese Government Scholarship applications.',
      highlights: ['HSK & HSKK exam prep', 'Character writing & tone mastery', 'CSC scholarship advising', 'Beijing & Shanghai partners'],
      intake: 'Every 2 Months',
      status: 'active',
    },
    {
      id: 7,
      code: 'Local',
      language: 'English',
      title: 'Local Uzbekistan Universities',
      country: 'Uzbekistan',
      duration: '6 Months',
      monthlyFee: 850000,
      currency: 'UZS',
      description: 'Targeted entrance exam preparation for WIUT, INHA Tashkent, MDIST, Turin Polytechnic, and Amity.',
      highlights: ['Math & English entrance prep', 'University application support', 'Scholarship test simulations', 'Career & faculty guidance'],
      intake: 'Monthly Rolling',
      status: 'active',
    },
  ];

  // Build EXACTLY 200 Students distributed evenly across 14 regions and 22 groups
  const pastDates = getPastDates(7);
  const currentMonth = formatMonth(new Date());
  const prevDate = new Date();
  prevDate.setMonth(prevDate.getMonth() - 1);
  const previousMonth = formatMonth(prevDate);

  const students = [];
  const attendance = [];
  const payments = [];

  let attendanceIdCounter = 1;
  let paymentIdCounter = 1;

  for (let i = 1; i <= 200; i += 1) {
    const isFemale = i % 2 === 0;
    const gender = isFemale ? 'female' : 'male';
    const firstName = isFemale
      ? FEMALE_FIRST_NAMES[(i * 7) % FEMALE_FIRST_NAMES.length]
      : MALE_FIRST_NAMES[(i * 5) % MALE_FIRST_NAMES.length];
    const lastName = isFemale
      ? LAST_NAMES_FEMALE[(i * 3) % LAST_NAMES_FEMALE.length]
      : LAST_NAMES_MALE[(i * 3) % LAST_NAMES_MALE.length];
    const stem = PATRONYMIC_STEMS[(i * 11) % PATRONYMIC_STEMS.length];
    const patronymic = isFemale ? `${stem}ovna` : `${stem}ovich`;

    // Even distribution across all 14 regions
    const regionObj = REGIONS_WITH_DISTRICTS[(i - 1) % REGIONS_WITH_DISTRICTS.length];
    const district = regionObj.districts[(i + Math.floor(i / 14)) % regionObj.districts.length];
    const streetAddress = `${STREETS[i % STREETS.length]}, ${10 + (i % 140)}`;

    // Even distribution across all 22 groups (each group gets 9 or 10 students, strictly <= 15)
    const group = groups[(i - 1) % groups.length];
    const teacher = teachers.find((t) => t.id === group.teacherId);
    const program = group.program;

    const age = 17 + (i % 10); // 17–26
    const passportId = `ZZ${String(1000000 + i)}`;
    const prefix = PHONE_PREFIXES[i % PHONE_PREFIXES.length];
    const phone = `+998 ${prefix} 000-${String(10 + (i % 89)).padStart(2, '0')}-${String(10 + ((i * 7) % 89)).padStart(2, '0')}`;

    const stageRoll = i % 10;
    const studyStage = stageRoll < 2 ? 'started' : stageRoll < 8 ? 'in_progress' : 'graduated';

    // Language certificates
    const hasIelts = program === 'IELTS' ? rand() > 0.25 : rand() > 0.62;
    const ieltsScores = [5.0, 5.5, 6.0, 6.5, 7.0, 7.5, 8.0, 8.5];
    const ielts = hasIelts
      ? {
          hasCertificate: true,
          score: ieltsScores[Math.floor(rand() * ieltsScores.length)],
          certId: `IELTS-UZ-${20260000 + i}`,
        }
      : { hasCertificate: false, score: null, certId: null };

    const hasTopik = program === 'TOPIK' || program === 'GKS' ? rand() > 0.28 : rand() > 0.78;
    const topik = hasTopik
      ? {
          hasCertificate: true,
          level: 1 + Math.floor(rand() * 6), // 1..6
          certId: `TOPIK-${20260000 + i}`,
        }
      : { hasCertificate: false, level: null, certId: null };

    // Monthly fee aligned with program (800,000 to 1,500,000 UZS)
    const programFees = {
      GKS: 1400000,
      IELTS: 1100000,
      TOPIK: 1000000,
      German: 1200000,
      Turkish: 900000,
      Chinese: 1150000,
      Local: 850000,
    };
    const feeVariance = ((i % 3) - 1) * 50000;
    const monthlyFee = Math.max(800000, Math.min(1500000, (programFees[program] || 1000000) + feeVariance));

    // Payment status distribution
    const payRoll = rand();
    let paymentStatus = 'paid';
    if (payRoll > 0.62 && payRoll <= 0.75) paymentStatus = 'pending';
    else if (payRoll > 0.75 && payRoll <= 0.9) paymentStatus = 'unpaid';
    else if (payRoll > 0.9) paymentStatus = 'overdue';

    // Past 7 days attendance records
    const attendanceRecords = pastDates.map((dateStr, dIdx) => {
      const r = rand();
      const status = r < 0.78 ? 'present' : r < 0.91 ? 'late' : 'absent';
      const checkInHour = status === 'present' ? '08' : '09';
      const checkInMin = status === 'present' ? String(45 + Math.floor(rand() * 14)).padStart(2, '0') : String(5 + Math.floor(rand() * 20)).padStart(2, '0');
      const checkIn = status === 'absent' ? null : `${checkInHour}:${checkInMin}`;
      const checkOut = status === 'absent' ? null : `11:${String(Math.floor(rand() * 10)).padStart(2, '0')}`;

      const record = {
        id: attendanceIdCounter++,
        studentId: i,
        groupId: group.id,
        teacherId: teacher.id,
        date: dateStr,
        status,
        checkIn,
        checkOut,
        note: status === 'late' ? 'Traffic delay' : status === 'absent' ? 'Unexcused absence' : '',
        markedBy: teacher.fullName,
        updatedAt: `${dateStr}T${checkIn || '09:00'}:00.000Z`,
      };
      attendance.push(record);

      return {
        date: dateStr,
        status,
        checkIn,
        checkOut,
      };
    });

    // Current month payment record
    payments.push({
      id: paymentIdCounter++,
      studentId: i,
      groupId: group.id,
      month: currentMonth,
      amount: monthlyFee,
      status: paymentStatus,
      method: paymentStatus === 'paid' ? (i % 3 === 0 ? 'Cash' : i % 3 === 1 ? 'Click' : 'Payme') : 'Pending',
      receiptUrl: null,
      notes: paymentStatus === 'paid' ? 'Verified monthly tuition payment.' : paymentStatus === 'overdue' ? 'Reminder sent via Telegram/SMS.' : '',
      paidAt: paymentStatus === 'paid' ? `${currentMonth}-${String(1 + (i % 15)).padStart(2, '0')}T10:30:00.000Z` : null,
      createdAt: `${currentMonth}-01T09:00:00.000Z`,
      updatedAt: new Date().toISOString(),
    });

    // Previous month payment record for first 80 students (richer history)
    if (i <= 80) {
      payments.push({
        id: paymentIdCounter++,
        studentId: i,
        groupId: group.id,
        month: previousMonth,
        amount: monthlyFee,
        status: 'paid',
        method: i % 2 === 0 ? 'Payme' : 'Click',
        receiptUrl: null,
        notes: 'Previous month settled on time.',
        paidAt: `${previousMonth}-${String(2 + (i % 18)).padStart(2, '0')}T11:15:00.000Z`,
        createdAt: `${previousMonth}-01T09:00:00.000Z`,
        updatedAt: `${previousMonth}-20T12:00:00.000Z`,
      });
    }

    students.push({
      id: i,
      firstName,
      lastName,
      patronymic,
      fullName: `${lastName} ${firstName} ${patronymic}`,
      gender,
      age,
      passportId,
      phone,
      region: regionObj.region,
      district,
      streetAddress,
      avatarUrl: buildInitialsAvatar(firstName, lastName, AVATAR_COLORS[i % AVATAR_COLORS.length]),
      groupId: group.id,
      teacherId: teacher.id,
      program,
      language: group.language || 'English',
      studyStage,
      ielts,
      topik,
      monthlyFee,
      paymentStatus,
      attendanceRecords,
      enrolledAt: `2026-${String(1 + (i % 9)).padStart(2, '0')}-${String(5 + (i % 20)).padStart(2, '0')}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
  }

  // Generate 4 official-looking sample company doc SVG files into /uploads/docs/
  const docSpecs = [
    {
      filename: 'state-license-2026.svg',
      title: 'State Education License',
      subtitle: 'Ministry of Higher Education, Science and Innovations',
      docNumber: 'LIC-UZ-2026-0491',
      category: 'License',
      accent: '#1A73E8',
      description: 'Official authorization to conduct international language preparation and university consulting services in Uzbekistan.',
    },
    {
      filename: 'iso-quality-certificate.svg',
      title: 'Quality Management Certificate',
      subtitle: 'ISO 9001:2015 Educational Service Standard',
      docNumber: 'CERT-ISO-2026-882',
      category: 'Certificate',
      accent: '#188038',
      description: 'Certified student placement process, academic mentoring standards, and transparent reporting compliance.',
    },
    {
      filename: 'sample-signed-contract.svg',
      title: 'Sample Signed Student Contract',
      subtitle: 'Bilateral Tuition & Study-Abroad Service Agreement',
      docNumber: 'CTR-SA-2026-0114',
      category: 'Contract',
      accent: '#E37400',
      description: 'Standard transparent agreement outlining monthly tuition, attendance requirements, and university application milestones.',
    },
    {
      filename: 'gks-partner-memo.svg',
      title: 'GKS Partner University Memorandum',
      subtitle: 'Academic Exchange & Scholarship Cooperation MOU',
      docNumber: 'MOU-KR-2026-305',
      category: 'Partner Memo',
      accent: '#7627BB',
      description: 'Cooperation memorandum supporting Uzbek students applying to partner institutions in South Korea.',
    },
  ];

  const docsDir = path.join(env.UPLOADS_DIR, 'docs');
  const companyDocs = docSpecs.map((spec, idx) => {
    const filePath = path.join(docsDir, spec.filename);
    fs.writeFileSync(filePath, generateCompanyDocSvg(spec), 'utf-8');
    return {
      id: idx + 1,
      title: spec.title,
      category: spec.category,
      docNumber: spec.docNumber,
      description: spec.description,
      fileUrl: `/uploads/docs/${spec.filename}`,
      mimeType: 'image/svg+xml',
      uploadedBy: 'admin@studyabroad.uz',
      createdAt: new Date(Date.now() - (idx + 1) * 86400000 * 12).toISOString(),
    };
  });

  // 8 Sample Incoming Applications
  const applications = [
    { id: 1, fullName: 'Murodjon Qodirov', phone: '+998 90 123-45-67', region: 'Tashkent City', program: 'GKS', source: 'website', status: 'pending', notes: 'Current TOPIK Level 3, targeting Seoul National University.', documentUrl: null, createdAt: new Date(Date.now() - 86400000 * 1).toISOString() },
    { id: 2, fullName: 'Dilafruz Karimova', phone: '+998 91 234-56-78', region: 'Samarkand', program: 'IELTS', source: 'telegram', status: 'pending', notes: 'Needs Band 7.5 before August intake.', documentUrl: null, createdAt: new Date(Date.now() - 86400000 * 2).toISOString() },
    { id: 3, fullName: 'Shoxrux Ergashev', phone: '+998 93 345-67-89', region: 'Fergana', program: 'TOPIK', source: 'website', status: 'approved', notes: 'Assigned to morning consultation slot.', documentUrl: null, createdAt: new Date(Date.now() - 86400000 * 3).toISOString() },
    { id: 4, fullName: 'Zuhra Toshmatova', phone: '+998 94 456-78-90', region: 'Bukhara', program: 'Local', source: 'telegram', status: 'approved', notes: 'Preparing for WIUT foundation admission.', documentUrl: null, createdAt: new Date(Date.now() - 86400000 * 4).toISOString() },
    { id: 5, fullName: 'Javlonbek Rustamov', phone: '+998 97 567-89-01', region: 'Andijan', program: 'GKS', source: 'website', status: 'pending', notes: 'Interested in graduate CS track in South Korea.', documentUrl: null, createdAt: new Date(Date.now() - 86400000 * 5).toISOString() },
    { id: 6, fullName: 'Nigora Salimova', phone: '+998 99 678-90-12', region: 'Namangan', program: 'IELTS', source: 'website', status: 'rejected', notes: 'Requested weekend-only schedule not yet available.', documentUrl: null, createdAt: new Date(Date.now() - 86400000 * 6).toISOString() },
    { id: 7, fullName: 'Islomjon Umarov', phone: '+998 90 789-01-23', region: 'Kashkadarya', program: 'TOPIK', source: 'telegram', status: 'pending', notes: 'Beginner Korean learner, ready to start next month.', documentUrl: null, createdAt: new Date(Date.now() - 86400000 * 7).toISOString() },
    { id: 8, fullName: 'Laylo Nazarova', phone: '+998 93 890-12-34', region: 'Republic of Karakalpakstan', program: 'GKS', source: 'website', status: 'approved', notes: 'Strong academic GPA (4.8/5.0).', documentUrl: null, createdAt: new Date(Date.now() - 86400000 * 8).toISOString() },
  ];

  const db = {
    meta: {
      seededAt: new Date().toISOString(),
      version: 1,
      counts: {
        users: users.length,
        teachers: teachers.length,
        groups: groups.length,
        students: students.length,
        programs: programs.length,
        companyDocs: companyDocs.length,
        applications: applications.length,
      },
    },
    users,
    teachers,
    groups,
    students,
    attendance,
    payments,
    programs,
    companyDocs,
    applications,
  };

  await writeStore(db);
  return db;
}

if (require.main === module) {
  generateSeedData()
    .then((db) => {
      console.log(
        `[Seed] Database seeded successfully: ${db.students.length} students, ${db.teachers.length} teachers, ${db.groups.length} groups, ${db.programs.length} programs, ${db.companyDocs.length} company docs.`
      );
      process.exit(0);
    })
    .catch((err) => {
      console.error('[Seed] Failed:', err);
      process.exit(1);
    });
}

module.exports = { generateSeedData, REGIONS_WITH_DISTRICTS };

