// كل ما يتغير عن الشركة موجود هنا: النطاق والأرقام والعنوان والدوام والحسابات.

/** غيّر النطاق قبل النشر: تُبنى منه روابط canonical وصور المشاركة وخريطة الموقع. */
// عند النشر من GitHub تأتي القيمتان والمعاينة من .github/workflows/deploy.yml
const env = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env ?? {};

export const SITE_URL = env.SITE_URL || 'https://masarat.sturdymorningglory.chatgpt.site';

/** المجلد الذي يُرفع إليه الموقع داخل النطاق. اجعله '/' إن كان الموقع في جذر النطاق. */
export const BASE_PATH = env.BASE_PATH || '/website/';
/** نسخة معاينة: تعمل كاملة لكنها محجوبة عن محركات البحث. */
export const PREVIEW = env.PREVIEW === 'true';
/** يحوّل '/about/' إلى '/website/about/'. */
export const path = (p: string) => BASE_PATH.replace(/\/$/, '') + p;

export const company = {
  name: 'مسارات الأعمال المتكاملة',
  unified: '920005009',
  city: 'تبوك',
  district: 'حي المروج ب، بجانب بنك الراجحي',
  map: 'https://maps.app.goo.gl/QFcCpwi5bz4bzSjH8',
  hours: {
    days: 'السبت إلى الخميس',
    morning: '9 صباحًا – 12 ظهرًا',
    evening: '4 مساءً – 10 مساءً',
  },
};

export const departments = {
  admin: { name: 'الإدارة العامة والشراكات', phones: ['0539946650', '0500961221'] },
  personal: { name: 'الخدمات الشخصية', phones: ['0535064761'] },
  digital: { name: 'التطوير الرقمي', phones: ['0567524846'] },
} as const;

export type DepartmentId = keyof typeof departments;

/**
 * توجيه واتساب: أي قسم يستقبل طلبات كل مسار.
 * التوزيع مؤكد من الشركة (2026-12-23). التعديل هنا يكفي للموقع كله.
 */
export const routing = {
  general: 'admin',
  investment: 'admin',
  business: 'admin',
  'real-estate': 'admin',
  finance: 'personal',
  digital: 'digital',
} as const satisfies Record<string, DepartmentId>;

export type RouteId = keyof typeof routing;

export const social = [
  { name: 'تيك توك', url: 'https://www.tiktok.com/@masaratalaamal.co' },
  { name: 'إنستغرام', url: 'https://www.instagram.com/masaratalaamal.co' },
  { name: 'إكس', url: 'https://x.com/masaratalaamal' },
];

/**
 * عناصر الثقة. القسم لا يظهر في الموقع ما دامت القائمة فارغة.
 * أضف محتوى حقيقيًا موثقًا فقط.
 */
export const proof: { title: string; text: string; source: string }[] = [];

export const phoneFor = (route: RouteId): string => departments[routing[route]].phones[0];
export const international = (phone: string) => '966' + phone.replace(/^0/, '');
export const pretty = (phone: string) =>
  phone.startsWith('05') ? phone.replace(/(\d{3})(\d{3})(\d{4})/, '$1 $2 $3') : phone;
export const tel = (phone: string) =>
  phone.startsWith('05') ? `tel:+${international(phone)}` : `tel:${phone}`;
export const whatsapp = (route: RouteId, message: string) =>
  `https://wa.me/${international(phoneFor(route))}?text=${encodeURIComponent(message)}`;

export const generalMessage =
  'السلام عليكم، أرغب في التعرف على خدمات مسارات وحجز الجلسة الاستشارية الأولى.';
