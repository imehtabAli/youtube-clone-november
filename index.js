// ================= SIDEBAR =================
const sidebar = document.getElementById("sidebar");
const menuBtn = document.querySelector(".menu-icon");
let sidebarOpen = false;

menuBtn.addEventListener("click", () => {
    sidebar.classList.toggle("active");
    sidebarOpen = sidebar.classList.contains("active");
});

document.addEventListener("click", (e) => {
    const clickedInsideSidebar = sidebar.contains(e.target);
    const clickedMenuBtn = menuBtn.contains(e.target);

    if (!clickedInsideSidebar && !clickedMenuBtn) {
        if (sidebarOpen) {
            sidebar.classList.remove("active");
            sidebarOpen = false;
            e.stopPropagation();
            return;
        }
    }
});

// ================= API =================

let API_KEY = `AIzaSyBnP1zPX2yGs5hVMhEs2LcO_lGOkFZe634`;
let baseUrl = `https://www.googleapis.com/youtube/v3`;

async function fetchChannelDetails(CHANNEL_ID) {
    let url = `${baseUrl}/channels?part=snippet,statistics&id=${CHANNEL_ID}&maxResults=10&key=${API_KEY}`;
    let response = await fetch(url);
    let channelDetails = await response.json();
    return channelDetails;
}

// ================= HOME DATA =================

let homeNextPageToken = "";
let isHomeLoading = false;


async function fetchVideosData(pageToken="") {
if (isHomeLoading) return;
    isHomeLoading = true;

    let url = `${baseUrl}/videos?part=snippet,contentDetails,statistics,status&chart=mostPopular&regionCode=IN&videoEmbeddable=true&type=video&maxResults=30&pageToken=${pageToken}&key=${API_KEY}`;

    let response = await fetch(url);
    let homeVideoSuggestions = await response.json();
    homeNextPageToken = homeVideoSuggestions.nextPageToken || "";
    isHomeLoading = false;
    homeVideoSuggestions.items.sort(() => Math.random() - 0.5);
    addDetailsToDom(homeVideoSuggestions);
}

fetchVideosData();

// window.addEventListener("scroll", () => {
//     const { scrollTop, scrollHeight, clientHeight } = document.documentElement;

//     if (scrollTop + clientHeight >= scrollHeight - 200) {
//         if (!isHomeLoading && !currentSearchQuery) {
//     fetchVideosData(homeNextPageToken || "");
// }
//     }
// });


const container = document.querySelector('.video-container');

// ================= HOME PAGE DOM RENDER =================

async function addDetailsToDom(homeVideoSuggestions) {

    homeVideoSuggestions.items.forEach(async (video) => {

        if (!video.status.embeddable) return;

        let card = document.createElement("div");
        card.className = "home-card";
        card.dataset.id = video.id;


        const thumb = video.snippet.thumbnails.high?.url
                   || video.snippet.thumbnails.medium?.url
                   || video.snippet.thumbnails.default.url;

        card.innerHTML = `
            <div class="top">
                <div class="thumbnail-wrapper">
                    <img src="${thumb}" loading="lazy" alt="thumbnail">
                    <span class="duration">${formatDuration(video.contentDetails?.duration || "PT0M0S")}</span> 
                </div>
            </div>

            <div class="bottom">
                <h3 class="title">${video.snippet.title}</h3>
                <p class="channel">${video.snippet.channelTitle}</p>
                <p class="meta">${formatViews(video.statistics?.viewCount || 0)} • ${formatPublishedAt(video.snippet.publishedAt)}</p>
            </div>
        `;

        container.appendChild(card);
    });
}


let nextPageToken = "";
let currentSearchQuery = "";
let isLoading = false;

// ================= SEARCH =================

const searchInput = document.querySelector('#search');
const searchButton = document.querySelector('.search-btn');

searchButton.addEventListener('click', ()=> {
    if(searchInput.value.trim() !== ""){
        container.innerHTML = "";
        let searchQuery = searchInput.value;
        getSearchData(searchQuery);
    }
    else{
        alert("Enter some data to search!")
    }
});

async function getSearchData(searchQuery, pageToken = ""){
    if (isLoading) return;
    isLoading = true;

    currentSearchQuery = searchQuery;

    let url = `${baseUrl}/search?part=snippet&type=video&q=${searchQuery}&maxResults=10&&pageToken=${pageToken}&key=${API_KEY}`;
    let response = await fetch(url);
    let searchData = await response.json();

    nextPageToken = searchData.nextPageToken || "";
    isLoading = false;

    let videoIds = searchData.items
        .filter(item => item.id.videoId)
        .map(item => item.id.videoId)
        .join(",");
        
    let detailUrl = `${baseUrl}/videos?part=snippet,contentDetails,statistics&id=${videoIds}&key=${API_KEY}`;
    let detailRes = await fetch(detailUrl);
    let fullDetails = await detailRes.json();

    addSearchDataOntoCards(fullDetails);
}

