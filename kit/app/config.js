// Online settings: they tell the site which Firebase project it belongs to.
// set-up.cmd writes them here from your own Firebase project. They are not secrets: every
// visitor's browser receives them. What protects the data is the rules in database.rules.json.
//
// While this says null, the site is "Not online yet": it still opens, and everything is
// kept only in the browser that opened it. Nothing is sent anywhere.
//
// After set-up it looks like this (with your project's own values):
//   export const firebaseConfig = {
//     apiKey: "...", authDomain: "YOUR-PROJECT.firebaseapp.com", databaseURL: "https://...",
//     projectId: "YOUR-PROJECT", storageBucket: "...", messagingSenderId: "...", appId: "..."
//   };
export const firebaseConfig = null;
