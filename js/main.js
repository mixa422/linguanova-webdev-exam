/* Логика главной страницы: курсы, репетиторы, оформление заявки */
(() => {
  const state = {
    courses: [],
    tutors: [],
    filteredCourses: [],
    filteredTutors: [],
    coursePage: 1,
    selectedCourseId: null,
    selectedTutorId: null,
    currentCourse: null,
    currentTutor: null,
    dateTimeMap: {}
  };

  const orderModalEl = document.getElementById('orderModal');
  const orderModal = orderModalEl ? new bootstrap.Modal(orderModalEl) : null;

  function escapeHtml(value) {
    return String(value)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll('\'', '&#39;');
  }

  function shorten(text, max = 90) {
    const value = String(text || '');
    if (value.length <= max) {
      return value;
    }
    return `${value.slice(0, max - 1)}…`;
  }

  function normalizeLevel(level) {
    const value = String(level || '').toLowerCase();
    if (value.includes('begin') || value.includes('нач')) {
      return 'Beginner';
    }
    if (value.includes('inter') || value.includes('сред')) {
      return 'Intermediate';
    }
    if (value.includes('adv') || value.includes('прод')) {
      return 'Advanced';
    }
    return level;
  }

  function levelLabel(level) {
    const map = {
      Beginner: 'Начальный',
      Intermediate: 'Средний',
      Advanced: 'Продвинутый'
    };
    return map[normalizeLevel(level)] || level;
  }

  function getSelectedCourse() {
    return state.courses.find((course) => course.id === state.selectedCourseId) || null;
  }

  function getSelectedTutor() {
    return state.tutors.find((tutor) => tutor.id === state.selectedTutorId) || null;
  }

  function filterCourses() {
    const nameQuery = document.getElementById('course-search-name').value.trim().toLowerCase();
    const level = document.getElementById('course-search-level').value;

    state.filteredCourses = state.courses.filter((course) => {
      const byName = !nameQuery || String(course.name).toLowerCase().includes(nameQuery);
      const byLevel = !level || normalizeLevel(course.level) === level;
      return byName && byLevel;
    });

    const maxPage = Math.max(1, Math.ceil(state.filteredCourses.length / APP_CONFIG.pageSize));
    if (state.coursePage > maxPage) {
      state.coursePage = maxPage;
    }
    renderCourses();
  }

  function renderPagination(containerId, page, totalItems, onChange) {
    const container = document.getElementById(containerId);
    const totalPages = Math.max(1, Math.ceil(totalItems / APP_CONFIG.pageSize));
    container.innerHTML = '';

    if (totalItems === 0) {
      return;
    }

    for (let i = 1; i <= totalPages; i += 1) {
      const li = document.createElement('li');
      li.className = `page-item${i === page ? ' active' : ''}`;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'page-link';
      btn.textContent = String(i);
      btn.addEventListener('click', () => onChange(i));
      li.appendChild(btn);
      container.appendChild(li);
    }
  }

  function renderCourses() {
    const list = document.getElementById('courses-list');
    const start = (state.coursePage - 1) * APP_CONFIG.pageSize;
    const pageItems = state.filteredCourses.slice(start, start + APP_CONFIG.pageSize);

    if (!pageItems.length) {
      list.innerHTML = '<div class="col-12"><p class="text-muted mb-0">Курсы не найдены.</p></div>';
      renderPagination('courses-pagination', 1, 0, () => {});
      return;
    }

    list.innerHTML = pageItems.map((course) => {
      const selected = course.id === state.selectedCourseId ? ' is-selected' : '';
      return `
        <div class="col-md-6 col-xl-4">
          <article class="course-card${selected}" data-course-id="${course.id}">
            <h3 class="h5">${escapeHtml(course.name)}</h3>
            <p class="small text-muted mb-2"
              data-bs-toggle="tooltip"
              title="${escapeHtml(course.description)}">
              ${escapeHtml(shorten(course.description))}
            </p>
            <p class="mb-1"><strong>Преподаватель:</strong> ${escapeHtml(course.teacher)}</p>
            <p class="mb-1"><strong>Уровень:</strong> ${escapeHtml(levelLabel(course.level))}</p>
            <p class="mb-1"><strong>Длительность:</strong> ${course.total_length} нед. × ${course.week_length} ч</p>
            <p class="mb-3"><strong>Ставка:</strong> ${Pricing.formatMoney(course.course_fee_per_hour)}/час</p>
            <div class="d-flex gap-2">
              <button type="button" class="btn btn-outline-primary btn-sm select-course-btn">Выбрать</button>
              <button type="button" class="btn btn-success btn-sm apply-course-btn">Подать заявку</button>
            </div>
          </article>
        </div>
      `;
    }).join('');

    list.querySelectorAll('.select-course-btn').forEach((btn) => {
      btn.addEventListener('click', (event) => {
        const card = event.target.closest('[data-course-id]');
        selectCourse(Number(card.dataset.courseId));
      });
    });

    list.querySelectorAll('.apply-course-btn').forEach((btn) => {
      btn.addEventListener('click', (event) => {
        const card = event.target.closest('[data-course-id]');
        selectCourse(Number(card.dataset.courseId));
        openCourseOrderModal();
      });
    });

    renderPagination('courses-pagination', state.coursePage, state.filteredCourses.length, (page) => {
      state.coursePage = page;
      renderCourses();
    });

    const tooltipTriggerList = [].slice.call(list.querySelectorAll('[data-bs-toggle="tooltip"]'));
    tooltipTriggerList.forEach((el) => bootstrap.Tooltip.getOrCreateInstance(el));
  }

  function selectCourse(courseId) {
    state.selectedCourseId = courseId;
    state.currentCourse = getSelectedCourse();
    document.getElementById('course-apply-btn').disabled = !state.currentCourse;
    renderCourses();
    filterTutors();
    const hint = document.getElementById('tutors-course-hint');
    if (state.currentCourse) {
      hint.textContent = `Показаны репетиторы, подходящие к курсу «${state.currentCourse.name}» (уровень ${levelLabel(state.currentCourse.level)}).`;
    }
  }

  function fillLanguageOptions() {
    const select = document.getElementById('tutor-language');
    const languages = new Set();
    state.tutors.forEach((tutor) => {
      (tutor.languages_offered || []).forEach((lang) => languages.add(lang));
    });
    const current = select.value;
    select.innerHTML = '<option value="">Все языки</option>';
    [...languages].sort().forEach((lang) => {
      const option = document.createElement('option');
      option.value = lang;
      option.textContent = lang;
      select.appendChild(option);
    });
    select.value = current;
  }

  function filterTutors() {
    const language = document.getElementById('tutor-language').value;
    const level = document.getElementById('tutor-level').value;
    const experience = document.getElementById('tutor-experience').value;
    const selectedCourse = getSelectedCourse();

    state.filteredTutors = state.tutors.filter((tutor) => {
      const byLanguage = !language
        || (tutor.languages_offered || []).includes(language)
        || (tutor.languages_spoken || []).includes(language);
      const byLevel = !level || normalizeLevel(tutor.language_level) === level;
      const byExperience = experience === ''
        || Number(tutor.work_experience) >= Number(experience);
      const byCourse = !selectedCourse
        || normalizeLevel(tutor.language_level) === normalizeLevel(selectedCourse.level)
        || (tutor.languages_offered || []).some((lang) =>
          String(selectedCourse.name).toLowerCase().includes(String(lang).toLowerCase()));
      return byLanguage && byLevel && byExperience && byCourse;
    });

    renderTutors();
  }

  function renderTutors() {
    const tbody = document.getElementById('tutors-table-body');
    if (!state.filteredTutors.length) {
      tbody.innerHTML = '<tr><td colspan="7" class="text-center text-muted">Репетиторы не найдены.</td></tr>';
      document.getElementById('tutor-order-btn').disabled = true;
      return;
    }

    tbody.innerHTML = state.filteredTutors.map((tutor) => {
      const selected = tutor.id === state.selectedTutorId ? ' table-selected' : '';
      const languages = (tutor.languages_spoken || []).join(', ');
      return `
        <tr class="tutor-row${selected}" data-tutor-id="${tutor.id}">
          <td><img class="tutor-photo" src="${APP_CONFIG.tutorPlaceholderImage}" alt="Фото ${escapeHtml(tutor.name)}"></td>
          <td>${escapeHtml(tutor.name)}</td>
          <td>${escapeHtml(levelLabel(tutor.language_level))}</td>
          <td>${escapeHtml(languages)}</td>
          <td>${tutor.work_experience}</td>
          <td>${Pricing.formatMoney(tutor.price_per_hour)}</td>
          <td>
            <button type="button" class="btn btn-sm btn-outline-primary select-tutor-btn">Выбрать</button>
          </td>
        </tr>
      `;
    }).join('');

    tbody.querySelectorAll('.select-tutor-btn').forEach((btn) => {
      btn.addEventListener('click', (event) => {
        const row = event.target.closest('[data-tutor-id]');
        selectTutor(Number(row.dataset.tutorId));
      });
    });
  }

  function selectTutor(tutorId) {
    state.selectedTutorId = tutorId;
    state.currentTutor = getSelectedTutor();
    document.getElementById('tutor-order-btn').disabled = !state.currentTutor;
    renderTutors();
  }

  function buildDateTimeMap(startDates) {
    const map = {};
    (startDates || []).forEach((iso) => {
      const date = iso.slice(0, 10);
      const time = iso.slice(11, 16);
      if (!map[date]) {
        map[date] = [];
      }
      if (!map[date].includes(time)) {
        map[date].push(time);
      }
    });
    Object.keys(map).forEach((date) => map[date].sort());
    return map;
  }

  function fillDateOptions(dateTimeMap, preferredDate = '') {
    const dateSelect = document.getElementById('order-date');
    const dates = Object.keys(dateTimeMap).sort();
    dateSelect.innerHTML = dates.length
      ? '<option value="">Выберите дату</option>'
        + dates.map((date) => `<option value="${date}">${date}</option>`).join('')
      : '<option value="">Нет доступных дат</option>';
    if (preferredDate && dates.includes(preferredDate)) {
      dateSelect.value = preferredDate;
    }
    updateTimeOptions();
  }

  function updateTimeOptions(preferredTime = '') {
    const dateSelect = document.getElementById('order-date');
    const timeSelect = document.getElementById('order-time');
    const date = dateSelect.value;
    const times = state.dateTimeMap[date] || [];

    if (!date || !times.length) {
      timeSelect.disabled = true;
      timeSelect.innerHTML = '<option value="">Сначала выберите дату</option>';
      return;
    }

    timeSelect.disabled = false;
    timeSelect.innerHTML = times.map((time) => {
      const end = Pricing.addHoursToTime(time, state.currentCourse
        ? state.currentCourse.week_length
        : Number(document.getElementById('order-tutor-duration').value || 1));
      return `<option value="${time}">${time} – ${end}</option>`;
    }).join('');

    if (preferredTime && times.includes(preferredTime)) {
      timeSelect.value = preferredTime;
    }
  }

  function getManualOptions() {
    return {
      supplementary: document.getElementById('opt-supplementary').checked,
      personalized: document.getElementById('opt-personalized').checked,
      excursions: document.getElementById('opt-excursions').checked,
      assessment: document.getElementById('opt-assessment').checked,
      interactive: document.getElementById('opt-interactive').checked
    };
  }

  function updatePriceAndFlags() {
    const mode = document.getElementById('order-mode').value;
    const dateStart = document.getElementById('order-date').value;
    const timeStart = document.getElementById('order-time').value;
    const persons = Number(document.getElementById('order-persons').value);
    const manual = getManualOptions();

    const durationInput = document.getElementById('order-tutor-duration');
    if (!dateStart || !timeStart || !Number.isInteger(persons) || persons < 1 || persons > 20
        || (mode === 'create-tutor' && !durationInput.checkValidity())) {
      document.getElementById('order-price').textContent = '0 ₽';
      document.getElementById('opt-early').checked = false;
      document.getElementById('opt-group').checked = false;
      document.getElementById('opt-intensive').checked = false;
      document.getElementById('option-chips').innerHTML = '';
      return null;
    }

    let result;
    if (mode === 'create-course' && state.currentCourse) {
      const durationInHours = Number(state.currentCourse.total_length)
        * Number(state.currentCourse.week_length);
      result = Pricing.calculateCoursePrice({
        courseFeePerHour: state.currentCourse.course_fee_per_hour,
        durationInHours,
        dateStart,
        timeStart,
        studentsNumber: persons,
        weekLength: state.currentCourse.week_length,
        totalLength: state.currentCourse.total_length,
        ...manual
      });

      const endDate = Pricing.addWeeksToDate(dateStart, state.currentCourse.total_length);
      document.getElementById('order-duration-info').value =
        `${state.currentCourse.total_length} нед. (${durationInHours} ч), окончание: ${endDate}`;
    } else if (state.currentTutor) {
      const duration = Number(document.getElementById('order-tutor-duration').value || 1);
      result = Pricing.calculateTutorPrice({
        pricePerHour: state.currentTutor.price_per_hour,
        duration,
        dateStart,
        timeStart,
        studentsNumber: persons,
        ...manual
      });
    } else {
      return null;
    }

    document.getElementById('opt-early').checked = result.flags.early_registration;
    document.getElementById('opt-group').checked = result.flags.group_enrollment;
    document.getElementById('opt-intensive').checked = result.flags.intensive_course;
    document.getElementById('order-price').textContent = Pricing.formatMoney(result.price);

    const chips = document.getElementById('option-chips');
    const chipItems = [];
    if (result.flags.early_registration) {
      chipItems.push(['Ранняя регистрация', true]);
    }
    if (result.flags.group_enrollment) {
      chipItems.push(['Группа 5+', true]);
    }
    if (result.flags.intensive_course) {
      chipItems.push(['Интенсив', true]);
    }
    chips.innerHTML = chipItems
      .map(([label, active]) => `<span class="option-chip${active ? ' is-active' : ''}">${label}</span>`)
      .join('');

    return result;
  }

  function setOrderFormMode(mode) {
    document.getElementById('order-mode').value = mode;
    const title = document.getElementById('orderModalTitle');
    const submitBtn = document.getElementById('order-submit-btn');
    const courseWrap = document.getElementById('field-course-name-wrap');
    const durationWrap = document.getElementById('field-duration-wrap');
    const tutorDurationWrap = document.getElementById('field-tutor-duration-wrap');
    const durationInput = document.getElementById('order-tutor-duration');

    if (mode === 'create-course') {
      title.textContent = 'Оформление заявки';
      submitBtn.textContent = 'Отправить';
      courseWrap.hidden = false;
      durationWrap.hidden = false;
      tutorDurationWrap.hidden = true;
      durationInput.disabled = true;
      durationInput.required = false;
    } else {
      title.textContent = 'Оформление заявки';
      submitBtn.textContent = 'Отправить';
      courseWrap.hidden = true;
      durationWrap.hidden = true;
      tutorDurationWrap.hidden = false;
      durationInput.disabled = false;
      durationInput.required = true;
    }
  }

  function openCourseOrderModal() {
    const course = getSelectedCourse();
    if (!course) {
      Notifications.warning('Сначала выберите курс.');
      return;
    }

    state.currentCourse = course;
    state.currentTutor = null;
    setOrderFormMode('create-course');

    document.getElementById('order-id').value = '';
    document.getElementById('order-course-id').value = course.id;
    document.getElementById('order-tutor-id').value = '';
    document.getElementById('order-course-name').value = course.name;
    document.getElementById('order-teacher').value = course.teacher;
    document.getElementById('order-duration-info').value = `${course.total_length} нед.`;
    document.getElementById('order-persons').value = 1;
    document.querySelectorAll('.order-option').forEach((input) => {
      input.checked = false;
    });

    state.dateTimeMap = buildDateTimeMap(course.start_dates);
    fillDateOptions(state.dateTimeMap);
    updatePriceAndFlags();
    orderModal.show();
  }

  function openTutorOrderModal() {
    const tutor = getSelectedTutor();
    if (!tutor) {
      Notifications.warning('Сначала выберите репетитора.');
      return;
    }

    state.currentTutor = tutor;
    state.currentCourse = null;
    setOrderFormMode('create-tutor');

    document.getElementById('order-id').value = '';
    document.getElementById('order-course-id').value = '';
    document.getElementById('order-tutor-id').value = tutor.id;
    document.getElementById('order-course-name').value = '';
    document.getElementById('order-teacher').value = tutor.name;
    document.getElementById('order-persons').value = 1;
    document.getElementById('order-tutor-duration').value = 1;
    document.querySelectorAll('.order-option').forEach((input) => {
      input.checked = false;
    });

    const today = new Date();
    const dates = [];
    for (let i = 1; i <= 14; i += 1) {
      const d = new Date(today);
      d.setDate(today.getDate() + i);
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      const isoDate = `${d.getFullYear()}-${month}-${day}`;
      dates.push(isoDate);
    }
    state.dateTimeMap = {};
    dates.forEach((date) => {
      state.dateTimeMap[date] = ['09:00', '12:00', '17:00', '18:00'];
    });
    fillDateOptions(state.dateTimeMap);
    updatePriceAndFlags();
    orderModal.show();
  }

  function buildOrderPayload(result) {
    const mode = document.getElementById('order-mode').value;
    const payload = {
      date_start: document.getElementById('order-date').value,
      time_start: document.getElementById('order-time').value,
      persons: Number(document.getElementById('order-persons').value),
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

    if (mode === 'create-course') {
      payload.course_id = Number(document.getElementById('order-course-id').value);
      payload.tutor_id = 0;
      payload.duration = Number(state.currentCourse.total_length)
        * Number(state.currentCourse.week_length);
    } else {
      payload.tutor_id = Number(document.getElementById('order-tutor-id').value);
      payload.course_id = 0;
      payload.duration = Number(document.getElementById('order-tutor-duration').value);
    }

    return payload;
  }

  async function submitOrder(event) {
    event.preventDefault();
    const result = updatePriceAndFlags();
    if (!result) {
      Notifications.error('Проверьте дату, время, количество студентов и продолжительность.');
      return;
    }

    const payload = buildOrderPayload(result);
    const submitBtn = document.getElementById('order-submit-btn');
    submitBtn.disabled = true;

    try {
      await ApiClient.createOrder(payload);
      Notifications.success('Заявка успешно оформлена.');
      document.getElementById('order-form').reset();
      orderModal.hide();
    } catch (error) {
      Notifications.error(error.message || 'Не удалось оформить заявку.');
    } finally {
      submitBtn.disabled = false;
    }
  }

  async function loadData() {
    try {
      const [courses, tutors] = await Promise.all([
        ApiClient.getCourses(),
        ApiClient.getTutors()
      ]);
      state.courses = Array.isArray(courses) ? courses : [];
      state.tutors = Array.isArray(tutors) ? tutors : [];
      fillLanguageOptions();
      filterCourses();
      filterTutors();
      Notifications.info('Данные курсов и репетиторов загружены.');
    } catch (error) {
      document.getElementById('courses-list').innerHTML =
        `<div class="col-12"><div class="alert alert-danger mb-0">Не удалось загрузить курсы: ${escapeHtml(error.message)}</div></div>`;
      document.getElementById('tutors-table-body').innerHTML =
        `<tr><td colspan="7" class="text-center text-danger">${escapeHtml(error.message)}</td></tr>`;
      Notifications.error(error.message || 'Ошибка загрузки данных API.');
    }
  }

  function bindEvents() {
    document.getElementById('course-search-form').addEventListener('input', () => {
      state.coursePage = 1;
      filterCourses();
    });
    document.getElementById('course-search-form').addEventListener('reset', () => {
      window.setTimeout(() => {
        state.coursePage = 1;
        filterCourses();
      }, 0);
    });

    document.getElementById('tutor-search-form').addEventListener('input', filterTutors);
    document.getElementById('tutor-search-form').addEventListener('change', filterTutors);

    document.getElementById('course-apply-btn').addEventListener('click', openCourseOrderModal);
    document.getElementById('tutor-order-btn').addEventListener('click', openTutorOrderModal);

    document.getElementById('order-date').addEventListener('change', () => {
      updateTimeOptions();
      updatePriceAndFlags();
    });
    document.getElementById('order-time').addEventListener('change', updatePriceAndFlags);
    document.getElementById('order-persons').addEventListener('input', updatePriceAndFlags);
    document.getElementById('order-tutor-duration').addEventListener('input', () => {
      updateTimeOptions(document.getElementById('order-time').value);
      updatePriceAndFlags();
    });
    document.querySelectorAll('.order-option').forEach((input) => {
      input.addEventListener('change', updatePriceAndFlags);
    });

    document.getElementById('order-form').addEventListener('submit', submitOrder);
  }

  document.addEventListener('DOMContentLoaded', () => {
    bindEvents();
    loadData();
    if (typeof ResourcesMap !== 'undefined') {
      ResourcesMap.init();
    }
  });
})();
