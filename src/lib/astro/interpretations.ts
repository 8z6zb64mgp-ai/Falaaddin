import type { L10n } from "@/lib/types";
import type { NatalChart } from "./ephemeris";
import type { Element, Modality, SignId } from "./zodiac";

export const MODALITY_NAMES: Record<Modality, L10n> = {
  cardinal: { tr: "Öncü", en: "Cardinal" },
  fixed: { tr: "Sabit", en: "Fixed" },
  mutable: { tr: "Değişken", en: "Mutable" },
};

const ELEMENT_THEMES: Record<Element, L10n> = {
  fire: {
    tr: "Haritanda Ateş elementi öne çıkıyor: harekete geçme, yaratıcılık, spontane ifade ve içsel cesaret hayatına güçlü bir yön verir.",
    en: "Fire leads your chart: initiative, creative drive, spontaneous expression and inner courage strongly shape your path.",
  },
  earth: {
    tr: "Haritanda Toprak elementi belirgin: somut sonuçlar, sabır, güvenilirlik ve adım adım inşa etme becerisi temel gücünü oluşturur.",
    en: "Earth leads your chart: tangible results, patience, dependability and building steadily form your core strength.",
  },
  air: {
    tr: "Haritanda Hava elementi baskın: iletişim, fikir alışverişi, merak ve olaylara zihinsel bir mesafeyle bakma yeteneği öne çıkar.",
    en: "Air leads your chart: communication, exchange of ideas, curiosity and mental perspective stand out strongly.",
  },
  water: {
    tr: "Haritanda Su elementi güçlü: sezgi, empati, duygusal derinlik ve görünmeyeni hissetme kapasitesi yaşam temalarını besler.",
    en: "Water leads your chart: intuition, empathy, emotional depth and sensing beneath the surface nourish your life themes.",
  },
};

const MODALITY_THEMES: Record<Modality, L10n> = {
  cardinal: {
    tr: "Öncü nitelik yoğunluğu başlatma enerjisini ve yeni yönler açma isteğini destekler.",
    en: "Strong cardinal energy supports starting initiatives and opening new directions.",
  },
  fixed: {
    tr: "Sabit nitelik yoğunluğu kararlılık, derinleşme ve başladığın işi sonuna kadar götürme gücünü vurgular.",
    en: "Strong fixed energy highlights determination, depth and seeing commitments through.",
  },
  mutable: {
    tr: "Değişken nitelik yoğunluğu uyum sağlama, esneklik ve farklı bakış açılarını birleştirme becerisini öne çıkarır.",
    en: "Strong mutable energy highlights adaptability, flexibility and weaving diverse perspectives together.",
  },
};

const VENUS_LOVE: Record<SignId, L10n> = {
  aries: {
    tr: "İlişkilerde doğrudanlık, heyecan ve canlı bir enerji ararsın.",
    en: "In love you seek directness, excitement and lively energy.",
  },
  taurus: {
    tr: "Güven, şefkat, dokunsallık ve sakin sadakat ilişkide temel ihtiyacındır.",
    en: "Trust, tenderness, sensuality and steady loyalty anchor your relationships.",
  },
  gemini: {
    tr: "Zihinsel uyum, espri ve akıcı sohbetler kalbine giden en kısa yoldur.",
    en: "Mental chemistry, wit and effortless conversation open your heart.",
  },
  cancer: {
    tr: "Duygusal bağ, koruyuculuk ve evde hissettiren bir yakınlık ön plandadır.",
    en: "Emotional closeness, care and a sense of home matter most to you.",
  },
  leo: {
    tr: "Cömertlik, sıcaklık, takdir edilmek ve kalpten paylaşım aşkta parladığın alandır.",
    en: "Generosity, warmth, appreciation and wholehearted sharing shine in love.",
  },
  virgo: {
    tr: "İlgini küçük özenli davranışlar ve pratik destekle gösterirsin.",
    en: "You express care through thoughtful gestures and practical support.",
  },
  libra: {
    tr: "Uyum, nezaket, ortak estetik ve karşılıklı saygı ilişkide önceliğindir.",
    en: "Harmony, kindness, shared beauty and mutual respect guide your love life.",
  },
  scorpio: {
    tr: "Derinlik, dürüstlük ve yüzeyin ötesine geçen güçlü bağlara çekilirsin.",
    en: "You are drawn to depth, honesty and bonds that reach beneath the surface.",
  },
  sagittarius: {
    tr: "Özgürlük alanı, ortak keşifler ve birlikte büyüyebileceğin bir partner ararsın.",
    en: "You seek breathing room, shared exploration and a partner to grow with.",
  },
  capricorn: {
    tr: "Ciddiyet, zamanla güçlenen güven ve uzun vadeli hedeflerde uyum önem taşır.",
    en: "Sincerity, trust built over time and shared long-term goals matter deeply.",
  },
  aquarius: {
    tr: "Arkadaşlık temeli, bireyselliğe saygı ve özgün düşünce bağlantıyı güçlendirir.",
    en: "Friendship, respect for individuality and original thinking deepen your bonds.",
  },
  pisces: {
    tr: "Şefkat, hayal gücü ve ruhsal yakınlık ilişkilerine romantik bir derinlik katar.",
    en: "Compassion, imagination and soulful closeness lend romantic depth to love.",
  },
};

