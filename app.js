import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, updateProfile } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { getFirestore, collection, getDocs, query, where, orderBy, limit, doc, setDoc, getDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyDNoI7WjO_slNNUv1vzvd1qBBJw9rooK-w",
  authDomain: "exam-with-arix.firebaseapp.com",
  projectId: "exam-with-arix",
  storageBucket: "exam-with-arix.firebasestorage.app",
  messagingSenderId: "359464092126",
  appId: "1:359464092126:web:cfae30166378ebd0159d4f"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const $ = id => document.getElementById(id);
const pageParams = new URLSearchParams(location.search);
const pageMode = location.pathname.endsWith("subject.html") ? "subject" : "home";
const selectedStream = pageParams.get("stream") || "";
const selectedCategory = pageParams.get("category") || "";
const selectedTopic = pageParams.get("topic") || "";
let user = null, signup = false, subject = pageMode === "subject" ? (pageParams.get("subject") || "All") : "All", tests = [], currentTest = null;
let authCooldownUntil = 0, authCooldownTimer = null;
let questions = [], answers = {}, secondsLeft = 0, timerId = null, autosaveId = null, busy = false, saveQueue = Promise.resolve();

function showMessage(id, message) {
  const node = $(id);
  if (node) node.textContent = message || "";
}
function openAuth(create = false) {
  if (user) return;
  signup = create;
  $("authTitle").textContent = signup ? "Create account" : "Sign in";
  $("authSubmit").textContent = signup ? "Create account" : "Sign in";
  $("nameField").hidden = !signup;
  $("nameLabel").hidden = !signup;
  $("nameField").required = signup;
  $("passwordField").autocomplete = signup ? "new-password" : "current-password";
  $("authSwitch").textContent = signup ? "Already registered? Sign in" : "New here? Create an account";
  showMessage("authMessage", "");
  $("authDialog").showModal();
}
$("loginButton").addEventListener("click", async () => {
  if (user) {
    try { await signOut(auth); }
    catch (e) { showMessage("userStatus", "Sign out failed: " + e.message); }
  } else openAuth(false);
});
$("createAccountButton").addEventListener("click", () => openAuth(true));
$("authSwitch").addEventListener("click", () => openAuth(!signup));

function setAuthButtonState() {
  const button = $("authSubmit");
  const remaining = Math.max(0, Math.ceil((authCooldownUntil - Date.now()) / 1000));
  if (remaining > 0) {
    button.disabled = true;
    button.textContent = "Wait " + remaining + "s";
    return;
  }
  if (authCooldownTimer) clearInterval(authCooldownTimer);
  authCooldownTimer = null;
  button.disabled = false;
  button.textContent = signup ? "Create account" : "Sign in";
}

$("authForm").addEventListener("submit", async event => {
  event.preventDefault();
  if (Date.now() < authCooldownUntil) {
    setAuthButtonState();
    return;
  }
  const button = $("authSubmit");
  button.disabled = true;
  button.textContent = signup ? "Creating account…" : "Signing in…";
  showMessage("authMessage", "");
  try {
    const email = $("emailField").value.trim();
    const password = $("passwordField").value;
    if (signup) {
      const credential = await createUserWithEmailAndPassword(auth, email, password);
      const displayName = $("nameField").value.trim();
      if (displayName) await updateProfile(credential.user, { displayName });
    } else {
      await signInWithEmailAndPassword(auth, email, password);
    }
    $("authDialog").close();
    $("authForm").reset();
  } catch (error) {
    const messages = {
      "auth/too-many-requests": "Firebase ne is device/network se repeated requests detect karke temporary security block lagaya hai. Abhi retry mat karo. Block Firebase ki taraf se hai; code se ise bypass nahi kiya ja sakta. Kuchh der baad ek hi baar try karo.",
      "auth/email-already-in-use": "Is email se account pehle se bana hua hai. Sign in option use karo.",
      "auth/invalid-email": "Email address sahi format mein likho.",
      "auth/weak-password": "Password kam se kam 6 characters ka rakho.",
      "auth/invalid-credential": "Email ya password sahi nahi hai. Details check karke try karo.",
      "auth/network-request-failed": "Internet connection check karo, phir dobara try karo.",
      "auth/operation-not-allowed": "Email/password sign-in abhi Firebase mein enabled nahi hai. Admin ko Firebase Authentication settings check karni hongi."
    };
    if (error.code === "auth/too-many-requests") {
      authCooldownUntil = Date.now() + 60000;
      if (authCooldownTimer) clearInterval(authCooldownTimer);
      authCooldownTimer = setInterval(setAuthButtonState, 1000);
      setAuthButtonState();
    }
    showMessage("authMessage", messages[error.code] || ("Account request failed: " + (error.message || "Please try again later.")));
  } finally {
    if (Date.now() >= authCooldownUntil) setAuthButtonState();
  }
});

onAuthStateChanged(auth, signedInUser => {
  user = signedInUser;
  $("loginButton").textContent = user ? "Sign out" : "Sign in";
  $("createAccountButton").hidden = !!user;
  showMessage("userStatus", user
    ? "Signed in as " + (user.displayName || user.email || "Student") + ". You can now attempt tests."
    : "Sign in to attempt tests and track your scores.");
  if (user) loadMyResults();
  else $("myResults").innerHTML = '<p class="muted">Sign in to view your results.</p>';
});

const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, char => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[char]));

