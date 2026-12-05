/* MeetSync 2.0
   Front-end demonstration only. Activity plans are read-only for co-organisers.
   All updates are saved in this browser with LocalStorage.
*/
const STORAGE_KEY = "meetsync_v2_workspace";

const activities = [
  {
    id:"dinner", title:"Autumn dinner & games", category:"SOCIAL DINNER",
    date:"12 December · 6:30 PM", location:"Common Room, Building C",
    creator:"Morgan Chen", description:"An easy-going evening to catch up, share a meal and play a few games.",
    image:"photo-dinner", imageUrl:"https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1100&q=85",
    role:"Venue & guest support", tasks:["T001","T002","T003","T004","T005"]
  },
  {
    id:"picnic", title:"Campus winter picnic", category:"OUTDOOR SOCIAL",
    date:"15 December · 2:00 PM", location:"Campus Green",
    creator:"Alex Morgan", description:"A relaxed afternoon outdoors with warm drinks, simple games and time to meet new people.",
    image:"photo-picnic", imageUrl:"https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&w=1100&q=85",
    role:"Set-up & supplies", tasks:["P001","P002"]
  },
  {
    id:"games", title:"Board game evening", category:"STUDENT COMMUNITY",
    date:"18 December · 7:00 PM", location:"Student Union, Room 2.14",
    creator:"Taylor Wong", description:"An informal board game night with a few familiar favourites and new games to try.",
    image:"photo-games", imageUrl:"https://images.unsplash.com/photo-1610890716171-6b1bb98ffd09?auto=format&fit=crop&w=1100&q=85",
    role:"Materials & welcome desk", tasks:["G001","G002"]
  }
];

const starterTasks = [
  {id:"T001",activityId:"dinner",title:"Prepare the venue",note:"Arrange tables, chairs and the welcome area",due:"2026-12-12T15:30:00",priority:"High",status:"In progress",detail:"Prepare the Common Room according to the confirmed layout. Arrange tables and chairs, check the welcome area and report any venue issues to Morgan.",checklist:[["Check the confirmed room layout",true],["Arrange tables and chairs",false],["Prepare the welcome area",false]]},
  {id:"T002",activityId:"dinner",title:"Send activity reminders",note:"Share the confirmed event details with participants",due:"2026-12-12T12:00:00",priority:"Medium",status:"Assigned",detail:"Send the creator-approved reminder to participants. Include the confirmed time, location and items they should bring. Do not change the activity details.",checklist:[["Review the participant contact list",false],["Use the approved reminder message",false],["Send reminders and record completion",false]]},
  {id:"T003",activityId:"dinner",title:"Collect approved supplies",note:"Organise the items on the supplied list",due:"2026-12-11T18:00:00",priority:"High",status:"Blocked",detail:"Collect the supplies listed in the activity plan within the approved budget. Report unavailable items or price changes to Morgan before making substitutions.",checklist:[["Review the approved supplies list",true],["Check item availability",false],["Collect available supplies",false]]},
  {id:"T004",activityId:"dinner",title:"Prepare activity materials",note:"Check and organise games and shared materials",due:"2026-12-12T16:30:00",priority:"Low",status:"Completed",detail:"Check the games and shared materials provided for the activity. Organise them so they are ready for participants.",checklist:[["Check the materials list",true],["Collect the games and materials",true],["Organise materials for use",true]]},
  {id:"T005",activityId:"dinner",title:"Welcome participants",note:"Help participants find the room when they arrive",due:"2026-12-12T18:15:00",priority:"Medium",status:"Submitted",detail:"Welcome participants at the Common Room entrance and guide them to the activity space. Submit a short completion update after the arrival period.",checklist:[["Check the arrival point",true],["Welcome arriving participants",true]]},
  {id:"P001",activityId:"picnic",title:"Prepare picnic supplies",note:"Collect the approved blankets, cups and activity kit",due:"2026-12-15T12:00:00",priority:"High",status:"Assigned",detail:"Collect and organise the items on the creator's confirmed picnic supply list. Report unavailable items before making substitutions.",checklist:[["Review the approved supply list",false],["Collect blankets and cups",false],["Pack the activity kit",false]]},
  {id:"P002",activityId:"picnic",title:"Set up the picnic area",note:"Arrange the confirmed picnic space before guests arrive",due:"2026-12-15T13:15:00",priority:"Medium",status:"Assigned",detail:"Set up the designated area at Campus Green using the confirmed layout. Check the space is tidy and ready for participants.",checklist:[["Check the allocated area",false],["Lay out blankets and seating",false],["Prepare the welcome point",false]]},
  {id:"G001",activityId:"games",title:"Check board game materials",note:"Make sure the selected games are complete and ready",due:"2026-12-18T17:00:00",priority:"Medium",status:"In progress",detail:"Check the games selected by the creator and make sure all pieces are present. Report missing items before the event.",checklist:[["Collect the selected games",true],["Check pieces and instructions",false],["Arrange games by table",false]]},
  {id:"G002",activityId:"games",title:"Prepare the welcome desk",note:"Set out the sign-in sheet and name labels",due:"2026-12-18T18:15:00",priority:"Low",status:"Assigned",detail:"Prepare the welcome desk at the confirmed entrance. Use the sign-in sheet and name labels provided by the creator.",checklist:[["Collect sign-in materials",false],["Set out name labels",false]]}
];

