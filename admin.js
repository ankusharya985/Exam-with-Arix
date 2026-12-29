import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { getFirestore, collection, doc, setDoc, addDoc, serverTimestamp, getDocs, deleteDoc, query, where, updateDoc, deleteField } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { bsebStarterBank } from "./bseb-starter-bank.js";
import { bsebExtraBank } from "./bseb-extra-bank.js";
import { bsebBatch20 } from "./bseb-batch20.js";
import { bsebBatchNext } from "./bseb-batch-next.js";
import { bsebScience70Batch } from "./bseb-science-70-batch.js";
import { bsebAgriculture70 } from "./bseb-agriculture-70.js?v=2";
import { commerce70Bank } from "./commerce-70-batch.js?v=1";
import { artsBatch1 } from "./arts-batch-1.js?v=1";
import { artsBatch2 } from "./arts-batch-2.js?v=1";
import { artsBatch3 } from "./arts-batch-3.js?v=1";
import { vocational70Bank } from "./vocational-70-batch.js?v=1";
import { physicsChapter1Bank } from "./physics-chapter-1-bank.js?v=1";
import { biologyChapter1Bank } from "./biology-chapter-1-bank.js?v=2";
import { chemistryChapter1Bank } from "./chemistry-chapter-1-bank.js?v=2";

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
  const button = $("login");
  const status = $("loginStatus");
  const email = $("email").value.trim();
  const password = $("password").value;
  if (!email || !password) { status.textContent = "Enter both admin email and password."; return; }
  button.disabled = true;
  status.textContent = "Signing in…";
  try {
    await signInWithEmailAndPassword(auth, email, password);
    status.textContent = "Signed in. Loading admin dashboard…";
  } catch(e) {
    const messages = {
      "auth/invalid-credential": "Email or password is incorrect.",
      "auth/user-not-found": "No admin account exists for this email.",
      "auth/wrong-password": "Password is incorrect.",
      "auth/invalid-email": "Enter a valid email address.",
      "auth/too-many-requests": "Too many attempts. Wait a little and try again.",
      "auth/network-request-failed": "Network problem. Check your internet and try again."
    };
    status.textContent = messages[e.code] || ("Sign-in failed: " + e.message);
  } finally {
    button.disabled = false;
  }
};
$("logout").onclick = () => signOut(auth);
onAuthStateChanged(auth, async user => {
  if (!user) { $("loginPanel").classList.remove("hidden"); $("dashboard").classList.add("hidden"); return; }
  if (user.uid !== ADMIN_UID) { $("loginStatus").textContent = "This account is not authorized as admin."; signOut(auth); return; }
  $("loginPanel").classList.add("hidden"); $("dashboard").classList.remove("hidden"); await loadAdminTests(); await refreshScienceImportPanel();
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



async function importCommerce70(){
 const panel=$("commerceImportPanel"),status=$("completeCommerce70Status");
 if(!status)return;
 const subjects=["Accountancy","Business Studies","Entrepreneurship","Economics"];
 const norm=s=>String(s||"").toLowerCase().replace(/[^a-z0-9]/g,"");
 try{
  const all=await getDocs(collection(db,"tests"));
  const counts=subjects.map(subject=>{
   const exact="BSEB 2027 Pattern Practice – "+subject;
   let found=all.docs.find(d=>d.data().title===exact);
   if(!found)found=all.docs.find(d=>norm(d.data().subject)===norm(subject)&&norm(d.data().title).includes("bseb2027patternpractice"));
   return {subject,found};
  });
  const verified=await Promise.all(counts.map(async x=>({subject:x.subject,n:x.found?(await getDocs(collection(db,"tests",x.found.id,"questions"))).size:0})));
  if(verified.every(x=>x.n>=70)){
   status.textContent="Commerce already complete — all 4 subjects are 70/70. No upload run.";
   panel?.classList.add("hidden");return;
  }
  if(panel)panel.classList.remove("hidden");
  let completed=0,added=0;
  for(const item of counts){
   const {subject}=item;
   status.textContent="Checking "+subject+"…";
   let found=item.found,testRef;
   if(found)testRef=found.ref;
   else{
    testRef=await addDoc(collection(db,"tests"),{title:"BSEB 2027 Pattern Practice – "+subject,subject,duration:70,description:"70-question bilingual original Commerce practice test. Not an official paper.",published:false,totalQuestions:0,sourceNote:"Original practice questions; not copied from or endorsed by BSEB.",createdAt:serverTimestamp()});
    found={id:testRef.id,ref:testRef};
   }
   const qs=await getDocs(collection(db,"tests",found.id,"questions"));
   let order=qs.size;
   if(order>=70){completed++;continue;}
   const existing=new Set(qs.docs.map(d=>d.data().question));
   const starter=bsebStarterBank.find(x=>x.subject===subject)?.items||[];
   const extra=bsebExtraBank.find(x=>x[0]===subject)?.[1]||[];
   const next=bsebBatchNext.find(x=>x[0]===subject)?.[1]||[];
   const items=[...starter,...extra,...next,...(commerce70Bank[subject]||[])];
   let subjectAdded=0;
   for(const item of items){
    if(order>=70)break;
    const [en,hi,A,B,C,D,correct,explanation]=item;
    if(!en||!hi||!A||!B||!C||!D||!correct)continue;
    const question=en+"\n"+hi;
    if(existing.has(question))continue;
    const q=await addDoc(collection(db,"tests",found.id,"questions"),{question,options:{A,B,C,D},order:++order});
    await setDoc(doc(db,"tests",found.id,"answerKeys",q.id),{correct,explanation:explanation||""});
    existing.add(question);added++;subjectAdded++;
   }
   if(order<70)throw new Error(subject+" has only "+order+" unique questions; 70 not reached.");
   await setDoc(doc(db,"tests",found.id),{totalQuestions:70,duration:70,published:true,description:"70-question original Commerce practice test with bilingual question prompts. Not an official BSEB paper."},{merge:true});
   completed++;status.textContent=subject+" complete: 70/70 ("+subjectAdded+" added).";
  }
  status.textContent="Commerce already complete or completed now: all 4 subjects are 70/70. No further upload required.";
  panel?.classList.add("hidden");await loadAdminTests();
 }catch(e){status.textContent="Commerce import stopped: "+e.message;await loadAdminTests();}
}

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
 if(!confirm("Import or update the Science stream question banks to 70 questions per subject? Existing question banks will be checked first."))return;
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
    const question=en+"\n"+hi;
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




async function importArtsBatch1(){
 const panel=$("artsImportPanel"),status=$("completeArtsStatus");
 if(!status)return;
 const subjects=Object.keys(artsBatch1);
 const norm=s=>String(s||"").toLowerCase().replace(/[^a-z0-9]/g,"");
 try{
  const all=await getDocs(collection(db,"tests"));
  const matches=subjects.map(subject=>{
   const title="BSEB 2027 Pattern Practice – "+subject;
   let found=all.docs.find(d=>d.data().title===title);
   if(!found)found=all.docs.find(d=>norm(d.data().subject)===norm(subject)&&norm(d.data().title).includes("bseb2027patternpractice"));
   return {subject,found};
  });
  const counts=await Promise.all(matches.map(async x=>({subject:x.subject,n:x.found?(await getDocs(collection(db,"tests",x.found.id,"questions"))).size:0})));
  if(counts.every(x=>x.n>=70)){
   status.textContent="Arts already complete — all "+subjects.length+" subjects are 70/70. No upload run.";
   panel?.classList.add("hidden");return;
  }
  if(panel)panel.classList.remove("hidden");
  let done=0,added=0;
  for(const item of matches){
   const {subject}=item;let found=item.found,ref;
   if(found)ref=found.ref;
   else{
    ref=await addDoc(collection(db,"tests"),{title:"BSEB 2027 Pattern Practice – "+subject,subject,duration:70,description:"Original Arts stream practice questions. Not an official BSEB paper.",published:false,totalQuestions:0,sourceNote:"Original practice questions; not copied from or endorsed by BSEB.",createdAt:serverTimestamp()});
    found={id:ref.id,ref};
   }
   const qs=await getDocs(collection(db,"tests",found.id,"questions"));
   let order=qs.size;
   if(order>=70){done++;continue;}
   const seen=new Set(qs.docs.map(d=>String(d.data().question||"").trim()));
   let subjectAdded=0;
   for(const [question,correct,B,C,D] of [...(artsBatch1[subject]||[]),...(artsBatch2[subject]||[]),...(artsBatch3[subject]||[])]){
    if(order>=70)break;
    if(seen.has(question))continue;
    const q=await addDoc(collection(db,"tests",found.id,"questions"),{question,options:{A:correct,B,C,D},order:++order});
    await setDoc(doc(db,"tests",found.id,"answerKeys",q.id),{correct:"A",explanation:"सही उत्तर: "+correct});
    seen.add(question);added++;subjectAdded++;
   }
   if(order<70)throw new Error(subject+" has only "+order+" unique questions; 70 not reached.");
   await setDoc(doc(db,"tests",found.id),{totalQuestions:70,duration:70,published:true,description:"Original Arts stream practice set; question prompts currently in Hindi. Not an official BSEB paper."},{merge:true});
   done++;status.textContent=subject+" 70/70 ("+subjectAdded+" added).";
  }
  status.textContent="Arts complete: all subjects are 70/70. No further upload required.";
  panel?.classList.add("hidden");await loadAdminTests();
 }catch(e){status.textContent="Arts import stopped: "+e.message;await loadAdminTests();}
}


async function importPhysicsChapter1(){
 const status=$("physicsChapter1Status");
 if(status)status.textContent="Checking Physics Chapter 1 bank…";
 const subject="Physics";
 const title="Chapter 1 — Electric Charges and Fields | Complete MCQ Practice";
 try{
  const found=await getDocs(query(collection(db,"tests"),where("title","==",title)));
  let testRef,testId;
  if(found.empty){
   testRef=await addDoc(collection(db,"tests"),{
    title,subject,duration:Math.max(30,Math.ceil(physicsChapter1Bank.length*0.8)),
    description:"Chapter-wise BSEB-oriented complete practice: concepts, laws, formulas, numericals and tricky MCQs. Original practice questions with detailed Hinglish explanations.",
    published:false,totalQuestions:0,
    sourceNote:"Original BSEB-oriented practice questions based on standard Class 12 Physics syllabus; not an official BSEB question paper.",
    chapter:"1",chapterName:"Electric Charges and Fields",createdAt:serverTimestamp()
   });
   testId=testRef.id;
  }else{
   testRef=found.docs[0].ref;testId=found.docs[0].id;
  }
  const snap=await getDocs(collection(db,"tests",testId,"questions"));
  const seen=new Set(snap.docs.map(d=>String(d.data().question||"").trim().replace(/\s+/g," ").toLowerCase()));
  let order=snap.size,added=0;
  for(const [question,A,B,C,D,correct,explanation] of physicsChapter1Bank){
   const key=String(question).trim().replace(/\s+/g," ").toLowerCase();
   if(seen.has(key))continue;
   const q=await addDoc(collection(db,"tests",testId,"questions"),{
    question,options:{A,B,C,D},order:++order
   });
   await setDoc(doc(db,"tests",testId,"answerKeys",q.id),{correct,explanation});
   seen.add(key);added++;
  }
  await setDoc(doc(db,"tests",testId),{
   subject,title,published:true,totalQuestions:order,
   duration:Math.max(30,Math.ceil(order*0.8)),
   description:"Chapter 1 complete practice bank: original BSEB-oriented MCQs with detailed Hinglish explanations. Updated as more topic-wise questions are added."
  },{merge:true});
  console.info("Physics Chapter 1 bank ready:",order,"questions; added",added);
  if(status)status.textContent="Published in Science → Physics: "+order+" questions total ("+added+" newly added). Refresh the Physics page.";
  await loadAdminTests();
 }catch(e){console.error("Physics Chapter 1 import failed:",e);if(status)status.textContent="UPLOAD FAILED: "+(e.code||"")+" "+e.message;}
}

async function importVocational70(){
 const panel=$("vocationalImportPanel"),status=$("completeVocationalStatus");
 if(!status)return;
 const subjects=["Computer Science","Multimedia & Web Technology","Agriculture","Accountancy","Business Studies"];
 const norm=s=>String(s||"").toLowerCase().replace(/[^a-z0-9]/g,"");
 const clean=q=>String(q||"").trim().replace(/\\n/g,"\n").replace(/\s+/g," ").toLowerCase();
 const titleFor=subject=>"BSEB 2027 Pattern Practice – "+subject;
 const bankFor=subject=>{
  if(subject==="Agriculture")return bsebAgriculture70.map(([en,hi,A,B,C,D,correct,explanation])=>[en,hi,A,B,C,D,correct,explanation]);
  if(subject==="Accountancy"||subject==="Business Studies")return commerce70Bank[subject]||[];
  return vocational70Bank[subject]||[];
 };
 try{
  const all=await getDocs(collection(db,"tests"));
  const matches=subjects.map(subject=>{
   const title=titleFor(subject);
   let found=all.docs.find(d=>d.data().title===title);
   if(!found)found=all.docs.find(d=>norm(d.data().subject)===norm(subject)&&norm(d.data().title).includes("bseb2027patternpractice"));
   return {subject,found};
  });
  const counts=await Promise.all(matches.map(async x=>({subject:x.subject,n:x.found?(await getDocs(collection(db,"tests",x.found.id,"questions"))).size:0})));
  if(counts.every(x=>x.n>=70)){
   status.textContent="Vocational stream complete: all 5 subjects are 70/70. No upload needed.";
   panel?.classList.add("hidden");return;
  }
  panel?.classList.remove("hidden");
  let done=0,added=0;
  for(const match of matches){
   const subject=match.subject;
   status.textContent="Checking "+subject+"…";
   let found=match.found,ref;
   if(found)ref=found.ref;
   else{
    ref=await addDoc(collection(db,"tests"),{title:titleFor(subject),subject,duration:70,description:"70-question original bilingual Vocational practice test. Not an official paper.",published:false,totalQuestions:0,sourceNote:"Original practice questions; not copied from or endorsed by BSEB.",createdAt:serverTimestamp()});
    found={id:ref.id,ref};
   }
   const qs=await getDocs(collection(db,"tests",found.id,"questions"));
   let order=qs.size;
   if(order>=70){done++;continue;}
   const seen=new Set(qs.docs.map(d=>clean(d.data().question)));
   const starter=bsebStarterBank.find(x=>x.subject===subject)?.items||[];
   const extra=bsebExtraBank.find(x=>x[0]===subject)?.[1]||[];
   const next=bsebBatchNext.find(x=>x[0]===subject)?.[1]||[];
   let subjectAdded=0;
   for(const item of [...starter,...extra,...next,...bankFor(subject)]){
    if(order>=70)break;
    const [en,hi,A,B,C,D,correct,explanation]=item;
    if(!en||!hi||!A||!B||!C||!D||!correct)continue;
    const question=en+"\n"+hi,key=clean(question);
    if(seen.has(key))continue;
    const q=await addDoc(collection(db,"tests",found.id,"questions"),{question,options:{A,B,C,D},order:++order});
    await setDoc(doc(db,"tests",found.id,"answerKeys",q.id),{correct,explanation:explanation||""});
    seen.add(key);added++;subjectAdded++;
   }
   if(order<70)throw new Error(subject+" has only "+order+" unique questions; 70 not reached.");
   await setDoc(doc(db,"tests",found.id),{totalQuestions:70,duration:70,published:true,description:"70-question original bilingual Vocational practice test. Not an official BSEB paper."},{merge:true});
   done++;status.textContent=subject+" 70/70 ("+subjectAdded+" added).";
  }
  status.textContent="Vocational stream complete: Computer Science, Multimedia & Web Technology, Agriculture, Accountancy and Business Studies are all 70/70.";
  panel?.classList.add("hidden");await loadAdminTests();
 }catch(e){status.textContent="Vocational import stopped: "+e.message;await loadAdminTests();}
}



async function importChemistryChapter1(){
 const status=$("chemistryChapter1Status");
 if(status)status.textContent="Updating Chemistry Chapter 1 questions and explanations…";
 const subject="Chemistry",title="Chapter 1 — Solutions | Complete MCQ Practice";
 try{
  const found=await getDocs(query(collection(db,"tests"),where("title","==",title)));
  let testRef,testId;
  if(found.empty){
   testRef=await addDoc(collection(db,"tests"),{
    title,subject,duration:Math.max(45,Math.ceil(chemistryChapter1Bank.length*0.8)),
    description:"Class 12 Chemistry Chapter 1: Solutions. 150 bilingual practice MCQs with detailed simple Hindi explanations and English scientific terms.",
    published:false,totalQuestions:0,sourceNote:"Original BSEB-oriented practice questions; not an official BSEB question paper.",
    chapter:"1",chapterName:"Solutions",createdAt:serverTimestamp()
   });
   testId=testRef.id;
  }else{testRef=found.docs[0].ref;testId=found.docs[0].id;}
  const snap=await getDocs(collection(db,"tests",testId,"questions"));
  const old=snap.docs.slice().sort((x,y)=>(Number(x.data().order)||0)-(Number(y.data().order)||0));
  let added=0,updated=0;
  for(let i=0;i<chemistryChapter1Bank.length;i++){
   const [en,hi,A,B,C,D,correct,explanation]=chemistryChapter1Bank[i];
   const data={question:en+"\\n"+hi,options:{A,B,C,D},order:i+1};
   let qref;
   if(old[i]){
    qref=old[i].ref;
    await setDoc(qref,data,{merge:true});
    updated++;
   }else{
    qref=await addDoc(collection(db,"tests",testId,"questions"),data);
    added++;
   }
   await setDoc(doc(db,"tests",testId,"answerKeys",qref.id),{correct,explanation});
  }
  for(let i=chemistryChapter1Bank.length;i<old.length;i++){
   await deleteDoc(old[i].ref);
   await deleteDoc(doc(db,"tests",testId,"answerKeys",old[i].id));
  }
  const total=chemistryChapter1Bank.length;
  await setDoc(doc(db,"tests",testId),{
   subject,title,published:true,totalQuestions:total,
   duration:Math.max(45,Math.ceil(total*0.8)),
   description:"Chapter 1 Solutions: 150 bilingual original MCQs with detailed explanations in simple Devanagari Hindi; English scientific terms are shown in brackets."
  },{merge:true});
  if(status)status.textContent="Updated and published: "+total+" questions ("+updated+" rewritten, "+added+" added).";
  await loadAdminTests();
 }catch(e){console.error("Chemistry Chapter 1 import failed:",e);if(status)status.textContent="UPLOAD FAILED: "+(e.code||"")+" "+e.message;}
}

async function importBiologyChapter1(){
 const status=$("biologyChapter1Status");
 if(status)status.textContent="Checking Biology Chapter 1 bank…";
 const subject="Biology";
 const title="Chapter 1 — Sexual Reproduction in Flowering Plants | Complete MCQ Practice";
 try{
  const found=await getDocs(query(collection(db,"tests"),where("title","==",title)));
  let testRef,testId;
  if(found.empty){
   testRef=await addDoc(collection(db,"tests"),{
    title,subject,duration:Math.max(30,Math.ceil(biologyChapter1Bank.length*0.8)),
    description:"BSEB Class 12 Chapter 1 bilingual practice: flower structure, microsporogenesis, pollination, embryo sac, double fertilisation, seed and fruit. Original MCQs with Hindi explanations.",
    published:false,totalQuestions:0,sourceNote:"Original BSEB-oriented practice questions based on the current Class 12 Biology chapter list; not an official BSEB question paper.",
    chapter:"1",chapterName:"Sexual Reproduction in Flowering Plants",createdAt:serverTimestamp()
   });
   testId=testRef.id;
  }else{testRef=found.docs[0].ref;testId=found.docs[0].id;}
  const snap=await getDocs(collection(db,"tests",testId,"questions"));
  const clean=s=>String(s||"").trim().replace(/\s+/g," ").toLowerCase();
  const seen=new Set(snap.docs.map(d=>clean(d.data().question)));
  let order=snap.size,added=0;
  for(const [en,hi,A,B,C,D,correct,explanation] of biologyChapter1Bank){
   const question=en+"\n"+hi,key=clean(question);
   if(seen.has(key))continue;
   const q=await addDoc(collection(db,"tests",testId,"questions"),{
    question,options:{A,B,C,D},order:++order
   });
   await setDoc(doc(db,"tests",testId,"answerKeys",q.id),{correct,explanation});
   seen.add(key);added++;
  }
  await setDoc(doc(db,"tests",testId),{
   subject,title,published:true,totalQuestions:order,
   duration:Math.max(30,Math.ceil(order*0.8)),
   description:"Chapter 1 bilingual complete practice bank: original BSEB-oriented MCQs with Hindi explanations. Expanded as more topics are added."
  },{merge:true});
  if(status)status.textContent="Published in Science → Biology: "+order+" questions total ("+added+" newly added).";
  await loadAdminTests();
 }catch(e){console.error("Biology Chapter 1 import failed:",e);if(status)status.textContent="UPLOAD FAILED: "+(e.code||"")+" "+e.message;}
}


// Manual, explicit import controls. Nothing uploads automatically at sign-in.
$("completeCommerce70")?.addEventListener("click", async()=>{
 if(!confirm("Import or update the Commerce stream practice banks now?"))return;
 const b=$("completeCommerce70"); if(b)b.disabled=true;
 try{await importCommerce70();}finally{if(b)b.disabled=false;}
});
$("completeArts70")?.addEventListener("click", async()=>{
 if(!confirm("Import or update the Arts stream practice banks now?"))return;
 const b=$("completeArts70"); if(b)b.disabled=true;
 try{await importArtsBatch1();}finally{if(b)b.disabled=false;}
});
$("completeVocational70")?.addEventListener("click", async()=>{
 if(!confirm("Import or update the Vocational stream practice banks now?"))return;
 const b=$("completeVocational70"); if(b)b.disabled=true;
 try{await importVocational70();}finally{if(b)b.disabled=false;}
});
$("importPhysicsChapter1")?.addEventListener("click", async()=>{
 if(!confirm("Upload or update Physics Chapter 1 MCQs?"))return;
 const b=$("importPhysicsChapter1"); if(b)b.disabled=true;
 try{await importPhysicsChapter1();}finally{if(b)b.disabled=false;}
});
$("importBiologyChapter1")?.addEventListener("click", async()=>{
 if(!confirm("Upload or update Biology Chapter 1 MCQs?"))return;
 const b=$("importBiologyChapter1"); if(b)b.disabled=true;
 try{await importBiologyChapter1();}finally{if(b)b.disabled=false;}
});
$("importChemistryChapter1")?.addEventListener("click", async()=>{
 if(!confirm("Upload or update Chemistry Chapter 1 MCQs?"))return;
 const b=$("importChemistryChapter1"); if(b)b.disabled=true;
 try{await importChemistryChapter1();}finally{if(b)b.disabled=false;}
});


const MODEL_BANK_AUDIT_SUBJECTS=["English","Hindi","Urdu","Maithili","Sanskrit","Prakrit","Magahi","Bhojpuri","Arabic","Persian","Pali","Bangla","Physics","Chemistry","Biology","Agriculture","Mathematics","Computer Science","Multimedia & Web Technology","Business Studies","Entrepreneurship","Economics","Accountancy","Yoga & Physical Education","Music","Home Science","Philosophy","History","Political Science","Geography","Psychology","Sociology","Mathematics (Alternative Code)"];
$("auditModelBanks")?.addEventListener("click",async()=>{
 const button=$("auditModelBanks"),status=$("modelBankAuditStatus");
 button.disabled=true;status.textContent="Checking 33 subject sets and their question counts…";
 try{
  const all=await getDocs(collection(db,"tests"));
  const norm=s=>String(s||"").toLowerCase().replace(/[^a-z0-9]/g,"");
  const report=[];
  for(const subjectName of MODEL_BANK_AUDIT_SUBJECTS){
   const expectedTitle="BSEB 2027 Pattern Practice – "+subjectName;
   let found=all.docs.find(d=>d.data().title===expectedTitle);
   if(!found){
    const base=subjectName==="Mathematics (Alternative Code)"?"Mathematics":subjectName;
    found=all.docs.find(d=>norm(d.data().subject)===norm(base)&&norm(d.data().title).includes("bseb2027patternpractice")&&(subjectName!=="Mathematics (Alternative Code)"||norm(d.data().title).includes("alternativecode")));
   }
   if(!found){report.push({subject:subjectName,count:0,state:"MISSING TEST"});continue;}
   const questionsSnap=await getDocs(collection(db,"tests",found.id,"questions"));
   const count=questionsSnap.size;
   const published=found.data().published===true;
   report.push({subject:subjectName,count,published,state:count>=70?(published?"COMPLETE":"NOT PUBLISHED"):"INCOMPLETE"});
  }
  const complete=report.filter(x=>x.state==="COMPLETE").length;
  const missing=report.filter(x=>x.count<70);
  status.textContent="Audit complete: "+complete+"/33 subjects have at least 70 questions.\n"+missing.length+" subject sets need attention.\n\n"+report.map(x=>(x.state==="COMPLETE"?"✓ ":"• ")+x.subject+": "+x.count+"/70 — "+x.state).join("\n");
 }catch(e){status.textContent="Audit failed: "+e.message;}
 finally{button.disabled=false;}
});
