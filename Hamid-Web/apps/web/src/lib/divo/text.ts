/**
 * How DIVO reads a question, with no AI service: plain, offline, predictable.
 *
 * Arabic (formal and Egyptian), English and Franco are normalised, filler words are dropped,
 * and words that mean the same thing are folded into one idea (IDEAS). A word that is still
 * unknown is compared with the words he does know, so a slip of the finger does not lose the
 * question. Ideas are written "=order"; every other token is a plain stem.
 */

const MAP: Record<string, string> = {
  أ: "ا", إ: "ا", آ: "ا", ٱ: "ا", ى: "ي", ة: "ه", ؤ: "و", ئ: "ي", ء: "", گ: "ك", چ: "ج", پ: "ب", ڤ: "ف",
  é: "e", è: "e", à: "a", ñ: "n",
};
"٠١٢٣٤٥٦٧٨٩".split("").forEach((d, i) => (MAP[d] = String(i)));
"۰۱۲۳۴۵۶۷۸۹".split("").forEach((d, i) => (MAP[d] = String(i)));

export function normalize(text: string): string {
  return text
    .toLowerCase()
    // «طلبًا، منتجًا»: the ending goes with its mark.
    .replace(/(?<=[ء-ي]{2})(\u064bا|ا\u064b)(?![ء-ي])/g, "")
    .replace(/(\w)['’](s|re|m|t|ve|ll|d)\b/g, (_, a: string, b: string) => (b === "t" ? `${a}t` : `${a} `))
    .replace(/[\u0610-\u061a\u064b-\u065f\u0670\u0640]/g, "")
    .replace(/./gu, (c) => MAP[c] ?? c)
    .replace(/([^\d\s])\1{2,}/gu, "$1")
    .replace(/[^0-9a-zء-ي]+/g, " ")
    .trim();
}

const set = (s: string) => new Set(normalize(s).split(" "));

/** Each line is one idea: its name, then the ways people say it. `_` joins a phrase. */
const IDEAS = `
order: طلب طلبات طلبيه طلبيات اوردر اوردرات الاوردرز order orders purchase purchases talab talabat
payment: حول_فلوس حولت_فلوس حولي حولتلي transferred حولوا دفع مدفوعات دفعه دفعات سداد يدفع دفعوا تحويل تحويلات حواله ايصال ايصالات اثبات_الدفع صوره_التحويل سكرين سكرينه سكرينشوت payment payments paid pay transfer transfers receipt receipts screenshot screenshots proof proofs
approve: وافق اوافق موافقه يوافق اعتمد اعتماد قبول اقبل اكد تاكيد اراجع مراجعه راجع approve approving approval accept confirm review reviewing verify
reject: ارفض رفض يرفض مرفوض مرفوضه reject rejected rejecting decline declined refuse
instapay: انستاباي انستا_باي انستا instapay insta_pay
cash: كاش نقدي الدفع_عند_الاستلام عند_الاستلام cash cod cash_on_delivery pay_on_delivery
customer: 3omala 3omla zabayen ناس people عميل عملاء زبون زباين زبائن زبونه مشتري مشترين كاستمر customer customers client clients buyer buyers shopper shoppers 3ameel zaboon
product: montagat montg منتج منتجات بضاعه بضايع سلعه سلع برودكت product products goods merchandise montag
item: mashroob mashrob mashroobat صنف اصناف مشروب مشروبات ماكولات اكله item items drink drinks beverage beverages dish dishes
menu: منيو المينيو قايمه_الطعام قايمه_المشروبات menu
store: متجر ستور الاستور شوب store shop e_commerce
category: sections قسم_كامل قسم اقسام فيه فيات تصنيف تصنيفات كاتيجوري category categories categorie
price: سعر اسعار بكام تمن تسعير بيتباع_بكام price prices pricing priced cost costs s3r se3r bekam
size: كوب كوبايه كبير صغير وسط cup cups large small medium حجم احجام مقاس مقاسات سايز size sizes
stock: مخزون ستوك استوك كميه كميات رصيد متبقي متبقيه المتبقي فاضل stock inventory quantity quantities qty units left remaining
low: نفاد النفاد اوشك اوشكت واطي almost_finished runs_out ran_out خلصان_من اعيد_طلب ناقص ناقصه نواقص قليل قليله خلصان خلصانه خلص خلصت يخلص هيخلص هتخلص قرب_يخلص قربت_تخلص نفد نفذ نفدت نفذت مخلص منتهي low running_out run_out running_low out_of_stock sold_out short shortage shortages finished restock
paymethod: يدفع_ازاي يدفعوا_ازاي ازاي_يدفع can_pay طرق_الدفع طريقه_الدفع وسايل_الدفع payment_methods payment_method payment_options ways_to_pay
discount: any_sale a_sale on_sale the_sale sale_price running_a_sale عرض_شغال فيه_عرض في_عرض عندنا_عرض عندكم_عرض العرض خصم خصومات تخفيض تخفيضات عروض عرض_خاص اوفر اوفرات discount discounts offer offers promotion promotions promo promos deal deals markdown 5asm khasm
code: كود اكواد كوبون كوبونات برومو_كود قسيمه code codes coupon coupons voucher vouchers promo_code promocode
image: soura sora sewar صوره صور image images photo photos picture pictures pic pics img
hero: بانر بنر بانرات سلايدر سلايد سلايدات شريحه شرايح هيرو غلاف الصوره_الكبيره hero slider slide slides banner banners cover carousel
home: الصفحه_الرييسيه الصفحه_الريسيه الرييسيه الهوم هوم الواجهه home homepage home_page front_page landing
about: من_نحن قصتنا صفحه_قصتنا about about_us about_page our_story
media: مكتبه_الوسايط مكتبه_الصور الوسايط وسايط ميديا المكتبه media library media_library gallery
upload: مرفوع مرفوعه مرفوعين رفعتها رفعنا رفعت ترفع تترفع بتترفع اترفع يترفع بيترفع ارفع رفع يرفع ارفعها تحميل نزل_صوره upload uploads uploading uploaded
phone_view: موبايل الموبايل للموبايل تليفون_صغير mobile phones phone_screen
staff: hired hire hiring عينت اعين تعيين بنت البنت بنات موظف موظفين موظفه ستاف عمال عامل فريق_العمل الفريق staff employee employees worker workers team teammate mowazaf
user: اكونت اكاونت الاكونت اكونتات مستخدم مستخدمين يوزر يوزرات حساب حسابات user users account accounts
role: دور ادوار رول رولات role roles job_title position
permission: اسمح اسمحله تسمح allow allowed دخول الدخول صلاحيه صلاحيات اذن تصريح يوصل_لايه permission permissions privilege privileges access rights allowed_to
off: lock lock_out unlist قفلي قفلوا وقفلي invisible من_غير_ما_احذفه من_غير_ما_امسحه من_غير_ما_احذفها من_غير_ما_امسحها بدون_حذف without_deleting take_down take_off اقفل قفل امنع منع يمنع امنعه prevent بلوك ايقاف اوقف وقف يوقف تعطيل عطل اعطل اخفاء اخفي يخفي خفي تعليق علق disable stop pause deactivate turn_off switch_off suspend block ban hide unpublish
on: تفعيل فعل افعل شغل تشغيل اشغل اظهر اظهار مفعل ارجع_اظهر enable enabled activate activated turn_on switch_on unhide reactivate publish republish
password: كلمه_السر كلمه_المرور كلمه_سر كلمه_مرور باسورد باسوورد الرقم_السري password passwords passcode pass pwd
forgot: مش_فاكر مش_فاكره فاكر dont_remember cant_remember نسيت نسي ناسي نسيها ضاعت forgot forgotten lost reset اعاده_تعيين
branch: forou3 foroo3 فرع فروع فروعنا branch branches location locations outlet outlets far3
setting: اعدادات الاعدادات ضبط سيتنج setting settings configuration config preferences
delivery: توصيل دليفري شحن delivery deliveries shipping ship deliver tawseel
governorate: القاهره قاهره cairo الجيزه جيزه giza الاسكندريه اسكندريه لاسكندريه alexandria محافظه محافظات governorate governorates city cities region regions province
fee: رسوم مصاريف fee fees charge charges
email: emailed ايميل ايميلات بريد الايميل email emails mail
notification: اشعار اشعارات تنبيه تنبيهات notification notifications notify notified alert alerts
guest: ضيف ضيوف بدون_حساب من_غير_حساب من_غير_تسجيل guest guests without_account without_an_account
tax: ضريبه ضرايب القيمه_المضافه tax taxes vat
currency: عمله العمله currency
activity: what_changed whats_changed مين_دخل مين_لعب سجل_النشاط سجل_النشاطات النشاطات نشاط سجل لوج activity logs log history audit who_changed who_did who_edited who_deleted who_added مين_غير مين_عدل مين_مسح مين_حذف مين_ضاف
status: حاله حالات status state stage progress
st_cancelled: ملغي ملغيه ملغاه الملغيه الملغي اتلغي اتلغت اتلغوا cancelled canceled
is_off: مخفي مخفيه المخفيه غير_مفعل غير_نشط موقوف موقوفه hidden inactive disabled suspended
boss: مدير المدير مديره مدراء المدراء مديرين ادمن الادمن ادمنز مانجر manager managers admin admins administrator
wrong: broken مظبوط مظبوطه ايرور ايرورز went_wrong غلط خطا مشكله wrong incorrect invalid error errors problem issue
join: مسجلين اتسجل سجلوا signed_up sign_up signup registered register joined join
arrive: يجي بيجي بييجي بتيجي تيجي ييجي وصلني وصلت وصل وصلتني وصلتلي جالي جاتلي جبت received arrived arrive
business: business الشغل شغلنا البزنس
extreme: most_expensive expensive priciest اغلي الاغلي cheapest ارخص الارخص
raise_low: cheaper ارخصه اغليه went_up went_down
sell: ابيع نبيع للبيع sell selling sells for_sale
sent: بعت بعتلي بعتت بعتلنا ارسل sent send sends
cancel: elghy alghy algy el8y الغي الغاء يلغي كنسل اكنسل cancel cancelling cancellation
st_pending: معلق معلقه المعلقه قيد_الانتظار في_الانتظار مستني مستنيه منتظر منتظره لسه pending waiting awaiting unprocessed unconfirmed
st_confirmed: موكد موكده المتاكده متاكد confirmed
st_preparing: قيد_التحضير بيتحضر بتتحضر التحضير تحضير preparing in_preparation being_prepared
st_out: في_الطريق خرج_للتوصيل خرجت_للتوصيل out_for_delivery on_the_way on_its_way shipped
st_ready: جاهز جاهزه جاهز_للاستلام ready ready_for_pickup
st_completed: مكتمل مكتمله المكتمله تم_التسليم اتسلم اتسلمت خلصانين completed complete done delivered fulfilled
pickup: استلام_من_الفرع يستلم_من_الفرع الاستلام استلام pickup pick_up collect collection
revenue: mabe3at mabee3at عملنا_كام sold how_much_did_we_make how_much_did_we_sell مبيعات المبيعات ايراد ايرادات دخل الدخل ارباح ربح مكسب مكاسب فلوس كسبنا كسبت بعنا بيعنا revenue sales income profit profits earning earnings money earned earn made turnover mabi3at did_we_make do_we_make we_make we_made have_we_made
best: مميز مميزين المميزين بيست_سيلر البيست_سيلر بيست الاكثر اكثر اكتر الاعلي اعلي افضل احسن انجح best top most highest popular bestseller bestsellers best_seller best_sellers best_selling
average: متوسط المتوسط average avg mean
latest: اخر احدث اللي_جت latest last recent recently newest
dashboard: الشاشه_الرييسيه الصفحه_الرييسيه_للوحه لوحه اللوحه admin_screen admin_home home_of_the_admin_panel داشبورد الداشبورد لوحه_التحكم لوحه_تحكم dashboard admin_panel control_panel
report: overview الاخبار اخبار how_did_we_do how_are_we_doing how_is_business تقرير تقارير احصاييات احصاييه ملخص report reports statistics stats summary brief figures numbers
edit: azawed zawed nezawed احول حول switch تعديلات عدل اعدل تعديل يعدل نعدل غير اغير تغيير يغير نغير اغيره اعدله بدل ابدل حدث احدث_بيانات ازود زود ارفع_السعر رفع_السعر انزل_السعر قلل اقلل edit edits editing change changes changing modify update updating adjust fix correct rename replace swap raise increase lower decrease reduce a3dl aghayar
delete: يتمسح بيتمسح بتتمسح اتمسح يتحذف بيتحذف بتتحذف احذف حذف يحذف امسح مسح يمسح شيل اشيل يشيل نشيل ازاله ازيل delete deletes deleting remove removing erase get_rid trash amsa7
add: اعمله اعملها اعملي اعمليلي اعملهم جداد ينزل اضف ضفت ضفنا نزلنا نزلت انزل اضفت added اضيف ضيف اضافه يضيف نضيف جديد جديده الجديده انشي انشاء اعمل نعمل يعمل عمل حط احط يحط نحط ادخل اسجل create add adds adding new insert make making set_up setup launch adef a3mel
sort: ترتيب رتب ارتب ترتيب_العرض اطلع_فوق sort sorting reorder rearrange arrange display_order order_of
link: لينك رابط لينكات روابط link links url clickable
button: زر زرار ازرار زراير button buttons cta
slug: سلج slug slugs
sku: باركود sku barcode
language: لغه اللغه العربي بالعربي عربي انجليزي الانجليزي بالانجليزي language languages arabic english translate translation ترجمه اترجم
badge: بادج شاره علامه badge badges label labels
logout: exit_my_account exit خروج الخروج اخرج sign_me_out log_me_out اخرج_من_حسابي الخروج_من_الحساب تسجيل_الخروج تسجيل_خروج اخرج_من_الحساب logout log_out sign_out logging_out signout
login: locked_out يدخل تدخل يدخلوا دخولها يفتح_حسابه يفتح_حسابها تسجيل_الدخول تسجيل_دخول يدخل_علي login log_in sign_in signin logging_in
address: مكانه مكانها نقل نقلنا عنوان عناوين العنوان address addresses
phone: تليفون تلفون رقم_التليفون رقم_الموبايل هاتف phone telephone phone_number mobile_number number_of_phone
hours: مواعيد ساعات_العمل مواعيد_العمل بيفتح_امتي hours opening_hours opening_times working_hours
map: خريطه خرايط جوجل_ماب map maps google_maps
whatsapp: واتساب واتس whatsapp
print: اطبع طباعه يطبع print printing
export: pdf تصدير اكسل اكسيل اصدر export excel csv spreadsheet download
invoice: فاتوره فواتير invoice invoices bill bills
refund: استرجاع مرتجع مرتجعات استرداد ارجع_الفلوس يرجع_فلوسه refund refunds refunded return returns
rating: تقييم تقييمات نجوم rating ratings stars reviews
loyalty: نقاط_الولاء برنامج_ولاء برنامج_الولاء نقاط نقط loyalty points
compare: السعر_قبل_الخصم سعر_قبل_الخصم سعر_قديم السعر_القديم مشطوب المشطوب قبل_وبعد compare_at compare_price comparison_price old_price original_price strikethrough struck crossed_out before_and_after was_price
instagram: صور_الانستا بوستات_الانستا انستجرام انستقرام انستغرام instagram insta
website: موقع الموقع سايت الويبسايت website site live_site webpage
automatic: تلقايي اوتوماتيك اوتوماتيكي لوحده automatic automatically auto
name: اسم الاسم اسماء name names title titles
description: وصف الوصف description descriptions
usage: استخدام مرات_الاستخدام اتستخدم اتستعمل usage uses used redeemed redemption redemptions
limit: حد حد_اقصي اقصي limit limits maximum max minimum min
divo: ديفو divo robot chatbot assistant bot
arabic_missing: بدون_عربي من_غير_عربي مش_مترجم مش_مترجمه untranslated missing_arabic without_arabic no_arabic
missing: فاضي فاضيه فارغ فارغه empty blank مالهاش ملهاش مالوش ملوش ناقصه_صوره بدون من_غير مفيهوش مفيهاش without missing
visible: why_cant_i_see i_cant_see_the i_dont_see disappeared disappear vanished اختفي اختفت اختفوا اري cant_see couldnt_see cannot_see مش_شايف مش_شايفين مش_شايفه مش_لاقي مش_لاقيه مش_لاقياه مش_لاقيها يبان يبانوا ظاهر يظهر بيظهر بتظهر تظهر ظاهره باين باينه مش_باين show_up showing appear appears appearing visible displayed
save: احفظ حفظ يتحفظ بيتحفظ اتحفظ save saved saving saves
section: صفحه الصفحه شاشه الشاشه page pages screen screens section tab tabs
supermain: سوبر_ادمن المدير_الاساسي super_admin superadmin primary_admin main_admin
custom: مخصص خاص custom
percent: نسبه بالميه في_الميه percent percentage
time_limit: مده تاريخ بدايه نهايه يبدا ينتهي expiry expire expires expired expiration schedule scheduled start_date end_date dates deadline
storage: مساحه المساحه حجم_الصور حجم_المكتبه storage storage_used size_of_images size_of_photos
message: رساله رسايل الرسايل sms message messages
buy: يشتري اشتري بيشتري يشتروا اشتروا الشراء شراء شرا buy buys buying bought
logo: لوجو شعار logo favicon
color: لون الوان ثيم color colour colors theme
`;

/** Words that say how something is asked, not what about. */
const STOP = set(`
 في من علي عن الي ل ب ك و او ثم مع هل ما ماذا لما لو اذا ان انا انت احنا نحن هو هي هم ده دي دا دول هذا هذه ذلك تلك اللي الذي التي كان كانت يكون تكون قد كل بعض اي ايه
 كيف ازاي ازي كيفيه طريقه خطوات شرح اشرح اشرحلي علمني عايز عايزه عاوز عاوزه اريد ابغي ابي محتاج محتاجه نفسي ممكن يمكن اقدر تقدر يقدر نقدر قادر استطيع لازم يجب
 فين وين اين منين متي امتي ليه لماذا ليش يعني معني معناه قولي قول قل قوللي لي ليا وريني ورني هات هاتلي لو سمحت فضلك الان دلوقتي حاليا بس كمان ايضا تاني بتاع بتاعت بتاعه
 بتاعي حق عند عندي عندنا عندك فيه فيها به بها له لها عليه عليها منه منها بدون شي شيء حاجه اخد خد حد واحد السيستم النظام البرنامج تبع خلال بين كده هنا هناك يا طيب
 يتم تم عشان علشان لان حتي لحد استخدم استخدام مش مو ليس لا لم بقي خلاص حصل يحصل بيحصل اعرف نعرف يعرف تعرف عارف عارفه اشوف نشوف شوف اعرض عرض اعرضلي كام كم عدد مين
 جدا اوي قوي شويه برضه برضو طب اوك حضرتك سمحت بعد قبل اكون عملت بيعمل هعمل عملنا معانا معايا افتح ادوس اضغط الاقي الاقيه القي ادور جوه بره كله كلها كلهم بيكون بتكون ايوه اصل موجود موجوده موجودين
 the a an to how do does did i we my our me us you your is are was were be been am what which who whom whose where when why can could would should will shall may might must of in on at for from with by as it its this that these those
 there here and or but if then so not no dont doesnt cant cannot wont isnt arent didnt couldnt please pls plz kindly tell show give let get got go want wanna need needs like help me black friday about any some all every each much many more less than just also only now
 getting receiving receive receives got after before person member members put currently right way ways steps step explain teach using use have has had into onto out up down off over under again still already yet very really thing things something anything someone somebody person ok okay hey hi one ones per via without vs between through list count see view find look check know open called mean means meaning work works working happens happen happened done doing
 ساعه الساعه whats changed ولا them he she him his her hers they their theirs another other whole back end take make_sure every_time بيانات تفاصيل معلومات نفسه نفسها يشوف تشوف everything everyone everybody details detail data info information same show shown 7aga 3al 3ala
 ezay ezzay ezai el fe fi 3ayez 3awez 3ayz ana kam eh leh msh mesh law momken fein feen
`.replace(/\n/g, " "));

const PREFIX = ["وال", "فال", "بال", "كال", "لل", "ال"];
const VERB_PREFIX = ["هن", "هي", "هت", "بن", "بي", "بت", "ه", "ب", "و", "ل", "ف"];
const IMPERFECT = ["هي", "هت", "هن", "بي", "بت", "بن", "ا", "ي", "ت", "ن"];
const SUFFIX = ["هات", "كم", "هم", "ها", "نا", "ات", "ين", "ون", "يه", "ته", "تي", "ني", "وا", "ه", "ي", "ك", "ت"];

/** Light stemmer: enough that «الفواتير/فواتير» or "product/products" meet. */
export function stem(word: string): string {
  if (/^[a-z0-9]+$/.test(word)) {
    if (word.length > 4 && word.endsWith("ies")) return word.slice(0, -3) + "y";
    return word.length > 3 && word.endsWith("s") && !word.endsWith("ss") ? word.slice(0, -1) : word;
  }
  const p = PREFIX.find((x) => word.startsWith(x) && word.length - x.length >= 3) ?? IMPERFECT.find((x) => word.startsWith(x) && word.length - x.length >= 3);
  if (p) word = word.slice(p.length);
  const s = SUFFIX.find((x) => word.endsWith(x) && word.length - x.length >= 3);
  return s ? word.slice(0, -s.length) : word;
}

const single = new Map<string, string>();
const stems = new Map<string, string>();
const phrases: [string, string][] = [];
for (const line of IDEAS.trim().split("\n")) {
  const [head, words] = line.split(": ");
  const idea = "=" + head;
  for (const w of words.trim().split(/\s+/)) {
    const n = normalize(w.replace(/_/g, " "));
    if (n.includes(" ")) phrases.push([n, idea]);
    else if (!single.has(n)) single.set(n, idea);
  }
}
for (const [w, idea] of single) if (!stems.has(stem(w))) stems.set(stem(w), idea);
phrases.sort((a, b) => b[0].length - a[0].length);

const isLatin = (w: string) => /^[a-z0-9]+$/.test(w);
/** «مطبعتش»: about printing, said in the negative. */
const negated = (w: string) => w.length >= 5 && w.startsWith("م") && w.endsWith("ش");

/** What to call the thing a single word stands for, or null when it only frames the question. */
function idea(w: string): string | null {
  const forms = [w];
  if (!isLatin(w)) {
    for (const p of [...PREFIX, ...VERB_PREFIX]) if (w.startsWith(p) && w.length - p.length >= 2) forms.push(w.slice(p.length));
    if (negated(w)) forms.push(w.slice(1, -1), w.slice(1, -2));
  }
  if (STOP.has(w)) return null;
  for (const f of forms) if (single.has(f)) return single.get(f)!;
  // «اعدله، ابدلها، بتاعتها»: the same word with who or what it is for.
  if (!isLatin(w)) for (const f of forms) {
    const base = f.replace(/(تها|ته|تهم|لها|له|لهم|ها|هم|ه|نا|ك)$/, "");
    if (base.length < 3 || base === f) continue;
    if (STOP.has(base)) return null;
    if (single.has(base)) return single.get(base)!;
  }
  if (/^\d+$/.test(w)) return w;
  if (w.length < 2 || forms.some((f) => STOP.has(f))) return null;
  return stems.get(stem(w)) ?? stem(w);
}

/** The ideas in a sentence, in order, without repeats. */
export function tokens(text: string): string[] {
  let s = ` ${normalize(text)} `;
  // «اعمل ايه» / "what do I do" ask for advice, not to make something.
  s = s.replace(/ (اعمل|نعمل|يعمل|بيعمل|بتعمل|تعمل|عامل|عامله|عاملين|عمل|عملوا)(ها|ه|لها|له|لهم|هم)? (ايه|اي) /g, " ");
  // «عملنا كام طلب» counts orders; «عملنا كام» alone is about money.
  s = s.replace(/ عملنا كام (?=طلب|اوردر)/, " ");
  // «اكتر من 500» is an amount, not "the most".
  s = s.replace(/ (اكتر|اكثر|اعلي|اكبر|اقل) من (?=\d)/g, " ");
  // Wanting something not to show is hiding it.
  s = s.replace(/ (مش|مو) (عايز|عاوز|حاب)\S* (.*)(يظهر|تظهر|يبان|تبان)(?=\S* )/, " $3 =off ").replace(/ take (.*) (off|down) /, " =off $1 ");
  // «اعمل عرض» is an offer; «اعرض» alone is only "show".
  s = s.replace(/ (اعمل|نعمل|يعمل|عمل|انزل|ننزل) (عرض|العرض) /g, " =add =discount ");
  // Taking something away for a while is hiding it.
  if (/ (موقتا|مؤقتا|temporarily|for a while|for now) /.test(s)) s = s.replace(/ (اشيل|شيل|يشيل|نشيل|remove|delete|take) /, " =off ");
  for (const [phrase, to] of phrases) {
    const bare = phrase.replace(/^ال/, "");
    for (const form of new Set([phrase, `ال${bare}`, bare, `ال${bare.replace(/ /g, " ال")}`, `ب${bare}`, `لل${bare}`]))
      if (s.includes(` ${form} `)) s = s.split(` ${form} `).join(` ${to} `);
  }
  const out: string[] = [];
  for (const w of s.trim().split(/\s+/)) {
    const t = w.startsWith("=") ? w : w && idea(w);
    if (t && !out.includes(t)) out.push(t);
  }
  return out;
}

/** Letters that differ only by their dots, or are written alike: «منتح» is «منتج». */
const DOTS: Record<string, string> = { ج: "ح", خ: "ح", ث: "ت", ش: "س", ذ: "د", ز: "ر", ض: "ص", ظ: "ط", غ: "ع", ق: "ف" };
const undotted = (w: string) => w.replace(/./gu, (c) => DOTS[c] ?? c);

/** Are these the same word with a slip of the finger? One edit, or two for long words. */
export function near(a: string, b: string): boolean {
  if (a === b) return true;
  const short = Math.min(a.length, b.length);
  if (short < 3) return false;
  if (short >= 4 && a.length === b.length && undotted(a) === undotted(b)) return true;
  if (short < 5) {
    // "ordr" for "order": a letter left out, never one letter for another in so short a word.
    const [less, more] = a.length < b.length ? [a, b] : [b, a];
    if (short === 4 && more.length === 5 && a[0] === b[0] && [...more].some((_, i) => more.slice(0, i) + more.slice(i + 1) === less)) return true;
    if (a.length === b.length && a[0] === b[0] && [...a].sort().join("") === [...b].sort().join("")) return true;
    return a.replace(/(.)\1+/g, "$1") === b.replace(/(.)\1+/g, "$1");
  }
  const limit = short >= 7 ? 2 : 1;
  if (Math.abs(a.length - b.length) > limit) return false;
  let prev2: number[] = [];
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) {
      let cost = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) cost = Math.min(cost, prev2[j - 2] + 1);
      cur.push(cost);
    }
    prev2 = prev;
    prev = cur;
  }
  return prev[b.length] <= limit;
}