const STREAM_SUBJECTS = {"Science":["Physics","Chemistry","Biology","Mathematics","Agriculture","English","Hindi","Urdu","Maithili","Sanskrit","Prakrit","Magahi","Bhojpuri","Arabic","Persian","Pali","Bangla","Computer Science","Multimedia & Web Technology"],"Commerce":["Accountancy","Business Studies","Entrepreneurship","Economics","Business Economics","Mathematics","English","Hindi","Urdu","Maithili","Sanskrit","Prakrit","Magahi","Bhojpuri","Arabic","Persian","Pali","Bangla","Computer Science","Multimedia & Web Technology"],"Arts":["Philosophy","History","Political Science","Geography","Psychology","Sociology","Economics","Home Science","Music","Yoga & Physical Education","English","Hindi","Urdu","Maithili","Sanskrit","Prakrit","Magahi","Bhojpuri","Arabic","Persian","Pali","Bangla","Computer Science","Multimedia & Web Technology"],"Vocational":["Computer Science","Multimedia & Web Technology","Agriculture","Accountancy","Business Studies","Entrepreneurship","Business Economics","English","Hindi","Urdu","Maithili","Sanskrit","Prakrit","Magahi","Bhojpuri","Arabic","Persian","Pali","Bangla"]}
const subjectsForStream=stream=>STREAM_SUBJECTS[stream]||[];
if(pageMode==="home"){
 $("streamOptions").addEventListener("click",event=>{
  const button=event.target.closest("[data-stream]");
  if(button)location.href="stream.html?stream="+encodeURIComponent(button.dataset.stream);
 });
}
if(pageMode==="subject"){
 $("hero").classList.add("hidden");
 $("streamGate").classList.add("hidden");
 $("modelPapers").classList.add("hidden");
 $("tests").classList.remove("hidden");
 $("subjectFilters").classList.add("hidden");
 const heading=document.querySelector("#tests h2");
 const subtitle=document.querySelector("#tests .section-subtitle");
 if(heading)heading.textContent=selectedTopic || (subject+(selectedCategory ? " — "+selectedCategory : " Practice Tests"));
 if(subtitle)subtitle.textContent=selectedTopic ? "Choose an MCQ practice test for this topic." : (selectedCategory ? "Choose a "+selectedCategory+" practice test." : "Choose a "+subject+" test and start practising.");
 const nav=document.querySelector(".top-actions");
 if(nav)nav.insertAdjacentHTML("afterbegin",'<a class="nav-link" href="'+(subject==="English" ? "english.html?stream="+encodeURIComponent(selectedStream) : "stream.html?stream="+encodeURIComponent(selectedStream))+'">← Back</a>');
 document.title=(selectedTopic ? selectedTopic+" — " : "")+(selectedCategory ? selectedCategory+" — " : "")+subject+" Practice — Exam with Arix";
}


