// settings.js
// The Settings page — lets logged-in users update their display name, profile photo, and notification preferences.
// Profile photos are compressed in the browser and saved as a base64 image directly in Firestore.
// We also cache the photo in localStorage so every other page can show it without extra Firestore reads.

import { getUserSettings, updateUserSettings } from "../firebase-backend/settings.js";
import { auth } from "../firebase-backend/firebase.js";
import { updateProfile } from "firebase/auth";
import { renderHeader, setupHeaderNavigation } from "../components/header.js";

export async function renderSettingsPage(container)
{
    await auth.authStateReady();
    if(!auth.currentUser)
    {
        container.innerHTML = `
        <main class="page-background">
            ${renderHeader("settings", null, auth.currentUser?.displayName || auth.currentUser?.email || "")}
            <section class="settings-page">
                <p class="settings-error">You must be logged in to view settings</p>
                <button id="go-to-login" class="primary-button">Go to Login</button>
            </section>
        </main>
        `;
        setupHeaderNavigation();
        document.getElementById("go-to-login").addEventListener("click", () => {
            window.history.pushState([], "", "/login");
            window.dispatchEvent(new Event("route-change"));
        });
        return;
    }

    let settings;
    try
    {
        settings = await getUserSettings();
    }
    catch (error)
    {
        container.innerHTML = `
        <main class="page-background">
            ${renderHeader("settings", auth.currentUser?.photoURL, auth.currentUser?.displayName || auth.currentUser?.email || "")}
            <section class="settings-page">
                <p class="settings-error">Failed to load settings: ${error.message}</p>
            </section>
        </main>
        `;
        setupHeaderNavigation();
        return;
    }

    // Check localStorage first — it's faster than Firestore and stays in sync after any save
    const currentPhoto = localStorage.getItem("mll_profile_photo") || settings.photoURL || "";

    container.innerHTML = `
    <main class="page-background">
      ${renderHeader("settings", currentPhoto, auth.currentUser?.displayName || auth.currentUser?.email || "")}
      <section class="settings-page">
        <h1>Settings</h1>
        <form id="settings-form" class="settings-form">

          <label for="displayName">Display Name</label>
          <input
            id="displayName"
            type="text"
            value="${settings.displayName || ""}"
            placeholder="Your display name"
          />

          <label>Profile Photo</label>
          <!-- Preview circle: shows the current photo or "No photo" if none is set -->
          <div class="photo-preview-wrapper">
            <img
              id="photo-preview"
              ${currentPhoto ? `src="${currentPhoto}"` : ""}
              class="photo-preview${currentPhoto ? "" : " hidden"}"
              alt="Profile photo preview"
            />
            <div id="photo-placeholder" class="photo-placeholder${currentPhoto ? " hidden" : ""}">No photo</div>
          </div>

          <!-- Drop zone: user can drag a photo onto this area or click "browse" to pick one -->
          <div class="photo-drop-zone" id="photo-drop-zone">
            <input type="file" id="photo-file-input" class="photo-file-input" accept="image/*" />
            <p>Drag and drop a photo here, or <span class="upload-link" id="photo-browse-link">browse</span></p>
            <small>PNG / JPG / WebP accepted</small>
          </div>
          <!-- Error message shown if the user picks an unsupported file type -->
          <p id="photo-error" class="settings-error hidden"></p>

          <fieldset class="notifications-group">
            <legend class="notifications-legend">Notifications</legend>
            <div class="notifications-row">
              <input id="notif-banner" type="checkbox" ${settings.notifications?.banner ? "checked" : ""} />
              <label for="notif-banner">Banner</label>
            </div>
            <div class="notifications-row">
              <input id="notif-email" type="checkbox" ${settings.notifications?.email ? "checked" : ""} />
              <label for="notif-email">Email</label>
            </div>
          </fieldset>

          <button type="submit" class="primary-button">Save Settings</button>
          <p id="settings-message" class="settings-message"></p>
        </form>
      </section>
    </main>
    `;

    setupHeaderNavigation();

    const preview = document.getElementById("photo-preview");
    const placeholder = document.getElementById("photo-placeholder");
    const photoError = document.getElementById("photo-error");
    const dropZone = document.getElementById("photo-drop-zone");
    const fileInput = document.getElementById("photo-file-input");

    // stagedFile holds the compressed image blob the user picked but hasn't saved yet
    let stagedFile = null;
    // activePhotoURL tracks the current saved photo URL so we don't lose it between saves
    let activePhotoURL = currentPhoto;

    function showPhotoError(msg) {
        photoError.textContent = msg;
        photoError.classList.remove("hidden");
    }

    function clearPhotoError() {
        photoError.textContent = "";
        photoError.classList.add("hidden");
    }

    // RAW camera formats that browsers can't decode — we catch these early to avoid a silent hang
    const RAW_EXTENSIONS = [".dng", ".cr2", ".cr3", ".nef", ".arw", ".orf", ".raf", ".rw2", ".pef", ".raw"];

    // Shrinks the image down to fit within 1024px and compresses it as a JPEG.
    // Starts at 85% quality and steps down until the file is under 100KB,
    // which keeps it safely under Firestore's 1MB document size limit when stored as base64.
    function compressImage(file, maxBytes = 100 * 1024) {
        return new Promise((resolve, reject) => {
            const img = new Image();
            const url = URL.createObjectURL(file);
            img.onload = () => {
                URL.revokeObjectURL(url);
                const maxDim = 1024;
                let { width, height } = img;
                if (width > maxDim || height > maxDim) {
                    const scale = maxDim / Math.max(width, height);
                    width = Math.round(width * scale);
                    height = Math.round(height * scale);
                }
                const canvas = document.createElement("canvas");
                canvas.width = width;
                canvas.height = height;
                canvas.getContext("2d").drawImage(img, 0, 0, width, height);
                let quality = 0.85;
                const tryNext = () => {
                    canvas.toBlob((blob) => {
                        if (blob.size <= maxBytes || quality <= 0.3) {
                            resolve(blob);
                        } else {
                            quality = Math.round((quality - 0.1) * 10) / 10;
                            tryNext();
                        }
                    }, "image/jpeg", quality);
                };
                tryNext();
            };
            // If the browser can't decode the image at all (e.g. an unsupported format), reject cleanly
            img.onerror = () => {
                URL.revokeObjectURL(url);
                reject(new Error("This image format can't be read by the browser."));
            };
            img.src = url;
        });
    }

    // If the preview image fails to load (e.g. a broken URL), fall back to showing "No photo"
    preview.addEventListener("error", () => {
        preview.classList.add("hidden");
        placeholder.classList.remove("hidden");
    });

    // Called when the user picks or drops a file.
    // Validates the file, compresses it, and shows a preview — but doesn't save yet.
    // The actual save happens when the user clicks "Save Settings".
    async function stageFile(file) {
        if (!file.type.startsWith("image/")) return;

        clearPhotoError();

        // RAW files (from DSLR cameras or iPhone ProRAW) can't be decoded in the browser
        const isRaw = RAW_EXTENSIONS.some((ext) => file.name.toLowerCase().endsWith(ext));
        if (isRaw) {
            showPhotoError("RAW photos (DNG, CR2, NEF, etc.) can't be uploaded directly. In Photos: File → Export → Export Photo, choose JPEG, then upload that file.");
            return;
        }

        placeholder.textContent = "Compressing...";
        placeholder.classList.remove("hidden");
        preview.classList.add("hidden");

        try {
            const compressed = await compressImage(file);
            stagedFile = compressed;
            // Convert the compressed blob to a base64 data URL so we can preview and later save it
            const reader = new FileReader();
            reader.onload = (e) => {
                preview.src = e.target.result;
                preview.classList.remove("hidden");
                placeholder.classList.add("hidden");
                placeholder.textContent = "No photo";
            };
            reader.readAsDataURL(compressed);
        } catch (err) {
            placeholder.textContent = "No photo";
            showPhotoError("Couldn't load that image — please try a JPEG or PNG.");
            stagedFile = null;
        }
    }

    // "browse" is inside the drop zone, so we stop the click from bubbling up and opening the
    // file picker twice (once from the link, once from the drop zone's own click handler)
    document.getElementById("photo-browse-link").addEventListener("click", (e) => {
        e.stopPropagation();
        fileInput.click();
    });
    dropZone.addEventListener("click", () => fileInput.click());
    fileInput.addEventListener("change", () => {
        if (fileInput.files[0]) stageFile(fileInput.files[0]);
    });
    dropZone.addEventListener("dragover", (e) => {
        e.preventDefault();
        dropZone.classList.add("drag-over");
    });
    dropZone.addEventListener("dragleave", () => dropZone.classList.remove("drag-over"));
    dropZone.addEventListener("drop", (e) => {
        e.preventDefault();
        dropZone.classList.remove("drag-over");
        if (e.dataTransfer.files[0]) stageFile(e.dataTransfer.files[0]);
    });

    document.getElementById("settings-form").addEventListener("submit", async (event) => {
        event.preventDefault();
        const message = document.getElementById("settings-message");
        message.textContent = "Saving...";

        try {
            if (stagedFile) {
                // The preview already holds the compressed data URL from stageFile(), so we just grab it
                activePhotoURL = preview.src;
                stagedFile = null;
            }

            // Save to localStorage FIRST — before any async calls below.
            // This matters because updateProfile() can trigger a page re-render, and we want
            // the new photo to already be in localStorage when that happens.
            if (activePhotoURL) {
                localStorage.setItem("mll_profile_photo", activePhotoURL);
            } else {
                localStorage.removeItem("mll_profile_photo");
            }

            const updatedSettings = {
                displayName: document.getElementById("displayName").value.trim(),
                photoURL: activePhotoURL,
                notifications: {
                    banner: document.getElementById("notif-banner").checked,
                    email: document.getElementById("notif-email").checked,
                },
            };

            await updateUserSettings(updatedSettings);

            // We only update the display name in Firebase Auth here.
            // The photo is stored in Firestore + localStorage instead because Firebase Auth's
            // photoURL field has a character limit that base64 images exceed.
            await updateProfile(auth.currentUser, {
                displayName: updatedSettings.displayName,
            });

            // Update the avatar circle in the header immediately so the user sees the change
            // right away without needing to navigate away and back
            const avatarBtn = document.querySelector(".header-avatar-btn");
            if (avatarBtn && activePhotoURL) {
                const existing = avatarBtn.querySelector(".header-avatar");
                if (existing) {
                    existing.src = activePhotoURL;
                } else {
                    const img = document.createElement("img");
                    img.src = activePhotoURL;
                    img.className = "header-avatar";
                    img.alt = "Profile photo";
                    avatarBtn.appendChild(img);
                }
            }

            message.textContent = "Settings saved";
        } catch (error) {
            message.textContent = "Error saving settings: " + error.message;
        }
    });
}
