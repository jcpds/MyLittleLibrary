import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
} from "firebase/firestore";
import { auth, db } from "./firebase.js";

function requireUser() {
  const user = auth.currentUser;

  if (!user) {
    throw new Error("You must be logged in to use books.");
  }

  return user;
}

function cleanBookInput(book) {
  return {
    title: String(book.title || "").trim(),
    author: String(book.author || "").trim(),
    synopsis: String(book.synopsis || "").trim(),
    tags: String(book.tags || "").trim(),
    status: book.status || "unread",
    notes: String(book.notes || "").trim(),
    rating: Number(book.rating || 1),
    startDate: book.startDate || "",
    endDate: book.endDate || "",
    color: book.color || "#4f46e5",
  };
}

export async function addBook(book) {
  const user = requireUser();
  const cleaned = cleanBookInput(book);

  if (!cleaned.title) {
    throw new Error("Book title is required.");
  }

  if (!cleaned.author) {
    throw new Error("Book author is required.");
  }

  if (!["read", "reading", "unread"].includes(cleaned.status)) {
    throw new Error("Book status must be read, reading, or unread.");
  }

  if (cleaned.rating < 1 || cleaned.rating > 5) {
    throw new Error("Rating must be between 1 and 5.");
  }

  const booksRef = collection(db, "users", user.uid, "books");

  const docRef = await addDoc(booksRef, {
    ...cleaned,
    ownerId: user.uid,
    ownerEmail: user.email || "",
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  return docRef.id;
}

export async function deleteBook(bookId) {
  const user = requireUser();
  const bookRef = doc(db, "users", user.uid, "books", bookId);
  await deleteDoc(bookRef);
}

export function watchMyBooks(callback) {
  const user = requireUser();
  const booksRef = collection(db, "users", user.uid, "books");
  const booksQuery = query(booksRef, orderBy("createdAt", "desc"));

  return onSnapshot(booksQuery, (snapshot) => {
    const books = snapshot.docs.map((document) => ({
      id: document.id,
      ...document.data(),
    }));

    callback(books);
  });
}
