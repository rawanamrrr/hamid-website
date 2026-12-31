import type { PermissionSlug } from "@hamid/core";

/**
 * Everything DIVO can explain. Each entry: what it is called, how people ask for it (Arabic,
 * Egyptian and English together, split by `|`), and the answer in both languages.
 * The more everyday wordings an entry has, the more surely it is found, so when someone asks
 * for something in words he does not recognise, this is the place to add them.
 *
 * Buttons are quoted in English in both languages: that is how they are written on the screens.
 */
export interface Text {
  ar: string;
  en: string;
}

export interface Step {
  /** Path of the screen the step is on; `*` stands for a record's number. */
  page: string;
  /** What to light up: a CSS selector, or `text=` and what is written on it. `||` tries the next. */
  target?: string;
  note: Text;
  /** Moves on by itself when the target is pressed. */
  click?: boolean;
}

export interface Entry {
  key: string;
  kind: "page" | "lesson" | "fact" | "fix" | "live";
  title: Text;
  ask: string;
  text?: Text;
  steps?: Step[];
  /** The screen it belongs to. */
  page?: string;
  /** Any one of these permissions is enough. */
  needs?: PermissionSlug[];
  see?: string[];
  popular?: number;
}

const t = (ar: string, en: string): Text => ({ ar, en });
const go = (page: string, target: string, ar: string, en: string): Step => ({ page, target, note: t(ar, en), click: true });
const fill = (page: string, target: string, ar: string, en: string): Step => ({ page, target, note: t(ar, en) });

const ITEM_NEW = "/admin/menu/items/new";
const ITEM_EDIT = "/admin/menu/items/*/edit";
const PROD_NEW = "/admin/store/products/new";
const PROD_EDIT = "/admin/store/products/*/edit";
const PENCIL = 'main table a[href$="/edit"]';

const PAGES: Entry[] = [
  {
    key: "p:dashboard", kind: "page", page: "/admin", needs: ["dashboard.view"],
    title: t("لوحة التحكم", "Dashboard"),
    ask: "لوحة التحكم | الداشبورد | الصفحة الرئيسية للوحة التحكم | dashboard page | overview page | what does the dashboard show | ايه اللي في الداشبورد | main admin screen | kpi cards | الشاشة الرئيسية بتاعة الادمن فيها ايه | what's on the main admin screen | explain the home of the admin panel | ايه اللي بيظهر في لوحة التحكم | what does the dashboard show me",
    text: t(
      "نظرة سريعة على العمل كله:\n- عدد الطلبات، وإيراد الطلبات المكتملة، والعملاء، والمدفوعات التي تنتظر المراجعة، والمنتجات التي قلّ مخزونها عن 10.\n- رسم لإيراد آخر 7 أيام، وتوزيع الطلبات حسب الحالة.\n- أحدث الطلبات، وأكثر المنتجات مبيعًا، وأزرار سريعة لأهم المهام.",
      "A quick look at the whole business:\n- Total orders, revenue from completed orders, customers, payments awaiting review, and products with fewer than 10 left.\n- A chart of the last 7 days' revenue, and orders split by status.\n- Recent orders, top products, and shortcuts to the most common tasks.",
    ),
    see: ["live:summary", "f:revenue", "live:low-stock"],
  },
  {
    key: "p:menu", kind: "page", page: "/admin/menu", needs: ["menu.view"],
    title: t("المنيو", "Menu"),
    ask: "صفحة المنيو | قائمة الكافيه | menu page | menu section | where is the menu | فين المنيو | cafe menu screen | ادارة المنيو | manage the menu | صفحة المنيو بتعمل ايه | what is the menu page for | اشرحلي صفحة المنيو | open menu page",
    text: t(
      "منيو الكافيه الذي يراه الزوار على الموقع. فيه ثلاثة أقسام أعلى الصفحة:\n- «Categories»: الأقسام وترتيبها.\n- «Items»: الأصناف وأحجامها وأسعارها.\n- «Hero Images»: صور أعلى صفحة المنيو.\nالمنيو للعرض فقط؛ أما ما يُشترى من الموقع فمكانه «المتجر».",
      "The café menu visitors see on the website. It has three tabs:\n- Categories: the sections and their order.\n- Items: the drinks and food, with sizes and prices.\n- Hero Images: the pictures at the top of the menu page.\nThe menu is for display only; what customers can buy online lives in Store.",
    ),
    see: ["l:add-item", "l:edit-item-price", "f:menu-vs-store"],
  },
  {
    key: "p:store", kind: "page", page: "/admin/store/products", needs: ["store.view"],
    title: t("المتجر", "Store"),
    ask: "صفحة المتجر | صفحة المنتجات | store page | products page | where are the products | فين المنتجات | product list | قائمة المنتجات | shop section | online shop | manage the store | ايه صفحة المتجر | what can i do in the store section | افتح المتجر | where is the shop page | صفحة المنتجات بتاعة ايه",
    text: t(
      "ما يستطيع العميل شراءه من الموقع. فيه ثلاثة أقسام:\n- «Categories»: أقسام المتجر.\n- «Products»: المنتجات وأسعارها ومخزونها.\n- «Hero Images»: صور أعلى صفحة المتجر.\nرقم المخزون يظهر بالأحمر عندما يقل عن 10.",
      "What customers can buy on the website. It has three tabs:\n- Categories: the store's sections.\n- Products: with prices and stock.\n- Hero Images: the pictures at the top of the store page.\nA stock number turns red when fewer than 10 are left.",
    ),
    see: ["l:add-product", "l:edit-stock", "f:menu-vs-store"],
  },
  {
    key: "p:discounts", kind: "page", page: "/admin/discounts", needs: ["discounts.view"],
    title: t("الخصومات", "Discounts"),
    ask: "صفحة الخصومات | صفحة العروض | discounts page | offers page | where are the discounts | فين الخصومات | coupons page | صفحة الكوبونات | اكواد الخصم فين | صفحة الخصومات فيها ايه | what's the discounts page | where do i find offers | افتحلي الخصومات | فين العروض",
    text: t(
      "كل عروض المتجر: التلقائية التي تظهر على المنتج مباشرة، وأكواد الخصم التي يكتبها العميل عند الدفع. لكل عرض قيمته ونطاقه ومدته وحالته: نشط أو متوقف أو منتهٍ.",
      "Every store offer: automatic ones that show right on the product, and codes the customer types at checkout. Each has its value, what it applies to, its dates, and whether it is active, inactive or expired.",
    ),
    see: ["l:add-discount", "l:add-code", "live:discounts"],
  },
  {
    key: "p:orders", kind: "page", page: "/admin/orders", needs: ["orders.view"],
    title: t("الطلبات", "Orders"),
    ask: "صفحة الطلبات | orders page | where are the orders | فين الطلبات | اشوف الطلبات منين | where can i see orders | order list | قائمة الطلبات | طلبات الموقع | صفحة الطلبات بتوري ايه | where can i see the orders | take me to orders | فين الاوردرات | what is in the orders page",
    text: t(
      "كل طلبات الموقع، والأحدث أولًا. الأزرار أعلى الجدول تصفّي حسب الحالة. اضغط «View» لترى المنتجات وبيانات العميل والعنوان والدفع وسجل الحالة، وتغيّر حالة الطلب.",
      "Every order from the website, newest first. The buttons above the table filter by status. Press View to see the items, customer, address, payment and status history, and to change the order's status.",
    ),
    see: ["l:order-status", "f:order-statuses", "live:orders-latest"],
  },
  {
    key: "p:payments", kind: "page", page: "/admin/payments", needs: ["payments.view"],
    title: t("المدفوعات", "Payments"),
    ask: "صفحة المدفوعات | payments page | where are the payments | فين المدفوعات | صور التحويلات فين | payment screenshots page | where do i see the transfer screenshot | مراجعة المدفوعات | صفحة المدفوعات بتاعة ايه | where are payment screenshots | what's the payments page about | فين صور التحويلات | open payments",
    text: t(
      "تحويلات إنستاباي التي رفع العملاء صورها. اضغط الصورة لتكبيرها، ثم «Approve» للقبول أو «Reject» للرفض. طلبات الدفع عند الاستلام لا تظهر هنا لأنها بلا صورة تُراجع.",
      "InstaPay transfers whose screenshots customers uploaded. Press the picture to enlarge it, then Approve or Reject. Cash on delivery orders are not listed here, as they have no screenshot to review.",
    ),
    see: ["l:review-payment", "live:payments-pending", "f:approve-effect"],
  },
  {
    key: "p:customers", kind: "page", page: "/admin/customers", needs: ["customers.view"],
    title: t("العملاء", "Customers"),
    ask: "صفحة العملاء | customers page | where are the customers | فين العملاء | customer list | قائمة العملاء | بيانات العملاء | customer details page | سجل العميل | صفحة العملاء فيها ايه | where do i see my customers | open customers page | فين بيانات الزباين | what does the customers page show",
    text: t(
      "العملاء المسجلون: الاسم والبريد والهاتف وعدد الطلبات وإجمالي ما اشتروه وتاريخ الانضمام. اضغط «View» لترى عناوين العميل وكل طلباته.",
      "Registered customers: name, email, phone, number of orders, total spent and join date. Press View to see a customer's addresses and all their orders.",
    ),
    see: ["live:customers-count", "live:customers-top", "f:guest"],
  },
  {
    key: "p:content", kind: "page", page: "/admin/content", needs: ["content.view"],
    title: t("الصفحة الرئيسية للموقع", "Home Page"),
    ask: "صفحة تعديل الصفحة الرئيسية | home page editor | where do i edit the homepage | content page | محتوى الموقع | الصفحة الرئيسية للموقع | website home content | واجهة الموقع",
    text: t(
      "تتحكم فيما يظهر على الصفحة الرئيسية للموقع:\n- «Hero slider»: الصورة الكبيرة أعلى الصفحة.\n- «Shop by Category»: البطاقات الثلاث.\n- «From Our Instagram»: الصور الأربع.",
      "Controls what the website's home page shows:\n- Hero slider: the large picture at the top.\n- Shop by Category: the three cards.\n- From Our Instagram: the four photos.",
    ),
    see: ["l:add-slide", "l:category-cards", "l:instagram"],
  },
  {
    key: "p:about", kind: "page", page: "/admin/about", needs: ["content.view"],
    title: t("صفحة من نحن", "About Page"),
    ask: "صفحة من نحن | about page editor | about page | صفحة قصتنا | our story page | تعديل صفحة قصتنا | edit the about page | صورة صفحة من نحن | change about image | ازاي اغير صفحة من نحن | edit our story page | عايز اعدل قصتنا | change the about us picture | نص قصتنا اغيره منين",
    text: t(
      "من هنا تغيّر الصورة الكبيرة أعلى صفحة «قصتنا». نص القصة نفسه جزء من الموقع ولا يُعدَّل من لوحة التحكم؛ لتغييره تواصل مع Digitiva.",
      "Changes the large picture at the top of the Our Story page. The story's text is part of the website itself and is not edited from the dashboard; contact Digitiva to change it.",
    ),
    see: ["l:add-slide", "l:upload-image"],
  },
  {
    key: "p:media", kind: "page", page: "/admin/media", needs: ["media.view"],
    title: t("مكتبة الوسائط", "Media Library"),
    ask: "مكتبة الوسائط | مكتبة الصور | media library | where are the images | فين الصور | image gallery page | all uploaded pictures | كل الصور المرفوعة | ايه هي مكتبة الوسائط | where are all my uploaded photos | فين الصور اللي رفعتها | open media library | what is the media library",
    text: t(
      "كل الصور المرفوعة. ارفع صورة أو أكثر معًا من «Upload images»، ثم اخترها من أي نموذج. لحذف صورة مرّر عليها واضغط رمز السلة. الصور المقفلة هي صور تحويلات العملاء.",
      "Every uploaded picture. Upload one or several at once with Upload images, then choose them in any form. To delete one, point at it and press the bin. Locked pictures are customers' payment screenshots.",
    ),
    see: ["l:upload-image", "x:delete-image", "x:upload"],
  },
  {
    key: "p:users", kind: "page", page: "/admin/users", needs: ["users.view"],
    title: t("المستخدمون والأدوار", "Users & Roles"),
    ask: "صفحة المستخدمين | users page | users and roles | where are the users | فين المستخدمين | staff page | صفحة الموظفين | accounts page | حسابات الموظفين | صفحة المستخدمين فيها ايه | where do i manage users | open users and roles | فين حسابات الموظفين | what is the users page for",
    text: t(
      "حسابات فريق العمل وأدوارهم، وتحتها حسابات العملاء. من هنا تضيف موظفًا، أو تغيّر دوره، أو توقف حسابه بـ «Suspend»، أو تفتح «Manage» لصلاحياته وكلمة مروره.",
      "Staff accounts and their roles, with customer accounts below. Add a staff member, change a role, stop an account with Suspend, or open Manage for permissions and password.",
    ),
    see: ["l:add-staff", "l:user-permissions", "l:reset-staff-password"],
  },
  {
    key: "p:roles", kind: "page", page: "/admin/roles", needs: ["roles.manage"],
    title: t("الأدوار", "Roles"),
    ask: "صفحة الادوار | roles page | where are the roles | فين الادوار | manage roles | ادارة الادوار | role list",
    text: t(
      "الأدوار وما يستطيع كل منها فتحه. الأدوار الأساسية ثابتة لا تُعدَّل ولا تُحذف، ويمكنك إنشاء دور مخصص بأي مزيج من الصلاحيات.",
      "Roles and what each can open. Built-in roles cannot be edited or deleted, but you can create a custom role with any mix of permissions.",
    ),
    see: ["l:add-role", "f:roles", "f:view-manage"],
  },
  {
    key: "p:branches", kind: "page", page: "/admin/branches", needs: ["branches.view"],
    title: t("الفروع", "Branches"),
    ask: "صفحة الفروع | branches page | where are the branches | فين الفروع | branch list page | ادارة الفروع | manage branches",
    text: t(
      "الفروع التي تظهر للزوار على الموقع: الاسم والعنوان والهاتف والمواعيد ورابط الخريطة. وهي للعرض فقط، ولا تؤثر في الطلبات أو المخزون.",
      "The branches visitors see on the website: name, address, phone, hours and map link. They are for display only and do not affect orders or stock.",
    ),
    see: ["l:add-branch", "l:edit-branch", "live:branches"],
  },
  {
    key: "p:settings", kind: "page", page: "/admin/settings", needs: ["settings.manage"],
    title: t("الإعدادات", "Settings"),
    ask: "صفحة الاعدادات | settings page | where are the settings | فين الاعدادات | site settings | ضبط الموقع | configuration page",
    text: t(
      "إعدادات الموقع:\n- عام: اسم الموقع، والعملة، وبريد الإشعارات، والشراء بدون حساب.\n- التوصيل: الرسوم الأساسية ورسوم كل محافظة.\n- الدفع: تشغيل الدفع عند الاستلام وإنستاباي ورقم إنستاباي.\nاضغط «Save settings» في آخر الصفحة بعد أي تغيير.",
      "The site's settings:\n- General: site name, currency, notification email and guest checkout.\n- Delivery: the default fee and each governorate's fee.\n- Payment: cash on delivery, InstaPay, and the InstaPay number.\nPress Save settings at the bottom after any change.",
    ),
    see: ["l:delivery-fee", "l:instapay", "l:notification-email"],
  },
  {
    key: "p:activity", kind: "page", page: "/admin/activity", needs: ["activity.view"],
    title: t("سجل النشاطات", "Activity Logs"),
    ask: "مين عدل السعر | who deleted the product | صفحة سجل النشاط | activity log page | where is the log | فين السجل | who changed what | مين عمل ايه | audit log | history of admin actions | مين غير السعر | who edited this",
    text: t(
      "سجل بما فعله فريق العمل: متى، ومن، وماذا فعل، وعلى أي عنصر، والأحدث أولًا. هو للقراءة فقط.",
      "A record of what staff did: when, who, what, and on which item, newest first. It is read-only.",
    ),
    see: ["live:activity", "p:users"],
  },
  {
    key: "p:account", kind: "page", page: "/admin/account",
    title: t("حسابي", "My Account"),
    ask: "صفحة حسابي | my account page | my profile | بروفايلي | الملف الشخصي | where is my account | فين حسابي",
    text: t(
      "صفحتك الشخصية، ومنها تغيّر كلمة مرورك وتفعّل إشعارات الطلبات على جهازك. تفتحها من القائمة الجانبية أو بالضغط على اسمك أعلى الصفحة.",
      "Your own page, where you change your password and turn on order alerts for your device. Open it from the side menu, or press your name at the top.",
    ),
    see: ["l:change-password", "l:order-alerts", "live:me"],
  },
];

const itemForm = (page: string): Step[] => [
  fill(page, '[id="name.en"]', "اكتب اسم الصنف بالإنجليزية (مطلوب)، وبجانبه الاسم بالعربية.", "Type the item's name in English (required), and in Arabic beside it."),
  fill(page, "#categoryId", "اختر القسم الذي يظهر فيه الصنف.", "Choose the category it appears under."),
  fill(page, 'input[name="sizes.0.price"]', "اكتب الحجم وسعره. لإضافة حجم آخر اضغط أحد أزرار الأحجام أسفله.", "Type the size and its price. For another size, press one of the size buttons below."),
];

