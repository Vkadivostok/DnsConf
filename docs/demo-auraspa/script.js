/* ==========================================================================
   INTERACTIVE JS FUNCTIONS - AURASPA
   ========================================================================== */

// Database of Specialists and their unique services
const specialistsDb = {
    elena: {
        name: "Елена Смирнова",
        role: "Массажист-терапевт",
        services: [
            { id: "massage-stone", name: "Массаж горячими камнями", price: 3800, duration: 60 },
            { id: "massage-scand", name: "Скандинавский спа-массаж", price: 4500, duration: 80 },
            { id: "massage-lymph", name: "Лимфодренажный массаж", price: 3200, duration: 50 }
        ]
    },
    anna: {
        name: "Анна Кузнецова",
        role: "Косметолог-эстетист",
        services: [
            { id: "face-algin", name: "Альгинатный уход за лицом", price: 3000, duration: 45 },
            { id: "face-antiage", name: "Антивозрастной спа-ритуал", price: 4800, duration: 75 },
            { id: "face-peeling", name: "Пилинг фруктовыми кислотами", price: 2500, duration: 30 }
        ]
    }
};

document.addEventListener('DOMContentLoaded', () => {
    initHeaderScroll();
    initMobileNav();
    initSpecialistWidget();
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

/* 3. Interactive Specialist & Calculator Widget */
function initSpecialistWidget() {
    const specialistCards = document.querySelectorAll('.specialists-grid .specialist-card');
    const servicesContainer = document.querySelector('.services-checklist');
    const masterSelect = document.getElementById('booking-master');
    
    const priceDisplay = document.getElementById('calc-total-price');
    const summaryMasterName = document.getElementById('summary-master-name');
    const summaryDuration = document.getElementById('summary-duration');
    
    if (specialistCards.length === 0 || !servicesContainer || !priceDisplay) return;
    
    let activeMasterId = 'elena'; // default
    
    // Function to render services for a master
    function renderServices(masterId) {
        const masterData = specialistsDb[masterId];
        if (!masterData) return;
        
        servicesContainer.innerHTML = '';
        
        masterData.services.forEach((service, index) => {
            const item = document.createElement('div');
            item.className = 'checklist-item' + (index === 0 ? ' active' : ''); // First item active by default
            item.setAttribute('data-id', service.id);
            item.setAttribute('data-price', service.price);
            item.setAttribute('data-duration', service.duration);
            
            item.innerHTML = `
                <div class="checklist-left">
                    <div class="checklist-checkbox"></div>
                    <div>
                        <div class="checklist-name">${service.name}</div>
                        <div class="checklist-duration">Длительность: ${service.duration} мин.</div>
                    </div>
                </div>
                <div class="checklist-price">${service.price.toLocaleString('ru-RU')} ₽</div>
            `;
            
            // Toggle check on click
            item.addEventListener('click', () => {
                item.classList.toggle('active');
                updateCalculations();
            });
            
            servicesContainer.appendChild(item);
        });
        
        // Update summary name
        if (summaryMasterName) {
            summaryMasterName.textContent = masterData.name;
        }
        
        // Auto-select master in dropdown
        if (masterSelect) {
            masterSelect.value = masterId;
        }
        
        updateCalculations();
    }
    
    // Click events for master cards
    specialistCards.forEach(card => {
        card.addEventListener('click', () => {
            specialistCards.forEach(c => c.classList.remove('active'));
            card.classList.add('active');
            
            activeMasterId = card.getAttribute('data-master-id');
            renderServices(activeMasterId);
        });
    });
    
    // Calculate total price and duration
    function updateCalculations() {
        const activeItems = servicesContainer.querySelectorAll('.checklist-item.active');
        let totalPrice = 0;
        let totalMin = 0;
        
        activeItems.forEach(item => {
            totalPrice += parseInt(item.getAttribute('data-price'));
            totalMin += parseInt(item.getAttribute('data-duration'));
        });
        
        // Format time
        let timeStr = "0 мин.";
        if (totalMin > 0) {
            const hrs = Math.floor(totalMin / 60);
            const mins = totalMin % 60;
            timeStr = hrs > 0 ? `${hrs} ч. ${mins} мин.` : `${mins} мин.`;
        }
        
        // Update displays
        priceDisplay.textContent = totalPrice.toLocaleString('ru-RU') + ' ₽';
        if (summaryDuration) {
            summaryDuration.textContent = timeStr;
        }
    }
    
    // Initial Render
    renderServices(activeMasterId);
}

/* 4. Booking Lead Form with Custom Pastels Notification */
function initBookingForm() {
    const form = document.querySelector('.booking-form-wrapper form');
    if (!form) return;
    
    const popup = document.createElement('div');
    popup.className = 'popup-notification';
    popup.innerHTML = `
        <span class="popup-icon">✦</span>
        <div>
            <h4 style="font-weight: 700; margin-bottom: 2px; font-family: 'Playfair Display', serif;">Бронь подтверждена!</h4>
            <p style="font-size: 0.8rem; color: #736b60;">Мы выслали подтверждение на ваш номер телефона.</p>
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
        submitBtn.textContent = 'Оформление...';
        
        setTimeout(() => {
            submitBtn.textContent = 'Готово!';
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
