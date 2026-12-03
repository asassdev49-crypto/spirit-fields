(function () {
  const cfg = window.SF_CONFIG;
  let firestoreDb = null;
  let firestoreSdk = null;
  let unsubSnapshot = null;
  let applyingRemote = false;

  function cleanRoom(code) {
    return (code || '').toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 24);
  }

  function detectRoomCode() {
    try {
      const p = new URLSearchParams(window.location.search);
      return cleanRoom(p.get('room')) || cleanRoom(localStorage.getItem('sf_room')) || cfg.defaultRoomCode;
    } catch (e) {
      return cfg.defaultRoomCode;
    }
  }

  window.SFState = {
    roomCode: detectRoomCode(),
    currentUser: cfg.defaultUser,
    activeChannelId: 'general',
    messages: [],
    tabChannel: 'BroadcastChannel' in window ? new BroadcastChannel('sf_room_sync') : null,

    storageKey() {
      return `sf_messages_${this.roomCode}`;
    },

    load() {
      try {
        const savedUser = localStorage.getItem('sf_user');
        if (savedUser) this.currentUser = savedUser;

        const raw = localStorage.getItem(this.storageKey());
        const parsed = raw ? JSON.parse(raw) : null;
        this.messages = Array.isArray(parsed) && parsed.length ? parsed : [...cfg.seedMessages];
      } catch (e) {
        this.messages = [...cfg.seedMessages];
      }
    },

    save(broadcast = true) {
      this.messages = this.messages.slice(-150);
      try {
        localStorage.setItem('sf_room', this.roomCode);
        localStorage.setItem('sf_user', this.currentUser);
        localStorage.setItem(this.storageKey(), JSON.stringify(this.messages));
      } catch (e) {}

      if (broadcast && this.tabChannel) {
        this.tabChannel.postMessage({
          type: 'SYNC',
          roomCode: this.roomCode,
          messages: this.messages
        });
      }

      if (broadcast && !applyingRemote && firestoreDb && firestoreSdk) {
        const ref = firestoreSdk.doc(firestoreDb, 'spiritfields_rooms', this.roomCode);
        firestoreSdk.setDoc(ref, { messages: this.messages, updatedAt: Date.now() }, { merge: true }).catch(() => {});
      }
    },

    setRoom(newCode) {
      const valid = cleanRoom(newCode);
      if (!valid) return false;
      this.roomCode = valid;
      try {
        localStorage.setItem('sf_room', valid);
        const url = new URL(window.location.href);
        url.searchParams.set('room', valid);
        window.history.replaceState({}, '', url.toString());
      } catch (e) {}
      this.load();
      this.subscribeCloud();
      return true;
    },

    async initCloudIfConfigured() {
      const fb = cfg.firebase;
      if (!fb || !fb.enabled || !fb.config?.projectId || !fb.config?.apiKey) return;
      try {
        const [appM, authM, fsM] = await Promise.all([
          import('https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js'),
          import('https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js'),
          import('https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js')
        ]);
        const app = appM.initializeApp(fb.config);
        await authM.signInAnonymously(authM.getAuth(app));
        firestoreDb = fsM.getFirestore(app);
        firestoreSdk = fsM;
        const label = document.getElementById('sync-mode-label');
        if (label) label.textContent = 'Live Cloud';
        this.subscribeCloud();
      } catch (e) {}
    },

    subscribeCloud() {
      if (typeof unsubSnapshot === 'function') {
        unsubSnapshot();
        unsubSnapshot = null;
      }
      if (!firestoreDb || !firestoreSdk) return;

      const ref = firestoreSdk.doc(firestoreDb, 'spiritfields_rooms', this.roomCode);
      unsubSnapshot = firestoreSdk.onSnapshot(ref, (snap) => {
        if (snap.exists() && Array.isArray(snap.data().messages)) {
          applyingRemote = true;
          this.messages = snap.data().messages;
          this.save(false);
          window.renderAll();
          applyingRemote = false;
        } else {
          this.save(true);
        }
      });
    }
  };
})();