const MARS_DRIVE: Record<SignId, L10n> = {
  aries: {
    tr: "Enerjin hızlı ve öncüdür; harekete geçmek için beklemeyi sevmezsin.",
    en: "Your drive is swift and pioneering; you prefer action over waiting.",
  },
  taurus: {
    tr: "Kararlı ve dayanıklı bir tempoyla, emin adımlarla ilerlersin.",
    en: "You move with steady, resilient momentum and deliberate steps.",
  },
  gemini: {
    tr: "Zihinsel çeviklik ve çoklu ilgi alanları motivasyonunu canlı tutar.",
    en: "Mental agility and varied interests keep your motivation alive.",
  },
  cancer: {
    tr: "Duygusal güdülerin ve koruduğun değerler eylemlerine güç verir.",
    en: "Emotional purpose and what you protect fuel your actions.",
  },
  leo: {
    tr: "Tutku, gurur ve yaratıcı ifade seni en güçlü şekilde harekete geçirir.",
    en: "Passion, pride and creative expression propel you forward.",
  },
  virgo: {
    tr: "Planlı, detaycı ve verimli çalışarak sonuç almayı tercih edersin.",
    en: "You achieve results through structured, attentive and effective effort.",
  },
  libra: {
    tr: "Adalet duygusu ve iş birliği üzerinden denge kurarak ilerlersin.",
    en: "You act through fairness, collaboration and thoughtful balance.",
  },
  scorpio: {
    tr: "Odaklandığında yüksek irade ve stratejik derinlik gösterirsin.",
    en: "When focused, you show intense willpower and strategic depth.",
  },
  sagittarius: {
    tr: "Anlam, macera ve büyük resim motivasyonunun ana kaynağıdır.",
    en: "Meaning, adventure and the big picture drive your momentum.",
  },
  capricorn: {
    tr: "Disiplin, sabır ve uzun vadeli hedeflere adanma gücün belirgindir.",
    en: "Discipline, patience and devotion to long-term goals stand out.",
  },
  aquarius: {
    tr: "Bağımsız, yenilikçi ve kolektife dokunan yollar seni harekete geçirir.",
    en: "Independent, inventive and forward-looking paths motivate you.",
  },
  pisces: {
    tr: "Sezgilerin, empatin ve ilhamın hareket biçimini yumuşakça şekillendirir.",
    en: "Intuition, empathy and inspiration gently shape how you pursue goals.",
  },
};

const SATURN_CAREER: Record<Element, L10n> = {
  fire: {
    tr: "Sorumluluk aldıkça liderlik ve özgün vizyonun olgunlaşır.",
    en: "Taking responsibility matures your leadership and original vision.",
  },
  earth: {
    tr: "Uzun vadeli yapı kurma, uzmanlık ve güvenilir sistemler kariyerde güçlü temelindir.",
    en: "Building lasting structure, mastery and reliable systems anchors your career.",
  },
  air: {
    tr: "Bilgi, iletişim, danışmanlık veya analiz gerektiren alanlarda kalıcı değer üretirsin.",
    en: "You build lasting value through knowledge, communication, advisory or analysis.",
  },
  water: {
    tr: "İnsanlara dokunan, iyileştiren veya derin kavrayış gerektiren işler seni besler.",
    en: "Work involving empathy, healing or deep insight nourishes your path.",
  },
};