const LESSONS: Entry[] = [
  // ── Menu ──
  {
    key: "l:add-item", kind: "lesson", page: "/admin/menu/items", needs: ["menu.manage"], popular: 80,
    title: t("إضافة صنف إلى المنيو", "Add a menu item"),
    ask: "اضيف صنف جديد للمنيو | ضيف مشروب جديد | add a menu item | add a new drink | نزل صنف في المنيو | create menu item | add something to the menu | put a new drink on the menu | احط مشروب جديد في المنيو | new menu item | صنف جديد | ازاي احط مشروب جديد في المنيو | i want to put a new drink on the menu | اضافة صنف جديد للمنيو | how can we add food to the cafe menu | 3ayez azawed 7aga 3al menu | add menu itme | عندنا مشروب جديد ازاي انزله في المنيو | عايزين نضيف قهوة تركي بالبندق في المنيو | how do i put a new item on our cafe menu | اضيف صنف new في المنيو | نزلي مشروب جديد في قايمة الكافيه | محتاج انزل مشروبات الشتا في المنيو | insert a new dessert into the menu | كيف أضيف مشروبًا إلى قائمة الكافيه؟ | عايز اكتب مشروب جديد في المنيو | adding a drink to the menu | ازود صنف للمنيو | نفسي اضيف عصير جديد للمنيو | put another drink on the menu",
    text: t("الاسم بالإنجليزية وحجم واحد بسعره يكفيان لحفظ الصنف؛ الصورة والوصف اختياريان. الصنف يظهر على الموقع فور حفظه ما دام «Active» مفعّلًا.", "An English name and one size with a price are enough to save; the picture and description are optional. It appears on the website once saved, as long as Active is ticked."),
    steps: [
      go("/admin/menu/items", `a[href="${ITEM_NEW}"]`, "اضغط «New item».", "Press New item."),
      ...itemForm(ITEM_NEW),
      go(ITEM_NEW, "text=Create item", "اضغط «Create item» للحفظ.", "Press Create item to save."),
    ],
    see: ["l:item-sizes", "l:item-new-badge", "l:add-menu-category"],
  },
  {
    key: "l:edit-item-price", kind: "lesson", page: "/admin/menu/items", needs: ["menu.manage"], popular: 90,
    title: t("تعديل سعر أو بيانات صنف في المنيو", "Change a menu item's price or details"),
    ask: "the menu prices went up | menu price is wrong | السعر غلط في المنيو | اغير سعر صنف في المنيو | تعديل سعر مشروب | change the price of a menu item | edit menu item | update menu prices | ازود سعر القهوة في المنيو | عدل صنف | edit a drink | rename a menu item | تغيير اسم صنف | raise menu price | change price of item | اعدل السعر في المنيو | change item description | اغير وصف الصنف | ازاي اعدل سعر مشروب | change the price of a drink | تغيير سعر صنف في المنيو | how to update menu prices | اسعار المنيو غليت ازاي ازودها | edit a menu item | zawed se3r el mashroob | القهوة سعرها زاد في المنيو اغيره منين | i need to raise the price of a menu drink | تعديل اسعار المشروبات | غلّينا المشروبات ازاي اغير الاسعار | change latte price | how to modify a menu item | سعر المشروب في المنيو قديم عايز احدثه | how do i edit drink prices",
    text: t("السعر الجديد يظهر على الموقع خلال دقيقة تقريبًا.", "The new price shows on the website within about a minute."),
    steps: [
      go("/admin/menu/items", PENCIL, "ابحث عن الصنف في الجدول واضغط رمز القلم في آخر صفه.", "Find the item in the table and press the pencil at the end of its row."),
      fill(ITEM_EDIT, 'input[name="sizes.0.price"]', "اكتب السعر الجديد بجانب الحجم، وعدّل أي خانة أخرى تريدها.", "Type the new price beside the size, and change anything else you need."),
      go(ITEM_EDIT, "text=Save changes", "اضغط «Save changes».", "Press Save changes."),
    ],
    see: ["l:item-sizes", "l:hide-item", "l:edit-product-price"],
  },
  {
    key: "l:item-sizes", kind: "lesson", page: "/admin/menu/items", needs: ["menu.manage"], popular: 40,
    title: t("إضافة أكثر من حجم للصنف", "Give an item several sizes"),
    ask: "اضيف حجم للصنف | احجام مختلفة باسعار مختلفة | add sizes to an item | add a size | small medium large prices | سنجل ودبل | single and double price | different price per size | حجم كبير ووسط | اعمل مقاسات | remove a size | احذف حجم | ازاي اضيف حجم لارج | add small medium large to a drink | عايز المشروب يبقى ليه مقاسين | how do i add another size | احجام المشروبات ازاي احطها | different sizes with different prices | عايزة اضيف كوب كبير بسعر مختلف للمشروب | how to set a price for large and a price for small | ازاي اعمل وسط وكبير للكابتشينو | can one drink have two prices for two sizes | ازاي احط سعر للصغير وسعر للكبير",
    text: t("كل حجم له سعره. يجب أن يبقى حجم واحد على الأقل، ولحذف حجم اضغط × بجانبه.", "Each size has its own price. At least one size must stay; press × beside a size to remove it."),
    steps: [
      go("/admin/menu/items", PENCIL, "افتح الصنف برمز القلم.", "Open the item with its pencil."),
      fill(ITEM_EDIT, "text=+ Custom size", "اضغط الحجم المطلوب مثل «+ Large»، أو «+ Custom size» لاسم من عندك، ثم اكتب سعره.", "Press the size you need, such as + Large, or + Custom size for your own, then type its price."),
      go(ITEM_EDIT, "text=Save changes", "اضغط «Save changes».", "Press Save changes."),
    ],
    see: ["l:edit-item-price", "l:add-item"],
  },
  {
    key: "l:hide-item", kind: "lesson", page: "/admin/menu/items", needs: ["menu.manage"], popular: 35,
    title: t("إخفاء صنف من المنيو أو إظهاره", "Hide or show a menu item"),
    ask: "temporarily hide a drink | اخفي صنف من المنيو | hide a menu item | صنف مش متوفر النهارده اخفيه | temporarily remove a drink | item not available today | اوقف صنف | disable menu item | show a hidden item | اظهر صنف مخفي | unpublish item | make a drink unavailable | ازاي اخفي صنف من المنيو | hide a drink that's out for now | المانجو مش موسمها ازاي اشيلها مؤقتا من المنيو | temporarily remove an item from the menu | اوقف صنف في المنيو | make a menu item visible again | صنف خلص النهاردة من الكافيه عايزة اخفيه | hide a drink from the menu for today | اشيل مشروب من المنيو من غير ما احذفه | disable a menu item | اخفي مشروب | hide menu item",
    text: t("الإخفاء أفضل من الحذف إذا كان الصنف سيعود: تبقى بياناته وأسعاره محفوظة.", "Hiding is better than deleting when the item will return: its details and prices are kept."),
    steps: [
      go("/admin/menu/items", PENCIL, "افتح الصنف برمز القلم.", "Open the item with its pencil."),
      fill(ITEM_EDIT, 'input[name="isActive"]', "أزل علامة «Active» لإخفائه، أو ضعها لإظهاره.", "Untick Active to hide it, or tick it to show it."),
      go(ITEM_EDIT, "text=Save changes", "اضغط «Save changes».", "Press Save changes."),
    ],
    see: ["l:delete-item", "l:menu-category-order"],
  },
  {
    key: "l:delete-item", kind: "lesson", page: "/admin/menu/items", needs: ["menu.manage"], popular: 25,
    title: t("حذف صنف من المنيو", "Delete a menu item"),
    ask: "احذف صنف من المنيو | امسح مشروب | delete a menu item | remove a drink from the menu | شيل صنف من المنيو | get rid of a menu item | امسح صنف من المنيو نهائي | how to delete a menu item | remove a drink permanently from the menu | حذف مشروب من المنيو | ازاي احذف صنف | شيل صنف من المنيو خالص | how can i remove an item from the menu | عايز احذف مشروب قديم | delete old drink from menu | امسح مشروب من المنيو | remove menu item",
    text: t("الحذف نهائي ولا يمكن التراجع عنه. إذا كان الصنف سيعود لاحقًا فالأفضل إخفاؤه.", "Deleting is permanent. If the item may come back, hide it instead."),
    steps: [fill("/admin/menu/items", 'main table button[title="Delete"]', "اضغط رمز السلة في صف الصنف، ثم أكّد الحذف.", "Press the bin in the item's row, then confirm.")],
    see: ["l:hide-item"],
  },
  {
    key: "l:item-new-badge", kind: "lesson", page: "/admin/menu/items", needs: ["menu.manage"],
    title: t("وضع علامة «جديد» أو شارة على صنف", "Mark an item as New or give it a badge"),
    ask: "علامة جديد على الصنف | mark item as new | new badge on a drink | احط شارة على الصنف | popular badge | add a label to a menu item | seasonal label | شارة الاكثر طلبا | ازاي احط كلمة جديد على المشروب | add a new badge to an item | عايز اكتب popular جنب الصنف | mark drink as new | شارة على الصنف",
    text: t("«New item» يعرض علامة «جديد». وخانة «Badge» لأي كلمة أخرى مثل Popular أو Seasonal أو Heritage.", "New item shows a New label. The Badge box is for any other word, such as Popular, Seasonal or Heritage."),
    steps: [
      go("/admin/menu/items", PENCIL, "افتح الصنف برمز القلم.", "Open the item with its pencil."),
      fill(ITEM_EDIT, "#badge", "اكتب الشارة هنا، أو فعّل «New item» أسفلها.", "Type the badge here, or tick New item below it."),
      go(ITEM_EDIT, "text=Save changes", "اضغط «Save changes».", "Press Save changes."),
    ],
  },
  {
    key: "l:add-menu-category", kind: "lesson", page: "/admin/menu", needs: ["menu.manage"], popular: 35,
    title: t("إضافة قسم إلى المنيو", "Add a menu category"),
    ask: "اضيف قسم جديد للمنيو | add a menu category | new menu section | create a category in the menu | قسم جديد في المنيو | اعمل قسم مشروبات | edit menu category | تعديل قسم المنيو | rename menu category | اغير اسم قسم في المنيو | ازاي اعمل قسم جديد في المنيو | create a new menu section | اضافة تصنيف للمنيو | add a category to the menu | عايز اضيف قسم حلويات في المنيو",
    text: t("خانة «Slug» مطلوبة في الأقسام: حروف إنجليزية صغيرة وأرقام وشرطات فقط، مثل hot-drinks. لتعديل قسم موجود اضغط القلم بجانبه.", "Categories need a Slug: lowercase English letters, numbers and hyphens only, such as hot-drinks. To edit an existing category, press its pencil."),
    steps: [
      go("/admin/menu", 'a[href="/admin/menu/categories/new"]', "اضغط «New category».", "Press New category."),
      fill("/admin/menu/categories/new", '[id="name.en"]', "اكتب الاسم بالإنجليزية وبجانبه العربية.", "Type the name in English, with Arabic beside it."),
      fill("/admin/menu/categories/new", "#slug", "اكتب «Slug»، وهو اسم القسم في الرابط، مثل hot-drinks.", "Type the slug, the category's name in links, such as hot-drinks."),
      go("/admin/menu/categories/new", "text=Create category", "اضغط «Create category».", "Press Create category."),
    ],
    see: ["l:menu-category-order", "f:slug"],
  },
  {
    key: "l:menu-category-order", kind: "lesson", page: "/admin/menu", needs: ["menu.manage", "store.manage"], popular: 20,
    title: t("ترتيب الأقسام وإخفاؤها", "Reorder or hide categories"),
    ask: "change categories order | ترتيب اقسام المنيو | ارتب الاقسام | reorder categories | change the order of categories | move a category up | اخلي قسم فوق | اخفي قسم | hide a category | sort menu sections | rearrange the store categories | ترتيب اقسام المتجر | which category shows first | ازاي ارتب اقسام المنيو | عايز القسم ده يطلع فوق | hide a whole category | اخفي قسم كامل | ترتيب المنتجات جوه القسم",
    text: t("السهمان بجانب كل قسم يغيّران ترتيبه فورًا، وعلامة «Active» تظهره أو تخفيه، بلا زر حفظ. وصفحة أقسام المتجر تعمل بالطريقة نفسها. أما ترتيب الأصناف والمنتجات داخل القسم فمن خانة «Display order» في كل منها: الرقم الأصغر يظهر أولًا.", "The arrows beside each category move it at once, and Active shows or hides it, with no save button. The store's categories work the same way. Items and products inside a category follow the Display order number in each one's form: smaller numbers come first."),
    steps: [fill("/admin/menu", 'main button[aria-label="Move down"]:not(:disabled)', "استخدم السهمين لتحريك القسم، وعلامة «Active» لإظهاره أو إخفائه.", "Use the arrows to move the category, and Active to show or hide it.")],
    see: ["l:add-menu-category", "l:add-store-category"],
  },
  {
    key: "l:menu-hero", kind: "lesson", page: "/admin/menu/hero", needs: ["menu.manage"],
    title: t("تغيير صور أعلى صفحة المنيو", "Change the menu page's top pictures"),
    ask: "بانر صفحة المنيو | menu hero image | change the picture on top of the menu page | صورة اعلى المنيو | menu banner | cover photo for the menu | ازاي اغير الصورة اللي فوق في صفحة المنيو | change the menu banner | صورة غلاف المنيو | menu page hero image",
    text: t("إذا أضفت أكثر من صورة تتبدّل تلقائيًا. وصورة الموبايل اختيارية؛ إن تركتها تُستخدم صورة الكمبيوتر.", "With several pictures they rotate automatically. The mobile picture is optional; without it the desktop one is used."),
    steps: [
      fill("/admin/menu/hero", "text=Choose image", "اختر صورة الكمبيوتر، ثم صورة الموبايل إن أردت.", "Choose the desktop picture, then a mobile one if you like."),
      go("/admin/menu/hero", "text=Add hero image", "اضغط «Add hero image».", "Press Add hero image."),
    ],
    see: ["l:store-hero", "l:add-slide", "f:mobile-image"],
  },

  // ── Store ──
  {
    key: "l:add-product", kind: "lesson", page: "/admin/store/products", needs: ["store.manage"], popular: 100,
    title: t("إضافة منتج إلى المتجر", "Add a store product"),
    ask: "product to sell on the website | منتج للبيع على الموقع | اضيف بن جديد للبيع | اضيف منتج جديد | ضيف منتج للمتجر | add a product | add a new product | create product | how to sell a new product online | نزل منتج على الموقع | احط منتج جديد في المتجر | upload a product | new product | منتج جديد | عايز ابيع حاجة جديدة على الموقع | list a product for sale | عايز انزل منتج جديد للبيع | how to add a product to the shop | اضافة منتج جديد | put coffee beans for sale online | ezay adeef montag | how do i list a new product | ازاى اضيف منتح | adding new prodcut | لو سمحت عندي نوع بن جديد ومحتاجة احطه في المتجر عشان الناس تشتريه | hey can you walk me through adding a product | عايزة اضيف product جديد | اضافه منتاج جديد للمتجر | wanna sell a new blend on the site | ضيفي منتج | ازاي نعرض صنف بن جديد للبيع اونلاين | new product how | عايزه اعرف خطوات اضافه منتج بالتفصيل | what are the steps to list something for sale | معايا بن جديد عايز ابيعه من الموقع | show me how to create a product | اضافة سلعة جديدة | عايز اضيف مكنة قهوة للبيع | whats the way to add new stuff to the shop | عندي صنف جديد للبيع اونلاين احطه ازاي | i want to start selling a new product | اضيف منتج جديد فين بالظبط",
    text: t("المطلوب هو الاسم بالإنجليزية والسعر. انتبه للمخزون: يبدأ من 0، والمنتج الذي مخزونه 0 لا يمكن شراؤه.", "The English name and price are required. Mind the stock: it starts at 0, and a product with 0 in stock cannot be bought."),
    steps: [
      go("/admin/store/products", `a[href="${PROD_NEW}"]`, "اضغط «New product».", "Press New product."),
      fill(PROD_NEW, '[id="name.en"]', "اكتب الاسم بالإنجليزية، وبجانبه العربية.", "Type the name in English, with Arabic beside it."),
      fill(PROD_NEW, "#price", "اختر القسم واكتب السعر.", "Choose the category and type the price."),
      fill(PROD_NEW, "#stockQty", "اكتب الكمية المتاحة للبيع.", "Type how many you have to sell."),
      go(PROD_NEW, "text=Create product", "أضف الصور من أعلى النموذج، ثم اضغط «Create product».", "Add pictures at the top of the form, then press Create product."),
    ],
    see: ["l:product-images", "l:edit-stock", "l:best-seller"],
  },
  {
    key: "l:edit-product-price", kind: "lesson", page: "/admin/store/products", needs: ["store.manage"], popular: 90,
    title: t("تعديل سعر أو بيانات منتج", "Change a product's price or details"),
    ask: "make a product cheaper | product prices went up | السعر غلط في منتج | wrong price on a product | اغير سعر منتج | تعديل منتج | change a product price | edit product | update product | ارفع سعر المنتج | نزل سعر المنتج | rename a product | تغيير اسم المنتج | modify product details | reprice a product | اعدل وصف المنتج | edit product description | ازاي ازود سعر منتج | change product price | تعديل بيانات منتج في المتجر | update the price of a product in the store | عايز اعدل اسم المنتج | how to edit product description | رفعنا الاسعار ازاي اغيرها في المتجر | سعر البن ارتفع وعايزة اعدله في المتجر | where do i change how much a product costs | اغيير سعر منتج | the price on one of my products is wrong how do i fix it | كيف يمكنني تعديل سعر منتج؟ | الماكينة سعرها اتغير ازاي اعدل | update pricing for a store product | اغير سعر المنتج منين | product price update | عايز اخلي المنتج ب 250 جنيه | رخصت منتج عايز اعدل سعره | the product price needs changing",
    text: t("الطلبات القديمة تحتفظ بالسعر الذي اشترى به العميل ولا تتغير.", "Past orders keep the price the customer paid and do not change."),
    steps: [
      go("/admin/store/products", PENCIL, "اضغط رمز القلم في صف المنتج.", "Press the pencil in the product's row."),
      fill(PROD_EDIT, "#price", "اكتب السعر الجديد، وعدّل أي خانة أخرى تريدها.", "Type the new price, and change anything else you need."),
      go(PROD_EDIT, "text=Save changes", "اضغط «Save changes».", "Press Save changes."),
    ],
    see: ["l:compare-price", "l:add-discount", "l:edit-stock"],
  },
  {
    key: "l:edit-stock", kind: "lesson", page: "/admin/store/products", needs: ["store.manage"], popular: 85,
    title: t("تعديل مخزون منتج", "Update a product's stock"),
    ask: "وصلني بضاعة | received stock | خلص المنتج وجبت كمية | ازود المخزون | تعديل الكمية | update stock | change the stock quantity | restock a product | جالي بضاعة جديدة اضيفها | add stock | increase inventory | اغير كمية المنتج | set quantity | refill stock | وصلت كمية جديدة | وصلتني بضاعة جديدة ازاي ازود الكمية | how do i update stock | add quantity to a product | تعديل كمية منتج | جالنا بضاعه | change inventory number | المخزون غلط عايز اصلحه | جبت 50 كيس بن جداد ازاي اسجلهم | we got a new shipment how do i add it to stock | عايزة ازود كمية المنتج | fix the stock number of a product | كيف أحدّث كمية المنتج؟ | عندي بضاعة وصلت النهارده اضيفها فين | set quantity to 100 for a product | الكمية اللي ظاهرة غلط | زود كمية منتج | update how many pieces i have of a product | ازاي ادخل كمية البضاعة الجديدة | عايز اسجل ان عندي 20 قطعة من المنتج | how to refill product stock",
    text: t("اكتب العدد الكلي المتاح الآن، لا الكمية المضافة فقط. كل طلب جديد يُنقص المخزون تلقائيًا.", "Type the total you have now, not only what you added. Every new order lowers the stock automatically."),
    steps: [
      go("/admin/store/products", PENCIL, "اضغط رمز القلم في صف المنتج.", "Press the pencil in the product's row."),
      fill(PROD_EDIT, "#stockQty", "اكتب العدد الكلي المتاح الآن.", "Type the total you have now."),
      go(PROD_EDIT, "text=Save changes", "اضغط «Save changes».", "Press Save changes."),
    ],
    see: ["live:low-stock", "f:stock-orders"],
  },
  {
    key: "l:compare-price", kind: "lesson", page: "/admin/store/products", needs: ["store.manage"], popular: 45,
    title: t("عرض السعر قبل وبعد", "Show a before-and-after price"),
    ask: "السعر قبل الخصم وبعده | سعر مشطوب | show old price crossed out | compare at price | before and after price | احط سعر قديم | strikethrough price | was now price | خانة compare at يعني ايه | remove the old price | ازاي اخلي السعر القديم يبان مشطوب | show old price crossed | was/now price | السعر قبل الخصم | عايز يبان ان المنتج كان ب 500 وبقى ب 400 | what is compare-at price | عايزة العميل يشوف السعر القديم والجديد جنب بعض | how do i show the original price next to the sale price | اكتب السعر قبل الخصم فين | the crossed-out price, where do i set it | ازاي احط سعر قبل وسعر بعد | show the old price with a line through it",
    text: t("«Price» هو السعر الذي يدفعه العميل، و«Compare-at price» هو السعر القديم الذي يظهر مشطوبًا. اتركه فارغًا أو 0 إن لم يكن هناك خصم.", "Price is what the customer pays; Compare-at price is the old one, shown crossed out. Leave it empty or 0 when there is no reduction."),
    steps: [
      go("/admin/store/products", PENCIL, "افتح المنتج برمز القلم.", "Open the product with its pencil."),
      fill(PROD_EDIT, "#compareAtPrice", "اكتب السعر القديم هنا، ويجب أن يكون أكبر من «Price».", "Type the old price here; it should be higher than Price."),
      go(PROD_EDIT, "text=Save changes", "اضغط «Save changes».", "Press Save changes."),
    ],
    see: ["l:add-discount", "l:edit-product-price"],
  },
  {
    key: "l:product-images", kind: "lesson", page: "/admin/store/products", needs: ["store.manage"], popular: 40,
    title: t("إضافة صور المنتج وترتيبها", "Add and order product pictures"),
    ask: "اضيف صور للمنتج | اغير صورة المنتج | add product images | change product photo | product pictures | الصورة الاساسية للمنتج | main product image | more than one photo | ترتيب صور المنتج | المنتج من غير صورة | ازاي احط اكتر من صورة للمنتج | add more pictures to a product | ازاي اغير صورة المنتج الاساسية | which picture shows first | المنتج صورته وحشة عايزة ابدلها | how many photos can a product have | ازاي ابدل صورة منتج | add a second photo to a product | عايز احط 3 صور للمنتج | how to change the main photo of a product",
    text: t("حتى 10 صور للمنتج. الأولى هي الصورة الأساسية التي تظهر في القوائم، ويمكنك تغيير الترتيب بالأسهم.", "Up to 10 pictures. The first is the main one shown in lists; use the arrows to reorder them."),
    steps: [
      go("/admin/store/products", PENCIL, "افتح المنتج برمز القلم.", "Open the product with its pencil."),
      fill(PROD_EDIT, "main form button", "اختر الصور أو ارفعها من أعلى النموذج، والأولى هي الأساسية.", "Choose or upload pictures at the top of the form; the first is the main one."),
      go(PROD_EDIT, "text=Save changes", "اضغط «Save changes».", "Press Save changes."),
    ],
    see: ["l:upload-image", "x:upload"],
  },
  {
    key: "l:best-seller", kind: "lesson", page: "/admin/store/products", needs: ["store.manage"], popular: 35,
    title: t("إظهار منتج في «الأكثر مبيعًا»", "Show a product under Best Sellers"),
    ask: "احط منتج في الاكثر مبيعا | mark as best seller | add product to best sellers section | best sellers on homepage | المنتج يظهر في الصفحة الرئيسية | feature a product on the home page | شيل منتج من الاكثر مبيعا | remove from best sellers | قسم الاكثر مبيعا بيتحدد ازاي | ازاي احط منتج في الاكثر مبيعا | put a product in best sellers section | عايز المنتج يظهر في البيست سيلر | remove product from best sellers | ازاي اختار المنتجات اللي في الاكثر مبيعا في الصفحة الرئيسية | choose which products appear in best sellers | ازاي اشيل منتج من الاكثر مبيعا | feature a product as best seller | ازاي اضيف منتج لقسم الاكثر مبيعا | add product to best sellers",
    text: t("هذا القسم على الصفحة الرئيسية تختاره أنت بعلامة «Best seller»، ولا يُحسب من المبيعات. يعرض حتى 8 منتجات.", "This home page section is chosen by you with the Best seller tick; it is not calculated from sales. It shows up to 8 products."),
    steps: [
      go("/admin/store/products", PENCIL, "افتح المنتج برمز القلم.", "Open the product with its pencil."),
      fill(PROD_EDIT, 'input[name="isBestSeller"]', "ضع علامة «Best seller»، أو أزلها لإخراجه من القسم.", "Tick Best seller, or untick it to take the product out."),
      go(PROD_EDIT, "text=Save changes", "اضغط «Save changes».", "Press Save changes."),
    ],
    see: ["live:top-products", "p:content"],
  },
  {
    key: "l:hide-product", kind: "lesson", page: "/admin/store/products", needs: ["store.manage"], popular: 35,
    title: t("إخفاء منتج أو إظهاره", "Hide or show a product"),
    ask: "hide a product from customers | اخفي منتج | hide a product | اوقف بيع منتج | stop selling a product | disable product | unpublish a product | show a hidden product | اظهر منتج مخفي | deactivate product | take a product offline | ازاي اخفي منتج | hide a product from the shop | اوقف بيع منتج مؤقتا | unpublish product | ارجع اظهر المنتج في المتجر | مش عايزة المنتج ده يظهر للناس دلوقتي | take a product off the website for a while | اخفاء منتج من الموقع | وقفلي بيع منتج لحد ما يرجع | make a product invisible | ازاي اوقف منتج من غير ما امسحه | ازاي اشيل منتج من الموقع مؤقتا | how can i unlist a product | مش عايز المنتج يبان في الموقع | stop showing a product",
    text: t("المنتج المخفي لا يراه العملاء ولا يمكن شراؤه، وتبقى بياناته محفوظة.", "Customers cannot see or buy a hidden product, and its details are kept."),
    steps: [
      go("/admin/store/products", PENCIL, "افتح المنتج برمز القلم.", "Open the product with its pencil."),
      fill(PROD_EDIT, 'input[name="isActive"]', "أزل علامة «Active» لإخفائه، أو ضعها لإظهاره.", "Untick Active to hide it, or tick it to show it."),
      go(PROD_EDIT, "text=Save changes", "اضغط «Save changes».", "Press Save changes."),
    ],
    see: ["l:delete-product", "x:product-missing"],
  },
  {
    key: "l:delete-product", kind: "lesson", page: "/admin/store/products", needs: ["store.manage"], popular: 25,
    title: t("حذف منتج من المتجر", "Delete a product"),
    ask: "احذف منتج | امسح منتج من المتجر | delete a product | remove product | شيل منتج | erase product from store | remove product from store for good | حذف منتج نهائيا | ezay amsa7 montag | عايزة اشيل منتج خالص من المتجر | get rid of a product forever | كيف أحذف منتجًا من المتجر؟ | erase a product from the shop | ازاي احذف منتج نهائي | permanently delete product",
    text: t("يختفي المنتج من المتجر ومن لوحة التحكم، وتبقى الطلبات القديمة التي فيها هذا المنتج كما هي. إذا كان سيعود فالأفضل إخفاؤه.", "The product disappears from the store and the dashboard, while past orders that include it stay as they are. If it may come back, hide it instead."),
    steps: [fill("/admin/store/products", 'main table button[title="Delete"]', "اضغط رمز السلة في صف المنتج، ثم أكّد الحذف.", "Press the bin in the product's row, then confirm.")],
    see: ["l:hide-product"],
  },
  {
    key: "l:add-store-category", kind: "lesson", page: "/admin/store", needs: ["store.manage"], popular: 30,
    title: t("إضافة قسم إلى المتجر", "Add a store category"),
    ask: "اضيف قسم للمتجر | add a store category | new product category | create a category for products | قسم جديد للمنتجات | edit store category | تعديل قسم المتجر | rename product category | ازاي اضيف قسم في المتجر | create store category | new category in the shop | تصنيف جديد للمنتجات في المتجر | add collection to store",
    text: t("القسم الذي ليس فيه منتجات نشطة لا يظهر في الصفحة الرئيسية. وخانة «Slug» مطلوبة، مثل coffee-beans.", "A category with no active products does not appear on the home page. The Slug is required, such as coffee-beans."),
    steps: [
      go("/admin/store", 'a[href="/admin/store/categories/new"]', "اضغط «New category».", "Press New category."),
      fill("/admin/store/categories/new", '[id="name.en"]', "اكتب الاسم بالإنجليزية وبجانبه العربية.", "Type the name in English, with Arabic beside it."),
      fill("/admin/store/categories/new", "#slug", "اكتب «Slug» مثل coffee-beans.", "Type the slug, such as coffee-beans."),
      go("/admin/store/categories/new", "text=Create category", "اضغط «Create category».", "Press Create category."),
    ],
    see: ["l:menu-category-order", "f:slug"],
  },
  {
    key: "l:store-hero", kind: "lesson", page: "/admin/store/hero", needs: ["store.manage"],
    title: t("تغيير صور أعلى صفحة المتجر", "Change the store page's top pictures"),
    ask: "بانر المتجر | store hero image | change the picture on top of the store page | صورة اعلى المتجر | shop banner | cover photo for the shop | ازاي اغير صورة اعلى صفحة المتجر | store banner picture | change shop page hero",
    text: t("إذا أضفت أكثر من صورة تتبدّل تلقائيًا. وصورة الموبايل اختيارية.", "With several pictures they rotate automatically. The mobile picture is optional."),
    steps: [
      fill("/admin/store/hero", "text=Choose image", "اختر صورة الكمبيوتر، ثم صورة الموبايل إن أردت.", "Choose the desktop picture, then a mobile one if you like."),
      go("/admin/store/hero", "text=Add hero image", "اضغط «Add hero image».", "Press Add hero image."),
    ],
    see: ["l:menu-hero", "l:add-slide"],
  },

  // ── Discounts ──
  {
    key: "l:add-discount", kind: "lesson", page: "/admin/discounts", needs: ["discounts.manage"], popular: 75,
    title: t("عمل خصم تلقائي", "Create an automatic discount"),
    ask: "عرض على قسم كامل | انزل عرض للعيد | give customers percent off | نسبة خصم للعملاء | eid offer | اعمل خصم | اضيف عرض جديد | اعمل عرض | create a discount | make an offer | add a sale | put products on sale | خصم على منتج | خصم على قسم | discount on a category | discount on one product | عرض رمضان | خصم 20 في المية | automatic discount | خصم تلقائي | run a promotion | عايز اعمل عرض على كل المنتجات | create a sale | make 20% off everything | ازاي انزل خصم 10% | عمل تخفيض على منتج معين | خصم على قسم واحد بس | how to run a promotion | 3ayez a3mel 5asm | العيد جاي وعايزة اعمل عرض 15 في المية | how can i put the whole store on sale | عايزة اخصم على الكبسولات بس | set up an offer that ends on sunday | اعملي خصم على البن | how do i discount one product | خصم نهاية الاسبوع اعمله ازاي | put a category on offer | عايز اعمل اوفر | how to set a discount | نزلي خصم على قسم كامل | عايز اخصم 30 في المية على كل حاجة | give customers 10 percent off",
    text: t("الخصم التلقائي يظهر على المنتج مباشرة مع السعر القديم مشطوبًا، ولا يكتب العميل شيئًا. إذا انطبق على المنتج أكثر من خصم تلقائي يظهر الأكبر.", "An automatic discount shows right on the product with the old price crossed out, and the customer types nothing. If several apply to a product, the largest is shown."),
    steps: [
      go("/admin/discounts", 'a[href="/admin/discounts/new"]', "اضغط «New discount».", "Press New discount."),
      fill("/admin/discounts/new", "#name", "اكتب اسمًا للعرض يعرفه فريقك.", "Type a name your team will recognise."),
      fill("/admin/discounts/new", "#value", "اختر «Type» نسبة أو مبلغًا ثابتًا، واكتب القيمة.", "Choose a percentage or fixed amount under Type, then its value."),
      fill("/admin/discounts/new", "#scope", "اختر ما يشمله العرض: كل المنتجات، أو أقسام، أو منتجات محددة.", "Choose what it covers: all products, categories, or specific products."),
      fill("/admin/discounts/new", "#startsAt", "حدد بداية العرض ونهايته.", "Set when it starts and ends."),
      go("/admin/discounts/new", "text=Create discount", "اضغط «Create discount».", "Press Create discount."),
    ],
    see: ["l:add-code", "l:stop-discount", "x:discount"],
  },
  {
    key: "l:add-code", kind: "lesson", page: "/admin/discounts", needs: ["discounts.manage"], popular: 60,
    title: t("عمل كود خصم", "Create a discount code"),
    ask: "customers type a code to get a discount | اعمل كود خصم | اضيف كوبون | create a coupon | make a promo code | add a discount code | voucher code | كود للعملاء | generate a coupon | limit coupon uses | كود يستخدم مرة واحدة | one use per customer code | حد استخدام الكوبون | ازاي اعمل كوبون | create promo code | كود خصم جديد للعملاء | make a voucher | عايز كود للناس اللي بتتابعنا | coupon that works once per customer | عايزة اعمل كود للانفلونسر | create a coupon for my instagram followers | ازاي اعمل برومو كود | generate a discount code for students | عايز كوبون بحد ادنى 300 جنيه | انشاء كود خصم | كود خصم للطلبة | i need a coupon code",
    text: t("العميل يكتب الكود في صفحة الدفع. يمكنك تحديد حد أدنى للطلب، وعدد مرات الاستخدام الكلي، وعدد المرات لكل عميل. وحد العميل يسري على من سجّل الدخول فقط، لا على من يشتري بدون حساب.", "The customer types the code at checkout. You can set a minimum order, a total number of uses, and a limit per customer. The per-customer limit only works for signed-in customers, not guests."),
    steps: [
      go("/admin/discounts", 'a[href="/admin/discounts/new"]', "اضغط «New discount».", "Press New discount."),
      fill("/admin/discounts/new", "#name", "اكتب اسم العرض وقيمته.", "Type the offer's name and value."),
      fill("/admin/discounts/new", "text=Automatic offer — no code needed", "أزل علامة «Automatic offer»، فتظهر خانة «Code» أعلاها، واكتب فيها الكود.", "Untick Automatic offer. A Code box appears above it; type the code there."),
      fill("/admin/discounts/new", "#maxUses", "حدد عدد مرات الاستخدام إن أردت، أو اتركه فارغًا بلا حد.", "Limit the number of uses if you like, or leave it empty for no limit."),
      go("/admin/discounts/new", "text=Create discount", "اضغط «Create discount».", "Press Create discount."),
    ],
    see: ["l:add-discount", "x:discount"],
  },
  {
    key: "l:stop-discount", kind: "lesson", page: "/admin/discounts", needs: ["discounts.manage"], popular: 35,
    title: t("إيقاف خصم أو تعديله أو حذفه", "Stop, edit or delete a discount"),
    ask: "اوقف الخصم | الغي العرض | stop a discount | end an offer | cancel a promotion | delete a coupon | احذف خصم | edit a discount | عدل الخصم | extend an offer | امد مدة العرض | change discount dates | disable coupon code | شيل الكوبون | ازاي اوقف العرض | end the sale early | الغي كود الخصم | delete a promo code | edit an existing discount | مد مدة الخصم | العرض خلص عايزة اقفله | how do i turn off a discount | عايزة اغير نسبة الخصم اللي عملته | وقف الخصم اللي شغال | cancel an offer before it ends | احذف كود خصم قديم | ازاي الغي الخصم | how to end a promotion",
    text: t("لإيقافه مؤقتًا أزل علامة «Active». والطلبات التي استفادت من الخصم لا تتأثر.", "To pause it, untick Active. Orders that already used the discount are not affected."),
    steps: [
      go("/admin/discounts", PENCIL, "اضغط رمز القلم أمام الخصم، أو السلة لحذفه.", "Press the pencil beside the discount, or the bin to delete it."),
      fill("/admin/discounts/*/edit", 'input[name="isActive"]', "أزل علامة «Active» لإيقافه، أو غيّر تواريخه وقيمته.", "Untick Active to stop it, or change its dates and value."),
      go("/admin/discounts/*/edit", "text=Save changes", "اضغط «Save changes».", "Press Save changes."),
    ],
    see: ["live:discounts", "l:add-discount"],
  },

  // ── Sales ──
  {
    key: "l:order-status", kind: "lesson", page: "/admin/orders", needs: ["orders.manage"], popular: 95,
    title: t("تغيير حالة طلب", "Change an order's status"),
    ask: "اخلي الطلب جاهز للاستلام | mark the order ready | الطلب وصل للعميل | the order was delivered | order arrived | احدث حالة الطلب | اغير حالة الطلب | تحديث حالة الاوردر | change order status | update an order | mark order as delivered | confirm an order | اأكد الطلب | الطلب اتسلم اعلم عليه | mark as completed | الطلب خرج للتوصيل | set order to preparing | move order to next stage | ready for pickup status | ازاي اخلي الطلب مكتمل | ازاي اخلي الطلب خرج للتوصيل | mark an order as delivered | تغيير حالة الاوردر | how do i update an order | الطلب اتسلم اعمل ايه | set order to completed | change order state to preparing | ازاي اأكد الطلب | الطلب وصل للعميل اعمله ايه في السيستم | i shipped an order what do i change | اغير الاوردر من pending ل confirmed | المندوب خد الطلب احدث الحالة ازاي | اعلم على الطلب انه خلص | how to mark an order ready for pickup | كيف أغير حالة الطلب؟ | the order is delivered now what | ازاي اغير حالة طلب | الاوردر جهز اعلم عليه ازاي | المندوب سلم الطلب اسجل ده ازاي | mark order as shipped",
    text: t("العميل يرى الحالة الجديدة في صفحة تتبع طلبه، ولا تصله رسالة بريد عند تغييرها.", "The customer sees the new status on their order tracking page; no email is sent when it changes."),
    steps: [
      go("/admin/orders", "text=View", "اضغط «View» أمام الطلب.", "Press View beside the order."),
      fill("/admin/orders/*", "main select", "اختر الحالة الجديدة.", "Choose the new status."),
      go("/admin/orders/*", "text=Update status", "اضغط «Update status».", "Press Update status."),
    ],
    see: ["f:order-statuses", "l:cancel-order", "f:revenue"],
  },
  {
    key: "l:cancel-order", kind: "lesson", page: "/admin/orders", needs: ["orders.manage"], popular: 45,
    title: t("إلغاء طلب", "Cancel an order"),
    ask: "الغي طلب | cancel an order | العميل لغى الاوردر | customer wants to cancel | الغاء اوردر | delete an order | احذف طلب | امسح اوردر | remove an order | refund an order | ارجع فلوس العميل | العميل رجع الطلب | ازاي الغي طلب | cancel customer's order | العميل مش عايز الاوردر | how to refund a customer | الزبون رجع في كلامه عايز الغي | elghy el order | العميل كلمني وعايز يلغي الاوردر | someone wants to cancel their order what do i do | الغاء الاوردر | ازاي الغي اوردر العميل طلبه بالغلط | cancel order | كيف ألغي طلبًا؟ | ازاي اكنسل اوردر | how do i cancel an order | زبونة عايزة تلغي طلبها | cancel an order for a customer",
    text: t("اختر الحالة «cancelled». انتبه لأمرين:\n- المخزون يعود تلقائيًا، فلا تزده بيدك. وإن أعدت الطلب من الإلغاء خُصمت الكمية من جديد.\n- إعادة المال تتم خارج النظام، فلا يوجد استرداد آلي.\nوالطلبات لا تُحذف، حتى يبقى السجل كاملًا.", "Choose the status cancelled. Two things to know:\n- Stock is put back automatically, so do not add it by hand. If you bring the order back, it is taken out again.\n- Money is returned outside the system; there is no automatic refund.\nOrders cannot be deleted, so the record stays complete."),
    steps: [
      go("/admin/orders", "text=View", "اضغط «View» أمام الطلب.", "Press View beside the order."),
      fill("/admin/orders/*", "main select", "اختر «cancelled».", "Choose cancelled."),
      go("/admin/orders/*", "text=Update status", "اضغط «Update status».", "Press Update status."),
    ],
    see: ["f:stock-orders", "l:order-status"],
  },
  {
    key: "l:filter-orders", kind: "lesson", page: "/admin/orders", needs: ["orders.view"], popular: 25,
    title: t("عرض الطلبات حسب حالتها", "Filter orders by status"),
    ask: "افلتر الطلبات | filter orders | sort orders by status | تصفية الطلبات | ابحث عن طلب | search for an order | find an order",
    text: t("لا توجد خانة بحث في صفحة الطلبات، لكن يمكنك أن تكتب لي رقم الطلب وسأجده لك.", "The orders page has no search box, but you can type an order number to me and I will find it."),
    steps: [fill("/admin/orders", 'a[href="/admin/orders?status=pending"]', "اضغط الحالة التي تريدها من هذه الأزرار.", "Press the status you want from these buttons.")],
    see: ["live:orders-latest", "f:order-statuses"],
  },
  {
    key: "l:review-payment", kind: "lesson", page: "/admin/payments", needs: ["payments.review"], popular: 90,
    title: t("مراجعة تحويل إنستاباي", "Review an InstaPay payment"),
    ask: "وافق على صورة الدفع | customer transferred the money how do i confirm | العميل بعت صورة التحويل | customer sent the payment screenshot | customer paid with instapay | اراجع التحويل | اوافق على الدفع | approve a payment | confirm instapay transfer | review payment screenshot | reject a payment | ارفض التحويل | العميل حول الفلوس اعمل ايه | verify payment | accept the transfer | check the payment proof | اكد الدفع | ازاي اراجع صورة تحويل انستاباي | اوافق على الدفع ازاي | how to check an instapay transfer | reject payment screenshot | تأكيد استلام الفلوس من انستاباي | عميل بعت سكرين شوت انستاباي اعمل ايه | how do i confirm that the instapay transfer is ok | ازاي اقبل التحويل | التحويل وصل فعلا ازاي اوافق عليه | where do i accept the transfer screenshot | ارفض تحويل مش مظبوط | ازاي اتأكد من التحويل واقبله | how to approve instapay payment | في صورة تحويل عايز اوافق عليها | accept a transfer",
    text: t("تأكد أولًا من وصول المبلغ إلى حسابك، فالصورة وحدها لا تكفي. القرار نهائي، وتصل للعميل رسالة بريد بالنتيجة.\nالأسهل: افتح الطلب نفسه من «الطلبات»، وستجد الصورة وزر «قبول الطلب» أعلى الصفحة.", "First make sure the money reached your account; the picture alone is not proof. The decision is final, and the customer is emailed the result.\nThe quickest way: open the order itself from Orders; the picture and an Accept order button are at the top."),
    steps: [
      fill("/admin/payments", 'main table a[target="_blank"]', "اضغط صورة التحويل لتكبيرها، وقارن المبلغ بالعمود «Amount».", "Press the screenshot to enlarge it, and compare it with the Amount column."),
      fill("/admin/payments", "text=Approve", "اضغط «Approve» للقبول أو «Reject» للرفض.", "Press Approve to accept, or Reject to refuse."),
    ],
    see: ["f:approve-effect", "live:payments-pending"],
  },

  // ── Content ──
  {
    key: "l:add-slide", kind: "lesson", page: "/admin/content", needs: ["content.manage"], popular: 60,
    title: t("إضافة شريحة إلى أعلى الصفحة الرئيسية", "Add a home page slide"),
    ask: "احط صورة في اول الموقع | اضيف صورة للسلايدر | بانر الصفحة الرئيسية | add a hero slide | change homepage banner | new slide on the home page | اغير الصورة الكبيرة في الموقع | homepage cover image | slider picture | صورة الواجهة | add a banner | صورة العرض في الصفحة الرئيسية | change the main website picture | ازاي اضيف صورة في السلايدر | add a new banner on the home page | غير الصورة الكبيرة في الصفحة الرئيسية | add hero slide | بانر جديد في الموقع | عايزة احط صورة العيد في اول الموقع | add a picture to the top slider of the website | ازاي احط اعلان في الصفحة الرئيسية | new homepage banner | كيف أضيف صورة كبيرة في أعلى الموقع؟ | ازاي احط بانر | add banner to homepage",
    text: t("الصورة وحدها تكفي: إذا تركت العنوان والأزرار فارغة تظهر الصورة كما هي. وأكثر من شريحة تتبدّل تلقائيًا.", "A picture alone is enough: leave the title and buttons empty to show it as it is. Several slides rotate automatically."),
    steps: [
      fill("/admin/content", "text=Choose image", "اختر صورة الكمبيوتر، ثم صورة الموبايل إن أردت.", "Choose the desktop picture, then a mobile one if you like."),
      fill("/admin/content", "#titleEn", "اكتب العنوان والنص والأزرار، أو اتركها فارغة.", "Type the title, subtitle and buttons, or leave them empty."),
      go("/admin/content", "text=Add hero slide", "اضغط «Add hero slide».", "Press Add hero slide."),
    ],
    see: ["l:slide-link", "l:slide-order", "f:mobile-image"],
  },
  {
    key: "l:slide-link", kind: "lesson", page: "/admin/content", needs: ["content.manage"], popular: 25,
    title: t("ربط الشريحة أو أزرارها بصفحة أو منتج", "Link a slide or its buttons"),
    ask: "make the banner open a product | احط زرار في البانر | الصورة تفتح منتج | link the slide to a product | button on the banner | زر في السلايدر | make the hero image clickable | add to cart from the banner | لما ادوس على البانر يفتح صفحة | second button on slide | زرارين في البانر | slide button link | ازاي اخلي الصورة تفتح منتج لما يدوس عليها | make the banner clickable | زرار في السلايد يضيف للسلة | link slide to a product | add button to the hero slide | لما حد يضغط على البانر يروح للمنتج | make the hero image open the store page | عايز البانر يوديهم لصفحة المتجر | put a shop now button on the banner | عايز احط زرار على الصورة الكبيرة | link the banner to a product",
    text: t("كل شريحة تقبل زرين، ويمكن جعل الصورة نفسها قابلة للضغط. الوجهة صفحة في الموقع، أو منتج محدد، أو إضافة منتج إلى السلة مباشرة. الشرائح المحفوظة لا تُعدَّل: احذفها وأضفها من جديد.", "Each slide takes up to two buttons, and the picture itself can be clickable. The destination is a page, a specific product, or adding a product straight to the cart. Saved slides cannot be edited: delete and add again."),
    steps: [
      fill("/admin/content", "text=Make the image itself clickable", "ضع هذه العلامة ليصبح الضغط على الصورة يفتح وجهة تختارها.", "Tick this so pressing the picture opens the destination you choose."),
      fill("/admin/content", "#linkUrl", "أو اكتب نص الزر أعلاه، واختر وجهته من هنا.", "Or type a button's text above, and choose where it goes here."),
      fill("/admin/content", "text=+ Add a second button", "ولزر ثانٍ اضغط هنا.", "For a second button, press here."),
    ],
    see: ["l:add-slide"],
  },
  {
    key: "l:slide-order", kind: "lesson", page: "/admin/content", needs: ["content.manage"], popular: 20,
    title: t("ترتيب الشرائح أو إخفاؤها أو حذفها", "Reorder, hide or delete slides"),
    ask: "ارتب السلايدات | reorder slides | delete a slide | احذف سلايد | hide a banner | شيل البانر | remove homepage banner | change slide order | اخفي سلايد | which slide shows first | ازاي ارتب السلايدات | delete a hero slide | امسح صورة من السلايدر | reorder home page slides | hide a slide | عايزة الصورة دي تبقى اول واحدة في السلايدر | remove an old banner from the homepage | ازاي اشيل صورة من السلايدر | change which banner shows first | عايز اغير ترتيب البانرات | delete banner",
    text: t("قائمة «Hero slides» أسفل النموذج: السهمان للترتيب، و«Active» للإظهار والإخفاء، والسلة للحذف. التغيير فوري.", "In the Hero slides list below the form: arrows reorder, Active shows or hides, and the bin deletes. Changes apply at once."),
    steps: [fill("/admin/content", 'button[aria-label="Delete slide"]', "تحكّم في الشريحة من هذه الأزرار.", "Control the slide with these buttons.")],
    see: ["l:add-slide"],
  },
  {
    key: "l:category-cards", kind: "lesson", page: "/admin/content", needs: ["content.manage"],
    title: t("تعديل بطاقات الأقسام في الصفحة الرئيسية", "Edit the home page category cards"),
    ask: "بطاقات الاقسام في الصفحة الرئيسية | shop by category cards | edit the three cards | change homepage category pictures | كروت الاقسام | تسوق حسب القسم | ازاي اغير الكروت بتاعة الاقسام في الصفحة الرئيسية | edit shop by category cards | change the three cards on home | صور الاقسام في الهوم",
    text: t("ثلاث بطاقات، لكل منها صورة وعنوان ووصف ورابط، ولكل بطاقة زر «Save» خاص بها.", "Three cards, each with a picture, title, description and link, and each with its own Save button."),
    steps: [
      fill("/admin/content", "#category_1-titleEn", "عدّل الصورة والعنوان والرابط في البطاقة.", "Change the card's picture, title and link."),
      fill("/admin/content", "div:has(#category_1-link) ~ button", "اضغط «Save» أسفل البطاقة نفسها.", "Press Save under that same card."),
    ],
  },
  {
    key: "l:instagram", kind: "lesson", page: "/admin/content", needs: ["content.manage"],
    title: t("تغيير صور إنستجرام في الموقع", "Change the Instagram photos"),
    ask: "صور انستجرام في الموقع | instagram photos on the homepage | change instagram gallery | instagram section | update insta pictures | لينك صورة الانستجرام | ازاي اغير صور انستجرام | change instagram photos on the website | صور الانستا اللي في الموقع | instagram gallery",
    text: t("أربع صور تختارها بنفسك، وليست متصلة بحساب إنستجرام. يمكن أن تفتح كل صورة رابطًا كاملًا يبدأ بـ https://.", "Four photos you choose yourself; they are not connected to the Instagram account. Each can open a full link starting with https://."),
    steps: [
      fill("/admin/content", "#instagram_1-link", "غيّر الصورة، أو اكتب رابط المنشور هنا.", "Change the photo, or type the post's link here."),
      fill("/admin/content", "div:has(> #instagram_1-link) ~ button", "اضغط «Save» أسفل الصورة نفسها.", "Press Save under that same photo."),
    ],
  },
  {
    key: "l:upload-image", kind: "lesson", page: "/admin/media", needs: ["media.manage"], popular: 45,
    title: t("رفع صورة", "Upload a picture"),
    ask: "ارفع صورة | upload an image | add pictures | رفع صور جديدة | upload photos | how to put pictures on the site | احمل صورة | supported image types | انواع الصور المسموحة | ازاي ارفع صورة | upload a photo | ارفع صور كتير مرة واحدة | what image types are allowed | add pictures to the library | ارفع صور للمكتبة منين | how to upload several photos at once | كيف أرفع صورة جديدة؟ | where do i upload images | ازاي احمل صورة على الموقع | upload new image",
    text: t("الأنواع المقبولة: JPG وPNG وWebP وGIF. ويمكنك أيضًا الرفع من «Choose image» داخل أي نموذج دون المرور بهذه الصفحة.", "Accepted types: JPG, PNG, WebP and GIF. You can also upload from Choose image inside any form, without coming here first."),
    steps: [fill("/admin/media", "text=Upload images", "اضغط «Upload images» واختر صورة أو أكثر.", "Press Upload images and choose one or more pictures.")],
    see: ["x:upload", "x:delete-image"],
  },

  // ── People ──
  {
    key: "l:add-staff", kind: "lesson", page: "/admin/users", needs: ["users.manage"], popular: 70,
    title: t("إضافة موظف", "Add a staff member"),
    ask: "اضيف حد يساعدني | give someone access | اعمل يوزر | اضيف موظف | اعمل حساب لموظف | add a staff member | create an account for an employee | new user | give someone access to the dashboard | مستخدم جديد | ضيف ادمن | add an admin | invite a teammate | عايز حد يشتغل معايا على اللوحة | new employee login | make a customer an admin | promote a user | ازاي اضيف موظف | عندي كاشير جديد عايز اعمله حساب | add a new admin | how to invite a team member | عايز ادي حد دخول على اللوحة | عينت بنت جديدة وعايزة اعملها اكونت | i hired someone and want them to use the dashboard | عايزة اضيف يوزر للكاشير | محتاج اعمل حساب لموظف جديد | register a new employee | كيف أضيف مستخدمًا جديدًا؟ | ازاي اعمل يوزر لموظف | add new staff member | عايز اعمل حساب للمحاسب بتاعي | give my new manager an account",
    text: t("اختر الدور المناسب وكلمة مرور مؤقتة لا تقل عن 8 أحرف، وأعطها للموظف بنفسك لأن النظام لا يرسلها. ومن لديه حساب عميل بالفعل: افتح «Manage» أمام اسمه وغيّر دوره بدلًا من حساب جديد.", "Choose the right role and a temporary password of at least 8 characters, and hand it over yourself, as the system does not send it. If they already have a customer account, open Manage beside their name and change the role instead."),
    steps: [
      fill("/admin/users", "#fullName", "اكتب الاسم والبريد وكلمة مرور مؤقتة.", "Type their name, email and a temporary password."),
      fill("/admin/users", "#roleSlug", "اختر الدور الذي يحدد ما يستطيع فتحه.", "Choose the role, which decides what they can open."),
      go("/admin/users", "text=Create account", "اضغط «Create account».", "Press Create account."),
    ],
    see: ["f:roles", "l:user-permissions", "l:suspend-user"],
  },
  {
    key: "l:user-role", kind: "lesson", page: "/admin/users", needs: ["users.manage"], popular: 35,
    title: t("تغيير دور موظف", "Change someone's role"),
    ask: "اغير دور موظف | change a user's role | make him a manager | خليه مدير | ترقية موظف | promote staff to manager | demote an admin | remove dashboard access | اشيل صلاحية الموظف من اللوحة | ازاي اغير دور موظف | make someone a manager | ارقي موظف لمدير | خلي احمد ادمن | عايزة اخلي سارة مانجر | promote an employee to admin | ازاي اخلي موظف ادمن | change role of a team member | ازاي اغير صلاحية موظف من ستاف لمانجر | change employee role",
    text: t("اختر الدور من القائمة أمام اسمه ويُحفظ فورًا. ولسحب الدخول إلى لوحة التحكم افتح «Manage» واختر «customer». يصل التغيير إليه خلال دقيقة؛ يكفي أن يحدّث الصفحة.", "Pick the role from the list beside their name; it saves at once. To take away dashboard access, open Manage and choose customer. The change reaches them within a minute; refreshing the page is enough."),
    steps: [fill("/admin/users", "main table select", "اختر الدور الجديد من هذه القائمة.", "Choose the new role from this list.")],
    see: ["f:roles", "l:user-permissions"],
  },
  {
    key: "l:user-permissions", kind: "lesson", page: "/admin/users", needs: ["users.manage"], popular: 40,
    title: t("إعطاء موظف صلاحية إضافية", "Give someone an extra permission"),
    ask: "give a staff member a permission | ادي موظف صلاحية | give a user extra permissions | allow staff to see discounts | صلاحيات موظف معين | custom access for one person | grant access | افتح للموظف صفحة | let an employee edit products | اضيف صلاحية لشخص | ازاي ادي موظف صلاحية زيادة | give a user access to discounts | extra permission for one person | عايز الموظف يشوف المدفوعات بس | grant permission | عايزة موظف واحد بس يقدر يعمل خصومات | let one employee edit the menu only | ازاي اسمح لموظف يشوف التقارير | allow an employee to manage products | عايز ادي الموظف صلاحية الخصومات | add permission to a user",
    text: t("العلامات الباهتة تأتي مع دوره ولا تُزال من هنا. ضع علامة على ما تريد إضافته لهذا الشخص وحده، ويصل إليه خلال دقيقة بعد تحديث الصفحة.", "Greyed ticks come with the role and cannot be removed here. Tick what you want to add for this person only; it reaches them within a minute, after a refresh."),
    steps: [
      go("/admin/users", "text=Manage", "اضغط «Manage» أمام اسم الموظف.", "Press Manage beside their name."),
      go("/admin/users/*", "text=Save permissions", "ضع علامة على الصلاحيات الإضافية أعلاه، ثم اضغط «Save permissions».", "Tick the extra permissions above, then press Save permissions."),
    ],
    see: ["f:view-manage", "l:add-role"],
  },
  {
    key: "l:suspend-user", kind: "lesson", page: "/admin/users", needs: ["users.manage"], popular: 40,
    title: t("إيقاف حساب أو إعادة تفعيله", "Suspend or reactivate an account"),
    ask: "بلوك لعميل | block a customer | موظف مشي اقفل حسابه | close an account | اوقف حساب موظف | suspend a user | block an account | موظف ساب الشغل | employee left | delete a user | احذف مستخدم | disable an account | reactivate account | افتح حساب موقوف | ban a customer | احظر عميل | remove a staff member | ازاي اوقف حساب موظف | block a user | موظف ساب الشغل اقفل حسابه ازاي | deactivate an account | reactivate a suspended user | امنع عميل من الدخول | موظف مشي ومش عايزاه يدخل تاني | stop an ex employee from logging in | اقفل حساب موظف | how to disable a staff account | وقف مستخدم | ازاي اقفل حساب يوزر | suspend account | عايز امنع موظف من دخول اللوحة | lock out an employee",
    text: t("الموقوف لا يستطيع تسجيل الدخول، وتبقى بياناته محفوظة. لا يوجد حذف للحسابات، والإيقاف هو البديل. والحساب الرئيسي لا يمكن إيقافه.", "A suspended person cannot sign in, and their records are kept. Accounts are not deleted; suspending is the alternative. The primary admin cannot be suspended."),
    steps: [fill("/admin/users", "text=Suspend", "اضغط «Suspend» أمام الاسم، ولإعادته «Reactivate».", "Press Suspend beside the name; Reactivate brings it back.")],
    see: ["l:user-role", "l:add-staff"],
  },
  {
    key: "l:reset-staff-password", kind: "lesson", page: "/admin/users", needs: ["users.manage"], popular: 45,
    title: t("تغيير كلمة مرور موظف", "Reset someone's password"),
    ask: "موظف مش فاكر كلمة السر | موظف نسي كلمة السر | reset a staff password | employee forgot password | اغير باسورد موظف | change another user's password | set a new password for a user | customer forgot password | العميل نسي الباسورد | ازاي اغير باسورد موظف | reset an employee's password | الموظف نسي الباسورد | employee forgot his password | موظفة نسيت الباسورد بتاعها اعملها ايه | one of my staff can't remember her password | عايز اعمل باسورد جديد لموظف | ازاي اغير كلمة سر موظف | reset staff password",
    text: t("8 أحرف على الأقل، وأبلغه بها بنفسك. ويمكن لأي شخص أيضًا استخدام «نسيت كلمة المرور» في صفحة الدخول.", "At least 8 characters, and tell them yourself. Anyone can also use Forgot password on the sign-in page."),
    steps: [
      go("/admin/users", "text=Manage", "اضغط «Manage» أمام الاسم.", "Press Manage beside the name."),
      fill("/admin/users/*", "#newPassword", "اكتب كلمة المرور الجديدة، ثم اضغط «Reset password».", "Type the new password, then press Reset password."),
    ],
    see: ["l:change-password"],
  },
  {
    key: "l:add-role", kind: "lesson", page: "/admin/roles", needs: ["roles.manage"], popular: 30,
    title: t("إنشاء دور مخصص", "Create a custom role"),
    ask: "دور للكاشير | role for cashier | اعمل دور جديد | create a custom role | new role | role with specific permissions | دور بصلاحيات محددة | edit a role | عدل دور | delete a role | احذف دور | role for marketing | ازاي اعمل دور جديد | عايز دور للكاشير بصلاحيات معينة | new role with specific permissions | عايزة دور يشوف الطلبات بس | make a role that can only view orders | كيف أنشئ دورًا جديدًا؟ | add a role called cashier | اعمل رول جديد | make new role",
    text: t("يمكن تعديل الأدوار المخصصة وحذفها، بعد نقل أعضائها إلى دور آخر. أما الأدوار الأساسية فثابتة.", "Custom roles can be edited, and deleted once their members move to another role. Built-in roles are fixed."),
    steps: [
      go("/admin/roles", 'a[href="/admin/roles/new"]', "اضغط «New role».", "Press New role."),
      fill("/admin/roles/new", "#name", "اكتب اسم الدور، ثم ضع علامة على صلاحياته أسفل الصفحة.", "Type the role's name, then tick its permissions below."),
      go("/admin/roles/new", "text=Create role", "اضغط «Create role».", "Press Create role."),
    ],
    see: ["f:view-manage", "f:roles", "l:add-staff"],
  },
  {
    key: "l:change-password", kind: "lesson", page: "/admin/account", popular: 50,
    title: t("تغيير كلمة مرورك", "Change your own password"),
    ask: "اغير كلمة السر بتاعتي | change my password | غير الباسورد | update my password | new password for my account | عايز باسورد جديد لحسابي | ازاي اغير الباسورد بتاعي | تغيير كلمة السر | عايز اغير كلمة المرور بتاعتي | update my own password | aghayar el password | عايزة اغير الباسوورد بتاعي انا | how can i change my own password | كيف أغير كلمة المرور الخاصة بي؟ | where do i update my password | ازاي اغير الرقم السري | change password | عايز احط باسورد اقوى لحسابي | my password change",
    text: t("تبقى مسجّل الدخول بعد التغيير.", "You stay signed in after the change."),
    steps: [
      fill("/admin/account", "#currentPassword", "اكتب كلمة المرور الحالية.", "Type your current password."),
      fill("/admin/account", "#newPassword", "اكتب الجديدة، 8 أحرف على الأقل، ثم أعدها في الخانة التالية.", "Type the new one, at least 8 characters, and repeat it in the next box."),
      go("/admin/account", "text=Update password", "اضغط «Update password».", "Press Update password."),
    ],
    see: ["l:reset-staff-password", "p:account"],
  },

  // ── Branches & settings ──
  {
    key: "l:add-branch", kind: "lesson", page: "/admin/branches", needs: ["branches.manage"], popular: 35,
    title: t("إضافة فرع", "Add a branch"),
    ask: "اضيف فرع جديد | add a branch | new location | فتحنا فرع جديد | open a new branch | create branch | put our new shop on the site | ازاي اضيف فرع جديد | add a new branch | add location to website | open a new branch on the site | هنفتح فرع في طنطا ازاي احطه في الموقع | we opened a new shop location how do i show it on the site | كيف أضيف فرعًا؟ | put our new branch on the website | عايز احط فرع جديد على الموقع | add branch | عندنا فرع جديد في دمياط | register a new branch",
    text: t("الاسم بالإنجليزية ورابط خرائط جوجل هما الأساس؛ العنوان والهاتف والمواعيد اختيارية.", "The English name and a Google Maps link are the essentials; address, phone and hours are optional."),
    steps: [
      fill("/admin/branches", "#name", "اكتب اسم الفرع بالإنجليزية وبجانبه العربية.", "Type the branch's name in English, with Arabic beside it."),
      fill("/admin/branches", "#mapUrl", "الصق رابط الفرع من خرائط جوجل.", "Paste the branch's Google Maps link."),
      go("/admin/branches", 'main form button[type="submit"]', "اضغط «Add branch».", "Press Add branch."),
    ],
    see: ["l:edit-branch", "live:branches"],
  },
  {
    key: "l:edit-branch", kind: "lesson", page: "/admin/branches", needs: ["branches.manage"], popular: 30,
    title: t("تعديل بيانات فرع أو حذفه", "Edit or delete a branch"),
    ask: "رقم تليفون الفرع اتغير | branch moved to a new address | رقم الفرع اتغير | branch moved | phone number of the branch changed | اعدل رقم الفرع | change branch phone | edit branch address | update opening hours | اغير مواعيد الفرع | عدل عنوان الفرع | delete a branch | احذف فرع | branch map link wrong | تليفون الفرع غلط | ازاي اغير رقم تليفون الفرع | change branch address | امسح فرع | edit branch opening hours | مواعيد الفرع اتغيرت | update the map link | رقم الفرع غلط ازاي اعدله | the opening hours of our branch are wrong | ازاي اعدل عنوان الفرع | change phone number of a branch | الفرع نقل مكانه | عايز اغير مواعيد الفرع | edit branch phone",
    text: t("القلم للتعديل والسلة للحذف. حذف فرع لا يؤثر في أي طلب.", "The pencil edits and the bin deletes. Deleting a branch does not affect any order."),
    steps: [
      go("/admin/branches", 'main button[aria-label^="Edit "]', "اضغط رمز القلم بجانب الفرع.", "Press the pencil beside the branch."),
      fill("/admin/branches", "text=Save branch", "عدّل ما تريد، ثم اضغط «Save branch».", "Change what you need, then press Save branch."),
    ],
    see: ["l:add-branch", "live:branches"],
  },
  {
    key: "l:delivery-fee", kind: "lesson", page: "/admin/settings", needs: ["settings.manage"], popular: 65,
    title: t("تغيير رسوم التوصيل", "Change delivery fees"),
    ask: "add shipping price for a governorate | اغلي الشحن | ارخص التوصيل | set shipping for a city | اخلي التوصيل بسعر | set delivery to | اغير سعر التوصيل | رسوم الشحن | change delivery fee | set shipping cost | delivery price per governorate | رسوم توصيل محافظة | add a governorate | اضيف محافظة للتوصيل | update shipping fees | make delivery free | توصيل مجاني | مصاريف الشحن لكل محافظة | ازاي اغير سعر التوصيل | change shipping cost | عايز التوصيل يبقى مجاني | set delivery price for alexandria | free delivery how | مصاريف الشحن ازاي اعدلها | التوصيل غلي عليا عايزة ازود المصاريف | how do i change the delivery price for giza | عايزة اعمل الشحن ببلاش | كيف أغير رسوم التوصيل؟ | اخلي توصيل القاهرة 50 جنيه | make shipping free | ازاي احدد سعر الشحن لكل محافظة | set shipping fees | عايز ازود سعر التوصيل للجيزة | delivery is too cheap how do i raise it",
    text: t("لكل محافظة رسومها، ومن ليس لها رسوم تأخذ «Default fee». اكتب 0 لتوصيل مجاني. والاستلام من الفرع مجاني دائمًا.", "Each governorate has its own fee; any without one uses the Default fee. Type 0 for free delivery. Pickup is always free."),
    steps: [
      fill("/admin/settings", "#deliveryFee", "هذه الرسوم الأساسية، وتُستخدم لأي محافظة ليس لها رسوم.", "This is the default fee, used for any governorate without its own."),
      fill("/admin/settings", 'input[aria-label="Governorate 1 fee"] || text=Add governorate', "عدّل رسوم كل محافظة من هنا، أو أضف محافظة بـ «Add governorate».", "Change each governorate's fee here, or add one with Add governorate."),
      go("/admin/settings", "text=Save settings", "اضغط «Save settings».", "Press Save settings."),
    ],
    see: ["live:delivery", "p:settings"],
  },
  {
    key: "l:instapay", kind: "lesson", page: "/admin/settings", needs: ["settings.manage"], popular: 50,
    title: t("ضبط إنستاباي وطرق الدفع", "Set up InstaPay and payment methods"),
    ask: "turn off instapay | اوقف انستاباي | turn on instapay | اقفل طريقة دفع | اغير رقم انستاباي | change instapay number | turn off cash on delivery | اوقف الدفع عند الاستلام | enable instapay | payment methods settings | طرق الدفع | add a payment method | اقفل الكاش | disable a payment method | visa payment | الدفع بالفيزا | credit card | ازاي اوقف الدفع عند الاستلام | change the instapay number | تغيير رقم انستاباي | عايز اضيف الدفع بالفيزا | can we accept credit cards | غيرت رقم انستاباي بتاعي احطه فين | stop accepting cash | كيف أغير رقم إنستاباي؟ | how do i switch off instapay | اضيف طريقة دفع جديدة | ازاي اشغل انستاباي | how to change instapay details",
    text: t("المتاح طريقتان: الدفع عند الاستلام وإنستاباي. تشغيل إنستاباي يحتاج إلى رقم. لا تغلق الاثنتين معًا، وإلا توقّف الطلب من الموقع. الدفع بالبطاقة غير متاح حاليًا.", "Two methods are available: cash on delivery and InstaPay. InstaPay needs a number before it can be on. Do not turn both off, or customers cannot order. Card payment is not available yet."),
    steps: [
      fill("/admin/settings", 'input[name="instapayEnabled"]', "شغّل أو أوقف كل طريقة من هنا.", "Turn each method on or off here."),
      fill("/admin/settings", "#instapayNumber", "اكتب رقم إنستاباي واسم صاحب الحساب كما سيراهما العميل.", "Type the InstaPay number and account name as customers will see them."),
      go("/admin/settings", "text=Save settings", "اضغط «Save settings».", "Press Save settings."),
    ],
    see: ["live:payment-methods", "l:review-payment"],
  },
  {
    key: "l:order-alerts", kind: "lesson", page: "/admin/account", needs: ["orders.view"], popular: 60,
    title: t("إشعار على الهاتف مع كل طلب جديد", "Phone notification for every new order"),
    ask: "ازاي يجيلي اشعار على الموبايل لما حد يطلب | اشعارات الموبايل | ازاي اعمل الموقع ابلكيشن على الموبايل | install on home screen | get a notification on my phone for new orders | get notified of new orders | ازاي اعرف ان فيه طلب جديد | تفعيل الاشعارات | turn on notifications | enable order alerts | شغل الاشعارات | عايز اشعارات الاوردرات على التليفون | push notifications | ازاي احط الموقع على الهوم سكرين | add the site to my home screen | install the app | تنزيل الموقع كتطبيق | هل فيه ابلكيشن | is there a mobile app | اضافة الموقع للشاشة الرئيسية | ايقاف الاشعارات | turn off notifications | stop order alerts on my phone | عايز الموبايل يرن لما ييجي اوردر | كيف أفعّل إشعارات الطلبات على هاتفي",
    text: t(
      "يصلك إشعار على هاتفك أو جهازك مع كل طلب جديد، حتى والموقع مغلق. كل جهاز يُفعَّل وحده، ويتوقف إذا سجّلت الخروج منه.\nعلى الآيفون أضف الموقع إلى الشاشة الرئيسية أولًا: من Safari اضغط «مشاركة» ثم «إضافة إلى الشاشة الرئيسية»، وافتحه من أيقونته.",
      "Your phone or computer gets a notification for every new order, even when the site is closed. Turn it on separately on each device; it stops if you log out there.\nOn iPhone, add the site to your home screen first: in Safari tap Share, then Add to Home Screen, and open it from its icon.",
    ),
    steps: [
      fill("/admin/account", "#order-alerts", "من هنا تفعّل الإشعارات على هذا الجهاز، وترسل إشعارًا تجريبيًا، وتوقفها.", "Turn alerts on for this device here, send a test, or turn them off."),
    ],
    see: ["x:no-push", "l:notification-email"],
  },
  {
    key: "l:notification-email", kind: "lesson", page: "/admin/settings", needs: ["settings.manage"], popular: 35,
    title: t("تغيير بريد إشعارات الطلبات", "Change where order alerts go"),
    ask: "the email that receives orders | ايميل الاشعارات | notification email | where do new order alerts go | رسايل الطلبات بتوصل فين | change alert email | who receives contact messages | رسايل اتصل بنا بتروح فين | ازاي اغير الايميل اللي بييجي عليه الطلبات | change email for order notifications | عايز الاشعارات تروح لايميل تاني | who receives new order emails | عايزة ايميل الطلبات يروح لجوزي | send order alerts to another email address | كيف أغير بريد الإشعارات؟ | change the admin alert email | ازاي اغير ايميل الاشعارات | change notifications email",
    text: t("هذا البريد يستقبل تنبيه كل طلب جديد ورسائل «تواصل معنا».", "This address receives an alert for every new order, and messages from the contact form."),
    steps: [
      fill("/admin/settings", "#notificationEmail", "اكتب البريد الذي يستقبل التنبيهات.", "Type the address that should receive alerts."),
      go("/admin/settings", "text=Save settings", "اضغط «Save settings».", "Press Save settings."),
    ],
    see: ["p:settings"],
  },
  {
    key: "l:site-name", kind: "lesson", page: "/admin/settings", needs: ["settings.manage"],
    title: t("تغيير اسم الموقع أو العملة", "Change the site name or currency"),
    ask: "اغير اسم الموقع | change the site name | website title | عملة الموقع | change currency | rename the website | ازاي اغير اسم الموقع | change website name | change currency to dollars | تغيير العملة",
    text: t("العملة رمز من 3 حروف مثل EGP، وتُطبَّق على المنتجات الجديدة.", "The currency is a 3-letter code such as EGP, and applies to new products."),
    steps: [
      fill("/admin/settings", "#siteNameEn", "عدّل الاسم بالإنجليزية والعربية.", "Change the name in English and Arabic."),
      go("/admin/settings", "text=Save settings", "اضغط «Save settings».", "Press Save settings."),
    ],
  },
  {
    key: "l:guest-checkout", kind: "lesson", page: "/admin/settings", needs: ["settings.manage"],
    title: t("السماح بالشراء بدون حساب أو منعه", "Allow or stop guest checkout"),
    ask: "العميل لازم يسجل قبل ما يطلب | order without account allowed | الشراء من غير تسجيل | guest checkout | force customers to sign in | order without an account | امنع الشراء بدون حساب | require login before ordering | ازاي اخلي العميل لازم يسجل قبل ما يشتري | disable guest checkout | السماح بالشراء بدون تسجيل | require login to order",
    text: t("إذا أوقفته فعلى العميل تسجيل الدخول قبل إتمام الطلب.", "When it is off, customers must sign in before they can order."),
    steps: [
      fill("/admin/settings", 'input[name="guestCheckoutEnabled"]', "ضع العلامة للسماح، أو أزلها للمنع.", "Tick it to allow, or untick it to require an account."),
      go("/admin/settings", "text=Save settings", "اضغط «Save settings».", "Press Save settings."),
    ],
    see: ["f:guest"],
  },
];

