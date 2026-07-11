//storage.js
//Handles uploading files to Firebase Storage
//Right now just used for profile photos but can be expanded later
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { storage, auth } from "./firebase.js";

//uploadProfilePhoto(file)
//Takes an image File object and uploads it to Firebase Storage under the user's uid
//Returns the public download URL so it can be saved to Firestore and Firebase Auth profile
//Throws if the user is not logged in
export async function uploadProfilePhoto(file) {
    const user = auth.currentUser;
    if (!user) throw new Error("You must be logged in to upload a photo.");

    //Stores each user's photo at profile-photos/{uid} so it overwrites the old one each time
    const photoRef = ref(storage, `profile-photos/${user.uid}`);
    await uploadBytes(photoRef, file);
    return await getDownloadURL(photoRef);
}
