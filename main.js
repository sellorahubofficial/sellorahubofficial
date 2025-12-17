// Main JavaScript for SelloraHubOfficial Website

// DOM Elements
const channelsContainer = document.getElementById('channelsContainer');
const noChannelsMessage = document.getElementById('noChannelsMessage');
const monetizationFilter = document.getElementById('monetizationFilter');
const sortFilter = document.getElementById('sortFilter');
const videoModal = document.getElementById('videoModal');
const demoVideoIframe = document.getElementById('demoVideoIframe');
const videoModalTitle = document.getElementById('videoModalTitle');
const closeModal = document.querySelector('.close-modal');
const mobileMenuBtn = document.querySelector('.mobile-menu-btn');
const mobileMenu = document.querySelector('.mobile-menu');
const totalChannelsEl = document.getElementById('totalChannels');
const totalSubscribersEl = document.getElementById('totalSubscribers');
const monetizedCountEl = document.getElementById('monetizedCount');
const currentYearEl = document.getElementById('currentYear');
const siteLockOverlay = document.getElementById('siteLockOverlay');
const unlockPasswordInput = document.getElementById('unlockPassword');
const unlockBtn = document.getElementById('unlockBtn');
const lockMessageEl = document.getElementById('lockMessage');
const lockErrorEl = document.getElementById('lockError');

// State
let channels = [];
let siteLocked = false;
let lockMessage = "Site temporarily locked by ARTN LABS due to pending payment.";
let unlockPassword = "";

// Initialize
document.addEventListener('DOMContentLoaded', function() {
    // Set current year
    currentYearEl.textContent = new Date().getFullYear();
    
    // Check site lock status
    checkSiteLockStatus();
    
    // Setup event listeners
    setupEventListeners();
});

// Setup event listeners
function setupEventListeners() {
    // NO LOGO CLICK LISTENER (5 CLICK SYSTEM REMOVED)
    
    // Filter changes
    monetizationFilter.addEventListener('change', renderChannels);
    sortFilter.addEventListener('change', renderChannels);
    
    // Modal close
    closeModal.addEventListener('click', () => {
        videoModal.style.display = 'none';
        demoVideoIframe.src = '';
    });
    
    // Close modal on outside click
    window.addEventListener('click', (e) => {
        if (e.target === videoModal) {
            videoModal.style.display = 'none';
            demoVideoIframe.src = '';
        }
    });
    
    // Mobile menu toggle
    mobileMenuBtn.addEventListener('click', () => {
        mobileMenu.classList.toggle('active');
    });
    
    // Close mobile menu on link click
    document.querySelectorAll('.mobile-menu-content a').forEach(link => {
        link.addEventListener('click', () => {
            mobileMenu.classList.remove('active');
        });
    });
    
    // Unlock button
    unlockBtn.addEventListener('click', attemptUnlock);
    unlockPasswordInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') attemptUnlock();
    });
}

// Render channels to the grid
function renderChannels() {
    if (!channels.length) {
        channelsContainer.innerHTML = `
            <div class="loading-spinner">
                <i class="fas fa-spinner fa-spin"></i>
                <p>Loading channels...</p>
            </div>
        `;
        noChannelsMessage.style.display = 'none';
        return;
    }
    
    // Apply filters
    let filteredChannels = [...channels];
    
    // Monetization filter
    const monetizationValue = monetizationFilter.value;
    if (monetizationValue !== 'all') {
        filteredChannels = filteredChannels.filter(
            channel => channel.monetized === monetizationValue
        );
    }
    
    // Sort filter
    const sortValue = sortFilter.value;
    switch (sortValue) {
        case 'newest':
            filteredChannels.sort((a, b) => b.createdAt - a.createdAt);
            break;
        case 'subscribers':
            filteredChannels.sort((a, b) => parseInt(b.subscribers) - parseInt(a.subscribers));
            break;
        case 'price-low':
            filteredChannels.sort((a, b) => parseFloat(a.price) - parseFloat(b.price));
            break;
        case 'price-high':
            filteredChannels.sort((a, b) => parseFloat(b.price) - parseFloat(a.price));
            break;
    }
    
    // Update stats
    updateStats(filteredChannels);
    
    // Check if any channels to display
    if (!filteredChannels.length) {
        channelsContainer.innerHTML = '';
        noChannelsMessage.style.display = 'block';
        return;
    }
    
    // Clear container
    channelsContainer.innerHTML = '';
    noChannelsMessage.style.display = 'none';
    
    // Create channel cards
    filteredChannels.forEach(channel => {
        const card = createChannelCard(channel);
        channelsContainer.appendChild(card);
    });
}

