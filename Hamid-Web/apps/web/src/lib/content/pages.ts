import type { Locale } from "@hamid/core";

type Bi<T> = Record<Locale, T>;

/** Search-result title and description for every public page. */
export const META: Record<string, Bi<{ title: string; description: string }>> = {
  home: {
    en: { title: "Egyptian Coffee Roasters since 1975", description: "Freshly roasted Egyptian coffee, Turkish blends and espresso from Hamid Afandi's own roastery in Mansoura. Browse the menu or order online." },
    ar: { title: "محمصة قهوة مصرية منذ 1975", description: "بن محمّص طازج وخلطات تركي وإسبريسو من محمصة حميد أفندي في المنصورة. تصفّح المنيو أو اطلب أونلاين." },
  },
  menu: {
    en: { title: "Café Menu & Prices", description: "The full Hamid Afandi café menu with prices: espresso, Turkish coffee, iced drinks, fresh juices, cocktails, milkshakes, smoothies and waffles." },
    ar: { title: "المنيو والأسعار", description: "منيو حميد أفندي الكامل بالأسعار: إسبريسو، قهوة تركي، مشروبات باردة، عصائر طازجة، كوكتيلات، ميلك شيك، سموذي ووافل." },
  },
  store: {
    en: { title: "Online Coffee Store", description: "Order Hamid Afandi coffee beans, Turkish blends, espresso and accessories online, with delivery or free pickup from our Mansoura branch." },
    ar: { title: "متجر القهوة أونلاين", description: "اطلب حبوب بن حميد أفندي وخلطات التركي والإسبريسو أونلاين، مع التوصيل أو الاستلام المجاني من فرع المنصورة." },
  },
  coffee: {
    en: { title: "Our Coffee Origins", description: "Meet the origins behind our blends: Ethiopia, Brazil, Colombia and Yemen, each chosen and roasted for its own character." },
    ar: { title: "أصول قهوتنا", description: "تعرّف على أصول خلطاتنا: إثيوبيا والبرازيل وكولومبيا واليمن، وكل أصل نختاره ونحمّصه لنكهته الخاصة." },
  },
  about: {
    en: { title: "Our Story since 1975", description: "How Hamid Afandi grew from one promise in 1975 into Mansoura's home for real coffee, roasting and grinding every blend in-house." },
    ar: { title: "قصتنا منذ 1975", description: "كيف بدأ حميد أفندي بوعد بسيط عام 1975 وأصبح بيت القهوة الأصيلة في المنصورة، بتحميص وطحن كل خلطة بأيدينا." },
  },
  branches: {
    en: { title: "Branches & Opening Hours", description: "Hamid Afandi branches in Mansoura, Nabaroh and Kafr El Sheikh: addresses, phone numbers and directions." },
    ar: { title: "الفروع ومواعيد العمل", description: "فروع حميد أفندي في المنصورة ونبروه وكفر الشيخ: العناوين وأرقام التليفون والاتجاهات." },
  },
  contact: {
    en: { title: "Contact Us", description: "Send Hamid Afandi a question, feedback or a wholesale inquiry. We usually reply within one to two business days." },
    ar: { title: "تواصل معنا", description: "أرسل لحميد أفندي سؤالك أو ملاحظتك أو طلب الجملة. نرد عادةً خلال يوم إلى يومي عمل." },
  },
  faq: {
    en: { title: "Frequently Asked Questions", description: "Answers about ordering, payment, delivery, returns and wholesale at Hamid Afandi." },
    ar: { title: "الأسئلة الشائعة", description: "إجابات عن الطلب والدفع والتوصيل والإرجاع والبيع بالجملة في حميد أفندي." },
  },
  careers: {
    en: { title: "Careers", description: "Work with Hamid Afandi in Mansoura as a barista, roastery assistant or store manager." },
    ar: { title: "وظائف", description: "انضم إلى فريق حميد أفندي في المنصورة: باريستا أو مساعد محمصة أو مدير فرع." },
  },
  wholesale: {
    en: { title: "Wholesale Coffee", description: "Wholesale coffee for cafés, hotels and offices: custom roasts, steady supply and one point of contact." },
    ar: { title: "قهوة بالجملة", description: "قهوة بالجملة للكافيهات والفنادق والمكاتب: تحميص حسب الطلب وتوريد منتظم ومسؤول واحد لخدمتك." },
  },
  sourcing: {
    en: { title: "How We Source Our Beans", description: "Where Hamid Afandi's beans come from and what each origin brings to the cup." },
    ar: { title: "مصادر البن", description: "من أين يأتي بن حميد أفندي وما الذي يضيفه كل أصل إلى الفنجان." },
  },
  brewing: {
    en: { title: "Coffee Brewing Guides", description: "Step-by-step guides to making Turkish coffee, espresso and pour-over at home." },
    ar: { title: "طرق تحضير القهوة", description: "خطوات بسيطة لتحضير القهوة التركي والإسبريسو والقهوة المقطرة في البيت." },
  },
  shipping: {
    en: { title: "Shipping & Returns", description: "Delivery times, free pickup and what to do if your order arrives damaged or incorrect." },
    ar: { title: "الشحن والإرجاع", description: "مواعيد التوصيل والاستلام المجاني وماذا تفعل إذا وصل طلبك تالفًا أو غير صحيح." },
  },
  privacy: {
    en: { title: "Privacy Policy", description: "What information Hamid Afandi collects, why, who processes it and the choices you have." },
    ar: { title: "سياسة الخصوصية", description: "ما البيانات التي يجمعها حميد أفندي ولماذا ومن يعالجها وما اختياراتك." },
  },
  terms: {
    en: { title: "Terms & Conditions", description: "The terms that apply when you use the Hamid Afandi website or place an order." },
    ar: { title: "الشروط والأحكام", description: "الشروط التي تنطبق عند استخدام موقع حميد أفندي أو الطلب منه." },
  },
  login: { en: { title: "Sign in", description: "Sign in to your Hamid Afandi account." }, ar: { title: "تسجيل الدخول", description: "سجّل الدخول إلى حسابك في حميد أفندي." } },
  register: { en: { title: "Create an account", description: "Create a Hamid Afandi account to track orders and save addresses." }, ar: { title: "إنشاء حساب", description: "أنشئ حسابًا في حميد أفندي لمتابعة طلباتك وحفظ عناوينك." } },
  password: { en: { title: "Reset your password", description: "Reset the password for your Hamid Afandi account." }, ar: { title: "إعادة تعيين كلمة المرور", description: "أعد تعيين كلمة مرور حسابك في حميد أفندي." } },
  verify: { en: { title: "Verify your email", description: "Confirm the email address on your account." }, ar: { title: "تأكيد البريد الإلكتروني", description: "أكّد البريد الإلكتروني الخاص بحسابك." } },
  cart: { en: { title: "Your cart", description: "Review the items in your cart." }, ar: { title: "سلتك", description: "راجع المنتجات في سلتك." } },
  checkout: { en: { title: "Checkout", description: "Complete your order." }, ar: { title: "إتمام الطلب", description: "أكمل طلبك." } },
  account: { en: { title: "My account", description: "Your orders and saved addresses." }, ar: { title: "حسابي", description: "طلباتك وعناوينك المحفوظة." } },
  order: { en: { title: "Order status", description: "Follow the status of your order." }, ar: { title: "حالة الطلب", description: "تابع حالة طلبك." } },
};

