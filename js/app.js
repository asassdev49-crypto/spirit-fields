(function () {
  window.escapeHtml = function (str) {
    return String(str || '').replace(/[&<>"']/g, (m) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[m]));
  };

  window.getInitials = function (name) {
    return (name || 'ST').trim().split(/\s+/).map((p) => p[0]).join('').toUpperCase().slice(0, 2) || 'ST';
  };

  window.formatHMS = function (sec) {
    const h = String(Math.floor(sec / 3600)).padStart(2, '0');
    const m = String(Math.floor((sec % 3600) / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${h}:${m}:${s}`;
  };

  window.showToast = function (msg) {
    const box = document.getElementById('toast-container');
    if (!box) return;
    const el = document.createElement('div');
    el.className = 'bg-spirit-900 border-l-4 border-gold-400 text-white px-4 py-2.5 rounded-xl shadow-lg text-xs sm:text-sm font-medium';
    el.textContent = msg;
    box.appendChild(el);
    setTimeout(() => el.remove(), 2800);
  };

  window.closeModal = function (id) {
    document.getElementById(id)?.classList.add('hidden');
  };

  window.showMobileSidebar = function (show) {
    const sb = document.getElementById('sidebar');
    const cp = document.getElementById('chat-panel');
    if (!sb || !cp || window.innerWidth >= 768) return;
    sb.classList.toggle('hidden', !show);
    cp.classList.toggle('hidden', show);
    cp.classList.toggle('flex', !show);
  };

  window.selectChannel = function (id) {
    window.SFState.activeChannelId = id;
    window.renderAll();
    window.showMobileSidebar(false);
  };

  window.changeUser = function (name) {
    window.SFState.currentUser = name;
    window.SFState.save(false);
    window.renderAll();
    window.showToast(`Switched to ${name}`);
  };

  window.pushMessage = function (payload) {
    const state = window.SFState;
    state.messages.push({
      id: `m_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      channelId: payload.channelId || state.activeChannelId,
      sender: state.currentUser,
      initials: window.getInitials(state.currentUser),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      ...payload
    });
    state.save(true);
    window.renderAll();
  };

  window.handleSendMessage = function (e) {
    e.preventDefault();
    const input = document.getElementById('message-input');
    const text = (input?.value || '').trim();
    if (!text) return;
    window.pushMessage({ channelId: window.SFState.activeChannelId, type: 'text', text });
    if (input) input.value = '';
  };

  window.openFlyerModal = function () {
    const body = document.getElementById('flyer-modal-body');
    if (body) body.innerHTML = window.renderHardcodedFlyer(false);
    document.getElementById('flyer-modal')?.classList.remove('hidden');
  };

  function getRoomUrl() {
    const url = new URL(window.location.href);
    url.searchParams.set('room', window.SFState.roomCode);
    return url.toString();
  }

  window.openShareModal = function () {
    document.getElementById('room-input').value = window.SFState.roomCode;
    document.getElementById('share-url-input').value = getRoomUrl();
    document.getElementById('share-modal')?.classList.remove('hidden');
  };

  window.switchRoomCode = function () {
    const val = document.getElementById('room-input')?.value || '';
    if (!window.SFState.setRoom(val)) return;
    document.getElementById('share-url-input').value = getRoomUrl();
    window.renderAll();
    window.showToast(`Room switched to ${window.SFState.roomCode}`);
  };

  window.copyShareUrl = function () {
    const input = document.getElementById('share-url-input');
    if (!input) return;
    input.select();
    try { document.execCommand('copy'); } catch (e) {}
    navigator.clipboard?.writeText(input.value).catch(() => {});
    window.showToast('Room invite link copied!');
  };

  window.nativeShare = async function () {
    const url = getRoomUrl();
    if (navigator.share) {
      try {
        await navigator.share({ title: 'SPIRITFIELDS', text: `Join room ${window.SFState.roomCode}:`, url });
        return;
      } catch (e) {}
    }
    window.copyShareUrl();
  };

  window.addEventListener('DOMContentLoaded', () => {
    const state = window.SFState;
    state.load();
    state.initCloudIfConfigured();

    if (state.tabChannel) {
      state.tabChannel.onmessage = (e) => {
        if (e.data?.type === 'SYNC' && e.data.roomCode === state.roomCode && Array.isArray(e.data.messages)) {
          state.messages = e.data.messages;
          window.renderAll();
        }
      };
    }

    if ('serviceWorker' in navigator && window.location.protocol.startsWith('http')) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }

    window.renderAll();
  });
})();
