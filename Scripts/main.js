// ==============================
// Supabase Configuration
// ==============================

if (!window.supabase) {
    throw new Error(
        "Supabase JS library is not loaded."
    );
}

const db = window.supabaseClient || window.supabase.createClient(
    "https://iihprbgorfnjfyrlglfh.supabase.co",
    "sb_publishable_3XKBpQ9iB3RAj96tZMnTfA_FaqAPB77"
);

// ==============================
// Current Server
// ==============================

function getCurrentServerId() {
    const params = new URLSearchParams(window.location.search);
    const fromUrl = params.get("server");

    if (fromUrl) {
        localStorage.setItem("current_server", fromUrl);
        return fromUrl;
    }

    return localStorage.getItem("current_server");
}

function getCurrentServerName() {
    const params = new URLSearchParams(window.location.search);
    const fromUrl = params.get("serverName");

    if (fromUrl) {
        try {
            return decodeURIComponent(fromUrl);
        } catch (_) {
            return fromUrl;
        }
    }

    return "";
}

const currentServer = getCurrentServerId();
const currentServerName = getCurrentServerName();

if (!currentServer) {
    alert("Please select a server.");

    window.location.href =
        "../Pages/server_selection.html";

     throw new Error("No server selected.");
}

// ==============================
// Sounds
// ==============================

const sfx = new Audio("../Assests/notification.mp3");
const send = new Audio("../Assests/send.mp3");

// ==============================
// Auth User
// ==============================

let authUser = null;

// ==============================
// User Tags
// ==============================

const userTags = {
    "Beka": "[Owner]",
    "Hunter": "[Executive Moderator]",
    "Brayden": "[Moderator]",
    "Jaxson": "[Moderator]"
};

// ==============================
// Emergency Reset Codes
// ==============================

const bitSecureKey = [
    "456423",
    "123456",
    "010101"
];

// ==============================
// Profanity Filter
// ==============================

const black_listed_words = [
    "Epstein",
    "Diddy",
    "daddy",
    "Niger",
    "Niggas",
    "Cum",
    "Fuck",
    "Nigger",
    "shit",
    "slut",
    "hoe",
    "whore"
];

// ==============================
// Message Cache
// ==============================

const renderedMessageIds = new Set();
const OWNER_ID = "d98b9864-fba7-4113-84e5-af807c69174f";
let firstLoad = true;

// ==============================
// Image Upload
// ==============================

const IMAGE_BUCKET = "chat-images";
const MAX_IMAGE_BYTES = 8 * 1024 * 1024; // 8MB

const imageUploadInput = document.getElementById("imageUpload");
const imagePreviewEl = document.getElementById("imagePreview");
let selectedImageFile = null;

function renderImagePreview(file) {

    if (!imagePreviewEl) return;

    imagePreviewEl.innerHTML = "";

    if (!file) return;

    const objectUrl = URL.createObjectURL(file);

    const wrapper = document.createElement("div");
    wrapper.className = "imagePreviewWrapper";

    const img = document.createElement("img");
    img.src = objectUrl;
    img.alt = "Selected image preview";
    img.className = "imagePreviewThumb";

    const removeBtn = document.createElement("button");
    removeBtn.type = "button";
    removeBtn.className = "imagePreviewRemove";
    removeBtn.textContent = "Remove";
    removeBtn.addEventListener("click", () => {
        selectedImageFile = null;
        if (imageUploadInput) imageUploadInput.value = "";
        renderImagePreview(null);
    });

    wrapper.appendChild(img);
    wrapper.appendChild(removeBtn);
    imagePreviewEl.appendChild(wrapper);

}

if (imageUploadInput) {

    imageUploadInput.addEventListener("change", (e) => {

        const file = e.target.files?.[0];

        if (!file) {
            selectedImageFile = null;
            renderImagePreview(null);
            return;
        }

        if (!file.type.startsWith("image/")) {
            alert("Please choose an image file.");
            imageUploadInput.value = "";
            selectedImageFile = null;
            renderImagePreview(null);
            return;
        }

        if (file.size > MAX_IMAGE_BYTES) {
            alert("That image is too large (max 8MB).");
            imageUploadInput.value = "";
            selectedImageFile = null;
            renderImagePreview(null);
            return;
        }

        selectedImageFile = file;
        renderImagePreview(file);

    });

}

