/* ==========================================================================
   INTERACTIVE JS FUNCTIONS - APEXDETAILING
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
    initHeaderScroll();
    initMobileNav();
    initBeforeAfterSlider();
    initCalculator();
    initBookingForm();
});

/* 1. Header Scroll effect */
function initHeaderScroll() {
    const header = document.querySelector('header');
    window.addEventListener('scroll', () => {
        if (window.scrollY > 40) {
            header.classList.add('scrolled');
        } else {
            header.classList.remove('scrolled');
        }
    });
}

/* 2. Mobile Nav menu */
function initMobileNav() {
    const toggleBtn = document.querySelector('.nav-toggle');
    const menu = document.querySelector('header nav');
    const links = document.querySelectorAll('header nav a');
    
    if (!toggleBtn) return;
    
    toggleBtn.addEventListener('click', () => {
        menu.classList.toggle('active');
        toggleBtn.classList.toggle('active');
    });
    
    links.forEach(l => {
        l.addEventListener('click', () => {
            menu.classList.remove('active');
            toggleBtn.classList.remove('active');
        });
    });
}

/* 3. Before/After Drag Slider */
function initBeforeAfterSlider() {
    const container = document.querySelector('.before-after-container');
    const beforeImageWrapper = document.querySelector('.image-before');
    const dragHandle = document.querySelector('.drag-handle');
    
    if (!container || !beforeImageWrapper || !dragHandle) return;
    
    let isDragging = false;
    
    // Drag slider calculations
    function slide(x) {
        const rect = container.getBoundingClientRect();
        let position = ((x - rect.left) / rect.width) * 100;
        
        // Boundaries checks
        if (position < 0) position = 0;
        if (position > 100) position = 100;
        
        beforeImageWrapper.style.width = `${position}%`;
        dragHandle.style.left = `${position}%`;
    }
    
    // Mouse Event Listeners
    dragHandle.addEventListener('mousedown', (e) => {
        isDragging = true;
        e.preventDefault();
    });
    
    window.addEventListener('mouseup', () => {
        isDragging = false;
    });
    
    container.addEventListener('mousemove', (e) => {
        if (!isDragging) return;
        slide(e.clientX);
    });
    
    // Allow clicking/dragging anywhere in the container
    container.addEventListener('mousedown', (e) => {
        if (e.target.closest('.drag-handle')) return; // Already handled by handle
        isDragging = true;
        slide(e.clientX);
    });
    
    // Touch support (mobiles)
    dragHandle.addEventListener('touchstart', (e) => {
        isDragging = true;
    });
    
    window.addEventListener('touchend', () => {
        isDragging = false;
    });
    
    container.addEventListener('touchmove', (e) => {
        if (!isDragging) return;
        if (e.touches.length > 0) {
            slide(e.touches[0].clientX);
        }
    });
    
    container.addEventListener('touchstart', (e) => {
        if (e.touches.length > 0 && !e.target.closest('.drag-handle')) {
            isDragging = true;
            slide(e.touches[0].clientX);
        }
    });
}

/* 4. Detailing Cost Calculator */
function initCalculator() {
    const classCards = document.querySelectorAll('.car-class-selector .class-card');
    const serviceItems = document.querySelectorAll('.services-list .service-item');
    const priceDisplay = document.getElementById('calc-total-price');
    
    const summaryClass = document.getElementById('summary-class');
    const summaryServicesCount = document.getElementById('summary-services-count');
    
    if (classCards.length === 0 || serviceItems.length === 0 || !priceDisplay) return;
    
    // State
    let selectedClass = 'sedan'; // default
    let selectedClassMultiplier = 1.0;
    let selectedClassName = "Седан";
    
    // Car Class selectors
    classCards.forEach(card => {
        card.addEventListener('click', () => {
            classCards.forEach(c => c.classList.remove('active'));
            card.classList.add('active');
            
            selectedClass = card.getAttribute('data-class');
            selectedClassMultiplier = parseFloat(card.getAttribute('data-mult'));
            selectedClassName = card.querySelector('h4').textContent;
            
            updateCalculator();
        });
    });
    
    // Service Checkbox selectors
    serviceItems.forEach(item => {
        item.addEventListener('click', () => {
            item.classList.toggle('active');
            updateCalculator();
        });
    });
    
    function updateCalculator() {
        let baseServicesSum = 0;
        let selectedCount = 0;
        
        serviceItems.forEach(item => {
            if (item.classList.contains('active')) {
                baseServicesSum += parseInt(item.getAttribute('data-price'));
                selectedCount++;
            }
        });
        
        // Calculate Total
        const totalPrice = baseServicesSum * selectedClassMultiplier;
        
        // Update Displays
        priceDisplay.textContent = Math.round(totalPrice).toLocaleString('ru-RU') + ' ₽';
        if (summaryClass) summaryClass.textContent = selectedClassName;
        if (summaryServicesCount) summaryServicesCount.textContent = `${selectedCount} шт.`;
    }
    
    // Run initial calc
    updateCalculator();
}

/* 5. Booking Lead Form with Custom Neon Notification */
function initBookingForm() {
    const form = document.querySelector('.booking-form');
    if (!form) return;
    
    const popup = document.createElement('div');
    popup.className = 'popup-notification';
    popup.innerHTML = `
        <span class="popup-icon">⚡</span>
        <div>
            <h4 style="font-weight: 700; margin-bottom: 2px; text-transform: uppercase; letter-spacing: 0.05em;">Запись оформлена!</h4>
            <p style="font-size: 0.8rem; color: #a5b4fc;">Менеджер свяжется с вами в течение 10 минут.</p>
        </div>
    `;
    document.body.appendChild(popup);
    
    form.addEventListener('submit', (e) => {
        e.preventDefault();
        
        const name = form.querySelector('input[placeholder="Имя"]').value.trim();
        const phone = form.querySelector('input[placeholder="Телефон"]').value.trim();
        
        if (!name || !phone) {
            alert('Пожалуйста, заполните Имя и Телефон.');
            return;
        }
        
        const submitBtn = form.querySelector('button[type="submit"]');
        const originalText = submitBtn.textContent;
        submitBtn.disabled = true;
        submitBtn.textContent = 'Обработка...';
        
        setTimeout(() => {
            // Success
            submitBtn.textContent = 'Вы записаны!';
            form.reset();
            
            // Pop up banner
            popup.classList.add('active');
            
            setTimeout(() => {
                popup.classList.remove('active');
                submitBtn.disabled = false;
                submitBtn.textContent = originalText;
            }, 4000);
        }, 1500);
    });
}
