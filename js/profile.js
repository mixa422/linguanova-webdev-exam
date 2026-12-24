/* Личный кабинет: просмотр, изменение и удаление заявок */
(() => {
  const state = {
    orders: [],
    coursesById: {},
    tutorsById: {},
    page: 1,
    deleteOrderId: null,
    editingOrder: null
  };

  const detailsModal = new bootstrap.Modal(document.getElementById('detailsModal'));
  const editModal = new bootstrap.Modal(document.getElementById('editOrderModal'));
  const deleteModal = new bootstrap.Modal(document.getElementById('deleteOrderModal'));

  function escapeHtml(value) {
    return String(value ?? '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;');
  }

  function getOrderTitle(order) {
    if (order.course_id) {
      const course = state.coursesById[order.course_id];
      return course ? course.name : `Курс #${order.course_id}`;
    }
    if (order.tutor_id) {
      const tutor = state.tutorsById[order.tutor_id];
      return tutor ? `Репетитор: ${tutor.name}` : `Репетитор #${order.tutor_id}`;
    }
    return 'Заявка';
  }

  function getTeacherName(order) {
    if (order.course_id && state.coursesById[order.course_id]) {
      return state.coursesById[order.course_id].teacher;
    }
    if (order.tutor_id && state.tutorsById[order.tutor_id]) {
      return state.tutorsById[order.tutor_id].name;
    }
    return '—';
  }

  function optionList(order) {
    const labels = {
      early_registration: 'Ранняя регистрация (−10%)',
      group_enrollment: 'Групповая запись (−15%)',
      intensive_course: 'Интенсивный курс (+20%)',
      supplementary: 'Доп. материалы',
      personalized: 'Индивидуальные занятия',
      excursions: 'Экскурсии (+25%)',
      assessment: 'Оценка уровня',
      interactive: 'Онлайн-платформа (+50%)'
    };

    return Object.entries(labels)
      .filter(([key]) => order[key])
      .map(([, label]) => `<li>${label}</li>`)
      .join('') || '<li>Без дополнительных опций</li>';
  }

  function renderPagination() {
    const container = document.getElementById('orders-pagination');
    const totalPages = Math.max(1, Math.ceil(state.orders.length / APP_CONFIG.pageSize));
    container.innerHTML = '';

    if (!state.orders.length) {
      return;
    }

    for (let i = 1; i <= totalPages; i += 1) {
      const li = document.createElement('li');
      li.className = `page-item${i === state.page ? ' active' : ''}`;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'page-link';
      button.textContent = String(i);
      button.addEventListener('click', () => {
        state.page = i;
        renderOrders();
      });
      li.appendChild(button);
      container.appendChild(li);
    }
  }

  function renderOrders() {
    const tbody = document.getElementById('orders-table-body');
    if (!state.orders.length) {
      tbody.innerHTML = `
        <tr>
          <td colspan="5" class="text-center text-muted">
            Заявок пока нет. Оформите заявку на <a href="index.html">главной странице</a>.
          </td>
        </tr>`;
      renderPagination();
      return;
    }

    const start = (state.page - 1) * APP_CONFIG.pageSize;
    const pageItems = state.orders.slice(start, start + APP_CONFIG.pageSize);

    tbody.innerHTML = pageItems.map((order, index) => {
      const number = start + index + 1;
      return `
        <tr data-order-id="${order.id}">
          <td>${number}</td>
          <td>${escapeHtml(getOrderTitle(order))}</td>
          <td>${escapeHtml(order.date_start)} ${escapeHtml(order.time_start || '')}</td>
          <td>${Pricing.formatMoney(order.price)}</td>
          <td>
            <div class="btn-group btn-group-sm" role="group">
              <button type="button" class="btn btn-outline-secondary details-btn">Подробнее</button>
              <button type="button" class="btn btn-outline-primary edit-btn">Изменить</button>
              <button type="button" class="btn btn-outline-danger delete-btn">Удалить</button>
            </div>
          </td>
        </tr>
      `;
    }).join('');

    tbody.querySelectorAll('.details-btn').forEach((btn) => {
      btn.addEventListener('click', (event) => {
        const id = Number(event.target.closest('[data-order-id]').dataset.orderId);
        openDetails(id);
      });
    });
    tbody.querySelectorAll('.edit-btn').forEach((btn) => {
      btn.addEventListener('click', (event) => {
        const id = Number(event.target.closest('[data-order-id]').dataset.orderId);
        openEdit(id);
      });
    });
    tbody.querySelectorAll('.delete-btn').forEach((btn) => {
      btn.addEventListener('click', (event) => {
        const id = Number(event.target.closest('[data-order-id]').dataset.orderId);
        state.deleteOrderId = id;
        deleteModal.show();
      });
    });

    renderPagination();
  }

  function findOrder(id) {
    return state.orders.find((order) => order.id === id);
  }

  async function openDetails(id) {
    const body = document.getElementById('details-modal-body');
    body.textContent = 'Загрузка информации о заявке…';
    detailsModal.show();
    const requestId = String(id);
    body.dataset.requestId = requestId;
    let order;
    try {
      order = await ApiClient.getOrder(id);
      if (!order || typeof order !== 'object') {
        throw new Error('Не удалось получить информацию о заявке.');
      }
    } catch (error) {
      if (body.dataset.requestId === requestId) {
        body.textContent = error.message;
      }
      return;
    }
    if (body.dataset.requestId !== requestId) {
      return;
    }

    const title = getOrderTitle(order);
    const teacher = getTeacherName(order);
    const course = state.coursesById[order.course_id];
    const description = course ? course.description : '';
    body.innerHTML = `
      <p><strong>Название:</strong> ${escapeHtml(title)}</p>
      ${description ? `<p><strong>Описание:</strong> ${escapeHtml(description)}</p>` : ''}
      <p><strong>Преподаватель / репетитор:</strong> ${escapeHtml(teacher)}</p>
      <p><strong>Дата:</strong> ${escapeHtml(order.date_start)}</p>
      <p><strong>Время:</strong> ${escapeHtml(order.time_start)}</p>
      <p><strong>Продолжительность:</strong> ${escapeHtml(order.duration)} ч</p>
      <p><strong>Студентов:</strong> ${escapeHtml(order.persons)}</p>
      <p><strong>Стоимость:</strong> ${Pricing.formatMoney(order.price)}</p>
      <p class="mb-1"><strong>Скидки и надбавки:</strong></p>
      <ul>${optionList(order)}</ul>
    `;
  }

  function recalcEditPrice() {
    const order = state.editingOrder;
    if (!order) {
      return null;
    }

    const dateStart = document.getElementById('edit-date').value;
    const timeStart = document.getElementById('edit-time').value;
    const persons = Number(document.getElementById('edit-persons').value);
    const duration = Number(document.getElementById('edit-duration').value);
    if (!dateStart || !timeStart || !Number.isInteger(persons) || persons < 1 || persons > 20) {
      document.getElementById('edit-price').textContent = '0 ₽';
      return null;
    }
    const options = {
      supplementary: document.getElementById('edit-supplementary').checked,
      personalized: document.getElementById('edit-personalized').checked,
      excursions: document.getElementById('edit-excursions').checked,
      assessment: document.getElementById('edit-assessment').checked,
      interactive: document.getElementById('edit-interactive').checked
    };

    let result;
    if (order.course_id && state.coursesById[order.course_id]) {
      const course = state.coursesById[order.course_id];
      if (!(course.start_dates || []).some((date) => String(date).slice(0, 16) === `${dateStart}T${timeStart}`)) {
        document.getElementById('edit-price').textContent = '0 ₽';
        return null;
      }
      result = Pricing.calculateCoursePrice({
        courseFeePerHour: course.course_fee_per_hour,
        durationInHours: Number(course.total_length) * Number(course.week_length),
        dateStart,
        timeStart,
        studentsNumber: persons,
        weekLength: course.week_length,
        totalLength: course.total_length,
        ...options
      });
    } else if (order.tutor_id && state.tutorsById[order.tutor_id]) {
      if (!Number.isInteger(duration) || duration < 1 || duration > 40) {
        document.getElementById('edit-price').textContent = '0 ₽';
        return null;
      }
      const tutor = state.tutorsById[order.tutor_id];
      result = Pricing.calculateTutorPrice({
        pricePerHour: tutor.price_per_hour,
        duration,
        dateStart,
        timeStart,
        studentsNumber: persons,
        ...options
      });
    } else {
      document.getElementById('edit-price').textContent = 'Недоступно';
      return null;
    }

    document.getElementById('edit-early').checked = result.flags.early_registration;
    document.getElementById('edit-group').checked = result.flags.group_enrollment;
    document.getElementById('edit-intensive').checked = result.flags.intensive_course;
    document.getElementById('edit-price').textContent = Pricing.formatMoney(result.price);
    return result;
  }

  function openEdit(id) {
    const order = findOrder(id);
    if (!order) {
      return;
    }

    state.editingOrder = order;
    document.getElementById('edit-order-id').value = order.id;
    document.getElementById('edit-course-id').value = order.course_id || '';
    document.getElementById('edit-tutor-id').value = order.tutor_id || '';
    document.getElementById('edit-title').value = getOrderTitle(order);
    document.getElementById('edit-teacher').value = getTeacherName(order);
    document.getElementById('edit-date').value = order.date_start;
    document.getElementById('edit-time').value = String(order.time_start || '').slice(0, 5);
    const durationInput = document.getElementById('edit-duration');
    const course = state.coursesById[order.course_id];
    durationInput.readOnly = Boolean(course);
    if (course) {
      durationInput.removeAttribute('max');
      durationInput.value = Number(course.total_length) * Number(course.week_length);
    } else {
      durationInput.max = 40;
      durationInput.value = order.duration;
    }
    document.getElementById('edit-persons').value = order.persons;

    document.getElementById('edit-supplementary').checked = Boolean(order.supplementary);
    document.getElementById('edit-personalized').checked = Boolean(order.personalized);
    document.getElementById('edit-excursions').checked = Boolean(order.excursions);
    document.getElementById('edit-assessment').checked = Boolean(order.assessment);
    document.getElementById('edit-interactive').checked = Boolean(order.interactive);

    recalcEditPrice();
    editModal.show();
  }

  async function saveEdit(event) {
    event.preventDefault();
    const saveButton = document.getElementById('save-edit-btn');
    if (saveButton.disabled) {
      return;
    }
    const orderId = Number(document.getElementById('edit-order-id').value);
    const result = recalcEditPrice();
    if (!result) {
      Notifications.error('Проверьте параметры заявки. Для курса выберите доступные дату и время.');
      return;
    }

    const payload = {
      date_start: document.getElementById('edit-date').value,
      time_start: document.getElementById('edit-time').value,
      duration: Number(document.getElementById('edit-duration').value),
      persons: Number(document.getElementById('edit-persons').value),
      price: result.price,
      early_registration: result.flags.early_registration,
      group_enrollment: result.flags.group_enrollment,
      intensive_course: result.flags.intensive_course,
      supplementary: result.flags.supplementary,
      personalized: result.flags.personalized,
      excursions: result.flags.excursions,
      assessment: result.flags.assessment,
      interactive: result.flags.interactive
    };

    const courseId = Number(document.getElementById('edit-course-id').value);
    const tutorId = Number(document.getElementById('edit-tutor-id').value);
    if (courseId) {
      payload.course_id = courseId;
      payload.tutor_id = 0;
    } else if (tutorId) {
      payload.tutor_id = tutorId;
      payload.course_id = 0;
    }

    saveButton.disabled = true;
    try {
      const updated = await ApiClient.updateOrder(orderId, payload);
      const index = state.orders.findIndex((item) => item.id === orderId);
      if (index >= 0) {
        state.orders[index] = { ...state.orders[index], ...payload, ...updated };
      }
      renderOrders();
      document.getElementById('edit-order-form').reset();
      editModal.hide();
      Notifications.success('Заявка успешно обновлена.');
    } catch (error) {
      Notifications.error(error.message || 'Ошибка при сохранении заявки.');
    } finally {
      saveButton.disabled = false;
    }
  }

  async function confirmDelete() {
    const button = document.getElementById('confirm-delete-btn');
    const orderId = state.deleteOrderId;
    if (!orderId || button.disabled) {
      return;
    }

    button.disabled = true;
    try {
      await ApiClient.deleteOrder(orderId);
      state.orders = state.orders.filter((order) => order.id !== orderId);
      const maxPage = Math.max(1, Math.ceil(state.orders.length / APP_CONFIG.pageSize));
      if (state.page > maxPage) {
        state.page = maxPage;
      }
      state.deleteOrderId = null;
      deleteModal.hide();
      renderOrders();
      Notifications.success('Заявка удалена.');
    } catch (error) {
      Notifications.error(error.message || 'Не удалось удалить заявку.');
    } finally {
      button.disabled = false;
    }
  }

  async function loadData() {
    try {
      const [orders, courses, tutors] = await Promise.allSettled([
        ApiClient.getOrders(),
        ApiClient.getCourses(),
        ApiClient.getTutors()
      ]);

      if (orders.status === 'rejected') {
        throw orders.reason;
      }
      if (!Array.isArray(orders.value)) {
        throw new Error('Сервер вернул некорректный список заявок.');
      }
      state.orders = orders.value;
      const courseList = Array.isArray(courses.value) ? courses.value : [];
      const tutorList = Array.isArray(tutors.value) ? tutors.value : [];
      state.coursesById = Object.fromEntries(courseList.map((item) => [item.id, item]));
      state.tutorsById = Object.fromEntries(tutorList.map((item) => [item.id, item]));
      renderOrders();
      if (courses.status === 'rejected' || tutors.status === 'rejected') {
        Notifications.warning('Не удалось загрузить часть сведений о курсах и репетиторах.');
      }
    } catch (error) {
      document.getElementById('orders-table-body').innerHTML =
        `<tr><td colspan="5" class="text-center text-danger">${escapeHtml(error.message)}</td></tr>`;
      Notifications.error(error.message || 'Ошибка загрузки заявок.');
    }
  }

  function bindEvents() {
    document.getElementById('edit-order-form').addEventListener('submit', saveEdit);
    document.getElementById('confirm-delete-btn').addEventListener('click', confirmDelete);

    ['edit-date', 'edit-time', 'edit-duration', 'edit-persons',
      'edit-supplementary', 'edit-personalized', 'edit-excursions',
      'edit-assessment', 'edit-interactive'].forEach((id) => {
      document.getElementById(id).addEventListener('input', recalcEditPrice);
      document.getElementById(id).addEventListener('change', recalcEditPrice);
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    bindEvents();
    loadData();
  });
})();