export interface LegalSection {
  title: string;
  body: string[];
}

export const LEGAL_UPDATED = "2026-12-28";

export const LEGAL: Bi<{ eyebrow: string; updated: string; contact: string }> = {
  en: { eyebrow: "Legal", updated: "Last updated:", contact: "Contact us" },
  ar: { eyebrow: "قانوني", updated: "آخر تحديث:", contact: "تواصل معنا" },
};

export const PRIVACY: Bi<LegalSection[]> = {
  en: [
    { title: "Information we collect", body: ["When you create an account, place an order or contact us, we collect your name, email address, phone number, delivery address and order history.", "If you pay by InstaPay, we also store the payment screenshot you upload so our team can verify the transfer."] },
    { title: "How we use it", body: ["We use your information to prepare and deliver orders, manage your account, answer your messages and improve our menu and store. We do not sell your personal data."] },
    { title: "Who processes it for us", body: ["Our hosting provider stores the website and its database, Cloudinary stores images including payment screenshots, and our email provider delivers messages. If you accept analytics cookies, Google Analytics processes usage data."] },
    { title: "Cookies", body: ["Essential cookies keep you signed in and remember your cart, language and cookie choice.", "Analytics cookies are only used if you accept them. You can change your choice at any time from “Cookie settings” at the bottom of any page."] },
    { title: "Your choices", body: ["You can update your details and addresses from your account page, and ask us for a copy of your data or to delete your account by contacting us. We may keep order records where the law requires it."] },
  ],
  ar: [
    { title: "البيانات التي نجمعها", body: ["عند إنشاء حساب أو تنفيذ طلب أو التواصل معنا، نجمع اسمك وبريدك الإلكتروني ورقم هاتفك وعنوان التوصيل وسجل طلباتك.", "إذا دفعت عبر إنستاباي، نحتفظ أيضًا بصورة التحويل التي ترفعها ليتمكن فريقنا من مراجعتها."] },
    { title: "كيف نستخدمها", body: ["نستخدم بياناتك لتحضير الطلبات وتوصيلها وإدارة حسابك والرد على رسائلك وتحسين المنيو والمتجر. لا نبيع بياناتك الشخصية."] },
    { title: "من يعالجها لصالحنا", body: ["تستضيف شركة الاستضافة الموقع وقاعدة بياناته، وتحفظ Cloudinary الصور ومنها صور التحويل، وترسل خدمة البريد رسائلنا. وإذا وافقت على كوكيز التحليلات، تعالج Google Analytics بيانات الاستخدام."] },
    { title: "ملفات الكوكيز", body: ["الكوكيز الأساسية تحفظ تسجيل دخولك وسلتك ولغتك واختيارك للكوكيز.", "كوكيز التحليلات لا تعمل إلا بموافقتك. يمكنك تغيير اختيارك في أي وقت من «إعدادات الكوكيز» أسفل أي صفحة."] },
    { title: "اختياراتك", body: ["يمكنك تعديل بياناتك وعناوينك من صفحة حسابك، وطلب نسخة من بياناتك أو حذف حسابك بالتواصل معنا. قد نحتفظ بسجلات الطلبات إذا كان القانون يتطلب ذلك."] },
  ],
};

