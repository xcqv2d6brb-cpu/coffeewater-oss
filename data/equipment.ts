// Kuratierte Ausruestung fuers Bruehwasser, verlinkt als Amazon-Suchlinks
// (siehe lib/affiliate.ts, equipmentSearchUrl). Name und searchTerm sind
// produktspezifisch und bleiben unuebersetzt; Kategorie und der
// Ein-Satz-Warum kommen aus dem i18n-Namespace "equipment" in
// messages/*.json, Key je Item-id unter "items".

export type EquipmentItem = {
  id: string;
  name: string;
  searchTerm: string;
  priceBandEur: string;
};

export const EQUIPMENT: EquipmentItem[] = [
  {
    id: 'feinwaage-timemore-black-mirror-basic-2',
    name: 'Timemore Black Mirror Basic 2',
    searchTerm: 'Kaffeewaage 0,1g mit Timer',
    priceBandEur: '35-45',
  },
  {
    id: 'gooseneck-kettle-elektrisch-fellow-stagg-ekg',
    name: 'Fellow Stagg EKG',
    searchTerm: 'Elektrischer Gooseneck Wasserkocher Temperaturregelung',
    priceBandEur: '130-170',
  },
  {
    id: 'gooseneck-kettle-herd-fellow-stagg-stovetop',
    name: 'Fellow Stagg Stovetop Pour-Over Kettle',
    searchTerm: 'Gooseneck Wasserkessel Herd Schwanenhals',
    priceBandEur: '60-80',
  },
  {
    id: 'tds-messgeraet-hm-digital-tds-3',
    name: 'HM Digital TDS-3',
    searchTerm: 'TDS Messgerät Wasserqualität ppm',
    priceBandEur: '15-25',
  },
  {
    id: 'wasserfilter-kanne-brita-marella',
    name: 'BRITA Marella',
    searchTerm: 'Wasserfilter Kanne Kalk Chlor',
    priceBandEur: '20-30',
  },
  {
    id: 'mineralien-konzentrat-third-wave-water',
    name: 'Third Wave Water Mineral-Pads (Classic/Espresso)',
    searchTerm: 'Mineralien Konzentrat Brühwasser Kaffee',
    priceBandEur: '15-25',
  },
  {
    id: 'handmuehle-timemore-chestnut-c3',
    name: 'Timemore Chestnut C3 / C3 Pro',
    searchTerm: 'Kaffeemühle Handmühle Edelstahl verstellbar',
    priceBandEur: '65-90',
  },
  {
    id: 'dripper-hario-v60-keramik',
    name: 'Hario V60 Keramik Dripper (Größe 02)',
    searchTerm: 'Kaffeefilter Dripper Keramik Handfilter',
    priceBandEur: '15-25',
  },
  {
    id: 'filterpapier-hario-v60-100er',
    name: 'Hario V60 Filterpapier 02 (100er Pack)',
    searchTerm: 'Kaffeefilter Filtertüten Papier 100 Stück',
    priceBandEur: '5-10',
  },
  {
    id: 'serverkanne-hario-range-server',
    name: 'Hario Range Server (600 ml)',
    searchTerm: 'Kaffeekanne Glas Range Server',
    priceBandEur: '18-25',
  },
];
