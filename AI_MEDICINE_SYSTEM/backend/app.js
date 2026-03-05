async function add(){
let name=document.getElementById("name").value;
let time=document.getElementById("time").value;

await fetch("/add",{
method:"POST",
headers:{"Content-Type":"application/json"},
body:JSON.stringify({name,time})
});

alert("Added!");
}

/* PDF Upload */

async function upload(){
let file=document.getElementById("pdf").files[0];
let formData=new FormData();
formData.append("pdf",file);

await fetch("/upload",{
method:"POST",
body:formData
});

alert("Uploaded");
}

/* PUSH NOTIFICATION */

if('serviceWorker' in navigator){
    navigator.serviceWorker.register("sw.js");
}

if(Notification.permission === "default"){
    Notification.requestPermission();
}

// Reminder Checker
setInterval(async ()=>{

    let now = new Date();
    let current = now.getHours()+":"+String(now.getMinutes()).padStart(2,'0');

    let res = await fetch("http://localhost:3000/med-list");
    let meds = await res.json();

    meds.forEach(m=>{
        if(m.time === current){

            new Notification("Medicine Reminder",{
                body:"Take "+m.name
            });
        }
    });

},60000);