// Create a channel card element
function createChannelCard(channel) {
    const card = document.createElement('div');
    card.className = 'channel-card';
    
    // Format price
    const price = parseFloat(channel.price).toLocaleString('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 0
    });
    
    // Format subscribers
    const subscribers = parseInt(channel.subscribers).toLocaleString();
    
    // Format date
    const date = new Date(channel.createdAt).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
    
    card.innerHTML = `
        <div class="channel-header">
            <img src="${channel.channelPhotoURL || 'https://via.placeholder.com/400x200?text=Channel+Image'}" 
                 alt="${channel.channelName}" 
                 class="channel-image">
            <div class="monetized-badge ${channel.monetized === 'Yes' ? '' : 'not-monetized'}">
                <i class="fas ${channel.monetized === 'Yes' ? 'fa-check-circle' : 'fa-times-circle'}"></i>
                ${channel.monetized === 'Yes' ? 'Monetized' : 'Not Monetized'}
            </div>
        </div>
        <div class="channel-body">
            <h3 class="channel-title">${channel.channelName}</h3>
            <div class="channel-stats">
                <div class="stat-item">
                    <span class="stat-value">${subscribers}</span>
                    <span class="stat-label">Subscribers</span>
                </div>
                <div class="stat-item">
                    <span class="stat-value">${date}</span>
                    <span class="stat-label">Listed</span>
                </div>
            </div>
            <div class="channel-price">
                <div class="price-label">Buy Now For</div>
                <div class="price-value">${price}</div>
            </div>
            <div class="channel-actions">
                ${channel.demoVideoLink ? `
                    <button class="btn-demo" onclick="openDemoVideo('${channel.channelName}', '${channel.demoVideoLink}')">
                        <i class="fas fa-play-circle"></i> Demo
                    </button>
                ` : ''}
                <button class="btn-buy" onclick="buyChannel('${channel.channelName}', '${subscribers}', '${price}')">
                    <i class="fab fa-whatsapp"></i> Buy Now
                </button>
            </div>
        </div>
    `;
    
    return card;
}

// Open demo video in modal
function openDemoVideo(channelName, videoLink) {
    // Extract YouTube video ID from URL
    let videoId = '';
    if (videoLink.includes('youtube.com/watch?v=')) {
        videoId = videoLink.split('v=')[1]?.split('&')[0];
    } else if (videoLink.includes('youtu.be/')) {
        videoId = videoLink.split('youtu.be/')[1]?.split('?')[0];
    }
    
    if (videoId) {
        videoModalTitle.textContent = `${channelName} - Demo Video`;
        demoVideoIframe.src = `https://www.youtube.com/embed/${videoId}`;
        videoModal.style.display = 'block';
    } else {
        alert('Invalid video URL');
    }
}

// Open WhatsApp for buying channel
function buyChannel(channelName, subscribers, price) {
    const phoneNumber = '916296602571';
    const message = `Hello, I want to buy this YouTube channel:\n\nChannel Name: ${channelName}\nSubscribers: ${subscribers}\nPrice: ${price}`;
    const encodedMessage = encodeURIComponent(message);
    const whatsappUrl = `https://wa.me/${phoneNumber}?text=${encodedMessage}`;
    
    window.open(whatsappUrl, '_blank');
}

// Update stats
function updateStats(channelsList) {
    totalChannelsEl.textContent = channelsList.length;
    
    const totalSubs = channelsList.reduce((sum, channel) => {
        return sum + parseInt(channel.subscribers || 0);
    }, 0);
    totalSubscribersEl.textContent = totalSubs.toLocaleString();
    
    const monetized = channelsList.filter(channel => channel.monetized === 'Yes').length;
    monetizedCountEl.textContent = monetized;
}

// Check site lock status from Firebase
function checkSiteLockStatus() {
    // This will be implemented in firebase.js
    // For now, show the site
    siteLocked = false;
    siteLockOverlay.style.display = 'none';
}

// Attempt to unlock the site
function attemptUnlock() {
    const password = unlockPasswordInput.value.trim();
    
    if (!password) {
        lockErrorEl.textContent = 'Please enter a password';
        return;
    }
    
    // In a real implementation, this would verify against Firebase
    // For now, check against stored password
    if (password === unlockPassword) {
        siteLocked = false;
        siteLockOverlay.style.display = 'none';
        lockErrorEl.textContent = '';
        unlockPasswordInput.value = '';
        
        // Store unlocked state in localStorage
        localStorage.setItem('siteUnlocked', 'true');
        localStorage.setItem('unlockTime', Date.now().toString());
    } else {
        lockErrorEl.textContent = 'Incorrect password. Access denied.';
    }
}

// Set site lock
function setSiteLock(locked, message, password) {
    siteLocked = locked;
    lockMessage = message;
    unlockPassword = password;
    
    if (siteLocked) {
        lockMessageEl.textContent = lockMessage;
        siteLockOverlay.style.display = 'flex';
        
        // Clear unlock state
        localStorage.removeItem('siteUnlocked');
        localStorage.removeItem('unlockTime');
    } else {
        siteLockOverlay.style.display = 'none';
    }
}

// Export functions for use by firebase.js
window.mainApp = {
    setChannels: function(newChannels) {
        channels = newChannels;
        renderChannels();
    },
    setSiteLock: setSiteLock,
    checkSiteLockStatus: checkSiteLockStatus
};