/** The known word a mistyped one most likely stands for, or the word itself. */
export function correct(token: string, known: ReadonlySet<string>): string {
  if (token.startsWith("=") || known.has(token) || /^\d+$/.test(token)) return token;
  let best: string | null = null;
  for (const [w, to] of single) {
    if (known.has(to) && isLatin(w) === isLatin(token) && near(token, w) && (!best || w[0] === token[0])) {
      best = to;
      if (w[0] === token[0]) break;
    }
  }
  if (best) return best;
  for (const k of known) if (!k.startsWith("=") && isLatin(k) === isLatin(token) && near(token, k)) return k;
  return token;
}

const NAMES = set("ديڤو ديفو دفيو ديفوو دييفو ديفوا divo devo deevo");

/** «يا ديڤو ازاي…» → «ازاي…»: his name goes only where it calls him, not in «مين ديڤو». */
export function withoutName(text: string): string {
  const words = text.trim().split(/\s+/);
  const about = set("مين من يعني ايه هو اسال كلمه اسم who is what about");
  return words
    .filter((w, i) => {
      if (normalize(w) === "يا" && NAMES.has(normalize(words[i + 1] ?? ""))) return false;
      if (!NAMES.has(normalize(w)) || words.length === 1) return true;
      const before = normalize(words[i - 1] ?? "");
      const after = normalize(words[i + 1] ?? "");
      if (about.has(before) || (words.length <= 3 && about.has(after))) return true;
      return !(i === 0 || i === words.length - 1 || ["يا", "hi", "hey", "hello", "ok", "dear"].includes(before));
    })
    .join(" ");
}

