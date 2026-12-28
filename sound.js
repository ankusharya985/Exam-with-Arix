/* Exam with Arix — original UI sound system (Web Audio; no external assets) */
(() => {
  const KEY = "arix_sound_enabled";
  let enabled = localStorage.getItem(KEY) === "1";
  let ctx = null;
  let unlocked = false;
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;

  function audio() {
    if (!AudioContextClass) return null;
    if (!ctx) ctx = new AudioContextClass();
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    unlocked = true;
    return ctx;
  }

  function tone(freq, start, duration, type = "sine", volume = 0.045, endFreq = null) {
    const ac = audio();
    if (!ac || !enabled) return;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ac.currentTime + start);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, ac.currentTime + start + duration);
    gain.gain.setValueAtTime(0.0001, ac.currentTime + start);
    gain.gain.exponentialRampToValueAtTime(volume, ac.currentTime + start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + start + duration);
    osc.connect(gain); gain.connect(ac.destination);
    osc.start(ac.currentTime + start);
    osc.stop(ac.currentTime + start + duration + 0.025);
  }

  const sounds = {
    page: () => { tone(523.25,0,.12,"sine",.035); tone(659.25,.10,.16,"sine",.03); tone(783.99,.21,.22,"sine",.025); },
    click: () => { tone(740,0,.055,"sine",.022); },
    select: () => { tone(587.33,0,.075,"sine",.025); tone(783.99,.065,.10,"sine",.022); },
    start: () => { tone(392,0,.12,"triangle",.04); tone(523.25,.11,.12,"triangle",.04); tone(659.25,.22,.20,"triangle",.035); },
    success: () => { tone(523.25,0,.13,"sine",.04); tone(659.25,.12,.13,"sine",.04); tone(783.99,.24,.25,"sine",.04); },
    warning: () => { tone(880,0,.10,"square",.018); tone(880,.18,.10,"square",.018); },
    error: () => { tone(330,0,.14,"triangle",.035,220); },
    submit: () => { tone(440,0,.13,"sine",.035); tone(554.37,.13,.13,"sine",.035); tone(659.25,.26,.28,"sine",.04); }
  };

  function play(name) {
    if (enabled && sounds[name]) sounds[name]();
  }

  const toggle = document.createElement("button");
  toggle.type = "button";
  toggle.id = "arixSoundToggle";
  toggle.setAttribute("aria-pressed", String(enabled));
  toggle.setAttribute("aria-label", "Toggle website sounds");
  toggle.textContent = enabled ? "🔊 Sound on" : "🔇 Enable sound";
  Object.assign(toggle.style, {
    position:"fixed", right:"14px", bottom:"14px", zIndex:"99999",
    border:"1px solid #d8dfeb", borderRadius:"999px", padding:"11px 15px",
    background:"#17243b", color:"#fff", font:"600 12px system-ui,sans-serif",
    boxShadow:"0 5px 22px rgba(20,35,60,.2)", cursor:"pointer"
  });
  document.addEventListener("DOMContentLoaded", () => document.body.appendChild(toggle));

  function updateToggle() {
    toggle.textContent = enabled ? "🔊 Sound on" : "🔇 Enable sound";
    toggle.setAttribute("aria-pressed", String(enabled));
  }

  toggle.addEventListener("click", () => {
    enabled = !enabled;
    localStorage.setItem(KEY, enabled ? "1" : "0");
    if (enabled) { audio(); sounds.page(); }
    updateToggle();
  });

  document.addEventListener("click", event => {
    const target = event.target.closest("button, a, [role='button'], .option");
    if (!target || target === toggle || target.disabled) return;
    if (!enabled) return;
    if (["submitTest","publish","createTest","addQuestion","secureAnswers","completeScience70"].includes(target.id)) play("submit");
    else if (target.id === "backHome" || target.classList.contains("start")) play("start");
    else if (target.classList.contains("option")) play("select");
    else play("click");
  }, true);

  document.addEventListener("change", event => {
    if (!enabled) return;
    if (event.target.matches("input[type='radio'], input[type='checkbox'], select")) play("select");
  }, true);

  document.addEventListener("submit", () => play("submit"), true);

  // A page-arrival chime plays on later visits only after the user has enabled sound.
  if (enabled) {
    const attemptPageSound = () => {
      if (!unlocked) { audio(); sounds.page(); }
      window.removeEventListener("pointerdown", attemptPageSound);
      window.removeEventListener("keydown", attemptPageSound);
    };
    window.addEventListener("pointerdown", attemptPageSound, { once:true });
    window.addEventListener("keydown", attemptPageSound, { once:true });
  }

  window.ArixSounds = { play, enable: () => { enabled=true; localStorage.setItem(KEY,"1"); audio(); updateToggle(); sounds.page(); } };
})();