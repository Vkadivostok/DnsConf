/* ==========================================================================
   INTERACTIVE JS FUNCTIONS - APEXDESIGN
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
    initHeaderScroll();
    initMobileNav();
    initSyllabusAccordion();
    initTuitionCalculator();
    initRegistrationForm();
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

/* 3. Interactive Syllabus Accordion */
function initSyllabusAccordion() {
    const accordionHeaders = document.querySelectorAll('.accordion-header');
    
    accordionHeaders.forEach(header => {
        header.addEventListener('click', () => {
            const item = header.parentElement;
            const body = item.querySelector('.accordion-body');
            const isActive = item.classList.contains('active');
            
            // Collapse all other items
            document.querySelectorAll('.accordion-item').forEach(otherItem => {
                otherItem.classList.remove('active');
                otherItem.querySelector('.accordion-body').style.maxHeight = '0px';
            });
            
            // Toggle current item
            if (!isActive) {
                item.classList.add('active');
                body.style.maxHeight = body.scrollHeight + 'px';
            } else {
                item.classList.remove('active');
                body.style.maxHeight = '0px';
            }
        });
    });
    
    // Open the first accordion item by default
    const firstItem = document.querySelector('.accordion-item');
    if (firstItem) {
        firstItem.classList.add('active');
        const firstBody = firstItem.querySelector('.accordion-body');
        firstBody.style.maxHeight = firstBody.scrollHeight + 'px';
    }
}

/* 4. Interactive Tuition & Installment Calculator */
function initTuitionCalculator() {
    const tariffCards = document.querySelectorAll('.tariff-grid .tariff-card');
    const typeButtons = document.querySelectorAll('.payment-type-selector .type-btn');
    const installmentGroup = document.querySelector('.installment-group');
    const monthSlider = document.getElementById('calc-months');
    const monthValDisplay = document.getElementById('calc-months-val');
    
    const priceDisplay = document.getElementById('calc-total-price');
    const resultLabel = document.querySelector('.price-label');
    const summaryTariff = document.getElementById('summary-tariff');
    const summaryPaymentType = document.getElementById('summary-payment-type');
    const summaryMonthsRow = document.getElementById('summary-months-row');
    const summaryMonthsVal = document.getElementById('summary-months');
    
    const resultBox = document.querySelector('.calc-result-box');
    
    if (tariffCards.length === 0 || typeButtons.length === 0 || !priceDisplay) return;
    
    // State values
    let selectedTariffPrice = 68000; // default (С наставником)
    let selectedTariffName = "С наставником";
    let selectedPaymentType = "full"; // default (Оплата сразу)
    let selectedMonths = 6; // default
    
    // Tariff selection
    tariffCards.forEach(card => {
        card.addEventListener('click', () => {
            tariffCards.forEach(c => c.classList.remove('active'));
            card.classList.add('active');
            
            selectedTariffPrice = parseInt(card.getAttribute('data-price'));
            selectedTariffName = card.querySelector('h4').textContent;
            
            updateCalculator();
        });
    });
    
    // Payment Type selection (Full vs Installment)
    typeButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            typeButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            
            selectedPaymentType = btn.getAttribute('data-type');
            
            if (selectedPaymentType === 'installment') {
                installmentGroup.classList.add('active');
                summaryMonthsRow.style.display = 'flex';
                resultBox.classList.add('glowing');
            } else {
                installmentGroup.classList.remove('active');
                summaryMonthsRow.style.display = 'none';
                resultBox.classList.remove('glowing');
            }
            
            updateCalculator();
        });
    });
    
    // Installment Months slider
    if (monthSlider) {
        monthSlider.addEventListener('input', (e) => {
            selectedMonths = parseInt(e.target.value);
            monthValDisplay.textContent = selectedMonths;
            updateCalculator();
        });
    }
    
    function updateCalculator() {
        let finalPrice = 0;
        
        if (selectedPaymentType === 'full') {
            finalPrice = selectedTariffPrice;
            resultLabel.textContent = "Полная стоимость курса:";
            summaryPaymentType.textContent = "Оплата сразу";
        } else {
            // Installment formula: 5% finance markup split over chosen months
            const markup = 1.05;
            finalPrice = (selectedTariffPrice * markup) / selectedMonths;
            resultLabel.textContent = "Ежемесячный платеж:";
            summaryPaymentType.textContent = "Рассрочка";
            if (summaryMonthsVal) {
                summaryMonthsVal.textContent = `${selectedMonths} мес.`;
            }
        }
        
        // Format price
        priceDisplay.textContent = Math.round(finalPrice).toLocaleString('ru-RU') + ' ₽';
        if (summaryTariff) summaryTariff.textContent = selectedTariffName;
    }
    
    // Run initial calc
    updateCalculator();
}

/* 5. Course Registration Form & Notification */
function initRegistrationForm() {
    const form = document.querySelector('.register-form-wrapper form');
    if (!form) return;
    
    const popup = document.createElement('div');
    popup.className = 'popup-notification';
    popup.innerHTML = `
        <span class="popup-icon">✓</span>
        <div>
            <h4 style="font-weight: 700; margin-bottom: 2px; font-family: 'Outfit', sans-serif; text-transform: uppercase;">Место забронировано!</h4>
            <p style="font-size: 0.8rem; color: #cbd5e1;">Куратор свяжется с вами для отправки доступов.</p>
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
        submitBtn.textContent = 'Резервирование...';
        
        setTimeout(() => {
            submitBtn.textContent = 'Доступы отправлены!';
            form.reset();
            
            // Show popup
            popup.classList.add('active');
            
            setTimeout(() => {
                popup.classList.remove('active');
                submitBtn.disabled = false;
                submitBtn.textContent = originalText;
            }, 4000);
        }, 1500);
    });
}