export interface LifeThemesAnalysis {
  personality: L10n;
  love: L10n;
  career: L10n;
  growth: L10n;
}

export function buildLifeThemes(chart: NatalChart): LifeThemesAnalysis {
  const venus = chart.planets.find((p) => p.id === "venus")!;
  const mars = chart.planets.find((p) => p.id === "mars")!;
  const saturn = chart.planets.find((p) => p.id === "saturn")!;
  const ascTr = chart.ascendant
    ? ` Yükselen ${chart.ascendant.sign.name.tr} ise dış dünyayla ilk temasını şekillendirir.`
    : "";
  const ascEn = chart.ascendant
    ? ` Your ${chart.ascendant.sign.name.en} Ascendant shapes how you meet the outer world.`
    : "";

  return {
    personality: {
      tr: `${ELEMENT_THEMES[chart.dominantElement].tr} ${MODALITY_THEMES[chart.dominantModality].tr}${ascTr}`,
      en: `${ELEMENT_THEMES[chart.dominantElement].en} ${MODALITY_THEMES[chart.dominantModality].en}${ascEn}`,
    },
    love: {
      tr: `Venüs ${venus.sign.name.tr} burcunda: ${VENUS_LOVE[venus.sign.id].tr} Ay ${chart.moon.sign.name.tr} yerleşimi duygusal güven ihtiyacını renklendirir.`,
      en: `Venus in ${venus.sign.name.en}: ${VENUS_LOVE[venus.sign.id].en} Moon in ${chart.moon.sign.name.en} colors what feels emotionally safe.`,
    },
    career: {
      tr: `Mars ${mars.sign.name.tr} burcunda: ${MARS_DRIVE[mars.sign.id].tr} Satürn ${saturn.sign.name.tr} (${saturn.sign.element === "fire" ? "Ateş" : saturn.sign.element === "earth" ? "Toprak" : saturn.sign.element === "air" ? "Hava" : "Su"}): ${SATURN_CAREER[saturn.sign.element].tr}`,
      en: `Mars in ${mars.sign.name.en}: ${MARS_DRIVE[mars.sign.id].en} Saturn in ${saturn.sign.name.en}: ${SATURN_CAREER[saturn.sign.element].en}`,
    },
    growth: {
      tr: `Güneş ${chart.sun.sign.name.tr} burcundaki yaşam enerjini, Ay ${chart.moon.sign.name.tr} burcunun duygusal ritmiyle dengelemek iç huzurunu destekler.${!chart.timeKnown ? " Doğum saatini eklersen 12 ev üzerinden yaşam alanların da açılır." : ""}`,
      en: `Balancing your ${chart.sun.sign.name.en} Sun vitality with your ${chart.moon.sign.name.en} Moon rhythm supports inner calm.${!chart.timeKnown ? " Add your birth time to unlock the 12 houses for specific life areas." : ""}`,
    },
  };
}

