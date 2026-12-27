/**
 * Adhkar : textes courants du matin et du soir.
 * Textes indicatifs : vous pouvez les modifier dans ce fichier ou demander leur remplacement par vos textes exacts.
 */
export type Session = "matin" | "soir"
export type Dhikr = { id: string; session: Session; title: string; text: string; repeat: number }

const KURSI = "اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ ۚ لَّهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ ۗ مَن ذَا الَّذِي يَشْفَعُ عِندَهُ إِلَّا بِإِذْنِهِ ۚ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ ۖ وَلَا يُحِيطُونَ بِشَيْءٍ مِّنْ عِلْمِهِ إِلَّا بِمَا شَاءَ ۚ وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالْأَرْضَ ۖ وَلَا يَئُودُهُ حِفْظُهُمَا ۚ وَهُوَ الْعَلِيُّ الْعَظِيمُ"
const IKHLAS = "قُلْ هُوَ اللَّهُ أَحَدٌ * اللَّهُ الصَّمَدُ * لَمْ يَلِدْ وَلَمْ يُولَدْ * وَلَمْ يَكُن لَّهُ كُفُوًا أَحَدٌ"
const FALAQ = "قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ * مِن شَرِّ مَا خَلَقَ * وَمِن شَرِّ غَاسِقٍ إِذَا وَقَبَ * وَمِن شَرِّ النَّفَّاثَاتِ فِي الْعُقَدِ * وَمِن شَرِّ حَاسِدٍ إِذَا حَسَدَ"
const NAS = "قُلْ أَعُوذُ بِرَبِّ النَّاسِ * مَلِكِ النَّاسِ * إِلَٰهِ النَّاسِ * مِن شَرِّ الْوَسْوَاسِ الْخَنَّاسِ * الَّذِي يُوَسْوِسُ فِي صُدُورِ النَّاسِ * مِنَ الْجِنَّةِ وَالنَّاسِ"
const SUBHAN = "سُبْحَانَ اللَّهِ وَبِحَمْدِهِ"
const TAHLIL = "لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ"

export const ADHKAR: Dhikr[] = [
  { id: "m-kursi", session: "matin", title: "Ayat al-Kursi", text: KURSI, repeat: 1 },
  { id: "m-ikhlas", session: "matin", title: "Al-Ikhlas", text: IKHLAS, repeat: 3 },
  { id: "m-falaq", session: "matin", title: "Al-Falaq", text: FALAQ, repeat: 3 },
  { id: "m-nas", session: "matin", title: "An-Nas", text: NAS, repeat: 3 },
  { id: "m-asbahna", session: "matin", title: "Le matin", text: "أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، " + TAHLIL, repeat: 1 },
  { id: "m-allahumma", session: "matin", title: "Invocation du matin", text: "اللَّهُمَّ بِكَ أَصْبَحْنَا، وَبِكَ أَمْسَيْنَا، وَبِكَ نَحْيَا، وَبِكَ نَمُوتُ، وَإِلَيْكَ النُّشُورُ", repeat: 1 },
  { id: "m-subhan", session: "matin", title: "Tasbih", text: SUBHAN, repeat: 100 },

  { id: "s-kursi", session: "soir", title: "Ayat al-Kursi", text: KURSI, repeat: 1 },
  { id: "s-ikhlas", session: "soir", title: "Al-Ikhlas", text: IKHLAS, repeat: 3 },
  { id: "s-falaq", session: "soir", title: "Al-Falaq", text: FALAQ, repeat: 3 },
  { id: "s-nas", session: "soir", title: "An-Nas", text: NAS, repeat: 3 },
  { id: "s-amsayna", session: "soir", title: "Le soir", text: "أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، " + TAHLIL, repeat: 1 },
  { id: "s-allahumma", session: "soir", title: "Invocation du soir", text: "اللَّهُمَّ بِكَ أَمْسَيْنَا، وَبِكَ أَصْبَحْنَا، وَبِكَ نَحْيَا، وَبِكَ نَمُوتُ، وَإِلَيْكَ الْمَصِيرُ", repeat: 1 },
  { id: "s-afiya", session: "soir", title: "Demande de bien-être", text: "اللَّهُمَّ إِنِّي أَسْأَلُكَ الْعَافِيَةَ فِي الدُّنْيَا وَالْآخِرَةِ", repeat: 1 },
  { id: "s-subhan", session: "soir", title: "Tasbih", text: SUBHAN, repeat: 100 },
]

export const SESSION_LABEL: Record<Session, string> = { matin: "Matin", soir: "Soir" }
