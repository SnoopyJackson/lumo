// ===== Lumo App =====

// State Management
const state = {
    currentClass: null,
    cards: [],
    learnedCards: JSON.parse(localStorage.getItem('lumo_learned')) || {}
};

// DOM Elements
const classSelection = document.getElementById('class-selection');
const cardsScreen = document.getElementById('cards-screen');
const cardsContainer = document.getElementById('cards-container');
const currentClassTitle = document.getElementById('current-class-title');
const backBtn = document.getElementById('back-btn');
const searchInput = document.getElementById('search-input');
const categoryFilter = document.getElementById('category-filter');
const progressFill = document.getElementById('progress-fill');
const progressText = document.getElementById('progress-text');
const modal = document.getElementById('card-modal');
const closeModalBtn = document.querySelector('.close-modal');
const markLearnedBtn = document.getElementById('mark-learned');

// Class Names Mapping
const classNames = {
    'petite_section': '🐣 Petite Section',
    'moyenne_section': '🐥 Moyenne Section',
    'grande_section': '🐤 Grande Section',
    'cp': '📗 CP',
    'ce1': '📘 CE1',
    'ce2': '📙 CE2',
    'cm1': '📕 CM1',
    'cm2': '📓 CM2'
};

// Initialize App
function init() {
    // Add event listeners to class buttons
    document.querySelectorAll('.class-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const className = btn.dataset.class;
            loadClass(className);
        });
    });

    // Back button
    backBtn.addEventListener('click', showClassSelection);

    // Search input
    searchInput.addEventListener('input', filterCards);

    // Category filter
    categoryFilter.addEventListener('change', filterCards);

    // Modal close
    closeModalBtn.addEventListener('click', closeModal);
    modal.addEventListener('click', (e) => {
        if (e.target === modal) closeModal();
    });

    // Mark as learned button
    markLearnedBtn.addEventListener('click', toggleLearned);

    // Keyboard navigation
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && modal.classList.contains('active')) {
            closeModal();
        }
    });
}

// Load a class curriculum
async function loadClass(className) {
    state.currentClass = className;
    currentClassTitle.textContent = classNames[className] || className;
    
    // Show loading
    cardsContainer.innerHTML = '<div class="loading">Chargement des fiches...</div>';
    
    // Switch screens
    classSelection.classList.remove('active');
    cardsScreen.classList.add('active');

    try {
        const response = await fetch(`data/${className}.json`);
        if (!response.ok) {
            throw new Error('Fichier non trouvé');
        }
        const data = await response.json();
        state.cards = data.cards || [];
        
        // Populate category filter
        populateCategories();
        
        // Render cards
        renderCards(state.cards);
        
        // Update progress
        updateProgress();
    } catch (error) {
        console.error('Error loading class data:', error);
        cardsContainer.innerHTML = `
            <div class="empty-state">
                <div class="emoji">📭</div>
                <h3>Oups !</h3>
                <p>Les fiches pour cette classe ne sont pas encore disponibles.</p>
                <p>Revenez bientôt ! 🚀</p>
            </div>
        `;
    }
}

// Show class selection screen
function showClassSelection() {
    cardsScreen.classList.remove('active');
    classSelection.classList.add('active');
    state.currentClass = null;
    state.cards = [];
    searchInput.value = '';
    categoryFilter.value = 'all';
}

// Populate category filter
function populateCategories() {
    const categories = [...new Set(state.cards.map(card => card.category))];
    categoryFilter.innerHTML = '<option value="all">Toutes les catégories</option>';
    
    categories.forEach(category => {
        const option = document.createElement('option');
        option.value = category;
        option.textContent = category;
        categoryFilter.appendChild(option);
    });
}

// Render cards
function renderCards(cards) {
    if (cards.length === 0) {
        cardsContainer.innerHTML = `
            <div class="empty-state">
                <div class="emoji">🔍</div>
                <h3>Aucune fiche trouvée</h3>
                <p>Essayez une autre recherche</p>
            </div>
        `;
        return;
    }

    cardsContainer.innerHTML = cards.map((card, index) => {
        const isLearned = isCardLearned(card.id);
        return `
            <div class="card ${isLearned ? 'learned' : ''}" data-id="${card.id}" data-index="${index}">
                <span class="card-emoji">${card.emoji || '📚'}</span>
                <span class="card-category">${card.category}</span>
                <h3 class="card-title">${card.title}</h3>
                <p class="card-description">${card.description}</p>
            </div>
        `;
    }).join('');

    // Add click listeners to cards
    document.querySelectorAll('.card').forEach(cardEl => {
        cardEl.addEventListener('click', () => {
            const index = parseInt(cardEl.dataset.index);
            openModal(cards[index]);
        });
    });
}

