/* MeetSync · shared experiment workspace */
const SUPABASE_URL = "https://azfbzhftqyomkywrdnlt.supabase.co";
const SUPABASE_KEY = "sb_publishable_vGmxv-ygatU03buivwC3NA_zZOiLKx1";
const sbClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
const STORAGE_KEY = "meetsync_v2_workspace";

const activities = [
  {
    id:"dinner", title:"Autumn dinner & games", category:"SOCIAL DINNER",
    date:"12 December · 6:30 PM", location:"Common Room, Building C",
    creator:"Morgan Chen", description:"An easy-going evening to catch up, share a meal and play a few games.",
    image:"photo-dinner", imageUrl:"https://raw.githubusercontent.com/Jyi709/Meetsync/main/Dinner.jpg",
    role:"Venue & guest support", tasks:["T001","T002","T003","T004","T005"]
  },
  {
    id:"picnic", title:"Campus winter picnic", category:"OUTDOOR SOCIAL",
    date:"15 December · 2:00 PM", location:"Campus Green",
    creator:"Alex Morgan", description:"A relaxed afternoon outdoors with warm drinks, simple games and time to meet new people.",
    image:"photo-picnic", imageUrl:"https://raw.githubusercontent.com/Jyi709/Meetsync/main/Campus%20picnic.jpg",
    role:"Set-up & supplies", tasks:["P001","P002"]
  },
  {
    id:"games", title:"Board game evening", category:"STUDENT COMMUNITY",
    date:"18 December · 7:00 PM", location:"Student Union, Room 2.14",
    creator:"Taylor Wong", description:"An informal board game night with a few familiar favourites and new games to try.",
    image:"photo-games", imageUrl:"https://raw.githubusercontent.com/Jyi709/Meetsync/main/Board%20game.jpg",
    role:"Materials & welcome desk", tasks:["G001","G002"]
  }
];

const starterTasks = [
  {id:"T001",activityId:"dinner",title:"Prepare the venue",note:"Arrange tables, chairs and the welcome area",due:"2026-12-12T15:30:00",priority:"High",status:"Not started",detail:"Prepare the Common Room according to the confirmed layout. Arrange tables and chairs, check the welcome area and report any venue issues to Morgan.",checklist:[["Check the confirmed room layout",false],["Arrange tables and chairs",false],["Prepare the welcome area",false]]},
  {id:"T002",activityId:"dinner",title:"Send activity reminders",note:"Share the confirmed event details with participants",due:"2026-12-12T12:00:00",priority:"Medium",status:"Not started",detail:"Send the creator-approved reminder to participants. Include the confirmed time, location and items they should bring. Do not change the activity details.",checklist:[["Review the participant contact list",false],["Use the approved reminder message",false],["Send reminders and record completion",false]]},
  {id:"T003",activityId:"dinner",title:"Collect approved supplies",note:"Organise the items on the supplied list",due:"2026-12-11T18:00:00",priority:"High",status:"Not started",detail:"Collect the supplies listed in the activity plan within the approved budget. Report unavailable items or price changes to Morgan before making substitutions.",checklist:[["Review the approved supplies list",false],["Check item availability",false],["Collect available supplies",false]]},
  {id:"T004",activityId:"dinner",title:"Prepare activity materials",note:"Check and organise games and shared materials",due:"2026-12-12T16:30:00",priority:"Low",status:"Not started",detail:"Check the games and shared materials provided for the activity. Organise them so they are ready for participants.",checklist:[["Check the materials list",false],["Collect the games and materials",true],["Organise materials for use",true]]},
  {id:"T005",activityId:"dinner",title:"Welcome participants",note:"Help participants find the room when they arrive",due:"2026-12-12T18:15:00",priority:"Medium",status:"Not started",detail:"Welcome participants at the Common Room entrance and guide them to the activity space. Submit a short completion update after the arrival period.",checklist:[["Check the arrival point",false],["Welcome arriving participants",true]]},
  {id:"P001",activityId:"picnic",title:"Prepare picnic supplies",note:"Collect the approved blankets, cups and activity kit",due:"2026-12-15T12:00:00",priority:"High",status:"Not started",detail:"Collect and organise the items on the creator's confirmed picnic supply list. Report unavailable items before making substitutions.",checklist:[["Review the approved supply list",false],["Collect blankets and cups",false],["Pack the activity kit",false]]},
  {id:"P002",activityId:"picnic",title:"Set up the picnic area",note:"Arrange the confirmed picnic space before guests arrive",due:"2026-12-15T13:15:00",priority:"Medium",status:"Not started",detail:"Set up the designated area at Campus Green using the confirmed layout. Check the space is tidy and ready for participants.",checklist:[["Check the allocated area",false],["Lay out blankets and seating",false],["Prepare the welcome point",false]]},
  {id:"G001",activityId:"games",title:"Check board game materials",note:"Make sure the selected games are complete and ready",due:"2026-12-18T17:00:00",priority:"Medium",status:"Not started",detail:"Check the games selected by the creator and make sure all pieces are present. Report missing items before the event.",checklist:[["Collect the selected games",false],["Check pieces and instructions",false],["Arrange games by table",false]]},
  {id:"G002",activityId:"games",title:"Prepare the welcome desk",note:"Set out the sign-in sheet and name labels",due:"2026-12-18T18:15:00",priority:"Low",status:"Not started",detail:"Prepare the welcome desk at the confirmed entrance. Use the sign-in sheet and name labels provided by the creator.",checklist:[["Collect sign-in materials",false],["Set out name labels",false]]}
];

