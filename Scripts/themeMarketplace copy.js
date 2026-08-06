(function () {

const STORAGE_KEY = "sharedThemes";
const FAVORITES_KEY = "favoriteThemes";
const THEME_TABLE = "user_themes";

const statusEl = document.getElementById("marketplaceStatus");
const themeListEl = document.getElementById("themeList");
const uploadInput = document.getElementById("themeUpload");
const applyButton = document.getElementById("applySharedTheme");
const backButton = document.getElementById("backToSettings");

const searchInput = document.getElementById("themeSearch");
const sortSelect = document.getElementById("sortThemes");

const featuredTitle =
    document.querySelector(".featured-text h2");

const featuredDescription =
    document.querySelector(".featured-text p");

const featuredButton =
    document.getElementById("applyFeaturedTheme");

const filterButtons =
    [...document.querySelectorAll(".filterButton")];

let themes = [];
let filteredThemes = [];
let selectedTheme = null;
let currentCategory = "All Themes";

function setStatus(message,error=false){

    if(!statusEl)return;

    statusEl.textContent = message;

    statusEl.className =
        `settings-status ${error ? "error":"success"}`;

}

function getStoredThemes(){

    try{

        return JSON.parse(
            localStorage.getItem(STORAGE_KEY)
        ) || [];

    }catch{

        return [];

    }

}

function saveStoredThemes(list){

    localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(list)
    );

}

function getFavorites(){

    try{

        return JSON.parse(
            localStorage.getItem(FAVORITES_KEY)
        ) || [];

    }catch{

        return [];

    }

}

function saveFavorites(list){

    localStorage.setItem(
        FAVORITES_KEY,
        JSON.stringify(list)
    );

}

function isFavorite(theme){

    const favs = getFavorites();

    return favs.includes(
        theme.id || theme.name
    );

}

function toggleFavorite(theme){

    const key =
        theme.id || theme.name;

    let favs = getFavorites();

    if(favs.includes(key))
        favs = favs.filter(x=>x!==key);

    else
        favs.push(key);

    saveFavorites(favs);

    renderThemes(filteredThemes);

}

function themeCategory(theme) {
    return theme?.category || "Other";
}

function randomMetadata(theme){

    if(theme.rating)
        return;

    const seed =
        (theme.name || "").length;

    theme.rating =
        (4 + ((seed%10)/10)).toFixed(1);

    theme.downloads =
        Math.floor(
            Math.random()*30000
        )+100;

}

function updateFeatured(){

    if(!themes.length)
        return;

    let best =
        [...themes]
        .sort((a,b)=>
            b.downloads-a.downloads
        )[0];

    if(!best)
        best = themes[0];

    featuredTitle.textContent =
        best.name;

    featuredDescription.textContent =
        `${best.author || "Anonymous"} • ⭐ ${best.rating}`;

    featuredButton.onclick=()=>{

        applyTheme(
            best.css,
            best.name
        );

    };

}

/* ===========================================
   Theme Cards
=========================================== */

function renderThemes(list){

    if(!themeListEl) return;

    filteredThemes = list;

    themeListEl.innerHTML = "";

    if(!list.length){

        const empty=document.createElement("p");

        empty.className="empty";

        empty.textContent="No themes match your search.";

        themeListEl.appendChild(empty);

        return;

    }

    list.forEach(theme=>{

        randomMetadata(theme);

        const card=document.createElement("div");
        card.className="theme-card";

        if(selectedTheme &&
            (selectedTheme.id||selectedTheme.name)
            ===
            (theme.id||theme.name))

            card.classList.add("active");

        /* ---------------- Preview ---------------- */

        const preview=document.createElement("div");
        preview.className="theme-preview";

        preview.style.background=
            createPreviewBackground(theme.css);

        /* ---------------- Body ---------------- */

        const body=document.createElement("div");
        body.className="theme-card-body";

        const title=document.createElement("h3");
        title.textContent=theme.name || "Untitled Theme";

        const author=document.createElement("p");
        author.textContent=
            "by " + (theme.author || "Anonymous");

        const category=document.createElement("p");
        category.textContent=
            "Category: " +
            themeCategory(theme);

        const rating=document.createElement("div");
        rating.className="theme-rating";

        rating.textContent=
            "⭐ " + theme.rating;

        const downloads=document.createElement("div");
        downloads.className="theme-downloads";

        downloads.textContent=
            theme.downloads.toLocaleString()
            + " downloads";

        /* ---------------- Favorite ---------------- */

        const favorite=document.createElement("button");

        favorite.className="favoriteButton";

        favorite.textContent=
            isFavorite(theme)
            ? "❤️"
            : "🤍";

        favorite.onclick=(e)=>{

            e.stopPropagation();

            toggleFavorite(theme);

        };

        /* ---------------- Actions ---------------- */

        const actions=document.createElement("div");

        actions.className="theme-actions";

        const previewBtn=document.createElement("button");
        previewBtn.textContent="Preview";

        previewBtn.onclick=(e)=>{

            e.stopPropagation();

            applyTheme(
                theme.css,
                theme.name
            );

        };

        const applyBtn=document.createElement("button");
        applyBtn.textContent="Apply";

        applyBtn.onclick=(e)=>{

            e.stopPropagation();

            selectedTheme=theme;

            applyTheme(
                theme.css,
                theme.name
            );

            renderThemes(filteredThemes);

        };

        const downloadBtn=document.createElement("button");
        downloadBtn.textContent="Download";

        downloadBtn.onclick=(e)=>{

            e.stopPropagation();

            downloadTheme(theme);

        };

        actions.appendChild(previewBtn);
        actions.appendChild(applyBtn);
        actions.appendChild(downloadBtn);

        body.appendChild(title);
        body.appendChild(author);
        body.appendChild(category);
        body.appendChild(rating);
        body.appendChild(downloads);
        body.appendChild(actions);

        card.appendChild(favorite);
        card.appendChild(preview);
        card.appendChild(body);

        card.onclick=()=>{

            selectedTheme=theme;

            renderThemes(filteredThemes);

            setStatus(
                "Selected " + theme.name
            );

        };

        themeListEl.appendChild(card);

    });

    updateFeatured();

}


/* ===========================================
   Preview Generator
=========================================== */

function createPreviewBackground(css){

    if(!css)
        return "linear-gradient(135deg,#5a6d8f,#2b2b2b)";

    const match=
        css.match(/--page-background:\s*([^;]+)/i);

    const bg=
        match
        ? match[1].trim()
        : "#333";

    const accent=
        css.match(/--message-button-background:\s*([^;]+)/i);

    const accentColor=
        accent
        ? accent[1].trim()
        : "#4b7b88";

    return `linear-gradient(
        135deg,
        ${accentColor},
        ${bg}
    )`;

}

/* ===========================================
   Search / Sort / Filters
=========================================== */

function refreshMarketplace(){

    let list=[...themes];

    /* ---------- Search ---------- */

    const search=
        (searchInput?.value || "")
        .trim()
        .toLowerCase();

    if(search){

        list=list.filter(theme=>{

            return (
                (theme.name||"")
                    .toLowerCase()
                    .includes(search)

                ||

                (theme.author||"")
                    .toLowerCase()
                    .includes(search)

                ||

                themeCategory(theme)
                    .toLowerCase()
                    .includes(search)

            );

        });

    }

    /* ---------- Category ---------- */

    if(currentCategory!=="All Themes"){

        if(currentCategory==="Favorites"){

            list=list.filter(theme=>
                isFavorite(theme)
            );

        }

        else{

            list=list.filter(theme=>
                themeCategory(theme)
                ===
                currentCategory
            );

        }

    }

    /* ---------- Sort ---------- */

    const sort=
        sortSelect?.value || "Most Popular";

    switch(sort){

        case "Highest Rated":

            list.sort((a,b)=>

                parseFloat(b.rating)
                -
                parseFloat(a.rating)

            );

        break;

        case "Newest":

            list.sort((a,b)=>

                new Date(b.created_at||0)
                -
                new Date(a.created_at||0)

            );

        break;

        case "Oldest":

            list.sort((a,b)=>

                new Date(a.created_at||0)
                -
                new Date(b.created_at||0)

            );

        break;

        default:

            list.sort((a,b)=>

                b.downloads
                -
                a.downloads

            );

        break;

    }

    renderThemes(list);

}


/* ===========================================
   Filter Buttons
=========================================== */

filterButtons.forEach(button=>{

    button.addEventListener("click",()=>{

        filterButtons.forEach(b=>
            b.classList.remove("active")
        );

        button.classList.add("active");

        currentCategory=
            button.textContent.trim();

        refreshMarketplace();

    });

});


/* ===========================================
   Search
=========================================== */

if(searchInput){

    searchInput.addEventListener(

        "input",

        refreshMarketplace

    );

}


/* ===========================================
   Sorting
=========================================== */

if(sortSelect){

    sortSelect.addEventListener(

        "change",

        refreshMarketplace

    );

}


/* ===========================================
   Featured Banner Rotation
=========================================== */

function rotateFeatured(){

    if(themes.length===0)
        return;

    const featured=

        themes[
            Math.floor(
                Math.random()
                *
                themes.length
            )
        ];

    featuredTitle.textContent=
        featured.name;

    featuredDescription.textContent=

        `${featured.author || "Anonymous"}
         • ⭐ ${featured.rating}
         • ${featured.downloads.toLocaleString()} downloads`;

    featuredButton.onclick=()=>{

        applyTheme(

            featured.css,

            featured.name

        );

    };

}


/* ===========================================
   Rotate Every Minute
=========================================== */

setInterval(

    rotateFeatured,

    60000

)

/* ===========================================
   Apply Theme
=========================================== */

function applyTheme(css,name){

    if(!css){

        setStatus(
            "This theme contains no CSS.",
            true
        );

        return;

    }

    let style=document.getElementById(
        "customTheme"
    );

    if(!style){

        style=document.createElement("style");

        style.id="customTheme";

        document.head.appendChild(style);

    }

    style.textContent=css;

    localStorage.setItem(
        "customTheme",
        css
    );

    localStorage.setItem(
        "customThemeName",
        name
    );

    setStatus(
        `"${name}" applied.`
    );

}



/* ===========================================
   Download Theme
=========================================== */

function downloadTheme(theme){

    const blob=new Blob(

        [theme.css],

        {
            type:"text/css"
        }

    );

    const url=
        URL.createObjectURL(blob);

    const a=document.createElement("a");

    a.href=url;

    a.download=

        (theme.name || "theme")
        .replace(/\s+/g,"-")
        .toLowerCase()

        + ".css";

    a.click();

    URL.revokeObjectURL(url);

}



/* ===========================================
   Load Themes
=========================================== */

async function loadThemes() {
  try {
    const { data, error } = await window.supabaseClient
      .from(THEME_TABLE)
      .select("id, name, css, author, category, created_at, owner_id")
      .order("created_at", { ascending: false });

    if (error) {
      throw error;
    }

    // Current themes stored locally
    const localThemes = getStoredThemes();

    // Build a set of IDs that still exist in Supabase
    const supabaseIds = new Set(
      (data || [])
        .filter(theme => theme.id)
        .map(theme => theme.id)
    );

    // Keep ONLY local-only themes (those with local-* IDs)
    const cleanedLocalThemes = localThemes.filter(theme => {
      // Local themes that haven't been uploaded yet
      if (String(theme.id).startsWith("local-")) {
        return true;
      }

      // Keep if it still exists in Supabase
      return supabaseIds.has(theme.id);
    });

    // Save cleaned local cache
    saveStoredThemes(cleanedLocalThemes);

    // Merge database themes with local-only themes
    const merged = [...(data || []), ...cleanedLocalThemes];

    const seen = new Set();
    themes = [];

    merged.forEach(theme => {
      const key = theme.id || theme.name || theme.css;

      if (seen.has(key)) return;

      seen.add(key);

      randomMetadata(theme);

      themes.push(theme);
    });

    refreshMarketplace();

    rotateFeatured();

    setStatus(`${themes.length} themes loaded.`);
  } catch (err) {
    console.warn("Unable to load themes:", err);

    themes = getStoredThemes();

    themes.forEach(randomMetadata);

    refreshMarketplace();

    rotateFeatured();

    setStatus("Loaded local themes.");
  }
}



/* ===========================================
   Upload Theme
=========================================== */

async function uploadTheme(file){

    if(!file)
        return;

    const css=
        await file.text();

    const defaultName=

        file.name.replace(

            /\.css$/i,

            ""

        );
    const category =
        window.prompt(
          "Category",
          "Dark"
    )
    || "Other";

    const name=

        prompt(

            "Theme name",

            defaultName

        )

        ||

        defaultName;
        themeCategory({name,css});

    try{

        const auth=

            await window
            .supabaseClient
            .auth
            .getUser();

        const user=

            auth.data.user;

        const payload={

            name,

            css,

            author:

                user?.email

                ||

                "Anonymous",

            owner_id:

                user?.id

                ||

                null,
            category,

        };

        const {data,error}=

            await window

            .supabaseClient

            .from(THEME_TABLE)

            .insert(payload)

            .select()

            .single();

        if(error)
            throw error;

        themes.unshift(data);

        randomMetadata(data);

        saveStoredThemes(themes);

        refreshMarketplace();

        setStatus(

            "Theme uploaded."

        );

    }

    catch(err){

        console.warn(err);

        const localTheme={

            id:

                "local-"

                +

                Date.now(),

            name,

            css,

            category,

            author:"Local",

        };

        randomMetadata(localTheme);

        themes.unshift(localTheme);

        saveStoredThemes(themes);

        refreshMarketplace();

        setStatus(

            "Saved locally."

        );

    }

}

/* ===========================================
   Event Listeners
=========================================== */

if(uploadInput){

    uploadInput.addEventListener("change",async e=>{

        const file=e.target.files?.[0];

        if(file){

            await uploadTheme(file);

            uploadInput.value="";

        }

    });

}


/* ===========================================
   Apply Selected Theme
=========================================== */

if(applyButton){

    applyButton.addEventListener("click",()=>{

        if(!selectedTheme){

            setStatus(

                "Select a theme first.",

                true

            );

            return;

        }

        applyTheme(

            selectedTheme.css,

            selectedTheme.name

        );

    });

}


/* ===========================================
   Back Button
=========================================== */

if(backButton){

    backButton.addEventListener("click",()=>{

        location.href="../Pages/settings.html";

    });

}


/* ===========================================
   Featured Button
=========================================== */

if(featuredButton){

    featuredButton.addEventListener("click",()=>{

        if(!themes.length)
            return;

        const featured=

            themes.sort((a,b)=>

                b.downloads-a.downloads

            )[0];

        applyTheme(

            featured.css,

            featured.name

        );

    });

}


/* ===========================================
   Keyboard Shortcuts
=========================================== */

document.addEventListener("keydown",e=>{

    if(e.key==="/"){

        if(document.activeElement!==searchInput){

            e.preventDefault();

            searchInput?.focus();

        }

    }

});


/* ===========================================
   Auto Save
=========================================== */

window.addEventListener("beforeunload",()=>{

    saveStoredThemes(themes);

});


/* ===========================================
   Refresh Every 5 Minutes
=========================================== */

setInterval(

    loadThemes,

    300000

);


/* ===========================================
   Marketplace Init
=========================================== */

async function initializeMarketplace(){

    setStatus("Loading themes...");

    await loadThemes();

    refreshMarketplace();

    rotateFeatured();

}


document.addEventListener(

    "DOMContentLoaded",

    initializeMarketplace

);


/* ===========================================
   Expose API
=========================================== */

window.themeMarketplace={

    refresh:refreshMarketplace,

    reload:loadThemes,

    apply:applyTheme,

    upload:uploadTheme,

    download:downloadTheme,

    favorites:getFavorites,

    selected:()=>selectedTheme,

    themes:()=>themes

};


/* ===========================================
   End
=========================================== */

})();