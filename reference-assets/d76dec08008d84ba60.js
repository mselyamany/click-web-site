/* ═══════════════════════════════════════════════════════════════
   GLOBAL ALERT SYSTEM (ManiAlert)
   - Unified notification center for Managely Cloud (Toast alternative).
   - Centered in the Topbar on desktop, spans full width on mobile.
   
   Usage (anywhere in the system):
   ManiAlert.show('Success message', 'success');
   ManiAlert.show('Error message', 'error');
   ManiAlert.show('Info notice', 'info', 5000); // 5000 = duration in ms
   ═══════════════════════════════════════════════════════════════ */
   
window.ManiAlert = {
    timer: null,

    show(message, type = 'info', duration = 3500) {
        const alertEl = document.getElementById('mnxTopAlert');
        const textEl = document.getElementById('mnxTopAlertText');
        const iconEl = document.getElementById('mnxTopAlertIcon');

        if (!alertEl) return; 

        clearTimeout(this.timer); 

        alertEl.className = 'mnx-top-alert'; 
        alertEl.classList.add(`alert-${type}`);

        let iconClass = 'fas fa-info-circle';
        if (type === 'success') iconClass = 'fas fa-check-circle';
        if (type === 'error') iconClass = 'fas fa-exclamation-triangle';
        iconEl.className = iconClass;

        textEl.textContent = message;
        alertEl.classList.add('is-visible');

        if (duration > 0) {
            this.timer = setTimeout(() => {
                this.hide();
            }, duration);
        }
    },

    hide() {
        const alertEl = document.getElementById('mnxTopAlert');
        if (alertEl) {
            alertEl.classList.remove('is-visible');
        }
    }
};