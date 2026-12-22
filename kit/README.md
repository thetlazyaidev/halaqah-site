# Your own copy of the halaqah site

This folder is a complete copy of a website for running an interactive halaqah: a big screen for the TV, a
remote for the teacher, and one phone per team. Between halaqahs, students have a page of their own with the
week's goals and homework, and a garden that grows as they do them. How to use it is explained inside the site
itself ("Help" on the Teacher dashboard). (If this text is too much at once, open `START-HERE.txt` first.)

This copy is **yours alone**. It runs in your own free Google account, at your own web address, with your own
name on it. Your students' data is kept in your project only. Nobody else's site can see it, and you cannot see
theirs.

## What you need

- A computer with Windows 10 or 11.
- A Google account that you will keep (the site will belong to it). Turn on 2-Step Verification for it first:
  <https://myaccount.google.com/security>.
- About 1 GB of free space on the computer.
- About an hour, once.

It costs nothing. Google's free Firebase plan (called "Spark") is enough, and it needs no payment card. If
Google ever asks you to upgrade or to add a card, you can say no: the site works on the free plan.

A few words you will meet:

- **Firebase**: Google's service that keeps the site online and keeps its live data.
- **Firebase console**: Firebase's website, where you make and manage your project:
  <https://console.firebase.google.com>.
- **Project**: your own space in Firebase. Its **project ID** becomes your address: `https://PROJECT-ID.web.app`.
- **Upload**: copying the site from this folder to Google, so that any phone can open it.

## First: put this folder in its place

If the kit is still a `.zip` file, right-click it, choose **"Extract All"**, type `C:\halaqah-site` as the place, and
press "Extract". Keep that folder: you need it again for every update. Two places cause trouble: inside the zip
itself (nothing works there), and inside OneDrive (it holds on to files). On many computers "Documents" and
"Desktop" are inside OneDrive.

## Setting it up, with an AI helper

The easiest way: open any free AI chat (for example ChatGPT, Gemini, Claude or Copilot), copy the whole block
below (the same text is in the file `AI-HELPER.txt`), paste it into the chat and send it. The AI then walks you
through each step and waits for you. If something shows an error, tell the AI what the screen says.

**Never paste a password, a sign-in code, or any student's name or email into the chat.** The AI never needs
them.

