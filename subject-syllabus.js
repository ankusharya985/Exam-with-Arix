const params = new URLSearchParams(location.search);
const subjectName = params.get("subject") || "";
const streamName = params.get("stream") || "";
const syllabusMap = {
  "Hindi": {label:"पाठ्य-विभाग",items:["गद्य पाठ — 15 पाठ","पद्य पाठ — 15 पाठ","कहानियाँ — 3 कहानियाँ","व्याकरण: संधि, समास, पदबंध, वाच्य, वाक्य-प्रकार, मुहावरे, उपसर्ग एवं प्रत्यय","लेखन: निबंध एवं पत्र","हिंदी भाषा और साहित्य का इतिहास"]},
  "Urdu": {label:"पाठ्य-विभाग",items:["गद्य: तरजुमा, सफरनामा, दास्तान, अफसाना","गद्य: तन्कीदी मज़मून, इंशाइया, खुदनविष्ट, रिपोर्टाज, रोज़नामचा","शायरी: हम्द, ग़ज़ल, क़सीदा, नज़्म, मर्सिया, गीत","क़वायद, बलाग़त एवं अरूज़","मज़मून और ख़त"]},
  "Sanskrit": {label:"पाठ्य-विभाग",items:["वेदमन्त्र","राम-हनुमत् संवाद","राजधर्मः","चाणक्यनीतयः","गद्य-पाठ","साहित्य का इतिहास","संधि एवं समास","शब्द-रूप एवं धातु-रूप","वाच्य, पत्र, निबंध एवं अनुवाद"]},
  "Bangla": {label:"पाठ्य-विभाग",items:["19वीं–20वीं सदी का साहित्य","कल्लोल युग तक का साहित्य","शतभिषा भाग–2","अपठित बोध","भाषाविज्ञान","उपसर्ग एवं अनुसर्ग","पारिभाषिक शब्दावली","आधिकारिक आवेदन एवं समूह चर्चा"]},
  "Persian": {label:"पाठ्य-विभाग",items:["नात, ग़ज़ल, मसनवी, नज़्म एवं रुबाई","मज़ामीन, तज़किरा एवं अफसाना","तन्कीद","फ़ारसी साहित्य का इतिहास","फ़ारसी क़वायद","अनुवाद, अपठित गद्य एवं निबंध"]},
  "Arabic": {label:"पाठ्य-विभाग",items:["वसाया, ख़ुत्बा एवं ख़ुतूत","सफ़रनामा, उपन्यास एवं मुक़ालमा","हम्द, ग़ज़ल एवं मर्सिया","नह्व एवं सर्फ","बयान-ओ-मआनी","इतिहास एवं अनुवाद"]},
  "Pali": {label:"पाठ्य-विभाग",items:["पाठ्य-पुस्तक के गद्य/पद्य पाठ","शब्द-रूप एवं धातु-रूप","संधि एवं समास","कारक","अनुवाद"]},
  "Prakrit": {label:"पाठ्य-विभाग",items:["पाठ्य-पुस्तक के गद्य/पद्य पाठ","शब्द-रूप एवं धातु-रूप","संधि एवं समास","कारक","अनुवाद"]},
  "Mathematics": {label:"अध्याय",items:["संबंध एवं फलन (Relations and Functions)","प्रतिलोम त्रिकोणमितीय फलन (Inverse Trigonometric Functions)","आव्यूह (Matrices)","सारणिक (Determinants)","सांतत्य एवं अवकलनीयता (Continuity and Differentiability)","अवकलज के अनुप्रयोग (Applications of Derivatives)","समाकलन (Integrals)","समाकलनों के अनुप्रयोग (Applications of Integrals)","अवकल समीकरण (Differential Equations)","सदिश बीजगणित (Vector Algebra)","त्रिविमीय ज्यामिति (Three Dimensional Geometry)","रैखिक प्रोग्रामन (Linear Programming)","प्रायिकता (Probability)"]},
  "Physics": {label:"अध्याय / इकाइयाँ",items:["वैद्युतस्थैतिकी (Electrostatics)","धारा विद्युत (Current Electricity)","धारा के चुंबकीय प्रभाव एवं चुंबकत्व (Magnetic Effects of Current and Magnetism)","विद्युतचुंबकीय प्रेरण एवं प्रत्यावर्ती धारा (EMI and AC)","विद्युतचुंबकीय तरंगें (Electromagnetic Waves)","प्रकाशिकी (Optics)","विकिरण तथा पदार्थ की द्वैत प्रकृति (Dual Nature)","परमाणु एवं नाभिक (Atoms and Nuclei)","इलेक्ट्रॉनिक युक्तियाँ (Electronic Devices)","संचार प्रणाली (Communication Systems)"]}
};
const allSubjects = ["Physics","Chemistry","Biology","Mathematics","English","Hindi","Urdu","Maithili","Sanskrit","Prakrit","Magahi","Bhojpuri","Arabic","Persian","Pali","Bangla","Agriculture","Computer Science","Multimedia & Web Technology","Business Studies","Entrepreneurship","Economics","Business Economics","Accountancy","Yoga & Physical Education","Music","Home Science","Philosophy","History","Political Science","Geography","Psychology","Sociology"];
if (subjectName && subjectName !== "English" && allSubjects.includes(subjectName)) {
  const section = document.createElement("section");
  section.className = "section syllabus-library";
  section.id = "syllabusLibrary";
  const data = syllabusMap[subjectName];
  const safe = value => String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const back = "stream.html?stream=" + encodeURIComponent(streamName);
  section.innerHTML = '<div class="section-heading"><div><div class="eyebrow">BSEB CLASS 12 · CHAPTER-WISE LIBRARY</div><h2>' + safe(subjectName) + ' — ' + (data ? safe(data.label) : 'अध्याय एवं टॉपिक्स') + '</h2><p class="section-subtitle">किसी अध्याय/टॉपिक को चुनकर उसी के practice tests देखें।</p></div><span class="count-pill">' + (data ? data.items.length + " topics" : "Index being verified") + '</span></div>' +
    (data ? '<div class="syllabus-grid">' + data.items.map((item,index) => '<a class="syllabus-card" href="subject.html?stream=' + encodeURIComponent(streamName) + '&subject=' + encodeURIComponent(subjectName) + '&topic=' + encodeURIComponent(item) + '"><span class="syllabus-number">' + String(index+1).padStart(2,"0") + '</span><strong>' + safe(item) + '</strong><span class="syllabus-open">Open topic →</span></a>').join("") + '</div><p class="syllabus-note">' + safe(data.note) + '</p>' : '');
  const tests = document.getElementById("tests");
  if (tests) tests.parentNode.insertBefore(section, tests);
}
