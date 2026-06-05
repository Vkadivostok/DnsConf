/* ==========================================================================
   INTERACTIVE JS FUNCTIONS - NORDICWOOD
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
    initHeaderScroll();
    initMobileNav();
    initThemeToggle();
    initPortfolioFilter();
    initCalculator();
    initReviewsSlider();
    initContactForm();
});

/* 1. Scrolled Header Effect */
function initHeaderScroll() {
    const header = document.querySelector('header');
    
    window.addEventListener('scroll', () => {
        if (window.scrollY > 50) {
            header.classList.add('scrolled');
        } else {
            header.classList.remove('scrolled');
        }
    });
}

/* 2. Mobile Navigation Toggle */
function initMobileNav() {
    const toggleBtn = document.querySelector('.nav-toggle');
    const navMenu = document.querySelector('header nav');
    const navLinks = document.querySelectorAll('header nav a');
    
    if (!toggleBtn) return;
    
    toggleBtn.addEventListener('click', () => {
        navMenu.classList.toggle('active');
        toggleBtn.classList.toggle('active');
    });
    
    // Close menu when a link is clicked
    navLinks.forEach(link => {
        link.addEventListener('click', () => {
            navMenu.classList.remove('active');
            toggleBtn.classList.remove('active');
        });
    });
}

/* 3. Dark/Light Theme Switcher */
function initThemeToggle() {
    const themeBtn = document.querySelector('.theme-toggle');
    if (!themeBtn) return;
    
    // Check saved theme
    const savedTheme = localStorage.getItem('theme') || 'dark';
    document.documentElement.setAttribute('data-theme', savedTheme);
    updateThemeIcon(savedTheme);
    
    themeBtn.addEventListener('click', () => {
        const currentTheme = document.documentElement.getAttribute('data-theme');
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
        
        document.documentElement.setAttribute('data-theme', newTheme);
        localStorage.setItem('theme', newTheme);
        updateThemeIcon(newTheme);
    });
}

function updateThemeIcon(theme) {
    const themeBtn = document.querySelector('.theme-toggle');
    if (!themeBtn) return;
    
    if (theme === 'light') {
        // Sun Icon
        themeBtn.innerHTML = `
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="12" cy="12" r="5"></circle>
                <line x1="12" y1="1" x2="12" y2="3"></line>
                <line x1="12" y1="21" x2="12" y2="23"></line>
                <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line>
                <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line>
                <line x1="1" y1="12" x2="3" y2="12"></line>
                <line x1="21" y1="12" x2="23" y2="12"></line>
                <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line>
                <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line>
            </svg>
        `;
    } else {
        // Moon Icon
        themeBtn.innerHTML = `
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>
            </svg>
        `;
    }
}

/* 4. Portfolio Filter logic */
function initPortfolioFilter() {
    const filterBtns = document.querySelectorAll('.filter-btn');
    const projectCards = document.querySelectorAll('.project-card');
    
    filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            // Remove active class from all buttons
            filterBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            
            const category = btn.getAttribute('data-filter');
            
            projectCards.forEach(card => {
                // Smooth hide and show
                const cardCategory = card.getAttribute('data-category');
                
                if (category === 'all' || cardCategory === category) {
                    card.style.display = 'block';
                    setTimeout(() => {
                        card.style.opacity = '1';
                        card.style.transform = 'scale(1)';
                    }, 50);
                } else {
                    card.style.opacity = '0';
                    card.style.transform = 'scale(0.95)';
                    setTimeout(() => {
                        card.style.display = 'none';
                    }, 300);
                }
            });
        });
    });
}

