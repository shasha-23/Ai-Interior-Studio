/* ==========================================================================
   Before/After Image Comparison Slider Component (Vanilla JS Implementation)
   ========================================================================== */

export class ImageCompare {
  constructor(containerElement) {
    if (!containerElement) return;
    this.container = containerElement;
    
    this.afterImage = this.container.querySelector('.image-after');
    this.sliderHandle = this.container.querySelector('.slider-handle');
    
    if (!this.afterImage || !this.sliderHandle) return;
    
    this.active = false;
    this.init();
  }

  init() {
    // Standard default positioning at 50% split width
    this.updateSliderPosition(50);

    // Desktop Mouse Drag Listeners
    this.sliderHandle.addEventListener('mousedown', (e) => {
      this.active = true;
      this.container.classList.add('dragging');
      e.preventDefault();
    });

    window.addEventListener('mouseup', () => {
      this.active = false;
      this.container.classList.remove('dragging');
    });

    window.addEventListener('mousemove', (e) => {
      if (!this.active) return;
      this.processDrag(e.clientX);
    });

    // Mobile/Tablet Touch Support
    this.sliderHandle.addEventListener('touchstart', (e) => {
      this.active = true;
      this.container.classList.add('dragging');
      // No preventDefault to allow natural scrolling if required elsewhere
    });

    window.addEventListener('touchend', () => {
      this.active = false;
      this.container.classList.remove('dragging');
    });

    window.addEventListener('touchmove', (e) => {
      if (!this.active) return;
      if (e.touches.length > 0) {
        this.processDrag(e.touches[0].clientX);
      }
    });

    // Handle clicks directly on the container body to snap
    this.container.addEventListener('click', (e) => {
      if (e.target === this.sliderHandle) return;
      this.processDrag(e.clientX);
    });
  }

  processDrag(clientX) {
    const rect = this.container.getBoundingClientRect();
    const x = clientX - rect.left;
    let percentage = (x / rect.width) * 100;

    // Constrain percentages between 0% and 100% boundaries
    if (percentage < 0) percentage = 0;
    if (percentage > 100) percentage = 100;

    this.updateSliderPosition(percentage);
  }

  updateSliderPosition(percentage) {
    // Adjust clipping rect of the 'after' (top layer) image
    this.afterImage.style.clipPath = `polygon(0 0, ${percentage}% 0, ${percentage}% 100%, 0 100%)`;
    
    // Align handle line position
    this.sliderHandle.style.left = `${percentage}%`;
  }
}

export default ImageCompare;
