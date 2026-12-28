import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, updateProfile } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { getFirestore, collection, getDocs, query, where, orderBy, limit } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

// Paste the Firebase Web App config from Firebase Console here.
// This is client-side configuration, not a service-account/private key.
const firebaseConfig = {
  apiKey: "AIzaSyDNoI7WjO_slNNUv1vzvd1qBBJw9rooK-w",
  authDomain: "exam-with-arix.firebaseapp.com",
  projectId: "exam-with-arix",
  storageBucket: "exam-with-arix.firebasestorage.app",
  messagingSenderId: "359464092126",
  appId: "1:359464092126:web:cfae30166378ebd0159d4f",
  measurementId: "G-NNL4V550DY"
};

const $ = (id) => document.getElementById(id);
$("year").textContent = new Date().getFullYear();
let auth = null, db = null, currentUser = null, signupMode = false, activeSubject = "All";
const dialog = $("authDialog");

function showAuth(signup = false) {
  signupMode = signup;
  $("authTitle").textContent = signup ? "Create account" : "Sign in";
  $("authSubmit").textContent = signup ? "Create account" : "Sign in";
  $("nameField").hidden = !signup;
  $("nameLabel").hidden = !signup;
  $("nameField").required = signup;
  $("authSwitch").textContent = signup ? "Already registered? Sign in" : "New here? Create an account";
  $("authMessage").textContent = "";
  dialog.showModal();
}
$("loginButton").addEventListener("click", () => currentUser ? signOut(auth) : showAuth(false));
$("createAccountButton").addEventListener("click", () => showAuth(true));
$("authSwitch").addEventListener("click", () => showAuth(!signupMode));
$("authForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!auth) { $("authMessage").textContent = "Firebase setup pending. Add your web app config first."; return; }
  const email = $("emailField").value.trim(), password = $("passwordField").value;
  const submit = $("authSubmit"); submit.disabled = true; submit.textContent = "Please wait…";
  try {
    if (signupMode) {
      const name = $("nameField").value.trim();
      const credential = await createUserWithEmailAndPassword(auth, email, password);
      await updateProfile(credential.user, { displayName: name });
    } else await signInWithEmailAndPassword(auth, email, password);
    dialog.close(); $("authForm").reset();
  } catch (error) {
    $("authMessage").textContent = friendlyAuthError(error.code);
  } finally {
    submit.disabled = false; submit.textContent = signupMode ? "Create account" : "Sign in";
  }
});
function friendlyAuthError(code) {
  const messages = { "auth/email-already-in-use":"This email is already registered.", "auth/invalid-email":"Enter a valid email address.", "auth/weak-password":"Use a stronger password (at least 6 characters).", "auth/invalid-credential":"Email or password is incorrect.", "auth/too-many-requests":"Too many attempts. Try again later." };
  return messages[code] || "Could not sign in. Please try again.";
}
$("subjectFilters").addEventListener("click", (event) => {
  const button = event.target.closest("[data-subject]"); if (!button) return;
  activeSubject = button.dataset.subject;
  document.querySelectorAll(".filter").forEach(el => el.classList.toggle("active", el === button));
  loadTests();
});
async function loadTests() {
  if (!db) { $("testCount").textContent = "Setup required"; return; }
  $("testGrid").innerHTML = '<div class="empty-state"><p>Loading tests…</p></div>';
  try {
    const snapshot = await getDocs(query(collection(db, "tests"), where("published", "==", true), orderBy("createdAt", "desc"), limit(50)));
    const tests = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })).filter(test => activeSubject === "All" || test.subject === activeSubject);
    $("testCount").textContent = tests.length + (tests.length === 1 ? " test" : " tests");
    if (!tests.length) { $("testGrid").innerHTML = '<div class="empty-state"><div class="empty-icon">✦</div><h3>No tests here yet</h3><p>Check another subject or come back soon.</p></div>'; return; }
    $("testGrid").innerHTML = tests.map(test => `<article class="test-card"><span class="tag">${escapeHtml(test.subject || "Practice")}</span><h3>${escapeHtml(test.title || "Chapter test")}</h3><p>${escapeHtml(test.description || "Chapter-wise MCQ practice")}</p><span class="muted">${Number(test.duration || 30)} minutes · ${Array.isArray(test.questions) ? test.questions.length : Number(test.totalQuestions || 0)} questions</span></article>`).join("");
  } catch (error) {
    $("testCount").textContent = "Unavailable";
    $("testGrid").innerHTML = '<div class="empty-state"><h3>Could not load tests</h3><p>Check Firestore configuration and security rules.</p></div>';
    console.error(error);
  }
}
function escapeHtml(value) { return String(value).replace(/[&<>"']/g, char => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" })[char]); }

if (firebaseConfig.apiKey !== "PASTE_API_KEY" && firebaseConfig.projectId !== "PASTE_PROJECT_ID") {
  try {
    const app = initializeApp(firebaseConfig); auth = getAuth(app); db = getFirestore(app);
    onAuthStateChanged(auth, user => { currentUser = user; $("loginButton").textContent = user ? "Sign out" : "Sign in"; });
    loadTests();
  } catch (error) { console.error("Firebase initialization failed:", error); }
} else {
  $("testCount").textContent = "Firebase setup pending";
}
