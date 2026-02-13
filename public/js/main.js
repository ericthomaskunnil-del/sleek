console.log('📱 Sleek Dating App loaded');

// Initialize Plasma effect on all pages
document.addEventListener('DOMContentLoaded', () => {
  const plasmaContainer = document.getElementById('plasma');
  if (plasmaContainer && !plasmaContainer.dataset.initialized) {
    plasmaContainer.dataset.initialized = '1';
    console.log('✨ Initializing Plasma effect...');
    new Plasma('#plasma', {
      color: '#ff5c93',
      speed: 0.6,
      direction: 'forward',
      scale: 1.1,
      opacity: 0.8,
      mouseInteractive: true
    });
  }
});

// Use event delegation for like buttons (works even if buttons exist at page load)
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
    // If on dashboard, remove card on unlike
    if (window.location.pathname === '/dashboard' && !data.liked) {
      card.remove();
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

// simple success message on profile save (query param detection)
document.addEventListener('DOMContentLoaded', () => {
  const params = new URLSearchParams(window.location.search);
  if (params.get('saved') === '1') {
    const msg = document.createElement('div');
    msg.style.cssText = 'padding:10px;background:#1a4d2e;color:#fff;border-radius:8px;margin-bottom:12px;text-align:center;';
    msg.textContent = 'Profile saved successfully!';
    const profileEdit = document.querySelector('.profile-edit');
    if (profileEdit) profileEdit.insertBefore(msg, profileEdit.firstChild);
    // remove success param from URL
    window.history.replaceState({}, document.title, '/profile');
  }
});
