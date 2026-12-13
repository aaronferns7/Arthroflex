export type Localized = { en: string; mr: string; hi: string }

/**
 * Maharashtra reference data for the prototype: 6 revenue divisions and 36 districts.
 * Per-district screening aggregates are fictional demo values; they are the single source for every
 * state-level total, percentage and map value in the app (nothing is typed in separately).
 * lon/lat are approximate district centroids, used only to place districts on the stylised map.
 */
export const DIVISIONS = [
  { id: 'konkan', en: 'Konkan', mr: 'कोकण', hi: 'कोंकण' }, { id: 'nashik', en: 'Nashik', mr: 'नाशिक', hi: 'नासिक' }, { id: 'pune', en: 'Pune', mr: 'पुणे', hi: 'पुणे' }, { id: 'chhatrapati-sambhajinagar', en: 'Chhatrapati Sambhajinagar (Marathwada)', mr: 'छत्रपती संभाजीनगर (मराठवाडा)', hi: 'छत्रपति संभाजीनगर (मराठवाड़ा)' }, { id: 'amravati', en: 'Amravati (Vidarbha)', mr: 'अमरावती (विदर्भ)', hi: 'अमरावती (विदर्भ)' }, { id: 'nagpur', en: 'Nagpur (Vidarbha)', mr: 'नागपूर (विदर्भ)', hi: 'नागपुर (विदर्भ)' },
]

// id, English, Marathi, division, screened, high, moderate, low, lon, lat
const rows: [string, string, string, string, number, number, number, number, number, number][] = [
 ['beed','Beed','बीड','chhatrapati-sambhajinagar',420,44,117,259,75.75,18.95],
 ['kolhapur','Kolhapur','कोल्हापूर','pune',380,35,103,242,74.15,16.6],
 ['gadchiroli','Gadchiroli','गडचिरोली','nagpur',350,41,113,196,80.05,19.75],
 ['yavatmal','Yavatmal','यवतमाळ','amravati',370,37,112,221,78.15,20.3],
 ['solapur','Solapur','सोलापूर','pune',410,39,110,261,75.85,17.65],
 ['ratnagiri','Ratnagiri','रत्नागिरी','konkan',330,30,95,205,73.35,17.15],
 ['nandurbar','Nandurbar','नंदुरबार','nashik',340,30,87,223,74.2,21.4],
 ['palghar','Palghar','पालघर','konkan',360,28,73,259,72.9,19.85],
 ['nagpur','Nagpur','नागपूर','nagpur',400,34,102,264,79.1,21.1],
 ['nashik','Nashik','नाशिक','nashik',440,40,110,290,73.85,20.05],
 ['latur','Latur','लातूर','chhatrapati-sambhajinagar',390,52,157,181,76.55,18.4],
 ['ahilyanagar','Ahilyanagar','अहिल्यानगर','nashik',390,31,87,272,74.65,19.15],
 ['akola','Akola','अकोला','amravati',300,33,104,163,77.0,20.7],
 ['amravati','Amravati','अमरावती','amravati',380,48,140,192,77.8,21.0],
 ['bhandara','Bhandara','भंडारा','nagpur',290,26,68,196,79.75,21.2],
 ['buldhana','Buldhana','बुलढाणा','amravati',320,37,109,174,76.2,20.5],
 ['chandrapur','Chandrapur','चंद्रपूर','nagpur',340,41,114,185,79.3,19.95],
 ['dhule','Dhule','धुळे','nashik',300,26,82,192,74.8,20.9],
 ['dharashiv','Dharashiv','धाराशिव','chhatrapati-sambhajinagar',310,40,113,157,75.95,18.15],
 ['gondia','Gondia','गोंदिया','nagpur',280,35,108,137,80.25,21.45],
 ['hingoli','Hingoli','हिंगोली','chhatrapati-sambhajinagar',260,30,88,142,77.05,19.65],
 ['jalgaon','Jalgaon','जळगाव','nashik',380,41,110,229,75.6,21.0],
 ['jalna','Jalna','जालना','chhatrapati-sambhajinagar',300,32,94,174,75.95,19.85],
 ['mumbai-city','Mumbai City','मुंबई शहर','konkan',250,14,36,200,72.75,18.85],
 ['mumbai-suburban','Mumbai Suburban','मुंबई उपनगर','konkan',310,19,59,232,72.75,19.15],
 ['nanded','Nanded','नांदेड','chhatrapati-sambhajinagar',370,40,114,216,77.4,19.1],
 ['parbhani','Parbhani','परभणी','chhatrapati-sambhajinagar',300,42,123,135,76.6,19.25],
 ['raigad','Raigad','रायगड','konkan',350,22,55,273,73.15,18.45],
 ['sangli','Sangli','सांगली','pune',350,35,103,212,74.65,16.95],
 ['satara','Satara','सातारा','pune',340,39,108,193,74.05,17.7],
 ['sindhudurg','Sindhudurg','सिंधुदुर्ग','konkan',240,16,51,173,73.75,15.95],
 ['thane','Thane','ठाणे','konkan',390,27,76,287,73.25,19.3],
 ['wardha','Wardha','वर्धा','amravati',270,26,81,163,78.6,20.7],
 ['washim','Washim','वाशिम','amravati',250,28,80,142,77.1,20.15],
 ['pune','Pune','पुणे','pune',480,38,99,343,73.95,18.55],
 ['chhatrapati-sambhajinagar','Chhatrapati Sambhajinagar','छत्रपती संभाजीनगर','chhatrapati-sambhajinagar',410,45,133,232,75.3,19.9],
]
const HI_DISTRICT: Record<string, string> = { beed: 'बीड', kolhapur: 'कोल्हापुर', gadchiroli: 'गढ़चिरौली', yavatmal: 'यवतमाल', solapur: 'सोलापुर', ratnagiri: 'रत्नागिरि', nandurbar: 'नंदुरबार', palghar: 'पालघर', nagpur: 'नागपुर', nashik: 'नासिक', latur: 'लातूर', ahilyanagar: 'अहिल्यानगर', akola: 'अकोला', amravati: 'अमरावती', bhandara: 'भंडारा', buldhana: 'बुलढाणा', chandrapur: 'चंद्रपुर', dhule: 'धुले', dharashiv: 'धाराशिव', gondia: 'गोंदिया', hingoli: 'हिंगोली', jalgaon: 'जलगाँव', jalna: 'जालना', 'mumbai-city': 'मुंबई शहर', 'mumbai-suburban': 'मुंबई उपनगर', nanded: 'नांदेड़', parbhani: 'परभणी', raigad: 'रायगढ़', sangli: 'सांगली', satara: 'सतारा', sindhudurg: 'सिंधुदुर्ग', thane: 'ठाणे', wardha: 'वर्धा', washim: 'वाशिम', pune: 'पुणे', 'chhatrapati-sambhajinagar': 'छत्रपति संभाजीनगर' }
export type District = { id: string; name: Localized; division: string; screened: number; high: number; moderate: number; low: number; lon: number; lat: number }
export const DISTRICTS: District[] = rows.map(([id, en, mr, division, screened, high, moderate, low, lon, lat]) => ({ id, name: { en, mr, hi: HI_DISTRICT[id] ?? mr }, division, screened, high, moderate, low, lon, lat }))
export const districtById = (id: string) => DISTRICTS.find((d) => d.id === id)
