/* ==========================================================================
   Khaled & Leen Wedding Invitation — Interactive Logic
   ========================================================================== */

(() => {
  'use strict';

  // Target wedding date/time (23 December 2026, 7:00 PM Cairo / matching original 19:00 UTC)
  const WEDDING_TARGET_ISO = '2026-12-23T19:00:00Z';
  // Optional: set to 'assets/music.mp3' if you add your own MP3 song in the assets folder
  const CUSTOM_MUSIC_URL = '';

  // DOM Elements
  const overlay = document.getElementById('envelope-overlay');
  const audioBtn = document.getElementById('audio-toggle');
  const iconOn = document.getElementById('icon-sound-on');
  const iconOff = document.getElementById('icon-sound-off');
  const bgMusic = document.getElementById('bg-music');

  const elDays = document.getElementById('cd-days');
  const elHours = document.getElementById('cd-hours');
  const elMinutes = document.getElementById('cd-minutes');
  const elSeconds = document.getElementById('cd-seconds');

  // Lock scroll until envelope is opened
  document.body.classList.add('locked');

  /* ------------------------------------------------------------------------
     1. Gentle Romantic Background Audio (Custom MP3 or Soft Web Audio Harp)
  ------------------------------------------------------------------------- */
  let isMuted = false;
  let audioStarted = false;
  let useMp3 = false;
  let audioCtx = null;
  let masterGain = null;
  let melodyTimer = null;

  // Soft romantic arpeggio notes in D major / G major (Hz)
  const ROMANTIC_NOTES = [
    293.66, 369.99, 440.0, 587.33, 440.0, 369.99,
    246.94, 369.99, 493.88, 587.33, 493.88, 369.99,
    196.0, 293.66, 392.0, 493.88, 392.0, 293.66,
    220.0, 329.63, 440.0, 554.37, 440.0, 329.63,
  ];
  let noteIdx = 0;

  function playSoftHarpNote(freq) {
    if (!audioCtx || !masterGain || isMuted) return;
    const now = audioCtx.currentTime;

    const osc = audioCtx.createOscillator();
    const osc2 = audioCtx.createOscillator();
    const noteGain = audioCtx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2, now);

    const osc2Gain = audioCtx.createGain();
    osc2Gain.gain.setValueAtTime(0.08, now);

    noteGain.gain.setValueAtTime(0.0001, now);
    noteGain.gain.exponentialRampToValueAtTime(0.14, now + 0.08);
    noteGain.gain.exponentialRampToValueAtTime(0.0001, now + 2.4);

    osc.connect(noteGain);
    osc2.connect(osc2Gain);
    osc2Gain.connect(noteGain);
    noteGain.connect(masterGain);

    osc.start(now);
    osc2.start(now);
    osc.stop(now + 2.5);
    osc2.stop(now + 2.5);
  }

  function startSynthMelody() {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;

    audioCtx = new AudioContextClass();
    masterGain = audioCtx.createGain();
    masterGain.gain.value = isMuted ? 0 : 0.45;
    masterGain.connect(audioCtx.destination);

    playSoftHarpNote(ROMANTIC_NOTES[noteIdx++ % ROMANTIC_NOTES.length]);
    melodyTimer = window.setInterval(() => {
      if (!isMuted && audioCtx && audioCtx.state === 'running') {
        playSoftHarpNote(ROMANTIC_NOTES[noteIdx++ % ROMANTIC_NOTES.length]);
      }
    }, 850);
  }

  function startAudio() {
    if (audioStarted) return;
    audioStarted = true;

    if (CUSTOM_MUSIC_URL && bgMusic) {
      bgMusic.src = CUSTOM_MUSIC_URL;
      bgMusic.volume = 0.45;
      const playPromise = bgMusic.play();
      if (playPromise !== undefined) {
        playPromise
          .then(() => {
            useMp3 = true;
          })
          .catch(() => {
            useMp3 = false;
            startSynthMelody();
          });
      }
    } else {
      startSynthMelody();
    }
  }

  function updateAudioIcons() {
    iconOn.classList.toggle('hidden', isMuted);
    iconOff.classList.toggle('hidden', !isMuted);
    audioBtn.classList.toggle('is-muted', isMuted);
    audioBtn.setAttribute('aria-label', isMuted ? 'تشغيل الصوت' : 'كتم الصوت');
  }

  audioBtn.addEventListener('click', () => {
    if (!audioStarted) {
      isMuted = false;
      startAudio();
      updateAudioIcons();
      return;
    }

    isMuted = !isMuted;
    if (useMp3 && bgMusic) {
      bgMusic.muted = isMuted;
    } else if (audioCtx && masterGain) {
      if (!isMuted && audioCtx.state === 'suspended') {
        audioCtx.resume();
      }
      masterGain.gain.setTargetAtTime(isMuted ? 0 : 0.45, audioCtx.currentTime, 0.08);
    }
    updateAudioIcons();
  });

  /* ------------------------------------------------------------------------
     2. Envelope Open Interaction
  ------------------------------------------------------------------------- */
  function openInvitation() {
    if (overlay.classList.contains('opening')) return;
    overlay.classList.add('opening');
    document.body.classList.remove('locked');
    startAudio();

    window.setTimeout(() => {
      overlay.style.display = 'none';
    }, 1050);
  }

  overlay.addEventListener('click', openInvitation);
  overlay.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openInvitation();
    }
  });

  /* ------------------------------------------------------------------------
     3. Live Countdown Timer
  ------------------------------------------------------------------------- */
  const targetTime = new Date(WEDDING_TARGET_ISO).getTime();

  function pad(num) {
    return String(num).padStart(2, '0');
  }

  function updateCountdown() {
    const now = Date.now();
    const diff = Math.max(0, targetTime - now);

    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
    const minutes = Math.floor((diff / (1000 * 60)) % 60);
    const seconds = Math.floor((diff / 1000) % 60);

    elDays.textContent = String(days);
    elHours.textContent = pad(hours);
    elMinutes.textContent = pad(minutes);
    elSeconds.textContent = pad(seconds);
  }

  updateCountdown();
  window.setInterval(updateCountdown, 1000);

  /* ------------------------------------------------------------------------
     4. Scroll-Reveal Observer
  ------------------------------------------------------------------------- */
  const revealEls = document.querySelectorAll('.reveal');

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.14, rootMargin: '0px 0px -40px 0px' }
    );

    revealEls.forEach((el) => observer.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  }
})();
