// Deterministic multilingual keyword extractor.
// A structured-AI extractor can implement the same Extractor interface later.
import type { ExtractedField, ExtractionResult, Extractor } from "./types";
import { FIELD_DEFS } from "./fields";

export const DEPARTURE_INSTRUCTIONS =
  /(?:avant de partir|avant (?:votre|le) départ|before (?:you )?leave|before (?:your )?departure|antes de (?:salir|partir)|vor (?:der )?abreise|prima di partire|antes de sair)/iu;

const RAW_RULES: Record<string, RegExp> = {
  address:
    /\b(adresse\s*[:-]|address\s*[:-]|direcci[oó]n\s*[:-]|anschrift\s*[:-]|indirizzo\s*[:-]|morada\s*[:-]|\d{1,4},?\s+(rue|avenue|av\.|boulevard|bd|chemin|impasse|route|allée|place|road|street|lane|drive|calle|avenida|straße|strasse|weg|platz|via|viale|piazza|rua|avenida)\b)/i,
  arrival:
    /(arriv[ée]e?|check.?in|arrival|llegada|ankunft|arrivo|chegada|à partir de \d{1,2}\s?h|from \d{1,2}(:\d{2})?|ab \d{1,2}(:\d{2})?)/i,
  access:
    /(cl[ée]s?|keys?|llaves?|schl[üu]ssel|chiav[ei]|chaves?|bo[iî]te [àa] cl|lockbox|key box|caja de llaves|schl[üu]sselkasten|cassetta.*chiav|caixa.*chav|access code|code d'acc[eè]s|c[oó]digo de (?:acceso|acesso)|codice di accesso|zugangscode|digicode|portail|gate|portal|t[üu]r(?!\p{L})|porta|serrure|lock|badge|keynest|cadenas)/iu,
  parking:
    /(parking|se garer|stationn|garage|car park|parkplatz|aparcamiento|estacionamiento|parcheggio|estacionamento)/i,
  wifi: /(wi.?fi|wlan|mot de passe|mdp|password|contraseña|passwort|senha|r[ée]seau|network|red wi.?fi|netzwerk|rete wi.?fi|ssid|livebox|freebox)/i,
  capacity:
    /(\d+\s*(personnes|voyageurs|guests?|people|personas|gäste|ospiti|hóspedes|couchages|chambres?|bedrooms?|habitaciones?|schlafzimmer|camere|quartos|lits?|beds?))/i,
  equipment:
    /([ée]quipements?|amenities|equipment|equipamiento|ausstattung|dotazioni|comodidades|lave.?linge|washing machine|lavadora|waschmaschine|lavatrice|máquina de lavar|s[èe]che.?linge|dryer|t[ée]l[ée]|tv\b|netflix|barbecue|plancha|jacuzzi)/i,
  kitchen:
    /(cuisine|kitchen|cocina|küche|cucina|cozinha|four|oven|horno|ofen|forno|micro.?ondes|microwave|lave.?vaisselle|dishwasher|lavavajillas|spülmaschine|lavastoviglie|cafeti[èe]re|coffee machine|nespresso|frigo|refrigerator|frigorífico|kühlschrank|frigorifero)/i,
  climate:
    /(clim|climatisation|air conditioning|air conditioner|aire acondicionado|klimaanlage|aria condizionata|ar condicionado|chauffage|heating|calefacción|heizung|riscaldamento|aquecimento|thermostat)/i,
  pool: /(piscine|pool\b|swimming pool|piscina|schwimmbad|spa\b|jacuzzi|baignade)/i,
  rules:
    /(interdit|interdiction|non.?fumeur|ne pas fumer|no smoking|smoking prohibited|no fumar|nicht rauchen|vietato fumare|não fumar|animaux|pets?(?![\p{L}\d_])|mascotas|haustiere|animali|f[êe]tes?|parties|fiestas|partys|feste|festas|bruit|noise|silence|sil[eê]ncio|r[èe]gles?|rules|reglas|hausregeln|regole|regras)/iu,
  trash:
    /(poubelles?|d[ée]chets?|trash|garbage|waste|bins?(?!\p{L})|basura|residuos|müll|abfall|rifiuti|lixo|recycl|tri s[ée]lectif|conteneurs?\s+(à\s+)?ordures)/iu,
  departure:
    /(d[ée]part|check.?out|departure|salida|sa[ií]da|abreise|partenza|partida|quitter le logement|avant \d{1,2}\s?h|before \d{1,2}|antes de \d{1,2}|bis \d{1,2}|entro le \d{1,2}|até às? \d{1,2})/i,
  contact:
    /(t[ée]l[ée]?phone|phone|telefono|telefon|telefone|whatsapp|contact|contatt[oi]|kontakt|e.?mail|correo|@[\w.-]+\.[a-z]{2,}|(\+\d{1,3}|0)\s?[1-9](?:[\s.-]?\d{2}){4})/i,
  emergency:
    /(urgence|emergency|emergencia|notfall|emergenza|emergência|pompiers|fire brigade|samu|\b112\b|h[oô]pital|hospital\s+(de|near|proche)|krankenhaus|ospedale)/i,
  recommendations:
    /(restaurant|ristorant|boulangerie|bakery|panadería|bäckerei|panificio|padaria|march[ée]|market|mercado|markt|plage|beach|playa|strand|spiaggia|praia|recommand|recommend|empfehl|consigli|recomenda|caf[ée]|bar\b|balade|hike|randonn|mus[ée]e|[\p{L}]*museum|museo|museu|spaziergang|passeggiata|passeio|paseo|coastal walk|walking trail|sentier|sendero|trilho)/iu,
  transport:
    /(transports?\b|public transit|[\p{L}]*bus\b|autob[uú]s|autocarro|bahnhof|haltestelle|railway station|train station|gare\b|stazione|estaci[oó]n|esta[çc][aã]o|m[ée]tro|subway|tram(?:way)?\b)/iu,
  services:
    /(petit.?d[ée]jeuner|breakfast|desayuno|frühstück|colazione|pequeno.?almoço|m[ée]nage|cleaning|limpieza|reinigung|pulizia|limpeza|massage|transfert|transfer|navette|shuttle|location de v[ée]lo|bike rental|chef [àa] domicile)/i,
  description:
    /(bienvenue|welcome|bienvenido|willkommen|benvenut|bem-vind|magnifique|charmant|beautiful|lovely|bonito|schön|bell[oa]|bonit[oa]|lumineux|bright|vue|view|vista|blick)/i,
};

// Keywords must start a word (and existing trailing \b checks become Unicode-aware) so that
// e.g. "Español" never matches "spa", "Slovenčina" never matches "oven", "Binisaya" never "bin".
const RULES: Record<string, RegExp> = Object.fromEntries(
  Object.entries(RAW_RULES).map(([key, rule]) => [
    key,
    new RegExp(
      `(?<![\\p{L}\\d_])(?:${rule.source.replace(/\\b(?=[|)])/g, "(?![\\p{L}\\d_])")})`,
      `${rule.flags.replace("u", "")}u`,
    ),
  ]),
);

const AMBIGUOUS =
  /(\?|peut.?[êe]tre|à confirmer|je crois|sauf si|à v[ée]rifier|maybe|to confirm|I think|possibly|quizá|confirmar|vielleicht|forse|talvez|xx+)/i;

const TIME_FIELDS = new Set(["arrival", "departure"]);

// Explicit topic markers disambiguate arrival/departure clauses. Generic phrases
// such as "before 18h" cannot safely identify a departure when arrival is named.
const TIME_MARKERS =
  /(?<![\p{L}\d_])(?:(arriv[ée]e?|check[ .-]?in|arrival|llegada|ankunft|arrivo|chegada)|(d[ée]part|check[ .-]?out|departure|salida|sa[ií]da|abreise|partenza|partida))(?![\p{L}\d_])/giu;

function timeMarkers(text: string) {
  return [...text.matchAll(TIME_MARKERS)].map((match) => ({
    index: match.index,
    key: match[1] ? "arrival" : "departure",
  }));
}

function splitMixedTimeClauses(snippet: string): string[] {
  const markers = timeMarkers(snippet);
  if (new Set(markers.map((marker) => marker.key)).size !== 2) return [snippet];
  const clauses = markers.map((marker, index) =>
    snippet
      .slice(index === 0 ? 0 : marker.index, markers[index + 1]?.index)
      .replace(/\s+(?:et|and|y|und|e)\s*$/iu, "")
      .replace(/[,;\s]+$/u, ""),
  );
  // Only split clear timed clauses. Retain ambiguous wording intact for review.
  // Each returned clause remains an exact substring, never a rewritten fact.
  return clauses.every((clause) => normalizedTimes(clause).length) ? clauses : [snippet];
}

function normalizedTimes(text: string) {
  return [
    ...text.matchAll(/\b([01]?\d|2[0-3])(?:\s*h(?:\s*([0-5]\d))?|\s*:\s*([0-5]\d)|\s*(am|pm)\b)/gi),
  ]
    .map((match) => {
      let hour = Number(match[1]);
      if (match[4]) hour = (hour % 12) + (match[4].toLowerCase() === "pm" ? 12 : 0);
      return `${hour}:${match[2] ?? match[3] ?? "00"}`;
    })
    .filter((value, index, all) => all.indexOf(value) === index);
}

function hasConflictingEvidence(key: string, hits: string[]) {
  if (!TIME_FIELDS.has(key)) return false;
  const times = normalizedTimes(hits.join("\n"));
  return times.length > 1;
}

/** Unicode sentence boundaries also handle lower-case pasted prose. Keep exact
 * substrings, numbers and abbreviations rather than rewriting the evidence. */
export function sourceSentences(text: string): string[] {
  return text
    .replace(/\r\n?/g, "\n")
    .split(/\n+/)
    .flatMap((line) => {
      const parts = line.split(/(?<=[.!?])\s+(?=[\p{L}\d])/u);
      const combined: string[] = [];
      for (const part of parts) {
        const previous = combined.at(-1);
        if (previous && /\b(?:Mr|Mrs|Ms|Dr|St|Mme|M|Av|Bd)\.$/iu.test(previous)) {
          // Restore the exact whitespace between an abbreviation and its continuation.
          const start = line.indexOf(previous);
          const end = line.indexOf(part, start + previous.length) + part.length;
          combined[combined.length - 1] = line.slice(start, end);
        } else combined.push(part.trim());
      }
      return combined;
    })
    .filter(Boolean);
}

export function splitSnippets(text: string): string[] {
  return sourceSentences(text)
    .map((s) => s.replace(/^[\s•\-*–]+/, "").trim())
    .flatMap(splitMixedTimeClauses)
    .filter((s) => s.length > 1);
}

function guessName(snippets: string[]): string | null {
  const explicitNames = snippets.flatMap((snippet) => {
    const match = snippet.match(
      /^(?:nom (?:du logement|de l[’']h[eé]bergement|de la propri[eé]t[eé])|property name|accommodation name|nombre del alojamiento|name der unterkunft|nome (?:dell[’']alloggio|do alojamento))\s*[:=]\s*(.+)$/i,
    );
    return match?.[1]?.trim() ? [match[1].trim()] : [];
  });
  if (new Set(explicitNames).size === 1 && explicitNames[0]!.length <= 120)
    return explicitNames[0]!;
  if (explicitNames.length) return null;
  const first = snippets[0];
  if (!first || first.length > 80) return null;
  // A short introductory name + location is evidence, not an amenity sentence.
  const introduction = first.match(
    /^(Villa|Maison|Chalet|Studio|Loft|Appartement|G[iî]te) ([A-ZÀ-Ý][\p{L}\p{N}’' -]{0,50}?) à ([A-ZÀ-Ý][\p{L}’' -]+)\.$/u,
  );
  if (introduction && !Object.values(RULES).some((rule) => rule.test(first)))
    return `${introduction[1]} ${introduction[2]}`;
  if (/[.:!?]$/.test(first)) return null;
  const looksLikeField = Object.values(RULES).some((rule) => rule.test(first));
  const looksLikePropertyName =
    /(villa|maison|house|appartement|apartment|apartamento|wohnung|chalet|studio|g[iî]te|loft|casa|ferienwohnung)/i.test(
      first,
    );
  return looksLikeField && !looksLikePropertyName ? null : first;
}

export function extractFromText(text: string, baseConfidence = 0.85): ExtractionResult {
  const all = splitSnippets(text);
  const name = guessName(all);
  const snippets = name
    ? all.filter(
        (snippet, index) =>
          !(index === 0 && snippet === name) &&
          !/^(?:nom (?:du logement|de l[’']h[eé]bergement|de la propri[eé]t[eé])|property name|accommodation name|nombre del alojamiento|name der unterkunft|nome (?:dell[’']alloggio|do alojamento))\s*[:=]/i.test(
            snippet,
          ),
      )
    : all;

  const fields: ExtractedField[] = FIELD_DEFS.map((def) => {
    const rule = RULES[def.key];
    const hits = rule
      ? snippets.filter((snippet) => {
          if (
            !rule.test(snippet) &&
            !(def.key === "departure" && DEPARTURE_INSTRUCTIONS.test(snippet))
          )
            return false;
          if (!TIME_FIELDS.has(def.key)) return true;
          const markers = timeMarkers(snippet);
          return !markers.length || markers.some((marker) => marker.key === def.key);
        })
      : [];

    if (!hits.length) {
      return {
        key: def.key,
        value: null,
        status: "missing",
        rawValue: null,
        confidence: 0,
      };
    }

    const evidence = [...new Set(hits)];
    // The preview stays short, but review decisions and provenance use ALL
    // evidence. A late contradiction or credential must never disappear.
    const shortened = evidence.length > 8;
    const unique = shortened ? [...evidence.slice(0, 4), ...evidence.slice(-4)] : evidence;
    const joined = unique.join("\n");
    const ambiguous = evidence.some((hit) => AMBIGUOUS.test(hit));
    const conflicting = hasConflictingEvidence(def.key, evidence);

    // Explicit pasted facts are found; low-trust web text and uncertain evidence require review.
    // An explicit absence is evidence, but never proof that the amenity exists.
    // Keep the original wording in review; optional sections only use found fields.
    const absentAmenity =
      ["pool", "parking", "climate"].includes(def.key) &&
      evidence.some((hit) =>
        /(?:\b(?:no|without|sans|kein(?:e|en)?|ohne|sin|senza|sem)\b|pas de|ne .{0,25}pas|not available|non disponible)/i.test(
          hit,
        ),
      );
    const externalAmenity =
      ["pool", "parking", "climate"].includes(def.key) &&
      evidence.some((hit) =>
        /(?:publique?|public|municipal|nearby|à proximité|proche de|near the|in der nähe)/i.test(
          hit,
        ),
      );
    const needsReview =
      shortened ||
      ambiguous ||
      conflicting ||
      absentAmenity ||
      externalAmenity ||
      baseConfidence < 0.7;
    const confidence = needsReview
      ? Math.min(0.58, baseConfidence)
      : Math.max(0.78, baseConfidence);

    return {
      key: def.key,
      value: joined,
      status: needsReview ? "to_verify" : "found",
      rawValue: evidence.join("\n"),
      confidence,
    };
  });

  // Uncertain evidence stays visible for review, regardless of how much there is.
  // A confidence quota must never turn detected source content into missing data.
  return { propertyName: name, fields };
}

export const rulesExtractor: Extractor = {
  id: "rules-multilingual-v2",
  extract: async (text) => extractFromText(text),
};
