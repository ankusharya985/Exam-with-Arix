const MODEL_PAPERS = [["English","105 / 124 / 205 / 223","Language","https://biharboardonline.com/files/InterModelPaper/2027/105_English_205_305.pdf"],["Hindi","106 / 206 / 306","Language","https://biharboardonline.com/files/InterModelPaper/2027/106_Hindi_125_206_224.pdf"],["Urdu","107 / 207 / 307 / 503","Language","https://biharboardonline.com/files/InterModelPaper/2027/107_207_307_503_Urdu.pdf"],["Maithili","108 / 208 / 308 / 504","Language","https://biharboardonline.com/files/InterModelPaper/2027/108_Maithli_208_308_504.pdf"],["Sanskrit","109 / 209 / 309 / 505","Language","https://biharboardonline.com/files/InterModelPaper/2027/109_Sanskrit_209_309_505.pdf"],["Prakrit","110 / 210 / 310 / 506","Language","https://biharboardonline.com/files/InterModelPaper/2027/110_Prakrit_210_310_506.pdf"],["Magahi","111 / 211 / 311","Language","https://biharboardonline.com/files/InterModelPaper/2027/111_Magahi_211_311_507.pdf"],["Bhojpuri","112 / 212 / 312 / 508","Language","https://biharboardonline.com/files/InterModelPaper/2027/112_Bhojpuri_212_312_508.pdf"],["Arabic","113 / 213 / 313 / 509","Language","https://biharboardonline.com/files/InterModelPaper/2027/113_Arabic_213_313_509.pdf"],["Persian","114 / 214 / 314 / 510","Language","https://biharboardonline.com/files/InterModelPaper/2027/114_214_314_510_Persian.pdf"],["Pali","115 / 215 / 315 / 511","Language","https://biharboardonline.com/files/InterModelPaper/2027/115_Pali_215_315_511.pdf"],["Bangla","116 / 216 / 316 / 512","Language","https://biharboardonline.com/files/InterModelPaper/2027/116_Bangla_216_316_512.pdf"],["Physics","117","Science","https://biharboardonline.com/files/InterModelPaper/2027/117_Physics.pdf"],["Chemistry","118","Science","https://biharboardonline.com/files/InterModelPaper/2027/118_Chemistry.pdf"],["Biology","119","Science","https://biharboardonline.com/files/InterModelPaper/2027/119_Biology.pdf"],["Agriculture","120","Science / Vocational","https://biharboardonline.com/files/InterModelPaper/2027/120_Agriculture.pdf"],["Mathematics","121 / 327","Science / Commerce","https://biharboardonline.com/files/InterModelPaper/2027/121_327_MATH.pdf"],["Computer Science","122 / 221 / 328","Vocational","https://biharboardonline.com/files/InterModelPaper/2027/122_Computer%20Science_221_328.pdf"],["Multimedia & Web Technology","123","Vocational","https://biharboardonline.com/files/InterModelPaper/2027/123_Multimedia%20%20Web%20Technology_222_329.pdf"],["Business Studies","217","Commerce","https://biharboardonline.com/files/InterModelPaper/2027/217_Business%20Studies.pdf"],["Entrepreneurship","218","Commerce","https://biharboardonline.com/files/InterModelPaper/2027/218_Entrepenureship.pdf"],["Economics","219","Commerce / Arts","https://biharboardonline.com/files/InterModelPaper/2027/219_Economics.pdf"],["Accountancy","220","Commerce","https://biharboardonline.com/files/InterModelPaper/2027/220_Accountancy.pdf"],["Yoga & Physical Education","317","Other","https://biharboardonline.com/files/InterModelPaper/2027/317_Yoga%20%20Physical%20Education_502.pdf"],["Music","318","Other","https://biharboardonline.com/files/InterModelPaper/2027/318_Music.pdf"],["Home Science","319","Other","https://biharboardonline.com/files/InterModelPaper/2027/319_Home%20science.pdf"],["Philosophy","320","Arts","https://biharboardonline.com/files/InterModelPaper/2027/320_Philosophy.pdf"],["History","321","Arts","https://biharboardonline.com/files/InterModelPaper/2027/321_History.pdf"],["Political Science","322","Arts","https://biharboardonline.com/files/InterModelPaper/2027/322_Political%20Science.pdf"],["Geography","323","Arts","https://biharboardonline.com/files/InterModelPaper/2027/323_Geography.pdf"],["Psychology","324","Arts","https://biharboardonline.com/files/InterModelPaper/2027/324_Psychology.pdf"],["Sociology","325","Arts","https://biharboardonline.com/files/InterModelPaper/2027/325_Sociology.pdf"],["Economics (Alternative Code)","326","Arts / Commerce","https://biharboardonline.com/files/InterModelPaper/2027/326_Economics.pdf"]];
const paperGrid=document.getElementById("modelPaperGrid");
const paperSearch=document.getElementById("modelPaperSearch");
const paperFilters=document.getElementById("modelPaperFilters");
let paperSubjects=[];
let activePaperSubject="All";
const COMMON_PAPERS=["English","Hindi","Urdu","Maithili","Sanskrit","Prakrit","Magahi","Bhojpuri","Arabic","Persian","Pali","Bangla"];
const PAPER_STREAMS={
 Science:["Physics","Chemistry","Biology","Mathematics","Agriculture"],
 Commerce:["Accountancy","Business Studies","Entrepreneurship","Economics","Mathematics"],
 Arts:["Philosophy","History","Political Science","Geography","Psychology","Sociology","Economics","Home Science","Music","Yoga & Physical Education"],
 Vocational:["Computer Science","Multimedia & Web Technology","Agriculture","Accountancy","Business Studies"]
};
function setPaperStream(stream){
 paperSubjects=[...new Set([...(PAPER_STREAMS[stream]||[]),...COMMON_PAPERS])];
 activePaperSubject="All";
 paperFilters.innerHTML='<button class="filter active" data-paper-subject="All">All '+stream+' subjects</button>'+paperSubjects.map(s=>'<button class="filter" data-paper-subject="'+s.replace(/&/g,"&amp;")+'">'+s+'</button>').join("");
 renderModelPapers();
}
function renderModelPapers(){
 const term=(paperSearch?.value||"").trim().toLowerCase();
 const shown=MODEL_PAPERS.filter(([name,code])=>
  paperSubjects.includes(name) &&
  (activePaperSubject==="All"||name===activePaperSubject) &&
  (name.toLowerCase().includes(term)||code.toLowerCase().includes(term))
 );
 paperGrid.innerHTML=shown.map(([name,code,category,url])=>
  '<article class="paper-card"><div class="paper-card-top"><span class="tag">BSEB 2027</span><span class="paper-category">'+category+'</span></div><h3>'+name+'</h3><p>Subject code: '+code+'</p><a class="btn btn-dark paper-open" href="'+url+'#page=3" target="_blank" rel="noopener">Open objective section ↗</a><a class="paper-full" href="'+url+'" target="_blank" rel="noopener">Open full official PDF</a></article>'
 ).join("")||'<div class="empty-state"><h3>No model paper for this subject</h3><p>This subject may not have a separate official PDF in the 2027 directory.</p></div>';
 document.getElementById("modelPaperCount").textContent=shown.length+" papers";
}
paperSearch?.addEventListener("input",renderModelPapers);
paperFilters?.addEventListener("click",event=>{
 const btn=event.target.closest("[data-paper-subject]");
 if(!btn)return;
 activePaperSubject=btn.dataset.paperSubject;
 paperFilters.querySelectorAll("button").forEach(item=>item.classList.toggle("active",item===btn));
 renderModelPapers();
});
document.addEventListener("arix-stream-changed",event=>setPaperStream(event.detail.stream));
const modelParams=new URLSearchParams(location.search);
const modelStream=modelParams.get("stream")||"";
if(modelStream && document.getElementById("modelTitle")){
 setPaperStream(modelStream);
 document.getElementById("modelTitle").textContent=modelStream+" Model Papers 2027";
 const back=document.getElementById("backStream");
 if(back)back.href="stream.html?stream="+encodeURIComponent(modelStream);
}else{
 document.getElementById("modelPaperCount").textContent="Choose a stream first";
}
