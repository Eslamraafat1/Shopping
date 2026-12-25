// Copied from website/src/lib/labels.ts by website/scripts/sync-contract.mjs. Edit it there.
import type { Locale } from '@/config/brand';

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
export const failLabel = pick({ no_answer: ['ماردّش', 'No answer'], refused: ['رفض يستلم', 'Refused it'], wrong_place: ['المكان غلط', 'Wrong place'], cash_not_ready: ['الفلوس مش جاهزة', 'Cash not ready'], carrier_refused: ['اللي كان هيوصّله اعتذر', 'The carrier stepped back'] });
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
export const trustReason = pick({ delivered_on_time: ['وصّلت في الميعاد', 'Delivered on time'], delivered_late: ['وصّلت متأخر', 'Delivered late'], reported_unsafe_parcel: ['بلّغت عن طرد مش آمن', 'Reported an unsafe parcel'], no_show: ['ماحضرتش', 'Did not show up'], seal_broken: ['ختم مكسور معاك', 'Seal broken in your care'], parcel_lost: ['طرد ضاع', 'Parcel lost'], cash_late: ['توريد كاش متأخر', 'Cash deposited late'] });
export const errorLabel = pick({
  unauthenticated: ['سجّل دخولك الأول.', 'Sign in first.'], forbidden: ['الصلاحية دي مش عندك.', 'You do not have access to this.'], not_found: ['مالقيناش الحاجة دي.', 'We could not find that.'], invalid: ['فيه بيانات ناقصة أو غلط.', 'Something is missing or wrong.'],
  conflict: ['اتغيّر حاجة في نفس اللحظة. جرّب تاني.', 'Something changed at the same moment. Try again.'], offer_taken: ['حد سبقك على الطرد ده.', 'Someone else took this parcel.'], offer_closed: ['العرض ده قفل.', 'This offer has closed.'], limit_reached: ['ده أكتر من حدّك دلوقتي.', 'This is over your current limit.'],
  prohibited_item: ['الصنف ده ممنوع على الشبكة.', 'This kind of item is not allowed.'], not_verified: ['الحساب لسه بيتراجع.', 'The account is still being reviewed.'], wrong_state: ['الخطوة دي مش وقتها دلوقتي.', 'This step is not possible right now.'], not_holder: ['الطرد مش معاك دلوقتي.', 'You are not holding this parcel.'],
  seal_mismatch: ['رقم الختم مش هو. سجّلنا بلاغ، ماتستلمش.', 'The seal number does not match. We opened a report; do not take it.'], seal_broken: ['الختم مكسور. سجّلنا بلاغ، ماتستلمش.', 'The seal is broken. We opened a report; do not take it.'], wrong_code: ['الكود غلط.', 'The code is wrong.'],
  cash_mismatch: ['المبلغ مش مطابق.', 'The amount does not match.'], too_many_requests: ['محاولات كتير. استنى شوية.', 'Too many tries. Wait a little.'], internal: ['حصل عندنا عطل. جرّب تاني.', 'Something broke on our side. Try again.'], offline: ['مفيش نت دلوقتي.', 'You are offline.'],
  no_space: ['مفيش مكان كفاية.', 'Not enough room.'], same_party: ['مش ممكن تسلّم لنفسك.', 'You cannot hand it to yourself.'], time_reversed: ['وقت التسليم قبل اللي قبله.', 'This handover is earlier than the last one.'],
});