async function loadTests() {
  const grid = $("testGrid");
  showMessage("testCount", "Loading tests…");
  try {
    const snapshot = await getDocs(query(collection(db, "tests"), where("published", "==", true), limit(500)));
    tests = snapshot.docs.map(item => ({ id: item.id, ...item.data() }));
    renderTests();
    if(pageMode==="subject") loadMyResults();
  } catch (error) {
    grid.textContent = "Tests could not load: " + error.message;
    showMessage("testCount", "Unavailable");
  }
}

function renderTests() {
  const allowed = subjectsForStream(selectedStream);
  const subjectTests = tests.filter(item => allowed.includes(item.subject) && (subject === "All" || item.subject === subject) && (!selectedCategory || [item.category,item.section,item.sectionName].some(value => String(value || "").toLowerCase() === selectedCategory.toLowerCase())));
  const topicTests = selectedTopic ? subjectTests.filter(item => [item.topic,item.topicName,item.grammarTopic,item.chapterName,item.chapter].some(value => String(value || "").toLowerCase() === selectedTopic.toLowerCase())) : subjectTests;
  // Older published tests may not have chapter/topic metadata. Never hide those existing MCQs just because a topic filter has no tagged matches.
  const visible = selectedTopic && topicTests.length ? topicTests : subjectTests;
  showMessage("testCount", visible.length + (visible.length === 1 ? " test" : " tests") + (selectedTopic && !topicTests.length && subjectTests.length ? " · showing subject tests until topic-specific tests are added" : ""));
  $("testGrid").innerHTML = visible.map(item =>
    '<article class="test-card"><span class="tag">' + escapeHtml(item.subject) +
    '</span><h3>' + escapeHtml(item.title) + '</h3><p>' +
    escapeHtml(item.description || "Chapter-wise practice") +
    '</p><p class="muted">' + (Number(item.duration) || 30) + ' minutes · ' +
    (Number(item.totalQuestions) || 0) +
    ' questions</p><button class="btn btn-dark start" data-id="' + escapeHtml(item.id) +
    '">Start test →</button></article>'
  ).join("") || '<div class="empty-state"><h3>No tests in this subject yet</h3><p>Choose another subject or check back later.</p></div>';
}