export const TERMS: Bi<LegalSection[]> = {
  en: [
    { title: "Using this website", body: ["By using this website or placing an order you agree to these terms. If you do not agree with them, please do not use the site."] },
    { title: "Orders", body: ["An order is a request to buy. It is accepted once we confirm it. We may decline or cancel an order if an item is out of stock, the price shown was clearly wrong, or the delivery details are incomplete. If you had already paid, we refund you."] },
    { title: "Prices and payment", body: ["Prices are in Egyptian pounds. The delivery fee depends on your governorate and is shown before you place the order. Available payment methods are shown at checkout. InstaPay orders are confirmed after we verify the transfer."] },
    { title: "Delivery and pickup", body: ["Delivery times are estimates. Pickup from the branch is free; please bring your order number."] },
    { title: "Returns", body: ["If your order arrives damaged or incorrect, contact us within 48 hours with your order number and we will arrange a replacement or refund. Opened food and coffee can only be returned for quality problems. Nothing here limits the rights you have under Egyptian consumer protection law."] },
    { title: "Your account", body: ["Keep your password private and your details accurate. Tell us if you believe someone else has used your account."] },
    { title: "Content", body: ["The Hamid Afandi name, logo, photos and text belong to Hamid Afandi or its licensors and may not be used commercially without permission."] },
    { title: "Changes and law", body: ["We may update these terms; the date above shows the latest version. These terms are governed by the laws of the Arab Republic of Egypt."] },
  ],
  ar: [
    { title: "استخدام الموقع", body: ["باستخدامك لهذا الموقع أو تنفيذ طلب من خلاله فأنت توافق على هذه الشروط. إذا لم توافق عليها، يرجى عدم استخدام الموقع."] },
    { title: "الطلبات", body: ["يصبح طلبك نهائيًا بعد أن نؤكده لك. قد نرفض الطلب أو نلغيه إذا نفد المنتج أو كان السعر المعروض خطأً واضحًا أو كانت بيانات التوصيل ناقصة. وإذا كنت قد دفعت، نرد لك المبلغ."] },
    { title: "الأسعار والدفع", body: ["الأسعار بالجنيه المصري. تعتمد رسوم التوصيل على المحافظة وتظهر قبل تأكيد الطلب. تظهر طرق الدفع المتاحة عند إتمام الطلب، وتُؤكد طلبات إنستاباي بعد مراجعة التحويل."] },
    { title: "التوصيل والاستلام", body: ["مواعيد التوصيل تقديرية. الاستلام من الفرع مجاني، ويرجى إحضار رقم الطلب."] },
    { title: "الإرجاع", body: ["إذا وصل طلبك تالفًا أو غير صحيح، تواصل معنا خلال 48 ساعة مع رقم الطلب وسنرتب الاستبدال أو رد المبلغ. لا يمكن إرجاع المأكولات والقهوة بعد فتحها إلا لعيب في الجودة. ولا تنتقص هذه الشروط من حقوقك وفق قانون حماية المستهلك المصري."] },
    { title: "حسابك", body: ["حافظ على سرية كلمة المرور ودقة بياناتك، وأخبرنا إذا شعرت أن شخصًا آخر استخدم حسابك."] },
    { title: "المحتوى", body: ["اسم حميد أفندي وشعاره وصوره ونصوصه ملك لحميد أفندي أو للجهات المرخِّصة، ولا يجوز استخدامها تجاريًا دون إذن."] },
    { title: "التعديلات والقانون", body: ["قد نحدّث هذه الشروط، ويوضح التاريخ أعلاه أحدث نسخة. تخضع هذه الشروط لقوانين جمهورية مصر العربية."] },
  ],
};