async function resizeImage(file) {

    return new Promise((resolve) => {

        const img = new Image();

        const reader = new FileReader();

        reader.onload = (e) => {

            img.src = e.target.result;

        };

        img.onload = () => {

            const MAX_WIDTH = 1600;
            const MAX_HEIGHT = 1600;

            let width = img.width;
            let height = img.height;

            if (width > MAX_WIDTH || height > MAX_HEIGHT) {

                const ratio = Math.min(
                    MAX_WIDTH / width,
                    MAX_HEIGHT / height
                );

                width *= ratio;
                height *= ratio;

            }

            const canvas = document.createElement("canvas");

            canvas.width = width;
            canvas.height = height;

            const ctx = canvas.getContext("2d");

            ctx.drawImage(img, 0, 0, width, height);

            canvas.toBlob(

                (blob) => {

                    resolve(
                        new File(
                            [blob],
                            file.name,
                            {
                                type: "image/jpeg"
                            }
                        )
                    );

                },

                "image/jpeg",

                0.85

            );

        };

        reader.readAsDataURL(file);

    });

}

async function uploadSelectedImage() {

    if (!selectedImageFile) return null;

    await ensureAuthUserReady();

    const rawExt = selectedImageFile.name.split(".").pop() || "png";
    const ext = rawExt.toLowerCase().replace(/[^a-z0-9]/g, "") || "png";
    const path = `${currentServer}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;

    const { error: uploadError } = await db.storage
        .from(IMAGE_BUCKET)
        .upload(path, selectedImageFile, {
            cacheControl: "3600",
            upsert: false
        });

    if (uploadError) {
        console.error("Image upload failed:", uploadError);
        throw uploadError;
    }

    const { data } = db.storage.from(IMAGE_BUCKET).getPublicUrl(path);

    return data?.publicUrl || null;

}

// ==============================
// Helper Functions
// ==============================

function getDisplayName(name) {

    if (userTags[name]) {
        return `${userTags[name]} ${name}`;
    }

    return name;
}

function formatTime(dateString) {

    const date = new Date(dateString);

    return date.toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit"
    });

}

function checkFilteredWords(message) {

    return black_listed_words.some(word =>
        message.toLowerCase().includes(word.toLowerCase())
    );

}

function escapeHTML(text) {

    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;

}

// ==============================
// Link Detection
// ==============================

const URL_REGEX = /((https?:\/\/|www\.)[^\s<>"']+)/gi;

function buildSafeUrl(rawUrl) {

    let href = rawUrl;

    if (!/^https?:\/\//i.test(href)) {
        href = "https://" + href;
    }

    try {
        const parsed = new URL(href);

        if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
            return null;
        }

        return parsed.href;

    } catch (_) {
        return null;
    }

}

function renderMessageContent(container, text) {

    const safeText = text ?? "";

    URL_REGEX.lastIndex = 0;

    let lastIndex = 0;
    let match;

    while ((match = URL_REGEX.exec(safeText)) !== null) {

        if (match.index > lastIndex) {
            container.appendChild(
                document.createTextNode(safeText.slice(lastIndex, match.index))
            );
        }

        let rawUrl = match[0];
        let trailing = "";

        const trailingMatch = rawUrl.match(/[),.!?;:]+$/);
        if (trailingMatch) {
            trailing = trailingMatch[0];
            rawUrl = rawUrl.slice(0, -trailing.length);
        }

        const safeHref = buildSafeUrl(rawUrl);

        if (safeHref) {

            const link = document.createElement("a");
            link.href = safeHref;
            link.textContent = rawUrl;
            link.target = "_blank";
            link.rel = "noopener noreferrer";
            link.className = "messageLink";

            container.appendChild(link);

        } else {
            container.appendChild(document.createTextNode(rawUrl));
        }

        if (trailing) {
            container.appendChild(document.createTextNode(trailing));
        }

        lastIndex = match.index + match[0].length;

    }

    if (lastIndex < safeText.length) {
        container.appendChild(document.createTextNode(safeText.slice(lastIndex)));
    }

}

// ==============================
// Get Current Auth User
// ==============================

async function loadCurrentUser() {

    try {
        const {
            data: { user },
            error
        } = await db.auth.getUser();

        if (error || !user) {
            console.warn(
                "No authenticated user available.",
                error
            );
            return null;
        }

        authUser = user;
        return user;
    } catch (err) {
        console.warn("Unable to load auth user:", err);
        return null;
    }

}

async function ensureAuthUserReady() {
    if (!authUser?.id) {
        await loadCurrentUser();
    }
}

// ==============================
// Developer Information
// ==============================

async function showDeveloperInfo() {

    if (!authUser) return;

    const name =
        authUser.user_metadata?.full_name ||
        authUser.user_metadata?.name ||
        authUser.email;

    if (
        name !== "Beka" &&
        name !== "Hunter"
    ) {
        return;
    }

    const devText =
        document.createElement("div");

    devText.style.position = "fixed";
    devText.style.bottom = "10px";
    devText.style.right = "10px";
    devText.style.fontFamily = "Comfortaa";
    devText.style.fontSize = "12px";
    devText.style.color = "gray";

    devText.innerHTML =
        `User ID: ${authUser.id}<br>
         Server ID: ${currentServer}`;

    document.body.appendChild(devText);

}

// ==============================
// Build a Single Message Element
// ==============================

function buildMessageElement(record) {

    const isMine =
        authUser &&
        record.sender_id === authUser.id;

    const isOwner =
        authUser &&
        authUser.id === "20065d34-e1b1-4931-86f9-affd70bfadd7";

    const canDelete =
        isMine || isOwner;

    const div = document.createElement("div");

    div.className =
        "message " +
        (isMine ? "sent" : "received");

    div.dataset.messageId = record.id;

    // Sender row
const senderRow = document.createElement("div");
senderRow.className = "senderRow";

// Avatar
const avatar = document.createElement("img");
avatar.className = "avatar";

avatar.src =
    record.sender_avatar ||
    "https://ui-avatars.com/api/?name=" +
    encodeURIComponent(record.sender_name || "User") +
    "&background=555&color=fff";

avatar.alt = record.sender_name || "User";

senderRow.appendChild(avatar);

// Name
const senderDiv = document.createElement("div");
senderDiv.className = "sender";
senderDiv.style.fontWeight = "bold";
senderDiv.textContent = record.sender_name || "Unknown";

senderRow.appendChild(senderDiv);

div.appendChild(senderRow);

    if (record.image_url) {

        const img = document.createElement("img");
        img.src = record.image_url;
        img.alt = "Shared image";
        img.className = "messageImage";
        img.loading = "lazy";

        img.addEventListener("click", () => {
            window.open(record.image_url, "_blank", "noopener,noreferrer");
        });

        div.appendChild(img);

    }

    if (record.message) {
        const messageDiv = document.createElement("div");
        messageDiv.className = "messageText";
        renderMessageContent(messageDiv, record.message);
        div.appendChild(messageDiv);
    }

    const timestampDiv = document.createElement("div");
    timestampDiv.className = "timestamp";
    timestampDiv.textContent = formatTime(record.created_at);
    div.appendChild(timestampDiv);

    if (canDelete) {

        const deleteButton = document.createElement("button");
        deleteButton.className = "deleteMessageButton";
        deleteButton.textContent = "Delete";

        deleteButton.addEventListener(
            "click",
            () => deleteMessage(record.id)
        );

        div.appendChild(deleteButton);
    }

    return div;

}

// ==============================
// Display Messages (initial full load only)
// ==============================

function displayMessages(records) {

    const container = document.getElementById("messages");

    if (!container) {
        return;
    }

    container.innerHTML = "";
    renderedMessageIds.clear();

    if (!records || records.length === 0) {
        container.innerHTML =
            "<div class='empty'>No messages yet.</div>";
        return;
    }

    const fragment = document.createDocumentFragment();

    for (const record of records) {
        fragment.appendChild(buildMessageElement(record));
        renderedMessageIds.add(record.id);
    }

    container.appendChild(fragment);

    container.scrollTop = container.scrollHeight;
}

// ==============================
// Incremental Realtime Handlers
// ==============================

function appendMessage(record) {

    const container = document.getElementById("messages");

    if (!container || !record) {
        return;
    }

    if (renderedMessageIds.has(record.id)) {
        return;
    }

    const emptyState = container.querySelector(".empty");
    if (emptyState) {
        emptyState.remove();
    }

    const el = buildMessageElement(record);
    container.appendChild(el);
    renderedMessageIds.add(record.id);

    const nearBottom =
        container.scrollHeight - container.scrollTop - container.clientHeight < 120;

    if (nearBottom) {
        container.scrollTop = container.scrollHeight;
    }

    if (
        !firstLoad &&
        authUser?.id &&
        record.sender_id !== authUser.id
    ) {
        try {
            sfx.currentTime = 0;
            sfx.play().catch(() => {});
        } catch (_) {}
    }

}

function removeMessageFromDOM(id) {

    const container = document.getElementById("messages");

    if (!container) {
        return;
    }

    const el = container.querySelector(`[data-message-id="${id}"]`);

    if (el) {
        el.remove();
    }

    renderedMessageIds.delete(id);

    if (renderedMessageIds.size === 0) {
        container.innerHTML =
            "<div class='empty'>No messages yet.</div>";
    }

}

// ==============================
// Delete Message
// ==============================

async function deleteMessage(messageId) {

    try {

        const { error } = await db
            .from("messages")
            .delete()
            .eq("id", messageId);

        if (error) {
            console.error("Failed to delete message:", error);
            alert("Unable to delete this message.");
            return;
        }

    } catch (err) {
        console.error(err);
        alert("Unable to delete this message.");
    }

}

// ==============================
// Load Messages (initial fetch, once)
// ==============================

async function fetchAndDisplayRecords() {

    try {

        if (!authUser) {
            await loadCurrentUser();
            await showDeveloperInfo();
        }

        const {
            data,
            error
        } = await db
            .from("messages")
            .select(`
    id,
    message,
    sender_id,
    sender_name,
    sender_avatar,
    created_at,
    image_url
`)
            .eq("server_id", currentServer)
            .order("created_at", {
                ascending: true
            });

        if (error) {
            throw error;
        }

        displayMessages(data || []);

        firstLoad = false;

    }
    catch (error) {

        console.error(
            "Failed to load messages:",
            error
        );

    }

}

// ==============================
// Send Message
// ==============================

const messageForm =
    document.getElementById("messageForm");

if (messageForm) {

    messageForm.addEventListener("submit", async (e) => {

        e.preventDefault();

        try {

            if (!authUser) {
                await loadCurrentUser();
            }

            const messageInput =
                document.getElementById("messageField");

            if (!messageInput) return;

            const message =
                messageInput.value.trim();

            if (!message && !selectedImageFile) {
                return;
            }

            if (message === "/server") {

                alert(`Current Server:\n${currentServer}`);

                messageInput.value = "";

                return;

            }

            if (message && checkFilteredWords(message)) {

                alert("Violation of Terms of Service.");

                return;

            }

            const displayName =
                authUser?.user_metadata?.full_name ||
                authUser?.user_metadata?.name ||
                authUser?.email ||
                "Unknown";

            await ensureAuthUserReady();

            const senderId = authUser?.id || null;
            const safeDisplayName = getDisplayName(displayName || "Unknown");

            let imageUrl = null;

            if (selectedImageFile) {
                try {
                    imageUrl = await uploadSelectedImage();
                } catch (uploadErr) {
                    console.error("Image upload failed:", uploadErr);
                    alert(uploadErr.message || JSON.stringify(uploadErr));
                    return;
                }
            }

            const avatarUrl =
    authUser?.user_metadata?.avatar_url ||
    authUser?.user_metadata?.picture ||
    null;

const payload = {
    server_id: currentServer,
    sender_id: senderId,
    sender_name: safeDisplayName,
    sender_avatar: avatarUrl,
    message: message || null,
    image_url: imageUrl
};

            const { error } = await db
                .from("messages")
                .insert(payload);

            if (error) {
                console.error(
                    "Failed to send message:",
                    error
                );

                messageInput.value = "";
                try {
                    send.currentTime = 0;
                    await send.play();
                } catch (_) {}

                return;
            }

            messageInput.value = "";
            selectedImageFile = null;
            if (imageUploadInput) imageUploadInput.value = "";
            renderImagePreview(null);

            try {
                send.currentTime = 0;
                await send.play();
            }
            catch (_) {}

        }
        catch (err) {

            console.error(err);

            const messageInput = document.getElementById("messageField");
            if (messageInput) {
                messageInput.value = "";
            }

            alert(
                "Unable to send your message right now."
            );

        }

    });

}

// ==============================
// Initialize Messenger
// ==============================

document.addEventListener("DOMContentLoaded", async () => {

    try {

        await loadCurrentUser();

        await showDeveloperInfo();

        await fetchAndDisplayRecords();

    }
    catch (err) {

        console.error(err);

        alert(
            "You must be signed in to use MiniCord."
        );

        window.location.href =
            "../Pages/SignIn.html";

    }

});

// ==============================
// Supabase Realtime
// ==============================

const messageChannel = db

    .channel(`server-${currentServer}`)

    .on(
        "postgres_changes",
        {
            event: "INSERT",
            schema: "public",
            table: "messages",
            filter: `server_id=eq.${currentServer}`
        },
        (payload) => {
            appendMessage(payload.new);
        }
    )

    .on(
        "postgres_changes",
        {
            event: "DELETE",
            schema: "public",
            table: "messages",
            filter: `server_id=eq.${currentServer}`
        },
        (payload) => {
            if (payload.old?.id) {
                removeMessageFromDOM(payload.old.id);
            }
        }
    )

    .subscribe((status) => {

        console.log(
            "Realtime:",
            status
        );

    });
