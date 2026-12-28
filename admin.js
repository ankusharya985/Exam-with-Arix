import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { getFirestore, collection, doc, setDoc, addDoc, serverTimestamp, getDocs, deleteDoc, query, where, updateDoc, deleteField } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { bsebStarterBank } from "./bseb-starter-bank.js";
import { bsebExtraBank } from "./bseb-extra-bank.js";
import { bsebBatch20 } from "./bseb-batch20.js";
import { bsebBatchNext } from "./bseb-batch-next.js";
import { bsebScience70Batch } from "./bseb-science-70-batch.js";
import { bsebAgriculture70 } from "./bseb-agriculture-70.js";

const firebaseConfig = {
  apiKey: "AIzaSyDNoI7WjO_slNNUv1vzvd1qBBJw9rooK-w",
  authDomain: "exam-with-arix.firebaseapp.com",
  projectId: "exam-with-arix",
  storageBucket: "exam-with-arix.firebasestorage.app",
  messagingSenderId: "359464092126",
  appId: "1:359464092126:web:cfae30166378ebd0159d4f",
  measurementId: "G-NNL4V550DY"
};
const ADMIN_UID = "pZuqk0oV42UwsquNqOJpIYyL4Y53";
const app = initializeApp(firebaseConfig), auth = getAuth(app), db = getFirestore(app);
const $ = id => document.getElementById(id);
let activeTestId = null, count = 0;
$("login").onclick = async () => {
  $("loginStatus").textContent = "Signing in…";
  try { await signInWithEmailAndPassword(auth, $("email").value.trim(), $("password").value); }
  catch(e) { $("loginStatus").textContent = e.message; }
};
$("logout").onclick = () => signOut(auth);
onAuthStateChanged(auth, async user => {
  if (!user) { $("loginPanel").classList.remove("hidden"); $("dashboard").classList.add("hidden"); return; }
  if (user.uid !== ADMIN_UID) { $("loginStatus").textContent = "This account is not authorized as admin."; signOut(auth); return; }
  $("loginPanel").classList.add("hidden"); $("dashboard").classList.remove("hidden"); await loadAdminTests(); await refreshScienceImportPanel(); if(!$("bsebImportPanel")?.classList.contains("hidden")) $("completeScience70")?.click(); runMathAgriculture70();
});
$("createTest").onclick = async () => {
  const title = $("title").value.trim();
  if (!title) { $("testStatus").textContent = "Enter a test title."; return; }
  $("createTest").disabled = true;
  try {
    const ref = await addDoc(collection(db,"tests"), {
      title, subject: $("subject").value, duration: Math.max(1, Number($("duration").value)||30),
      description: $("description").value.trim(), published: false, totalQuestions: 0, createdAt: serverTimestamp()
    });
    activeTestId = ref.id; count = 0;
    $("activeTestLabel").textContent = "Editing: " + title;
    $("questionCount").textContent = "0 questions added";
    $("questionPanel").classList.remove("hidden");
    $("testStatus").textContent = "Test created. Add questions below."; await loadAdminTests();
  } catch(e) { $("testStatus").textContent = "Could not create test: " + e.message; }
  finally { $("createTest").disabled = false; }
};
$("addQuestion").onclick = async () => {
  if (!activeTestId) return;
  const question = $("question").value.trim(), opts = {A:$("a").value.trim(),B:$("b").value.trim(),C:$("c").value.trim(),D:$("d").value.trim()};
  if (!question || Object.values(opts).some(v => !v)) { $("questionStatus").textContent = "Fill the question and all four options."; return; }
  $("addQuestion").disabled = true;
  try {
    const qref = await addDoc(collection(db,"tests",activeTestId,"questions"), { question, options: opts, order: count + 1 });
    await setDoc(doc(db,"tests",activeTestId,"answerKeys",qref.id), { correct: $("correct").value, explanation: $("explanation").value.trim() });
    count++;
    await setDoc(doc(db,"tests",activeTestId), { totalQuestions: count }, { merge: true });
    $("question").value = ""; $("explanation").value = ""; ["a","b","c","d"].forEach(id => $(id).value = "");
    $("questionCount").textContent = count + " questions added";
    $("questionStatus").textContent = "Question saved.";
  } catch(e) { $("questionStatus").textContent = "Save failed: " + e.message; }
  finally { $("addQuestion").disabled = false; }
};
$("publish").onclick = async () => {
  if (!activeTestId || count === 0) { $("questionStatus").textContent = "Add at least one question first."; return; }
  if (!confirm("Publish this test? Students will be able to see its questions.")) return;
  try {
    await setDoc(doc(db,"tests",activeTestId), { published: true }, { merge: true });
    $("questionStatus").textContent = "Test published. It is now visible on the home page.";
    activeTestId = null; await loadAdminTests();
  } catch(e) { $("questionStatus").textContent = "Publish failed: " + e.message; }
};
async function loadAdminTests(){
 const host=$("adminTestList"); if(!host)return; host.innerHTML='<p class="muted">Loading…</p>';
 try{const snap=await getDocs(collection(db,"tests"));if(snap.empty){host.innerHTML='<p class="muted">No tests yet.</p>';return;}
 host.innerHTML=snap.docs.map(d=>{const t=d.data();return '<div class="admin-test-row"><div><strong>'+safe(t.title||"Untitled test")+'</strong><small>'+safe(t.subject||"")+' · '+(t.published?"Published":"Draft")+' · '+(Number(t.totalQuestions)||0)+' questions</small></div><button class="btn btn-danger btn-small delete-test" data-id="'+d.id+'" data-title="'+safe(t.title||"this test")+'">Delete test</button></div>';}).join("");
 }catch(e){host.innerHTML='<p class="muted">Could not load: '+safe(e.message)+'</p>';}
}
function safe(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
$("refreshTests")?.addEventListener("click",loadAdminTests);
$("adminTestList")?.addEventListener("click",async e=>{
 const b=e.target.closest(".delete-test");if(!b)return;const id=b.dataset.id,title=b.dataset.title;
 if(!confirm('Permanently delete "'+title+'", all its questions and saved scores?'))return;
 b.disabled=true;$("deleteStatus").textContent="Deleting…";
 try{
  const groups=[
   await getDocs(collection(db,"tests",id,"questions")),
   await getDocs(collection(db,"tests",id,"answerKeys")),
   await getDocs(query(collection(db,"attempts"),where("testId","==",id))),
   await getDocs(query(collection(db,"leaderboard"),where("testId","==",id)))
  ];
  for(const g of groups)for(const d of g.docs)await deleteDoc(d.ref);
  await deleteDoc(doc(db,"tests",id));$("deleteStatus").textContent="Deleted: "+title;await loadAdminTests();
 }catch(err){$("deleteStatus").textContent="Delete failed: "+err.message;b.disabled=false;}
});


const nounQuestions=[["A noun names a","person place thing or idea","action only","quality only","number only","A"],["Which is a noun?","quickly","honesty","beautiful","run","B"],["Identify the proper noun","city","river","India","country","C"],["Which is a common noun?","Riya","Delhi","Monday","teacher","D"],["Which is an abstract noun?","table","bravery","apple","horse","B"],["Which is a collective noun?","team","player","ball","pencil","A"],["Which is a material noun?","gold","ring","jeweller","shine","A"],["Which is a concrete noun?","freedom","wisdom","chair","kindness","C"],["Which is a proper noun?","mountain","Ganga","ocean","village","B"],["Which is an abstract noun?","child","childhood","toy","school","B"],["A group of soldiers is an","army","crowd","fleet","herd","A"],["A group of ships is a","pack","fleet","bunch","swarm","B"],["Which is countable?","water","rice","book","milk","C"],["Which is uncountable?","pen","chair","advice","coin","C"],["Plural of child","childs","children","childes","childrens","B"],["Plural of mouse","mouses","mice","mouse","mices","B"],["Plural of tooth","tooths","teeth","toothes","toothes","B"],["Plural of leaf","leafs","leaves","leafes","leavs","B"],["Plural of woman","womans","women","womens","womanes","B"],["Plural of criterion","criterions","criteria","criterias","criterion","B"],["Plural of phenomenon","phenomenons","phenomena","phenomenas","phenomenon","B"],["Same singular and plural form","sheep","child","man","tooth","A"],["Plural of analysis","analysises","analyses","analysis","analysies","B"],["Plural of ox","oxes","oxen","oxens","oxs","B"],["Plural of deer","deers","deer","deeres","deeren","B"],["Correct possessive for one girl","girls book","girl's book","girls' book","girls's book","B"],["Correct possessive for several students","student's room","students room","students' room","students's room","C"],["Noun form of kind","kindly","kindness","kinder","kindful","B"],["Noun form of decide","decisive","decision","decidingly","decided","B"],["Noun form of strong","strongly","strength","stronger","strongness","B"],["A person who teaches is a","teach","teaching","teacher","teachable","C"],["Noun in 'The baby is sleeping'","the","baby","is","sleeping","B"],["Nouns in 'Ravi reads a book'","Ravi and book","reads and book","Ravi and reads","a and book","A"],["Which is NOT a noun?","happiness","friendship","carefully","beauty","C"],["Which is a proper noun?","January","month","season","year","A"],["Collective noun for cattle","herd","bouquet","fleet","bunch","A"],["Collective noun for bees","flock","swarm","pack","team","B"],["Collective noun for flowers","bouquet","fleet","herd","pride","A"],["Which noun names a quality?","honesty","pencil","garden","doctor","A"],["Which noun names a place?","London","happiness","gold","wisdom","A"],["Which noun names a thing?","courage","bottle","anger","kindness","B"],["Choose the correct sentence","She gave me many advices","She gave me some advice","She gave me an advice","She gave me an advices","B"],["Choose the correct sentence","The news are good","The news is good","The news were good informations","A news is good","B"],["Choose the correct sentence","I need some information","I need an information","I need many informations","I need informations","A"],["Which noun is uncountable?","furniture","chair","desk","cupboard","A"],["Which noun is countable?","sugar","sand","bottle","oil","C"],["Plural of man","mans","men","mens","manes","B"],["Plural of basis","basises","bases","basies","basis","B"],["Which is a compound noun?","toothbrush","quickly","beautiful","honest","A"],["Noun formed from an adjective","darkness","darkly","darken","dark","A"],["Noun formed from a verb","arrival","arrive","arriving","arrived","A"],["In 'The rich should help the poor', rich is used as","verb","adjective used as a noun","adverb","preposition","B"],["Which sentence has an abstract noun?","The dog barked","Her kindness impressed us","The boy kicked the ball","Birds are flying","B"],["Which sentence has a proper noun?","My brother is tall","We visited Mumbai","The river is wide","A girl is singing","B"],["Which is a collective noun?","audience","singer","stage","song","A"],["Which is a material noun?","cotton","shirt","tailor","wear","A"],["Plural of wife","wifes","wives","wifes'","wivies","B"],["Plural of potato","potatos","potatoes","potatoies","potato's","B"],["Plural of city","citys","cities","cityes","citis","B"],["Choose the correct sentence","These scissors are sharp","This scissors is sharp","These scissor are sharp","This scissor are sharp","A"]];

$("secureAnswers")?.addEventListener("click", async () => {
 const btn=$("secureAnswers"), status=$("securityStatus");
 if(!confirm("Move all existing correct answers from public questions into private answer keys?")) return;
 btn.disabled=true; status.textContent="Securing existing tests…";
 let moved=0;
 try {
  const allTests=await getDocs(collection(db,"tests"));
  for(const test of allTests.docs) {
   const qs=await getDocs(collection(db,"tests",test.id,"questions"));
   for(const q of qs.docs) {
    const data=q.data();
    if(data.correct) {
     await setDoc(doc(db,"tests",test.id,"answerKeys",q.id),{
      correct:data.correct,
      explanation:data.explanation || "This explanation is not yet customized. Review the grammar rule tested by this question."
     },{merge:true});
     await updateDoc(q.ref,{correct:deleteField(),explanation:deleteField()});
     moved++;
    }
   }
  }
  status.textContent="Completed. "+moved+" existing answers secured.";
 } catch(e) { status.textContent="Stopped after "+moved+" questions: "+e.message+" Please run again to continue."; }
 finally { btn.disabled=false; }
});

$("importNoun")?.addEventListener("click", async () => {
 const btn=$("importNoun"), status=$("importNounStatus");
 btn.disabled=true; status.textContent="Starting import…";
 status.textContent="Creating test and importing 60 questions…";
 try {
  const testRef=await addDoc(collection(db,"tests"),{title:"English Grammar – Noun (60 MCQs)",subject:"English",duration:30,description:"Noun types, usage, plurals and possessives.",published:false,totalQuestions:0,createdAt:serverTimestamp()});
  for(let i=0;i<nounQuestions.length;i++){
   const [question,A,B,C,D,correct]=nounQuestions[i];
   const qref = await addDoc(collection(db,"tests",testRef.id,"questions"),{question,options:{A,B,C,D},order:i+1});
   await setDoc(doc(db,"tests",testRef.id,"answerKeys",qref.id),{correct,explanation:"This question checks the noun rule or grammatical form stated in the question. The correct option is the one that follows standard English usage."});
   if((i+1)%10===0) status.textContent="Imported "+(i+1)+"/60 questions…";
  }
  await setDoc(doc(db,"tests",testRef.id),{totalQuestions:60,published:true},{merge:true});
  status.textContent="Success! 60 Noun MCQs published. Refresh student site.";
  await loadAdminTests();
 } catch(e){status.textContent="Import stopped: "+e.message+" (check Existing tests for a draft).";}
 finally{btn.disabled=false;}
});


$("importBsebBank")?.addEventListener("click", async () => {
 const btn=$("importBsebBank"), status=$("importBsebStatus");
 if(!confirm("Import bilingual BSEB-pattern starter tests for all available subjects? Existing tests will not be changed.")) return;
 btn.disabled=true; let made=0, qcount=0;
 try {
  for(const pack of bsebStarterBank) {
   const existing=await getDocs(query(collection(db,"tests"),where("title","==","BSEB 2027 Pattern Practice – "+pack.subject)));
   if(!existing.empty) continue;
   const ref=await addDoc(collection(db,"tests"),{
    title:"BSEB 2027 Pattern Practice – "+pack.subject,subject:pack.subject==="Mathematics (Alternative Code)"?"Mathematics":pack.subject,
    duration:Math.max(5,pack.items.length*2),description:"Bilingual starter practice · original questions based on board-level concepts and pattern.",
    published:false,totalQuestions:0,sourceNote:"Original practice questions; not copied from or endorsed by BSEB.",createdAt:serverTimestamp()
   });
   for(let i=0;i<pack.items.length;i++){
    const [en,hi,a,b,c,d,correct,explanation]=pack.items[i];
    const q=await addDoc(collection(db,"tests",ref.id,"questions"),{
     question:en+"\n"+hi,options:{A:a,B:b,C:c,D:d},order:i+1
    });
    await setDoc(doc(db,"tests",ref.id,"answerKeys",q.id),{correct,explanation});
    qcount++;
   }
   await setDoc(doc(db,"tests",ref.id),{totalQuestions:pack.items.length,published:true},{merge:true});
   made++;
   status.textContent="Published "+made+" subject tests · "+qcount+" questions…";
  }
  status.textContent="Import complete: "+made+" new subject tests and "+qcount+" questions published. Existing matching tests were skipped.";
  await loadAdminTests();
 } catch(e) { status.textContent="Import stopped: "+e.message+" · "+made+" tests published so far."; await loadAdminTests(); }
 finally { btn.disabled=false; }
});


$("importBsebBatch")?.addEventListener("click", async () => {
 const btn=$("importBsebBatch"), status=$("importBsebBatchStatus");
 if(!confirm("Add the bilingual practice batch to all 33 subject tests? This adds new questions and keeps existing tests.")) return;
 btn.disabled=true;let added=0,subjectsDone=0;
 try{
  for(const pack of bsebStarterBank){
   const title="BSEB 2027 Pattern Practice – "+pack.subject;
   const found=await getDocs(query(collection(db,"tests"),where("title","==",title)));
   let testRef;
   if(found.empty){
    testRef=await addDoc(collection(db,"tests"),{title,subject:pack.subject==="Mathematics (Alternative Code)"?"Mathematics":pack.subject,duration:30,description:"Bilingual practice questions based on BSEB-level concepts. Original practice set, not an official paper.",published:false,totalQuestions:0,createdAt:serverTimestamp()});
   }else testRef=found.docs[0].ref;
   const qs=await getDocs(collection(db,"tests",testRef.id,"questions"));
   const existing=new Set(qs.docs.map(d=>d.data().question));
   const extra=bsebExtraBank.find(x=>x[0]===pack.subject)?.[1]||[];
   const all=[...pack.items,...extra];
   let order=qs.size;
   for(const item of all){
    const [en,hi,A,B,C,D,correct,explanation]=item;
    const question=en+"\n"+hi;
    if(existing.has(question))continue;
    const q=await addDoc(collection(db,"tests",testRef.id,"questions"),{question,options:{A,B,C,D},order:++order});
    await setDoc(doc(db,"tests",testRef.id,"answerKeys",q.id),{correct,explanation});
    existing.add(question);added++;
   }
   await setDoc(doc(db,"tests",testRef.id),{totalQuestions:order,published:true,description:"Bilingual original practice set based on BSEB-level concepts and pattern. Not an official BSEB paper."},{merge:true});
   subjectsDone++;
   status.textContent="Processed "+subjectsDone+"/33 subjects · "+added+" questions added…";
  }
  status.textContent="Batch complete: "+subjectsDone+" subjects processed; "+added+" new questions added. Current bank: up to 7 questions per subject.";
  await loadAdminTests();
 }catch(e){status.textContent="Stopped after "+subjectsDone+" subjects: "+e.message;await loadAdminTests();}
 finally{btn.disabled=false;}
});


$("importCore20")?.addEventListener("click", async()=>{
 const btn=$("importCore20"),status=$("importCore20Status");
 if(!confirm("Add 13 new questions each to Physics, Chemistry, Biology, Mathematics and Mathematics (Alternative Code), bringing each to 20?"))return;
 btn.disabled=true;let done=0,added=0;
 try{
  for(const [subject,items] of bsebBatch20){
   const title="BSEB 2027 Pattern Practice – "+subject;
   const found=await getDocs(query(collection(db,"tests"),where("title","==",title)));
   if(found.empty)throw new Error("Test not found: "+subject+". Import the first 33-subject batch first.");
   const testRef=found.docs[0].ref;
   const qs=await getDocs(collection(db,"tests",testRef.id,"questions"));
   const existing=new Set(qs.docs.map(d=>d.data().question));
   let order=qs.size;
   for(const [en,hi,A,B,C,D,correct,explanation] of items){
    const question=en+"\n"+hi;
    if(existing.has(question))continue;
    const q=await addDoc(collection(db,"tests",testRef.id,"questions"),{question,options:{A,B,C,D},order:++order});
    await setDoc(doc(db,"tests",testRef.id,"answerKeys",q.id),{correct,explanation});
    existing.add(question);added++;
   }
   await setDoc(doc(db,"tests",testRef.id),{totalQuestions:order,duration:40,published:true,description:"20-question bilingual original practice set based on BSEB-level concepts. Not an official BSEB paper."},{merge:true});
   done++;status.textContent=done+"/5 subjects · "+added+" new questions added";
  }
  status.textContent="Complete: "+done+" core subjects now have 20 questions each ("+added+" added).";
  await loadAdminTests();
 }catch(e){status.textContent="Stopped after "+done+" subjects: "+e.message;await loadAdminTests();}
 finally{btn.disabled=false;}
});


$("importNextBatch")?.addEventListener("click", async()=>{
 const btn=$("importNextBatch"),status=$("importNextBatchStatus");
 if(!confirm("Add 5 bilingual questions to each of the remaining 28 subjects? Existing questions will be skipped."))return;
 btn.disabled=true;let done=0,added=0;
 try{
  for(const [subject,items] of bsebBatchNext){
   const title="BSEB 2027 Pattern Practice – "+subject;
   const found=await getDocs(query(collection(db,"tests"),where("title","==",title)));
   if(found.empty)throw new Error("Test not found: "+subject+". First import the 33-subject batch.");
   const testRef=found.docs[0].ref;
   const qs=await getDocs(collection(db,"tests",testRef.id,"questions"));
   const existing=new Set(qs.docs.map(d=>d.data().question));
   let order=qs.size;
   for(const [en,hi,A,B,C,D,correct,explanation] of items){
    const question=en+"\n"+hi;
    if(existing.has(question))continue;
    const q=await addDoc(collection(db,"tests",testRef.id,"questions"),{question,options:{A,B,C,D},order:++order});
    await setDoc(doc(db,"tests",testRef.id,"answerKeys",q.id),{correct,explanation});
    existing.add(question);added++;
   }
   await setDoc(doc(db,"tests",testRef.id),{totalQuestions:order,published:true,description:"Bilingual original BSEB-pattern practice questions; not an official BSEB paper."},{merge:true});
   done++;status.textContent=done+"/28 subjects processed · "+added+" added";
  }
  status.textContent="Batch complete: "+done+" subjects processed; "+added+" new questions added.";
  await loadAdminTests();
 }catch(e){status.textContent="Stopped after "+done+" subjects: "+e.message;await loadAdminTests();}
 finally{btn.disabled=false;}
});


async function findScienceTest(subject){
 const snap=await getDocs(collection(db,"tests"));
 const norm=s=>String(s||"").toLowerCase().replace(/[^a-z0-9]/g,"");
 const exact="BSEB 2027 Pattern Practice – "+subject;
 let match=snap.docs.find(d=>d.data().title===exact);
 if(match)return match;
 match=snap.docs.find(d=>{
  const t=d.data();
  return norm(t.subject)===norm(subject) && norm(t.title).includes("bseb2027patternpractice");
 });
 return match||null;
}
async function refreshScienceImportPanel(){
 const panel=$("bsebImportPanel"),status=$("completeScience70Status"),btn=$("completeScience70");
 if(!panel)return;
 const subjects=["Physics","Chemistry","Biology","Mathematics"];
 try{
  const counts=[];
  for(const subject of subjects){
   const found=await findScienceTest(subject);
   let n=0;
   if(found){const qs=await getDocs(collection(db,"tests",found.id,"questions"));n=qs.size;}
   counts.push({subject,n});
  }
  const allDone=counts.every(x=>x.n>=70);
  if(allDone){
   panel.classList.add("hidden");
   return;
  }
  panel.classList.remove("hidden");
  status.textContent=counts.map(x=>x.subject+" "+x.n+"/70").join(" · ");
  btn.textContent="Complete Science Stream — 70 MCQs each";
 }catch(e){
  panel.classList.remove("hidden");
  status.textContent="Could not verify counts: "+e.message;
 }
}
$("completeScience70")?.addEventListener("click", async()=>{
 const btn=$("completeScience70"),status=$("completeScience70Status");
 // Automatically continue after admin sign-in; only missing questions are added.
 btn.disabled=true;
 let done=0,added=0;
 try{
  for(const subject of ["Physics","Chemistry","Biology","Mathematics"]){
   status.textContent="Preparing "+subject+"…";
   let found=await findScienceTest(subject);
   let testRef;
   if(found)testRef=found.ref;
   else{
    const starter=bsebStarterBank.find(x=>x.subject===subject);
    testRef=await addDoc(collection(db,"tests"),{
     title:"BSEB 2027 Pattern Practice – "+subject,subject,
     duration:70,description:"Bilingual original BSEB-pattern practice test; not an official paper.",
     published:false,totalQuestions:0,sourceNote:"Original practice questions; not copied from or endorsed by BSEB.",createdAt:serverTimestamp()
    });
    found={id:testRef.id,ref:testRef};
   }
   const qs=await getDocs(collection(db,"tests",found.id,"questions"));
   const existing=new Set(qs.docs.map(d=>d.data().question));
   let order=qs.size,subjectAdded=0;
   const starter=bsebStarterBank.find(x=>x.subject===subject)?.items||[];
   const extra=bsebExtraBank.find(x=>x[0]===subject)?.[1]||[];
   const earlier=bsebBatch20.find(x=>x[0]===subject)?.[1]||[];
   const science=bsebScience70Batch.find(x=>x[0]===subject)?.[1]||[];
   const allItems=[...starter,...extra,...earlier,...science];
   for(const item of allItems){
    if(order>=70)break;
    let [en,hi,A,B,C,D,correct,explanation]=item;
    // The science batch stores seven fields; its correct answer is option A.
    if(item.length===7){correct="A";explanation=item[6];}
    if(!en||!hi||!A||!B||!C||!D||!correct)continue;
    const question=en+"\\n"+hi;
    if(existing.has(question))continue;
    const q=await addDoc(collection(db,"tests",found.id,"questions"),{
     question,options:{A,B,C,D},order:++order
    });
    await setDoc(doc(db,"tests",found.id,"answerKeys",q.id),{correct,explanation:explanation||""});
    existing.add(question);added++;subjectAdded++;
    if(subjectAdded%5===0)status.textContent=subject+" upload: "+order+"/70 questions…";
   }
   if(order<70)throw new Error(subject+" has only "+order+" unique questions available; cannot reach 70.");
   await setDoc(doc(db,"tests",found.id),{
    totalQuestions:70,duration:70,published:true,
    description:"70-question bilingual original BSEB-pattern practice test. Not an official BSEB paper."
   },{merge:true});
   done++;
   status.textContent=done+"/4 subjects verified · "+subject+" 70/70 ("+subjectAdded+" added)";
  }
  status.textContent="Success: Physics, Chemistry, Biology and Mathematics are all at 70/70. Import controls will now be hidden.";
  await loadAdminTests();
  await refreshScienceImportPanel();
 }catch(e){
  status.textContent="Stopped after "+done+"/4 subjects: "+e.message;
  await loadAdminTests();
  await refreshScienceImportPanel();
 }finally{btn.disabled=false;}
});

async function runMathAgriculture70(){
 const status=$("completeScience70Status");
 if(!status)return;
 const norm=s=>String(s||"").toLowerCase().replace(/[^a-z0-9]/g,"");
 const subjects=["Mathematics","Agriculture"];
 try{
  for(const subject of subjects){
   status.textContent="Checking "+subject+"…";
   const snap=await getDocs(collection(db,"tests"));
   const exact="BSEB 2027 Pattern Practice – "+subject;
   let found=snap.docs.find(d=>d.data().title===exact);
   if(!found)found=snap.docs.find(d=>norm(d.data().subject)===norm(subject)&&norm(d.data().title).includes("bseb2027patternpractice"));
   let testRef;
   if(found)testRef=found.ref;
   else{
    testRef=await addDoc(collection(db,"tests"),{title:exact,subject,duration:70,description:"70-question bilingual original BSEB-pattern practice test. Not an official paper.",published:false,totalQuestions:0,sourceNote:"Original practice questions; not copied from or endorsed by BSEB.",createdAt:serverTimestamp()});
    found={id:testRef.id,ref:testRef};
   }
   const qs=await getDocs(collection(db,"tests",found.id,"questions"));
   const existing=new Set(qs.docs.map(d=>d.data().question));
   let order=qs.size,added=0;
   const starter=bsebStarterBank.find(x=>x.subject===subject)?.items||[];
   const extra=bsebExtraBank.find(x=>x[0]===subject)?.[1]||[];
   const earlier=bsebBatch20.find(x=>x[0]===subject)?.[1]||[];
   const science=bsebScience70Batch.find(x=>x[0]===subject)?.[1]||[];
   const agri=subject==="Agriculture"?bsebAgriculture70:[];
   const items=[...starter,...extra,...earlier,...science,...agri];
   for(const item of items){
    if(order>=70)break;
    let [en,hi,A,B,C,D,correct,explanation]=item;
    if(item.length===7){correct="A";explanation=item[6];}
    if(!en||!hi||!A||!B||!C||!D||!correct)continue;
    const question=en+"\\n"+hi;
    if(existing.has(question))continue;
    const q=await addDoc(collection(db,"tests",found.id,"questions"),{question,options:{A,B,C,D},order:++order});
    await setDoc(doc(db,"tests",found.id,"answerKeys",q.id),{correct,explanation:explanation||""});
    existing.add(question);added++;
    if(added%5===0)status.textContent=subject+" upload: "+order+"/70…";
   }
   if(order<70)throw new Error(subject+" bank contains only "+order+" unique questions; 70 not reached.");
   await setDoc(doc(db,"tests",found.id),{totalQuestions:70,duration:70,published:true,description:"70-question bilingual original BSEB-pattern practice test. Not an official BSEB paper."},{merge:true});
   status.textContent=subject+" completed: 70/70 ("+added+" added).";
  }
  await loadAdminTests();
  status.textContent="Mathematics 70/70 and Agriculture 70/70 verified and published.";
 }catch(e){
  status.textContent="Maths/Agriculture import stopped: "+e.message;
 }
}
