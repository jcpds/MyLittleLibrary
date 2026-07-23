
import "../styles/import-export-books.css";
import { auth } from "../firebase-backend/firebase.js";
import { getMyBooks, importBooks } from "../firebase-backend/books.js";
import { renderHeader, setupHeaderNavigation } from "../components/header.js";

export async function renderImportExportBooksPage(container) {
  await auth.authStateReady();

  if (!auth.currentUser) {
    container.innerHTML = `
      <main class="page-background">
        <section class="library-page import-export-page">
          <div class="library-card center-card">
            <h1>Import / Export Books</h1>
            <p>You must be logged in to import or export your books.</p>
            <button id="go-login" class="darker-button" type="button">Go to Login</button>
          </div>
        </section>
      </main>
    `;

    document.getElementById("go-login")?.addEventListener("click", () => navigateTo("/login"));
    return;
  }

  const profilePhoto = localStorage.getItem("mll_profile_photo") || auth.currentUser?.photoURL || "";

  container.innerHTML = `
    <main class="page-background">
      ${renderHeader("import-export-books", profilePhoto)}
      <section class="library-page import-export-page">
        <section class="library-card import-export-card">
          <div class="import-export-heading">
            <div>
              <h1>Import / Export Books</h1>
              <p class="muted">
                Import a My Little Library JSON file or export your current library as a backup.
              </p>
            </div>
          </div>

          <div class="import-export-grid">
            <section class="import-export-panel">
              <h2>Import Books</h2>
              <p class="muted small">
                Choose a JSON file exported from this app or use the 50-book sample file.
                Duplicate title/year combinations are skipped.
              </p>

              <label class="import-drop-zone" id="import-drop-zone">
                <input id="import-file" type="file" accept=".json,application/json" />
                <strong>Drop a JSON book file here</strong>
                <span>or click to browse</span>
              </label>

              <div class="import-export-actions">
                <button id="import-books" class="darker-button" type="button" disabled>
                  Import Books
                </button>
                <a
                  class="lighter-button import-export-download"
                  href="/samples/my-little-library-50-book-sample.json"
                  download
                >
                  Download 50-Book Sample
                </a>
              </div>

              <p id="import-file-name" class="muted small">No file selected.</p>
              <p id="import-message" class="import-export-message"></p>
            </section>

            <section class="import-export-panel">
              <h2>Export Books</h2>
              <p class="muted small">
                Export all books in your current account to a JSON file. Cover images and all supported fields are included.
              </p>

              <div class="export-summary" id="export-summary">
                Checking your library...
              </div>

              <button id="export-books" class="darker-button" type="button">
                Export My Books
              </button>

              <p id="export-message" class="import-export-message"></p>
            </section>
          </div>
        </section>
      </section>
    </main>
  `;

  setupHeaderNavigation();

  const fileInput = document.getElementById("import-file");
  const importButton = document.getElementById("import-books");
  const importMessage = document.getElementById("import-message");
  const fileName = document.getElementById("import-file-name");
  const dropZone = document.getElementById("import-drop-zone");
  const exportButton = document.getElementById("export-books");
  const exportMessage = document.getElementById("export-message");
  const exportSummary = document.getElementById("export-summary");

  let selectedFile = null;

  try {
    const currentBooks = await getMyBooks();
    exportSummary.textContent = `${currentBooks.length} book${currentBooks.length === 1 ? "" : "s"} ready to export.`;
  } catch (error) {
    exportSummary.textContent = "Unable to read your library right now.";
  }

  function chooseFile(file) {
    selectedFile = file || null;
    fileName.textContent = selectedFile ? selectedFile.name : "No file selected.";
    importButton.disabled = !selectedFile;
    importMessage.textContent = "";
  }

  fileInput.addEventListener("change", () => {
    chooseFile(fileInput.files?.[0]);
  });

  ["dragenter", "dragover"].forEach((eventName) => {
    dropZone.addEventListener(eventName, (event) => {
      event.preventDefault();
      dropZone.classList.add("dragging");
    });
  });

  ["dragleave", "drop"].forEach((eventName) => {
    dropZone.addEventListener(eventName, (event) => {
      event.preventDefault();
      dropZone.classList.remove("dragging");
    });
  });

  dropZone.addEventListener("drop", (event) => {
    chooseFile(event.dataTransfer?.files?.[0]);
  });

  importButton.addEventListener("click", async () => {
    if (!selectedFile) return;

    importButton.disabled = true;
    importMessage.textContent = "Importing books...";

    try {
      const text = await selectedFile.text();
      const parsed = JSON.parse(text);
      const books = Array.isArray(parsed) ? parsed : parsed.books;

      if (!Array.isArray(books)) {
        throw new Error("This file does not contain a valid books array.");
      }

      const results = await importBooks(books);

      importMessage.textContent =
        `Imported ${results.imported}. Skipped ${results.skipped} duplicate${results.skipped === 1 ? "" : "s"}.` +
        (results.errors.length ? ` ${results.errors.length} record${results.errors.length === 1 ? "" : "s"} failed validation.` : "");
    } catch (error) {
      importMessage.textContent = `Import failed: ${error.message}`;
    } finally {
      importButton.disabled = false;
    }
  });

  exportButton.addEventListener("click", async () => {
    exportButton.disabled = true;
    exportMessage.textContent = "Preparing export...";

    try {
      const books = await getMyBooks();

      const exportableBooks = books.map((book) => {
        const {
          id,
          ownerId,
          ownerEmail,
          titleKey,
          duplicateKey,
          createdAt,
          updatedAt,
          ...rest
        } = book;

        return rest;
      });

      const payload = {
        version: 1,
        exportedAt: new Date().toISOString(),
        books: exportableBooks
      };

      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: "application/json"
      });

      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `my-little-library-books-${new Date().toISOString().slice(0, 10)}.json`;
      anchor.click();
      URL.revokeObjectURL(url);

      exportMessage.textContent = `Exported ${books.length} book${books.length === 1 ? "" : "s"}.`;
    } catch (error) {
      exportMessage.textContent = `Export failed: ${error.message}`;
    } finally {
      exportButton.disabled = false;
    }
  });
}