/** Football, songs, the weather: words that show the question is not about the shop, whatever else it says. */
const ELSEWHERE = set("ماتش الماتش مباراه لاعب لاعيبه كوره اغنيه اغاني غنيلي فيلم افلام مسلسل طقس حراره السياسه سياسه رييس الرييس اطبخ طبخه المريخ عاصمه bitcoin crypto weather football match song songs movie movies president politics french spanish german joke poem recipe planet");
export const isElsewhere = (text: string) => normalize(text).split(" ").some((w) => ELSEWHERE.has(w));

const FRANCO = set("ezay ezzay ezai 3ayez 3awez 3ayz kam talab talabat bekam mabi3at fein feen msh mesh leh momken s3r se3r a3mel a3dl adef amsa7 khasm 5asm aghayar emta 3amel el");

/** The language to answer in: the one he was asked in. */
export function languageOf(text: string, fallback: "ar" | "en"): "ar" | "en" {
  if (/[ء-ي]/.test(text)) return "ar";
  const words = normalize(text).split(" ").filter((w) => /[a-z]/.test(w));
  if (words.length === 0) return fallback;
  return words.some((w) => FRANCO.has(w) && w !== "el") ? "ar" : "en";
}

export type Intent = "how" | "ask" | "why" | "what" | "where" | "none";