export const SHIPPING: Bi<{ eyebrow: string; sections: LegalSection[] }> = {
  en: {
    eyebrow: "Support",
    sections: [
      { title: "Delivery", body: ["We deliver across Mansoura and surrounding areas, with most orders arriving within 1–2 business days. The delivery fee depends on your governorate and is shown at checkout."] },
      { title: "Pickup", body: ["Choose “Pickup” at checkout to collect your order free of charge from Taksem Khattab, Mansoura once it's ready."] },
      { title: "Returns & exchanges", body: ["If your order arrives damaged or incorrect, contact us within 48 hours of delivery with your order number and we'll arrange a replacement or refund. Because coffee is perishable, opened products can only be returned for quality issues."] },
    ],
  },
  ar: {
    eyebrow: "الدعم",
    sections: [
      { title: "التوصيل", body: ["نوصّل داخل المنصورة والمناطق المحيطة، ويصل معظم الطلبات خلال يوم إلى يومي عمل. تعتمد رسوم التوصيل على المحافظة وتظهر عند إتمام الطلب."] },
      { title: "الاستلام من الفرع", body: ["اختر «استلام من الفرع» عند إتمام الطلب لتستلم طلبك مجانًا من تقسيم خطاب بالمنصورة عندما يكون جاهزًا."] },
      { title: "الإرجاع والاستبدال", body: ["إذا وصل طلبك تالفًا أو غير صحيح، تواصل معنا خلال 48 ساعة من الاستلام مع رقم الطلب وسنرتب الاستبدال أو رد المبلغ. ولأن القهوة منتج قابل للتلف، لا يمكن إرجاع المنتجات المفتوحة إلا لعيب في الجودة."] },
    ],
  },
};

export const FAQ: Bi<{ eyebrow: string; items: { q: string; a: string }[] }> = {
  en: {
    eyebrow: "Support",
    items: [
      { q: "How do I place an order?", a: "Browse our store, add items to your cart and check out as a guest or a signed-in customer. You can choose delivery or pickup at checkout." },
      { q: "What payment methods do you accept?", a: "The available methods are shown at checkout. InstaPay transfers are reviewed manually, and your order is confirmed once the payment is verified." },
      { q: "How long does delivery take?", a: "Most orders within Mansoura are delivered within 1–2 business days." },
      { q: "Can I track my order?", a: "Yes. Sign in and open My Orders from your account, or keep the link of the confirmation page you see after ordering." },
      { q: "What is your return policy?", a: "Contact us within 48 hours if your order arrives damaged or incorrect. The full policy is on our Shipping & Returns page." },
      { q: "Do you offer wholesale pricing?", a: "Yes. See our Wholesale page or contact us for bulk and business inquiries." },
    ],
  },
  ar: {
    eyebrow: "الدعم",
    items: [
      { q: "كيف أطلب من الموقع؟", a: "تصفّح المتجر وأضف المنتجات إلى السلة، ثم أتمم الطلب كضيف أو من حسابك. يمكنك اختيار التوصيل أو الاستلام من الفرع." },
      { q: "ما طرق الدفع المتاحة؟", a: "تظهر الطرق المتاحة عند إتمام الطلب. نراجع تحويلات إنستاباي يدويًا ونؤكد طلبك بعد التحقق من الدفع." },
      { q: "كم يستغرق التوصيل؟", a: "يصل معظم الطلبات داخل المنصورة خلال يوم إلى يومي عمل." },
      { q: "هل يمكنني متابعة طلبي؟", a: "نعم. سجّل الدخول وافتح «طلباتي» من حسابك، أو احتفظ برابط صفحة التأكيد التي تظهر بعد الطلب." },
      { q: "ما سياسة الإرجاع؟", a: "تواصل معنا خلال 48 ساعة إذا وصل طلبك تالفًا أو غير صحيح. التفاصيل الكاملة في صفحة الشحن والإرجاع." },
      { q: "هل توجد أسعار للجملة؟", a: "نعم. راجع صفحة البيع بالجملة أو تواصل معنا لطلبات الشركات والكميات." },
    ],
  },
};