const FACTS: Entry[] = [
  {
    key: "f:order-statuses", kind: "fact", page: "/admin/orders", needs: ["orders.view"], popular: 55,
    title: t("معنى حالات الطلب", "What the order statuses mean"),
    ask: "difference between confirmed and completed | what does completed mean | يعني ايه preparing | what does confirmed mean | حالات الطلب يعني ايه | معنى pending | what does pending mean | order statuses explained | الفرق بين confirmed و preparing | difference between statuses | مراحل الطلب | order stages | order lifecycle | what does ready for pickup mean | what does out for delivery mean | معنى كل حالة من حالات الطلب | explain order statuses | الفرق بين confirmed و completed | ايه مراحل الطلب | ايه الفرق بين pending و confirmed | what do the statuses of an order mean | ماذا تعني حالة قيد التحضير؟ | what's the meaning of ready for pickup | شرح حالات الطلبات",
    text: t(
      "الطلب يمر عادة بهذه المراحل:\n- «Pending»: وصل ولم يؤكَّد بعد.\n- «Confirmed»: تأكد، ويحدث تلقائيًا عند قبول تحويل إنستاباي.\n- «Preparing»: يجري تجهيزه.\n- «Out for delivery» للتوصيل، أو «Ready for pickup» للاستلام من الفرع.\n- «Completed»: وصل للعميل، ويُحسب في الإيراد.\n- «Cancelled»: ملغي.",
      "An order usually goes through these stages:\n- Pending: received, not confirmed yet.\n- Confirmed: accepted; happens automatically when an InstaPay payment is approved.\n- Preparing: being made ready.\n- Out for delivery, or Ready for pickup from the branch.\n- Completed: the customer has it, and it counts as revenue.\n- Cancelled.",
    ),
    see: ["l:order-status", "f:revenue"],
  },
  {
    key: "f:revenue", kind: "fact", page: "/admin", needs: ["dashboard.view"], popular: 40,
    title: t("كيف يُحسب الإيراد؟", "How is revenue calculated?"),
    ask: "الايراد بيتحسب ازاي | how is revenue calculated | why is revenue zero | الايراد صفر ليه | what counts as revenue | completed revenue meaning | المبيعات مش ظاهرة | sales not showing in the chart | هل ده صافي الربح | is this net profit | why is my revenue so low | هل الايراد فيه التوصيل | ليه الايراد صفر | is revenue the same as profit | ليه رقم الايراد مش مظبوط | does revenue include cancelled orders | كيف يُحسب الإيراد؟ | ليه الايراد اقل من اللي بعته | الايراد ده جاي منين | how do you calculate revenue",
    text: t(
      "الإيراد مجموع الطلبات التي حالتها «Completed» فقط، ويشمل رسوم التوصيل بعد الخصم. إذا كان الرقم أقل مما تتوقع فالأغلب أن طلبات سُلِّمت ولم تُحوَّل إلى «Completed».\nوهو ليس صافي ربح، لأن التكلفة غير مسجلة في النظام.",
      "Revenue is the total of orders marked Completed only, after discounts and including delivery fees. If it looks low, some delivered orders were probably not moved to Completed.\nIt is not net profit, as costs are not recorded in the system.",
    ),
    see: ["live:revenue", "l:order-status"],
  },
  {
    key: "f:stock-orders", kind: "fact", page: "/admin/store/products", needs: ["store.view", "orders.view"], popular: 25,
    title: t("متى ينقص المخزون؟", "When does stock go down?"),
    ask: "does the stock change when a customer orders | المخزون بينقص امتى | when does stock decrease | does cancelling return the stock | لما الغي طلب المخزون بيرجع | is stock automatic | المخزون بيتخصم لوحده | what happens when stock is zero | المنتج لما يخلص ايه اللي يحصل | هل المخزون بينقص لوحده | does stock go down automatically | لو لغيت طلب المخزون بيرجع | what happens when a product runs out | المخزون بيقل امتى | لما حد يشتري الكمية بتنقص لوحدها ولا لازم انقصها انا | if i cancel an order do the items go back to stock | هل ينقص المخزون تلقائيًا؟ | does the quantity decrease by itself after a sale | المخزون بيرجع لما الغي الطلب ولا لا | is stock updated automatically | هل الكمية بتقل مع كل طلب | who reduces the stock after an order",
    text: t(
      "ينقص تلقائيًا لحظة إرسال العميل للطلب، ولا يمكن طلب كمية أكبر من المتاح. وإلغاء الطلب يعيد الكمية تلقائيًا. وعند الصفر يبقى المنتج ظاهرًا لكن لا يمكن شراؤه.",
      "It goes down automatically the moment a customer places an order, and nobody can order more than is available. Cancelling the order puts it back automatically. At zero the product still shows, but cannot be bought.",
    ),
    see: ["l:edit-stock", "live:low-stock"],
  },
  {
    key: "f:approve-effect", kind: "fact", page: "/admin/payments", needs: ["payments.view"], popular: 25,
    title: t("ماذا يحدث عند قبول الدفع أو رفضه؟", "What happens when I approve or reject a payment?"),
    ask: "لما اوافق على الدفع ايه اللي يحصل | what happens when i approve a payment | what happens if i reject | does the customer get an email when payment is approved | بعد رفض التحويل | undo an approval | ارجع في الموافقة | ايه اللي بيحصل لما اقبل الدفع | what happens after i approve payment | لو رفضت التحويل ايه اللي يحصل | will the customer be notified if i reject | ينفع ارجع في قرار القبول | العميل هيعرف اني قبلت الدفع | what if i reject the payment | ماذا يحدث بعد الموافقة على الدفع؟ | what happens to the order when i approve the payment | لما ارفض تحويل العميل بيحصل ايه | does the customer know when i approve his payment",
    text: t(
      "- القبول: يتحول الطلب من «Pending» إلى «Confirmed» تلقائيًا، ويصل للعميل بريد بالتأكيد.\n- الرفض: يصل للعميل بريد يطلب منه التواصل معكم، ويبقى الطلب على حالته لتقرر ما يلزم.\nلا يمكن التراجع عن القرار من هذه الصفحة، فراجع المبلغ جيدًا قبله.",
      "- Approve: the order moves from Pending to Confirmed by itself, and the customer gets a confirmation email.\n- Reject: the customer gets an email asking them to contact you, and the order keeps its status for you to decide.\nThe decision cannot be undone from this page, so check the amount first.",
    ),
    see: ["l:review-payment", "l:cancel-order"],
  },
  {
    key: "f:menu-vs-store", kind: "fact", needs: ["menu.view", "store.view"], popular: 35,
    title: t("الفرق بين المنيو والمتجر", "Menu or Store: what is the difference?"),
    ask: "الناس مش بتعرف تطلب من المنيو | order from the menu | الفرق بين المنيو والمتجر | difference between menu and store | why can't customers order from the menu | ليه العميل مش عارف يطلب من المنيو | menu items vs products | الصنف ولا المنتج | ايه الفرق بين المنيو والمتجر | المنتج ده احطه في المنيو ولا المتجر | menu vs shop | هل العميل يقدر يطلب من المنيو | امتى احط الحاجة في المنيو وامتى في المتجر | why are there two places menu and store | ما الفرق بين المنيو والمتجر؟ | is the menu the same as the store | احط القهوة في المنيو ولا المتجر | whats the difference between the store and the menu",
    text: t(
      "- «المنيو»: مشروبات ومأكولات الفرع، للعرض فقط ولا تُطلب من الموقع.\n- «المتجر»: منتجات تُشترى من الموقع وتُوصَّل، مثل البن، ولها مخزون وخصومات.\nما تريد بيعه أونلاين أضفه إلى المتجر.",
      "- Menu: drinks and food served in the branch, for display only; they cannot be ordered online.\n- Store: products bought on the website and delivered, such as coffee beans, with stock and discounts.\nWhatever you want to sell online goes in Store.",
    ),
    see: ["l:add-product", "l:add-item"],
  },
  {
    key: "f:roles", kind: "fact", page: "/admin/users", popular: 35,
    title: t("ماذا يستطيع كل دور؟", "What can each role do?"),
    ask: "what is a manager allowed to do | المدير يقدر يعمل ايه | what can staff do | الموظف يقدر يعمل ايه | صلاحيات المدير | difference between admin and manager | الفرق بين الادمن والمانجر | what can a manager do | difference between admin and staff | صلاحيات كل دور | what does the staff role allow | roles explained | المدير يقدر يعمل ايه | staff permissions | which role should i choose | ايه صلاحيات الستاف | what's the difference between admin and super admin | الموظف العادي يقدر يعمل ايه | ايه الفرق بين staff و manager | what is each role allowed to do | ما صلاحيات كل دور؟ | what can staff role do | المانجر يقدر يعمل ايه | explain the roles | ايه اللي الموظف مسموحله بيه",
    text: t(
      "- «Super Admin»: كل شيء، وحسابه ثابت.\n- «Admin»: كل شيء عدا إدارة الأدوار.\n- «Manager»: المنيو والمتجر والخصومات والطلبات والمدفوعات والمحتوى، ويرى العملاء والفروع والسجل، دون المستخدمين والإعدادات.\n- «Staff»: الطلبات والمدفوعات، ويرى العملاء.\n- «Customer»: لا يدخل لوحة التحكم.",
      "- Super Admin: everything; the account is fixed.\n- Admin: everything except managing roles.\n- Manager: menu, store, discounts, orders, payments and content; can view customers, branches and the log, but not users or settings.\n- Staff: orders and payments, and can view customers.\n- Customer: no dashboard access.",
    ),
    see: ["l:add-staff", "l:user-permissions", "l:add-role"],
  },
  {
    key: "f:view-manage", kind: "fact", page: "/admin/roles", needs: ["users.view", "roles.manage"],
    title: t("الفرق بين صلاحيتي view وmanage", "view, manage and review: what do they mean?"),
    ask: "الفرق بين view و manage | what does manage permission mean | view permission meaning | يعني ايه review في الصلاحيات | permission types explained | يعني ايه view و manage | difference between view and manage | what does review permission mean | الفرق بين صلاحية المشاهدة والادارة",
    text: t(
      "- «view»: يفتح الصفحة ويقرأ فقط.\n- «manage»: يضيف ويعدل ويحذف، ويحتاج معها إلى «view» ليفتح الصفحة.\n- «review» في المدفوعات: يقبل التحويلات ويرفضها.",
      "- view: open the page and read only.\n- manage: add, edit and delete. It needs view as well, to open the page.\n- review, under payments: approve or reject transfers.",
    ),
    see: ["l:user-permissions", "l:add-role"],
  },
  {
    key: "f:guest", kind: "fact", page: "/admin/customers", needs: ["customers.view", "orders.view"],
    title: t("طلبات من غير حساب", "Orders without an account"),
    ask: "يعني ايه guest | what is a guest order | عميل طلب ومش في العملاء | customer ordered but not in the customers list | guest checkout customer | طلب بدون حساب | يعني ايه guest checkout في الطلب | عميل اشترى من غير حساب بياناته فين | why is the customer shown as guest",
    text: t(
      "من يشتري بدون تسجيل يظهر في طلبه بعبارة «Guest checkout». إذا كتب بريدًا جديدًا يُنشأ له حساب تلقائيًا ويظهر في «العملاء». وإن لم يكتب بريدًا، أو كان البريد لحساب مسجل من قبل، فبياناته في الطلب نفسه فقط.",
      "Someone who buys without signing in shows as Guest checkout on the order. If they typed a new email, an account is created for them and they appear in Customers. With no email, or one that already belongs to an account, their details are only on the order itself.",
    ),
    see: ["l:guest-checkout", "p:customers"],
  },
  {
    key: "f:slug", kind: "fact", needs: ["menu.view", "store.view"],
    title: t("ما هو Slug؟", "What is a slug?"),
    ask: "يعني ايه slug | what is a slug | خانة slug اكتب فيها ايه | what do i write in slug | slug error | slug already exists | خانة السلج اكتب فيها ايه | do i need to fill the slug | ما معنى slug؟",
    text: t(
      "الاسم الذي يظهر في رابط الصفحة. حروف إنجليزية صغيرة وأرقام وشرطات فقط بلا مسافات، مثل turkish-coffee، ولا يتكرر. في الأصناف والمنتجات اتركه فارغًا ليُكتب تلقائيًا، أما في الأقسام فهو مطلوب.",
      "The name shown in a page's link. Lowercase English letters, numbers and hyphens only, with no spaces, such as turkish-coffee, and it cannot repeat. Leave it empty for items and products and it is written for you; categories need one.",
    ),
  },
  {
    key: "f:mobile-image", kind: "fact", needs: ["content.view", "menu.view", "store.view"],
    title: t("صورة الموبايل وصورة الكمبيوتر", "Desktop and mobile pictures"),
    ask: "صورة الموبايل والكمبيوتر | desktop and mobile image | separate image for phones | مقاس الصورة | what size should the banner be | image dimensions | الصورة مقصوصة على الموبايل | banner cut off on mobile | image looks cropped on phone | ليه فيه صورة للموبايل وصورة للكمبيوتر | do i need a mobile image",
    text: t(
      "الصور الكبيرة لها نسختان: عريضة للكمبيوتر، وأخرى اختيارية للموبايل. إذا كانت الصورة تُقص على الموبايل فارفع نسخة خاصة به. وإن تركتها فارغة تُستخدم صورة الكمبيوتر في الحالتين.",
      "Large top pictures have two versions: a wide one for computers and an optional one for phones. If yours is cut off on phones, upload a mobile version. Leave it empty and the desktop picture is used for both.",
    ),
    see: ["l:add-slide", "l:store-hero", "l:menu-hero"],
  },
  {
    key: "f:arabic", kind: "fact", needs: ["menu.view", "store.view", "content.view"], popular: 20,
    title: t("اللغتان العربية والإنجليزية", "Arabic and English"),
    ask: "ترجمة الموقع للعربي | arabic name not showing | الاسم بيظهر انجليزي في النسخة العربي | translate products to arabic | change dashboard language | اغير لغة اللوحة | switch to arabic | english arabic fields | الموقع بلغتين | ازاي احول اللوحة عربي | switch dashboard to arabic | لو سبت الاسم العربي فاضي | do i have to write arabic names | غير اللغة",
    text: t(
      "كل اسم ووصف له خانة إنجليزية وأخرى عربية. إذا تركت العربية فارغة يظهر الاسم الإنجليزي للزائر العربي. ولتغيير لغة القوائم استخدم EN / AR أعلى الصفحة.",
      "Every name and description has an English box and an Arabic one. If the Arabic is empty, Arabic visitors see the English. To change the menus' language, use EN / AR at the top.",
    ),
  },
  {
    key: "f:tax", kind: "fact", page: "/admin/settings", needs: ["settings.manage"],
    title: t("الضريبة", "Tax"),
    ask: "الضريبة على الطلبات | apply tax | add vat to orders | ضريبة القيمة المضافة | tax setting not working | هل فيه ضريبة | how do i add tax | vat settings | الضريبة المضافة",
    text: t("خيار الضريبة موجود في الإعدادات لكنه لا يؤثر في حساب الطلبات حاليًا. إن احتجت إلى تطبيقها فتواصل مع Digitiva.", "The tax option is in Settings but does not change order totals yet. If you need it applied, contact Digitiva."),
  },
  {
    key: "f:not-available", kind: "fact",
    title: t("مزايا غير متاحة حاليًا", "Not available yet"),
    ask: "اطبع فاتورة | print an invoice | export orders to excel | تصدير الطلبات | download report | download customers list | طباعة الطلب | تقرير اكسل | send email to all customers | loyalty points | نقاط الولاء | change website colors | اغير لوجو الموقع | change the logo | product reviews | ازاي اطبع فاتورة | تصدير الطلبات اكسل | print invoice | عايز تقرير pdf | download a report | send sms to customers | عايزة اطلع الطلبات في ملف اكسل | can i print the order receipt | هل ممكن ابعت رسالة للعملاء كلهم | هل يمكن تصدير البيانات؟ | how do i print a receipt | export customers list | عايز احمل الطلبات اكسل | print an order | ينفع اطلع تقرير اكسل بالمبيعات | download orders",
    text: t(
      "هذا غير متاح في لوحة التحكم حاليًا. يمكنك طباعة أي صفحة من المتصفح بـ Ctrl+P، وأن تسألني عن الأرقام مباشرة. ولإضافة ميزة جديدة تواصل مع Digitiva.",
      "That is not in the dashboard yet. You can print any page from the browser with Ctrl+P, and ask me for figures directly. To have a feature added, contact Digitiva.",
    ),
    see: ["live:summary", "live:revenue"],
  },
  {
    key: "f:logout", kind: "fact", popular: 5,
    title: t("تسجيل الخروج", "Sign out"),
    ask: "تسجيل الخروج | log out | sign out | اخرج من الحساب | how do i logout | ازاي اخرج من الحساب | تسجيل خروج | sign me out | where is the logout button | عايزة اعمل خروج من الاكونت | how do i sign out | كيف أسجل الخروج؟ | exit my account | ازاي اسجل خروج | how to log out",
    text: t("اضغط رمز الخروج في أقصى أعلى الصفحة، بجانب اسمك.", "Press the exit icon at the far end of the top bar, beside your name."),
  },
  {
    key: "f:view-site", kind: "fact",
    title: t("مشاهدة الموقع كما يراه العميل", "See the website as customers do"),
    ask: "اشوف الموقع | view the live website | open the site | how does the customer see it | preview changes | التعديل بيظهر امتى على الموقع | when do changes appear | معاينة | ازاي اشوف الموقع نفسه | view the website | افتح الموقع زي العميل | how do i see the site as a customer | عايزة اشوف شكل الموقع عند العميل | preview my website | كيف أرى الموقع كزائر؟ | show me the live site | عايز افتح الموقع | open the website",
    text: t("افتح الموقع في تبويب جديد دون /admin في الرابط. أغلب التعديلات تظهر خلال دقيقة؛ إن لم تظهر فحدّث الصفحة بـ Ctrl+F5.", "Open the site in a new tab, without /admin in the address. Most changes appear within a minute; if not, refresh with Ctrl+F5."),
  },
  {
    key: "f:password-forgot", kind: "fact",
    title: t("نسيت كلمة مرورك؟", "Forgot your own password?"),
    ask: "نسيت الباسورد بتاعي | نسيت كلمة السر بتاعتي | i forgot my password | مش فاكر الباسورد | lost my password | recover my password | نسيت الباسورد | مش فاكر كلمة السر بتاعتي | can't remember my password | نسيت كلمة المرور | forgot password",
    text: t("من صفحة الدخول اضغط «نسيت كلمة المرور» ليصلك رابط على بريدك. ويمكن لمسؤول المستخدمين أيضًا وضع كلمة جديدة لك.", "On the sign-in page press Forgot password to get a link by email. Whoever manages users can also set a new one for you."),
    see: ["l:change-password", "l:reset-staff-password"],
  },
];