$("testGrid").addEventListener("click", async event => {
  const button = event.target.closest(".start");
  if (!button || busy) return;
  if (!user) { openAuth(false); return; }
  const selectedTest = tests.find(item => item.id === button.dataset.id);
  if (!selectedTest) { alert("This test is no longer available. Refresh the page."); return; }
  busy = true;
  button.disabled = true;
  try {
    const snapshot = await getDocs(query(collection(db, "tests", selectedTest.id, "questions"), orderBy("order")));
    const loadedQuestions = snapshot.docs.map(item => ({ id: item.id, ...item.data() }));
    if (!loadedQuestions.length) throw new Error("No questions have been added to this test yet.");
    currentTest = selectedTest;
    questions = loadedQuestions;
    answers = {};
    secondsLeft = Math.max(1, Number(currentTest.duration) || 30) * 60;
    const attemptRef = doc(db, "attempts", user.uid + "_" + currentTest.id);
    const previous = await getDoc(attemptRef);
    if (previous.exists() && previous.data().status === "in_progress") {
      if (confirm("A saved attempt was found. Resume where you left off?")) {
        answers = previous.data().answers || {};
        secondsLeft = Math.max(1, Number(previous.data().secondsLeft) || (Number(currentTest.duration) || 30) * 60);
      } else {
        secondsLeft = (Number(currentTest.duration) || 30) * 60;
      }
    } else {
      secondsLeft = (Number(currentTest.duration) || 30) * 60;
    }
    $("testTitle").textContent = currentTest.title || "Practice test";
    $("testMeta").textContent = questions.length + " questions";
    $("questionList").innerHTML = questions.map((question, index) =>
      '<article class="question-card"><small>QUESTION ' + (index + 1) + ' / ' + questions.length +
      '</small><h3>' + escapeHtml(question.question) + '</h3><div class="option-list">' +
      ["A", "B", "C", "D"].map(key =>
        '<label class="option"><input type="radio" name="q' + index + '" value="' + key +
        '"><span><b>' + key + '.</b> ' + escapeHtml(question.options?.[key]) + '</span></label>'
      ).join("") + '</div></article>'
    ).join("");
    $("questionList").onchange = async change => {
      if (!change.target.matches('input[type="radio"]')) return;
      const index = Number(change.target.name.slice(1));
      answers[questions[index].id] = change.target.value;
      showMessage("progress", Object.keys(answers).length + " / " + questions.length + " answered · Saving…");
      try {
        await saveDraft();
        showMessage("progress", Object.keys(answers).length + " / " + questions.length + " answered · Saved");
      } catch (error) {
        showMessage("progress", "Save failed: " + error.message);
      }
    };
    questions.forEach((question, index) => {
      const selected = answers[question.id];
      if (selected) {
        const radio = $("questionList").querySelector('input[name="q' + index + '"][value="' + selected + '"]');
        if (radio) radio.checked = true;
      }
    });
    showMessage("progress", Object.keys(answers).length + " / " + questions.length + " answered · Saved");
    $("hero").classList.add("hidden");
    $("tests").classList.add("hidden");
    $("resultArea").classList.add("hidden");
    $("testArea").classList.remove("hidden");
    clearInterval(timerId);
    clearInterval(autosaveId);
    updateClock();
    timerId = setInterval(() => {
      secondsLeft = Math.max(0, secondsLeft - 1);
      updateClock();
      if (secondsLeft <= 0) finishTest(true);
    }, 1000);
    autosaveId = setInterval(() => {
      if (currentTest && user && !busy) saveDraft().catch(error => showMessage("progress", "Autosave failed: " + error.message));
    }, 10000);
    window.scrollTo({ top: 0, behavior: "smooth" });
  } catch (error) {
    alert("Could not start test: " + error.message);
  } finally {
    busy = false;
    button.disabled = false;
  }
});

function updateClock() {
  const minutes = Math.floor(Math.max(0, secondsLeft) / 60);
  const seconds = Math.max(0, secondsLeft) % 60;
  showMessage("timer", String(minutes).padStart(2, "0") + ":" + String(seconds).padStart(2, "0"));
}

