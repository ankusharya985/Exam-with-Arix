import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { getFirestore, collection, doc, setDoc, addDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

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
onAuthStateChanged(auth, user => {
  if (!user) { $("loginPanel").classList.remove("hidden"); $("dashboard").classList.add("hidden"); return; }
  if (user.uid !== ADMIN_UID) { $("loginStatus").textContent = "This account is not authorized as admin."; signOut(auth); return; }
  $("loginPanel").classList.add("hidden"); $("dashboard").classList.remove("hidden");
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
    $("testStatus").textContent = "Test created. Add questions below.";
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
    await setDoc(doc(db,"tests",activeTestId,"answerKeys",qref.id), { correct: $("correct").value });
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
    activeTestId = null;
  } catch(e) { $("questionStatus").textContent = "Publish failed: " + e.message; }
};