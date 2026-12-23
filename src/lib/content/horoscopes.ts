import type { Element, SignId } from "@/lib/astro/zodiac";
import type { L10n } from "@/lib/types";

// Sample editorial copy. It is written per sign / element as placeholder content
// and is always shown with an "example" label: it is not derived from today's
// planetary positions. Real content comes from editorial_content once connected.

export const SAMPLE_DAILY: Record<SignId, L10n> = {
  aries: {
    tr: "Hızın bugün en büyük kozun olabilir; yine de bir konuda cevap vermeden önce bir nefes al. Sabır, enerjini dağıtmak yerine yönlendirmene yardım eder.",
    en: "Your pace may be your best card today; still, take a breath before answering on one matter. Patience helps you direct your energy instead of scattering it.",
  },
  taurus: {
    tr: "Küçük bir konfor alanı yaratmak iyi gelebilir. Ertelediğin pratik bir işi tamamlamak, zihninde beklenenden fazla yer açar.",
    en: "Making a small pocket of comfort may do you good. Finishing a practical task you've put off clears more room in your mind than you expect.",
  },
  gemini: {
    tr: "Merakın açık; bir sohbet yeni bir fikri tetikleyebilir. Hepsini aynı anda yapmak yerine birini seçmeyi dene.",
    en: "Your curiosity is wide open; a conversation may spark a new idea. Try choosing one thing rather than doing them all at once.",
  },
  cancer: {
    tr: "Yakınlarınla küçük bir temas kalbini yumuşatabilir. Kendi ihtiyaçlarını da listeye eklemeyi unutma.",
    en: "A small moment with those close to you may soften your heart. Remember to put your own needs on the list too.",
  },
  leo: {
    tr: "Görünür olmak sana iyi geliyor; bugün bir başkasını da sahneye davet etmeyi düşün. Cömertlik ışığını büyütür.",
    en: "Being seen suits you; today, consider inviting someone else onto the stage as well. Generosity makes your light larger.",
  },
  virgo: {
    tr: "Ayrıntılardaki ustalığın işe yarar, ama mükemmel olmayan bir sonucu da yeterli saymayı dene.",
    en: "Your skill with detail is useful, but try letting an imperfect result be enough.",
  },
  libra: {
    tr: "Dengeyi ararken kendi tercihini de söyle. Net bir cümle, uzun bir uzlaşmadan daha nazik olabilir.",
    en: "While you look for balance, state your own preference too. One clear sentence can be kinder than a long compromise.",
  },
  scorpio: {
    tr: "Derine bakma isteğin güçlü. Her şeyi çözmek zorunda değilsin; bazı sorular bekleyebilir.",
    en: "Your urge to look deeper is strong. You don't have to solve everything; some questions can wait.",
  },
  sagittarius: {
    tr: "Ufkun genişlemek istiyor. Küçük bir keşif, uzak bir plan kadar tatmin edici olabilir.",
    en: "Your horizon wants to widen. A small discovery can satisfy as much as a distant plan.",
  },
  capricorn: {
    tr: "Hedeflerine odaklısın; bugün ilerlemeyi ölçmek yerine fark etmeyi dene. Dinlenmek de planın parçası.",
    en: "You're focused on your goals; today, try noticing progress instead of measuring it. Rest is part of the plan.",
  },
  aquarius: {
    tr: "Farklı bir bakış açısı getiriyorsun. Fikrini paylaşırken karşındakinin temposuna da alan bırak.",
    en: "You bring a different point of view. As you share your idea, leave room for the other person's pace.",
  },
  pisces: {
    tr: "Sezgilerin canlı. Hayal gücüne küçük bir çıkış yolu ver: bir not, bir çizim, bir melodi.",
    en: "Your intuition is vivid. Give your imagination a small outlet: a note, a sketch, a melody.",
  },
};

