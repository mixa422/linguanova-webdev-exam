/* Работа с CRUD API экзамена */
const ApiClient = (() => {
  function buildUrl(path, query = {}) {
    const url = new URL(`${APP_CONFIG.apiBaseUrl}${path}`);
    url.searchParams.set('api_key', APP_CONFIG.apiKey);
    Object.entries(query).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        url.searchParams.set(key, value);
      }
    });
    return url.toString();
  }

  async function request(path, options = {}) {
    const response = await fetch(buildUrl(path), {
      ...options,
      headers: {
        Accept: 'application/json',
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...(options.headers || {})
      }
    });

    let data = null;
    const text = await response.text();
    if (text) {
      try {
        data = JSON.parse(text);
      } catch (error) {
        throw new Error('Сервер вернул некорректный JSON');
      }
    }

    if (!response.ok) {
      const message = (data && (data.error || data.message))
        || `Ошибка запроса (${response.status})`;
      throw new Error(message);
    }

    return data;
  }

  return {
    getCourses: () => request('/courses'),
    getCourse: (id) => request(`/course/${id}`),
    getTutors: () => request('/tutors'),
    getTutor: (id) => request(`/tutors/${id}`),
    getOrders: () => request('/orders'),
    getOrder: (id) => request(`/orders/${id}`),
    createOrder: (payload) => request('/orders', {
      method: 'POST',
      body: JSON.stringify(payload)
    }),
    updateOrder: (id, payload) => request(`/orders/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload)
    }),
    deleteOrder: (id) => request(`/orders/${id}`, {
      method: 'DELETE'
    })
  };
})();