function freshState(){return {tasks:structuredClone(starterTasks),submissions:[],issues:[],notifications:[
  {id:"N1",title:"Activity plan confirmed",message:"Morgan confirmed the Autumn dinner details. The plan is available in My activities.",time:"Today",read:false},
  {id:"N2",title:"New task assigned",message:"You have been assigned Prepare the venue.",time:"Today",read:false}
]};}
function loadState(){try{const saved=localStorage.getItem(STORAGE_KEY);if(saved){const parsed=JSON.parse(saved);if(parsed.tasks&&parsed.notifications)return parsed;}}catch(e){console.warn("Saved data could not be loaded.",e);}return freshState();}
let state=freshState(), selectedActivityId="dinner", activeTaskId=null, selectedTaskActivity="All", pendingEvidence=null, toastTimer=null;
let currentUser=null, currentProfile=null, authMode="create";
const syncedSubmissionIds=new Set(), syncedIssueIds=new Set();

const $ = selector => document.querySelector(selector);
const esc = value => String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const activityById = id => activities.find(activity=>activity.id===id);
const statusClass = status => status.toLowerCase().replaceAll(" ","-");
async function persist(){
  if(!currentUser)return;
  try{
    const progressRows=state.tasks.map(task=>({user_id:currentUser.id,task_id:task.id,status:task.status,checklist:task.checklist,updated_at:new Date().toISOString()}));
    const progressResult=await sbClient.from("task_progress").upsert(progressRows,{onConflict:"user_id,task_id"});
    if(progressResult.error)throw progressResult.error;
    const newSubmissions=state.submissions.filter(item=>!syncedSubmissionIds.has(item.id));
    if(newSubmissions.length){
      const rows=newSubmissions.map(item=>({legacy_id:item.id,user_id:currentUser.id,task_id:item.taskId,task_title:item.taskTitle,note:item.note,evidence_name:item.evidenceName||"",submitted_at:item.submittedAt,status:item.status||"Submitted"}));
      const result=await sbClient.from("submissions").insert(rows);if(result.error)throw result.error;
      newSubmissions.forEach(item=>syncedSubmissionIds.add(item.id));
    }
    const newIssues=state.issues.filter(item=>!syncedIssueIds.has(item.id));
    if(newIssues.length){
      const rows=newIssues.map(item=>({legacy_id:item.id,user_id:currentUser.id,task_id:item.taskId,task_title:item.taskTitle,type:item.type,message:item.message,created_at:item.createdAt,status:item.status||"Under review"}));
      const result=await sbClient.from("issues").insert(rows);if(result.error)throw result.error;
      newIssues.forEach(item=>syncedIssueIds.add(item.id));
    }
    if(state.notifications.length){
      const rows=state.notifications.map(item=>({legacy_id:item.id,user_id:currentUser.id,title:item.title,message:item.message,created_at:item.createdAt||new Date().toISOString(),read:!!item.read}));
      const result=await sbClient.from("notifications").upsert(rows,{onConflict:"user_id,legacy_id"});if(result.error)throw result.error;
    }
  }catch(error){console.error("Cloud save failed:",error);toast("Cloud save failed. Please try again.");}
}
function toast(message){const el=$("#toast");el.textContent=message;el.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove("show"),2500);}
function formatDate(value){const date=new Date(value);return Number.isNaN(date.getTime())?value:date.toLocaleString("en-GB",{day:"numeric",month:"short",hour:"numeric",minute:"2-digit"});}
function addNotice(title,message){state.notifications.unshift({id:"N"+Date.now(),title,message,time:"Just now",createdAt:new Date().toISOString(),read:false});}

