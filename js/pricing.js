/* Расчёт стоимости заявки по формуле из методички */
const Pricing = (() => {
  const MORNING_SURCHARGE = 400;
  const EVENING_SURCHARGE = 1000;
  const WEEKEND_MULTIPLIER = 1.5;
  const WEEKDAY_MULTIPLIER = 1;

  function parseTimeToMinutes(time) {
    const [hours, minutes] = String(time).split(':').map(Number);
    return hours * 60 + (minutes || 0);
  }

  function isWeekendOrHoliday(dateString) {
    const date = new Date(`${dateString}T00:00:00`);
    const day = date.getDay();
    const month = date.getMonth() + 1;
    const dayOfMonth = date.getDate();
    // Федеральные праздничные даты, без ежегодных переносов выходных.
    const fixedHolidays = ['2-23', '3-8', '5-1', '5-9', '6-12', '11-4'];
    return day === 0 || day === 6
      || (month === 1 && dayOfMonth <= 8)
      || fixedHolidays.includes(`${month}-${dayOfMonth}`);
  }

  function getMorningSurcharge(timeStart) {
    const minutes = parseTimeToMinutes(timeStart);
    return minutes >= 9 * 60 && minutes < 12 * 60 ? MORNING_SURCHARGE : 0;
  }

  function getEveningSurcharge(timeStart) {
    const minutes = parseTimeToMinutes(timeStart);
    return minutes >= 18 * 60 && minutes <= 20 * 60 ? EVENING_SURCHARGE : 0;
  }

  function isEarlyRegistration(dateString) {
    const start = new Date(`${dateString}T00:00:00`);
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    const day = now.getDate();
    now.setDate(1);
    now.setMonth(now.getMonth() + 1);
    const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    now.setDate(Math.min(day, lastDay));
    return start >= now;
  }

  function buildOptionsFlags({
    dateStart,
    studentsNumber,
    weekLength,
    totalLength,
    supplementary,
    personalized,
    excursions,
    assessment,
    interactive
  }) {
    return {
      early_registration: isEarlyRegistration(dateStart),
      group_enrollment: Number(studentsNumber) >= 5,
      intensive_course: Number(weekLength) >= 5,
      supplementary: Boolean(supplementary),
      personalized: Boolean(personalized),
      excursions: Boolean(excursions),
      assessment: Boolean(assessment),
      interactive: Boolean(interactive),
      totalLength: Number(totalLength) || 0
    };
  }

  function calculateCoursePrice({
    courseFeePerHour,
    durationInHours,
    dateStart,
    timeStart,
    studentsNumber,
    weekLength,
    totalLength,
    supplementary = false,
    personalized = false,
    excursions = false,
    assessment = false,
    interactive = false
  }) {
    const weekendMultiplier = isWeekendOrHoliday(dateStart)
      ? WEEKEND_MULTIPLIER
      : WEEKDAY_MULTIPLIER;
    const morningSurcharge = getMorningSurcharge(timeStart);
    const eveningSurcharge = getEveningSurcharge(timeStart);

    let total = ((Number(courseFeePerHour) * Number(durationInHours) * weekendMultiplier)
      + morningSurcharge
      + eveningSurcharge) * Number(studentsNumber);

    const flags = buildOptionsFlags({
      dateStart,
      studentsNumber,
      weekLength,
      totalLength,
      supplementary,
      personalized,
      excursions,
      assessment,
      interactive
    });

    if (flags.intensive_course) {
      total *= 1.2;
    }
    if (flags.early_registration) {
      total *= 0.9;
    }
    if (flags.group_enrollment) {
      total *= 0.85;
    }
    if (flags.excursions) {
      total *= 1.25;
    }
    if (flags.interactive) {
      total *= 1.5;
    }
    if (flags.supplementary) {
      total += 2000 * Number(studentsNumber);
    }
    if (flags.personalized) {
      total += 1500 * Number(totalLength);
    }
    if (flags.assessment) {
      total += 300;
    }

    return {
      price: Math.round(total),
      flags,
      details: {
        weekendMultiplier,
        morningSurcharge,
        eveningSurcharge,
        durationInHours: Number(durationInHours)
      }
    };
  }

  function calculateTutorPrice({
    pricePerHour,
    duration,
    dateStart,
    timeStart,
    studentsNumber,
    supplementary = false,
    personalized = false,
    excursions = false,
    assessment = false,
    interactive = false
  }) {
    return calculateCoursePrice({
      courseFeePerHour: pricePerHour,
      durationInHours: duration,
      dateStart,
      timeStart,
      studentsNumber,
      weekLength: duration,
      totalLength: 1,
      supplementary,
      personalized,
      excursions,
      assessment,
      interactive
    });
  }

  function addHoursToTime(timeStart, hoursToAdd) {
    const [h, m] = String(timeStart).split(':').map(Number);
    const totalMinutes = h * 60 + (m || 0) + Number(hoursToAdd) * 60;
    const endHours = Math.floor(totalMinutes / 60) % 24;
    const endMinutes = totalMinutes % 60;
    return `${String(endHours).padStart(2, '0')}:${String(endMinutes).padStart(2, '0')}`;
  }

  function addWeeksToDate(dateStart, weeks) {
    const date = new Date(`${dateStart}T00:00:00`);
    // Если занятия проводятся раз в неделю, первое занятие уже входит в курс.
    date.setDate(date.getDate() + Math.max(0, Number(weeks) - 1) * 7);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  function formatMoney(value) {
    return `${Number(value).toLocaleString('ru-RU')} ₽`;
  }

  return {
    calculateCoursePrice,
    calculateTutorPrice,
    addHoursToTime,
    addWeeksToDate,
    formatMoney,
    isEarlyRegistration
  };
})();
