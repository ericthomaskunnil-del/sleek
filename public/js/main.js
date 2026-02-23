console.log('📱 Sleek Dating App loaded');

// Initialize LiquidEther effect on all pages
document.addEventListener('DOMContentLoaded', () => {
  const bgContainer = document.getElementById('liquid-ether-bg');
  if (bgContainer && !bgContainer.dataset.initialized) {
    bgContainer.dataset.initialized = '1';
    console.log('✨ Initializing LiquidEther effect...');
    if (window.initLiquidEther) {
      window.initLiquidEther(bgContainer, {
        colors: ['#5227FF', '#FF9FFC', '#B19EEF', '#ff5e29', '#ffa89e', '#f0aea3'],
        mouseForce: 20,
        cursorSize: 100,
        isViscous: true,
        viscous: 30,
        iterationsViscous: 32,
        iterationsPoisson: 32,
        resolution: 0.5,
        dt: 0.014,
        isBounce: false,
        autoDemo: true,
        autoSpeed: 0.5,
        autoIntensity: 2.2,
        takeoverDuration: 0.25,
        autoResumeDelay: 3000,
        autoRampDuration: 0.6
      });
    }
  }
});

// Use event delegation for like buttons
document.addEventListener('click', async (e) => {
  const likeBtn = e.target.closest('.like-btn');
  if (!likeBtn) return;
  const card = likeBtn.closest('.match-card');
  const id = card && card.dataset.id;
  if (!id) return;
  likeBtn.disabled = true;
  const originalText = likeBtn.textContent;
  likeBtn.textContent = 'Loading...';
  try {
    const res = await fetch('/api/like', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({ targetId: id })
    });
    if (!res.ok) {
      if (res.status === 401) return window.location.href = '/login';
      throw new Error('Request failed with status ' + res.status);
    }
    const data = await res.json();

    // Check for mutual match and show popup
    if (data.mutualMatch && data.matchedUser) {
      showMatchPopup(data.matchedUser);
    }

    // If on dashboard, remove card on unlike
    if (window.location.pathname === '/dashboard' && !data.liked) {
      card.remove();
      return;
    }
    // If on liked-me page and liked back, change to mutual
    if (window.location.pathname === '/liked-me' && data.liked) {
      likeBtn.textContent = '✨ Matched!';
      likeBtn.classList.add('active');
      likeBtn.disabled = true;
      return;
    }

    likeBtn.textContent = data.liked ? '❤️ Liked' : 'Like';
    likeBtn.classList.toggle('active', data.liked);
    if (likeBtn.animate) {
      likeBtn.animate([
        { transform: 'scale(1)' },
        { transform: 'scale(1.1)' },
        { transform: 'scale(1)' }
      ], { duration: 300 });
    }
  } catch (err) {
    likeBtn.textContent = 'Error!';
    setTimeout(() => {
      likeBtn.textContent = originalText;
      likeBtn.disabled = false;
    }, 1000);
    return;
  }
  likeBtn.disabled = false;
});

// small carousel auto-scroll
document.addEventListener('DOMContentLoaded', () => {
  const carousel = document.getElementById('carousel');
  if (carousel) {
    let i = 0;
    const cards = carousel.querySelectorAll('.match-card');
    if (cards.length > 0) {
      setInterval(() => {
        cards.forEach(c => c.style.opacity = '0.35');
        cards[i % cards.length].style.opacity = '1';
        i++;
      }, 3000);
    }
  }
});

// handle pass buttons (remove card from DOM)
document.addEventListener('click', (e) => {
  if (e.target && e.target.matches('.btn.ghost')) {
    const card = e.target.closest('.match-card');
    if (card) card.remove();
  }
});

// simple success message on profile save
document.addEventListener('DOMContentLoaded', () => {
  const params = new URLSearchParams(window.location.search);
  if (params.get('saved') === '1') {
    const msg = document.createElement('div');
    msg.style.cssText = 'padding:10px;background:#1a4d2e;color:#fff;border-radius:8px;margin-bottom:12px;text-align:center;';
    msg.textContent = 'Profile saved successfully!';
    const profileEdit = document.querySelector('.profile-edit');
    if (profileEdit) profileEdit.insertBefore(msg, profileEdit.firstChild);
    window.history.replaceState({}, document.title, '/profile');
  }
});

// ===================== NOTIFICATIONS =====================
function showMatchPopup(matchedUser) {
  const popup = document.getElementById('match-popup');
  const text = document.getElementById('match-popup-text');
  const chatLink = document.getElementById('match-popup-chat');
  if (popup && text) {
    text.textContent = 'You and ' + matchedUser.name + ' like each other!';
    if (chatLink) chatLink.href = '/chat/' + matchedUser.id;
    popup.style.display = 'flex';
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const bell = document.getElementById('notif-bell');
  const dropdown = document.getElementById('notif-dropdown');
  const badge = document.getElementById('notif-badge');
  const list = document.getElementById('notif-list');

  if (!bell) return; // Not logged in

  // Toggle dropdown
  bell.addEventListener('click', (e) => {
    e.stopPropagation();
    const isOpen = dropdown.style.display !== 'none';
    dropdown.style.display = isOpen ? 'none' : 'block';
    if (!isOpen) fetchNotifications();
  });

  document.addEventListener('click', () => {
    if (dropdown) dropdown.style.display = 'none';
  });
  if (dropdown) {
    dropdown.addEventListener('click', (e) => e.stopPropagation());
  }

  async function fetchNotifications() {
    try {
      const res = await fetch('/api/notifications', { credentials: 'same-origin' });
      if (!res.ok) return;
      const data = await res.json();

      // Update badge
      if (badge) {
        if (data.count > 0) {
          badge.textContent = data.count;
          badge.style.display = 'flex';
        } else {
          badge.style.display = 'none';
        }
      }

      // Update list
      if (list && data.notifications) {
        if (data.notifications.length === 0) {
          list.innerHTML = '<p class="muted" style="padding:10px;">No notifications yet</p>';
        } else {
          list.innerHTML = data.notifications.map(n => {
            const avatarUrl = 'https://api.dicebear.com/6.x/avataaars/svg?seed=' + n.id;
            const mutualLabel = n.mutual ? '<span class="notif-mutual">✨ Mutual Match!</span>' : '❤️ liked you';
            return '<a href="/liked-me" class="notif-item">' +
              '<img src="' + avatarUrl + '" alt="avatar" />' +
              '<div><strong>' + escapeHtml(n.name || 'Someone') + '</strong><br>' + mutualLabel + '</div>' +
              '</a>';
          }).join('');
        }
      }
    } catch (err) {
      console.error('Notification fetch error:', err);
    }
  }

  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  // Poll notifications every 30 seconds
  fetchNotifications();
  setInterval(fetchNotifications, 30000);
});