function setAuthMode(mode){
  authMode=mode;
  const creating=mode==="create";
  $("#authCreateTab").classList.toggle("active",creating);
  $("#authLoginTab").classList.toggle("active",!creating);
  $("#inviteField").hidden=!creating;
  $("#authHeading").textContent=creating?"Welcome to MeetSync":"Welcome back";
  $("#authDescription").textContent=creating?"Create your collaborator account to continue.":"Log in to your workspace.";
  $("#identityContinue").textContent=creating?"Create account":"Log in";
  $("#identityPassword").autocomplete=creating?"new-password":"current-password";
}
function showAuthGate(message="",mode=authMode){ $("#authGate").hidden=false; $("#appShell").hidden=true; setAuthMode(mode); $("#authError").textContent=message; }
function hideAuthGate(){ $("#authGate").hidden=true; $("#appShell").hidden=false; }
function initials(name){return String(name||"").trim().split(/\s+/).slice(0,2).map(part=>part[0]||"").join("").toUpperCase()||"U";}
function setCurrentIdentity(name){
  $("#welcomeName").textContent=name;$("#topAvatar").textContent=initials(name);
  const hour=new Date().getHours();$("#welcomeGreeting").textContent=(hour<12?"Good morning":hour<18?"Good afternoon":"Good evening")+", ";
}
async function migrateLegacyData(){
  let legacy;try{legacy=JSON.parse(localStorage.getItem(STORAGE_KEY)||"null");}catch(_){legacy=null;}
  if(!legacy)return;
  const oldSubs=Array.isArray(legacy.submissions)?legacy.submissions:[];
  const oldIssues=Array.isArray(legacy.issues)?legacy.issues:[];
  if(oldSubs.length){const rows=oldSubs.map(item=>({legacy_id:"legacy-"+item.id,user_id:currentUser.id,task_id:item.taskId,task_title:item.taskTitle||"Archived task",note:item.note||"",evidence_name:item.evidenceName||"",submitted_at:item.submittedAt||new Date().toISOString(),status:item.status||"Submitted"}));const {error}=await sbClient.from("submissions").upsert(rows,{onConflict:"legacy_id",ignoreDuplicates:true});if(error)console.warn("Legacy submissions were not migrated:",error);}
  if(oldIssues.length){const rows=oldIssues.filter(item=>item.taskId).map(item=>({legacy_id:"legacy-"+item.id,user_id:currentUser.id,task_id:item.taskId,task_title:item.taskTitle||"Archived task",type:item.type||"Other",message:item.message||"",created_at:item.createdAt||new Date().toISOString(),status:item.status||"Under review"}));if(rows.length){const {error}=await sbClient.from("issues").upsert(rows,{onConflict:"legacy_id",ignoreDuplicates:true});if(error)console.warn("Legacy issues were not migrated:",error);}}
}
async function loadCloudState(){
  const [taskRes,subRes,issueRes,noticeRes,progressRes,profileRes]=await Promise.all([
    sbClient.from("tasks").select("*").order("id"),
    sbClient.from("submissions").select("*").eq("user_id",currentUser.id).order("submitted_at",{ascending:false}),
    sbClient.from("issues").select("*").eq("user_id",currentUser.id).order("created_at",{ascending:false}),
    sbClient.from("notifications").select("*").eq("user_id",currentUser.id).order("created_at",{ascending:false}),
    sbClient.from("task_progress").select("task_id,status,checklist").eq("user_id",currentUser.id),
    sbClient.from("profiles").select("id,display_name").eq("id",currentUser.id)
  ]);
  for(const result of [taskRes,subRes,issueRes,noticeRes,progressRes,profileRes])if(result.error)throw result.error;

  const progressByTask=Object.fromEntries((progressRes.data||[]).map(row=>[row.task_id,row]));
  state.tasks=(taskRes.data||[]).map(row=>{const progress=progressByTask[row.id];const savedStatus=progress?.status||"Not started";const status=savedStatus==="Completed"||savedStatus==="Complete"||savedStatus==="Submitted"?"Complete":savedStatus==="Blocked"?"In progress":savedStatus;return {id:row.id,activityId:row.activity_id,title:row.title,note:row.note,due:row.due,priority:row.priority,status:["Not started","In progress","Complete"].includes(status)?status:"Not started",detail:row.detail,checklist:progress?.checklist||(starterTasks.find(item=>item.id===row.id)?.checklist||[]).map(item=>[item[0],false])};});
  state.submissions=(subRes.data||[]).map(row=>({id:row.legacy_id||row.id,user_id:row.user_id,taskId:row.task_id,taskTitle:row.task_title,note:row.note,evidenceName:row.evidence_name,submittedAt:row.submitted_at,status:row.status}));
  state.issues=(issueRes.data||[]).map(row=>({id:row.legacy_id||row.id,user_id:row.user_id,taskId:row.task_id,taskTitle:row.task_title,type:row.type,message:row.message,createdAt:row.created_at,status:row.status}));
  state.notifications=(noticeRes.data||[]).map(row=>({id:row.legacy_id||row.id,title:row.title,message:row.message,time:formatDate(row.created_at),createdAt:row.created_at,read:row.read}));
  state.submissions.forEach(item=>syncedSubmissionIds.add(item.id));state.issues.forEach(item=>syncedIssueIds.add(item.id));
  if(!state.notifications.length){state.notifications=[{id:"N1",title:"Workspace ready",message:"Your experiment workspace is connected and ready to use.",time:"Just now",createdAt:new Date().toISOString(),read:false}];await persist();}
}
async function enterWorkspace(user,profile){
  currentUser=user;currentProfile=profile;setCurrentIdentity(profile.display_name);
  await migrateLegacyData();await loadCloudState();hideAuthGate();render();
  const hash=location.hash.replace("#","");if(hash&&document.getElementById(hash+"Page"))setPage(hash);
}
async function initialize(){
  showAuthGate("", "create");
  const {data,error}=await sbClient.auth.getSession();
  if(error){showAuthGate(error.message,"create");return;}
  if(!data.session)return;
  currentUser=data.session.user;
  const {data:profile,error:profileError}=await sbClient.from("profiles").select("id,display_name,username").eq("id",currentUser.id).maybeSingle();
  if(profileError){showAuthGate(profileError.message,"create");return;}
  if(profile?.username){
    try{await enterWorkspace(currentUser,profile);}catch(err){showAuthGate("Unable to load workspace: "+err.message,"create");}
    return;
  }
  const legacyName=profile?.display_name||currentUser.user_metadata?.display_name||"";
  $("#identityName").value=legacyName;
  showAuthGate("Upgrade this existing workspace account here to keep its task progress, submissions and issue reports.","create");
}
function normalizeUsername(name){return String(name||"").normalize("NFKC").trim().toLocaleLowerCase("en-US").replace(/\s+/g," ");}
async function usernameEmail(name){
  const bytes=new TextEncoder().encode(normalizeUsername(name));
  const digest=await crypto.subtle.digest("SHA-256",bytes);
  const hex=Array.from(new Uint8Array(digest)).map(byte=>byte.toString(16).padStart(2,"0")).join("");
  return "u-"+hex+"@accounts.meetsync.invalid";
}
$("#authCreateTab").addEventListener("click",()=>{$("#authError").textContent="";setAuthMode("create");});
$("#authLoginTab").addEventListener("click",()=>{$("#authError").textContent="";setAuthMode("login");});
$("#identityForm").addEventListener("submit",async event=>{
  event.preventDefault();
  const name=$("#identityName").value.trim();
  const password=$("#identityPassword").value;
  if(name.length<2||name.length>40){$("#authError").textContent="Use a name between 2 and 40 characters.";return;}
  if(password.length<8){$("#authError").textContent="Password must contain at least 8 characters.";return;}
  const button=$("#identityContinue");
  button.disabled=true;button.textContent=authMode==="create"?"Creating…":"Logging in…";$("#authError").textContent="";
  try{
    let authResult;
    if(authMode==="create"){
      const inviteCode=$("#inviteCode").value.trim();
      if(!inviteCode){throw new Error("Enter the invitation code.");}
      const {data:sessionData,error:sessionError}=await sbClient.auth.getSession();
      if(sessionError)throw sessionError;
      const headers={"Content-Type":"application/json","apikey":SUPABASE_KEY};
      if(sessionData.session?.access_token)headers.Authorization="Bearer "+sessionData.session.access_token;
      const response=await fetch(SUPABASE_URL+"/functions/v1/account-auth",{
        method:"POST",headers,
        body:JSON.stringify({action:"register",inviteCode,name,password})
      });
      const result=await response.json();
      if(!response.ok)throw new Error(result.error||"Unable to create account.");
      if(sessionData.session)await sbClient.auth.signOut({scope:"local"});
      setAuthMode("login");
      $("#identityPassword").value="";
      $("#inviteCode").value="";
      $("#authError").textContent="Account created successfully. Please log in with your name and password.";
      return;
    }else{
      const email=await usernameEmail(name);
      authResult=await sbClient.auth.signInWithPassword({email,password});
    }
    if(authResult.error)throw authResult.error;
    const user=authResult.data.user;
    const {data:profile,error:profileError}=await sbClient.from("profiles").select("id,display_name,username").eq("id",user.id).single();
    if(profileError)throw profileError;
    await enterWorkspace(user,profile);
  }catch(error){
    console.error(error);
    $("#authError").textContent=authMode==="login"?"Name or password is incorrect.":error.message;
  }finally{
    button.disabled=false;button.textContent=authMode==="create"?"Create account":"Log in";
  }
});

