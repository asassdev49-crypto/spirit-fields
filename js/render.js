(function () {
  window.renderHardcodedFlyer = function (compact = false) {
    const f = window.SF_CONFIG.hardcodedFlyer || {};
    if (compact) {
      return `
        <div onclick="openFlyerModal()" class="cursor-pointer rounded-2xl bg-gradient-to-r from-spirit-900 to-spirit-800 text-white p-3 border border-gold-400/40 shadow-sm hover:brightness-105 transition">
          <div class="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-gold-300 mb-1">
            <span>${window.escapeHtml(f.badge || 'EVENT FLYER')}</span>
            <span>Tap to View</span>
          </div>
          <div class="font-serif font-bold text-sm truncate">${window.escapeHtml(f.title || '')}</div>
          <div class="text-[11px] text-emerald-200 truncate mt-0.5">${window.escapeHtml(f.datetime || '')}</div>
        </div>
      `;
    }

    return `
      <div class="rounded-3xl bg-gradient-to-br from-spirit-950 via-spirit-900 to-spirit-800 text-white p-6 space-y-4 border border-gold-400/50 shadow-2xl">
        <div class="flex items-center justify-between border-b border-white/15 pb-3">
          <span class="text-[11px] font-bold uppercase tracking-[0.18em] text-gold-300">${window.escapeHtml(f.badge || 'FLYER')}</span>
          <i class="fa-solid fa-dove text-gold-300"></i>
        </div>
        <div class="text-center py-3 space-y-2">
          <h3 class="font-serif text-2xl font-bold leading-snug">${window.escapeHtml(f.title || '')}</h3>
          <p class="text-xs italic text-emerald-100 bg-black/25 px-3 py-1.5 rounded-xl inline-block">${window.escapeHtml(f.verse || '')}</p>
        </div>
        <div class="bg-black/30 rounded-2xl p-3.5 text-xs space-y-1.5 border border-white/10">
          <div class="flex items-center gap-2 text-gold-300 font-semibold">
            <i class="fa-regular fa-calendar"></i>
            <span>${window.escapeHtml(f.datetime || '')}</span>
          </div>
          <div class="flex items-center gap-2 text-emerald-100">
            <i class="fa-solid fa-location-dot"></i>
            <span>${window.escapeHtml(f.venue || '')}</span>
          </div>
        </div>
      </div>
    `;
  };

  window.renderAll = function () {
    const state = window.SFState;
    const cfg = window.SF_CONFIG;

    // Room labels
    const roomIds = ['sidebar-room-code', 'banner-room-code', 'meeting-room-label'];
    roomIds.forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.textContent = state.roomCode;
    });

    // User badge
    const userSel = document.getElementById('user-select');
    const avatarEl = document.getElementById('user-avatar');
    if (userSel) userSel.value = state.currentUser;
    if (avatarEl) avatarEl.textContent = window.getInitials(state.currentUser);

    // Sidebar flyer
    const flyerSlot = document.getElementById('sidebar-flyer-slot');
    if (flyerSlot) flyerSlot.innerHTML = window.renderHardcodedFlyer(true);

    // Channels
    const chList = document.getElementById('channel-list');
    if (chList) {
      chList.innerHTML = cfg.channels.map((ch) => {
        const msgs = state.messages.filter((m) => m.channelId === ch.id);
        const last = msgs[msgs.length - 1];
        const preview = last
          ? last.type === 'meeting'
            ? `Meeting: ${last.meetingTitle || 'Live Call'}`
            : `${last.sender}: ${last.text}`
          : ch.desc;
        const active = ch.id === state.activeChannelId;

        return `
          <div onclick="selectChannel('${ch.id}')" class="px-4 py-3.5 flex items-center gap-3 cursor-pointer transition ${active ? 'bg-spirit-100/80 border-l-4 border-spirit-800' : 'hover:bg-slate-50'}">
            <div class="w-11 h-11 rounded-2xl ${active ? 'bg-spirit-800 text-gold-300' : 'bg-slate-100 text-spirit-800'} flex items-center justify-center text-base shrink-0">
              <i class="fa-solid ${ch.icon}"></i>
            </div>
            <div class="min-w-0 flex-1">
              <div class="flex items-center justify-between gap-2">
                <h3 class="font-bold text-sm text-slate-900 truncate">${window.escapeHtml(ch.name)}</h3>
                <span class="text-[10px] text-slate-400 shrink-0">${window.escapeHtml(last?.time || '')}</span>
              </div>
              <p class="text-xs text-slate-500 truncate mt-0.5">${window.escapeHtml(preview)}</p>
            </div>
          </div>
        `;
      }).join('');
    }

    // Header
    const activeCh = cfg.channels.find((c) => c.id === state.activeChannelId) || cfg.channels[0];
    document.getElementById('header-title').textContent = activeCh.name;
    document.getElementById('header-desc').textContent = `${activeCh.desc} • Room ${state.roomCode}`;
    document.getElementById('header-icon').innerHTML = `<i class="fa-solid ${activeCh.icon}"></i>`;

    // Messages Feed
    const feed = document.getElementById('messages-feed');
    const items = state.messages.filter((m) => m.channelId === state.activeChannelId);

    if (!items.length) {
      feed.innerHTML = `
        <div class="h-full flex flex-col items-center justify-center text-center text-slate-500 p-6">
          <p class="font-semibold text-slate-700">No messages in this channel yet</p>
          <p class="text-xs mt-1">Type below to chat or tap "Join Meeting" to start the live call.</p>
        </div>
      `;
    } else {
      feed.innerHTML = items.map((m) => {
        const isMe = m.sender === state.currentUser;
        const align = isMe ? 'ml-auto items-end' : 'mr-auto items-start';
        const bubble = isMe
          ? 'bg-[#dcf8c6] border-emerald-200 text-slate-900 rounded-tr-sm'
          : 'bg-white border-slate-200 text-slate-800 rounded-tl-sm';

        const content = m.type === 'meeting'
          ? `
            <div class="bg-spirit-900 text-white rounded-xl p-3.5 space-y-2 border border-gold-400/40">
              <div class="flex items-center justify-between text-[10px] font-bold uppercase">
                <span class="px-2 py-0.5 rounded-full bg-gold-400 text-spirit-950">Live Call Invite</span>
                <span class="text-emerald-200">${window.escapeHtml(m.meetingTime || 'NOW')}</span>
              </div>
              <div class="font-bold text-sm">${window.escapeHtml(m.meetingTitle || 'Staff Live Meeting')}</div>
              <button type="button" onclick="openMeetingModal()" class="w-full py-2 rounded-lg bg-gold-400 hover:bg-gold-300 text-spirit-950 font-bold text-xs transition flex items-center justify-center gap-1.5">
                <i class="fa-solid fa-video"></i> Join Call
              </button>
            </div>
          `
          : `<p class="text-sm leading-relaxed whitespace-pre-line">${window.escapeHtml(m.text || '')}</p>`;

        return `
          <div class="flex flex-col max-w-[88%] sm:max-w-[70%] ${align}">
            ${!isMe ? `
              <div class="flex items-center gap-1.5 mb-1 ml-1">
                <span class="w-5 h-5 rounded-full bg-spirit-800 text-white text-[10px] font-bold flex items-center justify-center">${window.escapeHtml(m.initials || 'ST')}</span>
                <span class="text-xs font-bold text-spirit-900">${window.escapeHtml(m.sender || 'Staff')}</span>
              </div>
            ` : ''}
            <div class="rounded-2xl ${bubble} border p-3.5 shadow-2xs w-full">
              ${content}
              <div class="text-[10px] text-slate-500 text-right mt-1">${window.escapeHtml(m.time || '')}</div>
            </div>
          </div>
        `;
      }).join('');
      feed.scrollTop = feed.scrollHeight;
    }

    // Meeting Side Chat
    const sideChat = document.getElementById('meeting-side-chat');
    if (sideChat) {
      sideChat.innerHTML = state.messages.slice(-25).map((m) => `
        <div class="bg-white/10 rounded-xl p-2.5">
          <span class="font-bold text-gold-300">${window.escapeHtml(m.sender)}:</span>
          <p class="text-slate-100 mt-0.5">${window.escapeHtml(m.type === 'meeting' ? (m.meetingTitle || 'Meeting Invite') : m.text)}</p>
        </div>
      `).join('');
      sideChat.scrollTop = sideChat.scrollHeight;
    }
  };
})();
