import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  updateDoc,
  where,
} from "firebase/firestore";
import { auth, db } from "./firebase.js";

export const BOOK_GENRES = [
  "General Fiction",
  "Literary Fiction",
  "Mystery",
  "Thriller",
  "Horror",
  "Science Fiction",
  "Fantasy",
  "Romance",
  "Historical Fiction",
  "Young Adult",
  "Children's",
  "Biography",
  "Memoir",
  "History",
  "Self-Help",
  "Business",
  "Science",
  "Technology",
  "Education",
  "Poetry",
  "Graphic Novel",
  "Religion / Spirituality",
  "Travel",
  "Cooking",
  "Other",
];

function requireUser() {
  const user = auth.currentUser;

  if (!user) {
    throw new Error("You must be logged in to use books.");
  }

  return user;
}

function normalizeTitle(title) {
  return String(title || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function buildDuplicateKey(title, year) {
  return `${normalizeTitle(title)}__${String(year || "").trim()}`;
}

function todayIsoDate() {
  return new Date().toISOString().slice(0, 10);
}

function isValidIsoDate(value) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function cleanBookInput(book) {
  const title = String(book.title || "").trim();
  const year = String(book.year || "").trim();
  const status = book.status || "unread";
  const rating = status === "read"
    ? Number(book.rating || 1)
    : 0;
  const startDate = status === "unread" ? "N/A" : String(book.startDate || "").trim();
  const endDate = (status === "unread" || status === "reading") ? "N/A" : String(book.endDate || "").trim();

  return {
    title,
    titleKey: normalizeTitle(title),
    year,
    duplicateKey: buildDuplicateKey(title, year),
    author: String(book.author || "").trim(),
    synopsis: String(book.synopsis || "").trim(),
    tags: String(book.tags || "").trim(),
    genre: BOOK_GENRES.includes(book.genre) ? book.genre : "Other",
    status,
    notes: String(book.notes || "").trim(),
    rating,
    startDate,
    endDate,
    color: book.color || "#4f46e5",
    coverImageDataUrl: String(book.coverImageDataUrl || "").trim(),
    coverImageName: String(book.coverImageName || "").trim(),
  };
}

function validateBook(cleaned) {
  const maxPublicationYear = 2026;
  const today = todayIsoDate();

  if (!cleaned.title) {
    throw new Error("Book title is required.");
  }

  if (cleaned.title.length > 200) {
    throw new Error("Book title must be 200 characters or less.");
  }

  if (!cleaned.author) {
    throw new Error("Book author is required.");
  }

  if (cleaned.author.length > 200) {
    throw new Error("Book author must be 200 characters or less.");
  }

  if (!/^\d{4}$/.test(cleaned.year)) {
    throw new Error("Publication year must be a 4-digit year.");
  }

  const numericYear = Number(cleaned.year);

  if (numericYear > maxPublicationYear) {
    throw new Error("Publication year must be 2026 or earlier.");
  }

  if (!BOOK_GENRES.includes(cleaned.genre)) {
    throw new Error("Please select a valid genre.");
  }

  if (!['read', 'reading', 'unread'].includes(cleaned.status)) {
    throw new Error("Book status must be read, reading, or unread.");
  }

  if (!Number.isInteger(cleaned.rating) || cleaned.rating < 0 || cleaned.rating > 5) {
    throw new Error("Rating must be a whole number from 1 to 5 when the book is marked read.");
  }

  if (cleaned.status === "read") {
    if (cleaned.rating < 1 || cleaned.rating > 5) {
      throw new Error("Read books must have a rating from 1 to 5 stars.");
    }
  } else if (cleaned.rating !== 0) {
    throw new Error("Ratings are only available after a book is marked read.");
  }

  if (cleaned.status === "unread") {
    if (cleaned.startDate !== "N/A" || cleaned.endDate !== "N/A") {
      throw new Error("Unread books must use N/A for start and end dates.");
    }
  } else if (cleaned.status === "reading") {
    if (cleaned.endDate !== "N/A") {
      throw new Error("Books marked reading must use N/A for the end date.");
    }

    if (cleaned.startDate) {
      if (!isValidIsoDate(cleaned.startDate)) {
        throw new Error("Start date must be a valid date.");
      }

      if (cleaned.startDate > today) {
        throw new Error("Start date cannot be in the future.");
      }
    }
  } else {
    if (cleaned.startDate) {
      if (!isValidIsoDate(cleaned.startDate)) {
        throw new Error("Start date must be a valid date.");
      }

      if (cleaned.startDate > today) {
        throw new Error("Start date cannot be in the future.");
      }
    }

    if (cleaned.endDate) {
      if (!isValidIsoDate(cleaned.endDate)) {
        throw new Error("End date must be a valid date.");
      }

      if (cleaned.endDate > today) {
        throw new Error("End date cannot be in the future.");
      }
    }

    if (cleaned.startDate && cleaned.endDate && cleaned.startDate > cleaned.endDate) {
      throw new Error("Start date must be before or the same as end date.");
    }
  }

  if (!/^#[0-9a-fA-F]{6}$/.test(cleaned.color)) {
    throw new Error("Color must be a valid hex color.");
  }

  if (cleaned.coverImageDataUrl && !/^data:image\/(png|jpeg|jpg|webp|gif|svg\+xml);base64,/.test(cleaned.coverImageDataUrl)) {
    throw new Error("Cover image must be a valid image data URL.");
  }

  if (cleaned.coverImageDataUrl.length > 1000000) {
    throw new Error("Cover image is too large. Please use an image under 700 KB.");
  }

  if (cleaned.coverImageName.length > 200) {
    throw new Error("Cover image file name must be 200 characters or less.");
  }
}

async function findExistingDuplicate(userId, duplicateKey, excludedBookId = "") {
  const booksRef = collection(db, "users", userId, "books");
  const duplicateQuery = query(
    booksRef,
    where("duplicateKey", "==", duplicateKey),
    limit(2)
  );

  const snapshot = await getDocs(duplicateQuery);
  return snapshot.docs.some((bookDoc) => bookDoc.id !== excludedBookId);
}

export async function addBook(book) {
  const user = requireUser();
  const cleaned = cleanBookInput(book);
  validateBook(cleaned);

  if (await findExistingDuplicate(user.uid, cleaned.duplicateKey)) {
    throw new Error("You already have a book with this same title and publication year.");
  }

  const booksRef = collection(db, "users", user.uid, "books");
  const bookKeyRef = doc(db, "users", user.uid, "bookKeys", cleaned.duplicateKey);
  const newBookRef = doc(booksRef);

  await runTransaction(db, async (transaction) => {
    const existingKey = await transaction.get(bookKeyRef);

    if (existingKey.exists()) {
      throw new Error("You already have a book with this same title and publication year.");
    }

    transaction.set(newBookRef, {
      ...cleaned,
      ownerId: user.uid,
      ownerEmail: user.email || "",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    transaction.set(bookKeyRef, {
      bookId: newBookRef.id,
      title: cleaned.title,
      titleKey: cleaned.titleKey,
      year: cleaned.year,
      createdAt: serverTimestamp(),
    });
  });

  return newBookRef.id;
}

export async function updateBook(bookId, book) {
  const user = requireUser();
  const cleaned = cleanBookInput(book);
  validateBook(cleaned);

  if (await findExistingDuplicate(user.uid, cleaned.duplicateKey, bookId)) {
    throw new Error("You already have a book with this same title and publication year.");
  }

  const bookRef = doc(db, "users", user.uid, "books", bookId);
  const newKeyRef = doc(db, "users", user.uid, "bookKeys", cleaned.duplicateKey);

  await runTransaction(db, async (transaction) => {
    const existingBook = await transaction.get(bookRef);

    if (!existingBook.exists()) {
      throw new Error("This book no longer exists.");
    }

    const previousKey = existingBook.data().duplicateKey || "";
    const existingKey = await transaction.get(newKeyRef);

    if (existingKey.exists() && existingKey.data().bookId !== bookId) {
      throw new Error("You already have a book with this same title and publication year.");
    }

    transaction.update(bookRef, {
      ...cleaned,
      ownerId: user.uid,
      ownerEmail: user.email || "",
      updatedAt: serverTimestamp(),
    });

    if (previousKey && previousKey !== cleaned.duplicateKey) {
      transaction.delete(doc(db, "users", user.uid, "bookKeys", previousKey));
    }

    transaction.set(newKeyRef, {
      bookId,
      title: cleaned.title,
      titleKey: cleaned.titleKey,
      year: cleaned.year,
      updatedAt: serverTimestamp(),
    });
  });
}

export async function deleteBook(bookId, duplicateKey = "") {
  const user = requireUser();
  const bookRef = doc(db, "users", user.uid, "books", bookId);

  await runTransaction(db, async (transaction) => {
    const existingBook = await transaction.get(bookRef);

    if (!existingBook.exists()) {
      return;
    }

    const keyToDelete = duplicateKey || existingBook.data().duplicateKey || "";
    transaction.delete(bookRef);

    if (keyToDelete) {
      transaction.delete(doc(db, "users", user.uid, "bookKeys", keyToDelete));
    }
  });
}

export function watchMyBooks(callback, errorCallback = console.error) {
  const user = requireUser();
  const booksRef = collection(db, "users", user.uid, "books");
  const booksQuery = query(booksRef, orderBy("createdAt", "desc"));

  return onSnapshot(
    booksQuery,
    (snapshot) => {
      const books = snapshot.docs.map((document) => ({
        id: document.id,
        genre: "Other",
        rating: 0,
        year: "",
        coverImageDataUrl: "",
        coverImageName: "",
        ...document.data(),
      }));

      callback(books);
    },
    errorCallback
  );
}

export async function getMyBooks() {
  const user = requireUser();
  const booksRef = collection(db, "users", user.uid, "books");
  const booksQuery = query(booksRef, orderBy("createdAt", "desc"));
  const snapshot = await getDocs(booksQuery);

  return snapshot.docs.map((document) => ({
    id: document.id,
    coverImageDataUrl: "",
    coverImageName: "",
    ...document.data(),
  }));
}


export async function importBooks(books) {
  if (!Array.isArray(books)) {
    throw new Error("Import file must contain a books array.");
  }

  const results = {
    imported: 0,
    skipped: 0,
    errors: []
  };

  for (const [index, book] of books.entries()) {
    try {
      await addBook(book);
      results.imported += 1;
    } catch (error) {
      const message = String(error?.message || error);

      if (message.includes("same title and publication year")) {
        results.skipped += 1;
        continue;
      }

      results.errors.push({
        index,
        title: String(book?.title || `Book ${index + 1}`),
        message
      });
    }
  }

  return results;
}
