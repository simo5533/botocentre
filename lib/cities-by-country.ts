/**
 * Villes par pays pour le transport (regroupement par ville).
 * Utilisé selon la localisation active (paramètre admin).
 * Codes ISO 3166-1 alpha-2.
 */

const VILLES_MA = [
  "Agadir", "Aït Melloul", "Azrou", "Béni Mellal", "Berkane", "Berrechid",
  "Bouskoura", "Casablanca", "Chefchaouen", "Dakhla", "El Jadida", "Errachidia",
  "Essaouira", "Fès", "Fnideq", "Guelmim", "Inezgane", "Kénitra", "Khouribga",
  "Ksar El Kébir", "Laâyoune", "Larache", "Marrakech", "Martil", "M'diq",
  "Meknès", "Midelt", "Mohammedia", "Nador", "Ouarzazate", "Oued Zem",
  "Oujda", "Rabat", "Safi", "Salé", "Sefrou", "Settat", "Sidi Bennour",
  "Sidi Kacem", "Tanger", "Taourirt", "Taroudant", "Taza", "Témara",
  "Tétouan", "Tinghir", "Tiznit", "Youssoufia", "Zagora",
] as const

const VILLES_FR = [
  "Aix-en-Provence", "Amiens", "Angers", "Bordeaux", "Brest", "Caen",
  "Clermont-Ferrand", "Dijon", "Grenoble", "Le Havre", "Le Mans", "Lille",
  "Lyon", "Marseille", "Metz", "Montpellier", "Mulhouse", "Nantes", "Nice",
  "Nîmes", "Orléans", "Paris", "Reims", "Rennes", "Rouen", "Saint-Étienne",
  "Strasbourg", "Toulon", "Toulouse", "Tours", "Villeurbanne",
] as const

const VILLES_DZ = [
  "Alger", "Oran", "Constantine", "Annaba", "Blida", "Batna", "Sétif",
  "Sidi Bel Abbès", "Biskra", "Tébessa", "Tlemcen", "Béjaïa", "Mostaganem",
  "Tizi Ouzou", "Chlef", "Médéa", "Béchar", "Tiaret", "Ouargla", "Guelma",
] as const

const VILLES_TN = [
  "Tunis", "Sfax", "Sousse", "Kairouan", "Bizerte", "Gabès", "Ariana",
  "Gafsa", "Monastir", "Béja", "Kasserine", "Médenine", "Nabeul", "Jendouba",
  "Siliana", "Mahdia", "Zaghouan", "Kébili", "Tozeur", "Tataouine",
] as const

const VILLES_EG = [
  "Le Caire", "Alexandrie", "Gizeh", "Charm el-Cheikh", "Hurghada", "Louxor",
  "Assouan", "Port-Saïd", "Suez", "Mansourah", "Tanta", "Assiout", "Ismaïlia",
  "Fayoum", "Zagazig", "Damiette", "Minya", "Beni Suef", "Qena", "Sohag",
] as const

const VILLES_SN = [
  "Dakar", "Thiès", "Rufisque", "Saint-Louis", "Kaolack", "Ziguinchor",
  "Mbour", "Diourbel", "Louga", "Tambacounda", "Kolda", "Matam", "Fatick",
  "Kaffrine", "Sédhiou", "Kédougou",
] as const

const VILLES_CI = [
  "Abidjan", "Bouaké", "Daloa", "Korhogo", "San-Pédro", "Yamoussoukro",
  "Divo", "Gagnoa", "Man", "Abengourou", "Agboville", "Bondoukou",
  "Dabou", "Grand-Bassam", "Odienné", "Séguéla", "Toumodi", "Ferkessédougou",
] as const

const VILLES_CM = [
  "Douala", "Yaoundé", "Garoua", "Bamenda", "Maroua", "Bafoussam", "Ngaoundéré",
  "Bertoua", "Ebolowa", "Kousséri", "Limbe", "Kumba", "Buea", "Foumban",
  "Nkongsamba", "Edéa", "Dschang", "Mbouda", "Kribi", "Bafang",
] as const

const VILLES_DE = [
  "Berlin", "Hambourg", "Munich", "Cologne", "Francfort", "Stuttgart", "Düsseldorf",
  "Dortmund", "Essen", "Leipzig", "Bréme", "Dresde", "Hanovre", "Nuremberg",
  "Duisburg", "Bochum", "Wuppertal", "Bielefeld", "Bonn", "Münster",
] as const

