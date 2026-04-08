/************************************************
 * 1. INITIALIZATION
 ************************************************/
var map = L.map('map', { zoomControl: false }).setView([27.2298, 78.0138], 18);

L.tileLayer('https://{s}.google.com/vt/lyrs=s,h&x={x}&y={y}&z={z}', {
    subdomains: ['mt0', 'mt1', 'mt2', 'mt3'],
    maxZoom: 22
}).addTo(map);

var allLandmarks = [];
var geoJsonLayer = null;
var userLatLng = null;
var userMarker = null;
var routingControl = null;

/************************************************
 * 2. CUSTOM ICONS
 ************************************************/
function getIcon(amenity) {
    let color = 'blue';
    let iconClass = 'fa-location-dot';

    if (amenity === 'Gate') { color = '#d93025'; iconClass = 'fa-door-open'; }
    else if (amenity === 'Lab') { color = '#188038'; iconClass = 'fa-flask'; }
    else if (amenity === 'Toilet') { color = '#a142f4'; iconClass = 'fa-restroom'; }
    else if (amenity === 'Workshop') { color = '#f4b400'; iconClass = 'fa-wrench'; }
    else if (amenity === 'Office') { color = '#1a73e8'; iconClass = 'fa-briefcase'; }
    else if (amenity === 'Library') { color = '#e37400'; iconClass = 'fa-book'; }

    return L.divIcon({
        className: 'custom-div-icon',
        html: `<div style="background:${color};width:30px;height:30px;border-radius:50%;display:flex;align-items:center;justify-content:center;color:white;">
               <i class="fa-solid ${iconClass}"></i></div>`,
        iconSize: [50, 50],
        iconAnchor: [20, 30]
    });
}

/************************************************
 * 3. LOAD ROADS
 ************************************************/
fetch("data/rooms.geojson")
.then(res => res.json())
.then(data => {
    L.geoJSON(data, {
        style: { color: "#ffeb3b", weight: 4, opacity: 0.8, dashArray: '5,10' }
    }).addTo(map);
});

/************************************************
 * 4. LOAD LANDMARKS
 ************************************************/
fetch("data/Landmark.geojson")
.then(res => res.json())
.then(data => {
    geoJsonLayer = L.geoJSON(data, {
        pointToLayer: (f, latlng) => {
            return L.marker(latlng, { icon: getIcon(f.properties.amenity) });
        },
        onEachFeature: (f, l) => {
            l.bindTooltip(f.properties.name);
            l.on('click', () => openPanel(f.properties, l.getLatLng()));
        }
    }).addTo(map);
});


/************************************************
 * 5. SEARCH  (FIXED — ONLY THIS PART CHANGED)
 ************************************************/
const searchInput = document.getElementById('searchInput');
const searchResults = document.getElementById('searchResults');

searchInput.addEventListener('input', () => {

    const term = searchInput.value.toLowerCase();
    searchResults.innerHTML = "";

    if (!term || !geoJsonLayer){
        searchResults.style.display = "none";
        return;
    }

    let found = false;

    geoJsonLayer.eachLayer(marker => {

        if(!marker.getTooltip()) return;

        const name = marker.getTooltip().getContent().toLowerCase();

        if (name.includes(term)) {

            found = true;

            const div = document.createElement("div");
            div.className = "search-item";
            div.innerText = marker.getTooltip().getContent();

            div.onclick = () => {
                map.setView(marker.getLatLng(), 20);
                openPanel({ name: marker.getTooltip().getContent() }, marker.getLatLng());
                searchResults.style.display = "none";
            };

            searchResults.appendChild(div);
        }
    });

    searchResults.style.display = found ? "block" : "none";
});


/************************************************
 * 6. PANEL
 ************************************************/
let selectedDestination=null;

function openPanel(props,latlng){
    selectedDestination=latlng;
    infoTitle.innerText=props.name;
    infoPanel.classList.add("active");
}

window.closePanel=()=>infoPanel.classList.remove("active");

/************************************************
 * 7. NAVIGATION
 ************************************************/
navigateBtn.onclick=function(){
    if(!userLatLng||!selectedDestination){
        showAlert("GPS missing","alert-error");
        return;
    }

    if(routingControl) map.removeControl(routingControl);

    routingControl=L.Routing.control({
        waypoints:[L.latLng(userLatLng),selectedDestination],
        createMarker:()=>null
    }).addTo(map);
};

/************************************************
 * 8. GPS
 ************************************************/
locateBtn.onclick=()=>userLatLng&&map.setView(userLatLng,19);

navigator.geolocation.watchPosition(p=>{
    userLatLng=[p.coords.latitude,p.coords.longitude];
    if(!userMarker) userMarker=L.marker(userLatLng).addTo(map);
    else userMarker.setLatLng(userLatLng);
});