// Filter cards
function filterCards() {
    const searchTerm = searchInput.value.toLowerCase();
    const selectedCategory = categoryFilter.value;

    const filtered = state.cards.filter(card => {
        const matchesSearch = card.title.toLowerCase().includes(searchTerm) ||
                             card.description.toLowerCase().includes(searchTerm);
        const matchesCategory = selectedCategory === 'all' || card.category === selectedCategory;
        return matchesSearch && matchesCategory;
    });

    renderCards(filtered);
}

// Open modal with card details
function openModal(card) {
    state.currentCard = card;
    
    document.getElementById('modal-emoji').textContent = card.emoji || '📚';
    document.getElementById('modal-title').textContent = card.title;
    document.getElementById('modal-image').textContent = card.image || card.emoji || '🖼️';
    document.getElementById('modal-description').textContent = card.description;
    
    // Exercises
    const exercisesList = document.getElementById('modal-exercises');
    exercisesList.innerHTML = (card.exercises || []).map(ex => `<li>🎯 ${ex}</li>`).join('');
    
    // Tips
    document.getElementById('modal-tips').textContent = card.tips || 'Encouragez votre enfant et célébrez ses progrès ! 🎉';
    
    // Update learned button
    updateLearnedButton();
    
    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
}

// Close modal
function closeModal() {
    modal.classList.remove('active');
    document.body.style.overflow = '';
    state.currentCard = null;
}

// Check if card is learned
function isCardLearned(cardId) {
    const key = `${state.currentClass}_${cardId}`;
    return state.learnedCards[key] === true;
}

// Toggle learned status
function toggleLearned() {
    if (!state.currentCard || !state.currentClass) return;
    
    const key = `${state.currentClass}_${state.currentCard.id}`;
    state.learnedCards[key] = !state.learnedCards[key];
    
    // Save to localStorage
    localStorage.setItem('lumo_learned', JSON.stringify(state.learnedCards));
    
    // Update UI
    updateLearnedButton();
    updateProgress();
    
    // Update card in grid
    const cardEl = document.querySelector(`.card[data-id="${state.currentCard.id}"]`);
    if (cardEl) {
        cardEl.classList.toggle('learned', state.learnedCards[key]);
    }
}

// Update learned button text
function updateLearnedButton() {
    if (!state.currentCard) return;
    
    const isLearned = isCardLearned(state.currentCard.id);
    markLearnedBtn.textContent = isLearned ? '❌ Marquer comme non appris' : '✅ Marquer comme appris';
    markLearnedBtn.classList.toggle('is-learned', isLearned);
}

// Update progress bar
function updateProgress() {
    const total = state.cards.length;
    let learned = 0;
    
    state.cards.forEach(card => {
        if (isCardLearned(card.id)) learned++;
    });
    
    const percentage = total > 0 ? (learned / total) * 100 : 0;
    progressFill.style.width = `${percentage}%`;
    progressText.textContent = `${learned} / ${total} fiches apprises`;
}

// Offline support
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('sw.js')
            .catch(error => console.error('Service worker registration failed:', error));
    });
}

// Install button (Chrome, Edge, Android)
function setupInstall() {
    const installBtn = document.getElementById('install-btn');
    let installPrompt = null;

    window.addEventListener('beforeinstallprompt', (e) => {
        e.preventDefault();
        installPrompt = e;
        installBtn.hidden = false;
    });

    installBtn.addEventListener('click', async () => {
        if (!installPrompt) return;
        installPrompt.prompt();
        await installPrompt.userChoice;
        installPrompt = null;
        installBtn.hidden = true;
    });

    window.addEventListener('appinstalled', () => {
        installBtn.hidden = true;
    });

    // iPhone and iPad have no install prompt: explain how to do it
    const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent) ||
                  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const isInstalled = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone;
    document.getElementById('install-hint').hidden = !isIos || isInstalled;
}
setupInstall();

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', init);
