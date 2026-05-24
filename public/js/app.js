/* ==========================================================================
   ZF Commerce AI Interior Studio Global App Core Interface Settings
   ========================================================================== */

export const AppCore = {
  // Shared global toast alert utility
  showToast: (message, type = 'info') => {
    // Check if toast container exists
    let toastContainer = document.getElementById('toast-container');
    if (!toastContainer) {
      toastContainer = document.createElement('div');
      toastContainer.id = 'toast-container';
      toastContainer.className = 'position-fixed bottom-0 end-0 p-3';
      toastContainer.style.zIndex = '1090';
      document.body.appendChild(toastContainer);
    }

    const toastId = `toast_${Date.now()}`;
    const bgClass = type === 'success' ? 'bg-success' 
                  : type === 'danger' ? 'bg-danger' 
                  : type === 'warning' ? 'bg-warning text-dark' 
                  : 'bg-dark';

    const toastHTML = `
      <div id="${toastId}" class="toast align-items-center text-white ${bgClass} border-0" role="alert" aria-live="assertive" aria-atomic="true">
        <div class="d-flex">
          <div class="toast-body font-weight-500">
            ${message}
          </div>
          <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Close"></button>
        </div>
      </div>
    `;

    toastContainer.insertAdjacentHTML('beforeend', toastHTML);
    const toastEl = document.getElementById(toastId);
    
    // Use bootstrap instance to show toast
    const bsToast = new bootstrap.Toast(toastEl, { delay: 4000 });
    bsToast.show();

    // Clean up DOM after hide
    toastEl.addEventListener('hidden.bs.toast', () => {
      toastEl.remove();
    });
  },

  formatCurrency: (value) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(value);
  },

  // Synchronize sidebar elements highlight automatically
  syncNavbarActiveState: () => {
    const currentPath = window.location.pathname;
    const navLinks = document.querySelectorAll('.nav-link-custom');
    
    navLinks.forEach(link => {
      const linkHref = link.getAttribute('href');
      if (currentPath.includes(linkHref) || (currentPath === '/' && linkHref.includes('dashboard.html'))) {
        link.classList.add('active');
      } else {
        link.classList.remove('active');
      }
    });
  },

  checkZohoConnection: async () => {
    try {
      const response = await fetch('/api/zoho/status');
      const payload = await response.json();
      return payload.success ? payload.data : null;
    } catch (err) {
      console.error('Failed to contact server connection status', err);
      return null;
    }
  }
};

// Auto-run bootstrap binds on load
document.addEventListener('DOMContentLoaded', () => {
  AppCore.syncNavbarActiveState();
});

export default AppCore;