function setPage(name){document.querySelectorAll(".page-section").forEach(section=>section.classList.remove("active-page"));const page=$("#"+name+"Page");if(page)page.classList.add("active-page");document.querySelectorAll(".nav-link").forEach(link=>link.classList.toggle("active",link.dataset.page===name));const crumbLabel=({activities:"My Activities",activityDetail:"My Activities",tasks:"My Tasks",submissions:"Submission History",issues:"Issue Reports",notifications:"Notifications"})[name]||"";$("#crumbPage").textContent=crumbLabel;$("#crumbPage").hidden=!crumbLabel;$("#crumbSeparator").hidden=!crumbLabel;window.scrollTo({top:0,behavior:"smooth"});}
function goTo(name){location.hash=name==="activityDetail"?"activity-detail":name;setPage(name);}
function render(){
  renderDashboard();renderActivities();renderTasks();renderSubmissions();renderIssues();renderNotifications();renderNavCounts();
}
function renderNavCounts(){
  $("#activityNavCount").textContent=activities.length;
  $("#taskNavCount").textContent=state.tasks.filter(task=>task.status!=="Complete").length;
  const unreadCount=state.notifications.filter(item=>!item.read).length;
  $("#notificationNavCount").textContent=unreadCount;
  const notificationButton=$("#topNotifications");
  notificationButton.classList.toggle("has-unread",unreadCount>0);
  notificationButton.querySelector(".notification-dot").hidden=unreadCount===0;
  notificationButton.setAttribute("aria-label",unreadCount?`Open notifications, ${unreadCount} unread`:"Open notifications");
}
function tasksForActivity(id){return state.tasks.filter(task=>task.activityId===id);}
function renderDashboard(){
  const current=activityById(selectedActivityId)||activities[0];
  $("#featuredTitle").textContent=current.title;$("#featuredDescription").textContent=current.description;
  $("#featuredDate").textContent=current.date;$("#featuredLocation").textContent=current.location;
  const total=state.tasks.length,done=state.tasks.filter(task=>task.status==="Complete").length;
  const progress=total?Math.round(done/total*100):0;
  $("#totalStat").textContent=total;$("#progressText").textContent=`${done} of ${total} complete`;
  $("#progressBar").style.width=progress+"%";
  $("#inProgressStat").textContent=state.tasks.filter(task=>task.status==="In progress").length;
  const dueSoon=state.tasks.filter(task=>task.status!=="Complete"&&new Date(task.due)-Date.now()<48*3600000).length;
  $("#attentionStat").textContent=dueSoon;
  const statuses=["Not started","In progress","Complete"];
  const colours={"Not started":"#aeb9a7","In progress":"#d3a16f","Complete":"#789572"};
  $("#statusChart").innerHTML=statuses.map(status=>{const count=state.tasks.filter(task=>task.status===status).length;return `<div class="bar-row"><span>${status}</span><div class="bar-track"><span style="width:${count/(total||1)*100}%;background:${colours[status]}"></span></div><b>${count}</b></div>`;}).join("");
  $("#chartLegend").innerHTML=statuses.map(status=>`<span><i style="background:${colours[status]}"></i>${status}</span>`).join("");
  const deadlines=state.tasks.filter(task=>task.status!=="Complete").sort((a,b)=>new Date(a.due)-new Date(b.due)).slice(0,3);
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
  $("#taskList").innerHTML=filtered.map(task=>`<article class="task-row"><span class="task-mark ${task.status==="Complete"?"done":""}">${task.status==="Complete"?"✓":"↗"}</span><div><div class="task-title">${esc(task.title)}</div><div class="task-note">${esc(activityById(task.activityId)?.title)} · ${esc(task.note)}</div></div><span class="task-due">◷ ${formatDate(task.due)}</span><span class="priority priority-${task.priority.toLowerCase()}">${task.priority}</span><span class="status-pill status-${statusClass(task.status)}">${esc(task.status)}</span><button class="task-open" data-task-open="${task.id}">View ↗</button></article>`).join("");
  $("#taskEmpty").hidden=filtered.length>0;
}
function updateTaskStatusBadge(task){
  $("#taskStatusBadge").className=`status-pill status-${statusClass(task.status)}`;
  $("#taskStatusBadge").textContent=task.status;
}
function readTaskChecklist(task){
  document.querySelectorAll("#taskChecklist [data-check]").forEach(input=>{
    task.checklist[Number(input.dataset.check)][1]=input.checked;
  });
}
function openTask(id){
  const task=state.tasks.find(item=>item.id===id);
  if(!task)return;
  activeTaskId=id;
  // Opening an assigned task starts work; progress is then saved per collaborator.
  if(task.status==="Not started"){
    task.status="In progress";
    persist();
  }
  $("#taskModalTitle").textContent=task.title;
  $("#taskModalDescription").textContent=task.detail;
  $("#taskDeadline").textContent="Due "+formatDate(task.due);
  $("#taskPriority").textContent=task.priority+" priority";
  updateTaskStatusBadge(task);
  const isCompleted=task.status==="Complete";
  $("#taskChecklist").innerHTML=task.checklist.map((item,index)=>
    `<label class="check-item"><input type="checkbox" data-check="${index}" ${item[1]?"checked":""} ${isCompleted?"disabled":""}><span>${esc(item[0])}</span></label>`
  ).join("");
  $("#taskWorkflowNote").textContent=isCompleted
    ?"This task is complete. Your submission is available in Submission History."
    :"Tick off each item as you work. Save your progress and return later, or mark the task complete when everything is done.";
  $("#saveTaskProgress").hidden=isCompleted;
  $("#submitTaskCompletion").hidden=isCompleted;
  $("#taskDialog").showModal();
}
function closeTaskDialog(){
  $("#taskDialog").close();
}
$("#saveTaskProgress").addEventListener("click",()=>{
  const task=state.tasks.find(item=>item.id===activeTaskId);
  if(!task)return;
  readTaskChecklist(task);
  if(task.status==="Not started")task.status="In progress";
  updateTaskStatusBadge(task);
  persist();
  $("#taskDialog").close();
  render();
  toast("Progress saved. You can continue later.");
});
$("#submitTaskCompletion").addEventListener("click",()=>{
  const task=state.tasks.find(item=>item.id===activeTaskId);
  if(!task)return;
  readTaskChecklist(task);
  const allDone=task.checklist.length>0&&task.checklist.every(item=>item[1]);
  if(!allDone){
    toast("Complete every checklist item before submitting.");
    return;
  }
  const alreadySubmitted=state.submissions.some(item=>item.taskId===task.id&&item.user_id===currentUser.id);
  if(!alreadySubmitted){
    const completedItems=task.checklist.map(item=>item[0]);
    state.submissions.unshift({
      id:"S"+Date.now(),
      user_id:currentUser.id,
      taskId:task.id,
      taskTitle:task.title,
      note:"Completed: "+completedItems.join("; "),
      evidenceName:"",
      submittedAt:new Date().toISOString(),
      status:"Not started"
    });
  }
  task.status="Complete";
  addNotice("Task completed",`${task.title} has been completed and submitted.`);
  persist();
  $("#taskDialog").close();
  render();
  toast("Task completed and submitted.");
});
function fillTaskOptions(selector,includeSubmitted=false,includeAll=false){
  const options=state.tasks.filter(task=>includeAll||task.status!=="Complete");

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
  state.issues.unshift({id:"I"+Date.now(),user_id:currentUser.id,taskId:task.id,taskTitle:task.title,type:$("#issueType").value,message,createdAt:new Date().toISOString(),status:"Under review"});
  addNotice("Issue report sent",`Your report about ${task.title} has been recorded.`);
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
  state.submissions.unshift({id:"S"+Date.now(),user_id:currentUser.id,taskId:task.id,taskTitle:task.title,note,evidenceName:pendingEvidence?.name||"",submittedAt:new Date().toISOString(),status:"Not started"});
  task.status="In progress";addNotice("Task submitted",`Your update for ${task.title} has been recorded.`);
  persist();$("#submissionDialog").close();render();toast("Your submission has been saved.");
});
function renderSubmissions(){
  const mySubmissions=state.submissions.filter(item=>item.user_id===currentUser?.id);
  $("#submissionList").innerHTML=mySubmissions.length?mySubmissions.map(item=>`<article class="record-item"><div class="record-icon">↥</div><div class="record-body"><strong>${esc(item.taskTitle)}</strong><p>${esc(item.note)}</p><small>${formatDate(item.submittedAt)} · ${item.evidenceName?"Attachment: "+esc(item.evidenceName):"No attachment"}</small></div><span class="status-pill status-submitted">Submitted</span></article>`).join(""):'<div class="empty-inline">No submissions yet. Completed work will appear here.</div>';
}
function renderIssues(){
  $("#issueList").innerHTML=state.issues.length?state.issues.map(item=>`<article class="record-item"><div class="record-icon">⚑</div><div class="record-body"><strong>${esc(item.taskTitle)} · ${esc(item.type)}</strong><p>${esc(item.message)}</p><small>${formatDate(item.createdAt)}</small></div><span class="status-pill status-blocked">${esc(item.status)}</span></article>`).join(""):'<div class="empty-inline">No issues reported. If something blocks your work, you can let the creator know here.</div>';
}
function renderNotifications(){
  $("#notificationList").innerHTML=state.notifications.length?state.notifications.map(item=>`<button type="button" class="record-item notification-item ${item.read?"record-read":"notification-unread"}" data-notification-open="${esc(item.id)}" aria-label="${esc(item.title)}${item.read?", read":", unread"}"><span class="record-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/></svg></span><span class="record-body"><strong>${esc(item.title)}</strong><span class="notification-message">${esc(item.message)}</span><small>${esc(item.time)}</small></span><span class="${item.read?"read-label":"unread-label"}">${item.read?"Read":"Unread"}</span></button>`).join("") :`<div class="empty-inline">You're all caught up.</div>`;
}
async function openNotification(id){
  const item=state.notifications.find(notification=>String(notification.id)===String(id));
  if(!item)return;
  $("#notificationDialogTitle").textContent=item.title;
  $("#notificationDialogMessage").textContent=item.message;
  $("#notificationDialogTime").textContent=item.time;
  $("#notificationDialog").showModal();
  if(!item.read){
    item.read=true;
    renderNotifications();
    renderNavCounts();
    await persist();
  }
}
document.addEventListener("click",event=>{
  const nav=event.target.closest("[data-page]");if(nav){event.preventDefault();goTo(nav.dataset.page);}
  const goto=event.target.closest("[data-goto]");if(goto){event.preventDefault();goTo(goto.dataset.goto);}
  const activity=event.target.closest("[data-activity-open]");if(activity)openActivity(activity.dataset.activityOpen);
  const task=event.target.closest("[data-task-open]");if(task)openTask(task.dataset.taskOpen);
  const notification=event.target.closest("[data-notification-open]");if(notification)openNotification(notification.dataset.notificationOpen);
});
$("#viewFeatured").addEventListener("click",()=>openActivity(selectedActivityId));
$("#backToActivities").addEventListener("click",()=>goTo("activities"));
$("#taskSearch").addEventListener("input",renderTasks);$("#statusFilter").addEventListener("change",renderTasks);
$("#clearActivityFilter").addEventListener("click",()=>{selectedTaskActivity="All";renderTasks();});
$("#reportButton").addEventListener("click",openIssue);$("#sidebarReport").addEventListener("click",openIssue);
$("#topNotifications").addEventListener("click",()=>goTo("notifications"));
$("#markReadButton").addEventListener("click",async()=>{state.notifications.forEach(item=>item.read=true);renderNotifications();renderNavCounts();await persist();toast("Notifications marked as read.");});
function closeProfileMenu(){
  $("#profileMenu").hidden=true;
  $("#topAvatar").setAttribute("aria-expanded","false");
}
function prepareProfileDialog(){
  $("#profileMenu").hidden=true;
  $("#topAvatar").setAttribute("aria-expanded","false");
}
function openMyInfo(){
  $("#myInfoName").value=currentProfile?.display_name||"";
  $("#myInfoError").textContent="";
  prepareProfileDialog();
  $("#myInfoDialog").showModal();
}
function openChangePassword(){
  ["changeCurrentPassword","changeNewPassword","changeConfirmPassword"].forEach(id=>$("#"+id).value="");
  $("#changePasswordError").textContent="";
  prepareProfileDialog();
  $("#changePasswordDialog").showModal();
}
function closeProfileMenu(){
  $("#profileMenu").hidden=true;
  $("#topAvatar").setAttribute("aria-expanded","false");
}
$("#topAvatar").addEventListener("click",event=>{
  event.stopPropagation();
  const menu=$("#profileMenu");
  menu.hidden=!menu.hidden;
  $("#topAvatar").setAttribute("aria-expanded",String(!menu.hidden));
});
$("#profileMenuMyInfo").addEventListener("click",openMyInfo);
$("#profileMenuPassword").addEventListener("click",openChangePassword);
async function logOut(){
  closeProfileMenu();
  const {error}=await sbClient.auth.signOut();
  if(error){toast("Unable to log out. Please try again.");return;}
  currentUser=null;currentProfile=null;location.hash="";
  $("#myInfoDialog").close();$("#changePasswordDialog").close();
  showAuthGate();
  $("#identityName").value="";$("#identityPassword").value="";$("#inviteCode").value="";
  $("#identityName").focus();
}
$("#profileMenuLogout").addEventListener("click",logOut);
document.addEventListener("click",event=>{
  if(!event.target.closest(".profile-menu-wrap"))closeProfileMenu();
});
document.addEventListener("keydown",event=>{
  if(event.key==="Escape")closeProfileMenu();
});
$("#myInfoForm").addEventListener("submit",async event=>{
  event.preventDefault();const name=$("#myInfoName").value.trim();
  if(name.length<2||name.length>40){$("#myInfoError").textContent="Use a name between 2 and 40 characters.";return;}
  const save=$("#saveMyInfo");save.disabled=true;save.textContent="Saving…";$("#myInfoError").textContent="";
  try{
    const {data,error}=await sbClient.from("profiles").update({display_name:name}).eq("id",currentUser.id).select("id,display_name,username").single();
    if(error)throw error;currentProfile=data;setCurrentIdentity(data.display_name);$("#myInfoDialog").close();toast("Your profile has been updated.");
  }catch(error){$("#myInfoError").textContent=error.code==="23505"?"This name is already in use. Choose another name.":error.message;}
  finally{save.disabled=false;save.textContent="Save changes";}
});
$("#updatePasswordButton").addEventListener("click",async()=>{
  const currentPassword=$("#changeCurrentPassword").value;
  const newPassword=$("#changeNewPassword").value;
  const confirmPassword=$("#changeConfirmPassword").value;
  const errorBox=$("#changePasswordError");
  const button=$("#updatePasswordButton");
  errorBox.textContent="";
  if(!currentPassword){errorBox.textContent="Enter your current password.";return;}
  if(newPassword.length<8||newPassword.length>72){errorBox.textContent="New password must contain 8–72 characters.";return;}
  if(newPassword!==confirmPassword){errorBox.textContent="The new passwords do not match.";return;}
  if(newPassword===currentPassword){errorBox.textContent="Choose a password different from your current one.";return;}
  button.disabled=true;button.textContent="Updating…";
  try{
    const loginEmail=await usernameEmail(currentProfile.username||currentProfile.display_name);
    const {error:verifyError}=await sbClient.auth.signInWithPassword({email:loginEmail,password:currentPassword});
    if(verifyError)throw new Error("Current password is incorrect.");
    const {error:updateError}=await sbClient.auth.updateUser({password:newPassword});
    if(updateError)throw updateError;
    $("#changePasswordDialog").close();
    toast("Your password has been updated.");
  }catch(error){errorBox.textContent=error.message||"Unable to update password.";}
  finally{button.disabled=false;button.textContent="Update password";}
});

document.querySelectorAll("[data-close]").forEach(button=>button.addEventListener("click",()=>$("#"+button.dataset.close).close()));
initialize();
