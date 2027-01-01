// Firebase Cloud Sync (Opsional, dimuat hanya jika konfigurasi tersedia)
import { appState } from './state.js';
import { showToast } from './ui.js';

export const firebaseSync = {
  enabled: false,
  db: null,
  appId: 'simat-lampung-modular',

  async init(customConfig) {
    const savedCfg = customConfig || (() => {
      try { return JSON.parse(localStorage.getItem('simat_fb_config') || 'null'); } catch { return null; }
    })();
    if (!savedCfg || !savedCfg.apiKey) return false;

    try {
      const [{ initializeApp }, { getAuth, signInAnonymously }, { getFirestore, doc, setDoc, onSnapshot, collection }] = await Promise.all([
        import('https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js'),
        import('https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js'),
        import('https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js')
      ]);

      const app = initializeApp(savedCfg);
      this.db = getFirestore(app);
      const auth = getAuth(app);
      await signInAnonymously(auth);
      this.enabled = true;
      this._doc = doc;
      this._setDoc = setDoc;

      if (customConfig) {
        localStorage.setItem('simat_fb_config', JSON.stringify(customConfig));
      }

      const colRef = collection(this.db, 'artifacts', this.appId, 'public', 'data', 'simat_state');
      onSnapshot(colRef, (snap) => {
        snap.forEach((d) => {
          const val = d.data();
          if (!val?.payload) return;
          try {
            const parsed = JSON.parse(val.payload);
            if (d.id in appState) appState[d.id] = parsed;
          } catch {}
        });
      });

      showToast('Terhubung ke Firebase Cloud (Real-time Online)!', 'success');
      return true;
    } catch (err) {
      console.warn('Firebase gagal:', err);
      showToast('Gagal terhubung ke Firebase. Mode lokal tetap aktif.', 'error');
      return false;
    }
  },

  async pushState(key, data) {
    if (!this.enabled || !this.db || !this._doc || !this._setDoc) return;
    try {
      const ref = this._doc(this.db, 'artifacts', this.appId, 'public', 'data', 'simat_state', key);
      await this._setDoc(ref, { payload: JSON.stringify(data), updatedAt: new Date().toISOString() }, { merge: true });
    } catch (err) {
      console.warn('Cloud push gagal:', err);
    }
  }
};

window.firebaseSync = firebaseSync;