const FIXES: Entry[] = [
  {
    key: "x:upload", kind: "fix", page: "/admin/media", needs: ["media.view"], popular: 40,
    title: t("الصورة لا تُرفع", "A picture won't upload"),
    ask: "pictures do not upload | خطأ في الصورة | الصور مش بتترفع | الصورة مش بترفع | image won't upload | upload failed | رفع الصور مش شغال | can't upload pictures | stale request | خطأ في رفع الصورة | photo upload error | مش عارف ارفع صورة | الصورة مش راضية تترفع | upload keeps failing | why can't i upload images | بيقولي stale request | photo not uploading | كل ما ارفع صورة تجيلي رسالة حمرا | the picture won't go up | لماذا لا تُرفع الصور؟ | image upload error | cant upload image | الصور مش بتترفع خالص | why is my picture not uploading",
    text: t(
      "جرّب بالترتيب:\n- تأكد أن الملف JPG أو PNG أو WebP أو GIF.\n- اقرأ الرسالة الحمراء، فهي تذكر السبب.\n- إذا كانت «Stale request» فساعة الجهاز الذي يعمل عليه الموقع غير مضبوطة.\n- تأكد من الإنترنت، وأوقف مانع الإعلانات، ثم أعد المحاولة.",
      "Try these in order:\n- Make sure the file is JPG, PNG, WebP or GIF.\n- Read the red message; it states the reason.\n- If it says Stale request, the clock of the computer running the site is wrong.\n- Check the internet, turn off any ad blocker, and try again.",
    ),
    see: ["l:upload-image"],
  },
  {
    key: "x:delete-image", kind: "fix", page: "/admin/media", needs: ["media.manage"],
    title: t("الصورة لا تُحذف", "A picture can't be deleted"),
    ask: "مش عارف احذف صورة | can't delete an image | image still in use | الصورة مستخدمة | delete a photo from the library | احذف صورة من المكتبة | مش عارف امسح صورة | why can't i delete this image | الصورة مش بتتمسح | it says the image is in use",
    text: t("الصورة المستخدمة في منتج أو صنف أو قسم أو بانر لا تُحذف حتى لا تختفي من الموقع. الرسالة تذكر مكان استخدامها: غيّرها هناك أولًا ثم احذفها.", "A picture used by a product, item, category or banner cannot be deleted, so it does not vanish from the site. The message says where it is used: replace it there first, then delete it."),
    see: ["p:media"],
  },
  {
    key: "x:product-missing", kind: "fix", page: "/admin/store/products", needs: ["store.view"], popular: 45,
    title: t("المنتج لا يظهر في الموقع", "A product is not showing on the website"),
    ask: "ضفت منتج ومش بيظهر | added a product but it is not visible on the website | المنتج مش ظاهر في الموقع | product not showing | my product doesn't appear | item missing from the menu | الصنف مش باين | where did my product go | ضفت منتج ومش لاقيه | category not visible | القسم مش ظاهر | why is my product hidden | المنتج مش باين في الموقع | my product isn't showing up | ضفت منتج ومش ظاهر | why is the item not on the website | العملاء مش شايفين المنتج | نزلت منتج من ساعة ومش لاقياه في الموقع | i added a product but customers can't see it | لماذا لا يظهر المنتج في الموقع؟ | product disappeared from the site | المنتج الجديد مش ظاهر | product not showing on site | ليه المنتج مش موجود في الموقع | my new product is not on the website",
    text: t(
      "تحقق من:\n- علامة «Active» في المنتج نفسه.\n- علامة «Active» في قسمه، فإخفاء القسم يخفي كل ما فيه.\n- انتظر دقيقة ثم حدّث الصفحة.\nوللظهور في «الأكثر مبيعًا» يلزم أيضًا علامة «Best seller».",
      "Check:\n- Active is ticked on the product itself.\n- Active is ticked on its category; hiding a category hides everything in it.\n- Wait a minute, then refresh the page.\nTo appear under Best Sellers it also needs the Best seller tick.",
    ),
    see: ["l:hide-product", "l:best-seller", "live:hidden"],
  },
  {
    key: "x:cant-buy", kind: "fix", needs: ["store.view", "orders.view"], popular: 35,
    title: t("العميل لا يستطيع إتمام الطلب", "Customers can't place an order"),
    ask: "customers can't buy | customers unable to checkout | العميل مش قادر يشتري | العميل مش عارف يطلب | customer can't order | checkout not working | الدفع مش شغال | can't add to cart | المنتج مش بيتضاف للسلة | order won't go through | no payment method available | العميل بيقول مش عارف يكمل الطلب | العميل مش عارف يشتري | customer can't check out | الطلب مش بيكمل عند العميل | checkout is broken | زبون بيقول الموقع مش بيقبل الطلب | في عميلة بتقول مش عارفة تطلب | people say they cannot complete the order | لماذا لا يستطيع العميل إتمام الطلب؟ | a customer says checkout fails | الناس مش عارفة تطلب من الموقع | customers cannot order",
    text: t(
      "الأسباب المعتادة:\n- مخزون المنتج 0 أو أقل من الكمية المطلوبة.\n- المنتج مخفي.\n- طريقتا الدفع متوقفتان، أو إنستاباي بلا رقم.\n- الشراء بدون حساب متوقف والعميل لم يسجل الدخول.\n- في إنستاباي لم تُرفع صورة التحويل.",
      "The usual reasons:\n- The product has 0 in stock, or less than they want.\n- The product is hidden.\n- Both payment methods are off, or InstaPay has no number.\n- Guest checkout is off and they are not signed in.\n- For InstaPay, the transfer screenshot was not uploaded.",
    ),
    see: ["live:low-stock", "live:payment-methods", "l:edit-stock"],
  },
  {
    key: "x:discount", kind: "fix", page: "/admin/discounts", needs: ["discounts.view"], popular: 40,
    title: t("الخصم أو الكود لا يعمل", "A discount or code isn't working"),
    ask: "الكود غلط عند العميل | customer says code is invalid | الخصم مش شغال | discount not working | coupon doesn't work | الكود مرفوض | code invalid | promo code not applied | الكوبون مش راضي | offer not showing on the product | العرض مش ظاهر | why is the discount not applied | الكود مش شغال | discount isn't applied | العميل بيقول الكود غلط | coupon not working | الخصم مش ظاهر على المنتج | عملت خصم ومش باين | promo code says invalid | لماذا لا يعمل كود الخصم؟ | the offer is not showing | discount code not working | عميلة بتقول الكود مش بيقبل | the coupon is rejected",
    text: t(
      "افتح الخصم وتحقق من:\n- «Active» مفعّل، والتاريخ الآن بين البداية والنهاية.\n- «Applies to» يشمل المنتج أو قسمه.\n- قيمة الطلب تبلغ «Min. order total».\n- لم يُستهلك حد الاستخدام الكلي أو حد العميل.\n- حروف الكود مكتوبة كما هي؛ والحروف الكبيرة والصغيرة سواء.",
      "Open the discount and check:\n- Active is ticked, and today is between its start and end.\n- Applies to covers the product or its category.\n- The order reaches the Min. order total.\n- The total or per-customer limit is not used up.\n- The code is spelled correctly; capitals do not matter.",
    ),
    see: ["live:discounts", "l:stop-discount"],
  },
  {
    key: "x:delete-category", kind: "fix", needs: ["menu.manage", "store.manage"],
    title: t("القسم لا يُحذف", "A category can't be deleted"),
    ask: "احذف قسم | delete a category | مش عارف امسح القسم | can't delete category | remove a menu category | remove a store category | move or delete this category's items | القسم مش بيتمسح | can't delete a category | ليه مش عارف احذف القسم | category delete error | عايزة امسح قسم ومش راضي | the category refuses to be deleted | لماذا لا يُحذف القسم؟ | cannot remove category | ليه القسم مش راضي يتمسح | why cant i delete a category",
    text: t("لا يُحذف قسم فيه أصناف أو منتجات. انقلها إلى قسم آخر بتغيير «Category» في كل منها، ثم احذف القسم بالسلة. وللإخفاء فقط أزل علامة «Active» بجانبه.", "A category that still holds items or products cannot be deleted. Move each to another by changing its Category, then press the bin. To only hide it, untick Active beside it."),
    see: ["l:menu-category-order"],
  },
  {
    key: "x:no-access", kind: "fix", popular: 25,
    title: t("صفحة أو زر لا يظهر لي", "I can't see a page or button"),
    ask: "i don't see the settings page | الصفحة مش ظاهرة عندي | مش لاقي الصفحة | page missing from my menu | access denied | you do not have permission | مش مسموح لي | ليه مش شايف الاعدادات | why can't i see settings | القائمة ناقصة | i can't open a page | no permission | مش شايف صفحة الاعدادات | i can't see the users page | الزرار مش ظاهر عندي | ليه مش بتفتح معايا الصفحة دي | مش لاقية صفحة الموظفين عندي | why can't i open the settings | لماذا لا أرى صفحة الإعدادات؟ | some pages are missing for me | مش لاقي صفحة الخصومات | why cant i see payments",
    text: t("ما تراه يعتمد على صلاحيات حسابك. اطلب من مسؤول المستخدمين إضافة الصلاحية التي تحتاجها، ثم انتظر دقيقة وحدّث الصفحة.", "What you see depends on your account's permissions. Ask whoever manages users to add the one you need, then wait a minute and refresh the page."),
    see: ["live:me", "f:roles"],
  },
  {
    key: "x:no-push", kind: "fix", page: "/admin/account", needs: ["orders.view"], popular: 30,
    title: t("إشعارات الهاتف لا تصل", "Phone notifications aren't arriving"),
    ask: "الاشعارات مش بتوصل | notifications not coming | الاشعارات مش بتيجي | no notification for new orders | order notifications not arriving | لا تصلني إشعارات الطلبات | notifications not working on my phone | مش بيجيلي اشعار على الموبايل | الاشعارات محظورة | notifications are blocked | الموبايل مش بينبهني بالطلبات | push notification not showing | اشعارات الاوردرات وقفت",
    text: t(
      "- افتح «حسابي» من نفس الجهاز، وتأكد أن الإشعارات مفعّلة، ثم اضغط «إرسال إشعار تجريبي».\n- إن ظهر أنها محظورة، فاسمح بها من إعدادات الهاتف أو المتصفح.\n- على الآيفون يجب فتح الموقع من أيقونته على الشاشة الرئيسية، لا من المتصفح.\n- تأكد أن وضع «عدم الإزعاج» أو توفير البطارية لا يمنعها.\n- إذا سجّلت الخروج فعليك تفعيلها من جديد.",
      "- Open My Account on that device, check that alerts are on, then press Send a test.\n- If it says they are blocked, allow them in the phone or browser settings.\n- On iPhone, open the site from its home screen icon, not from the browser.\n- Check that Do Not Disturb or battery saving isn't holding them back.\n- If you logged out, turn them on again.",
    ),
    see: ["l:order-alerts", "x:no-emails"],
  },
  {
    key: "x:no-emails", kind: "fix", page: "/admin/settings", needs: ["settings.manage"], popular: 20,
    title: t("رسائل الطلبات لا تصل إلى البريد", "Order alert emails aren't arriving"),
    ask: "مش بيوصلني ايميل بالطلبات | not receiving order emails | emails not sent | customer didn't get confirmation email | not getting order emails | بييجي طلبات ومش بييجي ايميل | i stopped receiving emails about new orders | no email when someone orders | ليه مش بيجيلي ايميلات | order emails are not coming | مفيش ايميلات بتوصلني عن الطلبات | i dont get emails for orders",
    text: t("- راجع «Notification email» في الإعدادات.\n- ابحث في مجلد الرسائل غير المرغوبة.\n- إن لم تصل أي رسالة إطلاقًا فخدمة البريد على الخادم تحتاج إلى ضبط؛ تواصل مع Digitiva.\nوالطلبات نفسها تظهر دائمًا في صفحة «الطلبات».", "- Check Notification email in Settings.\n- Look in the spam folder.\n- If no message arrives at all, the server's email service needs setting up; contact Digitiva.\nThe orders themselves always appear on the Orders page."),
    see: ["l:notification-email", "x:no-push", "l:order-alerts"],
  },
  {
    key: "x:staff-login", kind: "fix", needs: ["users.view"], popular: 20,
    title: t("موظف لا يستطيع الدخول", "A staff member can't sign in"),
    ask: "الموظف الجديد مش عارف يفتح حسابه | موظف مش عارف يدخل | staff can't log in | employee login problem | الموظف بيدخل ومش شايف اللوحة | user can't access the dashboard | invalid email or password for employee | الموظف مش عارف يدخل | موظف مش قادر يفتح لوحة التحكم | employee login not working | البنت الجديدة مش عارفة تدخل على الداشبورد | my employee cannot sign in | موظف جديد مش بيقدر يسجل دخول | staff member locked out | الموظف بيقول مش عارف يدخل الداشبورد | employee can't access the dashboard",
    text: t("من «المستخدمون والأدوار» تحقق أن:\n- حالته «active» وليست «suspended».\n- دوره ليس «customer».\n- البريد مكتوب صحيحًا.\nثم ضع له كلمة مرور جديدة من «Manage».", "In Users & Roles, check that:\n- The status is active, not suspended.\n- The role is not customer.\n- The email is spelled correctly.\nThen set a new password from Manage."),
    see: ["l:reset-staff-password", "l:user-role"],
  },
  {
    key: "x:page-error", kind: "fix",
    title: t("الصفحة لا تفتح أو تظهر رسالة خطأ", "A page won't open or shows an error"),
    ask: "الصفحة واقفة | الصفحة مش بتحمل | الصفحة مش بتفتح | something went wrong | page not loading | the site is slow | الموقع بطيء | couldn't reach the database | في خطأ في الصفحة | error on the screen | حصل خطأ | page shows an error | بيقول couldn't reach the database | the dashboard is not loading | الموقع واقع | طلعلي ايرور في الصفحة | something went wrong message on the page | الصفحة بتقول error | the page is broken | في مشكلة في الداشبورد | dashboard gives an error",
    text: t("حدّث الصفحة أولًا. إذا ظهرت «Couldn't reach the database» فالاتصال بقاعدة البيانات متقطع؛ انتظر دقيقة وحاول من جديد. وإن تكرر فأرسل صورة الشاشة إلى Digitiva.", "Refresh the page first. If it says Couldn't reach the database, the connection dropped; wait a minute and try again. If it keeps happening, send a screenshot to Digitiva."),
  },
  {
    key: "x:save-error", kind: "fix",
    title: t("النموذج لا يُحفظ", "A form won't save"),
    ask: "مش راضي يحفظ | form won't save | save button not working | الحفظ مش شغال | can't save changes | بضغط حفظ ومفيش حاجة بتحصل | validation error | التعديل مش بيتحفظ | مش راضي يحفظ المنتج | save button does nothing | مش بيحفظ التعديلات | form not saving | why won't it save | بدوس save ومش بيحصل حاجة | it won't let me save the product | لماذا لا يتم حفظ المنتج؟ | can't save my changes | changes are not saved | كل ما احفظ يطلعلي خطأ | the form won't save",
    text: t("ابحث عن رسالة حمراء تحت إحدى الخانات أو أعلى النموذج. أكثر الأسباب: الاسم الإنجليزي فارغ، أو السعر ناقص، أو «Slug» فيه مسافات أو حروف كبيرة أو مستخدم من قبل.", "Look for a red message under a box or at the top of the form. The usual causes: an empty English name, a missing price, or a slug with spaces or capitals, or one already used."),
    see: ["f:slug"],
  },
];

