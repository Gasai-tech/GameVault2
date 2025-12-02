/* --- FIXED SCRIPT.JS (Corrects the Panel Position) --- */

// 1. SETUP
let games = JSON.parse(localStorage.getItem('gameVaultGames')) || [];
let currentFilter = 'all';

// 2. CORE FUNCTIONS
function saveGames() {
    localStorage.setItem('gameVaultGames', JSON.stringify(games));
}

function addGame(gameData) {
    // 1. Check if the user provided a cover URL
    let finalCover = gameData.cover;
    
    // 2. If it's empty (or null), generate the placeholder instead
    if (!finalCover || finalCover.trim() === '') {
        finalCover = 'https://placehold.co/220x300?text=' + encodeURIComponent(gameData.title);
    }

    const newGame = {
        id: Date.now(),
        title: gameData.title.trim(),
        platform: gameData.platform,
        launcher: gameData.launcher || '',
        status: gameData.status,
        cover: finalCover, // Use our smart logic here
        screenshots: [],   // Initialize empty gallery
        description: ''    // Initialize empty notes
    };
    
    games.push(newGame);
    saveGames();
}

function removeGame(id) {
    if(confirm('Are you sure you want to delete this game?')) {
        games = games.filter(game => game.id !== id);
        saveGames();
        displayGames();
    }
}

// 3. DISPLAY & FILTERING
function filterGames(status) {
    currentFilter = status;
    document.querySelectorAll('.filter-btn').forEach(btn => {
        if(btn.innerText.toLowerCase().includes(status) || (status === 'all' && btn.innerText === 'All')) {
            btn.classList.add('btn-primary');
            btn.classList.remove('btn-secondary');
        } else {
            btn.classList.add('btn-secondary');
            btn.classList.remove('btn-primary');
        }
    });
    displayGames();
}

/* --- UPDATE displayGames IN MAIN.JS --- */
/* --- REPLACE displayGames IN MAIN.JS --- */
function displayGames() {
    const container = document.getElementById('gameCollection');
    if (!container) return; 
    container.innerHTML = '';

    // 1. Get the Search Text
    const searchInput = document.getElementById('gameSearch');
    const searchTerm = searchInput ? searchInput.value.toLowerCase() : '';

    // 2. Filter the Games (Check Status AND Title)
    let filteredGames = games.filter(game => {
        // Condition A: Does it match the Category? (Playing, Backlog, etc.)
        const statusMatch = (currentFilter === 'all') || (game.status === currentFilter);
        
        // Condition B: Does it match the Search Text?
        const titleMatch = game.title.toLowerCase().includes(searchTerm);

        // BOTH must be true
        return statusMatch && titleMatch;
    });

    // 3. Handle Empty Results
    if (filteredGames.length === 0) {
        container.classList.add('empty');
        // Show a different message if searching
        if (searchTerm) {
            container.innerHTML = `<p>No games found matching "<strong>${searchTerm}</strong>"</p>`;
        } else {
            container.innerHTML = `<p>No games found.</p>`;
        }
        return;
    } else {
        container.classList.remove('empty');
    }

    // 4. Map the Cards (Same as before)
    container.innerHTML = filteredGames.map(game => {
        const rating = Math.floor(game.rating || 0);
        const starString = '★'.repeat(rating) + '☆'.repeat(5 - rating);

        return `
        <div class="game-card" onclick="openGameModal(${game.id})">
            <img src="${game.cover}" class="game-cover" alt="${game.title}">
            <div class="game-info">
                <div class="game-title">${game.title}</div>
                <div class="card-stars">${rating > 0 ? starString : ''}</div>
                <div class="status ${game.status}">${game.status}</div>
                <button class="remove-btn" onclick="event.stopPropagation(); removeGame(${game.id})">Remove</button>
            </div>
        </div>
    `}).join('');
}
function saveDescription(id) {
    // Find the text box using the ID
    const textarea = document.getElementById(`desc-${id}`);
    const note = textarea.value;

    // Find the game in our list
    const gameIndex = games.findIndex(g => g.id === id);
    
    if (gameIndex > -1) {
        // Update the game object
        games[gameIndex].description = note;
        // Save to browser memory
        saveGames();
        
        // Visual feedback (Change button text briefly)
        const btn = document.getElementById(`btn-${id}`);
        const originalText = btn.innerText;
        btn.innerText = "Saved! ✓";
        btn.style.backgroundColor = "#4caf50"; // Green
        
        setTimeout(() => {
            btn.innerText = originalText;
            btn.style.backgroundColor = ""; // Reset color
        }, 2000);
    }
}

