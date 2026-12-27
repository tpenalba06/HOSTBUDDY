import { FIELD_BY_KEY } from "./import-engine/fields";
import type { Locale } from "./i18n";

const copy: Record<Exclude<Locale, "fr">, Record<string, [string, string]>> = {
  en: {
    description: ["Description", "How would you describe your property?"],
    address: ["Address", "What’s the property address?"],
    arrival: ["Check-in time", "When can guests check in?"],
    access: ["Keys and access", "Where can guests collect the keys?"],
    parking: ["Parking", "Where can guests park?"],
    transport: ["Transport", "How can guests get here by public transport?"],
    wifi: ["Wi-Fi", "What’s the Wi-Fi network name?"],
    capacity: ["Guests and bedrooms", "How many guests and bedrooms?"],
    equipment: ["Amenities", "What amenities are available?"],
    kitchen: ["Kitchen", "What should guests know about the kitchen?"],
    climate: ["Heating and air conditioning", "How do the heating and air conditioning work?"],
    rules: ["House rules", "What are the house rules?"],
    trash: ["Waste and recycling", "Where should guests take their rubbish?"],
    pool: ["Pool and spa", "What are the pool or spa rules?"],
    recommendations: ["Local tips", "Which local places do you recommend?"],
    services: ["Available services", "Which services do you offer?"],
    departure: ["Check-out", "When and how should guests check out?"],
    contact: ["Contact", "How can guests reach you?"],
    emergency: ["Emergencies", "What number should guests call in an emergency?"],
  },
  es: {
    description: ["Descripción", "¿Cómo describirías tu alojamiento?"],
    address: ["Dirección", "¿Cuál es la dirección del alojamiento?"],
    arrival: ["Hora de llegada", "¿A partir de qué hora se puede llegar?"],
    access: ["Llaves y acceso", "¿Dónde se recogen las llaves?"],
    parking: ["Aparcamiento", "¿Dónde se puede aparcar?"],
    transport: ["Transporte", "¿Cómo se llega en transporte público?"],
    wifi: ["Wi-Fi", "¿Cómo se llama la red Wi-Fi?"],
    capacity: ["Huéspedes y dormitorios", "¿Para cuántos huéspedes y cuántos dormitorios hay?"],
    equipment: ["Equipamiento", "¿Qué equipamiento hay?"],
    kitchen: ["Cocina", "¿Qué deben saber sobre la cocina?"],
    climate: [
      "Calefacción y aire acondicionado",
      "¿Cómo funcionan la calefacción y el aire acondicionado?",
    ],
    rules: ["Normas de la casa", "¿Cuáles son las normas de la casa?"],
    trash: ["Residuos y reciclaje", "¿Dónde se tira la basura?"],
    pool: ["Piscina y spa", "¿Qué normas hay en la piscina o el spa?"],
    recommendations: ["Recomendaciones", "¿Qué lugares recomiendas?"],
    services: ["Servicios disponibles", "¿Qué servicios ofreces?"],
    departure: ["Salida", "¿A qué hora y cómo se hace la salida?"],
    contact: ["Contacto", "¿Cómo pueden contactarte los huéspedes?"],
    emergency: ["Emergencias", "¿A qué número se llama en caso de emergencia?"],
  },
  de: {
    description: ["Beschreibung", "Wie würdest du die Unterkunft beschreiben?"],
    address: ["Adresse", "Wie lautet die Adresse der Unterkunft?"],
    arrival: ["Anreisezeit", "Ab wann ist die Anreise möglich?"],
    access: ["Schlüssel und Zugang", "Wo bekommen die Gäste die Schlüssel?"],
    parking: ["Parken", "Wo können Gäste parken?"],
    transport: [
      "Verkehrsanbindung",
      "Wie kommt man mit öffentlichen Verkehrsmitteln zur Unterkunft?",
    ],
    wifi: ["WLAN", "Wie heißt das WLAN?"],
    capacity: ["Gäste und Schlafzimmer", "Wie viele Gäste und Schlafzimmer gibt es?"],
    equipment: ["Ausstattung", "Welche Ausstattung ist vorhanden?"],
    kitchen: ["Küche", "Was sollten Gäste über die Küche wissen?"],
    climate: ["Heizung und Klimaanlage", "Wie funktionieren Heizung und Klimaanlage?"],
    rules: ["Hausregeln", "Welche Hausregeln gelten?"],
    trash: ["Müll und Recycling", "Wo wird der Müll entsorgt?"],
    pool: ["Pool und Spa", "Welche Regeln gelten für Pool oder Spa?"],
    recommendations: ["Empfehlungen", "Welche Orte empfiehlst du?"],
    services: ["Angebotene Leistungen", "Welche Leistungen bietest du an?"],
    departure: ["Abreise", "Wann und wie erfolgt die Abreise?"],
    contact: ["Kontakt", "Wie können Gäste dich erreichen?"],
    emergency: ["Notfälle", "Welche Nummer gilt im Notfall?"],
  },
  it: {
    description: ["Descrizione", "Come descriveresti l’alloggio?"],
    address: ["Indirizzo", "Qual è l’indirizzo dell’alloggio?"],
    arrival: ["Orario di arrivo", "Da che ora possono arrivare gli ospiti?"],
    access: ["Chiavi e accesso", "Dove si ritirano le chiavi?"],
    parking: ["Parcheggio", "Dove si può parcheggiare?"],
    transport: ["Trasporti", "Come si arriva con i mezzi pubblici?"],
    wifi: ["Wi-Fi", "Come si chiama la rete Wi-Fi?"],
    capacity: ["Ospiti e camere", "Quanti ospiti e quante camere da letto?"],
    equipment: ["Dotazioni", "Quali dotazioni sono disponibili?"],
    kitchen: ["Cucina", "Cosa sapere sulla cucina?"],
    climate: [
      "Riscaldamento e aria condizionata",
      "Come funzionano il riscaldamento e l’aria condizionata?",
    ],
    rules: ["Regole della casa", "Quali sono le regole della casa?"],
    trash: ["Rifiuti e riciclo", "Dove si buttano i rifiuti?"],
    pool: ["Piscina e spa", "Quali sono le regole per piscina o spa?"],
    recommendations: ["Consigli locali", "Quali posti consigli?"],
    services: ["Servizi disponibili", "Quali servizi offri?"],
    departure: ["Partenza", "A che ora e come si effettua il check-out?"],
    contact: ["Contatti", "Come possono contattarti gli ospiti?"],
    emergency: ["Emergenze", "Quale numero chiamare in caso di emergenza?"],
  },
  pt: {
    description: ["Descrição", "Como descreveria o alojamento?"],
    address: ["Morada", "Qual é a morada do alojamento?"],
    arrival: ["Hora de chegada", "A partir de que horas podem chegar os hóspedes?"],
    access: ["Chaves e acesso", "Onde se recolhem as chaves?"],
    parking: ["Estacionamento", "Onde se pode estacionar?"],
    transport: ["Transportes", "Como se chega de transportes públicos?"],
    wifi: ["Wi-Fi", "Qual é o nome da rede Wi-Fi?"],
    capacity: ["Hóspedes e quartos", "Quantos hóspedes e quantos quartos?"],
    equipment: ["Comodidades", "Que comodidades estão disponíveis?"],
    kitchen: ["Cozinha", "O que é preciso saber sobre a cozinha?"],
    climate: ["Aquecimento e ar condicionado", "Como funcionam o aquecimento e o ar condicionado?"],
    rules: ["Regras da casa", "Quais são as regras da casa?"],
    trash: ["Resíduos e reciclagem", "Onde se deita o lixo?"],
    pool: ["Piscina e spa", "Quais são as regras da piscina ou do spa?"],
    recommendations: ["Recomendações", "Que locais recomenda?"],
    services: ["Serviços disponíveis", "Que serviços disponibiliza?"],
    departure: ["Partida", "A que horas e como se faz a saída?"],
    contact: ["Contactos", "Como podem os hóspedes entrar em contacto consigo?"],
    emergency: ["Emergências", "Para que número se deve ligar em caso de emergência?"],
  },
};

// Only localize catalogue prompts. Preserve custom labels, questions and guest content.
export function editorFieldCopy(
  field: { key: string; label: string; question?: string | null },
  locale: Locale,
) {
  const original = FIELD_BY_KEY[field.key];
  const localized = locale !== "fr" && original ? copy[locale]?.[field.key] : undefined;
  const label = localized && field.label === original?.label ? localized[0] : field.label;
  if (!original || field.question !== original.question)
    return { label, question: field.question || label };
  const french =
    field.key === "wifi"
      ? "Quel est le nom du réseau Wi-Fi ?"
      : field.key === "access"
        ? "Où les voyageurs récupèrent-ils les clés ?"
        : original.question;
  return { label, question: localized?.[1] ?? french };
}
