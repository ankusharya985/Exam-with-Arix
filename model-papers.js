import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getFirestore, collection, getDocs, query, where, limit } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
const MODEL_PAPERS = [["English","105 / 124 / 205 / 223","Language","https://biharboardonline.com/files/InterModelPaper/2027/105_English_205_305.pdf"],["Hindi","106 / 206 / 306","Language","https://biharboardonline.com/files/InterModelPaper/2027/106_Hindi_125_206_224.pdf"],["Urdu","107 / 207 / 307 / 503","Language","https://biharboardonline.com/files/InterModelPaper/2027/107_207_307_503_Urdu.pdf"],["Maithili","108 / 208 / 308 / 504","Language","https://biharboardonline.com/files/InterModelPaper/2027/108_Maithli_208_308_504.pdf"],["Sanskrit","109 / 209 / 309 / 505","Language","https://biharboardonline.com/files/InterModelPaper/2027/109_Sanskrit_209_309_505.pdf"],["Prakrit","110 / 210 / 310 / 506","Language","https://biharboardonline.com/files/InterModelPaper/2027/110_Prakrit_210_310_506.pdf"],["Magahi","111 / 211 / 311","Language","https://biharboardonline.com/files/InterModelPaper/2027/111_Magahi_211_311_507.pdf"],["Bhojpuri","112 / 212 / 312 / 508","Language","https://biharboardonline.com/files/InterModelPaper/2027/112_Bhojpuri_212_312_508.pdf"],["Arabic","113 / 213 / 313 / 509","Language","https://biharboardonline.com/files/InterModelPaper/2027/113_Arabic_213_313_509.pdf"],["Persian","114 / 214 / 314 / 510","Language","https://biharboardonline.com/files/InterModelPaper/2027/114_214_314_510_Persian.pdf"],["Pali","115 / 215 / 315 / 511","Language","https://biharboardonline.com/files/InterModelPaper/2027/115_Pali_215_315_511.pdf"],["Bangla","116 / 216 / 316 / 512","Language","https://biharboardonline.com/files/InterModelPaper/2027/116_Bangla_216_316_512.pdf"],["Physics","117","Science","https://biharboardonline.com/files/InterModelPaper/2027/117_Physics.pdf"],["Chemistry","118","Science","https://biharboardonline.com/files/InterModelPaper/2027/118_Chemistry.pdf"],["Biology","119","Science","https://biharboardonline.com/files/InterModelPaper/2027/119_Biology.pdf"],["Agriculture","120","Science / Vocational","https://biharboardonline.com/files/InterModelPaper/2027/120_Agriculture.pdf"],["Mathematics","121 / 327","Science / Commerce","https://biharboardonline.com/files/InterModelPaper/2027/121_327_MATH.pdf"],["Computer Science","122 / 221 / 328","Vocational","https://biharboardonline.com/files/InterModelPaper/2027/122_Computer%20Science_221_328.pdf"],["Multimedia & Web Technology","123","Vocational","https://biharboardonline.com/files/InterModelPaper/2027/123_Multimedia%20%20Web%20Technology_222_329.pdf"],["Business Studies","217","Commerce","https://biharboardonline.com/files/InterModelPaper/2027/217_Business%20Studies.pdf"],["Entrepreneurship","218","Commerce","https://biharboardonline.com/files/InterModelPaper/2027/218_Entrepenureship.pdf"],["Economics","219","Commerce / Arts","https://biharboardonline.com/files/InterModelPaper/2027/219_Economics.pdf"],["Accountancy","220","Commerce","https://biharboardonline.com/files/InterModelPaper/2027/220_Accountancy.pdf"],["Yoga & Physical Education","317","Other","https://biharboardonline.com/files/InterModelPaper/2027/317_Yoga%20%20Physical%20Education_502.pdf"],["Music","318","Other","https://biharboardonline.com/files/InterModelPaper/2027/318_Music.pdf"],["Home Science","319","Other","https://biharboardonline.com/files/InterModelPaper/2027/319_Home%20science.pdf"],["Philosophy","320","Arts","https://biharboardonline.com/files/InterModelPaper/2027/320_Philosophy.pdf"],["History","321","Arts","https://biharboardonline.com/files/InterModelPaper/2027/321_History.pdf"],["Political Science","322","Arts","https://biharboardonline.com/files/InterModelPaper/2027/322_Political%20Science.pdf"],["Geography","323","Arts","https://biharboardonline.com/files/InterModelPaper/2027/323_Geography.pdf"],["Psychology","324","Arts","https://biharboardonline.com/files/InterModelPaper/2027/324_Psychology.pdf"],["Sociology","325","Arts","https://biharboardonline.com/files/InterModelPaper/2027/325_Sociology.pdf"],["Economics (Alternative Code)","326","Arts / Commerce","https://biharboardonline.com/files/InterModelPaper/2027/326_Economics.pdf"]];