// 4. POPUP MODAL (THIS FIXES THE POSITION)
/* --- PASTE THIS INTO MAIN.JS (Replacing the old openGameModal) --- */

// 1. NEW FUNCTION: Add a screenshot URL
function addScreenshot(id) {
    const input = document.getElementById(`shot-input-${id}`);
    const url = input.value.trim();
    
    if (!url) return; // Do nothing if empty

    const gameIndex = games.findIndex(g => g.id === id);
    if (gameIndex > -1) {
        // Initialize array if it doesn't exist
        if (!games[gameIndex].screenshots) {
            games[gameIndex].screenshots = [];
        }
        
        // Add to list
        games[gameIndex].screenshots.push(url);
        saveGames();
        
        // Refresh the modal to show the new image immediately
        // (We close and reopen it quickly to refresh)
        openGameModal(id);
    }
}

// 2. NEW FUNCTION: Delete a screenshot
function deleteScreenshot(gameId, shotIndex) {
    const gameIndex = games.findIndex(g => g.id === gameId);
    if (gameIndex > -1) {
        games[gameIndex].screenshots.splice(shotIndex, 1); // Remove 1 item at index
        saveGames();
        openGameModal(gameId); // Refresh
    }
}

// 3. UPDATED MODAL: Now includes the Gallery!
function openGameModal(id) {
    const existing = document.querySelector('.modal-overlay');
    if(existing) existing.remove();

    const game = games.find(g => g.id === id);
    if(!game) return;

    const shots = game.screenshots || [];
    const galleryHTML = shots.map((url, index) => `
        <div class="shot-wrapper">
            <img src="${url}" class="screenshot-thumb" onclick="window.open('${url}', '_blank')">
            <button class="delete-shot-btn" onclick="deleteScreenshot(${game.id}, ${index})">×</button>
        </div>
    `).join('');

    const currentRating = Math.floor(game.rating || 0); 
    let starsHTML = '';
    for (let i = 1; i <= 5; i++) {
        const isActive = i <= currentRating ? 'active' : '';
        starsHTML += `<span class="star ${isActive}" onclick="setRating(${game.id}, ${i})">★</span>`;
    }

    const modalHTML = `
        <div class="modal-overlay" onclick="closeModal()">
            <div class="modal-content" onclick="event.stopPropagation()">
                <button class="modal-close" onclick="closeModal()">X</button>
                
                <div class="modal-body" style="padding: 30px;">
                    <div class="modal-split-view">
                    
                        <div class="modal-left">
                            <img src="${game.cover}" class="modal-poster" alt="${game.title}">
                            
                            <h2 style="color:#00bfff; margin-top:0; font-size:1.5em; line-height:1.2;">${game.title}</h2>
                            <p style="margin:5px 0;"><strong>Platform:</strong> ${game.platform}</p>
                            <p style="margin:5px 0;"><strong>Launcher:</strong> ${game.launcher || 'None'}</p>
                            <p style="margin:10px 0;"><strong>Status:</strong> <span class="status ${game.status}">${game.status}</span></p>

                            <div class="rating-container">
                                <span style="font-weight:bold; color:#ccc;">Rating:</span>
                                <div class="stars">${starsHTML}</div>
                            </div>
                            
                            <hr style="border: 1px solid #444; margin: 15px 0;">
                            <label style="font-weight:bold; color:#ccc;">My Notes / Review:</label>
                            <textarea id="desc-${game.id}" placeholder="Write about your experience...">${game.description || ''}</textarea>
                            <button id="btn-${game.id}" class="save-note-btn" onclick="saveDescription(${game.id})">Save Notes</button>

                        </div>

                        <div class="modal-right" style="display:flex; flex-direction:column;">
                            <div class="modal-section-box" style="background:rgba(0,0,0,0.2); padding:15px; border-radius:8px; border:1px solid #444; flex-grow:1; display:flex; flex-direction:column;">
                                <label style="font-weight:bold; color:#00bfff; display:block; margin-bottom:10px;">📸 Screenshot Gallery</label>
                                
                                <div class="gallery-container" style="flex-grow:1; max-height:400px; overflow-y:auto;">
                                    ${galleryHTML.length > 0 ? galleryHTML : '<p style="color:#666; font-size:0.9em; text-align:center; margin-top:50px;">No screenshots added yet.</p>'}
                                </div>
                                
                                <div class="add-shot-controls" style="margin-top:15px;">
                                    <input type="text" id="shot-input-${game.id}" class="shot-input" placeholder="Paste Image URL...">
                                    <button class="add-shot-btn" onclick="addScreenshot(${game.id})">+</button>
                                </div>
                            </div>
                        </div>

                    </div> 
                    <div style="clear:both;"></div>
                </div>
            </div>
        </div>
    `;

    document.body.insertAdjacentHTML('beforeend', modalHTML);
}
function closeModal() {
    const modal = document.querySelector('.modal-overlay');
    if(modal) modal.remove();
}

