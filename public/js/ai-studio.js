/* ==========================================================================
   ZF Commerce AI Interior Studio — AI Studio Page Controller
   ========================================================================== */

import AppCore from './app.js';
import ImageCompare from './image-compare.js';

const AIStudio = {
  // State
  uploadedRoomUrl: null,
  selectedProduct: null,
  currentSessionId: null,
  logPollingInterval: null,
  lastRenderResult: null,
  products: [],
  generationStartTime: null,

  init: async () => {
    await AIStudio.loadProducts();
    AIStudio.initUploadZone();
    AIStudio.bindControls();
  },

  /* ── Product Catalog ── */
  loadProducts: async () => {
    try {
      const res = await fetch('/api/zoho/products');
      const payload = await res.json();
      if (payload.success && payload.data?.products) {
        AIStudio.products = payload.data.products;
        AIStudio.renderProductList();
      }
    } catch (e) {
      console.error('Product load error:', e);
      AppCore.showToast('Could not load product catalog.', 'danger');
    }
  },

  renderProductList: () => {
    const list = document.getElementById('product-list');
    if (!list) return;
    list.innerHTML = AIStudio.products.map(p => `
      <div class="product-card-selectable" id="prod-card-${p.id}" onclick="AIStudio.selectProduct('${p.id}')">
        <img src="${p.imageUrl}" alt="${p.name}" onerror="this.src='/assets/products/sofa.png'">
        <div class="flex-grow-1 overflow-hidden">
          <div class="fw-600 small text-truncate" style="font-family:var(--font-display)">${p.name}</div>
          <div class="text-muted" style="font-size:0.72rem;">${p.category} • ${p.color}</div>
          <div style="color:var(--accent-cyan);font-size:0.75rem;font-weight:600;">${AppCore.formatCurrency(p.price)}</div>
        </div>
        <div class="check-icon" style="display:none;color:var(--accent-indigo);font-size:1.1rem;">✓</div>
      </div>`).join('');
  },

  selectProduct: (productId) => {
    AIStudio.selectedProduct = AIStudio.products.find(p => p.id === productId);
    // Update UI selection state
    document.querySelectorAll('.product-card-selectable').forEach(card => {
      card.classList.remove('selected');
      const check = card.querySelector('.check-icon');
      if (check) check.style.display = 'none';
    });
    const selected = document.getElementById(`prod-card-${productId}`);
    if (selected) {
      selected.classList.add('selected');
      const check = selected.querySelector('.check-icon');
      if (check) check.style.display = 'block';
    }

    // Update metadata panel
    AIStudio.updateProductMetadata();
    AppCore.showToast(`Selected: ${AIStudio.selectedProduct.name}`, 'info');
  },

  updateProductMetadata: () => {
    const p = AIStudio.selectedProduct;
    if (!p) return;
    const panel = document.getElementById('product-metadata-panel');
    if (!panel) return;
    panel.innerHTML = `
      <div class="d-flex align-items-center gap-3 mb-3">
        <img src="${p.imageUrl}" style="width:64px;height:64px;object-fit:contain;border-radius:10px;background:rgba(255,255,255,0.04);padding:6px;" onerror="this.src='/assets/products/sofa.png'">
        <div>
          <div class="fw-600" style="font-family:var(--font-display);">${p.name}</div>
          <div class="text-muted small">SKU: ${p.sku}</div>
        </div>
      </div>
      <table class="table table-sm" style="color:var(--text-muted);font-size:0.82rem;">
        <tr><td>Category</td><td class="text-end" style="color:var(--text-primary);">${p.category}</td></tr>
        <tr><td>Color</td><td class="text-end" style="color:var(--text-primary);">${p.color}</td></tr>
        <tr><td>Dimensions</td><td class="text-end" style="color:var(--text-primary);">${p.dimensions}</td></tr>
        <tr><td>Price</td><td class="text-end" style="color:var(--accent-cyan);font-weight:600;">${AppCore.formatCurrency(p.price)}</td></tr>
      </table>
      <p class="text-muted" style="font-size:0.8rem;">${p.description}</p>`;
  },

  /* ── Room Upload Zone ── */
  initUploadZone: () => {
    const zone = document.getElementById('upload-drop-zone');
    const input = document.getElementById('room-image-input');
    if (!zone || !input) return;

    zone.addEventListener('click', () => input.click());
    zone.addEventListener('dragover', e => { e.preventDefault(); zone.classList.add('active'); });
    zone.addEventListener('dragleave', () => zone.classList.remove('active'));
    zone.addEventListener('drop', e => {
      e.preventDefault();
      zone.classList.remove('active');
      if (e.dataTransfer.files[0]) AIStudio.uploadRoomImage(e.dataTransfer.files[0]);
    });
    input.addEventListener('change', e => {
      if (e.target.files[0]) AIStudio.uploadRoomImage(e.target.files[0]);
    });
  },

  uploadRoomImage: async (file) => {
    const zone = document.getElementById('upload-drop-zone');
    const preview = document.getElementById('room-preview-img');
    const originalPreview = document.getElementById('original-preview-img');

    if (!file.type.match(/image\/(jpeg|jpg|png|webp)/)) {
      AppCore.showToast('Please upload a JPEG, PNG, or WebP image.', 'warning');
      return;
    }

    // Show local preview immediately
    const localUrl = URL.createObjectURL(file);
    if (zone) zone.innerHTML = `<img src="${localUrl}" style="width:100%;height:160px;object-fit:cover;border-radius:12px;" alt="Room preview">`;
    if (preview) { preview.src = localUrl; preview.style.display = 'block'; }
    if (originalPreview) { originalPreview.src = localUrl; originalPreview.style.display = 'block'; }

    // Upload to server
    const formData = new FormData();
    formData.append('roomImage', file);

    try {
      const res = await fetch('/api/upload-room', { method: 'POST', body: formData });
      const payload = await res.json();
      if (payload.success) {
        AIStudio.uploadedRoomUrl = payload.data.relativeUrl;
        AppCore.showToast('Room image uploaded successfully ✅', 'success');
      } else {
        AppCore.showToast(`Upload failed: ${payload.message}`, 'danger');
      }
    } catch (e) {
      AppCore.showToast('Server upload error. Please try again.', 'danger');
    }
  },

  /* ── Controls & Generation ── */
  bindControls: () => {
    const genBtn = document.getElementById('btn-generate');
    const regenBtn = document.getElementById('btn-regenerate');
    const downloadBtn = document.getElementById('btn-download');
    const saveBtn = document.getElementById('btn-save');
    const zohoUploadBtn = document.getElementById('btn-upload-zoho');
    const shareBtn = document.getElementById('btn-share');

    if (genBtn) genBtn.addEventListener('click', () => AIStudio.generateRender(false));
    if (regenBtn) regenBtn.addEventListener('click', () => AIStudio.generateRender(true));
    if (downloadBtn) downloadBtn.addEventListener('click', AIStudio.downloadRender);
    if (saveBtn) saveBtn.addEventListener('click', AIStudio.saveRenderLocally);
    if (zohoUploadBtn) zohoUploadBtn.addEventListener('click', AIStudio.uploadToZoho);
    if (shareBtn) shareBtn.addEventListener('click', AIStudio.shareRender);
  },

  generateRender: async (isRegeneration = false) => {
    if (!AIStudio.uploadedRoomUrl) {
      AppCore.showToast('Please upload a room image first.', 'warning'); return;
    }
    if (!AIStudio.selectedProduct) {
      AppCore.showToast('Please select a product from the catalog.', 'warning'); return;
    }

    const style = document.getElementById('style-select')?.value || 'Scandinavian';
    const roomType = document.getElementById('room-type-select')?.value || 'Living Room';
    const endpoint = isRegeneration ? '/api/ai/regenerate' : '/api/ai/generate-room';

    AIStudio.setGeneratingState(true);
    AIStudio.clearLogs();
    AIStudio.generationStartTime = Date.now();

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          roomImageUrl: AIStudio.uploadedRoomUrl,
          productId: AIStudio.selectedProduct.id,
          style,
          roomType
        })
      });

      const payload = await res.json();
      if (!payload.success || !payload.data?.sessionId) {
        AIStudio.setGeneratingState(false);
        AppCore.showToast(`Generation failed: ${payload.message}`, 'danger');
        return;
      }

      AIStudio.currentSessionId = payload.data.sessionId;
      AIStudio.updatePromptPreview(`Generating: ${style} ${roomType} with ${AIStudio.selectedProduct.name}...`);
      AIStudio.startLogPolling();
    } catch (e) {
      AIStudio.setGeneratingState(false);
      AppCore.showToast('Failed to initiate rendering pipeline.', 'danger');
    }
  },

  /* ── Real-time Log Polling ── */
  startLogPolling: () => {
    if (AIStudio.logPollingInterval) clearInterval(AIStudio.logPollingInterval);

    AIStudio.logPollingInterval = setInterval(async () => {
      if (!AIStudio.currentSessionId) { clearInterval(AIStudio.logPollingInterval); return; }

      try {
        const res = await fetch(`/api/ai/logs/${AIStudio.currentSessionId}`);
        if (!res.ok) return;
        const payload = await res.json();
        if (!payload.success) return;

        const { steps, isComplete, isFailed, result } = payload.data;
        AIStudio.renderLogs(steps);
        AIStudio.updateTimer();

        if (isComplete && result) {
          clearInterval(AIStudio.logPollingInterval);
          const renderUrl = result.renderUrl || result.extra?.renderUrl;
          const originalUrl = result.originalUrl || result.extra?.originalUrl;
          const prompt = result.prompt || result.extra?.prompt;
          
          if (renderUrl) {
            AIStudio.onRenderComplete({ renderUrl, originalUrl, prompt, seed: result.extra?.seed });
          }
        }

        if (isFailed) {
          clearInterval(AIStudio.logPollingInterval);
          AIStudio.setGeneratingState(false);
          AppCore.showToast('AI generation failed. Check logs for details.', 'danger');
        }
      } catch (e) {
        console.error('Log polling error:', e);
      }
    }, 1200);
  },

  renderLogs: (steps) => {
    const monitor = document.getElementById('logs-monitor');
    if (!monitor) return;

    monitor.innerHTML = steps.map(s => `
      <div class="log-item ${s.status}">
        <span style="color:var(--text-muted);font-size:0.75rem;">[${s.stage}]</span> ${s.message}
        ${s.status === 'in_progress' ? ' <span style="animation:pulse-log 1s infinite;color:var(--accent-gold);">●</span>' : ''}
      </div>`).join('');

    monitor.scrollTop = monitor.scrollHeight;
  },

  clearLogs: () => {
    const monitor = document.getElementById('logs-monitor');
    if (monitor) monitor.innerHTML = '<div class="log-item in_progress">[SYSTEM] Initializing AI generation pipeline...</div>';
  },

  updateTimer: () => {
    const timerEl = document.getElementById('generation-timer');
    if (!timerEl || !AIStudio.generationStartTime) return;
    const elapsed = Math.round((Date.now() - AIStudio.generationStartTime) / 1000);
    timerEl.textContent = `${elapsed}s`;
  },

  updatePromptPreview: (prompt) => {
    const el = document.getElementById('prompt-preview');
    if (el) el.textContent = prompt;
  },

  /* ── Render Complete Handler ── */
  onRenderComplete: (data) => {
    AIStudio.lastRenderResult = data;
    AIStudio.setGeneratingState(false);

    // Update before/after slider
    const afterImg = document.getElementById('comparison-after');
    const beforeImg = document.getElementById('comparison-before');
    const container = document.getElementById('comparison-container');
    const placeholder = document.getElementById('render-placeholder');

    if (afterImg && data.renderUrl) {
      afterImg.src = data.renderUrl + '?t=' + Date.now();
      afterImg.style.display = 'block';
    }
    if (beforeImg && data.originalUrl) {
      beforeImg.src = data.originalUrl;
      beforeImg.style.display = 'block';
    }
    if (container) container.style.display = 'block';
    if (placeholder) placeholder.style.display = 'none';

    // Initialize the comparison slider
    const sliderContainer = document.getElementById('comparison-slider-container');
    if (sliderContainer) new ImageCompare(sliderContainer);

    // Update prompt preview
    if (data.prompt) AIStudio.updatePromptPreview(data.prompt);

    // Update status
    const statusEl = document.getElementById('processing-status');
    if (statusEl) {
      statusEl.innerHTML = `<span class="badge bg-success">Render Complete ✓</span>`;
    }

    // Enable action buttons
    ['btn-download', 'btn-save', 'btn-upload-zoho', 'btn-share'].forEach(id => {
      const btn = document.getElementById(id);
      if (btn) btn.disabled = false;
    });

    // Save to recent renders
    AIStudio.saveToRecentRenders(data);
    AppCore.showToast('🎨 AI render generated successfully!', 'success');
  },

  /* ── Action Buttons ── */
  downloadRender: () => {
    if (!AIStudio.lastRenderResult?.renderUrl) { AppCore.showToast('No render available to download.', 'warning'); return; }
    const a = document.createElement('a');
    a.href = AIStudio.lastRenderResult.renderUrl;
    a.download = `zf-interior-render-${Date.now()}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    AppCore.showToast('Render downloaded!', 'success');
  },

  saveRenderLocally: () => {
    if (!AIStudio.lastRenderResult) { AppCore.showToast('No render to save.', 'warning'); return; }
    AIStudio.saveToRecentRenders(AIStudio.lastRenderResult);
    AppCore.showToast('Render saved to gallery!', 'success');
  },

  uploadToZoho: async () => {
    if (!AIStudio.lastRenderResult?.renderUrl || !AIStudio.selectedProduct) {
      AppCore.showToast('Render or product selection missing.', 'warning'); return;
    }
    const fileName = AIStudio.lastRenderResult.renderUrl.split('/').pop();
    try {
      const res = await fetch('/api/zoho/upload-render', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId: AIStudio.selectedProduct.id, renderFileName: fileName })
      });
      const payload = await res.json();
      if (payload.success) {
        AppCore.showToast('✅ Render uploaded to Zoho Commerce!', 'success');
      } else {
        AppCore.showToast(`Upload to Zoho failed: ${payload.message}`, 'danger');
      }
    } catch (e) {
      AppCore.showToast('Error communicating with server.', 'danger');
    }
  },

  shareRender: async () => {
    if (!AIStudio.lastRenderResult?.renderUrl) { AppCore.showToast('No render to share.', 'warning'); return; }
    const shareUrl = `${window.location.origin}${AIStudio.lastRenderResult.renderUrl}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      AppCore.showToast('Render URL copied to clipboard!', 'success');
    } catch (e) {
      AppCore.showToast(`Share URL: ${shareUrl}`, 'info');
    }
  },

  /* ── Utility ── */
  setGeneratingState: (isGenerating) => {
    const genBtn = document.getElementById('btn-generate');
    const regenBtn = document.getElementById('btn-regenerate');
    const spinner = document.getElementById('generating-spinner');
    const statusEl = document.getElementById('processing-status');

    if (genBtn) { genBtn.disabled = isGenerating; genBtn.textContent = isGenerating ? 'Generating...' : '✨ Generate Render'; }
    if (regenBtn) regenBtn.disabled = isGenerating;
    if (spinner) spinner.style.display = isGenerating ? 'flex' : 'none';
    if (statusEl && isGenerating) statusEl.innerHTML = `<span class="badge" style="background:var(--accent-gold);color:#000;">Processing...</span>`;

    ['btn-download', 'btn-save', 'btn-upload-zoho', 'btn-share'].forEach(id => {
      const btn = document.getElementById(id);
      if (btn && isGenerating) btn.disabled = true;
    });
  },

  saveToRecentRenders: (data) => {
    try {
      const style = document.getElementById('style-select')?.value || 'Modern';
      const roomType = document.getElementById('room-type-select')?.value || 'Living Room';
      const stored = localStorage.getItem('zf_recent_renders');
      const renders = stored ? JSON.parse(stored) : [];
      renders.unshift({
        renderUrl: data.renderUrl,
        originalUrl: data.originalUrl,
        productName: AIStudio.selectedProduct?.name || 'Unknown',
        style,
        roomType,
        timestamp: new Date().toISOString()
      });
      localStorage.setItem('zf_recent_renders', JSON.stringify(renders.slice(0, 20)));
    } catch (e) { /* non-critical */ }
  }
};

window.AIStudio = AIStudio;
document.addEventListener('DOMContentLoaded', () => AIStudio.init());

export default AIStudio;