async function finishTest(autoSubmit = false) {
  if (!currentTest || busy) return;
  if (!autoSubmit && !confirm("Submit your test now?")) return;
  busy = true;
  clearInterval(timerId);
  clearInterval(autosaveId);
  $("submitTest").disabled = true;
  try {
    await saveQueue.catch(() => {});
    const attemptId = user.uid + "_" + currentTest.id;
    await setDoc(doc(db, "attempts", attemptId), {
      uid: user.uid, testId: currentTest.id, testTitle: currentTest.title || "Test",
      displayName: user.displayName || user.email?.split("@")[0] || "Student",
      status: "submitted", answers: { ...answers }, submittedAt: serverTimestamp()
    }, { merge: true });
    const keySnapshot = await getDocs(collection(db, "tests", currentTest.id, "answerKeys"));
    const keyMap = Object.fromEntries(keySnapshot.docs.map(item => [item.id, item.data()]));
    questions = questions.map(question => ({ ...question, ...(keyMap[question.id] || {}) }));
    let correct = 0, wrong = 0, unanswered = 0;
    for (const question of questions) {
      const answer = answers[question.id];
      if (!["A", "B", "C", "D"].includes(answer)) unanswered++;
      else if (answer === question.correct) correct++;
      else wrong++;
    }
    const total = questions.length;
    const percentage = Math.round(correct / total * 1000) / 10;
    const record = {
      uid: user.uid,
      status: "submitted",
      answers: { ...answers },
      secondsLeft,
      testId: currentTest.id,
      testTitle: currentTest.title || "Test",
      displayName: user.displayName || user.email?.split("@")[0] || "Student",
      score: correct, total, percentage, correct, wrong, unanswered,
      submittedAt: serverTimestamp()
    };
    await setDoc(doc(db, "attempts", attemptId), record);
    await setDoc(doc(db, "leaderboard", attemptId), {
      uid: user.uid, testId: currentTest.id, testTitle: record.testTitle,
      displayName: record.displayName, score: correct, total, percentage,
      submittedAt: serverTimestamp()
    });
    $("testArea").classList.add("hidden");
    $("resultArea").classList.remove("hidden");
    showMessage("resultScore", correct + " / " + total);
    showMessage("resultPercent", percentage + "%");
    showMessage("resultMessage", correct + " correct · " + wrong + " incorrect · " + unanswered + " unanswered");
    renderAnswerReview();
    await loadLeaderboard();
    await loadMyResults();
    window.scrollTo({ top: 0, behavior: "smooth" });
  } catch (error) {
    alert("Result could not be saved: " + error.message);
    $("submitTest").disabled = false;
  } finally {
    busy = false;
  }
}

$("submitTest").addEventListener("click", () => finishTest(false));

async function saveDraft() {
  if (!currentTest || !user) return;
  const ref = doc(db, "attempts", user.uid + "_" + currentTest.id);
  const draft = {
    uid: user.uid,
    testId: currentTest.id,
    testTitle: currentTest.title || "Test",
    displayName: user.displayName || user.email?.split("@")[0] || "Student",
    status: "in_progress",
    answers: { ...answers },
    secondsLeft,
    savedAt: serverTimestamp()
  };
  saveQueue = saveQueue.catch(() => {}).then(() => setDoc(ref, draft, { merge: true }));
  return saveQueue;
}

$("saveQuit").addEventListener("click", async () => {
  if (!currentTest || busy) return;
  busy = true;
  $("saveQuit").disabled = true;
  try {
    await saveDraft();
    clearInterval(timerId);
    clearInterval(autosaveId);
    currentTest = null;
    $("testArea").classList.add("hidden");
    $("hero").classList.remove("hidden");
    $("tests").classList.remove("hidden");
    showMessage("userStatus", "Your progress is saved. Sign in later and resume the test.");
    await loadMyResults();
    window.scrollTo({ top: 0, behavior: "smooth" });
  } catch (error) {
    alert("Progress could not be saved: " + error.message);
  } finally {
    busy = false;
    $("saveQuit").disabled = false;
  }
});

