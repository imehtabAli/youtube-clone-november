let API_KEY = `AIzaSyBnP1zPX2yGs5hVMhEs2LcO_lGOkFZe634`;
let baseUrl = `https://www.googleapis.com/youtube/v3`;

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

// ========================
// STEP 1 — Read videoId
// ========================
const urlParams = new URLSearchParams(window.location.search);
const videoId = urlParams.get("id");

// Safety check
if (!videoId) {
    console.error("❌ No videoId found in the URL");
} else {
    console.log("✅ videoId:", videoId);
}


// ========================
// STEP 2 — Create embed URL
// ========================
const embedUrl = `https://www.youtube.com/embed/${videoId}?autoplay=1&mute=0`;
console.log("✅ embedUrl:", embedUrl);


// ========================
// STEP 3 — Insert iframe
// ========================
const videoWrapper = document.querySelector(".video-wrapper");

if (!videoWrapper) {
    console.error("❌ .video-wrapper NOT FOUND — check your HTML");
} else {
    videoWrapper.innerHTML = `
    <iframe 
        src="${embedUrl}"
        frameborder="0"
        allow="autoplay; encrypted-media; fullscreen"
        allowfullscreen
    ></iframe>
`;
}

// ================= Channel API =================

async function fetchChannelDetails(CHANNEL_ID) {
    let url = `${baseUrl}/channels?part=snippet,statistics&id=${CHANNEL_ID}&maxResults=10&key=${API_KEY}`;
    let response = await fetch(url);
    let channelDetails = await response.json();
    return channelDetails;
}


// =================Video Data API =================

async function fetchData(videoId) {
    let url = `${baseUrl}/videos?part=snippet,contentDetails,statistics&id=${videoId}&key=${API_KEY}`;
    let response = await fetch(url);
    let videoData = await response.json();
    const channelData = await fetchChannelDetails(videoData.items[0].snippet.channelId);
    addDataToPlayer(videoData, channelData);
}
fetchData(videoId);

let container = document.querySelector(".container");

function addDataToPlayer(videoData, channelData) {
    let innerData = `<p class="title">${videoData.items[0].snippet.title}</p>
    <div class="action-buttons">
    <div class="left">
    <img src="${channelData.items[0].snippet.thumbnails.default.url}" alt="logo">
    <span><p>${videoData.items[0].snippet.channelTitle}</p><p>${formatSubscribers(channelData.items[0].statistics.subscriberCount)}</p></span>
    <button>Subscribe</button>
    </div>
    <div class="right">
    <span>${formatViews(videoData.items[0].statistics.viewCount)}</span>
    <span>Dislike</span>
    <span>Share</span>
    </div>
    </div>
    <div class="description">${videoData.items[0].snippet.description}</div>`;
    container.innerHTML = innerData;
}

// =================Suggested Videos Data filling =================

async function fetchSuggestedVideos(videoId) {
    let url = `${baseUrl}/videos?part=snippet,contentDetails,statistics,status&chart=mostPopular&regionCode=IN&videoEmbeddable=true&type=video&maxResults=30&key=${API_KEY}`;
    let response = await fetch(url);
    let suggestedVideos = await response.json();
    suggestedVideos.items.sort(() => Math.random() - 0.5);
    renderSuggestedVideos(suggestedVideos);
}

fetchSuggestedVideos(videoId);


let relatedVideosContainer = document.querySelector('.related-videos');

function renderSuggestedVideos(suggestedVideos) {
    console.log(suggestedVideos);
    suggestedVideos.items.forEach((element) => {

        let suggestedCard = document.createElement("div");
        suggestedCard.className = "suggested-card";
        suggestedCard.dataset.id = element.id;

        const thumb = element.snippet.thumbnails.high?.url
            || element.snippet.thumbnails.medium?.url
            || element.snippet.thumbnails.default.url;

        const duration = formatDuration(element.contentDetails?.duration || "PT0M0S");

        suggestedCard.innerHTML = `
       <div class="suggested-thumb">
    <img src="${thumb}" loading="lazy" alt="thumbnail">
    <span class="duration-badge">${duration}</span>
</div>
        <div class="suggested-info">
        <p class="title">${element.snippet.title}</p>
        <p class="channel-title">${element.snippet.channelTitle}</p>
        <p class="meta">${formatViews(element.statistics?.viewCount || 0)} • ${formatPublishedAt(element.snippet.publishedAt)}</p>
        </div>`;
        relatedVideosContainer.appendChild(suggestedCard);
    })
}

relatedVideosContainer.addEventListener("click", (e) => {

    const card = e.target.closest(".suggested-card");
    console.log(card);
    if (!card) return;

    const videoId = card.dataset.id;
    window.location.href = `player.html?id=${videoId}`;
});

// ================= SEARCH =================

const searchInput = document.querySelector('#search');
const searchButton = document.querySelector('.search-btn');

searchButton.addEventListener('click', () => {
    if (searchInput.value.trim() !== "") {
        let searchQuery = searchInput.value;
        getSearchData(searchQuery);
    }
    else {
        alert("Enter some data to search!")
    }
});

async function getSearchData(searchQuery) {

    let url = `${baseUrl}/search?part=snippet&type=video&q=${searchQuery}&maxResults=10&key=${API_KEY}`;

    let response = await fetch(url);
    let searchData = await response.json();

    let videoIds = searchData.items
        .filter(item => item.id.videoId)
        .map(item => item.id.videoId)
        .join(",");

    let detailUrl = `${baseUrl}/videos?part=snippet,contentDetails,statistics&id=${videoIds}&key=${API_KEY}`;
    let detailRes = await fetch(detailUrl);
    let fullDetails = await detailRes.json();

    addSearchDataOntoCards(fullDetails);
}


// ================= SEARCH DOM RENDER =================
const sideContainer = document.querySelector(".related-videos");
function addSearchDataOntoCards(fullVideoData) {

    sideContainer.innerHTML = "";
    sideContainer.innerHTML = `<h2>Search Results</h2>`;
    fullVideoData.items.forEach((video) => {

        let card = document.createElement("div");
        card.className = "card";

        card.dataset.id = video.id;

        const thumb = video.snippet.thumbnails.high?.url
            || video.snippet.thumbnails.medium?.url
            || video.snippet.thumbnails.default.url;

        card.innerHTML = `
            <div class="top">
                <div class="thumbnail-wrapper-player">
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

        sideContainer.appendChild(card);
    });
}


sideContainer.addEventListener("click", (e) => {

    const card = e.target.closest(".card");
    console.log(card);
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




