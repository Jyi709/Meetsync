MeetSync — Co-organiser Workspace

Scope: Co-organiser interface only. The Creator appears only as the activity planner/task assigner. There is no Creator dashboard, role switcher, or planning editor.

Run: keep index.html, styles.css and app.js in one folder, then open index.html in a modern browser. No backend or build step is required.

Features: dashboard; task search and status/priority filters; task details and checklist; Assigned/In progress/Blocked/Submitted/Completed states; submission notes and optional evidence preview; issue reporting; notifications; LocalStorage persistence.

Limitations: all records are stored locally in the browser. Submissions and reports are simulated and are not sent to a real Creator/server. Evidence files are limited to 1.2 MB. Front-end restrictions are interaction-level role boundaries, not server-side security. Reset by running localStorage.removeItem("meetsync_coorganiser_v2") in browser developer tools.
