import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";

const CORE_STREAMS = {
 Science:["Physics","Chemistry","Biology","Mathematics"],
 Commerce:["Accountancy","Business Studies","Economics","Entrepreneurship","Mathematics"],
 Arts:["History","Geography","Political Science","Philosophy","Psychology","Sociology","Economics","Home Science","Music","Yoga & Physical Education"],
 Vocational:["Computer Science","Multimedia & Web Technology","Agriculture","Accountancy","Business Studies","Entrepreneurship"]
};
const LANGUAGES=["English","Hindi","Urdu","Maithili","Sanskrit","Prakrit","Magahi","Bhojpuri","Arabic","Persian","Pali","Bangla"];
const params=new URLSearchParams(location.search), stream=params.get("stream")||"";
const $=id=>document.getElementById(id);
const core=CORE_STREAMS[stream];
const key="arix-language-subjects-"+stream.toLowerCase();
const escapeHtml=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
if(!core){location.replace("./");}
else{
 document.title=stream+" Dashboard — Exam with Arix";
 $("streamTitle").textContent=stream+" Stream";
 $("streamSubtitle").textContent="Select your two language subjects, then choose a stream subject.";
 $("profileStream").textContent=stream;
 let selected=new Set();
 try{const saved=JSON.parse(localStorage.getItem(key)||"[]");if(Array.isArray(saved)&&saved.length===2&&saved.every(x=>LANGUAGES.includes(x)))selected=new Set(saved);}catch{}
 const choices=$("languageChoices");
 function update(){
  $("languageCount").textContent=selected.size+" / 2 selected";
  $("saveLanguages").disabled=selected.size!==2;
  renderCore();
 }
 function renderLanguages(){
  choices.innerHTML=LANGUAGES.map(name=>'<label class="browse-card language-choice"><input type="checkbox" data-language="'+name+'" '+(selected.has(name)?"checked":"")+'><strong>'+name+'</strong></label>').join("");
  update();
 }
 function renderCore(){
  $("subjectCount").textContent=core.length+" subjects";
  const unlocked=selected.size===2;
  const available=[...core,...selected];
  $("streamSubjects").innerHTML=available.map((name,i)=>'<a class="browse-card '+(unlocked?'':'subject-locked')+'" '+(unlocked?'':'aria-disabled="true" tabindex="-1"')+' href="subject.html?stream='+encodeURIComponent(stream)+'&subject='+encodeURIComponent(name)+'"><span class="browse-number">'+String(i+1).padStart(2,"0")+'</span><strong>'+escapeHtml(name)+'</strong><span class="browse-card-arrow">'+(unlocked?'Open chapter-wise MCQs →':'Select 2 languages below to unlock →')+'</span></a>').join("");
 }
 function showCore(){
  $("coreSubjectSection").classList.remove("hidden");
  renderCore();
  $("streamSubtitle").textContent="Choose your stream subjects first, then select exactly two language subjects below. Subjects unlock after confirmation.";
 }
 renderLanguages();
 renderCore();
 $("streamSubjects").addEventListener("click",e=>{
  const link=e.target.closest("a.subject-locked");
  if(link){e.preventDefault();$("languageStatus").textContent="Select and confirm exactly two language subjects first.";}
 });
 choices.addEventListener("change",e=>{
  const input=e.target.closest("[data-language]");if(!input)return;
  if(input.checked&&selected.size>=2){input.checked=false;$("languageStatus").textContent="Exactly two languages are allowed.";return;}
  if(input.checked)selected.add(input.dataset.language);else selected.delete(input.dataset.language);
  $("languageStatus").textContent="";
  update();
 });
 $("saveLanguages").addEventListener("click",()=>{
  if(selected.size!==2)return;
  localStorage.setItem(key,JSON.stringify([...selected]));
  $("languageStatus").textContent="Saved: "+[...selected].join(" and ");
  showCore();
 });
 $("modelLink").href="model.html?stream="+encodeURIComponent(stream);
 if(selected.size===2)showCore();
}
const firebaseConfig={apiKey:"AIzaSyDNoI7WjO_slNNUv1vzvd1qBBJw9rooK-w",authDomain:"exam-with-arix.firebaseapp.com",projectId:"exam-with-arix",storageBucket:"exam-with-arix.firebasestorage.app",messagingSenderId:"359464092126",appId:"1:359464092126:web:cfae30166378ebd0159d4f"};
const auth=getAuth(initializeApp(firebaseConfig));
onAuthStateChanged(auth,user=>{
 $("studentName").textContent=user?.displayName||"Guest student";
 $("studentEmail").textContent=user?.email||"Not signed in — use Sign in from the main dashboard.";
});