// 5. EVENT HANDLERS
function handleAddGameForm(event) {
    event.preventDefault(); 
    
    const form = event.target;
    const gameData = {
        title: form.title.value,
        platform: form.platform.value,
        launcher: form.launcher.value,
        status: form.status.value,
        cover: form.cover.value // Grab the URL from the new input
    };

    if (!gameData.title || !gameData.platform || !gameData.status) {
        alert('Please fill in Title, Platform, and Status.');
        return;
    }

    addGame(gameData);
    window.location.href = 'collection.html';
}

function updateHomeStats() {
    const totalCountEl = document.getElementById('totalGamesCount');
    if (!totalCountEl) return;

    totalCountEl.innerText = games.length;
    document.getElementById('playingCount').innerText = games.filter(g => g.status === 'playing').length;
    document.getElementById('backlogCount').innerText = games.filter(g => g.status === 'backlog').length;
}

function pickRandomGame() {
    // 1. Safety Check: Are there any games?
    if (!games || games.length === 0) {
        alert("No games in your collection yet! Add some first.");
        return;
    }

    // 2. The Math: Pick a random number between 0 and the list length
    const randomIndex = Math.floor(Math.random() * games.length);
    const randomGame = games[randomIndex];

    // 3. The Magic: Just reuse your existing modal function!
    openGameModal(randomGame.id);
}
// 6. INITIALIZATION
// 6. INITIALIZATION
document.addEventListener('DOMContentLoaded', () => {
    
    // A. If we are on the Collection Page
    if (document.getElementById('gameCollection')) {
        const main = document.querySelector('main');
        const existingFilters = document.querySelector('.filter-buttons');
        
        // Add Filter buttons if missing
        if(!existingFilters && main) {
            const filterDiv = document.createElement('div');
            filterDiv.className = 'filter-buttons';
            filterDiv.style.textAlign = 'center';
            filterDiv.style.marginBottom = '20px';
            filterDiv.innerHTML = `
                <button class="btn btn-secondary filter-btn" onclick="filterGames('all')">All</button>
                <button class="btn btn-secondary filter-btn" onclick="filterGames('playing')">Playing</button>
                <button class="btn btn-secondary filter-btn" onclick="filterGames('completed')">Completed</button>
                <button class="btn btn-secondary filter-btn" onclick="filterGames('backlog')">Backlog</button>
                <button class="btn btn-secondary filter-btn" onclick="filterGames('wishlist')">Wishlist</button>
            `;
            main.insertBefore(filterDiv, document.getElementById('gameCollection'));
        }
        filterGames('all'); 
    }

    // B. If we are on the Add Game Page
    const form = document.getElementById('addGameForm');
    if (form) {
        form.addEventListener('submit', handleAddGameForm);
    }
    
    // C. If we are on the Home Page (The Random Button)
    const randomBtn = document.getElementById('randomGame');
    if (randomBtn) {
        randomBtn.addEventListener('click', pickRandomGame);
    }

    // D. Update Stats (Works on all pages that have the stats box)
    updateHomeStats();
});

// Function to save the rating (1-5)
function setRating(id, rating) {
    const gameIndex = games.findIndex(g => g.id === id);
    if (gameIndex > -1) {
        games[gameIndex].rating = rating; 
        saveGames();
        
        // Refresh UI immediately
        openGameModal(id); 
        displayGames();    
    }
}