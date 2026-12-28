// Copied from website/src/lib/labels.ts by website/scripts/sync-contract.mjs. Edit it there.
import type { Locale } from '@/config/brand';
import { date, money } from './format';

type Pair = readonly [ar: string, en: string];
const pick = (map: Record<string, Pair>) => (key: string, l: Locale): string => map[key]?.[l === 'ar' ? 0 : 1] ?? key;

export const stateLabel = pick({
  draft: ['مسودة', 'Draft'], confirmed: ['اتأكد', 'Confirmed'], matching: ['بندوّر على مشوار', 'Finding a trip'], matched: ['لقينا مشوار', 'Trip found'], sealed: ['متختم', 'Sealed'],
  picked_up: ['اتسلّم من الراسل', 'Picked up'], in_transit: ['في السكة', 'On the way'], ready_for_handover: ['جاهز للتسليم', 'Ready to hand over'], delivered: ['وصل', 'Delivered'], settled: ['وصل واتحاسب', 'Delivered and settled'],
  handover_failed: ['ماحدش استلم', 'Nobody received it'], rescheduled: ['ميعاد جديد', 'Rescheduled'], returning: ['راجع', 'Coming back'], returned: ['رجع', 'Returned'], incident: ['بنراجع بلاغ', 'Report under review'], cancelled: ['اتلغى', 'Cancelled'],
});
export const categoryLabel = pick({
  fashion: ['هدوم', 'Fashion'], shoes_bags: ['جزم وشنط', 'Shoes and bags'], beauty: ['تجميل وعطور', 'Beauty and perfume'], accessories: ['إكسسوارات', 'Accessories'], books_gifts: ['كتب وهدايا', 'Books and gifts'],
  handmade: ['شغل يدوي', 'Handmade'], electronics: ['إلكترونيات وقطع غيار', 'Electronics and spare parts'], documents: ['مطبوعات وأوراق', 'Print and documents'],
});
export const sizeLabel = pick({ S: ['صغير: يدخل الجيب الجانبي', 'Small: fits a side pocket'], M: ['متوسط: يدخل شنطة ضهر', 'Medium: fits a backpack'], L: ['كبير: شنطة لوحده', 'Large: a bag of its own'] });
export const sizeShort = pick({ S: ['صغير', 'Small'], M: ['متوسط', 'Medium'], L: ['كبير', 'Large'] });
export const modeLabel = pick({ route: ['على سكتي', 'On my way'], on_demand: ['عند الطلب', 'On demand'], full_time: ['متفرّغ', 'Full time'], mix: ['ميكس', 'Mix'] });
export const partyLabel = pick({ company: ['الراسل', 'Sender'], commuter: ['اللي ماشي بالمرّة', 'Commuter'], point: ['نقطة استلام', 'Partner point'], recipient: ['المستلم', 'Recipient'], carrier: ['شركة الشحن', 'Shipping company'] });
export const roleLabel = pick({ owner: ['صاحب الشركة', 'Owner'], staff: ['موظف', 'Staff'], carrier_manager: ['مدير شركة الشحن', 'Carrier manager'], support: ['دعم', 'Support'], finance: ['حسابات', 'Finance'], admin: ['إدارة', 'Admin'] });
export const transportLabel = pick({ metro: ['مترو', 'Metro'], train: ['قطر', 'Train'], bus: ['أتوبيس', 'Bus'], microbus: ['ميكروباص', 'Microbus'], monorail: ['مونوريل', 'Monorail'], tram: ['ترام', 'Tram'], mixed: ['أكتر من مواصلة', 'More than one'] });
export const incidentLabel = pick({ unsafe_contents: ['محتوى مش آمن', 'Unsafe contents'], seal_broken: ['الختم مكسور', 'Broken seal'], lost: ['ضاع', 'Lost'], damaged: ['اتبهدل', 'Damaged'], personal_safety: ['أمان شخصي', 'Personal safety'], no_show: ['ماحدش حضر', 'No show'], risk_flag: ['محتاج مراجعة', 'Needs review'], other: ['حاجة تانية', 'Something else'] });
export const failLabel = pick({ no_answer: ['ماردّش', 'No answer'], refused: ['رفض يستلم', 'Refused it'], wrong_place: ['المكان غلط', 'Wrong place'], cash_not_ready: ['الفلوس مش جاهزة', 'Cash not ready'], carrier_refused: ['اللي كان هيوصّله اعتذر', 'The carrier stepped back'], no_show: ['اللي كان هيوصّله ماجاش', 'The carrier did not come'] });
export const statusLabel = pick({
  applied: ['قدّم', 'Applied'], in_review: ['تحت المراجعة', 'In review'], verified: ['موثّق', 'Verified'], rejected: ['مرفوض', 'Rejected'], suspended: ['موقوف', 'Suspended'], pending: ['مستني', 'Pending'], active: ['شغال', 'Active'], paused: ['واقف', 'Paused'],
  open: ['مفتوح', 'Open'], closed: ['مقفول', 'Closed'], resolved: ['اتحل', 'Resolved'], investigating: ['بنراجعه', 'Investigating'], approved: ['متوافق عليه', 'Approved'], declined: ['مرفوض', 'Declined'], paid: ['اتدفع', 'Paid'], failed: ['فشل', 'Failed'],
  requested: ['مطلوب', 'Requested'], processing: ['بيتنفذ', 'Processing'], held: ['في الإيد', 'Held'], deposited: ['اتورّد', 'Deposited'], reconciled: ['اتراجع', 'Reconciled'], new: ['جديد', 'New'], contacted: ['اتكلمنا معاه', 'Contacted'],
  invited: ['معزوم', 'Invited'], removed: ['اتشال', 'Removed'], covered: ['متغطي', 'Covered'], partly_covered: ['متغطي جزئيًا', 'Partly covered'], answered: ['اترد عليه', 'Answered'], expired: ['خلص وقته', 'Expired'], taken: ['حد سبقك', 'Taken'],
  accepted: ['مقبول', 'Accepted'], refused: ['اعتذر', 'Refused'], offered: ['معروض', 'Offered'], carrying: ['شايله', 'Carrying'], done: ['خلص', 'Done'], drafted: ['بقى مسودة', 'Drafted'], needs_attention: ['محتاج تبص عليه', 'Needs attention'], delivered: ['وصل', 'Delivered'], void: ['ملغي', 'Void'],
});
export const ledgerLabel = pick({
  shipment_settled: ['حساب شحنة', 'Shipment settled'], cod_collected: ['كاش اتحصّل', 'Cash collected'], cod_deposited: ['كاش اتورّد', 'Cash deposited'], cash_collected: ['كاش اتحصّل', 'Cash collected'], cash_deposited: ['كاش اتورّد', 'Cash deposited'], payout: ['تحويل ليك', 'Payout'], claim_approved: ['تعويض', 'Claim'], payment_top_up: ['شحن رصيد', 'Top-up'], payment_subscription: ['اشتراك', 'Subscription'], reversal: ['تصحيح', 'Correction'],
});
/** One name for every reason in engines/trust.ts; a test compares the two lists. */
export const trustReason = pick({
  delivered_on_time: ['وصّلت في الميعاد', 'Delivered on time'], delivered_late: ['وصّلت متأخر', 'Delivered late'], cash_settled_on_time: ['ورّدت الكاش في وقته', 'Cash handed in on time'], reported_unsafe_parcel: ['بلاغك عن طرد مش آمن طلع صح', 'Your report of an unsafe parcel was right'],
  refused_before_pickup: ['اعتذرت قبل الاستلام', 'Stepped back before pickup'], no_show_after_accept: ['قبلت طرد وماجيتش تستلمه', 'Accepted a parcel and did not come for it'], cash_overdue: ['الكاش اتأخر معاك', 'Cash kept past its time'],
  seal_broken_at_fault: ['الختم اتكسر وهو معاك', 'Seal broken in your care'], parcel_lost_at_fault: ['طرد ضاع وهو معاك', 'Parcel lost in your care'], appeal_accepted: ['اعتراضك اتقبل', 'Appeal accepted'],
});
/** Why a shop's order could not become a draft by itself. */
const orderProblems = pick({
  processing: ['ماكملش للآخر. اعمل الشحنة بإيدك.', 'It did not finish. Create the shipment by hand.'], area_not_recognised: ['المنطقة المكتوبة في العنوان مش واضحة أو مش عندنا.', 'The area in the address is not clear, or we do not serve it.'],
  phone_not_valid: ['رقم الموبايل ناقص أو غلط.', 'The phone number is missing or wrong.'], prohibited_item: ['صنف الطلب ممنوع على الشبكة.', 'This kind of item is not allowed.'], plan_required: ['باقتك مافيهاش ربط المتاجر دلوقتي.', 'Your plan does not include shop connections right now.'],
  'invalid:cod': ['الكاش أكبر من قيمة الطرد.', 'The cash is more than the parcel is worth.'], 'invalid:destinationPointId': ['نقطة الاستلام هي نفس نقطتك، أو مقفولة.', 'The drop-off point is the same as yours, or closed.'], 'invalid:originPointId': ['نقطة التسليم بتاعتك مقفولة.', 'Your drop-off point is closed.'],
  'invalid:deadline': ['الميعاد مش مناسب.', 'The deadline does not work.'], invalid: ['فيه بيانات ناقصة أو غلط في الطلب.', 'Something in the order is missing or wrong.'], not_verified: ['شركتك لسه بتتراجع.', 'Your company is still being reviewed.'],
});
export const orderProblem = (code: string, l: Locale): string => { const text = orderProblems(code, l); return text === code ? orderProblems('invalid', l) : text; };
export const errorLabel = pick({
  unauthenticated: ['سجّل دخولك الأول.', 'Sign in first.'], forbidden: ['الصلاحية دي مش عندك.', 'You do not have access to this.'], not_found: ['مالقيناش الحاجة دي.', 'We could not find that.'], invalid: ['فيه بيانات ناقصة أو غلط.', 'Something is missing or wrong.'],
  plan_required: ['الميزة دي مش في باقتك.', 'Your plan does not include this.'],
  conflict: ['اتغيّر حاجة في نفس اللحظة. جرّب تاني.', 'Something changed at the same moment. Try again.'], offer_taken: ['حد سبقك على الطرد ده.', 'Someone else took this parcel.'], offer_closed: ['العرض ده قفل.', 'This offer has closed.'], limit_reached: ['ده أكتر من حدّك دلوقتي.', 'This is over your current limit.'],
  prohibited_item: ['الصنف ده ممنوع على الشبكة.', 'This kind of item is not allowed.'], not_verified: ['الحساب لسه بيتراجع.', 'The account is still being reviewed.'], wrong_state: ['الخطوة دي مش وقتها دلوقتي.', 'This step is not possible right now.'], not_holder: ['الطرد مش معاك دلوقتي.', 'You are not holding this parcel.'],
  seal_mismatch: ['رقم الختم مختلف. سجّلنا بلاغ، سيبه مكانه.', 'The seal number is different. We opened a report; leave it where it is.'], seal_broken: ['الختم مكسور. سجّلنا بلاغ، ماتستلمش.', 'The seal is broken. We opened a report; do not take it.'], wrong_code: ['الكود غلط.', 'The code is wrong.'],
  cash_mismatch: ['المبلغ مش مطابق.', 'The amount does not match.'], too_many_requests: ['محاولات كتير. استنى شوية.', 'Too many tries. Wait a little.'], internal: ['حصل عندنا عطل. جرّب تاني.', 'Something broke on our side. Try again.'], offline: ['مفيش نت دلوقتي.', 'You are offline.'],
  no_space: ['مفيش مكان كفاية.', 'Not enough room.'], same_party: ['مش ممكن تسلّم لنفسك.', 'You cannot hand it to yourself.'], time_reversed: ['وقت التسليم قبل اللي قبله.', 'This handover is earlier than the last one.'],
});

