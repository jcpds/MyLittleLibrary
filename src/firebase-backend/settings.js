//This file handles all user settings backend logic
//It reads and writes user preferences to Firestore
//users/{uid}/settings/preferences

//Import the Firestore functions we need
import {doc, getDoc, setDoc, serverTimestamp} from "firebase/firestore";
//Import Firebase auth and database from config file
import {auth,db} from "./firebase.js";

//Checks to see if user is logged in before doing anything
//Will throw an error if not logged in
function requireUser()
{
    const user = auth.currentUser;
    if (!user) throw new Error ("You must be logged in to access settings.");
    return user;
}

//getUserSettings()
//Fethches current user's saved settings
//If the user has no saved settings, it returns default
export async function getUserSettings()
{
    const user = requireUser();
    //Points to user settings document in Firestore
    const settingsRef = doc(db, "users", user.uid, "settings", "preferences");
    //Fetches the document
    const snap = await getDoc(settingsRef);
    //If settings are found it returns them
    if(snap.exists())
    {
        return snap.data();
    }
    else
    //If no settings found, returns default
    {
        return {
            displayName: user.displayName || "",
            photoURL: user.photoURL || "",
            readingGoal: 0,
            readingGoalTimeframe: "year", //Default timeframe can be a "week", "month", or "year"
            notifications: {banner: false, email: false},
        };
    }
}

//updateUserSettings()
//Saves updated settings for the current user to firestore
//Only updates the fields that are pased in wont wipe anything out any existing fields

//Expected shape of the settings object:
//{
//  displayName: string (optional),
//  photoURL: string (optional),
//  readingGoal: number (How many books they want to read)
//  readingGoalTimeFrame: (The timeframe that they want to accomplish the goal by)
//  notifications: boolean (optional),
//}

export async function updateUserSettings(settings)
{
    const user = requireUser();
    //Validates the settings object to ensure it has the correct types and values
    if(settings.readingGoal !== undefined)
    {
        const goal = Number(settings.readingGoal);
        if(isNaN(goal) || goal < 0)
        {
            throw new Error("Reading goal must be a positive number.");
        }
        settings.readingGoal = goal;
    }
    if(settings.readingGoalTimeframe !== undefined)
    {
        const validTimeframes = ["week", "month", "year"];
        if(!validTimeframes.includes(settings.readingGoalTimeframe))
        {
            throw new Error("Timeframe must be week, month, or year.");
        }
    }
        //Makes sure that notifications preference is a boolean
    if (settings.notifications !== undefined)
    {
        const {banner, email} = settings.notifications;
        if(typeof banner !== "boolean" || typeof email !== "boolean")
        {
            throw new Error("Notification settings must be true or false.");
        }
    }
    //Points to user settings document in Firestore
    const settingsRef = doc(db, "users", user.uid, "settings", "preferences");
    //Writes the settings to Firestore
    //Merge: True means we only update the fields passed in
    //Existing fields not mentioned are left alone
    await setDoc(settingsRef,
        {
            ...settings,
            updatedAt: serverTimestamp(), //Automatically tracks when settings were last changed
        },
        {merge: true}
    );
}