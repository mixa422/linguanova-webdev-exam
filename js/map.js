/* Интерактивная карта учебных ресурсов (Leaflet + OSM) */
const ResourcesMap = (() => {
  const resources = [
    {
      id: 1,
      name: 'Библиотека иностранной литературы им. М. И. Рудомино',
      type: 'library',
      address: 'Москва, ул. Николоямская, 1',
      hours: 'Будни 11:00–21:00, сб–вс 11:00–19:00; последний четверг месяца — санитарный день',
      contact: '+7 (495) 915-36-41, spravka@libfl.ru',
      description: 'Иностранные книги, читальные залы и культурно-образовательные центры для самостоятельного изучения языков.',
      keywords: ['библиотека', 'книги', 'ресурсы', 'иностранные языки'],
      coords: [55.748241, 37.648142],
      source: 'https://libfl.ru/ru/contacts',
      mapSource: 'https://yandex.com/maps/213/moscow/house/nikoloyamskaya_ulitsa_1/Z04YcANoSEEFQFtvfXt1eX5nZA%3D%3D/inside/'
    },
    {
      id: 2,
      name: 'Английский клуб',
      type: 'cafe',
      address: 'Москва, Лялин пер., 3а, учебный центр, ауд. 34',
      hours: 'Основная встреча: пт 19:00–21:30; уточнить запись и дату',
      contact: 'info@eng-club.ru',
      description: 'Разговорная практика английского языка в небольших группах с обсуждениями на разные темы.',
      keywords: ['языковой клуб', 'разговорный клуб', 'кафе', 'speaking club', 'английский', 'english'],
      coords: [55.760768, 37.652274],
      source: 'https://eng-club.ru/contacts/',
      mapSource: 'https://yandex.com/maps/213/moscow/house/lyalin_pereulok_3a/Z04YcAJiS0IDQFtvfXt3cXtlbA%3D%3D/'
    },
    {
      id: 3,
      name: 'Институт Сервантеса',
      type: 'community',
      address: 'Москва, Новинский бульвар, 20а, стр. 1–2',
      hours: 'Центр: пн–пт 09:15–21:45, сб–вс 09:30–20:30; часы администрации и библиотеки отличаются',
      contact: '+7 (495) 285-64-58, cenmos@cervantes.es',
      description: 'Испанский язык, культурные мероприятия, библиотека имени Мигеля Делибеса и знакомство с культурами испаноязычных стран.',
      keywords: ['культурный центр', 'испанский', 'библиотека', 'испания'],
      coords: [55.755662, 37.58552],
      source: 'https://moscu.cervantes.es/ru/gde_nakhoditsia_institut_cervantesa.htm',
      mapSource: 'https://yandex.com/maps/213/moscow/house/Z04Ycw9lTEcHQFtvfXt0dHplZg%3D%3D/'
    },
    {
      id: 4,
      name: 'BKC — Охотный ряд',
      type: 'private',
      address: 'Москва, Газетный пер., 3–5, стр. 1, подъезд 6, этаж 6',
      hours: 'Пн–пт 10:00–20:00; сб–вс — выходные',
      contact: '+7 (495) 162-57-37, globus@bkc.ru',
      description: 'Центр частных курсов иностранных языков; подбор групп, форматов занятий и консультации по программам.',
      keywords: ['частные курсы', 'английский', 'иностранные языки', 'bkc'],
      coords: [55.757339, 37.607547],
      source: 'https://www.bkc.ru/contacts/',
      mapSource: 'https://yandex.by/maps/213/moscow/house/gazetny_pereulok_3_5s1/Z04YcAdnTEEAQFtvfXt0dn9gbQ%3D%3D/inside/?page=2'
    },
    {
      id: 5,
      name: 'Московский государственный лингвистический университет (МГЛУ)',
      type: 'education',
      address: 'Москва, ул. Остоженка, 38, стр. 1',
      hours: 'График подразделения и допуск посетителей уточняйте заранее',
      contact: '+7 (499) 245-06-12, info@linguanet.ru',
      description: 'Университет с программами по лингвистике и переводу, дополнительным образованием и курсами иностранных языков. Метка у главного корпуса.',
      keywords: ['образовательные учреждения', 'университет', 'мглу', 'лингвистика', 'перевод', 'курсы'],
      coords: [55.73876, 37.593983],
      source: 'https://www.linguanet.ru/kontakty/',
      mapSource: 'https://yandex.com/maps/213/moscow/house/ulitsa_ostozhenka_38s1/Z04Ycw5jQE0EQFtvfXtyeXtmbQ%3D%3D/inside/'
    }
  ];

  let map = null;
  let markersLayer = null;

  function matchesFilters(item, query, type) {
    const q = query.trim().toLowerCase();
    const byType = !type || item.type === type;
    if (!byType) {
      return false;
    }
    if (!q) {
      return true;
    }
    const haystack = [
      item.name,
      item.address,
      item.description,
      ...(item.keywords || [])
    ].join(' ').toLowerCase();
    return haystack.includes(q);
  }

  function renderDetails(item) {
    const box = document.getElementById('resource-details');
    if (!box) {
      return;
    }
    if (!item) {
      box.innerHTML = '<p class="text-muted mb-0">Выберите метку на карте, чтобы увидеть подробности.</p>';
      return;
    }
    box.innerHTML = `
      <div class="border rounded-3 p-3 bg-white">
        <h3 class="h5 mb-2">${item.name}</h3>
        <p class="mb-1"><strong>Адрес:</strong> ${item.address}</p>
        <p class="mb-1"><strong>Часы работы:</strong> ${item.hours}</p>
        <p class="mb-1"><strong>Контакты:</strong> ${item.contact}</p>
        <p class="mb-2">${item.description}</p>
        <p class="mb-2">
          <a href="${item.source}" target="_blank" rel="noopener noreferrer">Официальный источник</a> ·
          <a href="${item.mapSource}" target="_blank" rel="noopener noreferrer">Адрес на карте</a>
        </p>
        <p class="small text-muted mb-0">Сведения проверены 25.12.2026. Перед визитом уточните расписание.</p>
      </div>
    `;
  }

  function renderMarkers(filtered) {
    markersLayer.clearLayers();
    filtered.forEach((item) => {
      const marker = L.marker(item.coords);
      marker.bindPopup(`<strong>${item.name}</strong><br>${item.address}`);
      marker.on('click', () => renderDetails(item));
      markersLayer.addLayer(marker);
    });
  }

  function applyFilters() {
    const query = document.getElementById('resource-search').value;
    const type = document.getElementById('resource-filter').value;
    const filtered = resources.filter((item) => matchesFilters(item, query, type));
    renderMarkers(filtered);
    if (filtered.length === 1) {
      renderDetails(filtered[0]);
      map.setView(filtered[0].coords, 13);
    } else if (!filtered.length) {
      renderDetails(null);
      document.getElementById('resource-details').innerHTML =
        '<p class="text-muted mb-0">Ничего не найдено по заданным условиям.</p>';
    } else {
      renderDetails(null);
    }
  }

  function init() {
    const mapNode = document.getElementById('resources-map');
    if (!mapNode || typeof L === 'undefined') {
      return;
    }

    map = L.map(mapNode).setView([55.7558, 37.6173], 12);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap'
    }).addTo(map);

    markersLayer = L.layerGroup().addTo(map);
    renderMarkers(resources);
    renderDetails(null);

    document.getElementById('resource-search').addEventListener('input', applyFilters);
    document.getElementById('resource-filter').addEventListener('change', applyFilters);
  }

  return { init };
})();