/* 5. Interactive Cost Calculator */
function initCalculator() {
    const areaInput = document.getElementById('calc-area');
    const areaValDisplay = document.getElementById('calc-area-val');
    const floorCards = document.querySelectorAll('.calc-floors .option-card');
    const finishCards = document.querySelectorAll('.calc-finish .option-card');
    const priceDisplay = document.getElementById('calc-total-price');
    
    // Detail display fields in final panel
    const areaSummary = document.getElementById('summary-area');
    const floorsSummary = document.getElementById('summary-floors');
    const finishSummary = document.getElementById('summary-finish');
    
    if (!areaInput || !priceDisplay) return;
    
    // State values
    let selectedArea = parseInt(areaInput.value);
    let selectedFloors = 1; // Default
    let selectedFinish = 'loop'; // Default: Теплый контур
    
    // Base Rates
    const basePricePerSqm = 38000; // 38,000 rub base rate
    
    // Sliders & Floor selection events
    areaInput.addEventListener('input', (e) => {
        selectedArea = parseInt(e.target.value);
        areaValDisplay.textContent = selectedArea;
        updateCalculator();
    });
    
    floorCards.forEach(card => {
        card.addEventListener('click', () => {
            floorCards.forEach(c => c.classList.remove('active'));
            card.classList.add('active');
            selectedFloors = parseInt(card.getAttribute('data-val'));
            updateCalculator();
        });
    });
    
    finishCards.forEach(card => {
        card.addEventListener('click', () => {
            finishCards.forEach(c => c.classList.remove('active'));
            card.classList.add('active');
            selectedFinish = card.getAttribute('data-val');
            updateCalculator();
        });
    });
    
    function updateCalculator() {
        // Multipliers
        const floorsMultiplier = selectedFloors === 1 ? 1.0 : 1.15;
        
        let finishMultiplier = 1.0;
        let finishName = "Теплый контур";
        if (selectedFinish === 'prep') {
            finishMultiplier = 1.35;
            finishName = "Под чистовую";
        } else if (selectedFinish === 'turnkey') {
            finishMultiplier = 1.75;
            finishName = "Под ключ";
        }
        
        // Calculate Total
        const totalPrice = selectedArea * basePricePerSqm * floorsMultiplier * finishMultiplier;
        
        // Format Currency
        const formattedPrice = Math.round(totalPrice).toLocaleString('ru-RU') + ' ₽';
        
        // Update Displays
        priceDisplay.textContent = formattedPrice;
        
        if (areaSummary) areaSummary.textContent = `${selectedArea} м²`;
        if (floorsSummary) floorsSummary.textContent = `${selectedFloors} ${selectedFloors === 1 ? 'этаж' : 'этажа'}`;
        if (finishSummary) finishSummary.textContent = finishName;
    }
    
    // Run initial calc on load
    updateCalculator();
}

/* 6. Review Slider Carousel */
function initReviewsSlider() {
    const wrapper = document.querySelector('.reviews-wrapper');
    const slides = document.querySelectorAll('.review-slide');
    const prevBtn = document.querySelector('.slider-btn.prev');
    const nextBtn = document.querySelector('.slider-btn.next');
    
    if (!wrapper || slides.length === 0) return;
    
    let currentIndex = 0;
    let autoSlideInterval = setInterval(nextSlide, 7000); // 7s interval
    
    function showSlide(index) {
        if (index < 0) {
            currentIndex = slides.length - 1;
        } else if (index >= slides.length) {
            currentIndex = 0;
        } else {
            currentIndex = index;
        }
        
        wrapper.style.transform = `translateX(-${currentIndex * 100}%)`;
    }
    
    function nextSlide() {
        showSlide(currentIndex + 1);
    }
    
    function prevSlide() {
        showSlide(currentIndex - 1);
    }
    
    if (nextBtn) {
        nextBtn.addEventListener('click', () => {
            clearInterval(autoSlideInterval);
            nextSlide();
            autoSlideInterval = setInterval(nextSlide, 7000);
        });
    }
    
    if (prevBtn) {
        prevBtn.addEventListener('click', () => {
            clearInterval(autoSlideInterval);
            prevSlide();
            autoSlideInterval = setInterval(nextSlide, 7000);
        });
    }
}

/* 7. Lead Capture Form Integration & Success popup */
function initContactForm() {
    const form = document.querySelector('.lead-form');
    if (!form) return;
    
    const popup = document.createElement('div');
    popup.className = 'popup-notification';
    popup.innerHTML = `
        <span class="popup-icon">✓</span>
        <div>
            <h4 style="font-weight: 700; margin-bottom: 2px;">Заявка принята!</h4>
            <p style="font-size: 0.8rem; color: #a1a1a1;">Мы перезвоним вам в течение 15 минут.</p>
        </div>
    `;
    document.body.appendChild(popup);
    
    form.addEventListener('submit', (e) => {
        e.preventDefault();
        
        // Input details
        const nameInput = form.querySelector('input[type="text"]');
        const phoneInput = form.querySelector('input[type="tel"]');
        
        if (!nameInput.value.trim() || !phoneInput.value.trim()) {
            alert('Пожалуйста, заполните основные поля: Имя и Телефон.');
            return;
        }
        
        // Simulate sending to database
        const submitBtn = form.querySelector('button[type="submit"]');
        const originalText = submitBtn.textContent;
        submitBtn.disabled = true;
        submitBtn.textContent = 'Отправка...';
        
        setTimeout(() => {
            // Success
            submitBtn.textContent = 'Успешно отправлено!';
            form.reset();
            
            // Trigger popup banner
            popup.classList.add('active');
            
            setTimeout(() => {
                popup.classList.remove('active');
                submitBtn.disabled = false;
                submitBtn.textContent = originalText;
            }, 4000);
        }, 1500);
    });
}
