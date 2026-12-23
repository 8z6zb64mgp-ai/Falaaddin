import type { L10n, Locale } from "@/lib/types";

export interface DreamSymbol {
  id: string;
  name: L10n;
  keywords: Record<Locale, readonly string[]>;
  meaning: L10n;
  question: L10n;
}

// Common dream motifs with widely used reflective associations. Not predictions.
export const DREAM_SYMBOLS: readonly DreamSymbol[] = [
  {
    id: "water",
    name: { tr: "Su", en: "Water" },
    keywords: {
      tr: ["su", "suda", "suya", "deniz", "okyanus", "nehir", "dalga", "yağmur", "sel"],
      en: ["water", "sea", "ocean", "river", "lake", "wave", "rain", "flood"],
    },
    meaning: {
      tr: "Su çoğu zaman duyguları simgeler: durgunsa huzuru, dalgalıysa taşan hisleri düşündürür.",
      en: "Water often stands for feelings: calm water suggests ease, rough water feelings that overflow.",
    },
    question: {
      tr: "Son günlerde hangi duygu seni taşıyor ya da zorluyor?",
      en: "Which feeling has been carrying or straining you lately?",
    },
  },
  {
    id: "falling",
    name: { tr: "Düşmek", en: "Falling" },
    keywords: {
      tr: ["düştüm", "düşüyor", "düşerken", "düşüş", "uçurum"],
      en: ["fall", "fell", "falling", "cliff"],
    },
    meaning: {
      tr: "Düşme rüyaları kontrolü kaybetme hissiyle ya da bir desteğin eksikliğiyle ilişkilendirilir.",
      en: "Dreams of falling are linked with a sense of losing control or of missing support.",
    },
    question: {
      tr: "Hayatında nerede ayağının altındaki zemin kaymış gibi hissediyorsun?",
      en: "Where in your life does the ground feel as if it has shifted?",
    },
  },
  {
    id: "flying",
    name: { tr: "Uçmak", en: "Flying" },
    keywords: {
      tr: ["uçtum", "uçuyor", "uçmak", "uçarken", "kanat"],
      en: ["fly", "flew", "flying", "wing"],
    },
    meaning: {
      tr: "Uçmak özgürlük, hafifleme ya da bir duruma yukarıdan bakma isteğini çağrıştırır.",
      en: "Flying evokes freedom, lightness or the wish to see a situation from above.",
    },
    question: { tr: "Neyden özgürleşmek istiyorsun?", en: "What do you want to be free of?" },
  },
  {
    id: "teeth",
    name: { tr: "Diş", en: "Teeth" },
    keywords: { tr: ["diş", "dişim", "dişler"], en: ["tooth", "teeth"] },
    meaning: {
      tr: "Diş rüyaları sıklıkla görünüş, kendini ifade etme ya da bir şeyi kaybetme kaygısıyla bağdaştırılır.",
      en: "Teeth dreams are often tied to worries about appearance, self-expression or losing something.",
    },
    question: {
      tr: "Söylemek isteyip de söyleyemediğin bir şey var mı?",
      en: "Is there something you want to say but haven't?",
    },
  },
  {
    id: "chase",
    name: { tr: "Kovalanmak", en: "Being chased" },
    keywords: {
      tr: ["kovala", "kaçıyor", "kaçtım", "kaçarken", "peşimde"],
      en: ["chase", "chased", "chasing", "escape", "running"],
    },
    meaning: {
      tr: "Kovalanmak, yüzleşmekten kaçındığın bir duyguyu ya da ertelenen bir konuyu işaret edebilir.",
      en: "Being chased may point to a feeling you avoid facing, or a matter you keep postponing.",
    },
    question: {
      tr: "Dönüp baksan, seni kovalayan şey sana ne söylerdi?",
      en: "If you turned around, what would the thing chasing you say?",
    },
  },
  {
    id: "house",
    name: { tr: "Ev", en: "House" },
    keywords: { tr: ["ev", "evim", "evde", "evin", "oda", "odada"], en: ["house", "home", "room"] },
    meaning: {
      tr: "Ev çoğunlukla benliğin simgesidir; odalar hayatının farklı yönlerini temsil edebilir.",
      en: "A house is often a symbol of the self; its rooms may stand for different sides of your life.",
    },
    question: {
      tr: "Rüyadaki ev sana güvenli mi, yabancı mı hissettirdi?",
      en: "Did the house in the dream feel safe or strange?",
    },
  },
  {
    id: "snake",
    name: { tr: "Yılan", en: "Snake" },
    keywords: { tr: ["yılan"], en: ["snake", "serpent"] },
    meaning: {
      tr: "Yılan hem korkuyu hem dönüşümü simgeler; deri değiştirmek gibi yenilenmeyi de çağrıştırır.",
      en: "The snake stands for both fear and transformation; like shedding skin, it also evokes renewal.",
    },
    question: {
      tr: "Hayatında neyi geride bırakıp yenilenmek istiyorsun?",
      en: "What do you want to shed and renew in your life?",
    },
  },
  {
    id: "ending",
    name: { tr: "Bitiş", en: "Ending" },
    keywords: {
      tr: ["ölüm", "öldü", "ölmüş", "cenaze"],
      en: ["death", "died", "dying", "funeral"],
    },
    meaning: {
      tr: "Rüyada ölüm genellikle gerçek bir kaybı değil, bir dönemin kapanışını ya da değişimi simgeler.",
      en: "Death in a dream usually stands not for a real loss but for a chapter closing or for change.",
    },
    question: {
      tr: "Hayatında hangi dönem kapanıyor?",
      en: "Which chapter of your life is closing?",
    },
  },
  {
    id: "exam",
    name: { tr: "Sınav", en: "Exam" },
    keywords: { tr: ["sınav", "okul", "öğretmen"], en: ["exam", "test", "school", "teacher"] },
    meaning: {
      tr: "Sınav rüyaları değerlendirilme kaygısı ya da hazır olmama hissiyle ilişkilidir.",
      en: "Exam dreams relate to worry about being judged or a feeling of not being ready.",
    },
    question: {
      tr: "Kendini kimin ölçütleriyle değerlendiriyorsun?",
      en: "By whose standards are you measuring yourself?",
    },
  },
  {
    id: "baby",
    name: { tr: "Bebek", en: "Baby" },
    keywords: { tr: ["bebek", "hamile"], en: ["baby", "pregnant"] },
    meaning: {
      tr: "Bebek yeni bir başlangıcı, filizlenen bir fikri ya da özen isteyen bir yanını simgeleyebilir.",
      en: "A baby may stand for a new beginning, a budding idea or a side of you that needs care.",
    },
    question: {
      tr: "İçinde büyümeye başlayan yeni şey ne?",
      en: "What new thing has begun to grow in you?",
    },
  },
  {
    id: "journey",
    name: { tr: "Yolculuk", en: "Journey" },
    keywords: {
      tr: ["yol", "yolda", "yolculuk", "araba", "tren", "otobüs"],
      en: ["road", "journey", "travel", "train", "car", "bus"],
    },
    meaning: {
      tr: "Yollar ve taşıtlar hayatındaki yönü ve ilerleme hızını düşündürür.",
      en: "Roads and vehicles bring to mind your direction in life and the pace of your progress.",
    },
    question: {
      tr: "Direksiyonda kim vardı ve bu sana ne anlatıyor?",
      en: "Who was at the wheel, and what does that tell you?",
    },
  },
  {
    id: "lost",
    name: { tr: "Kaybolmak", en: "Being lost" },
    keywords: { tr: ["kayboldum", "kaybolmuş", "kaybettim"], en: ["lost"] },
    meaning: {
      tr: "Kaybolmak, bir kararda yönünü bulmakta zorlandığın bir dönemi yansıtabilir.",
      en: "Being lost may reflect a period when you find it hard to get your bearings on a decision.",
    },
    question: {
      tr: "Şu an hangi konuda bir pusulaya ihtiyacın var?",
      en: "On what matter do you need a compass right now?",
    },
  },
  {
    id: "fire",
    name: { tr: "Ateş", en: "Fire" },
    keywords: { tr: ["ateş", "yangın", "alev"], en: ["fire", "flame", "burning"] },
    meaning: {
      tr: "Ateş tutkuyu, öfkeyi ya da arınmayı simgeleyebilir; neyi yaktığı önemlidir.",
      en: "Fire may stand for passion, anger or cleansing; what it burns matters.",
    },
    question: { tr: "İçinde hangi duygu harlanıyor?", en: "Which feeling is flaring up in you?" },
  },
];

/** Finds dictionary symbols mentioned in the dream text (checks both languages). */
export function matchDreamSymbols(text: string): DreamSymbol[] {
  const words = text
    .toLocaleLowerCase("tr")
    .split(/[^\p{L}]+/u)
    .filter(Boolean);
  return DREAM_SYMBOLS.filter((symbol) =>
    [...symbol.keywords.tr, ...symbol.keywords.en].some((k) =>
      words.some((w) => w === k || (k.length >= 4 && w.startsWith(k))),
    ),
  );
}