const VILLES_ES = [
  "Madrid", "Barcelone", "Valence", "Séville", "Saragosse", "Malaga", "Murcie",
  "Palma", "Bilbao", "Alicante", "Cordoue", "Valladolid", "Vigo", "Gijón",
  "Hospitalet", "Vitoria", "La Corogne", "Grenade", "Oviedo", "Badalona",
] as const

const VILLES_IT = [
  "Rome", "Milan", "Naples", "Turin", "Palerme", "Gênes", "Bologne", "Florence",
  "Bari", "Catane", "Vérone", "Venise", "Messine", "Padoue", "Trieste",
  "Brescia", "Taranto", "Prato", "Modène", "Reggio de Calabre",
] as const

const VILLES_GB = [
  "Londres", "Birmingham", "Manchester", "Leeds", "Glasgow", "Liverpool",
  "Bristol", "Sheffield", "Edimbourg", "Cardiff", "Belfast", "Newcastle",
  "Nottingham", "Southampton", "Brighton", "Portsmouth", "Leicester", "Reading",
  "Plymouth", "Aberdeen",
] as const

const VILLES_BE = [
  "Bruxelles", "Anvers", "Gand", "Charleroi", "Liège", "Bruges", "Namur",
  "Louvain", "Mons", "Malines", "Alost", "La Louvière", "Hasselt", "Tournai",
  "Genk", "Seraing", "Verviers", "Mouscron", "Saint-Nicolas", "Ostende",
] as const

const VILLES_CH = [
  "Zurich", "Genève", "Bâle", "Berne", "Lausanne", "Winterthour", "Saint-Gall",
  "Lucerne", "Lugano", "Biel/Bienne", "Thoune", "La Chaux-de-Fonds", "Schaffhouse",
  "Fribourg", "Chur", "Neuchâtel", "Vernier", "Uster", "Sion", "Martigny",
] as const

const VILLES_NL = [
  "Amsterdam", "Rotterdam", "La Haye", "Utrecht", "Eindhoven", "Groningue",
  "Tilburg", "Almere", "Breda", "Nimègue", "Enschede", "Haarlem", "Arnhem",
  "Zaanstad", "Amersfoort", "Apeldoorn", "La Haye-Sud", "Hoofddorp", "Maastricht",
  "Leiden", "Dordrecht", "Zoetermeer",
] as const

const VILLES_PT = [
  "Lisbonne", "Porto", "Amadora", "Braga", "Coimbra", "Funchal", "Setúbal",
  "Almada", "Agualva-Cacém", "Queluz", "Rio Tinto", "Barreiro", "Aveiro",
  "Viseu", "Leiria", "Faro", "Évora", "Guimarães", "Castelo Branco", "Santarém",
] as const

const VILLES_AT = [
  "Vienne", "Graz", "Linz", "Salzbourg", "Innsbruck", "Klagenfurt", "Villach",
  "Wels", "Sankt Pölten", "Dornbirn", "Wiener Neustadt", "Feldkirch", "Bregenz",
  "Leonding", "Klosterneuburg", "Baden", "Wolfsberg", "Leoben", "Krems", "Traun",
] as const

const VILLES_PL = [
  "Varsovie", "Cracovie", "Łódź", "Wrocław", "Poznań", "Gdańsk", "Szczecin",
  "Bydgoszcz", "Lublin", "Białystok", "Katowice", "Gdynia", "Częstochowa",
  "Radom", "Sosnowiec", "Toruń", "Kielce", "Gliwice", "Zabrze", "Olsztyn",
] as const

const VILLES_SA = [
  "Riyad", "Jeddah", "La Mecque", "Médine", "Dammam", "Taïf", "Tabuk",
  "Buraydah", "Khamis Mushait", "Al-Hufuf", "Al-Mubarraz", "Ha'il", "Najran",
  "Al-Qatif", "Abha", "Yanbu", "Jizan", "Arar", "Sakaka", "Bisha",
] as const

const VILLES_AE = [
  "Abou Dabi", "Dubaï", "Charjah", "Al Ain", "Ajman", "Ras el Khaïmah",
  "Fujairah", "Oumm al Qaïwaïn", "Khor Fakkan", "Dibba", "Madha",
] as const

const VILLES_QA = [
  "Doha", "Al Wakrah", "Al Khor", "Al Rayyan", "Umm Salal", "Mesaieed",
  "Lusail", "Dukhan", "Al Shamal", "Al Daayen",
] as const

const VILLES_CA = [
  "Toronto", "Montréal", "Vancouver", "Calgary", "Edmonton", "Ottawa",
  "Winnipeg", "Québec", "Hamilton", "Kitchener", "London", "Victoria",
  "Halifax", "Oshawa", "Windsor", "Saskatoon", "Regina", "Sherbrooke",
  "Barrie", "Saint John",
] as const

