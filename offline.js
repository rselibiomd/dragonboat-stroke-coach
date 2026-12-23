/* Saves a copy of Stroke Review for use without a signal (see sw.js). */
if ('serviceWorker' in navigator && window.isSecureContext) navigator.serviceWorker.register('sw.js').catch(() => {});