// ================= INFINITE SCROLL =================

// window.addEventListener("scroll", () => {
//     const { scrollTop, scrollHeight, clientHeight } = document.documentElement;

//     if (scrollTop + clientHeight >= scrollHeight - 200) {
//         // near bottom
//         if (!isLoading && nextPageToken && currentSearchQuery) {
//             getSearchData(currentSearchQuery, nextPageToken);
//         }
//     }
// });

window.addEventListener("scroll", () => {
    const { scrollTop, scrollHeight, clientHeight } = document.documentElement;

    if (scrollTop + clientHeight < scrollHeight - 200) return;

    // SEARCH MODE
    if (currentSearchQuery) {
        if (!isLoading) {
            getSearchData(currentSearchQuery, nextPageToken || "");
        }
        return;
    }

    // HOME MODE
    if (!isHomeLoading) {
        fetchVideosData(homeNextPageToken || "");
    }
});




// ================= SEARCH DOM RENDER =================

function addSearchDataOntoCards(fullVideoData){

    fullVideoData.items.forEach((video) => {

        let card = document.createElement("div");
        card.className = "card";
        card.dataset.id = video.id;


        const thumb = video.snippet.thumbnails.high?.url
                   || video.snippet.thumbnails.medium?.url
                   || video.snippet.thumbnails.default.url;

        card.innerHTML = `
            <div class="top">
                <div class="searchThumbnail">
                    <img src="${thumb}" loading="lazy" alt="thumbnail">
                    <span class="duration">${formatDuration(video.contentDetails?.duration || "PT0M0S")}</span>
                </div>
            </div>

            <div class="bottom">
                <h3 class="title">${video.snippet.title}</h3>
                <p class="channel">${video.snippet.channelTitle}</p>
                <p class="meta">${formatViews(video.statistics?.viewCount || 0)} • ${formatPublishedAt(video.snippet.publishedAt)}</p>
            </div>
        `;

        container.appendChild(card);
    });
}


// ================= Video Data Pasring =================

container.addEventListener("click", (e) => {
    const card = e.target.closest(".home-card");
    if (!card) return;
    const videoId = card.dataset.id;
    window.location.href = `player.html?id=${videoId}`;
});

container.addEventListener("click", (e) => {
    const card = e.target.closest(".card");
    if (!card) return;
    const videoId = card.dataset.id;
    window.location.href = `player.html?id=${videoId}`;
});


// ================= Numbers Format Functions =================


function formatDuration(duration) {
    // Example input: "PT12M30S", "PT1H2M3S"
    let hours = 0, minutes = 0, seconds = 0;

    duration = duration.replace("PT", "");

    if (duration.includes("H")) {
        let hSplit = duration.split("H");
        hours = parseInt(hSplit[0]);
        duration = hSplit[1];
    }

    if (duration.includes("M")) {
        let mSplit = duration.split("M");
        minutes = parseInt(mSplit[0]);
        duration = mSplit[1];
    }

    if (duration.includes("S")) {
        seconds = parseInt(duration.split("S")[0]);
    }

    // Format to HH:MM:SS or MM:SS
    if (hours > 0) {
        return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    } else {
        return `${String(minutes).padStart(1, '0')}:${String(seconds).padStart(2, '0')}`;
    }
}

function formatViews(views) {
    views = Number(views);

    if (views >= 1_000_000_000) {
        return (views / 1_000_000_000).toFixed(1).replace(/\.0$/, '') + "B views";
    }
    if (views >= 1_000_000) {
        return (views / 1_000_000).toFixed(1).replace(/\.0$/, '') + "M views";
    }
    if (views >= 1_000) {
        return (views / 1_000).toFixed(1).replace(/\.0$/, '') + "K views";
    }
    return views + " views";
}

function formatPublishedAt(dateString) {
    const date = new Date(dateString);
    const now = new Date();
    const diff = (now - date) / 1000; // seconds

    const years = diff / (60 * 60 * 24 * 365);
    const months = diff / (60 * 60 * 24 * 30);
    const days = diff / (60 * 60 * 24);
    const hours = diff / (60 * 60);
    const minutes = diff / 60;

    if (years >= 1) return Math.floor(years) + " years ago";
    if (months >= 1) return Math.floor(months) + " months ago";
    if (days >= 1) return Math.floor(days) + " days ago";
    if (hours >= 1) return Math.floor(hours) + " hours ago";
    if (minutes >= 1) return Math.floor(minutes) + " minutes ago";

    return "just now";
}

//to format subs on watch page
function formatSubscribers(subCount) {
    return formatViews(subCount).replace("views", "subscribers");
}