/** Answered from the database; what each one does is in live.ts under the same key. */
const LIVE: Entry[] = [
  { key: "live:summary", kind: "live", needs: ["dashboard.view"], popular: 90, title: t("ملخص العمل", "Business summary"), ask: "overview of the business | اخبار الشغل | ايه الاخبار | ملخص اليوم | الشغل عامل ايه النهارده | how is business today | how are we doing | give me a summary | daily report | تقرير النهارده | اخبار الشغل ايه | stats | احصائيات | what needs my attention | ايه المطلوب مني | how is business | اديني ملخص | give me an overview | how are we doing this week | ايه الاخبار في الشغل | ايه المطلوب مني دلوقتي | طمنيني على الشغل | what should i do today | الدنيا ماشية ازاي | كيف حال العمل اليوم؟ | quick summary please | ملخص الشهر ده | عاملين ايه النهارده | how is the shop doing | ملخص النهارده | قولي وضع الشغل النهاردة | sum up today for me" },
  { key: "live:orders-count", kind: "live", needs: ["orders.view"], popular: 80, title: t("عدد الطلبات", "Number of orders"), ask: "how many deliveries are preparing | جالنا طلبات | how many completed orders | كام طلب مكتمل | orders | كام طلب النهارده | عدد الطلبات | how many orders today | number of orders | order count | total orders | عندنا كام اوردر | did we get any orders | فيه طلبات جديدة | any new orders | how many cancelled orders | كام طلب ملغي | pending orders count | orders this week | طلبات الشهر | kam talab | عندنا كام طلب | how many orders did we get this week | كام اوردر امبارح | number of orders this month | كم عدد الطلبات | kam talab ennaharda | كام طلب لسه متأكدش | orders today | فيه كام طلب توصيل | جالنا كام اوردر النهاردة | did anyone order today | كام طلب اتلغى الشهر ده | how many orders are still pending | كم طلبًا وصل اليوم؟ | total number of orders so far | عدد الاوردرات الاسبوع اللي فات | any orders today | كام اوردر النهارده | how many orders yesterday | عندنا كام طلب ملغي | عملنا كام اوردر الشهر ده | orders received today" },
  { key: "live:orders-latest", kind: "live", needs: ["orders.view"], popular: 70, title: t("أحدث الطلبات", "Latest orders"), ask: "اخر الطلبات | latest orders | show me recent orders | اخر اوردر | last order | وريني الطلبات المعلقة | list pending orders | which orders are waiting | الطلبات اللي لسه ما اتأكدتش | show cancelled orders | newest order | orders to prepare | الطلبات الجديدة | هاتلي اخر الطلبات | show me the latest orders | اخر 3 طلبات | what's the most recent order | وريني الطلبات الجديدة | list the last 10 orders | مين اخر واحد طلب | show recent orders please | وريني اخر خمس طلبات | أرني أحدث الطلبات | اخر اوردر جالنا | وريني اخر الاوردرات | latest 5 orders | وريني اخر طلب | newest orders" },
  { key: "live:orders-split", kind: "live", needs: ["orders.view"], title: t("توصيل أم استلام؟", "Delivery or pickup?"), ask: "كام طلب توصيل | delivery vs pickup orders | how many pickup orders | طلبات الاستلام من الفرع | delivery orders count | كام طلب استلام | كام توصيل وكام استلام | delivery versus pickup orders | نسبة الاستلام من الفرع | how many are delivery and how many pickup | كم طلب توصيل وكم استلام؟ | do people prefer pickup or delivery" },
  { key: "live:orders-average", kind: "live", needs: ["orders.view"], title: t("متوسط قيمة الطلب", "Average order value"), ask: "متوسط قيمة الطلب | average order value | aov | average basket | متوسط الفاتورة | how much does a customer spend per order | biggest order | اكبر طلب | اكبر طلب جالنا | what is the biggest order | العميل بيطلب بكام في المتوسط | what does a customer spend per order on average | ما متوسط قيمة الطلب؟ | biggest order ever | متوسط الاوردر كام | average order" },
  { key: "live:revenue", kind: "live", needs: ["dashboard.view"], popular: 85, title: t("الإيراد", "Revenue"), ask: "الايراد كام | مبيعات النهارده | how much did we sell today | revenue this month | total sales | كسبنا كام | بعنا بكام | sales yesterday | income this week | دخل الشهر | how much money did we make | مبيعات الاسبوع | الفلوس كام | total earnings | بعنا بكام النهارده | total sales this month | revenue this year | دخل الشهر اللي فات | how much did we sell yesterday | el mabe3at kam | عملنا مبيعات قد ايه الاسبوع ده | what were our sales last month | كام جنيه دخلوا امبارح | total income so far | كم بلغت المبيعات هذا الشهر؟ | what did we earn this week | بعنا بكام الشهر ده | المبيعات كام النهارده | revenue last week | بعنا بكام امبارح | دخلنا كام الاسبوع اللي فات | how much money came in today" },
  { key: "live:payments-pending", kind: "live", needs: ["payments.view"], popular: 75, title: t("مدفوعات تنتظر المراجعة", "Payments awaiting review"), ask: "مدفوعات مستنية مراجعة | payments waiting for review | any payments to approve | كام تحويل لسه | pending payments | unreviewed transfers | فيه تحويلات جديدة | how many payments are pending | instapay payments to check | rejected payments | المدفوعات المرفوضة | فيه تحويلات محتاجة مراجعة | any payments waiting | مدفوعات معلقة | pending instapay transfers | كام تحويل لسه ماتراجعش | payments to review | في حد حول فلوس ولسه مراجعتش | are there instapay payments i need to check | التحويلات اللي مستنياني | هل توجد تحويلات تنتظر المراجعة؟ | transfers waiting for approval | في تحويلات جديدة | في مدفوعات محتاجة موافقة | عندي تحويلات لسه ماشفتهاش | unreviewed payments" },
  { key: "live:low-stock", kind: "live", needs: ["store.view"], popular: 80, title: t("المنتجات التي قلّ مخزونها", "Products running low"), ask: "what should i reorder | محتاج اشتري ايه للمخزون | anything running out | ايه اخبار المخزون | المنتجات اللي قربت تخلص | low stock products | what is out of stock | نواقص المتجر | products running low | ايه اللي خلص | what do i need to restock | sold out items | stock levels | مخزون المنتجات | which products are finished | حالة المخزون | inventory report | ايه المنتجات اللي قربت تخلص | what's running low | المخزون الناقص | which products are out of stock | فيه حاجة خلصت | low inventory | محتاج اشتري ايه | ايه اللي ناقص في المخزن | في منتجات خلصانة | ما المنتجات التي أوشكت على النفاد؟ | which products are almost finished | المخزون واطي في ايه | ايه اللي خلص من المخزون | ايه المنتجات اللي هتخلص قريب" },
  { key: "live:products-count", kind: "live", needs: ["store.view"], title: t("منتجات المتجر", "Store products"), ask: "كام منتج عندنا | how many products | number of products | list all products | قائمة المنتجات كلها | what products do we sell | ايه المنتجات اللي بنبيعها | cheapest product | ارخص منتج | most expensive product | اغلى منتج | product prices | اسعار المنتجات | كام منتج عندنا في المتجر | how many products do we have | قائمة المنتجات | وريني كل المنتجات | what's the cheapest thing in the store | كم منتجًا في المتجر؟ | show me everything in the store | عندنا كام منتج" },
  { key: "live:menu-count", kind: "live", needs: ["menu.view"], title: t("أصناف المنيو", "Menu items"), ask: "كام صنف في المنيو | how many menu items | number of drinks | عدد الاصناف | items on the menu | menu size | اسعار المنيو | how many drinks on the menu | عدد المشروبات | number of menu items | اغلى مشروب | المنيو فيها كام حاجة | what's the most expensive drink | كم صنفًا في المنيو؟ | cheapest drink on the menu | كام مشروب في المنيو" },
  { key: "live:categories", kind: "live", needs: ["menu.view", "store.view"], title: t("الأقسام", "Categories"), ask: "ايه الاقسام اللي عندنا | list categories | how many categories | what categories do we have | اقسام المنيو | اقسام المتجر | menu sections list | كام قسم | ايه الاقسام الموجودة | كام قسم في المنيو | what store categories do we have | اقسام المتجر ايه | وريني الاقسام كلها | what sections are on the menu | ما أقسام المتجر؟ | how many categories are there | ايه اقسام المنيو | store categories list" },
  { key: "live:top-products", kind: "live", needs: ["dashboard.view", "orders.view"], popular: 60, title: t("الأكثر مبيعًا فعليًا", "Actual top sellers"), ask: "most sold product | اكتر منتج بيتباع | top selling products | what sells the most | best selling product | الاكثر مبيعا | most popular product | احسن منتج مبيعا | اكتر حاجة بتتطلب | what do customers buy most | top products this month | ايه اكتر حاجة بتتباع | المنتج الاكثر مبيعا الشهر ده | ايه اللي عليه طلب | ايه المنتج اللي الناس بتحبه اكتر | our most popular product | what are people buying most | ما أكثر منتج مبيعًا؟ | best selling product this month | ايه اكتر بن بيتباع | best sellers this month | ايه اكتر منتج عليه اقبال | which product sells best" },
  { key: "live:customers-count", kind: "live", needs: ["customers.view"], popular: 45, title: t("عدد العملاء", "Number of customers"), ask: "how many people signed up | مين سجل جديد | كام عميل عندنا | how many customers | number of customers | عدد العملاء | new customers this month | عملاء جداد | customer count | latest customers | اخر عميل سجل | كام عميل مسجل | عملاء جدد الاسبوع ده | عدد الزباين | بقى عندنا كام زبون | how many people signed up this week | كم عدد العملاء؟ | how many clients do we have | كام عميل جديد النهارده | عدد العملاء كام | total customers" },
  { key: "live:customers-top", kind: "live", needs: ["customers.view"], title: t("أفضل العملاء", "Best customers"), ask: "احسن عميل | top customers | who spends the most | best customer | اكتر عميل بيشتري | most loyal customers | biggest spender | اكثر العملاء شراء | مين اكتر عميل بيشتري | best customers | افضل زبون عندنا | top buyers | مين اكتر حد بيشتري مننا | our most loyal customers | من أفضل عميل؟ | who orders the most | مين احسن عميل | مين زباينا المميزين | who is our best client" },
  { key: "live:discounts", kind: "live", needs: ["discounts.view"], popular: 40, title: t("الخصومات الحالية", "Current discounts"), ask: "ايه الخصومات الشغالة | active discounts | current offers | العروض الحالية | list coupon codes | is there any discount running | فيه عروض دلوقتي | expired discounts | what promo codes do we have | how many times was the coupon used | الكود اتستخدم كام مرة | ايه العروض الشغالة دلوقتي | هل فيه خصومات حاليا | what coupons are live | الاكواد الموجودة | في خصومات شغالة ولا لا | are we running any sale at the moment | ما الخصومات المتاحة الآن؟ | list our discounts | عندنا اكواد خصم ايه | الخصومات الشغالة | any discounts running" },
  { key: "live:branches", kind: "live", needs: ["branches.view"], popular: 30, title: t("فروعنا", "Our branches"), ask: "عندنا فروع فين | ايه الفروع | list branches | how many branches | رقم تليفون الفرع | branch phone number | عنوان الفرع | branch address | where are our branches located | كام فرع | opening hours of the branch | مواعيد الفرع | فروعنا فين | what are our branch addresses | عناوين الفروع | رقم فرع المنصورة | branch phone numbers | كام فرع عندنا | عندنا فروع ايه | what's the phone number of our mansoura branch | مواعيد الفروع ايه | ما عناوين الفروع؟ | how many branches do we have | عنوان الفرع ايه | where are our branches | ارقام الفروع | when does the branch open" },
  { key: "live:delivery", kind: "live", needs: ["settings.manage"], popular: 45, title: t("رسوم التوصيل الحالية", "Current delivery fees"), ask: "التوصيل بكام | how much is delivery | delivery fee to cairo | سعر التوصيل للقاهرة | shipping cost to mansoura | رسوم التوصيل كام | which governorates do we deliver to | المحافظات اللي بنوصلها | current shipping fees | الشحن للجيزة بكام | delivery fee for cairo | رسوم التوصيل الحالية | بناخد كام على التوصيل | how much do we charge for shipping to alexandria | التوصيل لطنطا بكام | كم رسوم التوصيل؟ | shipping cost to giza | الشحن لاسكندرية كام | سعر الشحن كام | delivery fees | بناخد كام شحن لاسكندرية | what's the shipping price" },
  { key: "live:payment-methods", kind: "live", needs: ["settings.manage"], title: t("طرق الدفع المتاحة", "Payment methods in use"), ask: "ايه طرق الدفع الشغالة | which payment methods are active | is cash on delivery on | هل انستاباي شغال | what is our instapay number | رقم انستاباي كام | is instapay enabled | payment options | ايه طرق الدفع اللي عندنا | which payment methods do we accept | رقم انستاباي بتاعنا ايه | is instapay on | هل الكاش شغال | العميل يقدر يدفع ازاي | what's our instapay number | ما طرق الدفع المتاحة؟ | do we accept instapay | طرق الدفع ايه | what payment options do customers have" },
  { key: "live:settings", kind: "live", needs: ["settings.manage"], title: t("الإعدادات الحالية", "Current settings"), ask: "ايميل الاشعارات ايه | what is the notification email | is guest checkout on | current settings | الاعدادات الحالية | what is the site name | عملة الموقع ايه | what currency do we use | ايه ايميل الاشعارات الحالي | what is our notification email | ايه العملة المستخدمة" },
  { key: "live:staff", kind: "live", needs: ["users.view"], popular: 30, title: t("فريق العمل", "The team"), ask: "مين شغال على السيستم | مين بيشتغل معانا | مين عنده دخول على اللوحة | who can log in to the dashboard | مين الموظفين | list staff | who has access to the dashboard | كام موظف | how many employees | who are the admins | مين الادمن | who is the manager | team members | مين المدير | suspended accounts | الحسابات الموقوفة | مين عنده دخول على لوحة التحكم | عندنا كام موظف | list the team | who works here | مين معاه صلاحية ادمن | who has access to this dashboard | من لديه حق الدخول إلى لوحة التحكم؟ | show staff list | مين الادمنز | مين الموظفين اللي عندنا | who are our staff | مين يقدر يفتح اللوحة | list of employees" },
  { key: "live:roles", kind: "live", needs: ["roles.manage"], title: t("الأدوار الحالية", "Roles in use"), ask: "ايه الادوار | ايه الادوار الموجودة | list roles | how many roles | what roles exist | how many people have each role | كام دور عندنا" },
  { key: "live:me", kind: "live", popular: 20, title: t("حسابي وصلاحياتي", "My account and permissions"), ask: "انا مين | who am i | what are my permissions | صلاحياتي ايه | what is my role | دوري ايه | what can i access | اقدر افتح ايه | my email | which account am i using | انا عندي صلاحيات ايه | what can i do here | ايه دوري | what is my email | who am i logged in as | انا داخلة بانهي حساب | what am i allowed to do | ما صلاحياتي؟ | which account is this | انا داخل بحساب مين | انا مين هنا" },
  { key: "live:activity", kind: "live", needs: ["activity.view"], popular: 25, title: t("أحدث النشاطات", "Latest activity"), ask: "مين عدل حاجة | what did staff change | اخر التعديلات | آخر حاجة اتغيرت | اخر النشاطات | recent activity | what did the staff do today | ايه اللي اتغير النهارده | latest changes | who did the last change | مين عمل اخر تعديل | what happened today in the dashboard | سجل اليوم | مين عمل ايه امبارح | who changed what today | اخر حاجة اتعدلت | what did the team do this week | مين غير حاجة النهاردة | show me what my team did yesterday | ماذا فعل الفريق اليوم؟ | who edited the products | مين اللي عدل اخر مرة | مين عدل على المنتجات | what changed today | ايه اللي اتغير النهاردة ومين غيره | what did my staff change" },
  { key: "live:media", kind: "live", needs: ["media.view"], title: t("عدد الصور", "Number of pictures"), ask: "كام صورة في المكتبة | how many images | number of photos uploaded | عدد الصور | storage used by images | كام صورة مرفوعة | how many photos do we have | حجم الصور كام | storage size of images | عندنا كام صورة على الموقع | how much space do our photos take | كم صورة في المكتبة؟ | number of images | كام صورة عندنا" },
  { key: "live:hidden", kind: "live", needs: ["menu.view", "store.view"], title: t("المخفي عن العملاء", "Hidden from customers"), ask: "inactive menu items | ايه الاصناف المخفية | hidden products | inactive items | which items are inactive | المنتجات المخفية | what is not visible to customers | disabled products list | ايه الحاجات المخفية | what products are hidden | اصناف مش ظاهرة للعملاء | hidden menu items list | في حاجات مخفية من الموقع | which products can't customers see | ما المنتجات المخفية؟ | list hidden drinks | المنتجات المخفية ايه" },
  { key: "live:incomplete", kind: "live", needs: ["menu.view", "store.view"], title: t("ما ينقصه صورة أو ترجمة", "Missing pictures or Arabic"), ask: "اصناف مالهاش صور | منتجات من غير صور | products without images | items missing arabic name | اصناف بدون ترجمة | which products have no photo | missing translations | incomplete products | ايه المنتجات اللي من غير صور | which items have no photo | اصناف ناقصها ترجمة | products missing arabic | what needs a picture | ايه الاصناف اللي محتاجة صور | do any products have no arabic name | ما الأصناف التي بلا صور؟ | items without pictures" },
  { key: "live:unanswered", kind: "live", needs: ["activity.view"], title: t("أسئلة لم أجد لها إجابة", "Questions I couldn't answer"), ask: "اسئلة ما عرفتش ترد عليها | questions divo could not answer | unanswered questions | what did staff ask you | الاسئلة اللي مالهاش اجابة | ايه الاسئلة اللي معرفتش ترد عليها | questions you couldn't answer | اسئلة من غير اجابة" },
];

