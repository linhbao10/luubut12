// script.js
function startExperience() {
    const startScreen = document.getElementById('start-screen');
    if (startScreen) {
        startScreen.style.opacity = '0';
        setTimeout(() => {
            startScreen.style.display = 'none';
        }, 1000); // Matches the CSS transition duration
    }
    // Play background music as a result of user interaction to avoid autoplay blocking
    const bgMusic = document.getElementById('bg-music');
    if (bgMusic) {
        bgMusic.play().catch(err => {
            console.warn('Autoplay blocked or play failed:', err);
        });
    }
}

// Automatically play background music when the page loads
window.addEventListener('load', () => {
    const bgMusic = document.getElementById('bg-music');
    if (bgMusic) {
        bgMusic.play().catch(error => {
            console.error('Music playback failed:', error);
        });
    }
});

// Enable drag-and-drop functionality for cake decoration
const draggableItems = document.querySelectorAll('.draggable-item');
const dropZone = document.getElementById('drop-zone');

draggableItems.forEach(item => {
    item.addEventListener('dragstart', event => {
        event.dataTransfer.setData('text/plain', event.target.id);
    });
});

dropZone.addEventListener('dragover', event => {
    event.preventDefault();
});

dropZone.addEventListener('drop', event => {
    event.preventDefault();
    const itemId = event.dataTransfer.getData('text/plain');
    const draggedItem = document.getElementById(itemId);
    if (draggedItem) {
        // create a clean clone that contains either the topping image or emoji
        const clone = document.createElement('div');
        clone.className = 'dropped-item';
        clone.style.position = 'absolute';
        clone.style.left = `${event.offsetX - 24}px`;
        clone.style.top = `${event.offsetY - 24}px`;
        // prefer topping image
        const img = draggedItem.querySelector('img.topping');
        if (img && img.src) {
            const imgEl = document.createElement('img');
            imgEl.src = img.src;
            imgEl.style.width = '48px';
            imgEl.style.height = '48px';
            imgEl.style.objectFit = 'contain';
            clone.appendChild(imgEl);
        } else {
            const emoji = draggedItem.querySelector('.emoji')?.textContent || draggedItem.textContent;
            const span = document.createElement('span');
            span.textContent = emoji;
            span.style.fontSize = '2rem';
            clone.appendChild(span);
        }
        dropZone.appendChild(clone);
    }
});

// Modal functions for envelope
function openModal() {
    const modal = document.getElementById('message-modal');
    if (modal) modal.style.display = 'block';
}

function closeModal() {
    const modal = document.getElementById('message-modal');
    if (modal) modal.style.display = 'none';
}

// close modal on ESC
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeModal();
});

/* ----- Media upload and playlist controls ----- */
const bgAudio = document.getElementById('bg-music');
const backgroundUpload = document.getElementById('background-upload');
const cakeUpload = document.getElementById('cake-upload');
const audioUpload = document.getElementById('audio-upload');
const playlistEl = document.getElementById('playlist');
const currentTrackEl = document.getElementById('current-track');
const playPauseBtn = document.getElementById('play-pause');
const prevBtn = document.getElementById('prev-track');
const nextBtn = document.getElementById('next-track');
const resetBgBtn = document.getElementById('reset-background');

let playlist = []; // {name, url}
let currentIndex = -1;

// Load saved state from localStorage
function loadState() {
    try {
        const saved = JSON.parse(localStorage.getItem('luminary_state') || '{}');
        if (saved.background) {
            document.body.style.backgroundImage = `url('${saved.background}'), radial-gradient(#ffb3c6 1px, transparent 1px)`;
        }
        if (saved.cake) {
            const cake = document.querySelector('.cake-base');
            if (cake) cake.style.backgroundImage = `url('${saved.cake}')`;
        }
        if (saved.playlist) {
            playlist = saved.playlist;
            currentIndex = saved.currentIndex || 0;
            rebuildPlaylist();
            updateTrack();
        }
    } catch (e) {
        console.warn('Failed to load saved state', e);
    }
}

