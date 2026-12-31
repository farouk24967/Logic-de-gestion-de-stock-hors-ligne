// Smart Scan : sources supplémentaires (livres, produits généraux) et classement automatique par catégorie.
// Fonctions pures (sans réseau) pour pouvoir les tester.

export type SmartInfoBase = {
  barcode: string
  name: string
  brand: string
  quantity: string
  category: string
  image: string
  source: string
  /** Texte prêt pour le champ « notes » (ex. auteur et éditeur d'un livre). */
  detail?: string
  /** Référence fabricant / modèle (MPN), uniquement si la source la donne. */
  reference?: string
  subcategory?: string
  description?: string
  /** Informations techniques disponibles (libellé → valeur), jamais inventées. */
  specs?: Record<string, string>
}

/** Retire les entrées vides d'un objet de caractéristiques. */
export function cleanSpecs(o: Record<string, string | undefined>): Record<string, string> | undefined {
  const out: Record<string, string> = {}
  for (const [k, v] of Object.entries(o)) if (v && v.trim()) out[k] = v.trim()
  return Object.keys(out).length ? out : undefined
}

/** Catégories proposées par défaut au commerçant (il peut les modifier ou en ajouter). */
export const STANDARD_CATEGORIES: { name: string; color: string; re: RegExp }[] = [
  { name: "Livres", color: "#a855f7", re: /\b(livre|livres|book|books|roman|novel|manuel|dictionnaire|dictionary|encyclop\w*|bande dessin\w*|comics|manga|paperback|hardcover|coran|quran)\b|كتاب|مصحف|رواية/i },
  { name: "Chaussures", color: "#0ea5e9", re: /\b(chaussure|chaussures|shoe|shoes|sneaker|sneakers|trainers?|botte|bottes|boots?|sandale|sandales|sandals?|tongs?|flip-?flops?|mocassins?|loafers?|escarpins?|pantoufles?|slippers?|crampons?|cleats?)\b|\bbaskets?\b(?!-?ball)|حذاء|صندل|نعل/i },
  { name: "Vêtements", color: "#ec4899", re: /\b(v[êe]tements?|clothing|apparel|t-?shirts?|tee-?shirts?|shirts?|chemises?|pantalons?|pants|trousers|jeans?|robes?|dress|jupes?|skirts?|vestes?|jackets?|manteaux?|coats?|pulls?|sweaters?|hoodies?|sweat(shirt)?s?|shorts?|survêtements?|tracksuits?|pyjamas?|sous-v[êe]tements?|underwear|chaussettes?|socks?|maillots?|jerseys?|costumes?|suits?|cravates?|ties?|[ée]charpes?|scarfs?|scarves|gants?|gloves?|bonnets?|casquettes?|caps?|hats?|hijab|abaya|djellaba|gandoura|burnous|qamis|foulards?|ceintures?|belts?|lingerie|soutien-gorge|bras?)\b|قميص|سروال|فستان|جلابة|عباية|حجاب|جاكيت/i },
  { name: "Électroménager", color: "#f97316", re: /\b([ée]lectrom[ée]nager|appliances?|r[ée]frig[ée]rateurs?|refrigerators?|fridges?|cong[ée]lateurs?|freezers?|lave-?linge|lave linge|machines? [àa] laver|washing machines?|machines? [àa] coudre|sewing machines?|splits?|chauffe-?bain|plaques? de cuisson|cooktops?|hobs?|lave-?vaisselle|dishwashers?|fours?|ovens?|micro-?ondes|microwaves?|cuisini[èe]res?|cookers?|hottes?|bouilloires?|kettles?|grille-?pains?|toasters?|mixeurs?|blenders?|robots? (de cuisine|m[ée]nagers?|culinaires?)|food processors?|friteuses?|fryers?|aspirateurs?|vacuum|fers? [àa] repasser|irons?|ventilateurs?|fans?|climatiseurs?|air conditioners?|radiateurs?|chauffages?|heaters?|cafeti[èe]res?|coffee makers?|machines? [àa] caf[ée]|s[èe]che-?cheveux|hair dryers?|[ée]pilateurs?|rasoirs? [ée]lectriques?|shavers?|centrifugeuses?|juicers?|cuiseurs? [àa] riz|rice cookers?|multicuiseurs?|autocuiseurs?|pressure cookers?|chauffe-?eau|water heaters?|s[èe]che-?linge|tumble dryers?)\b|ثلاجة|غسالة|مكنسة|فرن|مجمد/i },
  { name: "Téléphonie & Informatique", color: "#6366f1", re: /\b(t[ée]l[ée]phones?|phones?|smartphones?|iphone|galaxy|redmi|tablettes?|tablets?|ordinateurs?|laptops?|pc portables?|claviers?|keyboards?|souris|mouse|[ée]crans?|monitors?|imprimantes?|printers?|cartouches?|toners?|cl[ée]s? usb|usb|disques? durs?|hard drives?|ssd|cartes? m[ée]moire|memory cards?|chargeurs?|chargers?|c[âa]bles?|cables?|[ée]couteurs?|headphones?|earbuds?|casques?|headsets?|routeurs?|routers?|modems?|power ?banks?|batteries? externes?|webcams?|coques?|phone cases?|airpods)\b|هاتف|حاسوب|طابعة|شاحن/i },
  { name: "Électronique", color: "#14b8a6", re: /\b([ée]lectroniques?|electronics?|t[ée]l[ée]visions?|tv|tele|smart tv|home cin[ée]ma|radios?|enceintes?|speakers?|cam[ée]ras?|drones?|appareils? photo|consoles?|manettes?|gamepads?|piles?|batteries?|ampoules? led|led|lampes? de poche|flashlights?|projecteurs?|projectors?|d[ée]codeurs?|r[ée]cepteurs?|antennes?|paraboles?)\b|تلفاز|شاشة/i },
  { name: "Fournitures scolaires", color: "#eab308", re: /\b(scolaires?|school|cartables?|backpacks?|sacs? [àa] dos|trousses?|pencil cases?|ardoises?|compas|[ée]querres?|rapporteurs?|gouaches?|aquarelles?|palettes?|p[âa]te [àa] modeler|plasticine|lunch ?box|bo[îi]te [àa] go[ûu]ter|taille-?crayons?|sharpeners?|r[èe]gles?|rulers?|cahiers?|notebooks?|copybooks?|ardoise|agenda|planner)\b|محفظة|مقلمة|دفتر/i },
  { name: "Papeterie & Bureau", color: "#84cc16", re: /\b(papeterie|stationery|stylos?|pens?|crayons?|pencils?|feutres?|markers?|surligneurs?|highlighters?|gommes?|erasers?|trombones?|paper ?clips?|agrafeuses?|staplers?|agrafes|ruban adh[ée]sif|scotch|adhesive tape|classeurs?|binders?|chemises? cartonn[ée]es?|folders?|enveloppes?|envelopes?|post-?its?|ramettes?|papier a4|copy paper|printer paper|papier d'impression|feuilles?|calculatrices?|calculators?|colles?|glue|ciseaux|scissors|perforatrices?|hole punch|tampons?|correcteurs?|white-?out|bureau|office supplies?)\b|قلم|ممحاة/i },
  { name: "Bébé & Puériculture", color: "#f472b6", re: /\b(b[ée]b[ée]s?|baby|babies|biberons?|feeding bottles?|t[ée]tines?|pacifiers?|soothers?|couches?|diapers?|nappies|poussettes?|strollers?|prams?|lait infantile|infant formula|lingettes?|wipes|si[èe]ges? auto|car seats?|pu[ée]riculture|petits pots)\b|حفاضة|رضاعة|حفاظات/i },
  { name: "Hygiène & Beauté", color: "#d946ef", re: /\b(shampoo?ings?|savons?|soaps?|gels? douche|shower gels?|body wash|dentifrices?|toothpastes?|brosses? [àa] dents|toothbrush(es)?|d[ée]odorants?|deodorants?|parfums?|perfumes?|fragrances?|cr[èe]mes?|creams?|lotions?|maquillages?|make-?up|rouges? [àa] l[èe]vres|lipsticks?|vernis|nail polish|mascara|rasoirs?|razors?|mouchoirs?|tissues?|papiers? toilette|toilet paper|cosm[ée]tiques?|cosmetics?|beauty|beaut[ée]|skin ?care|soins?|cheveux|hair|serviettes? hygi[ée]niques?|sanitary|tampons? hygi[ée]niques?|coton|cotton pads?|cotons?-?tiges?|cotton buds?|d[ée]maquillants?|henn[ée]|kohl|khol)\b|شامبو|صابون|عطر|كريم/i },
  { name: "Jouets & Jeux", color: "#f43f5e", re: /\b(jouets?|toys?|poup[ée]es?|dolls?|puzzles?|lego|peluches?|plush|stuffed|jeux? de soci[ée]t[ée]|board games?|jeux?|games?|voitures? t[ée]l[ée]command[ée]es?|rc car|figurines?|action figures?|trottinettes?|scooters?)\b|لعبة|دمية/i },
  { name: "Auto & Moto", color: "#64748b", re: /\b(huiles? moteur|motor oil|engine oil|pneus?|tires?|tyres?|batteries? (de )?voiture|car batter(y|ies)|essuie-?glaces?|wipers?|filtres? [àa] (huile|air)|oil filters?|plaquettes?|brake pads?|bougies? d'allumage|spark plugs?|antigel|coolant|liquides? de refroidissement|auto|autoradio|moto|motorcycle|helmets?|casques? moto|lave-?glace|windshield|jantes?|wheels?|rims?|amortisseurs?)\b|إطار|زيت المحرك/i },
  { name: "Bricolage & Quincaillerie", color: "#78716c", re: /\b(outils?|tools?|marteaux?|hammers?|tournevis|screwdrivers?|perceuses?|drills?|vis|screws?|clous?|nails?|boulons?|bolts?|[ée]crous|nuts?|cl[ée]s? (plates?|[àa] molette|anglaises?)|wrench(es)?|pinces?|pliers|scies?|saws?|peintures?|paints?|ciments?|cement|silicones?|c[âa]bles? [ée]lectriques?|wires?|prises?|sockets?|interrupteurs?|switch(es)?|ampoules?|bulbs?|robinets?|faucets?|taps?|tuyaux?|pipes?|cadenas|padlocks?|serrures?|locks?|[ée]chelles?|ladders?|quincaillerie|hardware|visserie|rallonges?|extension cords?|multiprises?|disjoncteurs?|fusibles?|fuses?|pinceaux?|brushes|rouleaux?|rollers?|carrelage|tiles?|plomberie|plumbing)\b|مطرقة|مفك/i },
  { name: "Sport & Loisirs", color: "#10b981", re: /\b(ballons?|footballs?|soccer|basket-?ball|handball|volley(ball)?|v[ée]los?|bicycles?|bikes?|halt[èe]res?|dumbbells?|tapis de course|treadmills?|raquettes?|rackets?|rackets?|natation|swim\w*|tentes?|camping|sacs? de couchage|sleeping bags?|fitness|yoga|gants? de boxe|boxing|maillots? de bain|lunettes? de natation|sport|sports|gym|cordes? [àa] sauter|skipping rope|p[êe]che|fishing|randonn[ée]e|hiking)\b|كرة|دراجة/i },
  { name: "Animaux", color: "#a16207", re: /\b(chiens?|dogs?|chats?|cats?|croquettes?|pet food|liti[èe]res?|litter|aquariums?|oiseaux?|birds?|animalerie|pets?|laisses?|leash|collier pour|cage)\b|حيوان/i },
  { name: "Pharmacie & Santé", color: "#ef4444", re: /\b(m[ée]dicaments?|medicines?|pharma\w*|vitamines?|vitamins?|compl[ée]ments?|supplements?|sirops?|syrups?|comprim[ée]s?|g[ée]lules?|pansements?|bandages?|plasters?|thermom[èe]tres?|thermometers?|tensiom[èe]tres?|masques? (chirurgical|m[ée]dical)\w*|surgical masks?|gels? hydro-?alcooliques?|hand sanitizers?|compresses?|seringues?|syringes?|antiseptiques?|antiseptics?|d[ée]sinfectants?|disinfectants?|premiers? secours|first aid)\b|دواء|فيتامين/i },
  { name: "Maison & Cuisine", color: "#06b6d4", re: /\b(vaisselle|dishes|dinnerware|assiettes?|plates?|verres?|glass(es)?|tasses?|cups?|mugs?|casseroles?|pots?|saucepans?|po[êe]les?|frying pans?|couverts?|cutlery|couteaux?|knives|knife|bols?|bowls?|bouteilles? isothermes?|thermos|bo[îi]tes? de conservation|tupperware|literie|bedding|draps?|sheets?|couvertures?|blankets?|oreillers?|pillows?|matelas|mattress(es)?|rideaux?|curtains?|tapis|carpets?|rugs?|coussins?|cushions?|serviettes?|towels?|d[ée]coration|decor|cadres?|frames?|lampes?|lamps?|bougies?|candles?|ustensiles?|utensils?|seaux?|buckets?|balais?|brooms?|nettoy\w*|cleaning|d[ée]tergents?|detergents?|lessive|laundry|eau de javel|bleach|[ée]ponges?|sponges?|liquide vaisselle|d[ée]sodorisants?|air fresheners?|poubelles?|trash|bins?|meubles?|furniture|chaises?|chairs?|tables?|armoires?|wardrobes?|[ée]tag[èe]res?|shelves|shelf)\b|مطبخ|صحن|كأس|فراش/i },
]

/** Alimentation (aussi proposée par défaut). */
export const FOOD_CATEGORY = { name: "Alimentation", color: "#22c55e" }
const FOOD_RE = /\b(snacks?|biscuits?|cookies?|chocolats?|chocolate|caf[ée]|coffee|th[ée]|tea|sucre|sugar|farines?|flour|huiles?|oils?|riz|rice|p[âa]tes|pasta|conserves?|canned|lait|milk|fromages?|cheese|yaourts?|yogurts?|c[ée]r[ée]ales?|cereals?|jus|juices?|eau|water|sodas?|boissons?|beverages?|drinks?|confitures?|jam|miel|honey|sauces?|[ée]pices?|spices?|sel|salt|dattes?|dates|semoule|couscous|harissa|bonbons?|candy|candies|g[âa]teaux?|cakes?|chips|pains?|bread|viandes?|meat|poulet|chicken|poissons?|fish|thon|tuna|l[ée]gumes?|vegetables?|fruits?|noix|nuts|olives?|beurre|butter|oeufs?|eggs?|margarine|mayonnaise|ketchup|vinaigre|vinegar|lev(ure|ain)|yeast|chewing-?gum|glaces?|ice cream|crackers?|wafers?|gaufrettes?)\b|حليب|سكر|قهوة|عصير|ماء|زيت/i

const ALL_CATEGORIES = [...STANDARD_CATEGORIES, { ...FOOD_CATEGORY, re: FOOD_RE }]

/** Catégories créées par défaut pour un commerce (les 4 d'origine d'Inventra + les nôtres). */
export const PRESET_CATEGORIES: { name: string; color: string }[] = [
  ...STANDARD_CATEGORIES.map(({ name, color }) => ({ name, color })),
  FOOD_CATEGORY,
]

export type SourceHint = "food" | "beauty" | "pet" | "book" | "general"

/** Devine la catégorie à partir du nom, de la marque et de la catégorie brute de la source. */
export function classify(text: string, hint: SourceHint = "general"): string {
  if (hint === "book") return "Livres"
  if (hint === "food") return FOOD_CATEGORY.name
  if (hint === "beauty") return "Hygiène & Beauté"
  if (hint === "pet") return "Animaux"
  const t = text.replace(/[_/]+/g, " ")
  for (const c of ALL_CATEGORIES) if (c.re.test(t)) return c.name
  return ""
}

export const normCat = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase()

/** Nettoie une catégorie brute de source (« en:snacks », « Home > Kitchen > Kettles ») en dernier recours. */
export function cleanCategory(raw: string): string {
  const parts = raw.split(/>|,/).map((p) => p.replace(/^[a-z]{2}:/, "").trim()).filter(Boolean)
  return (parts[0] ?? "").slice(0, 40)
}

export const isIsbn = (barcode: string) => /^97[89]\d{10}$/.test(barcode)

const s = (v: unknown) => (typeof v === "string" ? v.trim() : "")
const https = (u: string) => (u.startsWith("http://") ? "https://" + u.slice(7) : u.startsWith("https://") ? u : "")

/** Open Library : réponse de /api/books?jscmd=data (clé « ISBN:… »). */
export function parseOpenLibrary(isbn: string, json: unknown): SmartInfoBase | null {
  const rec = (json as Record<string, Record<string, unknown>> | null)?.[`ISBN:${isbn}`]
  const title = s(rec?.title)
  if (!rec || !title) return null
  const sub = s(rec.subtitle)
  const authors = ((rec.authors as { name?: string }[]) ?? []).map((a) => s(a.name)).filter(Boolean)
  const publisher = s(((rec.publishers as { name?: string }[]) ?? [])[0]?.name)
  const cover = (rec.cover as Record<string, string> | undefined) ?? {}
  return {
    barcode: isbn,
    name: sub && !title.includes(sub) ? `${title} : ${sub}` : title,
    brand: "", quantity: "", category: "Livres",
    image: https(s(cover.medium) || s(cover.small) || s(cover.large)),
    source: "Open Library",
    description: s(rec.notes) || undefined,
    specs: cleanSpecs({ Auteur: authors.join(", "), Éditeur: publisher, "Date de publication": s(rec.publish_date), Pages: rec.number_of_pages ? String(rec.number_of_pages) : "", ISBN: isbn }),
    detail: [authors.length ? `Auteur : ${authors.join(", ")}` : "", publisher ? `Éditeur : ${publisher}` : "", `ISBN : ${isbn}`].filter(Boolean).join(" · "),
  }
}

/** Google Books : réponse de /volumes?q=isbn:… */
export function parseGoogleBooks(isbn: string, json: unknown): SmartInfoBase | null {
  const v = ((json as { items?: { volumeInfo?: Record<string, unknown> }[] } | null)?.items ?? [])[0]?.volumeInfo
  const title = s(v?.title)
  if (!v || !title) return null
  const sub = s(v.subtitle)
  const authors = ((v.authors as string[]) ?? []).map(s).filter(Boolean)
  const links = (v.imageLinks as Record<string, string> | undefined) ?? {}
  return {
    barcode: isbn,
    name: sub && !title.includes(sub) ? `${title} : ${sub}` : title,
    brand: "", quantity: "", category: "Livres",
    image: https(s(links.thumbnail) || s(links.smallThumbnail)),
    source: "Google Books",
    description: s(v.description).slice(0, 600) || undefined,
    specs: cleanSpecs({ Auteur: authors.join(", "), Éditeur: s(v.publisher), "Date de publication": s(v.publishedDate), Pages: v.pageCount ? String(v.pageCount) : "", Langue: s(v.language), ISBN: isbn }),
    detail: [authors.length ? `Auteur : ${authors.join(", ")}` : "", s(v.publisher) ? `Éditeur : ${s(v.publisher)}` : "", `ISBN : ${isbn}`].filter(Boolean).join(" · "),
  }
}

/** UPCitemdb (interface d'essai) : produits généraux (électroménager, vêtements, fournitures…). */
export function parseUpcItemDb(barcode: string, json: unknown): SmartInfoBase | null {
  const it = ((json as { items?: Record<string, unknown>[] } | null)?.items ?? [])[0]
  const title = s(it?.title)
  if (!it || !title) return null
  const imgs = (it.images as string[] | undefined) ?? []
  return {
    barcode,
    name: title,
    brand: s(it.brand),
    quantity: s(it.size),
    category: s(it.category),
    image: https(s(imgs[0])),
    source: "UPCitemdb",
    reference: s(it.model) || s(it.mpn) || undefined,
    description: s(it.description).slice(0, 600) || undefined,
    specs: cleanSpecs({ Modèle: s(it.model), Couleur: s(it.color), Dimensions: s(it.dimension), Poids: s(it.weight) }),
  }
}