export const ENTRIES: Entry[] = [...LESSONS, ...FACTS, ...FIXES, ...PAGES, ...LIVE];
export const BY_KEY = new Map(ENTRIES.map((e) => [e.key, e]));

/** Openers, thanks and goodbyes: matched on the whole message, never on a word inside a question. */
export const SMALL_TALK: { mood: string; ask: string; text: Text }[] = [
  {
    mood: "greeting",
    ask: "اهلا | مرحبا | هاي | هلا | السلام عليكم | سلام | سلام عليكم | صباح الخير | مساء الخير | صباح النور | hello | hi | hey | hi there | good morning | good evening | hello there | ahlan | salam | الو | hala | yo",
    text: t("أهلًا بك! أنا ديڤو، مساعدك الذكي من Digitiva. اسألني عن أي شيء في لوحة التحكم.", "Hello! I'm Divo, your smart assistant from Digitiva. Ask me anything about the dashboard."),
  },
  {
    mood: "wink",
    ask: "شكرا | شكرا جزيلا | متشكر | متشكرة | تسلم | تسلم ايدك | ربنا يخليك | thanks | thank you | thank you so much | thx | ty | great thanks | thanks divo | مرسي | shokran | حلو شكرا | تمام شكرا | perfect thanks | الف شكر",
    text: t("على الرحب والسعة! أنا هنا متى احتجت إليّ.", "You're welcome! I'm here whenever you need me."),
  },
  {
    mood: "sleepy",
    ask: "باي | مع السلامة | الى اللقاء | bye | goodbye | see you | good night | تصبح على خير | bye bye | سلام مؤقتا | see you later",
    text: t("إلى اللقاء! سأكون هنا عند عودتك.", "Goodbye! I'll be here when you return."),
  },
  {
    mood: "confident",
    ask: "مين ديفو | انت مين | من انت | عرفني بنفسك | who are you | who is divo | what is divo | what are you | are you a robot | are you ai | انت روبوت | اسمك ايه | what is your name | what's your name | ديفو | divo | يعني ايه ديفو | مين عملك | who made you | who built you | tell me about yourself",
    text: t("أنا ديڤو، مساعدك الذكي من Digitiva. أعرف كل صفحة وزر في هذه اللوحة، وأستطيع أن أريك الخطوات على الشاشة، وأجيبك من أرقام عملك مباشرة.", "I'm Divo, your smart assistant from Digitiva. I know every page and button in this dashboard, can show you the steps on screen, and can answer from your own live figures."),
  },
  {
    mood: "explaining",
    ask: "بتعمل ايه | تقدر تعمل ايه | تقدر تساعدني في ايه | what can you do | what do you do | help | مساعدة | ساعدني | how can you help me | how can you help | what can i ask you | اسألك عن ايه | what do you know | محتاج مساعدة | i need help | how do you work | can you help me",
    text: t(
      "يمكنك أن تسألني بطريقتك العادية، بالعربية أو الإنجليزية:\n- كيف أفعل شيئًا: «ازاي أضيف منتج؟»\n- أرقام حقيقية: «كام طلب النهارده؟» أو «سعر الكابتشينو كام؟»\n- مشكلة: «الخصم مش شغال»\n- طلب أو عميل: اكتب رقم الطلب أو الاسم.",
      "Ask me in your own words, in English or Arabic:\n- How to do something: “How do I add a product?”\n- Real figures: “How many orders today?” or “How much is a cappuccino?”\n- A problem: “The discount isn't working”\n- An order or customer: type the order number or the name.",
    ),
  },
  {
    mood: "happy",
    ask: "عامل ايه | ازيك | اخبارك ايه | كيف حالك | how are you | how are you doing | how is it going | whats up | how r u | ezayak | عامله ايه",
    text: t("بخير وجاهز للعمل! كيف أساعدك؟", "I'm well and ready to work! How can I help?"),
  },
  {
    mood: "sad",
    ask: "انت غبي | غبي | مش فاهم حاجة | مش فاهمني | انت مش فاهمني | انت مش فاهم | انت وحش | انا زعلان | انا زعلانة | انا متضايق | stupid | you are stupid | you are useless | bad bot | you don't understand me | you don't understand | wrong answer | اجابة غلط | غلط",
    text: t("آسف لذلك. اكتب لي ما تريد بكلمات أخرى أو باختصار، مثل «إضافة منتج» أو «طلبات اليوم»، وسأحاول من جديد.", "I'm sorry about that. Tell me what you need in other words, or in short, such as “add a product” or “orders today”, and I'll try again."),
  },
  {
    mood: "celebrating",
    ask: "بحبك | i love you | برافو | احسنت | ممتاز | انت شاطر | جامد | good job | well done | great | awesome | nice | you are great | perfect | excellent | good bot | عظيم | حبيبي | love you | تمام | ok | okay | حلو | cool",
    text: t("سعيد بذلك! هل هناك شيء آخر؟", "Glad to hear it! Anything else?"),
  },
];
