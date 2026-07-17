const installBtn = document.getElementById('installBtn');
const shortcutList = document.getElementById('shortcutList');
const appTitle = document.getElementById('appTitle');

let deferredPrompt = null;
let shortcutItems = [];

if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('sw.js')
            .then((reg) => console.log('Service Worker đã đăng ký thành công.', reg))
            .catch((err) => console.error('Lỗi đăng ký Service Worker:', err));
    });
}

window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferredPrompt = event;
});

installBtn.addEventListener('click', async () => {
    if (deferredPrompt) {
        deferredPrompt.prompt();
        await deferredPrompt.userChoice;
        deferredPrompt = null;
        return;
    }

    if (/iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream) {
        alert("Để tạo shortcut trên iPhone/iPad:\n1. Nhấn vào biểu tượng Chia sẻ (Share) ở Safari.\n2. Chọn 'Thêm vào MH chính' (Add to Home Screen).");
        return;
    }

    const targetShortcut = shortcutItems[0];
    if (targetShortcut?.url) {
        createUrlShortcut(targetShortcut.url, targetShortcut.name || 'Shortcut');
    } else {
        alert('Không có dữ liệu shortcut để tải.');
    }
});

async function loadShortcuts() {
    try {
        const response = await fetch('shortcut.json', { cache: 'no-store' });
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }

        const data = await response.json();
        const items = Array.isArray(data.shortcuts) && data.shortcuts.length > 0
            ? data.shortcuts
            : [{ name: data.short_name || data.name || 'Shortcut', description: 'Shortcut từ JSON', url: data.start_url || '' }];

        shortcutItems = items.filter((item) => item.url);
        renderShortcuts(shortcutItems);

        if (data.name) {
            appTitle.textContent = data.name;
            document.title = data.name;
        }
    } catch (error) {
        console.error('Không thể tải shortcut.json:', error);
        shortcutItems = [];
        renderShortcuts([]);
    }
}

function renderShortcuts(items) {
    shortcutList.innerHTML = '';

    if (!items.length) {
        shortcutList.innerHTML = '<p class="empty">Chưa có shortcut nào.</p>';
        return;
    }

    items.forEach((shortcut) => {
        const card = document.createElement('article');
        card.className = 'shortcut-card';

        const title = shortcut.name || 'Shortcut';
        const description = shortcut.description || shortcut.url || '';

        card.innerHTML = `
            <div>
                <h2>${escapeHtml(title)}</h2>
                <p>${escapeHtml(description)}</p>
            </div>
            <button class="card-btn" type="button">Mở</button>
        `;

        card.querySelector('.card-btn').addEventListener('click', () => {
            if (shortcut.url) {
                window.open(shortcut.url, '_blank', 'noopener,noreferrer');
            }
        });

        shortcutList.appendChild(card);
    });
}

function createUrlShortcut(targetUrl, shortcutName) {
    const content = `[InternetShortcut]\nURL=${targetUrl}\n`;
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');

    link.href = url;
    link.download = `${shortcutName || 'Shortcut'}.url`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}

function escapeHtml(value) {
    return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

loadShortcuts();