function explainQuestion(question, rightText) {
  const prompt = String(question.question || "").toLowerCase();
  const answer = String(question.options?.[question.correct] || "");
  if (prompt.includes("plural of")) return "This is the standard plural form of the given singular noun. Some English nouns form irregular plurals, so their spelling changes rather than simply adding -s.";
  if (prompt.includes("possessive")) return "A possessive noun shows ownership. Use apostrophe + s for a singular owner; for most plural nouns ending in s, put the apostrophe after the s.";
  if (prompt.includes("noun form of") || prompt.includes("noun formed")) return "This question tests word formation. The correct choice is the noun form, which names a person, action, state, quality or result.";
  if (prompt.includes("collective noun") || prompt.includes("group of")) return "A collective noun names a group considered as one unit. The selected word is the conventional collective term for the group named.";
  if (prompt.includes("abstract noun") || prompt.includes("names a quality") || prompt.includes("quality")) return "An abstract noun names an idea, quality, feeling or state that cannot be experienced as a physical object.";
  if (prompt.includes("material noun")) return "A material noun names a substance or material from which things can be made, rather than an individual object made from it.";
  if (prompt.includes("proper noun")) return "A proper noun is the specific name of a particular person, place, day, month or other individual entity. It begins with a capital letter.";
  if (prompt.includes("common noun")) return "A common noun gives a general name to a person, place, animal or thing; it does not identify one particular individual.";
  if (prompt.includes("countable")) return "A countable noun can be counted as separate units and normally has singular and plural forms.";
  if (prompt.includes("uncountable")) return "An uncountable noun names something treated as a mass or whole. It is not normally used with a/an or made plural in the ordinary sense.";
  if (prompt.includes("compound noun")) return "A compound noun is formed from two or more words that work together as one noun.";
  if (prompt.includes("not a noun")) return "The selected option is not a noun. Nouns name people, places, things or ideas; the other word classes perform different jobs in a sentence.";
  if (prompt.includes("noun in") || prompt.includes("nouns in")) return "A noun is a naming word in the sentence. Identify the person, place, thing or idea being referred to.";
  if (prompt.includes("correct sentence") && /advice|information|news|furniture/.test(answer.toLowerCase())) return "Words such as advice, information, news and furniture are generally uncountable in standard English. Do not use them with a/an or add -s to make them plural.";
  if (prompt.includes("sentence has an abstract noun")) return "The sentence contains an abstract noun: a word naming a quality, feeling, idea or state rather than a physical object.";
  if (prompt.includes("noun names a")) return "A noun is a word used to name a person, place, thing or idea.";
  return "The correct option is " + answer + ". It fits the grammatical category or usage asked for in the question.";
}

function renderAnswerReview() {
  $("reviewList").innerHTML = questions.map((question, index) => {
    const chosen = answers[question.id];
    const right = question.correct;
    const chosenText = chosen ? chosen + ". " + (question.options?.[chosen] || "") : "Not answered";
    const rightText = right + ". " + (question.options?.[right] || "");
    const explanation = question.explanation || explainQuestion(question, rightText);
    return '<article class="question-card review-card"><small>QUESTION ' + (index + 1) + '</small><h3>' +
      escapeHtml(question.question) + '</h3><p><b>Your answer:</b> ' + escapeHtml(chosenText) + '</p><p><b>Correct answer:</b> ' +
      escapeHtml(rightText) + '</p><p class="review-explanation"><b>Explanation:</b> ' + escapeHtml(explanation) + '</p></article>';
  }).join("");
}

async function loadLeaderboard() {
  if(!currentTest)return;
  try {
    const snapshot = await getDocs(query(collection(db, "leaderboard"), where("testId", "==", currentTest.id), limit(100)));
    const ranked = snapshot.docs.map(item=>item.data()).sort((a,b)=>(Number(b.percentage)||0)-(Number(a.percentage)||0)||(Number(b.score)||0)-(Number(a.score)||0)).slice(0,10);
    const heading=document.querySelector("#resultArea .section-heading h2");
    if(heading)heading.textContent="Leaderboard · "+(currentTest.title||"This test");
    $("leaderboard").innerHTML = ranked.map((entry, index) =>
      '<div class="leader-row"><b>#' + (index + 1) + ' ' + escapeHtml(entry.displayName) +
      '</b><span>' + entry.score + '/' + entry.total + ' · ' +
      entry.percentage + '%</span></div>'
    ).join("") || "No scores yet";
  } catch (error) {
    $("leaderboard").textContent = "Leaderboard unavailable: " + error.message;
  }
}

$("backHome").addEventListener("click", () => {
  currentTest = null;
  if(pageMode==="subject"){location.href="stream.html?stream="+encodeURIComponent(selectedStream);return;}
  clearInterval(timerId);
  clearInterval(autosaveId);
  $("resultArea").classList.add("hidden");
  $("hero").classList.remove("hidden");
  $("tests").classList.remove("hidden");
  loadTests();
  window.scrollTo({ top: 0, behavior: "smooth" });
});