const has = (n: string, words: string) => new RegExp(`(^| )(${words})( |$)`).test(n);

/** What kind of answer the wording asks for. */
export function intentOf(raw: string): Intent {
  const n = normalize(raw);
  if (has(n, "what happens|what will happen|ايه اللي يحصل|ايه اللي بيحصل|ايه اللي هيحصل|ماذا يحدث")) return "what";
  if (/^(فين|وين|اين|منين|where|fein|feen) /.test(n)) return "where";
  if (has(n, "ليه|لماذا|ليش|مشكله|خطا|error|why|problem|issue|wrong|broken|غلط|invalid|cant|cannot|wont|dont upload|dont work|dont show|dont see|cant see|doesnt|isnt|arent|didnt|failed|failing|fails|stuck|unable|leh") || (has(n, "مش|مو|msh|mesh|not") && !has(n, "dont know|مش عارف|مش فاهم|مش لاقي|not sure how")) || n.split(" ").some(negated)) return "why";
  if (has(n, "ازاي|ازي|كيف|كيفيه|طريقه|خطوات|علمني|اشرح|اشرحلي|عايز|عايزه|عاوز|عاوزه|محتاج|اقدر|ممكن|how do|how to|how can|how would|how does|how should|steps|what do i do|what should i do|what now|اعمل ايه|نعمل ايه|اتصرف|way to|walk me|teach|i want to|i need to|can i|help me|ezay|ezzay|3ayez|3awez|مش عارف|مش فاهم") && !has(n, "how much|how many|اعرف كام|اعرف عدد|اعرف سعر|اشوف كام")) return "how";
  if (has(n, "يعني ايه|يعني|معني|معناه|الفرق|فرق|what does|what is the difference|difference|meaning|mean|what is a|what are the .* for|ايه هو|ايه هي|ما هو|ما هي|ما معني|فايده|وظيفه|بيعمل ايه|purpose")) return "what";
  if (/^(open|go to|take me to|افتح|افتحلي|وديني|روح) /.test(n)) return "where";
  if (has(n, "كام|كم|عدد|مين|ايه|هات|هاتلي|وريني|اعرض|اعرضلي|قولي|قوللي|how much|how many|who|which|list|show|give|total|count|what|whats|is|are|do we|did we|any|هل|في كام|kam")) return "ask";
  if (has(n, "فين|وين|اين|منين|الاقي|where|find|locate|fein|feen")) return "where";
  return "none";
}
