/* ==========================================================================
   ZF Commerce AI Interior Studio — Dashboard Page Controller
   ========================================================================== */

import AppCore from './app.js';

const Dashboard = {
  zohoStatus: null,
  products: [],
  recentRenders: [],

  init: async () => {
    Dashboard.checkUrlParams();
    await Dashboard.loadZohoStatus();
    await Dashboard.loadProducts();
    Dashboard.loadRecentRenders();
    Dashboard.renderStats();
  },

  checkUrlParams: () => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('connected') === 'true') {
      AppCore.showToast('✅ Zoho Commerce connected successfully!', 'success');
      history.replaceState({}, '', '/pages/dashboard.html');
    }
    if (params.get('error')) {
      AppCore.showToast(`❌ Connection error: ${params.get('error')}`, 'danger');
      history.replaceState({}, '', '/pages/dashboard.html');
    }
  },

  loadZohoStatus: async () => {
    try {
      const res = await fetch('/api/zoho/status');
      const payload = await res.json();
      Dashboard.zohoStatus = payload.data;

      const statusBadge = document.getElementById('zoho-status-badge');
      const orgName = document.getElementById('zoho-org-name');
      const orgId = document.getElementById('zoho-org-id');
      const connectBtn = document.getElementById('btn-connect-zoho');
      const disconnectBtn = document.getElementById('btn-disconnect-zoho');

      if (payload.data?.isConnected) {
        if (statusBadge) { statusBadge.textContent = 'Connected'; statusBadge.className = 'badge rounded-pill bg-success'; }
        if (orgName) orgName.textContent = payload.data.organizationName || 'Zoho Organization';
        if (orgId) orgId.textContent = `ID: ${payload.data.organizationId || 'N/A'}`;
        if (connectBtn) connectBtn.style.display = 'none';
        if (disconnectBtn) disconnectBtn.style.display = 'inline-flex';
      } else {
        if (statusBadge) { statusBadge.textContent = 'Disconnected'; statusBadge.className = 'badge rounded-pill bg-secondary'; }
        if (orgName) orgName.textContent = 'No organization connected';
        if (connectBtn) connectBtn.style.display = 'inline-flex';
        if (disconnectBtn) disconnectBtn.style.display = 'none';
      }
    } catch (e) {
      console.error('Failed to load Zoho status:', e);
    }
  },

  loadProducts: async () => {
    try {
      const res = await fetch('/api/zoho/products');
      const payload = await res.json();
      if (payload.success && payload.data?.products) {
        Dashboard.products = payload.data.products;
        Dashboard.renderProductsGrid();
      }
    } catch (e) {
      console.error('Failed to load products:', e);
    }
  },

  renderProductsGrid: () => {
    const grid = document.getElementById('products-grid');
    if (!grid) return;

    if (Dashboard.products.length === 0) {
      grid.innerHTML = `<div class="col-12 text-center text-muted py-4">No products available</div>`;
      return;
    }

    grid.innerHTML = Dashboard.products.map(p => `
      <div class="col-sm-6 col-md-4 col-lg-3">
        <div class="glass-card p-3 h-100 text-center">
          <img src="${p.imageUrl}" alt="${p.name}" style="width:80px;height:80px;object-fit:contain;background:rgba(255,255,255,0.04);border-radius:10px;padding:6px;" class="mb-2">
          <div class="fw-600 small mb-1" style="font-family:var(--font-display)">${p.name}</div>
          <div class="text-muted" style="font-size:0.75rem;">${p.category} • ${p.color}</div>
          <div style="color:var(--accent-cyan);font-weight:600;margin-top:6px;">${AppCore.formatCurrency(p.price)}</div>
        </div>
      </div>
    `).join('');

    const count = document.getElementById('stat-products');
    if (count) count.textContent = Dashboard.products.length;
  },

  loadRecentRenders: () => {
    // Pull recent renders from localStorage (saved during AI Studio sessions)
    try {
      const stored = localStorage.getItem('zf_recent_renders');
      Dashboard.recentRenders = stored ? JSON.parse(stored) : [];
      Dashboard.renderGallery();
    } catch (e) {
      Dashboard.recentRenders = [];
    }
  },

  renderGallery: () => {
    const gallery = document.getElementById('renders-gallery');
    if (!gallery) return;

    if (Dashboard.recentRenders.length === 0) {
      gallery.innerHTML = `
        <div class="col-12">
          <div class="glass-card p-5 text-center">
            <div style="font-size:3rem;margin-bottom:1rem;">🎨</div>
            <h5 style="font-family:var(--font-display);color:var(--text-muted);">No renders yet</h5>
            <p class="text-muted small mb-3">Head to AI Interior Studio to generate your first room visualization</p>
            <a href="/pages/ai-studio.html" class="btn btn-gradient-primary btn-sm">Open AI Studio</a>
          </div>
        </div>`;
      return;
    }

    gallery.innerHTML = Dashboard.recentRenders.slice(0, 8).map(r => `
      <div class="col-sm-6 col-md-4 col-lg-3">
        <div class="glass-card overflow-hidden" style="cursor:pointer;" onclick="window.open('${r.renderUrl}', '_blank')">
          <img src="${r.renderUrl}" alt="Render" style="width:100%;height:160px;object-fit:cover;display:block;" onerror="this.src='data:image/svg+xml,<svg xmlns=\\'http://www.w3.org/2000/svg\\' width=\\'100\\' height=\\'100\\'><rect width=\\'100%\\' height=\\'100%\\' fill=\\'%23191c2b\\'/><text x=\\'50%\\' y=\\'50%\\' fill=\\'%2394a3b8\\' text-anchor=\\'middle\\' dy=\\'.3em\\'>No Preview</text></svg>'">
          <div class="p-3">
            <div class="small fw-500">${r.productName || 'Render'}</div>
            <div class="text-muted" style="font-size:0.72rem;">${r.style} • ${r.roomType}</div>
            <div class="text-muted" style="font-size:0.7rem;margin-top:4px;">${new Date(r.timestamp).toLocaleDateString()}</div>
          </div>
        </div>
      </div>`).join('');

    const count = document.getElementById('stat-renders');
    if (count) count.textContent = Dashboard.recentRenders.length;
  },

  renderStats: () => {
    // Static illustrative stats
    const el = id => document.getElementById(id);
    if (el('stat-sessions')) el('stat-sessions').textContent = Math.floor(Math.random() * 25) + 10;
    if (el('stat-uptime')) el('stat-uptime').textContent = '99.8%';
  },

  connectZoho: () => {
    window.location.href = '/api/zoho/connect';
  },

  disconnectZoho: async () => {
    if (!confirm('Disconnect from Zoho Commerce? You will need to reconnect to access your live catalog.')) return;
    try {
      const res = await fetch('/api/zoho/disconnect', { method: 'POST' });
      const payload = await res.json();
      if (payload.success) {
        AppCore.showToast('Zoho Commerce disconnected.', 'warning');
        setTimeout(() => Dashboard.loadZohoStatus(), 500);
      }
    } catch (e) {
      AppCore.showToast('Failed to disconnect.', 'danger');
    }
  },

  /* ── Storefront Cart Sync ── */
  fetchStorefrontCart: async () => {
    const urlInput = document.getElementById('storefront-url-input');
    const storefrontUrl = urlInput ? urlInput.value.trim() : '';

    if (!storefrontUrl) {
      AppCore.showToast('⚠️ Please enter a storefront URL first.', 'warning');
      if (urlInput) { urlInput.focus(); urlInput.style.borderColor = 'var(--accent-rose)'; }
      return;
    }

    // Reset border color
    if (urlInput) urlInput.style.borderColor = 'var(--glass-border)';

    // Show loading state
    const btn = document.getElementById('btn-fetch-cart');
    const btnLabel = document.getElementById('btn-fetch-cart-label');
    const btnSpinner = document.getElementById('btn-fetch-cart-spinner');
    if (btn) btn.disabled = true;
    if (btnLabel) btnLabel.textContent = 'Fetching...';
    if (btnSpinner) { btnSpinner.classList.remove('d-none'); btnSpinner.style.display = 'inline-block'; }

    // Hide all result states
    ['cart-results-area', 'cart-empty-state', 'cart-error-state'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.style.display = 'none';
    });

    try {
      const res = await fetch('/api/zoho/fetch-cart', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ storefrontUrl })
      });
      const payload = await res.json();

      if (!payload.success) {
        throw new Error(payload.message || 'Failed to fetch cart');
      }

      const data = payload.data;

      if (!data.items || data.items.length === 0) {
        const emptyEl = document.getElementById('cart-empty-state');
        if (emptyEl) emptyEl.style.display = 'block';
        AppCore.showToast('Cart is empty for this storefront.', 'warning');
        return;
      }

      // Populate meta bar
      const hostEl = document.getElementById('cart-storefront-host');
      const timeEl = document.getElementById('cart-sync-time');
      const itemsEl = document.getElementById('cart-total-items');
      const valueEl = document.getElementById('cart-total-value');
      const reachEl = document.getElementById('cart-reachable-badge');

      if (hostEl) hostEl.textContent = data.storefrontHost;
      if (timeEl) timeEl.textContent = `Synced at ${new Date(data.syncedAt).toLocaleTimeString()}`;
      if (itemsEl) itemsEl.textContent = data.totalItems;
      if (valueEl) valueEl.textContent = AppCore.formatCurrency(data.totalValue);
      if (reachEl) {
        reachEl.textContent = data.isReachable ? '● Online' : '● Cached';
        reachEl.style.background = data.isReachable ? 'rgba(16,185,129,0.2)' : 'rgba(245,158,11,0.2)';
        reachEl.style.color = data.isReachable ? '#10b981' : '#f59e0b';
        reachEl.style.border = `1px solid ${data.isReachable ? 'rgba(16,185,129,0.3)' : 'rgba(245,158,11,0.3)'}`;
      }

      // Render cart product cards
      const grid = document.getElementById('cart-products-grid');
      if (grid) {
        grid.innerHTML = data.items.map(item => `
          <div class="col-sm-6 col-md-4 col-lg-3">
            <div class="glass-card p-3 h-100" style="border-radius:14px;position:relative;">
              <div style="position:absolute;top:10px;right:10px;background:rgba(99,102,241,0.2);color:var(--accent-indigo);border:1px solid rgba(99,102,241,0.3);border-radius:20px;font-size:0.7rem;padding:2px 8px;font-weight:600;">×${item.quantity}</div>
              <div class="text-center mb-2">
                <img src="${item.imageUrl}" alt="${item.name}"
                  style="width:72px;height:72px;object-fit:contain;background:rgba(255,255,255,0.04);border-radius:10px;padding:6px;"
                  onerror="this.src='data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%2772%27 height=%2772%27%3E%3Crect width=%27100%25%27 height=%27100%25%27 fill=%27%23191c2b%27/%3E%3Ctext x=%2750%25%27 y=%2750%25%27 fill=%27%2394a3b8%27 text-anchor=%27middle%27 dy=%27.3em%27 font-size=%2710%27%3ENo Img%3C/text%3E%3C/svg%3E'"
                >
              </div>
              <div class="fw-600 small mb-1" style="font-family:var(--font-display);">${item.name}</div>
              <div class="text-muted" style="font-size:0.72rem;margin-bottom:4px;">${item.category} · ${item.color}</div>
              <div class="d-flex align-items-center justify-content-between mt-2">
                <span style="color:var(--accent-cyan);font-weight:600;font-size:0.88rem;">${AppCore.formatCurrency(item.price)}</span>
                <span class="text-muted" style="font-size:0.7rem;">SKU: ${item.sku}</span>
              </div>
              <div class="text-muted mt-2" style="font-size:0.68rem;">Added ${new Date(item.addedAt).toLocaleString()}</div>
            </div>
          </div>
        `).join('');
      }

      // Show results
      const resultsArea = document.getElementById('cart-results-area');
      if (resultsArea) resultsArea.style.display = 'block';

      AppCore.showToast(`✅ Cart synced — ${data.totalItems} item${data.totalItems !== 1 ? 's' : ''} from ${data.storefrontHost}`, 'success');

    } catch (err) {
      console.error('Cart fetch error:', err);
      const errEl = document.getElementById('cart-error-state');
      const errMsg = document.getElementById('cart-error-msg');
      if (errMsg) errMsg.textContent = err.message || 'Unable to fetch cart. Please check the URL and try again.';
      if (errEl) errEl.style.display = 'block';
      AppCore.showToast(`❌ ${err.message || 'Cart fetch failed'}`, 'danger');
    } finally {
      if (btn) btn.disabled = false;
      if (btnLabel) btnLabel.textContent = 'Fetch Cart';
      if (btnSpinner) { btnSpinner.classList.add('d-none'); btnSpinner.style.display = 'none'; }
    }
  }
};

// Bind to window for inline onclick handlers in HTML
window.Dashboard = Dashboard;
document.addEventListener('DOMContentLoaded', () => {
  Dashboard.init();

  // Allow Enter key on URL input to trigger cart fetch
  const urlInput = document.getElementById('storefront-url-input');
  if (urlInput) {
    urlInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') Dashboard.fetchStorefrontCart();
    });
    // Reset input border on typing
    urlInput.addEventListener('input', () => {
      urlInput.style.borderColor = 'var(--glass-border)';
    });
    // Glow on focus
    urlInput.addEventListener('focus', () => {
      urlInput.style.borderColor = 'rgba(99,102,241,0.5)';
      urlInput.style.boxShadow = '0 0 0 3px rgba(99,102,241,0.12)';
    });
    urlInput.addEventListener('blur', () => {
      urlInput.style.boxShadow = 'none';
      if (urlInput.style.borderColor !== 'var(--accent-rose)') {
        urlInput.style.borderColor = 'var(--glass-border)';
      }
    });
  }
});

export default Dashboard;
