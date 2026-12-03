(function () {
  let timerId = null;
  let seconds = 0;

  function buildMeetingUrl() {
    const host = (window.SF_CONFIG.meetingHost || 'https://meet.jit.si').replace(/\/+$/, '');
    const roomSlug = encodeURIComponent(`SPIRITFIELDS-${window.SFState.roomCode}`);
    const userName = encodeURIComponent(window.SFState.currentUser || 'Staff');
    return `${host}/${roomSlug}#userInfo.displayName="${userName}"`;
  }

  window.openMeetingModal = function () {
    const modal = document.getElementById('meeting-modal');
    const stage = document.getElementById('meeting-stage');
    const extLink = document.getElementById('meeting-external-link');
    const url = buildMeetingUrl();

    if (extLink) extLink.href = url;
    if (stage) {
      stage.innerHTML = `
        <iframe
          src="${url}"
          allow="camera; microphone; fullscreen; display-capture; autoplay"
          class="w-full h-full border-0"
        ></iframe>
      `;
    }

    modal?.classList.remove('hidden');
    window.renderAll();

    clearInterval(timerId);
    seconds = 0;
    timerId = setInterval(() => {
      seconds++;
      const el = document.getElementById('meeting-timer');
      if (el) el.textContent = window.formatHMS(seconds);
    }, 1000);
  };

  window.closeMeetingModal = function () {
    clearInterval(timerId);
    const stage = document.getElementById('meeting-stage');
    if (stage) stage.innerHTML = '';
    document.getElementById('meeting-modal')?.classList.add('hidden');
  };

  window.postMeetingInviteCard = function () {
    window.pushMessage({
      channelId: window.SFState.activeChannelId,
      type: 'meeting',
      meetingTitle: `Live Staff Meeting (${window.SFState.roomCode})`,
      meetingTime: 'LIVE NOW'
    });
    window.showToast('Meeting call card posted to chat!');
  };

  window.handleMeetingSideSend = function (e) {
    e.preventDefault();
    const input = document.getElementById('meeting-side-input');
    const text = (input?.value || '').trim();
    if (!text) return;
    window.pushMessage({ channelId: 'general', type: 'text', text });
    if (input) input.value = '';
  };
})();
