export const conferenceRoomSubscription = {
  monthlyPriceFrom: 99,
  currency: "EUR",
  billingPeriod: "month",
  anchor: "konferenzraum-abo",
  title: "Konferenzräume im Abo",
  includedServices: ["hardware", "installation", "operation"],
  benefits: [
    {
      id: "hardware",
      title: "Hardware passend zum Raum",
      text: "Die Konferenztechnik wird auf Ihre Raumgröße, Ihre Arbeitsweise und die eingesetzte Meeting-Plattform abgestimmt.",
    },
    {
      id: "installation",
      title: "Installation aus einer Hand",
      text: "Wir installieren die vereinbarte Ausstattung und nehmen sie gemeinsam mit Ihrer IT in Betrieb.",
    },
    {
      id: "operation",
      title: "Betrieb mit klarem Ansprechpartner",
      text: "Auch nach der Inbetriebnahme betreuen wir die vereinbarte Lösung – mit eindeutig definierten Leistungen für den laufenden Betrieb.",
    },
  ],
} as const;