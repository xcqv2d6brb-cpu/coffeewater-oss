// Zentrale Betreiber-Daten fuer Impressum & Datenschutzerklaerung.
// Vor Launch ausfuellen -- Platzhalter unten sind absichtlich in [ECKIGEN
// KLAMMERN], damit sie beim Ueberfliegen sofort auffallen und keine
// falschen Daten live gehen.
export const siteConfig = {
  operator: {
    name: 'Philipp Sekura',
    street: 'Argoallee 23',
    city: '12527 Berlin',
    email: 'phil@stabil.studio',
  },
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000',
};
