import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { getFirestore, collection, getDocs, query, where, limit } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const CORE_STREAMS={
 Science:["Physics","Chemistry","Biology","Mathematics","Agriculture"],
 Commerce:["Accountancy","Business Studies","Entrepreneurship","Economics","Business Economics","Mathematics"],
 Arts:["Philosophy","History","Political Science","Geography","Psychology","Sociology","Economics","Home Science","Music","Yoga & Physical Education"],
 Vocational:["Computer Science","Multimedia & Web Technology","Agriculture","Accountancy","Business Studies","Entrepreneurship","Business Economics"]
};
const LANGUAGES=["English","Hindi","Urdu","Maithili","Sanskrit","Prakrit","Magahi","Bhojpuri","Arabic","Persian","Pali","Bangla"];
const params=new URLSearchParams(location.search);
const stream=params.get("stream")||"";
const core=CORE_STREAMS[stream];
const languageKey="arix-language-subjects-"+stream.toLowerCase();
const $=id=>document.getElementById(id);
if(!core){location.replace("./");}
else{
 document.title=stream+" Student Dashboard — Exam with Arix";
 $("streamTitle").textContent=stream+" Stream";
 $("streamSubtitle").textContent="Your stream, selected language subjects and exam preparation in one place.";
 $("profileStream").textContent=stream;
 const saved=(()=>{try{return JSON.parse(localStorage.getItem(languageKey)||"[]").filter(x=>LANGUAGES.includes(x)).slice(0,2)}catch{return []}})();
 let selected=new Set(saved);
 const choices=$("languageChoices");
 function renderLanguageChoices(){
  choices.innerHTML=LANGUAGES.map(name=>'<label class="browse-card language-choice"><input type="checkbox" data-language="'+name+'" '+(selected.has(name)?"checked":"")+'><strong>'+name+'</strong></label>').join("");
  $("languageCount").textContent=selected.size+" / 2 selected";
  $("saveLanguages").disabled=selected.size!==2;
 }
 function renderSubjects(term=""){
  if(selected.size!==2){$("streamSubjects").innerHTML='<div class="empty-state"><h3>Choose two language subjects first</h3><p>Your stream subjects will appear here after saving your language choices.</p></div>';$("subjectCount").textContent=core.length+" stream subjects + 2 languages";return;}
  const names=[...core,...selected];
  const matches=names.filter(name=>name.toLowerCase().includes(term.trim().toLowerCase()));
  $("subjectCount").textContent=names.length+" selected subjects";
  $("streamSubjects").innerHTML=matches.map((name,i)=>'<a class="browse-card" href="subject.html?stream='+encodeURIComponent(stream)+'&subject='+encodeURIComponent(name)+'"><span class="browse-number">'+String(i+1).padStart(2,"0")+'</span><strong>'+name+'</strong><span class="browse-card-arrow">Chapter-wise MCQs →</span></a>').join("")||'<div class="empty-state"><h3>No subject found</h3><p>Try another subject name.</p></div>';
 }
 function updateModelLink(){
  $("modelLink").href="model.html?stream="+encodeURIComponent(stream)+"&languages="+encodeURIComponent([...selected].join("|"));
  $("modelLink").classList.toggle("disabled",selected.size!==2);
  $("modelLink").setAttribute("aria-disabled",selected.size!==2?"true":"false");
 }
 renderLanguageChoices();renderSubjects();updateModelLink();
 if(selected.size===2){$("languageStatus").textContent="Saved: "+[...selected].join(" and ");$("studentLanguageStatus").textContent="Selected languages: "+[...selected].join(" and ");}
 choices.addEventListener("change",event=>{
  const input=event.target.closest("[data-language]");
  if(!input)return;
  if(input.checked){if(selected.size>=2){input.checked=false;$("languageStatus").textContent="You can select only two languages.";return;}selected.add(input.dataset.language);}
  else selected.delete(input.dataset.language);
  $("languageCount").textContent=selected.size+" / 2 selected";$("saveLanguages").disabled=selected.size!==2;
 });
 $("saveLanguages").addEventListener("click",()=>{
  if(selected.size!==2)return;
  const list=[...selected];localStorage.setItem(languageKey,JSON.stringify(list));
  $("languageStatus").textContent="Saved: "+list.join(" and ");
  $("studentLanguageStatus").textContent="Selected languages: "+list.join(" and ");
  $("languageSetup").classList.add("hidden");renderSubjects($("subjectSearch").value);updateModelLink();
 });
 $("subjectSearch")?.addEventListener("input",event=>renderSubjects(event.target.value));
 if(selected.size===2)$("languageSetup").classList.remove("hidden");
 else $("languageSetup").classList.remove("hidden");
}
const firebaseConfig={apiKey:"AIzaSyDNoI7WjO_slNNUv1vzvd1qBBJw9rooK-w",authDomain:"exam-with-arix.firebaseapp.com",projectId:"exam-with-arix",storageBucket:"exam-with-arix.firebasestorage.app",messagingSenderId:"359464092126",appId:"1:359464092126:web:cfae30166378ebd0159d4f"};
const fb=initializeApp(firebaseConfig),auth=getAuth(fb),db=getFirestore(fb);
const recentHost=$("dashboardRecent");
async function loadDashboardRecent(user){
 if(!recentHost)return;
 if(!user){recentHost.innerHTML='<p class="muted">Sign in on the home page to see your completed tests here.</p>';$("studentName").textContent="Guest student";$("studentEmail").textContent="Not signed in";return;}
 $("studentName").textContent=user.displayName||"Student";
 $("studentEmail").textContent=user.email||"Signed-in student";
 recentHost.textContent="Loading recent activity…";
 try{
  const attemptSnap=await getDocs(query(collection(db,"attempts"),where("uid","==",user.uid),limit(12)));
  const allowed=[...(CORE_STREAMS[stream]||[])];
  let languages=[];try{languages=JSON.parse(localStorage.getItem("arix-language-subjects-"+stream.toLowerCase())||"[]")}catch{}
  const rows=attemptSnap.docs.map(d=>({id:d.id,...d.data()})).filter(x=>x.status==="submitted"&&(!x.subject||allowed.includes(x.subject)||languages.includes(x.subject)));
  rows.sort((a,b)=>(b.submittedAt?.seconds||0)-(a.submittedAt?.seconds||0));
  recentHost.innerHTML=rows.slice(0,8).map(row=>{
   const label="Completed · "+(row.score??0)+"/"+(row.total??0)+" · "+(row.percentage??0)+"%";
   return '<article class="question-card result-history-row"><div><b>'+String(row.subject||"").replace(/[&<>"']/g,"")+' · '+String(row.testTitle||"Practice test").replace(/[&<>"']/g,"")+'</b><p class="muted">'+label+'</p></div><a class="btn btn-outline" href="subject.html?stream='+encodeURIComponent(stream)+'&subject='+encodeURIComponent(row.subject||"")+'">Open subject →</a></article>';
  }).join("")||'<p class="muted">No completed tests in this stream yet.</p>';
 }catch(e){recentHost.textContent="Recent activity could not load: "+e.message;}
}
onAuthStateChanged(auth,loadDashboardRecent);