function saveState() {
    const state = { playlist, currentIndex };
    const cake = document.querySelector('.cake-base')?.style.backgroundImage || null;
    const bodyBg = getComputedStyle(document.body).backgroundImage || null;
    // store raw URLs (not full CSS value) by extracting url('...')
    try {
        state.cake = cake ? cake.replace(/^url\("?|"?\)$/g, '').split(',')[0].replace(/^url\("?/, '').replace(/"?\)$/, '') : null;
        state.background = bodyBg ? bodyBg.split(',')[0].replace(/^url\("?/, '').replace(/"?\)$/, '') : null;
    } catch (e) {
        // ignore
    }
    localStorage.setItem('luminary_state', JSON.stringify(state));
}

// Reset background/cake to project files on disk and clear saved URLs
function resetBackgroundToProject() {
    // remove saved state entries for images
    try {
        const saved = JSON.parse(localStorage.getItem('luminary_state') || '{}');
        delete saved.background;
        delete saved.cake;
        localStorage.setItem('luminary_state', JSON.stringify(saved));
    } catch (e) { /* ignore */ }
    // restore CSS to use project files
    document.body.style.backgroundImage = "url('images/background.jpg'), radial-gradient(#ffb3c6 1px, transparent 1px)";
    const cake = document.querySelector('.cake-base');
    if (cake) cake.style.backgroundImage = "url('images/cake.jpg')";
}

if (resetBgBtn) {
    resetBgBtn.addEventListener('click', () => {
        resetBackgroundToProject();
        alert('Background reset to project image (images/background.jpg). If you want to permanently replace it, copy your file into the images folder.');
    });
}

function rebuildPlaylist() {
    playlistEl.innerHTML = '';
    playlist.forEach((track, idx) => {
        const el = document.createElement('div');
        el.className = 'track' + (idx === currentIndex ? ' active' : '');
        el.innerHTML = `<span class="track-name">${track.name}</span><span class="remove">✖</span>`;
        el.addEventListener('click', () => { currentIndex = idx; updateTrack(); });
        el.querySelector('.remove').addEventListener('click', (e) => { e.stopPropagation(); removeTrack(idx); });
        playlistEl.appendChild(el);
    });
}

function updateTrack() {
    if (playlist.length === 0) {
        currentTrackEl.textContent = 'No track loaded';
        bgAudio.removeAttribute('src');
        bgAudio.load();
        playPauseBtn.textContent = '▶️';
        saveState();
        return;
    }
    if (currentIndex < 0) currentIndex = 0;
    if (currentIndex >= playlist.length) currentIndex = playlist.length - 1;
    const track = playlist[currentIndex];
    currentTrackEl.textContent = track.name;
    bgAudio.src = track.url;
    bgAudio.load();
    playPauseBtn.textContent = '⏸️';
    bgAudio.play().catch(() => { playPauseBtn.textContent = '▶️'; });
    rebuildPlaylist();
    saveState();
}

function removeTrack(i) {
    playlist.splice(i, 1);
    if (i === currentIndex) currentIndex = Math.max(0, currentIndex - 1);
    rebuildPlaylist();
    updateTrack();
}

playPauseBtn.addEventListener('click', () => {
    if (!bgAudio.src) return;
    if (bgAudio.paused) {
        bgAudio.play();
        playPauseBtn.textContent = '⏸️';
    } else {
        bgAudio.pause();
        playPauseBtn.textContent = '▶️';
    }
});

prevBtn.addEventListener('click', () => {
    if (playlist.length === 0) return;
    currentIndex = (currentIndex - 1 + playlist.length) % playlist.length;
    updateTrack();
});
nextBtn.addEventListener('click', () => {
    if (playlist.length === 0) return;
    currentIndex = (currentIndex + 1) % playlist.length;
    updateTrack();
});

bgAudio.addEventListener('ended', () => {
    // auto-advance
    if (playlist.length > 0) {
        currentIndex = (currentIndex + 1) % playlist.length;
        updateTrack();
    }
});

backgroundUpload.addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    document.body.style.backgroundImage = `url('${url}'), radial-gradient(#ffb3c6 1px, transparent 1px)`;
    saveState();
});

cakeUpload.addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    const cake = document.querySelector('.cake-base');
    if (cake) cake.style.backgroundImage = `url('${url}')`;
    saveState();
});