const refusals = pick({
  'invalid:not_issued_to_company': ['رقم الختم ده مش من أختامك، أو اتستخدم قبل كده.', 'This seal number is not one of yours, or was used before.'],
  'conflict:parcels_open': ['لسه فيه طرود شغالة. خلّصها الأول وبعدين امسح الحساب.', 'Some parcels are still open. Finish them first, then delete the account.'],
  'conflict:payout_open': ['فيه تحويل ليك لسه في السكة. استنى لما يوصل وجرّب تاني.', 'A payout to you is still on its way. Try again once it has arrived.'],
  'conflict:shop_open': ['محلك لسه شغال كنقطة استلام. كلّم الدعم يقفله معاك الأول.', 'Your shop is still a partner point. Ask support to close it with you first.'],
  'conflict:already_requested': ['طلبك وصل قبل كده ولسه بنجهّزه.', 'We already have your request and are working on it.'],
  'conflict:parcel_on_trip': ['فيه طرد على المشوار ده. خلّصه أو رجّعه الأول.', 'There is a parcel on this trip. Finish it or give it back first.'],
  'conflict:no_paper': ['لسه الشركة ما رفعتش سجل تجاري ولا بطاقة صاحبها.', 'The company has not uploaded a commercial register or its owner’s ID yet.'],
  'conflict:address_in_use': ['فيه طرد لسه هيتاخد من العنوان ده. امسحه بعد ما يمشي.', 'A parcel is still to be collected from this address. Remove it once that has left.'],
  'invalid:pickupAddressId': ['العنوان ده اتمسح أو مش في منطقة نقطتك. والعنوان مابينفعش مع محل شريك.', 'That address was removed or is not in the area of your point. An address cannot be used with a partner shop.'],
  'conflict:no_document': ['مفيش صورة بطاقة لسه.', 'There is no ID photo yet.'],
  'limit_reached:no_space': ['مفيش مكان كفاية في المشوار ده.', 'There is not enough room on this trip.'], 'limit_reached:parcel_value': ['قيمة الطرد أكبر من حد مستواك.', 'The parcel is worth more than your level allows.'],
  'limit_reached:parcel_count': ['معاك أقصى عدد طرود لمستواك.', 'You already have as many parcels as your level allows.'], 'limit_reached:cash_limit': ['ورّد الكاش اللي معاك الأول، عشان ماتعدّيش حدّك.', 'Hand in the cash you hold first, so you stay within your limit.'],
  'plan_required:network': ['شبكتك الخاصة محتاجة باقة فيها الميزة دي. جدّد باقتك أو افتح طرودك للشبكة كلها.', 'Your own network needs a plan that includes it. Renew, or open your parcels to everyone.'],
  'plan_required:api': ['الربط الحقيقي محتاج باقة فيها API. مفاتيح التجربة شغالة على أي باقة.', 'Live connections need a plan with the API. Test keys work on every plan.'], 'plan_required:capacity': ['طلب الطاقة محتاج باقة السعة.', 'Asking for capacity needs the Capacity plan.'],
  'invalid:networkGroup': ['مفيش حد في المجموعة دي دلوقتي.', 'Nobody is in this group right now.'], 'invalid:startsOn': ['اختار يوم من النهارده وبعده.', 'Choose a day from today on.'], 'invalid:endsOn': ['آخر يوم لازم يكون بعد أول يوم، وفي حدود ٩٢ يوم.', 'The last day must come after the first, within 92 days.'],
  'invalid:no_phone': ['ضيف رقم موبايلك الأول.', 'Add your phone number first.'], 'invalid:under_18': ['لازم تكون ١٨ سنة أو أكبر.', 'You must be 18 or over.'],
});
type Details = { reason?: string; field?: string; limit?: string; feature?: string; missing?: number; available?: number; amount?: number; cash?: number; min?: number; retry?: boolean; endsAt?: string };
/** What went wrong and what to do about it, using what the server sent with the refusal. */
export function explainError(code: string, details: unknown, l: Locale): string {
  const d = (typeof details === 'object' && details !== null ? details : {}) as Details, t = (ar: string, en: string): string => (l === 'ar' ? ar : en);
  if (code === 'limit_reached' && d.limit === 'wallet' && d.missing !== undefined) return t(`رصيدك مايغطيش الشحنة دي. ناقص ${money(d.missing, l)}. اشحن رصيدك وأكّدها تاني.`, `Your balance does not cover this parcel. It is short by ${money(d.missing, l)}. Top up, then confirm again.`);
  if (code === 'limit_reached' && d.limit === 'balance') return t(`المتاح للسحب دلوقتي ${money(d.available ?? 0, l)}.`, `You can take out ${money(d.available ?? 0, l)} right now.`);
  if (code === 'invalid' && d.field === 'amount' && d.min !== undefined) return t(`أقل سحب ${money(d.min, l)}، أو رصيدك كله لو أقل من كده.`, `The least you can take out is ${money(d.min, l)}, or your whole balance if it is smaller.`);
  if (code === 'seal_mismatch' && d.retry) return t('الرقم ده مش رقم الختم اللي عندنا. اقراه تاني بهدوء.', 'This is not the seal number we have. Read it again.');
  if (code === 'seal_mismatch' && d.reason) return refusals(`invalid:${d.reason}`, l);
  if (code === 'conflict' && d.reason === 'plan_running' && d.endsAt) return t(`باقتك مدفوعة لحد ${date(d.endsAt, l)}. بعدها بترجع للمجانية لوحدها.`, `Your plan is paid until ${date(d.endsAt, l)}. After that you are back on the free one by itself.`);
  if (code === 'conflict' && d.reason === 'balance_open') {
    if (d.cash) return t(`معاك كاش ${money(d.cash, l)} لازم يتورّد الأول.`, `You hold ${money(d.cash, l)} in cash. Hand it in first.`);
    return (d.amount ?? 0) > 0 ? t(`ليك ${money(d.amount!, l)}. اسحبهم كلهم الأول، أي مبلغ ينفع.`, `We owe you ${money(d.amount!, l)}. Take it all out first; any amount works.`)
      : t(`عليك ${money(Math.abs(d.amount ?? 0), l)}. سدّدهم الأول.`, `You owe ${money(Math.abs(d.amount ?? 0), l)}. Settle it first.`);
  }
  for (const part of [d.reason, d.limit, d.feature, d.field]) { const key = `${code}:${part}`; if (part && refusals(key, l) !== key) return refusals(key, l); }
  const text = errorLabel(code, l);
  return text === code ? errorLabel('internal', l) : text;
}
/** The same words in the web inbox, the app and the push. No names, places or amounts: they show on a locked screen. */
export const noticeWords: Record<string, { ar: [string, string]; en: [string, string] }> = {
  offer: { ar: ['فيه طرد على سكتك', 'شوفه براحتك. لو مش مناسب، سيبه.'], en: ['A parcel fits your trip', 'Look when you like. Skip it if it does not suit you.'] },
  sealed: { ar: ['الطرد اتختم وجاهز', 'هتلاقي المكان والميعاد في «النهارده».'], en: ['Your parcel is sealed and ready', 'The place and time are under Today.'] },
  arrived: { ar: ['الطرد وصل المحل', 'تقدر تستلمه في ميعادك.'], en: ['The parcel has reached the shop', 'You can collect it at your time.'] },
  try_again: { ar: ['ميعاد تاني للتسليم', 'المستلم هيستناك في الميعاد الجديد.'], en: ['A new time to hand it over', 'The buyer will meet you at the new time.'] },
  bring_back: { ar: ['الطرد راجع للراسل', 'افتح وشوف هترجّعه فين.'], en: ['The parcel goes back to the sender', 'Open it to see where to return it.'] },
  matched: { ar: ['حد وافق يشيل طردك', 'صوّره واختمه قبل ميعاد الاستلام.'], en: ['Someone agreed to carry your parcel', 'Photograph and seal it before pickup.'] },
  handover_failed: { ar: ['طرد ماحدش استلمه', 'قرّر: نجرّب تاني ولا يرجعلك.'], en: ['Nobody received a parcel', 'Decide: try again, or have it back.'] },
  company_verified: { ar: ['شركتك اتوثّقت', 'تقدر تبعت أول طرد.'], en: ['Your company is verified', 'You can send your first parcel.'] },
  message: { ar: ['رسالة جديدة', 'افتحها وردّ لما تفضى.'], en: ['New message', 'Open it and answer when you can.'] },
  verification_verified: { ar: ['حسابك اتوثّق', 'تقدر تبدأ من مشوارك الجاي.'], en: ['You are verified', 'You can start with your next trip.'] },
  verification_rejected: { ar: ['محتاجين صورة أوضح', 'شوف المطلوب وصوّرها تاني.'], en: ['We need a clearer photo', 'See what is missing and take it again.'] },
  appeal_accepted: { ar: ['اعتراضك اتقبل', 'مستواك رجع زي ما كان.'], en: ['Your appeal was accepted', 'Your level is back.'] },
  appeal_declined: { ar: ['ردّينا على اعتراضك', 'افتح وشوف السبب.'], en: ['We answered your appeal', 'Open it to see why.'] },
  trust_lowered: { ar: ['نقط الثقة بتاعتك قلّت', 'افتح شوف السبب، واعترض لو مش موافق.'], en: ['Your trust points went down', 'See why, and appeal if you disagree.'] },
  plan_ended: { ar: ['باقتك خلصت', 'طرودك مكمّلة. جدّد من الموقع عشان ترجع مميزات الباقة.'], en: ['Your plan has ended', 'Your parcels carry on. Renew on the website to get its features back.'] },
  seals_issued: { ar: ['أختامك اتصرفت', 'هتلاقي أرقامها جاهزة وإنت بتختم.'], en: ['Your seals are issued', 'Their numbers are ready when you seal.'] },
  seals_declined: { ar: ['طلب الأختام ماتوافقش عليه', 'كلّم الدعم لو محتاج توضيح.'], en: ['Your seal request was declined', 'Ask support if you need the reason.'] },
};
