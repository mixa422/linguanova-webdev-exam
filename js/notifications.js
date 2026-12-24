/* Область уведомлений (Bootstrap alerts) */
const Notifications = (() => {
  function getContainer() {
    return document.getElementById('notifications-area');
  }

  function show(message, type = 'success') {
    const container = getContainer();
    if (!container) {
      return;
    }

    const alert = document.createElement('div');
    alert.className = `alert alert-${type} alert-dismissible fade show shadow-sm`;
    alert.setAttribute('role', 'alert');
    alert.innerHTML = `
      <span></span>
      <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Закрыть"></button>
    `;
    alert.querySelector('span').textContent = String(message);

    container.prepend(alert);

    window.setTimeout(() => {
      if (!alert.isConnected) {
        return;
      }
      const instance = bootstrap.Alert.getOrCreateInstance(alert);
      instance.close();
    }, APP_CONFIG.notificationTimeoutMs);
  }

  return {
    success: (message) => show(message, 'success'),
    error: (message) => show(message, 'danger'),
    info: (message) => show(message, 'info'),
    warning: (message) => show(message, 'warning')
  };
})();