export const CAREERS: Bi<{ eyebrow: string; title: string; subtitle: string; apply: string; meta: string; roles: string[]; other: string; contact: string }> = {
  en: { eyebrow: "Join us", title: "Careers at Hamid Afandi", subtitle: "We're always looking for people who share our passion for coffee and hospitality.", apply: "Apply for this role", meta: "Mansoura · Full-time", roles: ["Barista", "Roastery Assistant", "Store Manager"], other: "Don't see a role that fits? We'd still love to hear from you.", contact: "Contact us" },
  ar: { eyebrow: "انضم إلينا", title: "وظائف حميد أفندي", subtitle: "نبحث دائمًا عن أشخاص يشاركوننا حب القهوة والضيافة.", apply: "قدّم على الوظيفة", meta: "المنصورة · دوام كامل", roles: ["باريستا", "مساعد محمصة", "مدير فرع"], other: "لم تجد وظيفة تناسبك؟ يسعدنا أن نسمع منك في كل الأحوال.", contact: "تواصل معنا" },
};

export const WHOLESALE: Bi<{ eyebrow: string; title: string; subtitle: string; cta: string; perks: { icon: string; title: string; desc: string }[] }> = {
  en: {
    eyebrow: "Business", title: "Wholesale", subtitle: "Bring Hamid Afandi's heritage coffee to your café, hotel or office.", cta: "Start a wholesale inquiry",
    perks: [
      { icon: "coffee_maker", title: "Custom Roasts", desc: "Blends tailored to your brewing equipment and menu." },
      { icon: "local_shipping", title: "Reliable Supply", desc: "Consistent volume and delivery schedules for your business." },
      { icon: "handshake", title: "Dedicated Support", desc: "One point of contact for orders, training and equipment." },
    ],
  },
  ar: {
    eyebrow: "للشركات", title: "البيع بالجملة", subtitle: "قدّم قهوة حميد أفندي الأصيلة في الكافيه أو الفندق أو المكتب.", cta: "ابدأ طلب جملة",
    perks: [
      { icon: "coffee_maker", title: "تحميص حسب الطلب", desc: "خلطات تناسب معداتك والمنيو الخاص بك." },
      { icon: "local_shipping", title: "توريد منتظم", desc: "كميات ثابتة ومواعيد توصيل تناسب شغلك." },
      { icon: "handshake", title: "متابعة شخصية", desc: "شخص واحد يتابع معك الطلبات والتدريب والمعدات." },
    ],
  },
};

export const SOURCING: Bi<{ eyebrow: string; title: string; subtitle: string; intro: string; origins: { name: string; note: string }[] }> = {
  en: {
    eyebrow: "Our Craft", title: "Sourcing", subtitle: "We choose beans from across the coffee belt for the character each origin brings to the cup.",
    intro: "Every bag of Hamid Afandi coffee begins with careful selection. We choose the beans, roast them in our own roastery and grind each blend ourselves, so the quality stays consistent from batch to batch.",
    origins: [
      { name: "Ethiopia", note: "Bright, floral beans with a clean citrus finish." },
      { name: "Brazil", note: "Full-bodied and nutty, the backbone of many blends." },
      { name: "Colombia", note: "Balanced and fruit-forward, with caramel sweetness." },
      { name: "Yemen", note: "Heirloom varieties honoring the origins of Arabic coffee." },
    ],
  },
  ar: {
    eyebrow: "حرفتنا", title: "مصادر البن", subtitle: "نختار حبوبنا من أشهر مناطق زراعة البن، لأن لكل أصل طعمه الخاص.",
    intro: "كل كيس من قهوة حميد أفندي يبدأ باختيار دقيق. نختار الحبوب ونحمّصها في محمصتنا ونطحن كل خلطة بأنفسنا، لتبقى الجودة ثابتة من دفعة إلى أخرى.",
    origins: [
      { name: "إثيوبيا", note: "رائحة زهرية ومذاق منعش قريب من الليمون." },
      { name: "البرازيل", note: "قوام غني وطعم مكسرات، وهو أساس خلطات كثيرة." },
      { name: "كولومبيا", note: "طعم متوازن بلمسة فاكهة وحلاوة الكراميل." },
      { name: "اليمن", note: "من أعرق أصول القهوة العربية." },
    ],
  },
};