function freshState(){return {tasks:structuredClone(starterTasks),submissions:[],issues:[],notifications:[
  {id:"N1",title:"Activity plan confirmed",message:"Morgan confirmed the Autumn dinner details. The plan is available in My activities.",time:"Today",read:false},
  {id:"N2",title:"New task assigned",message:"You have been assigned Prepare the venue.",time:"Today",read:false}
]};}
function loadState(){try{const saved=localStorage.getItem(STORAGE_KEY);if(saved){const parsed=JSON.parse(saved);if(parsed.tasks&&parsed.notifications)return parsed;}}catch(e){console.warn("Saved data could not be loaded.",e);}return freshState();}
let state=loadState(), selectedActivityId="dinner", activeTaskId=null, selectedTaskActivity="All", pendingEvidence=null, toastTimer=null;

const $ = selector => document.querySelector(selector);
const esc = value => String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const activityById = id => activities.find(activity=>activity.id===id);
const statusClass = status => status.toLowerCase().replaceAll(" ","-");
function persist(){try{localStorage.setItem(STORAGE_KEY,JSON.stringify(state));}catch(error){toast("Browser storage is full. Please remove a large attachment.");}}
function toast(message){const el=$("#toast");el.textContent=message;el.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove("show"),2500);}
function formatDate(value){const date=new Date(value);return Number.isNaN(date.getTime())?value:date.toLocaleString("en-GB",{day:"numeric",month:"short",hour:"numeric",minute:"2-digit"});}
function addNotice(title,message){state.notifications.unshift({id:"N"+Date.now(),title,message,time:"Just now",read:false});}
function setPage(name){document.querySelectorAll(".page-section").forEach(section=>section.classList.remove("active-page"));const page=$("#"+name+"Page");if(page)page.classList.add("active-page");document.querySelectorAll(".nav-link").forEach(link=>link.classList.toggle("active",link.dataset.page===name));$("#crumbPage").textContent=({dashboard:"Dashboard",activities:"My activities",activityDetail:"Activity details",tasks:"My tasks",submissions:"Submission History",issues:"Issue reports",notifications:"Notifications"})[name]||"Dashboard";window.scrollTo({top:0,behavior:"smooth"});}
function goTo(name){location.hash=name==="activityDetail"?"activity-detail":name;setPage(name);}
function render(){
  renderDashboard();renderActivities();renderTasks();renderSubmissions();renderIssues();renderNotifications();renderNavCounts();
}
function renderNavCounts(){
  $("#activityNavCount").textContent=activities.length;
  $("#taskNavCount").textContent=state.tasks.filter(task=>task.status!=="Completed").length;
  $("#notificationNavCount").textContent=state.notifications.filter(item=>!item.read).length;
}
function tasksForActivity(id){return state.tasks.filter(task=>task.activityId===id);}
function renderDashboard(){
  const current=activityById(selectedActivityId)||activities[0];
  $("#featuredTitle").textContent=current.title;$("#featuredDescription").textContent=current.description;
  $("#featuredDate").textContent=current.date;$("#featuredLocation").textContent=current.location;
  const total=state.tasks.length,done=state.tasks.filter(task=>task.status==="Completed").length;
  const progress=total?Math.round(done/total*100):0;
  $("#totalStat").textContent=total;$("#progressText").textContent=`${done} of ${total} completed`;
  $("#progressBar").style.width=progress+"%";
  $("#inProgressStat").textContent=state.tasks.filter(task=>task.status==="In progress").length;
  const blocked=state.tasks.filter(task=>task.status==="Blocked").length;
  const dueSoon=state.tasks.filter(task=>!["Completed","Submitted"].includes(task.status)&&new Date(task.due)-Date.now()<48*3600000).length;
  $("#attentionStat").textContent=blocked+dueSoon;
  const statuses=["Assigned","In progress","Blocked","Submitted","Completed"];
  const colours={Assigned:"#aeb9a7","In progress":"#d3a16f",Blocked:"#c97d68",Submitted:"#8299a9",Completed:"#789572"};
  $("#statusChart").innerHTML=statuses.map(status=>{const count=state.tasks.filter(task=>task.status===status).length;return `<div class="bar-row"><span>${status}</span><div class="bar-track"><span style="width:${count/(total||1)*100}%;background:${colours[status]}"></span></div><b>${count}</b></div>`;}).join("");
  $("#chartLegend").innerHTML=statuses.map(status=>`<span><i style="background:${colours[status]}"></i>${status}</span>`).join("");
  const deadlines=state.tasks.filter(task=>!["Completed","Submitted"].includes(task.status)).sort((a,b)=>new Date(a.due)-new Date(b.due)).slice(0,3);
  $("#deadlineList").innerHTML=deadlines.length?deadlines.map(task=>`<button class="deadline-item" data-task-open="${task.id}"><span class="deadline-marker"></span><span class="deadline-copy"><strong>${esc(task.title)}</strong><small>${formatDate(task.due)}</small></span><span class="status-pill status-${statusClass(task.status)}">${esc(task.status)}</span></button>`).join(""):'<div class="empty-inline">Nothing urgent at the moment.</div>';
  $("#dashboardActivities").innerHTML=activities.map(activity=>`<button class="mini-activity" data-activity-open="${activity.id}"><span class="mini-thumb ${activity.image}"></span><span><strong>${esc(activity.title)}</strong><small>${esc(activity.date)}</small></span></button>`).join("");
}
function renderActivities(){
  $("#activityCountLabel").textContent=`${activities.length} assigned activities`;
  $("#activityGrid").innerHTML=activities.map(activity=>`<article class="activity-card">
    <div class="activity-cover ${activity.image}"><span class="activity-cover-label">${activity.category}</span></div>
    <div class="activity-card-body"><div class="activity-card-head"><div><h3>${esc(activity.title)}</h3></div><span class="activity-date">${esc(activity.date.split("·")[0].trim())}</span></div>
    <p>${esc(activity.description)}</p>
    <div class="activity-meta"><span>⌖ ${esc(activity.location)}</span><span>☷ ${tasksForActivity(activity.id).length} assigned tasks</span></div>
    <div class="activity-card-foot"><span class="creator-credit">Planned by <strong>${esc(activity.creator)}</strong></span><button class="text-action" data-activity-open="${activity.id}">View details ↗</button></div></div></article>`).join("");
}
function openActivity(id){
  const activity=activityById(id);if(!activity)return;selectedActivityId=id;
  $("#activityDetail").innerHTML=`<div class="detail-hero"><div class="detail-cover ${activity.image}"></div><div class="detail-copy"><span class="section-label">${activity.category} · CONFIRMED PLAN</span><h2>${esc(activity.title)}</h2><p>${esc(activity.description)}</p><div class="detail-facts"><div>▦ <strong>${esc(activity.date)}</strong></div><div>⌖ <strong>${esc(activity.location)}</strong></div><div>♙ <span>Activity creator: <strong>${esc(activity.creator)}</strong></span></div><div>☷ <span>Your role: <strong>${esc(activity.role)}</strong></span></div></div><button class="button button-dark" id="showActivityTasks">View my tasks ↗</button></div></div>
    <div class="content-panel detail-task-panel"><div class="panel-heading"><div><span class="section-label">YOUR RESPONSIBILITIES</span><h3>Tasks for this activity</h3></div><span class="count-note">${tasksForActivity(id).length} tasks</span></div><div class="record-list">${tasksForActivity(id).map(task=>`<article class="record-item"><div class="record-icon">☷</div><div class="record-body"><strong>${esc(task.title)}</strong><p>${esc(task.note)}</p></div><span class="status-pill status-${statusClass(task.status)}">${esc(task.status)}</span><button class="text-action" data-task-open="${task.id}">Open ↗</button></article>`).join("")}</div></div>
    <div class="read-only-note"><span>⌑</span><div><strong>Activity details are managed by the creator</strong><p>Venue, date, budget and activity arrangements are provided as confirmed information. Your workspace is for execution and progress updates.</p></div></div>`;
  goTo("activityDetail");
  $("#showActivityTasks").addEventListener("click",()=>{selectedTaskActivity=id;$("#selectedActivityName").textContent=activity.title;goTo("tasks");renderTasks();});
}
function renderTasks(){
  const query=$("#taskSearch").value.trim().toLowerCase(),status=$("#statusFilter").value;
  const filtered=state.tasks.filter(task=>(selectedTaskActivity==="All"||task.activityId===selectedTaskActivity)&&(status==="All"||task.status===status)&&(`${task.title} ${task.note} ${task.detail}`).toLowerCase().includes(query));
  $("#selectedActivityName").textContent=selectedTaskActivity==="All"?"All activities":activityById(selectedTaskActivity)?.title||"All activities";
  $("#taskList").innerHTML=filtered.map(task=>`<article class="task-row"><span class="task-mark ${task.status==="Completed"?"done":""}">${task.status==="Completed"?"✓":task.status==="Blocked"?"!":"↗"}</span><div><div class="task-title">${esc(task.title)}</div><div class="task-note">${esc(activityById(task.activityId)?.title)} · ${esc(task.note)}</div></div><span class="task-due">◷ ${formatDate(task.due)}</span><span class="priority priority-${task.priority.toLowerCase()}">${task.priority}</span><span class="status-pill status-${statusClass(task.status)}">${esc(task.status)}</span><button class="task-open" data-task-open="${task.id}">View ↗</button></article>`).join("");
  $("#taskEmpty").hidden=filtered.length>0;
}
function openTask(id){
  const task=state.tasks.find(item=>item.id===id);if(!task)return;activeTaskId=id;
  $("#taskModalTitle").textContent=task.title;$("#taskModalDescription").textContent=task.detail;
  $("#taskStatus").value=task.status;$("#taskDeadline").textContent="Due "+formatDate(task.due);$("#taskPriority").textContent=task.priority+" priority";
  $("#taskStatusBadge").className=`status-pill status-${statusClass(task.status)}`;$("#taskStatusBadge").textContent=task.status;
  $("#taskChecklist").innerHTML=task.checklist.map((item,index)=>`<label class="check-item"><input type="checkbox" data-check="${index}" ${item[1]?"checked":""}><span>${esc(item[0])}</span></label>`).join("");
  $("#taskDialog").showModal();
}

