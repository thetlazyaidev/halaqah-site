# A website for your halaqah

Everything you need to put your own halaqah website online, for free, at an address of your own.

## [⬇ Download the kit](https://github.com/thetlazyaidev/halaqah-site/releases/latest/download/halaqah-site.zip)

(One `.zip` file, about 17 MB. The guide is inside.)

## What it does

- **In the room:** a big screen for the TV, a remote for the teacher, and one phone per team to answer together. Quizzes, matching, a buzzer, a question board and more.
- **Between halaqahs:** each student has a page of their own with goals and homework, and a garden that grows as they do them.
- **For the teacher:** build a lesson by hand, or let any AI chat write it for you to check. Themes for the slides, and flyers to invite people.
- **Languages:** English, and twelve more that you can switch on. An AI made the translations, and nobody has checked them yet.

## What you need

- A computer with Windows 10 or 11.
- A Google account that you will keep.
- About an hour, once. You do not need to know anything about programming.

It costs nothing. It runs on Google's free Firebase plan, which needs no payment card.

## How to begin

1. Download the kit with the link above.
2. Right-click the `.zip` file and choose **"Extract All"**. Type `C:\halaqah-site` as the place, and press "Extract".
3. Open the file **`START-HERE`** in that folder. It explains the easiest way: a free AI chat that walks you through each step.

Windows may warn you about `set-up.cmd`, because it does not know the file. Press "More info", then "Run anyway". Only do this with a kit that you downloaded from this page.

## Good to know

- **Your copy is yours alone.** It runs in your own Google account, under a name you choose. Your students' data is kept there, and nobody else's site can see it.
- **You answer for your students' data.** The guide says what the site keeps and what to tell parents.
- **This kit is new.** If the set-up stops, read what it says and start it again: it is safe to run as often as you need.
- **Newer versions** will appear on this page. The file `update` in your folder puts one in and keeps your lessons, your students and your settings.

## Who may use it

- **Free to use** for your halaqah, masjid, school or home.
- **Free to read, change and share**, as long as it stays free and the licence goes with it.
- **Not for sale, and not for making a profit.**

The exact words are in [LICENSE.txt](LICENSE.txt) (PolyForm Noncommercial 1.0.0). Because selling is not allowed, this is not "open source" in the strict meaning of the word; the code is open for everyone to read, change and share.

## For people who write code

The whole code is in the folder [`kit`](kit), file for file the same as in the download. It is plain JavaScript, HTML and CSS: nothing to install and nothing to build.

- `kit/app` is the website, `kit/database.rules.json` says who may read and write what, and `kit/tools` holds the set-up and update scripts.
- To try it on your own computer without any account: run `python -m http.server 8000 --directory kit/app` and open `http://localhost:8000/?local=1`. What you make there stays in your browser.