const VILLES_US = [
  "New York", "Los Angeles", "Chicago", "Houston", "Phoenix", "Philadelphia",
  "San Antonio", "San Diego", "Dallas", "San Jose", "Austin", "Jacksonville",
  "Fort Worth", "Columbus", "Charlotte", "San Francisco", "Indianapolis",
  "Seattle", "Denver", "Boston", "Washington", "El Paso", "Nashville",
  "Detroit", "Portland", "Las Vegas", "Memphis", "Louisville", "Baltimore",
] as const

const VILLES_TR = [
  "Istanbul", "Ankara", "Izmir", "Bursa", "Antalya", "Adana", "Konya",
  "Gaziantep", "Mersin", "Diyarbakır", "Kayseri", "Eskişehir", "Şanlıurfa",
  "Malatya", "Kahramanmaraş", "Erzurum", "Van", "Batman", "Samsun", "Sivas",
] as const

const VILLES_CN = [
  "Pékin", "Shanghai", "Canton", "Shenzhen", "Chengdu", "Hangzhou", "Wuhan",
  "Xi'an", "Tianjin", "Suzhou", "Nankin", "Zhengzhou", "Chongqing", "Dongguan",
  "Qingdao", "Dalian", "Jinan", "Changsha", "Kunming", "Harbin",
] as const

const VILLES_JP = [
  "Tokyo", "Yokohama", "Osaka", "Nagoya", "Sapporo", "Fukuoka", "Kobe",
  "Kyoto", "Kawasaki", "Saitama", "Hiroshima", "Sendai", "Kitakyushu",
  "Chiba", "Sakai", "Niigata", "Hamamatsu", "Kumamoto", "Sagamihara", "Okayama",
] as const

const VILLES_IN = [
  "Mumbai", "Delhi", "Bangalore", "Hyderabad", "Ahmedabad", "Chennai", "Kolkata",
  "Pune", "Jaipur", "Surat", "Lucknow", "Kanpur", "Nagpur", "Indore", "Thane",
  "Bhopal", "Visakhapatnam", "Pimpri-Chinchwad", "Patna", "Vadodara",
] as const

const VILLES_BR = [
  "São Paulo", "Rio de Janeiro", "Brasília", "Salvador", "Fortaleza", "Belo Horizonte",
  "Manaus", "Curitiba", "Recife", "Goiânia", "Belém", "Porto Alegre", "Guarulhos",
  "Campinas", "São Luís", "São Gonçalo", "Maceió", "Duque de Caxias", "Natal", "Teresina",
] as const

const VILLES_MX = [
  "Mexico", "Guadalajara", "Monterrey", "Puebla", "Tijuana", "León", "Juárez",
  "Zapopan", "Mérida", "Cancún", "Querétaro", "Aguascalientes", "Toluca",
  "Chihuahua", "Cuernavaca", "Morelia", "Saltillo", "Hermosillo", "Torreón", "San Luis Potosí",
] as const

const VILLES_RU = [
  "Moscou", "Saint-Pétersbourg", "Novossibirsk", "Iekaterinbourg", "Kazan", "Nijni Novgorod",
  "Tcheliabinsk", "Samara", "Rostov-sur-le-Don", "Omsk", "Krasnodar", "Voronej",
  "Perm", "Volgograd", "Saratov", "Krasnoïarsk", "Toliatti", "Oufa", "Tioumen", "Iaroslavl",
] as const

const VILLES_AU = [
  "Sydney", "Melbourne", "Brisbane", "Perth", "Adélaïde", "Gold Coast",
  "Newcastle", "Canberra", "Wollongong", "Hobart", "Geelong", "Townsville",
  "Cairns", "Darwin", "Toowoomba", "Ballarat", "Bendigo", "Launceston", "Mackay", "Rockhampton",
] as const

const VILLES_ZA = [
  "Johannesburg", "Le Cap", "Durban", "Pretoria", "Port Elizabeth", "Bloemfontein",
  "East London", "Pietermaritzburg", "Kimberley", "Polokwane", "Nelspruit",
  "Rustenburg", "Witbank", "Newcastle", "Centurion", "Stellenbosch", "Paarl", "Grahamstown",
] as const

const VILLES_NG = [
  "Lagos", "Kano", "Ibadan", "Abuja", "Port Harcourt", "Benin City", "Maiduguri",
  "Zaria", "Aba", "Jos", "Ilorin", "Oyo", "Enugu", "Abeokuta", "Onitsha", "Warri",
  "Kaduna", "Calabar", "Uyo", "Akure", "Osogbo", "Sokoto", "Ado Ekiti",
] as const

