import type { L10n } from "@/lib/types";

export interface TarotCard {
  id: number;
  numeral: string;
  name: L10n;
  upright: L10n;
  reversed: L10n;
  question: L10n;
}

const c = (
  id: number,
  numeral: string,
  nameTr: string,
  nameEn: string,
  upTr: string,
  upEn: string,
  revTr: string,
  revEn: string,
  qTr: string,
  qEn: string,
): TarotCard => ({
  id,
  numeral,
  name: { tr: nameTr, en: nameEn },
  upright: { tr: upTr, en: upEn },
  reversed: { tr: revTr, en: revEn },
  question: { tr: qTr, en: qEn },
});

/** Major Arcana with traditional keyword meanings, phrased as reflection rather than prediction. */
export const MAJOR_ARCANA: readonly TarotCard[] = [
  c(
    0,
    "0",
    "Deli",
    "The Fool",
    "Yeni bir başlangıç, merak ve hafiflik. Bilmediğin bir yola güvenle adım atma isteği.",
    "A new beginning, curiosity and lightness. The wish to step onto an unknown path with trust.",
    "Düşünmeden atılma ya da ilk adımı sürekli erteleme. Riski tartmak için bir duraklama.",
    "Leaping without thought, or forever postponing the first step. A pause to weigh the risk.",
    "Hangi başlangıç için hazır olmayı bekliyorsun?",
    "Which beginning are you waiting to feel ready for?",
  ),
  c(
    1,
    "I",
    "Büyücü",
    "The Magician",
    "Elindeki araçların farkına varma, niyet ve odak. Fikri eyleme dökme gücü.",
    "Awareness of the tools you hold, intention and focus. The power to turn an idea into action.",
    "Dağınık enerji ya da yeteneğini küçümseme. Niyet ile eylem arasındaki boşluk.",
    "Scattered energy or underrating your skill. A gap between intention and action.",
    "Zaten sahip olduğun hangi beceriyi kullanmıyorsun?",
    "Which skill you already have are you not using?",
  ),
  c(
    2,
    "II",
    "Azize",
    "The High Priestess",
    "Sezgi, sessizlik ve iç bilgi. Cevabı dışarıda aramadan önce içeri bakma daveti.",
    "Intuition, silence and inner knowing. An invitation to look within before searching outside.",
    "İç sesini bastırma ya da sırları fazla taşıma. Gürültüde kaybolan bir his.",
    "Muffling your inner voice or carrying secrets too long. A feeling lost in the noise.",
    "Sezgin sana ne söylüyor ve onu neden duymazdan geliyorsun?",
    "What is your intuition saying, and why are you ignoring it?",
  ),
  c(
    3,
    "III",
    "İmparatoriçe",
    "The Empress",
    "Bolluk, şefkat ve yaratıcılık. Kendine ve başkalarına özen gösterme.",
    "Abundance, tenderness and creativity. Caring for yourself and others.",
    "Kendini ihmal etme ya da başkalarını fazla kollama. Yaratıcılıkta tıkanma.",
    "Neglecting yourself or over-caring for others. A creative block.",
    "Bugün kendine nasıl bakım verebilirsin?",
    "How could you care for yourself today?",
  ),
  c(
    4,
    "IV",
    "İmparator",
    "The Emperor",
    "Yapı, sorumluluk ve sınırlar. Düzen kurarak güven yaratma.",
    "Structure, responsibility and boundaries. Creating safety by building order.",
    "Katılık, kontrol ihtiyacı ya da otoriteyle çatışma.",
    "Rigidity, a need for control, or conflict with authority.",
    "Hayatında hangi alan daha net bir sınıra ihtiyaç duyuyor?",
    "Which area of your life needs a clearer boundary?",
  ),
  c(
    5,
    "V",
    "Aziz",
    "The Hierophant",
    "Gelenek, öğrenme ve rehberlik. Paylaşılan değerlerde anlam bulma.",
    "Tradition, learning and guidance. Finding meaning in shared values.",
    "Kalıpları sorgulama, kendi yolunu çizme isteği.",
    "Questioning convention, the wish to draw your own path.",
    "Hangi kural sana hâlâ hizmet ediyor, hangisi etmiyor?",
    "Which rule still serves you, and which no longer does?",
  ),
  c(
    6,
    "VI",
    "Âşıklar",
    "The Lovers",
    "Bağ, uyum ve değerlere dayalı bir seçim. Kalbin ve aklın aynı yöne bakması.",
    "Connection, harmony and a choice rooted in values. Heart and mind facing the same way.",
    "Kararsızlık ya da değerlerle çelişen bir seçim. İletişimde kopukluk.",
    "Indecision or a choice at odds with your values. A break in communication.",
    "Bu seçimde hangi değerin belirleyici olmasını istersin?",
    "Which value do you want to guide this choice?",
  ),
  c(
    7,
    "VII",
    "Savaş Arabası",
    "The Chariot",
    "Kararlılık, yön ve irade. Zıt çeken güçleri aynı hedefe yöneltme.",
    "Determination, direction and will. Steering opposing pulls towards one goal.",
    "Yön kaybı ya da zorlayarak ilerleme. Dizginleri gevşetme ihtiyacı.",
    "Loss of direction or pushing by force. A need to loosen the reins.",
    "Seni ileri taşıyan şey ne, seni geri çeken ne?",
    "What carries you forward, and what pulls you back?",
  ),
  c(
    8,
    "VIII",
    "Güç",
    "Strength",
    "Sakin cesaret, sabır ve şefkatli güç. Zorluğu yumuşaklıkla karşılama.",
    "Quiet courage, patience and gentle strength. Meeting difficulty with softness.",
    "Kendinden şüphe ya da bastırılmış öfke. Enerjinin tükenmesi.",
    "Self-doubt or bottled anger. Energy running low.",
    "Nerede güç yerine yumuşaklık daha çok işe yarar?",
    "Where would gentleness serve better than force?",
  ),
  c(
    9,
    "IX",
    "Ermiş",
    "The Hermit",
    "İçe dönüş, yalnızlıkta netlik ve kendi ışığını takip etme.",
    "Turning inward, clarity in solitude and following your own light.",
    "Yalıtılmışlık ya da yalnız kalmaktan kaçınma.",
    "Isolation, or avoiding time alone.",
    "Sessizlikte duymaktan çekindiğin ne var?",
    "What do you hesitate to hear in the quiet?",
  ),
  c(
    10,
    "X",
    "Kader Çarkı",
    "Wheel of Fortune",
    "Değişim, döngüler ve dönüm noktası. Kontrol edemediklerini kabul etme.",
    "Change, cycles and a turning point. Accepting what you cannot control.",
    "Değişime direnme ya da tekrar eden bir döngüde sıkışma.",
    "Resisting change or being caught in a repeating cycle.",
    "Hangi döngü kendini tekrar ediyor?",
    "Which cycle keeps repeating?",
  ),
  c(
    11,
    "XI",
    "Adalet",
    "Justice",
    "Denge, dürüstlük ve sorumluluk alma. Sebep ile sonucu açıkça görme.",
    "Balance, honesty and taking responsibility. Seeing cause and effect clearly.",
    "Kendine karşı dürüst olmama ya da haksızlık duygusu.",
    "Not being honest with yourself, or a sense of unfairness.",
    "Bu durumda senin payına düşen ne?",
    "What is your part in this situation?",
  ),
  c(
    12,
    "XII",
    "Asılan Adam",
    "The Hanged Man",
    "Duraklama, teslimiyet ve farklı bir bakış açısı. Beklemenin öğrettikleri.",
    "A pause, surrender and a different point of view. What waiting teaches.",
    "Oyalanma ya da gereksiz fedakârlık. Bırakmakta zorlanma.",
    "Stalling or needless sacrifice. Difficulty letting go.",
    "Duruma tersinden bakarsan ne görürsün?",
    "What do you see if you look at it upside down?",
  ),
  c(
    13,
    "XIII",
    "Ölüm",
    "Death",
    "Bir dönemin kapanışı ve dönüşüm. Yeniye yer açmak için eskiyi bırakma. Kelime anlamıyla ölüm değildir.",
    "The close of a chapter and transformation. Releasing the old to make room for the new. It does not mean literal death.",
    "Bitmiş bir şeye tutunma ya da değişimden korkma.",
    "Clinging to something finished, or fearing change.",
    "Neyi geride bırakmaya hazırsın?",
    "What are you ready to leave behind?",
  ),
  c(
    14,
    "XIV",
    "Denge",
    "Temperance",
    "Ölçülülük, sabır ve uyumlu karışım. Uçlar arasında orta yolu bulma.",
    "Moderation, patience and a harmonious blend. Finding the middle way between extremes.",
    "Aşırılık ya da dengesizlik. Aceleyle karıştırılan şeyler.",
    "Excess or imbalance. Things mixed in haste.",
    "Hayatında hangi iki şeyi daha iyi dengeleyebilirsin?",
    "Which two things in your life could you balance better?",
  ),
  c(
    15,
    "XV",
    "Şeytan",
    "The Devil",
    "Bağımlılıklar, alışkanlıklar ve kendi koyduğun sınırlar. Seni neyin bağladığını görme.",
    "Attachments, habits and limits you set yourself. Seeing what binds you.",
    "Bir bağdan kurtulma ve gücünü geri alma.",
    "Breaking free of a tie and taking your power back.",
    "Hangi alışkanlık seni olduğundan küçük tutuyor?",
    "Which habit keeps you smaller than you are?",
  ),
  c(
    16,
    "XVI",
    "Kule",
    "The Tower",
    "Ani bir farkındalık ve sarsılan yapılar. Sağlam olmayanın çözülmesi.",
    "A sudden realisation and shaken structures. What was not solid coming apart.",
    "Kaçınılmaz bir değişimi erteleme ya da sarsıntıdan sonra toparlanma.",
    "Putting off an inevitable change, or recovering after upheaval.",
    "Hangi yapı artık seni taşımıyor?",
    "Which structure no longer holds you?",
  ),
  c(
    17,
    "XVII",
    "Yıldız",
    "The Star",
    "Umut, yenilenme ve sakin bir güven. Zor bir dönemden sonra gelen ferahlık.",
    "Hope, renewal and calm trust. The relief that follows a hard stretch.",
    "Cesaretin kırılması ya da umudu dışarıda arama.",
    "Discouragement, or looking for hope outside yourself.",
    "Sana umut veren küçük şey ne?",
    "What small thing gives you hope?",
  ),
  c(
    18,
    "XVIII",
    "Ay",
    "The Moon",
    "Belirsizlik, sezgi ve bilinçaltı. Her şeyin göründüğü gibi olmayabileceği bir alacakaranlık.",
    "Uncertainty, intuition and the subconscious. A twilight where things may not be as they seem.",
    "Korkuların dağılması ve netliğin geri gelmesi.",
    "Fears lifting and clarity returning.",
    "Korkun sana neyi göstermeye çalışıyor?",
    "What is your fear trying to show you?",
  ),
  c(
    19,
    "XIX",
    "Güneş",
    "The Sun",
    "Neşe, canlılık ve açıklık. Kendin gibi olmanın rahatlığı.",
    "Joy, vitality and openness. The ease of being yourself.",
    "Geçici bir bulut ya da neşeyi erteleme.",
    "A passing cloud, or putting joy off.",
    "Seni en çok ne canlı hissettiriyor?",
    "What makes you feel most alive?",
  ),
  c(
    20,
    "XX",
    "Mahkeme",
    "Judgement",
    "Uyanış, kendini değerlendirme ve bir çağrıyı duyma.",
    "Awakening, self-assessment and hearing a call.",
    "Kendini sert yargılama ya da çağrıyı görmezden gelme.",
    "Judging yourself harshly, or ignoring the call.",
    "Kendini neyden affetmen gerekiyor?",
    "What do you need to forgive yourself for?",
  ),
  c(
    21,
    "XXI",
    "Dünya",
    "The World",
    "Tamamlanma, bütünlük ve bir döngünün kapanışı. Emeğin karşılığını görme.",
    "Completion, wholeness and a cycle closing. Seeing the fruit of your effort.",
    "Yarım kalan bir iş ya da kapanışı erteleme.",
    "Unfinished business, or delaying closure.",
    "Hangi döngüyü tamamlamak üzeresin?",
    "Which cycle are you about to complete?",
  ),
];

export interface DrawnCard {
  card: TarotCard;
  reversed: boolean;
}

/** Uniform random integer in [0, max) from the platform CSPRNG. */
function randomInt(max: number): number {
  const buf = new Uint32Array(1);
  const limit = Math.floor(0xffffffff / max) * max;
  let n: number;
  do {
    crypto.getRandomValues(buf);
    n = buf[0] ?? 0;
  } while (n >= limit);
  return n % max;
}

/** Draws distinct cards. Call from an event handler, never during render. */
export function drawCards(count: 1 | 3): DrawnCard[] {
  const deck = [...MAJOR_ARCANA];
  const out: DrawnCard[] = [];
  for (let i = 0; i < count; i++) {
    const [card] = deck.splice(randomInt(deck.length), 1);
    if (card) out.push({ card, reversed: randomInt(4) === 0 });
  }
  return out;
}