audioUpload.addEventListener('change', (e) => {
    const files = Array.from(e.target.files || []);
    files.forEach(f => {
        const url = URL.createObjectURL(f);
        playlist.push({ name: f.name, url });
    });
    if (currentIndex === -1 && playlist.length > 0) currentIndex = 0;
    rebuildPlaylist();
    updateTrack();
});

// initialize
loadState();

// Cake customization logic
const cakeColorInput = document.getElementById('cake-color');
const cakeMessageInput = document.getElementById('cake-message');
const cakeFontSize = document.getElementById('cake-fontsize');
const applyCakeBtn = document.getElementById('apply-cake');
const resetCakeBtn = document.getElementById('reset-cake');

function applyCakeCustomization() {
    const cake = document.querySelector('.cake-base');
    if (!cake) return;
    const color = cakeColorInput.value;
    const message = cakeMessageInput.value;
    const size = cakeFontSize.value;
    // apply overlay color as a semi-transparent layer
    cake.style.boxShadow = `0 18px 40px rgba(78,45,57,0.08), inset 0 0 0 1000px ${hexToRgba(color,0.06)}`;
    let msgEl = document.querySelector('.cake-message');
    if (!msgEl) { msgEl = document.createElement('div'); msgEl.className = 'cake-message'; cake.appendChild(msgEl); }
    msgEl.textContent = message;
    msgEl.style.fontSize = `${size}px`;
    // persist
    try {
        const saved = JSON.parse(localStorage.getItem('luminary_state')||'{}');
        saved.cakeCustomization = { color, message, size };
        localStorage.setItem('luminary_state', JSON.stringify(saved));
    } catch (e) {}
}

function resetCakeCustomization() {
    const cake = document.querySelector('.cake-base');
    if (!cake) return;
    cake.style.boxShadow = '';
    const msgEl = document.querySelector('.cake-message');
    if (msgEl) msgEl.remove();
    try {
        const saved = JSON.parse(localStorage.getItem('luminary_state')||'{}');
        if (saved.cakeCustomization) delete saved.cakeCustomization;
        localStorage.setItem('luminary_state', JSON.stringify(saved));
    } catch (e) {}
}

function hexToRgba(hex, alpha) {
    const h = hex.replace('#','');
    const bigint = parseInt(h, 16);
    const r = (bigint >> 16) & 255;
    const g = (bigint >> 8) & 255;
    const b = bigint & 255;
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

applyCakeBtn?.addEventListener('click', applyCakeCustomization);
resetCakeBtn?.addEventListener('click', () => { resetCakeCustomization(); alert('Cake reset to default.'); });

// restore cake customization if present
try {
    const saved = JSON.parse(localStorage.getItem('luminary_state')||'{}');
    if (saved.cakeCustomization) {
        const c = saved.cakeCustomization;
        if (cakeColorInput) cakeColorInput.value = c.color || '#ffffff';
        if (cakeMessageInput) cakeMessageInput.value = c.message || '';
        if (cakeFontSize) cakeFontSize.value = c.size || 22;
        applyCakeCustomization();
    }
} catch (e) {}

// Reveal on scroll (IntersectionObserver)
const revealElements = document.querySelectorAll('.reveal');
const io = new IntersectionObserver((entries) => {
    entries.forEach(e => {
        if (e.isIntersecting) e.target.classList.add('is-visible');
    });
}, { threshold: 0.12 });
revealElements.forEach(el => io.observe(el));

// Simple slider
const slidesContainer = document.querySelector('.slides');
const slides = document.querySelectorAll('.slide');
let slideIndex = 0;
function showSlide(i) {
    if (!slidesContainer) return;
    slideIndex = (i + slides.length) % slides.length;
    slidesContainer.style.transform = `translateX(-${slideIndex * 100}%)`;
}
document.querySelectorAll('.prev-slide').forEach(btn => btn.addEventListener('click', () => showSlide(slideIndex - 1)));
document.querySelectorAll('.next-slide').forEach(btn => btn.addEventListener('click', () => showSlide(slideIndex + 1)));

// Auto-advance slider slowly
setInterval(() => { showSlide(slideIndex + 1); }, 6000);