/* Интерактивная карта учебных ресурсов (Leaflet + OSM) */
const ResourcesMap = (() => {
  const resources = [
    {
      id: 1,
      name: 'Городская библиотека иностранных языков',
      type: 'library',
      address: 'ул. Книжная, 5',
      hours: 'Пн–Сб 10:00–20:00',
      contact: '+7 (495) 111-22-33',
      description: 'Каталог литературы на английском, немецком и французском, залы для самостоятельной подготовки.',
      keywords: ['библиотека', 'ресурсы', 'иностранные языки'],
      coords: [55.7558, 37.6173]
    },
    {
      id: 2,
      name: 'Language Café Mosaic',
      type: 'cafe',
      address: 'ул. Разговорная, 18',
      hours: 'Ежедневно 12:00–23:00',
      contact: 'cafe@mosaic.example',
      description: 'Кафе языкового обмена: разговорные столы, тематические вечера и speaking clubs.',
      keywords: ['кафе', 'языковой клуб', 'обмен'],
      coords: [55.7512, 37.6185]
    },
    {
      id: 3,
      name: 'Культурный центр «Полиглот»',
      type: 'community',
      address: 'пр. Культуры, 7',
      hours: 'Вт–Вс 11:00–19:00',
      contact: '+7 (495) 222-33-44',
      description: 'Кинопоказы, мастер-классы и клубы по интересам для изучающих языки.',
      keywords: ['культурный центр', 'клуб'],
      coords: [55.7601, 37.605]
    },
    {
      id: 4,
      name: 'Частная школа SpeakUp',
      type: 'private',
      address: 'ул. Практическая, 3',
      hours: 'Пн–Пт 09:00–21:00',
      contact: '+7 (495) 333-44-55',
      description: 'Частные языковые курсы и подготовка к IELTS / TOEFL / TestDaF.',
      keywords: ['курсы', 'частные', 'экзамены'],
      coords: [55.7485, 37.6302]
    },
    {
      id: 5,
      name: 'Лингвистический факультет МГУ (ресурсы)',
      type: 'education',
      address: 'Ленинские горы, 1',
      hours: 'Пн–Пт 09:00–18:00',
      contact: 'info@edu.example',
      description: 'Открытые лекции, медиатека и консультации по академическому письму.',
      keywords: ['образовательные учреждения', 'курсы иностранного языка'],
      coords: [55.7033, 37.5303]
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
        <p class="mb-0">${item.description}</p>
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