$("refreshMyResults")?.addEventListener("click", loadMyResults);
async function loadMyResults() {
  const host = $("myResults");
  if (!host) return;
  if (!user) { host.innerHTML = '<p class="muted">Sign in to view your results.</p>'; return; }
  if(pageMode==="home"){host.innerHTML="";return;}
  host.textContent = "Loading your results…";
  try {
    const snap = await getDocs(query(collection(db, "attempts"), where("uid", "==", user.uid), limit(50)));
    const rows = snap.docs.map(item => ({ id: item.id, ...item.data() }));
    const subjectTestIds=new Set(tests.filter(t=>t.subject===subject).map(t=>t.id));
    const scopedRows=rows.filter(row=>subjectTestIds.has(row.testId));
    scopedRows.sort((a,b) => ((b.submittedAt?.seconds || b.savedAt?.seconds || 0) - (a.submittedAt?.seconds || a.savedAt?.seconds || 0)));
    host.innerHTML = scopedRows.map(row => {
      const label = row.status === "submitted" ? "Completed · " + (row.score ?? 0) + "/" + (row.total ?? 0) + " · " + (row.percentage ?? 0) + "%" : "In progress · " + Object.keys(row.answers || {}).length + " answers saved";
      const action = row.status === "submitted" ? "Review answers" : "Resume test";
      return '<article class="question-card result-history-row"><div><b>' + escapeHtml(row.testTitle || "Practice test") + '</b><p class="muted">' + escapeHtml(label) + '</p></div><button class="btn btn-outline history-open" data-id="' + escapeHtml(row.testId) + '" data-status="' + escapeHtml(row.status || "") + '">' + action + '</button></article>';
    }).join("") || '<p class="muted">No attempts yet. Start a test to see your progress here.</p>';
  } catch (error) { host.textContent = "Could not load results: " + error.message; }
}
$("myResults")?.addEventListener("click", async event => {
  const button = event.target.closest(".history-open");
  if (!button || !user) return;
  const testId = button.dataset.id;
  if (button.dataset.status !== "submitted") {
    renderTests();
    const start = $("testGrid").querySelector('.start[data-id="' + testId + '"]');
    if (start) start.click();
    else alert("This test is no longer listed. Ask the admin to republish it.");
    return;
  }
  button.disabled = true;
  try {
    const attemptSnap = await getDoc(doc(db, "attempts", user.uid + "_" + testId));
    if (!attemptSnap.exists()) throw new Error("Saved attempt not found.");
    const attempt = attemptSnap.data();
    const qSnap = await getDocs(query(collection(db, "tests", testId, "questions"), orderBy("order")));
    const kSnap = await getDocs(collection(db, "tests", testId, "answerKeys"));
    const keys = Object.fromEntries(kSnap.docs.map(item => [item.id, item.data()]));
    questions = qSnap.docs.map(item => ({id:item.id,...item.data(),...(keys[item.id]||{})}));
    answers = attempt.answers || {};
    currentTest = {id:testId,title:attempt.testTitle||"Practice test"};
    $("testArea").classList.add("hidden");
    $("hero").classList.add("hidden");
    $("tests").classList.add("hidden");
    $("resultArea").classList.remove("hidden");
    showMessage("resultScore", (attempt.score ?? 0) + " / " + (attempt.total ?? questions.length));
    showMessage("resultPercent", (attempt.percentage ?? 0) + "%");
    showMessage("resultMessage", "Previously submitted attempt");
    renderAnswerReview();
    await loadLeaderboard();
    window.scrollTo({top:0,behavior:"smooth"});
  } catch(error) { alert("Could not open review: " + error.message); }
  finally { button.disabled = false; }
});
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden" && currentTest && user && !busy) saveDraft().catch(() => {});
});
window.addEventListener("beforeunload", () => {
  if (currentTest && user && !busy) saveDraft().catch(() => {});
});
loadTests();
loadMyResults();