/************************************************
 * ALERT SYSTEM
 ************************************************/
function showAlert(msg,type){
    const box=document.getElementById("customAlert");
    box.innerText=msg;
    box.className="custom-alert show "+type;
    setTimeout(()=>box.classList.remove("show"),2500);
}

/************************************************
 * LOGIN SYSTEM (FINAL FIXED 🔥)
 ************************************************/

let currentRole = 'student';
let isLoginMode = true;

window.setRole = role => {
    currentRole = role;
    btnStudent.classList.toggle("active", role === "student");
    btnTeacher.classList.toggle("active", role === "teacher");
    studentExtra.style.display = role === "student" ? "block" : "none";
    teacherExtra.style.display = role === "teacher" ? "block" : "none";
};

window.toggleAuthMode = () => {
    isLoginMode = !isLoginMode;
    formTitle.innerText = isLoginMode ? "User Login" : "New Registration";
    mainSubmitBtn.innerText = isLoginMode ? "Login" : "Register";
};

authForm.onsubmit = e => {
    e.preventDefault();

    // 🔥 FIX: lowercase for matching
    const name = userName.value.trim().toLowerCase();
    const password = userPass.value.trim();

    if (!name || !password) {
        showAlert("Fill all fields", "alert-error");
        return;
    }

    if (!isLoginMode) {
        // 🔥 REGISTER
        fetch("http://localhost:5000/register", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                name,
                password,
                role: currentRole,
                rollNo: stdRoll.value || "",
                department: tcrDept.value || stdFaculty.value || ""
            })
        })
        .then(res => res.text())
        .then(data => {
            console.log("REGISTER RESPONSE:", data);

            if (data.toLowerCase().includes("success")) {
                showAlert(data, "alert-success");
                toggleAuthMode();
            } else {
                showAlert(data, "alert-error");
            }
        })
        .catch(err => {
            console.error(err);
            showAlert("Server error ❌", "alert-error");
        });

    } else {
        // 🔥 LOGIN
        fetch("http://localhost:5000/login", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                name,
                password,
                role: currentRole
            })
        })
        .then(res => res.text())
        .then(data => {
            console.log("LOGIN RESPONSE:", data);

            if (data.toLowerCase().includes("success")) {
                loginOverlay.style.display = "none";
                showAlert("Login success", "alert-success");

                if (currentRole === "teacher") {
                    teacherControls.style.display = "flex";
                }
            } else {
                showAlert(data, "alert-error");
            }
        })
        .catch(err => {
            console.error(err);
            showAlert("Server error ❌", "alert-error");
        });
    }
};

/************************************************
 * TEACHER CONTROLS
 ************************************************/
studentMenuBtn.onclick=()=>studentPanel.classList.toggle("active");

let editMode=false;

/************************************************
 * MODAL EDIT SYSTEM
 ************************************************/
let activeMarker=null;

const editModal=document.getElementById("editModal");
const editInput=document.getElementById("editLandmarkInput");

saveLandmarkBtn.onclick=()=>{
    if(!activeMarker) return;
    activeMarker.bindTooltip(editInput.value);
    showAlert("Updated","alert-success");
    editModal.classList.remove("active");
};

deleteLandmarkBtn.onclick=()=>{
    map.removeLayer(activeMarker);
    editModal.classList.remove("active");
    showAlert("Deleted","alert-error");
};

cancelEditBtn.onclick=()=>editModal.classList.remove("active");

/************************************************
 * ENABLE EDIT MODE
 ************************************************/
function enableEditing(enable){
    geoJsonLayer.eachLayer(m=>{
        if(enable){
            m.dragging.enable();
            m.on("click",()=>openEditor(m));
        }else{
            m.dragging.disable();
        }
    });
}

function openEditor(marker){
    activeMarker=marker;
    editInput.value=marker.getTooltip().getContent();
    editModal.classList.add("active");
}

/************************************************
 * ADD NEW LANDMARK
 ************************************************/
map.on("click",e=>{
    if(!editMode) return;

    const m=L.marker(e.latlng,{
        icon:getIcon("Lab"),
        draggable:true
    }).addTo(map);

    m.bindTooltip("New Landmark");
    m.on("click",()=>openEditor(m));
    showAlert("New landmark added","alert-success");
});

/************************************************
 * EDIT BUTTON
 ************************************************/
editLandmarkBtn.onclick=()=>{
    editMode=!editMode;
    enableEditing(editMode);

    if(editMode){
        editLandmarkBtn.style.background="#1a73e8";
        editLandmarkBtn.style.color="white";
        showAlert("Edit mode ON","alert-info");
    }else{
        editLandmarkBtn.style.background="white";
        editLandmarkBtn.style.color="#1a73e8";
        showAlert("Edit mode OFF","alert-info");
    }
};
