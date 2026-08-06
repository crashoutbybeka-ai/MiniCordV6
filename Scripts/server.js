// ==============================
// Supabase
// ==============================

if (!window.supabase) {
    throw new Error(
        "Supabase JS library is not loaded. Make sure you included the Supabase CDN before this script."
    );
}

const db = window.supabaseClient || window.supabase.createClient(
    "https://iihprbgorfnjfyrlglfh.supabase.co",
    "sb_publishable_3XKBpQ9iB3RAj96tZMnTfA_FaqAPB77"
);

// ==============================
// Constants
// ==============================

const UUID_REGEX =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function getCurrentUserIdentity() {
    try {
        const { data: { user }, error } = await db.auth.getUser();
        if (!error && user) {
            return {
                id: user.id || null,
                email: user.email || null
            };
        }
    } catch (err) {
        console.warn("Unable to load auth identity:", err);
    }

    try {
        const cached = localStorage.getItem("user");
        if (!cached) {
            return { id: null, email: null };
        }

        const parsed = JSON.parse(cached);
        return {
            id: parsed?.id || null,
            email: parsed?.email || null
        };
    } catch (err) {
        console.warn("Unable to read cached user identity:", err);
        return { id: null, email: null };
    }
}

function isServerVisible() {
    return true;
}

// ==============================
// Server Membership
// ==============================

async function addUserToServer(serverId) {

    const user = await getCurrentUserIdentity();

    if (!user.id) {
        alert("You must be logged in.");
        return false;
    }


    const { error } = await db
        .from("server_members")
        .insert({
            server_id: serverId,
            user_id: user.id
        });


    // Ignore duplicate membership
    if (error && !error.message.includes("duplicate")) {
        console.error("Membership error:", error);
        return false;
    }


    return true;
}

// ==============================
// Load Servers
// ==============================

async function loadServers() {

    try {

        const container = document.getElementById("serverList");

        if (!container) return;


        const user = await getCurrentUserIdentity();


        if (!user.id) {
            alert("Not logged in.");
            return;
        }


        const { data: servers, error } = await db
            .from("servers")
            .select(`
                id,
                name,
                is_private,
                owner_id
            `)
            .order("created_at", {
                ascending:true
            });


        if(error){
            console.error(error);
            return;
        }



        const { data: memberships } = await db
            .from("server_members")
            .select("server_id")
            .eq("user_id", user.id);



        const joinedIds =
            memberships?.map(m => m.server_id) || [];



        const visibleServers = servers.filter(server => {

            if(!server.is_private)
                return true;


            if(server.owner_id === user.id)
                return true;


            return joinedIds.includes(server.id);

        });



        container.innerHTML = "";


        visibleServers.forEach(server=>{

            const button=document.createElement("button");

            button.className="serverButton";
            button.textContent=server.name;


            button.onclick=()=>{

                joinServer(
                    server.id,
                    server.name
                );

            };


            container.appendChild(button);

        });



    }
    catch(err){

        console.error(
            "Loading servers failed:",
            err
        );

    }

}

// ==============================
// Join Server
// ==============================

function joinServer(serverId, serverName = "") {
    if (!serverId) {
        alert("Invalid server.");
        return;
    }

    const cleanedName = String(serverName || "").trim();
    localStorage.setItem("current_server", serverId);
    showServerInvite(serverId);
    const nextUrl = new URL("../Pages/Messenger.html", window.location.href);
    nextUrl.searchParams.set("server", serverId);

    if (cleanedName) {
        nextUrl.searchParams.set("serverName", encodeURIComponent(cleanedName));
    }

    window.location.href = nextUrl.toString();
}

// ==============================
// Leave Server
// ==============================

function leaveServer() {
    localStorage.removeItem("current_server");
    window.location.href = "../Pages/server_selection.html";
}

// ==============================
// Create Server
// ==============================

async function createServer() {
    try {
        const serverName = prompt("Enter the name of the server you want to create:");
        const isPrivate = confirm(
    "Make this server invite-only?\n\nOK = Private\nCancel = Public"
);
        const inviteCode = isPrivate
    ? crypto.randomUUID().replace(/-/g, "").substring(0, 8).toUpperCase()
    : null;

        if (serverName === null) {
            return;
        }

        const trimmedName = serverName.trim();

        if (!trimmedName) {
            alert("Server name cannot be empty.");
            return;
        }

        if (trimmedName.length > 50) {
            alert("Server names cannot exceed 50 characters.");
            return;
        }

        const createButton = document.getElementById("mod_server");

        if (createButton) {
            createButton.disabled = true;
        }

        const { data: existingServer, error: searchError } = await db
            .from("servers")
            .select("id")
            .ilike("name", trimmedName)
            .maybeSingle();

        if (searchError) {
            if (createButton) createButton.disabled = false;
            console.error(searchError);
            alert("Database Error\n\n" + searchError.message);
            return;
        }

        if (existingServer) {
            if (createButton) createButton.disabled = false;
            alert("A server with that name already exists.");
            return;
        }

        const user = await getCurrentUserIdentity();


const { data, error } = await db
.from("servers")
.insert({

    name: trimmedName,

    owner_id:user.id,

    is_private:isPrivate,

    invite_code:inviteCode

})
.select()
.single();

        if (createButton) {
            createButton.disabled = false;
        }

        if (error) {
            console.error(error);
            alert("Failed to create server.\n\n" + error.message);
            return;
        }
        joinServer(data.id, trimmedName);
        await addUserToServer(data.id);
        if(isPrivate){

alert(
`Server created!

Invite Code:
${inviteCode}

Share this code with others.`
);

}

    } catch (err) {
        console.error(err);
        alert("An unexpected error occurred while creating the server.");
    }
}

// ==============================
// Join Server By ID
// ==============================

async function joinServerByID(){

    const code = prompt(
        "Enter server invite code:"
    );


    if(!code) return;


    const trimmed =
        code.trim().toUpperCase();



    const {data,error}=await db
    .from("servers")
    .select("id,name")
    .eq(
        "invite_code",
        trimmed
    )
    .maybeSingle();



    if(error){

        console.error(error);

        alert(
            "Database error:\n"+
            error.message
        );

        return;
    }



    if(!data){

        alert(
            "Invalid invite code."
        );

        return;
    }



    const joined =
        await addUserToServer(data.id);



    if(joined){

        joinServer(
            data.id,
            data.name
        );

    }

}

async function showServerInvite(serverId){

    const user = await getCurrentUserIdentity();

    if(!user.id){
        return;
    }


    const {data:server,error} = await db
    .from("servers")
    .select(`
        owner_id,
        invite_code
    `)
    .eq("id",serverId)
    .single();



    if(error){
        console.error(error);
        return;
    }



    const box =
    document.getElementById("serverInviteBox");

    const code =
    document.getElementById("serverInviteCode");



    if(
        server.owner_id === user.id &&
        server.invite_code
    ){

        box.style.display="block";

        code.textContent =
            server.invite_code;


        document
        .getElementById("copyInviteCode")
        .onclick=()=>{

            navigator.clipboard.writeText(
                server.invite_code
            );

            alert(
                "Invite code copied!"
            );

        };

    }
    else{

        box.style.display="none";

    }

}

// ==============================
// Initialize
// ==============================

document.addEventListener("DOMContentLoaded", () => {
    const createButton = document.getElementById("mod_server");
    const joinButton = document.getElementById("global_server");

    if (createButton) {
        createButton.addEventListener("click", createServer);
    }

    if (joinButton) {
        joinButton.addEventListener("click", joinServerByID);
    }

    loadServers();
});