```text
Please be my patient helper. I am not technical. I want to put my own copy of a halaqah website online, using
a kit that I have already downloaded to my Windows computer. Walk me through it ONE small step at a time: give
me one step, then wait until I write "done" (or tell you what I see) before you give the next one. Use plain,
short sentences. When a screen looks different from what you expected, ask me what I see, and help me find the
right button. If I show you an error, explain what it means in plain words and tell me what to do next.

Safety rules for you: never ask me for a password, a sign-in code or a verification code, and never accept
one. If I paste one by mistake, tell me not to, and to change that password. Never ask for my students' names
or emails. I will only ever type my password on Google's own pages or on my own site.

Facts about this kit (use them; do not guess other ways):
- The kit is a folder. It holds set-up.cmd, update.cmd, START-HERE.txt, README.md, and the folders app and tools.
  If it came as a .zip file, I right-click it and choose "Extract All" first, and type C:\halaqah-site as the
  place. The scripts must be run from the extracted folder, not from inside the zip, and better not from a
  folder inside OneDrive (often "Documents" and "Desktop" are).
- The site runs on Google Firebase, on the free "Spark" plan. No payment card is needed. If Firebase asks me to
  upgrade or to add billing, the answer is no.
- The Firebase console is https://console.firebase.google.com . Its menus change from time to time: if a menu
  name below is not there, tell me to use the search box at the top of the console, or look under
  "All products". Older consoles put everything under "Build".
- set-up.cmd is a double-click script that does the rest after the clicks below. It explains each step itself,
  and it can be run again safely at any time.

The steps:
1. Google account. I sign in to the Firebase console with the Google account that will own the site. Remind me
   to turn on 2-Step Verification for it (https://myaccount.google.com/security) if it is not on.
2. Make the project. In the console: "Create a project" (or "Get started by setting up a Firebase project").
   I type a name. Under the name the console shows the project ID; it will be my address
   (https://PROJECT-ID.web.app) and can never be changed afterwards, so I may press the pencil next to it to
   choose a better one now. If asked about Gemini or Google Analytics, I can switch them off: the site needs
   neither. Then "Create project" and "Continue".
3. Make the database. In my project's left menu: "Realtime Database" (under "Databases & Storage", or "Build").
   "Create database". Choose the location nearest to me. Choose "Start in locked mode" (the set-up script
   uploads the site's own rules later). Finish with "Enable" or "Done".
4. Switch on two sign-in kinds. Left menu: "Authentication" (under "Security", or "Build"). Press
   "Get started" if it shows. Open the "Sign-in method" tab. Choose "Email/Password", switch on the first
   switch only (leave "Email link" off), and "Save". Then "Add new provider", "Anonymous", switch it on,
   "Save". (Email/Password is for teachers and students; Anonymous is for the team phones and the big screen.)
   Optional, only if I want "Continue with Google" on my site: "Add new provider", "Google", switch it on,
   choose my support email from the list, "Save". Later I also tick "Show Continue with Google on the sign-in
   page" on my site: Teacher dashboard > People > Sign-in.
5. Register a web app. Go to "Project Overview" (top left). Press the web icon "</>" (or "Add app" and then the
   web icon). Type a nickname such as "site". I do not need to tick "Also set up Firebase Hosting". Press
   "Register app". The console then shows some code with "firebaseConfig": I do not need to copy it now, the
   set-up script fetches it. Press "Continue to console".
6. Run the set-up. In the kit's folder, I double-click set-up.cmd. If Windows shows "Windows protected your
   PC", I press "More info" and then "Run anyway" (only for this file, from the kit I trust). A black window
   opens, asks "Ready to begin?" (I type Y and press Enter), and explains each of its nine steps:
   1 of 9: finds Google's official Firebase tool, or downloads it when I answer Y (from
     https://firebase.tools/bin/win/instant/latest, about 300 MB, several minutes);
   2 of 9: signs the tool in to my Google account in my browser: I choose the account that owns the project and
     press "Allow". If the window first asks about usage information or Gemini, either answer is fine. Then it
     asks whether the account it shows is the right one;
   3 of 9: lists my projects; I type the number of mine;
   4 of 9: checks that the database exists;
   5 of 9: fetches my web app's settings into the file app\config.js. If it cannot, it asks me to paste them
     from: the gear next to "Project Overview" > "Project settings" > "General" > "Your apps" > "SDK setup and
     configuration" > "Config". I paste them into the black window, NOT into this chat;
   6 of 9: checks that my project has a web address, and shows the address: I write it down. If there is none, it
     asks me to open "Hosting" in the console (under "Hosting & Serverless", or "Build"), press "Get started" and
     press "Next" through to the end, without typing the commands it shows;
   7 of 9: asks whether both sign-in kinds are switched on (Y if step 4 above is done; N lets it try itself);
   8 of 9: asks for the name of my site (up to 24 letters; Enter keeps "My Halaqah"). Visitors see it on the browser
     tab, under the icon on a phone's home screen and on the pages;
   9 of 9: checks the files and uploads the site and its database rules when I answer Y. At the end it offers to
     open my new site.
   If anything stops it, I read the message and double-click set-up.cmd again.
7. Make the organizer's account, straight away. I open my site's address with /#/signin behind it (the set-up
   window shows it) and press "First time here? Create the organizer's account". The first account made on the
   site becomes its organizer, who adds teachers and lets students in, so I do this before I give anyone the
   address. I use an email I can open, and a long password that I type only there.
8. Look around: Teacher dashboard > Settings (the site's name again, the class's town for the prayer times, other
   languages), and "Help" on the Teacher dashboard.
9. Tell me where to read more: README.md in the kit, and "Help" on the Teacher dashboard.

Common errors and what they mean:
- "Not logged in", "Failed to authenticate" or "credentials" errors: the Firebase tool is not signed in. Run
  set-up.cmd again; it signs in again.
- "The internet does not answer": check the connection. Some school or mosque Wi-Fi blocks downloads: a phone's
  hotspot helps.
- "403", "permission denied" or "does not have permission": the tool is signed in with a different Google
  account from the one that owns the project. Run set-up.cmd again: when it asks whether that is the right
  Google account, answer N, and it signs the tool out and in again so I can choose the right one.
- "database" or "Realtime Database" not found, or the rules upload fails: step 3 is not done yet.
- "Hosting site" or "site not found": open Hosting in the console and press "Get started" (see step 6).
- "auth/operation-not-allowed" or "this sign-in is not switched on" on my site: step 4 is not done yet.
- "running scripts is disabled on this system": I opened a .ps1 file. Double-click set-up.cmd instead. If
  set-up.cmd itself says it, the computer is managed by a school or a company: use another computer.
- "This file is still inside the zip" or "A part of the kit is missing": extract the zip first (see the facts).
- Windows refuses the file and shows no "Run anyway": I right-click the .zip file, choose "Properties", tick
  "Unblock" at the bottom, press "OK", and extract it again.
- "The Firebase tool is in this folder but does not start": Windows or a virus scanner stopped it. Windows Security
  > "Protection history" shows it.
If I paste an error, remind me to remove any email address from it first.

Begin with the first step now.
```