const VILLES_KE = [
  "Nairobi", "Mombasa", "Kisumu", "Nakuru", "Eldoret", "Malindi", "Kitale",
  "Garissa", "Kakamega", "Nyeri", "Meru", "Thika", "Machakos", "Embu", "Lamu",
  "Nanyuki", "Kericho", "Bungoma", "Busia", "Voi",
] as const

const VILLES_GH = [
  "Accra", "Kumasi", "Tamale", "Sekondi-Takoradi", "Ashaiman", "Sunyani",
  "Cape Coast", "Obuasi", "Teshie", "Tema", "Madina", "Koforidua", "Wa",
  "Ho", "Bolgatanga", "Techiman", "Bawku", "Nkawkaw", "Axim", "Elmina",
] as const

const VILLES_MG = [
  "Antananarivo", "Toamasina", "Antsirabe", "Fianarantsoa", "Mahajanga", "Toliara",
  "Antsiranana", "Ambilobe", "Ambatondrazaka", "Morondava", "Manakara", "Sambava",
  "Taolagnaro", "Moramanga", "Antalaha", "Ambanja", "Maroantsetra", "Nosy Be",
] as const

export const CITIES_BY_COUNTRY: Record<string, readonly string[]> = {
  MA: VILLES_MA,
  FR: VILLES_FR,
  DZ: VILLES_DZ,
  TN: VILLES_TN,
  EG: VILLES_EG,
  SN: VILLES_SN,
  CI: VILLES_CI,
  CM: VILLES_CM,
  DE: VILLES_DE,
  ES: VILLES_ES,
  IT: VILLES_IT,
  GB: VILLES_GB,
  BE: VILLES_BE,
  CH: VILLES_CH,
  NL: VILLES_NL,
  PT: VILLES_PT,
  AT: VILLES_AT,
  PL: VILLES_PL,
  SA: VILLES_SA,
  AE: VILLES_AE,
  QA: VILLES_QA,
  CA: VILLES_CA,
  US: VILLES_US,
  TR: VILLES_TR,
  CN: VILLES_CN,
  JP: VILLES_JP,
  IN: VILLES_IN,
  BR: VILLES_BR,
  MX: VILLES_MX,
  RU: VILLES_RU,
  AU: VILLES_AU,
  ZA: VILLES_ZA,
  NG: VILLES_NG,
  KE: VILLES_KE,
  GH: VILLES_GH,
  MG: VILLES_MG,
} as const

export const COUNTRY_NAMES: Record<string, string> = {
  MA: "Maroc",
  FR: "France",
  DZ: "Algérie",
  TN: "Tunisie",
  EG: "Égypte",
  SN: "Sénégal",
  CI: "Côte d'Ivoire",
  CM: "Cameroun",
  DE: "Allemagne",
  ES: "Espagne",
  IT: "Italie",
  GB: "Royaume-Uni",
  BE: "Belgique",
  CH: "Suisse",
  NL: "Pays-Bas",
  PT: "Portugal",
  AT: "Autriche",
  PL: "Pologne",
  SA: "Arabie saoudite",
  AE: "Émirats arabes unis",
  QA: "Qatar",
  CA: "Canada",
  US: "États-Unis",
  TR: "Turquie",
  CN: "Chine",
  JP: "Japon",
  IN: "Inde",
  BR: "Brésil",
  MX: "Mexique",
  RU: "Russie",
  AU: "Australie",
  ZA: "Afrique du Sud",
  NG: "Nigeria",
  KE: "Kenya",
  GH: "Ghana",
  MG: "Madagascar",
}

const DEFAULT_COUNTRY = "MA"

/**
 * Retourne la liste des villes pour un code pays (MA, FR, …).
 * Si le code est inconnu, retourne les villes du pays par défaut.
 */
export function getCitiesForCountry(countryCode: string): string[] {
  const code = countryCode?.toUpperCase() || DEFAULT_COUNTRY
  const cities = CITIES_BY_COUNTRY[code]
  if (cities) return [...cities]
  return [...(CITIES_BY_COUNTRY[DEFAULT_COUNTRY] ?? VILLES_MA)]
}

/** Liste des pays disponibles (code + nom), triés par nom. */
export function getAvailableCountries(): { code: string; name: string }[] {
  return Object.entries(COUNTRY_NAMES)
    .map(([code, name]) => ({ code, name }))
    .sort((a, b) => a.name.localeCompare(b.name, "fr"))
}

/** Pour compatibilité : export des villes Maroc comme avant. */
export const VILLES_MAROC = VILLES_MA
