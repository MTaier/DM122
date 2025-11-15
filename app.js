const DB_NAME = "NotesDB";
const DB_VERSION = 1;
const STORE_NAME = "notes";

let db = null;
let currentEditingNote = null;

function initDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      db = request.result;
      resolve();
    };

    request.onupgradeneeded = (event) => {
      const database = event.target.result;
      if (!database.objectStoreNames.contains(STORE_NAME)) {
        const objectStore = database.createObjectStore(STORE_NAME, {
          keyPath: "id",
          autoIncrement: true,
        });
        objectStore.createIndex("title", "title", { unique: false });
        objectStore.createIndex("createdAt", "createdAt", { unique: false });
      }
    };
  });
}

function createNote(note) {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction([STORE_NAME], "readwrite");
    const objectStore = transaction.objectStore(STORE_NAME);
    const request = objectStore.add(note);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function getAllNotes() {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction([STORE_NAME], "readonly");
    const objectStore = transaction.objectStore(STORE_NAME);
    const request = objectStore.getAll();
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function updateNote(note) {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction([STORE_NAME], "readwrite");
    const objectStore = transaction.objectStore(STORE_NAME);
    const request = objectStore.put(note);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

function deleteNote(id) {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction([STORE_NAME], "readwrite");
    const objectStore = transaction.objectStore(STORE_NAME);
    const request = objectStore.delete(id);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

function formatDate(date) {
  return new Date(date).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function createNoteCard(note) {
  const card = document.createElement("div");
  card.className = "note-card";
  card.innerHTML = `
    <div class="note-card-header">
      <h3 class="note-card-title">${escapeHtml(note.title)}</h3>
      <div class="note-card-actions">
        <button class="icon-btn edit" onclick="editNote(${note.id})">
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
          </svg>
        </button>
        <button class="icon-btn delete" onclick="confirmDeleteNote(${note.id})">
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="3 6 5 6 21 6"/>
            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
          </svg>
        </button>
      </div>
    </div>
    <p class="note-card-content">${escapeHtml(note.content)}</p>
    <div class="note-card-dates">
      <div>Created: ${formatDate(note.createdAt)}</div>
      <div>Updated: ${formatDate(note.updatedAt)}</div>
    </div>
  `;
  return card;
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

async function loadNotes() {
  try {
    const notes = await getAllNotes();
    const notesGrid = document.getElementById("notesGrid");
    const emptyState = document.getElementById("emptyState");
    const loadingState = document.getElementById("loadingState");

    loadingState.style.display = "none";

    if (notes.length === 0) {
      notesGrid.style.display = "none";
      emptyState.style.display = "block";
    } else {
      emptyState.style.display = "none";
      notesGrid.style.display = "grid";
      notesGrid.innerHTML = "";

      notes.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
      notes.forEach((note) => {
        notesGrid.appendChild(createNoteCard(note));
      });
    }
  } catch (error) {
    console.error("Failed to load notes:", error);
    alert("Failed to load notes. Please refresh the page.");
  }
}

function openNoteForm() {
  currentEditingNote = null;
  document.getElementById("modalTitle").textContent = "New Note";
  document.getElementById("submitBtnText").textContent = "Create";
  document.getElementById("noteTitle").value = "";
  document.getElementById("noteContent").value = "";
  document.getElementById("noteModal").classList.add("active");
}

function closeNoteForm() {
  document.getElementById("noteModal").classList.remove("active");
  currentEditingNote = null;
}

async function editNote(id) {
  try {
    const notes = await getAllNotes();
    const note = notes.find((n) => n.id === id);
    if (note) {
      currentEditingNote = note;
      document.getElementById("modalTitle").textContent = "Edit Note";
      document.getElementById("submitBtnText").textContent = "Update";
      document.getElementById("noteTitle").value = note.title;
      document.getElementById("noteContent").value = note.content;
      document.getElementById("noteModal").classList.add("active");
    }
  } catch (error) {
    console.error("Failed to load note:", error);
    alert("Failed to load note. Please try again.");
  }
}

async function confirmDeleteNote(id) {
  if (confirm("Are you sure you want to delete this note?")) {
    try {
      await deleteNote(id);
      await loadNotes();
    } catch (error) {
      console.error("Failed to delete note:", error);
      alert("Failed to delete note. Please try again.");
    }
  }
}

function updateOnlineStatus() {
  const statusBadge = document.getElementById("statusBadge");
  const statusText = document.getElementById("statusText");
  const statusIcon = document.getElementById("statusIcon");

  if (navigator.onLine) {
    statusBadge.className = "status-badge online";
    statusText.textContent = "Online";
    statusIcon.innerHTML = `
      <path d="M5 12.55a11 11 0 0 1 14.08 0"/>
      <path d="M1.42 9a16 16 0 0 1 21.16 0"/>
      <path d="M8.53 16.11a6 6 0 0 1 6.95 0"/>
      <line x1="12" y1="20" x2="12.01" y2="20"/>
    `;
  } else {
    statusBadge.className = "status-badge offline";
    statusText.textContent = "Offline";
    statusIcon.innerHTML = `
      <line x1="1" y1="1" x2="23" y2="23"/>
      <path d="M16.72 11.06A10.94 10.94 0 0 1 19 12.55"/>
      <path d="M5 12.55a10.94 10.94 0 0 1 5.17-2.39"/>
      <path d="M10.71 5.05A16 16 0 0 1 22.58 9"/>
      <path d="M1.42 9a15.91 15.91 0 0 1 4.7-2.88"/>
      <path d="M8.53 16.11a6 6 0 0 1 6.95 0"/>
      <line x1="12" y1="20" x2="12.01" y2="20"/>
    `;
  }
}

document.getElementById("noteForm").addEventListener("submit", async (e) => {
  e.preventDefault();

  const title = document.getElementById("noteTitle").value.trim();
  const content = document.getElementById("noteContent").value.trim();

  if (!title || !content) {
    alert("Title and content are required");
    return;
  }

  const now = new Date();

  try {
    if (currentEditingNote) {
      await updateNote({
        ...currentEditingNote,
        title,
        content,
        updatedAt: now,
      });
    } else {
      await createNote({
        title,
        content,
        createdAt: now,
        updatedAt: now,
      });
    }

    closeNoteForm();
    await loadNotes();
  } catch (error) {
    console.error("Failed to save note:", error);
    alert("Failed to save note. Please try again.");
  }
});

document.getElementById("newNoteBtn").addEventListener("click", openNoteForm);

document.getElementById("noteModal").addEventListener("click", (e) => {
  if (e.target.id === "noteModal") {
    closeNoteForm();
  }
});

window.addEventListener("online", updateOnlineStatus);
window.addEventListener("offline", updateOnlineStatus);

async function init() {
  try {
    await initDB();
    await loadNotes();
    updateOnlineStatus();
  } catch (error) {
    console.error("Failed to initialize app:", error);
    alert("Failed to initialize the app. Please refresh the page.");
  }
}

init();