$("#taskForm").addEventListener("submit",event=>{
  event.preventDefault();

  const task=state.tasks.find(item=>item.id===activeTaskId);
  if(!task)return;

  const previous=task.status;
  const selectedStatus=$("#taskStatus").value;

  // Save checklist progress
  document.querySelectorAll("#taskChecklist [data-check]").forEach(input=>{
    task.checklist[Number(input.dataset.check)][1]=input.checked;
  });

  if(selectedStatus==="Submitted"){

    // Create a submission record
    const alreadySubmitted=state.submissions.some(
      item=>item.taskId===task.id
    );

    if(!alreadySubmitted){
      const completedItems=task.checklist
        .filter(item=>item[1])
        .map(item=>item[0]);

      const note=completedItems.length
        ? "Completed: "+completedItems.join("; ")
        : task.note;

      state.submissions.unshift({
        id:"S"+Date.now(),
        taskId:task.id,
        taskTitle:task.title,
        note:note,
        evidenceName:"",
        submittedAt:new Date().toISOString(),
        status:"Submitted"
      });
    }

    // Submission means the task is completed
    task.status="Completed";

    addNotice(
      "Task completed and submitted",
      `${task.title} has been completed and sent to the activity creator.`
    );

  }else{

    task.status=selectedStatus;

    if(previous!==task.status){
      addNotice(
        "Task status updated",
        `${task.title} is now ${task.status}.`
      );
    }
  }

  persist();
  $("#taskDialog").close();
  render();

  toast(
    selectedStatus==="Submitted"
      ? "Your work has been submitted."
      : "Your task update has been saved."
  );
});
function fillTaskOptions(selector,includeSubmitted=false,includeAll=false){
  const options=state.tasks.filter(task=>
    includeAll ||
    (includeSubmitted
      ? task.status!=="Completed"
      : !["Completed","Submitted"].includes(task.status))
  );

  $(selector).innerHTML=options.map(task=>
    `<option value="${task.id}">${esc(task.title)} · ${esc(activityById(task.activityId)?.title)} · ${esc(task.status)}</option>`
  ).join("")||'<option value="">No eligible tasks</option>';
}
function openIssue(){
  fillTaskOptions("#issueTask", false, true);
  $("#issueText").value="";
  $("#issueDialog").showModal();
}
$("#issueForm").addEventListener("submit",event=>{
  event.preventDefault();const task=state.tasks.find(item=>item.id===$("#issueTask").value),message=$("#issueText").value.trim();if(!task||!message)return;
  state.issues.unshift({id:"I"+Date.now(),taskId:task.id,taskTitle:task.title,type:$("#issueType").value,message,createdAt:new Date().toISOString(),status:"Under review"});
  task.status="Blocked";addNotice("Issue report sent",`Your report about ${task.title} has been recorded.`);
  persist();$("#issueDialog").close();render();toast("Issue report recorded.");
});
function openSubmission(){fillTaskOptions("#submissionTask",true);$("#submissionNote").value="";$("#evidenceFile").value="";$("#evidencePreview").textContent="";pendingEvidence=null;$("#submissionDialog").showModal();}
$("#evidenceFile").addEventListener("change",event=>{
  const file=event.target.files[0];pendingEvidence=null;$("#evidencePreview").textContent="";if(!file)return;
  if(file.size>1000000){toast("Choose a file smaller than 1 MB.");event.target.value="";return;}
  const reader=new FileReader();reader.onload=()=>{pendingEvidence={name:file.name,data:reader.result};$("#evidencePreview").textContent="Attached: "+file.name;};reader.readAsDataURL(file);
});
$("#submissionForm").addEventListener("submit",event=>{
  event.preventDefault();const task=state.tasks.find(item=>item.id===$("#submissionTask").value),note=$("#submissionNote").value.trim();if(!task||!note)return;
  state.submissions.unshift({id:"S"+Date.now(),taskId:task.id,taskTitle:task.title,note,evidenceName:pendingEvidence?.name||"",submittedAt:new Date().toISOString(),status:"Submitted"});
  task.status="Submitted";addNotice("Task submitted",`Your update for ${task.title} has been recorded.`);
  persist();$("#submissionDialog").close();render();toast("Your submission has been saved.");
});
function renderSubmissions(){
  $("#submissionList").innerHTML=state.submissions.length?state.submissions.map(item=>`<article class="record-item"><div class="record-icon">↥</div><div class="record-body"><strong>${esc(item.taskTitle)}</strong><p>${esc(item.note)}</p><small>${formatDate(item.submittedAt)} · ${item.evidenceName?"Attachment: "+esc(item.evidenceName):"No attachment"}</small></div><span class="status-pill status-submitted">Submitted</span></article>`).join(""):'<div class="empty-inline">No submissions yet. Completed work will appear here.</div>';
}
function renderIssues(){
  $("#issueList").innerHTML=state.issues.length?state.issues.map(item=>`<article class="record-item"><div class="record-icon">⚑</div><div class="record-body"><strong>${esc(item.taskTitle)} · ${esc(item.type)}</strong><p>${esc(item.message)}</p><small>${formatDate(item.createdAt)}</small></div><span class="status-pill status-blocked">${esc(item.status)}</span></article>`).join(""):'<div class="empty-inline">No issues reported. If something blocks your work, you can let the creator know here.</div>';
}
function renderNotifications(){
  $("#notificationList").innerHTML=state.notifications.length?state.notifications.map(item=>`<article class="record-item ${item.read?"record-read":""}"><div class="record-icon">♧</div><div class="record-body"><strong>${esc(item.title)}</strong><p>${esc(item.message)}</p><small>${esc(item.time)}</small></div><span class="${item.read?"read-label":"unread-label"}">${item.read?"Read":"New"}</span></article>`).join("") :`<div class="empty-inline">You're all caught up.</div>`;
}
document.addEventListener("click",event=>{
  const nav=event.target.closest("[data-page]");if(nav){event.preventDefault();goTo(nav.dataset.page);}
  const goto=event.target.closest("[data-goto]");if(goto){event.preventDefault();goTo(goto.dataset.goto);}
  const activity=event.target.closest("[data-activity-open]");if(activity)openActivity(activity.dataset.activityOpen);
  const task=event.target.closest("[data-task-open]");if(task)openTask(task.dataset.taskOpen);
});
$("#viewFeatured").addEventListener("click",()=>openActivity(selectedActivityId));
$("#backToActivities").addEventListener("click",()=>goTo("activities"));
$("#taskSearch").addEventListener("input",renderTasks);$("#statusFilter").addEventListener("change",renderTasks);
$("#clearActivityFilter").addEventListener("click",()=>{selectedTaskActivity="All";renderTasks();});
$("#reportButton").addEventListener("click",openIssue);$("#sidebarReport").addEventListener("click",openIssue);
$("#topNotifications").addEventListener("click",()=>goTo("notifications"));
$("#markReadButton").addEventListener("click",()=>{state.notifications.forEach(item=>item.read=true);persist();renderNotifications();renderNavCounts();toast("Notifications marked as read.");});
$("#finishTestButton").addEventListener("click",()=>{
  const confirmed=window.confirm(
    "Finish this test? All changes made during this session will be cleared."
  );

  if(!confirmed)return;

  localStorage.removeItem(STORAGE_KEY);

  window.location.hash="dashboard";
  window.location.reload();
});
document.querySelectorAll("[data-close]").forEach(button=>button.addEventListener("click",()=>$("#"+button.dataset.close).close()));
render();