export const BREWING: Bi<{ eyebrow: string; title: string; subtitle: string; guides: { method: string; ratio: string; steps: string[] }[] }> = {
  en: {
    eyebrow: "Our Craft", title: "Brewing Guides", subtitle: "Get the most out of your beans, wherever you're brewing.",
    guides: [
      { method: "Turkish Coffee", ratio: "1 heaped tsp per 60 ml water", steps: ["Add finely ground coffee, water and sugar (to taste) to a cezve.", "Heat slowly over low heat. Do not stir once it starts to foam.", "Remove from the heat just as it foams, let it settle, then return it briefly once more.", "Pour slowly into small cups, sharing the foam evenly."] },
      { method: "Espresso", ratio: "18 g in, 36 g out, about 28 seconds", steps: ["Grind fine and dose 18 g into your portafilter.", "Tamp evenly and lock it into the machine.", "Extract to roughly double the dose by weight in 25–30 seconds.", "Grind finer if it runs too fast, coarser if too slow."] },
      { method: "Pour-Over", ratio: "1:16 coffee to water", steps: ["Grind medium-coarse, rinse your filter and add coffee to the dripper.", "Bloom with double the coffee weight in water for 30 seconds.", "Pour the remaining water in slow circles over 2–3 minutes.", "Let it drain fully before removing the dripper."] },
    ],
  },
  ar: {
    eyebrow: "حرفتنا", title: "طرق التحضير", subtitle: "استمتع بأفضل ما في البن أينما كنت.",
    guides: [
      { method: "قهوة تركي", ratio: "ملعقة صغيرة ممتلئة لكل 60 مل ماء", steps: ["ضع البن المطحون ناعمًا والماء والسكر حسب الرغبة في الكنكة.", "سخّن ببطء على نار هادئة، ولا تقلّب بعد ظهور الوش.", "ارفعها عند ارتفاع الوش واتركها تهدأ، ثم أعدها للنار لحظات.", "صب ببطء في فناجين صغيرة مع توزيع الوش بالتساوي."] },
      { method: "إسبريسو", ratio: "18 جم بن، 36 جم قهوة، نحو 28 ثانية", steps: ["اطحن ناعمًا وضع 18 جم في الذراع.", "اكبس بالتساوي وثبّت الذراع في الماكينة.", "استخرج ضعف وزن البن تقريبًا خلال 25 إلى 30 ثانية.", "اطحن أنعم إذا نزلت بسرعة، وأخشن إذا نزلت ببطء."] },
      { method: "القهوة المقطرة", ratio: "1 بن إلى 16 ماء", steps: ["اطحن بدرجة متوسطة إلى خشنة، واشطف الفلتر، ثم أضف البن.", "بلّل البن بضعف وزنه ماءً لمدة 30 ثانية.", "صب باقي الماء بحركة دائرية بطيئة خلال دقيقتين إلى ثلاث.", "اتركها تنزل بالكامل قبل رفع الفلتر."] },
    ],
  },
};

export const CONTACT: Bi<{ eyebrow: string; subtitle: string; branch: string; address: string; reply: string; replyValue: string; social: string; wholesale: string; wholesaleLink: string }> = {
  en: { eyebrow: "Get in touch", subtitle: "We'd love to hear from you: questions, feedback or wholesale inquiries.", branch: "Our branch", address: "Taksem Khattab, Mansoura, Egypt", reply: "Response time", replyValue: "1–2 business days", social: "Message us on", wholesale: "Buying for a business?", wholesaleLink: "See wholesale" },
  ar: { eyebrow: "نحن هنا", subtitle: "كلمنا أو اكتب لنا، سواء عندك سؤال أو ملاحظة أو طلب جملة.", branch: "فرعنا", address: "تقسيم خطاب، المنصورة، مصر", reply: "وقت الرد", replyValue: "خلال يوم إلى يومي عمل", social: "تابعنا على", wholesale: "تشتري لنشاط تجاري؟", wholesaleLink: "البيع بالجملة" },
};