const paperGrid=document.getElementById("modelPaperGrid");
const paperSearch=document.getElementById("modelPaperSearch");
const paperFilters=document.getElementById("modelPaperFilters");
const modelParams=new URLSearchParams(location.search);
const modelStream=modelParams.get("stream")||"";
const COMMON_PAPERS=["English","Hindi","Urdu","Maithili","Sanskrit","Prakrit","Magahi","Bhojpuri","Arabic","Persian","Pali","Bangla"];
const languageParam=modelParams.get("languages")||"";
const savedLanguages=(()=>{try{return JSON.parse(localStorage.getItem("arix-language-subjects-"+modelStream.toLowerCase())||"[]")}catch{return []}})();
const selectedLanguages=(languageParam?languageParam.split("|"):savedLanguages).filter(x=>COMMON_PAPERS.includes(x)).slice(0,2);
const modelStreamSubjects={
 Science:["Physics","Chemistry","Biology","Mathematics","Agriculture"],
 Commerce:["Accountancy","Business Studies","Entrepreneurship","Economics","Business Economics","Mathematics"],
 Arts:["Philosophy","History","Political Science","Geography","Psychology","Sociology","Economics","Home Science","Music","Yoga & Physical Education"],
 Vocational:["Computer Science","Multimedia & Web Technology","Agriculture","Accountancy","Business Studies","Entrepreneurship","Business Economics"]
};
let paperSubjects=[];
let activePaperSubject="All";
let modelTests=[];
let testLoadError="";
const firebaseConfig={apiKey:"AIzaSyDNoI7WjO_slNNUv1vzvd1qBBJw9rooK-w",authDomain:"exam-with-arix.firebaseapp.com",projectId:"exam-with-arix",storageBucket:"exam-with-arix.firebasestorage.app",messagingSenderId:"359464092126",appId:"1:359464092126:web:cfae30166378ebd0159d4f"};
const db=getFirestore(initializeApp(firebaseConfig));
const safe=s=>String(s||"").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
function isModelTest(test){return /BSEB 2027 Pattern Practice|Model Paper|Model Set/i.test(String(test.title||""));}
function findModelTest(subject){
 const exact="BSEB 2027 Pattern Practice – "+subject;
 return modelTests.find(t=>t.title===exact&&Number(t.totalQuestions)>=70)
  ||modelTests.find(t=>t.subject===subject&&isModelTest(t)&&Number(t.totalQuestions)>=70);
}
function setPaperStream(stream){
 paperSubjects=[...new Set([...(modelStreamSubjects[stream]||[]),...selectedLanguages])];
 activePaperSubject="All";
 paperFilters.innerHTML='<button class="filter active" data-paper-subject="All">All selected subjects</button>'+paperSubjects.map(s=>'<button class="filter" data-paper-subject="'+safe(s)+'">'+safe(s)+'</button>').join("");
 renderModelPapers();
}
function renderModelPapers(){
 const term=(paperSearch?.value||"").trim().toLowerCase();
 const shown=paperSubjects.filter(name=>
  (activePaperSubject==="All"||name===activePaperSubject)&&name.toLowerCase().includes(term)
 );
 paperGrid.innerHTML=shown.map(name=>{
  const official=MODEL_PAPERS.find(p=>p[0]===name);
  const test=findModelTest(name);
  const testAction=test
   ? '<a class="btn btn-dark paper-open" href="subject.html?stream='+encodeURIComponent(modelStream)+'&subject='+encodeURIComponent(name)+'&testId='+encodeURIComponent(test.id)+'">Start 70-MCQ model test →</a>'
   : '<p class="model-unavailable">70-MCQ set is not currently verified for this subject.</p>';
  const pdfAction=official
   ? '<a class="paper-full" href="'+official[3]+'" target="_blank" rel="noopener">Open official BSEB PDF · code '+safe(official[1])+' ↗</a>'
   : '<p class="model-unavailable">Separate official PDF link not listed.</p>';
  return '<article class="paper-card"><div class="paper-card-top"><span class="tag">BSEB 2027</span><span class="paper-category">'+(test?"70-MCQ set available":"Needs verification")+'</span></div><h3>'+safe(name)+'</h3><p>Model practice and official paper</p>'+testAction+pdfAction+'</article>';
 }).join("")||'<div class="empty-state"><h3>No subject found</h3><p>Try another subject name.</p></div>';
 document.getElementById("modelPaperCount").textContent=shown.length+" subjects";
}
async function loadModelTests(){
 try{
  const snap=await getDocs(query(collection(db,"tests"),where("published","==",true),limit(500)));
  modelTests=snap.docs.map(d=>({id:d.id,...d.data()})).filter(isModelTest);
  renderModelPapers();
 }catch(e){
  testLoadError=e.message||"Could not load model tests.";
  paperGrid.innerHTML='<div class="empty-state"><h3>Model tests could not load</h3><p>'+safe(testLoadError)+'</p><p>Official PDF links remain available where listed.</p></div>';
  document.getElementById("modelPaperCount").textContent="Unavailable";
 }
}
paperSearch?.addEventListener("input",renderModelPapers);
paperFilters?.addEventListener("click",event=>{
 const btn=event.target.closest("[data-paper-subject]");
 if(!btn)return;
 activePaperSubject=btn.dataset.paperSubject;
 paperFilters.querySelectorAll("button").forEach(item=>item.classList.toggle("active",item===btn));
 renderModelPapers();
});
if(modelStream&&modelStreamSubjects[modelStream]){
 document.getElementById("modelTitle").textContent=modelStream+" Model Papers 2027";
 const back=document.getElementById("backStream");
 if(back)back.href="stream.html?stream="+encodeURIComponent(modelStream);
 if(selectedLanguages.length!==2){
  document.getElementById("modelPaperCount").textContent="Choose two languages first";
  paperGrid.innerHTML='<div class="empty-state"><h3>Two language subjects required</h3><p>Return to your stream dashboard and select exactly two language subjects.</p><a class="btn btn-dark" href="stream.html?stream='+encodeURIComponent(modelStream)+'">Return to dashboard</a></div>';
 }else{
  setPaperStream(modelStream);
  loadModelTests();
 }
}else{
 document.getElementById("modelPaperCount").textContent="Choose a stream first";
 paperGrid.innerHTML='<div class="empty-state"><h3>Select your stream</h3><a class="btn btn-dark" href="./">Go to dashboard</a></div>';
}