## Setting it up without an AI

The same steps, short:

1. Sign in to the Firebase console (<https://console.firebase.google.com>) with the Google account that will
   own the site.
2. **Make your Firebase project:** "Create a project", a name, check the project ID (it becomes your address and
   cannot be changed later), Google Analytics can be off, "Create project".
3. **Make its database:** "Realtime Database" in the left menu (under "Databases & Storage" or "Build"),
   "Create database", the location nearest you, "Start in locked mode".
4. **Switch on sign-in:** "Authentication" (under "Security" or "Build"), "Get started", "Sign-in method":
   switch on "Email/Password" (first switch only) and "Anonymous", saving each.
5. **Register a web app:** "Project Overview", the web icon `</>`, a nickname, "Register app".
6. **Double-click `set-up.cmd`** in this folder and follow the window. It downloads Google's Firebase tool if
   needed, signs it in (in your browser), writes your settings into `app\config.js`, asks for your site's name,
   and uploads the site.
7. **Straight away, make the organizer's account** at the address the window shows, with `/#/signin` behind it.

If a menu name is different, use the search box at the top of the console. The set-up window says honestly
which steps it could not do, and how to do them by hand. You can stop and start it again at any time.

## After it is online

- **The first account is the organizer.** Open your address with `/#/signin` behind it and press "First time
  here? Create the organizer's account". Do this before you give anyone the address. Keep that password long, and
  only ever type it into your own site.
- **Teachers and students** make their own accounts on your site; you let the students in on Teacher dashboard >
  People. The three dots beside a name make someone a teacher. The tab "Roles" there says what each teacher may
  do: you tick it.
- **A student's page** opens by itself when a student who was let in opens your address: their goals and homework,
  and their garden. A phone can keep the site on its home screen like an app ("Add ... to my phone" in the
  student's menu shows how).
- **The class's town** (Settings > Gardens > Town) is needed for the prayer times. Your site does not know it
  until you choose it.
- **Other languages:** Settings > This site > Languages switches on any of twelve: Arabic, Urdu, Turkish, Somali,
  French, Bengali, Persian, Bosnian, Albanian, Hindi, Pashto and Indonesian. Each phone then chooses its own, with
  the button with the globe. The translations were made by an AI and were not checked by a speaker of each
  language. "Help" explains how a lesson of yours is translated too.
- **Themes:** a lesson and a flyer can wear one of 115 ready themes, or one you make.
- **Another name for the site:** Settings > This site > Name changes it on the pages. To change it on the browser
  tab and on the home screen too, double-click `set-up.cmd` again and type the new name at step 8.

## Sharing lessons with another halaqah leader

Each copy is separate, so lessons move between copies as files:

- On your Teacher dashboard, press the three dots on a lesson, then **"Save as a file"**. Send the file (for
  example by email or WhatsApp).
- The other leader opens Teacher dashboard > Settings > This site > Backups and presses **"Add a lesson from a
  file"**.

Save all your own lessons in the same place once a month ("Back up your lessons"), and keep that file somewhere
safe. It is the only copy outside your online database.

## Updating your copy later

If you never update, your site keeps working as it is. When there is a newer kit:

1. Get its zip file. Newer versions will be on GitHub: <https://github.com/thetlazyaidev/halaqah-site> (press "Download the kit" there).
2. Double-click **`update.cmd`** in THIS folder (your current copy, not the new kit) and drag the new zip file
   into its window when it asks. Do it between halaqahs.

It makes a dated backup in the folder `backups` first, puts in the new files, keeps your own settings
(`app\config.js` and `.firebaserc`) and your site's name, checks the files, and asks before it uploads. Your
lessons, accounts and gardens are in your online database: an update never touches them.

**Going back:** double-click `update.cmd` again and drag in the dated folder from `backups` instead of a new kit.
Old backups can be deleted when all is well.

If you changed code in the folder `app` yourself, an update replaces it (your version stays in the backup).

## Your duties to your students

When your site is online, **you hold your students' names and emails**, and you answer for them.

- Tell students and their parents what the site keeps: a name, an email address, their answers and their tasks.
  Ask the parents of young students first, and look up what the law asks where you live.
- Keep 2-Step Verification on for the Google account that owns the site, and use a long password for your
  organizer account on the site.
- Never share your Firebase console, your Google account or your organizer account with anyone. Make other
  people teachers on People instead, with only the ticks they need.
- Never paste students' names, emails or answers into an AI chat or anywhere outside your site.
- A student's garden and the days they ticked are private, even from teachers. Do not try to work around that.
- When someone asks for their account to be removed, remove it (People, the three dots, "Delete for good"). They can
  also do it themselves in their settings ("Delete my account").
- If you stop running the site, delete the Firebase project (console > Project settings > "Delete project"),
  so no student data is left behind.

## Who may do what with it

You may use this kit for free, change it as you like, and give it to others for free. You may not sell it or use it
to make a profit. The original kit and the original site stay with their maker, and only the maker changes them. The
exact words are in `LICENSE.txt`.

## What is in this folder

| | |
| --- | --- |
| `app` | the whole website (the only part that goes online) |
| `app\config.js` | your project's settings (written by `set-up.cmd`; yours, kept by updates) |
| `database.rules.json` | who may read and write what in your database (uploaded with the site) |
| `firebase.json` | what Firebase uploads, and how |
| `set-up.cmd` | puts this copy online in your project (safe to run again) |
| `update.cmd` | updates this copy from a newer kit |
| `tools` | the scripts the two `.cmd` files run |
| `LESSON-FORMAT.md` | how lessons are written (the same text the site gives an AI to write a lesson) |
| `START-HERE.txt` | this guide in one page |
| `AI-HELPER.txt` | the text to paste into an AI chat, by itself |
| `LICENSE.txt` | who may do what with this kit |

Written later, not in the kit: `.firebaserc` (which project this folder uploads to), `site-name.txt` (your site's
name), the folder `firebase-tool` (Google's Firebase tool, if it was downloaded) and, after an update, `backups`.
If something went wrong there may be a `firebase-debug.log`: delete it, and never send it to anyone (it can hold your
email address).
