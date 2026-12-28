/* Exam with Arix — playful original meme-style sound effects (Web Audio) */
(() => {
  const KEY="arix_sound_enabled";
  let enabled=localStorage.getItem(KEY)==="1",ctx=null;
  const AC=window.AudioContext||window.webkitAudioContext;
  function audio(){if(!AC)return null;if(!ctx)ctx=new AC();if(ctx.state==="suspended")ctx.resume().catch(()=>{});return ctx;}
  function note(freq,delay,duration,wave="sine",vol=.035,end=null){
    if(!enabled)return;const ac=audio();if(!ac)return;
    const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+delay;
    o.type=wave;o.frequency.setValueAtTime(freq,t);if(end)o.frequency.exponentialRampToValueAtTime(end,t+duration);
    g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+duration);
    o.connect(g);g.connect(ac.destination);o.start(t);o.stop(t+duration+.02);
  }
  const sounds={
    page:()=>{note(420,0,.11,"triangle",.035,760);note(920,.13,.18,"sine",.025,520);},
    click:()=>{note(620,0,.055,"square",.018,840);},
    select:()=>{note(510,0,.07,"sine",.025);note(760,.06,.09,"triangle",.022);},
    start:()=>{note(220,0,.12,"sawtooth",.025,440);note(440,.12,.13,"square",.025,880);note(880,.25,.19,"triangle",.03,660);},
    success:()=>{note(520,0,.14,"triangle",.035);note(660,.13,.14,"triangle",.035);note(880,.26,.22,"triangle",.04);note(1040,.45,.23,"sine",.03);},
    warning:()=>{note(980,0,.08,"square",.018);note(720,.14,.08,"square",.018);note(980,.28,.08,"square",.018);},
    error:()=>{note(480,0,.32,"sawtooth",.025,115);note(180,.3,.2,"triangle",.025,95);},
    submit:()=>{note(350,0,.12,"triangle",.03,520);note(520,.13,.12,"triangle",.03,780);note(780,.26,.28,"sine",.035,1040);}
  };
  function play(name){if(enabled&&(sounds[name]))sounds[name]();}
  const toggle=document.createElement("button");toggle.type="button";toggle.id="arixSoundToggle";
  Object.assign(toggle.style,{position:"fixed",right:"14px",bottom:"14px",zIndex:"99999",border:"1px solid #d8dfeb",borderRadius:"999px",padding:"11px 15px",background:"#17243b",color:"#fff",font:"700 12px system-ui,sans-serif",boxShadow:"0 5px 22px rgba(20,35,60,.2)",cursor:"pointer"});
  function update(){toggle.textContent=enabled?"😂 Meme sounds ON":"🔇 Turn meme sounds ON";toggle.setAttribute("aria-pressed",String(enabled));}
  update();document.addEventListener("DOMContentLoaded",()=>document.body.appendChild(toggle));
  toggle.addEventListener("click",()=>{enabled=!enabled;localStorage.setItem(KEY,enabled?"1":"0");if(enabled){audio();sounds.page();}update();});
  document.addEventListener("click",e=>{
    const t=e.target.closest("button,a,[role='button']");if(!t||t===toggle||t.disabled||!enabled)return;
    if(["submitTest","publish","createTest","addQuestion","secureAnswers"].includes(t.id))play("submit");
    else if(t.classList.contains("start")||t.id==="backHome")play("start");
    else if(t.id.toLowerCase().includes("delete")||t.classList.contains("delete-test"))play("error");
    else play("click");
  },true);
  document.addEventListener("change",e=>{if(enabled&&e.target.matches("input[type='radio'],input[type='checkbox'],select"))play("select");},true);
  document.addEventListener("submit",()=>play("submit"),true);
  if(enabled){
    const first=()=>{sounds.page();window.removeEventListener("pointerdown",first);window.removeEventListener("keydown",first);};
    window.addEventListener("pointerdown",first,{once:true});window.addEventListener("keydown",first,{once:true});
  }
  window.ArixSounds={play,enable:()=>{enabled=true;localStorage.setItem(KEY,"1");audio();update();sounds.page();}};
})();