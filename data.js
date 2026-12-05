// data.js
const CHECKLIST_RULES = {
  forest: [
    { id: 'water', text: 'Запас воды на 2 литра на человека', source: 'МЧС России (mchs.gov.ru)' },
    { id: 'repellent', text: 'Репеллент от насекомых', source: 'Роспотребнадзор (rospotrebnadzor.ru)' },
    { id: 'map', text: 'Бумажная карта местности', source: 'Памятка туриста' },
    { id: 'firstaid', text: 'Аптечка', source: 'Приказ Минздрава' }
  ],
  city: [
    { id: 'water', text: 'Бутылка воды', source: 'Общие рекомендации' },
    { id: 'charger', text: 'Павербанк для телефона', source: 'Общие рекомендации' },
    { id: 'firstaid', text: 'Аптечка', source: 'Приказ Минздрава' }
  ],
  industrial: [
    { id: 'mask', text: 'Респиратор / маска', source: 'Роспотребнадзор (rospotrebnadzor.ru)' },
    { id: 'gloves', text: 'Защитные перчатки', source: 'Охрана труда' },
    { id: 'firstaid', text: 'Аптечка', source: 'Приказ Минздрава' },
    { id: 'water', text: 'Запас воды', source: 'Общие рекомендации' }
  ]
};