export function buildDailyEnergyFromSky(
  sky: ReturnType<typeof import("./ephemeris").calculateSkyPositions>,
): {
  love: L10n;
  career: L10n;
  money: L10n;
  health: L10n;
  motivation: L10n;
  luckyHours: string;
  watchOut: L10n;
} {
  const moon = sky.find((p) => p.id === "moon")!;
  const venus = sky.find((p) => p.id === "venus")!;
  const mars = sky.find((p) => p.id === "mars")!;
  const mercury = sky.find((p) => p.id === "mercury")!;
  const retroCount = sky.filter((p) => p.retrograde).length;

  const loveMap: Record<Element, L10n> = {
    fire: {
      tr: `Venüs ${venus.sign.name.tr} etkisinde: içten bir adım ve samimi iltifat bağı canlandırabilir.`,
      en: `With Venus in ${venus.sign.name.en}: a warm gesture and sincere words can brighten connection.`,
    },
    earth: {
      tr: `Venüs ${venus.sign.name.tr} etkisinde: küçük ve tutarlı özen büyük sözlerden daha etkili.`,
      en: `With Venus in ${venus.sign.name.en}: small, steady care speaks louder than grand promises.`,
    },
    air: {
      tr: `Venüs ${venus.sign.name.tr} etkisinde: açık sohbet ve merak duyulan konular yakınlığı artırır.`,
      en: `With Venus in ${venus.sign.name.en}: open conversation and shared curiosity bring you closer.`,
    },
    water: {
      tr: `Venüs ${venus.sign.name.tr} etkisinde: dinlemek ve duyguları yargısız paylaşmak iyi gelir.`,
      en: `With Venus in ${venus.sign.name.en}: gentle listening and unguarded sharing support harmony.`,
    },
  };
  const careerMap: Record<Element, L10n> = {
    fire: {
      tr: `Mars ${mars.sign.name.tr}: ertelediğin bir girişime başlamak için güçlü momentum.`,
      en: `Mars in ${mars.sign.name.en}: strong momentum for starting a task you delayed.`,
    },
    earth: {
      tr: `Mars ${mars.sign.name.tr}: düzenli tempo ve somut planlama sonuç getirir.`,
      en: `Mars in ${mars.sign.name.en}: steady pacing and concrete planning pay off.`,
    },
    air: {
      tr: `Mars ${mars.sign.name.tr}: iş birliği, yazışma ve fikir sunumları öne çıkıyor.`,
      en: `Mars in ${mars.sign.name.en}: collaboration, messaging and pitching ideas shine.`,
    },
    water: {
      tr: `Mars ${mars.sign.name.tr}: sezginin işaret ettiği önceliklere odaklanmak verimli olabilir.`,
      en: `Mars in ${mars.sign.name.en}: focusing on what intuition highlights can be productive.`,
    },
  };
  const money: L10n = mercury.retrograde
    ? {
        tr: "Merkür retrosu nedeniyle sözleşme, abonelik ve büyük harcamaları iki kez kontrol et.",
        en: "With Mercury retrograde, double-check contracts, subscriptions and major purchases.",
      }
    : {
        tr: `Merkür ${mercury.sign.name.tr} burcunda: bütçe gözden geçirmek ve sade plan yapmak için elverişli.`,
        en: `With Mercury in ${mercury.sign.name.en}: favorable for reviewing your budget and simplifying plans.`,
      };

  const health: L10n = {
    tr: `Ay ${moon.sign.name.tr} burcunda: ${moon.sign.element === "water" ? "su tüketimi ve duygusal dinlenmeye" : moon.sign.element === "earth" ? "beslenme, esneme ve düzenli uykuya" : moon.sign.element === "fire" ? "kısa hareket ve enerji boşaltmaya" : "ekran molaları ve nefes egzersizlerine"} alan aç.`,
    en: `Moon in ${moon.sign.name.en}: make space for ${moon.sign.element === "water" ? "hydration and emotional rest" : moon.sign.element === "earth" ? "nourishment, stretching and steady sleep" : moon.sign.element === "fire" ? "light movement and releasing tension" : "screen breaks and slow breathing"}.`,
  };

  const luckyHours =
    moon.sign.element === "fire"
      ? "10:30–12:00 · 16:30–18:00"
      : moon.sign.element === "earth"
        ? "09:00–11:00 · 15:00–17:00"
        : moon.sign.element === "air"
          ? "11:00–13:00 · 18:00–19:30"
          : "08:30–10:00 · 20:00–21:30";

  const watchOut: L10n =
    retroCount >= 2
      ? {
          tr: `Gökyüzünde ${retroCount} gezegen retroda: acele kararlardan kaçın, eski işleri tamamlamak daha akıcı.`,
          en: `${retroCount} planets are currently retrograde: avoid rushing decisions; finishing open loops flows better.`,
        }
      : mercury.retrograde
        ? {
            tr: "İletişimde yanlış anlaşılmalara karşı mesajlarını göndermeden önce bir kez daha oku.",
            en: "Guard against misunderstandings by rereading important messages before sending.",
          }
        : {
            tr: `Ay ${moon.sign.name.tr} etkisindeyken ani tepkiler yerine kısa bir duraklama daha net kararlar getirir.`,
            en: `Under the ${moon.sign.name.en} Moon, pausing briefly before reacting brings clearer choices.`,
          };

  const motivation: L10n = {
    tr: `Bugün ${moon.sign.name.tr} Ay'ının ritmiyle tek bir net niyet seç: küçük ama bilinçli bir adım, günün yönünü değiştirir.`,
    en: `With today's ${moon.sign.name.en} Moon, choose one clear intention: one small, deliberate step shapes the day.`,
  };

  return {
    love: loveMap[venus.sign.element],
    career: careerMap[mars.sign.element],
    money,
    health,
    motivation,
    luckyHours,
    watchOut,
  };
}
