import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { getFirestore, collection, getDocs, query, where, limit } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
const STREAMS={"Science":["Physics","Chemistry","Biology","Mathematics","Agriculture","English","Hindi","Urdu","Maithili","Sanskrit","Prakrit","Magahi","Bhojpuri","Arabic","Persian","Pali","Bangla","Computer Science","Multimedia & Web Technology"],"Commerce":["Accountancy","Business Studies","Entrepreneurship","Economics","Business Economics","Mathematics","English","Hindi","Urdu","Maithili","Sanskrit","Prakrit","Magahi","Bhojpuri","Arabic","Persian","Pali","Bangla","Computer Science","Multimedia & Web Technology"],"Arts":["Philosophy","History","Political Science","Geography","Psychology","Sociology","Economics","Home Science","Music","Yoga & Physical Education","English","Hindi","Urdu","Maithili","Sanskrit","Prakrit","Magahi","Bhojpuri","Arabic","Persian","Pali","Bangla","Computer Science","Multimedia & Web Technology"],"Vocational":["Computer Science","Multimedia & Web Technology","Agriculture","Accountancy","Business Studies","Entrepreneurship","Business Economics","English","Hindi","Urdu","Maithili","Sanskrit","Prakrit","Magahi","Bhojpuri","Arabic","Persian","Pali","Bangla"]}
const params=new URLSearchParams(location.search);
const stream=params.get("stream")||"";
const data=STREAMS[stream];
if(!data){location.replace("./");}
else{
 document.title=stream+" — Exam with Arix";
 document.getElementById("streamTitle").textContent=stream+" Stream";
 document.getElementById("streamSubtitle").textContent="Choose a subject to open its chapter-wise practice library and MCQ tests.";
 document.getElementById("subjectCount").textContent=data.length+" subjects";
 const subjectHost=document.getElementById("streamSubjects");
 const renderSubjects=(term="")=>{
  const matches=data.filter(name=>name.toLowerCase().includes(term.trim().toLowerCase()));
  subjectHost.innerHTML=matches.map(name=>{
   const i=data.indexOf(name);
   return '<a class="browse-card" href="'+(name==="English" ? "english.html?stream="+encodeURIComponent(stream) : "subject.html?stream="+encodeURIComponent(stream)+"&subject="+encodeURIComponent(name))+'"><span class="browse-number">'+String(i+1).padStart(2,"0")+'</span><strong>'+name+'</strong><span class="browse-card-arrow">Open subject →</span></a>';
  }).join("")||'<div class="empty-state"><h3>No subject found</h3><p>Try another subject name.</p></div>';
 };
 renderSubjects();
 document.getElementById("subjectSearch")?.addEventListener("input",event=>renderSubjects(event.target.value));
 document.getElementById("modelLink").href="model.html?stream="+encodeURIComponent(stream);
}
const firebaseConfig={apiKey:"AIzaSyDNoI7WjO_slNNUv1vzvd1qBBJw9rooK-w",authDomain:"exam-with-arix.firebaseapp.com",projectId:"exam-with-arix",storageBucket:"exam-with-arix.firebasestorage.app",messagingSenderId:"359464092126",appId:"1:359464092126:web:cfae30166378ebd0159d4f"};
const fb=initializeApp(firebaseConfig),auth=getAuth(fb),db=getFirestore(fb);
const recentHost=document.getElementById("dashboardRecent");
async function loadDashboardRecent(user){
 if(!recentHost)return;
 if(!user){recentHost.innerHTML='<p class="muted">Sign in on the practice page to see your recent and saved tests here.</p>';return;}
 recentHost.textContent="Loading recent activity…";
 try{
  const [testSnap,attemptSnap]=await Promise.all([
   getDocs(query(collection(db,"tests"),where("published","==",true),limit(500))),
   getDocs(query(collection(db,"attempts"),where("uid","==",user.uid),limit(60)))
  ]);
  const allowedIds=new Set(testSnap.docs.filter(d=>data.includes(d.data().subject)).map(d=>d.id));
  const testsById=Object.fromEntries(testSnap.docs.map(d=>[d.id,d.data()]));
  const rows=attemptSnap.docs.map(d=>({id:d.id,...d.data()})).filter(x=>allowedIds.has(x.testId));
  rows.sort((a,b)=>(b.submittedAt?.seconds||b.savedAt?.seconds||0)-(a.submittedAt?.seconds||a.savedAt?.seconds||0));
  recentHost.innerHTML=rows.slice(0,8).map(row=>{
   const t=testsById[row.testId]||{},status=row.status==="submitted"?"Completed · "+(row.score??0)+"/"+(row.total??t.totalQuestions??0)+" · "+(row.percentage??0)+"%":"In progress · "+Object.keys(row.answers||{}).length+" answers saved";
   return '<article class="question-card result-history-row"><div><b>'+String(t.subject||"").replace(/[&<>"']/g,"")+' · '+String(row.testTitle||t.title||"Practice test").replace(/[&<>"']/g,"")+'</b><p class="muted">'+status+'</p></div><a class="btn btn-outline history-open" href="subject.html?stream='+encodeURIComponent(stream)+'&subject='+encodeURIComponent(t.subject||"")+'">Open subject →</a></article>';
  }).join("")||'<p class="muted">No recent or saved tests in this stream yet.</p>';
 }catch(e){recentHost.textContent="Recent activity could not load: "+e.message;}
}
onAuthStateChanged(auth,loadDashboardRecent);
