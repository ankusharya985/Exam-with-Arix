const STREAMS={
 Science:{subjects:["Physics","Chemistry","Biology","Mathematics","Agriculture"],description:"Physics, Chemistry, Biology, Mathematics and Agriculture."},
 Commerce:{subjects:["Accountancy","Business Studies","Entrepreneurship","Economics","Mathematics"],description:"Accountancy, Business Studies, Entrepreneurship, Economics and Mathematics."},
 Arts:{subjects:["Philosophy","History","Political Science","Geography","Psychology","Sociology","Economics","Home Science","Music","Yoga & Physical Education"],description:"Explore the Arts and Humanities subject library."},
 Vocational:{subjects:["Computer Science","Multimedia & Web Technology","Agriculture","Accountancy","Business Studies"],description:"Explore vocational and skill-based subjects."}
};
const params=new URLSearchParams(location.search);
const stream=params.get("stream")||"";
const data=STREAMS[stream];
if(!data){location.replace("./");}
else{
 document.title=stream+" — Exam with Arix";
 document.getElementById("streamTitle").textContent=stream+" Stream";
 document.getElementById("streamSubtitle").textContent=data.description;
 document.getElementById("subjectCount").textContent=data.subjects.length+" subjects";
 document.getElementById("streamSubjects").innerHTML=data.subjects.map((name,i)=>'<a class="browse-card" href="subject.html?stream='+encodeURIComponent(stream)+'&subject='+encodeURIComponent(name)+'"><span class="browse-number">'+String(i+1).padStart(2,"0")+'</span><strong>'+name+'</strong><span class="browse-card-arrow">Open subject →</span></a>').join("");
 document.getElementById("modelLink").href="model.html?stream="+encodeURIComponent(stream);
}