export const SAMPLE_WEEKLY: Record<Element, L10n> = {
  fire: {
    tr: "Bu hafta enerjini tek bir hedefe toplamak, birçok şeye birden başlamaktan daha doyurucu olabilir. Hafta ortasında hızını düşürüp ne için koştuğunu hatırla; hafta sonuna doğru paylaştığın bir heves başkalarına da ilham verebilir.",
    en: "This week, gathering your energy on one goal may satisfy more than starting many things at once. Midweek, slow down and remember what you're running for; towards the weekend, an enthusiasm you share may inspire others too.",
  },
  earth: {
    tr: "Haftanın teması istikrar. Küçük, tekrarlanan adımlar büyük bir hamleden daha çok iş görür. Bedeninin ritmini dinle; bir akşamı yalnızca dinlenmeye ayırmak verimini artırabilir.",
    en: "The theme of the week is steadiness. Small, repeated steps do more than one big move. Listen to your body's rhythm; setting one evening aside purely for rest may lift your output.",
  },
  air: {
    tr: "Fikirler ve sohbetler bu hafta öne çıkıyor. Duyduklarını hemen karara çevirmek yerine not al; hafta sonunda hangisinin hâlâ heyecan verdiğine bak.",
    en: "Ideas and conversations come forward this week. Rather than turning what you hear straight into decisions, take notes; at the weekend, see which one still excites you.",
  },
  water: {
    tr: "Duygusal dalgalar bu hafta bilgi taşıyor. Ne hissettiğini adlandırmak yükünü hafifletebilir. Güvendiğin biriyle açık bir konuşma, içinde tuttuğun bir düğümü gevşetebilir.",
    en: "Emotional tides carry information this week. Naming what you feel may lighten the load. An open talk with someone you trust may loosen a knot you've been holding.",
  },
};

export const SAMPLE_MONTHLY: Record<Element, L10n> = {
  fire: {
    tr: "Bu ay, başlattıklarını sürdürme sanatını çalışıyorsun. İlk haftalar yeni fikirlere açık; ayın ortası sabır istiyor. Ay sonuna doğru neyin gerçekten sana ait olduğu netleşebilir. Kendine sor: bu hevesi üç ay sonra da taşımak ister miyim?",
    en: "This month you practise the art of sustaining what you start. The first weeks are open to new ideas; mid-month asks for patience. Towards the end, what is truly yours may become clear. Ask yourself: would I still want to carry this enthusiasm three months from now?",
  },
  earth: {
    tr: "Bu ayın geniş resmi: temeli sağlamlaştırmak. Kaynaklarını, zamanını ve enerjini nereye harcadığına bakmak için iyi bir dönem. Ayın ikinci yarısında küçük bir sadeleşme büyük bir ferahlık getirebilir.",
    en: "The wider picture this month: firming up the foundation. A good period for looking at where your resources, time and energy go. In the second half, a small simplification may bring great relief.",
  },
  air: {
    tr: "Bu ay bağlantılar ve öğrenme ön planda. Yeni bir konuya merak sarabilir, eski bir arkadaşla yeniden konuşabilirsin. Ay sonuna doğru çok seçenek arasından birini seçmek, zihnini dinlendirir.",
    en: "Connections and learning lead this month. You may grow curious about a new subject or speak again with an old friend. Towards the end, choosing one among many options rests the mind.",
  },
  water: {
    tr: "Bu ay iç dünyana alan açmanı istiyor. Ayın başı duyguları yüzeye çıkarabilir; ortası onları anlamlandırmak için uygun. Sınır koymak, bu ayın en şefkatli hareketi olabilir.",
    en: "This month asks you to make room for your inner world. Its start may bring feelings to the surface; the middle suits making sense of them. Setting a boundary may be the kindest act of the month.",
  },
};

export const SAMPLE_GENERAL: L10n = {
  tr: "Bugün kendine birkaç sakin dakika ayır. Gün içinde seni neyin yorduğunu ve neyin beslediğini fark etmek, yarını planlamaktan daha değerli olabilir.",
  en: "Set aside a few quiet minutes for yourself today. Noticing what tires you and what nourishes you may be worth more than planning tomorrow.",
};
