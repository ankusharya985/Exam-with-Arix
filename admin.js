import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { getFirestore, collection, doc, setDoc, addDoc, serverTimestamp, getDocs, deleteDoc, query, where } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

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
  $("loginPanel").classList.add("hidden"); $("dashboard").classList.remove("hidden"); await loadAdminTests();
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
    const qref = await addDoc(collection(db,"tests",activeTestId,"questions"), { question, options: opts, correct: $("correct").value, order: count + 1 });
    count++;
    await setDoc(doc(db,"tests",activeTestId), { totalQuestions: count }, { merge: true });
    $("question").value = ""; ["a","b","c","d"].forEach(id => $(id).value = "");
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
