# Qayedatul Bayan: lesson videos and quizzes

Each lesson has a page at `k<book>/<lesson>/` (for example `k1/02/` = Kids 1, lesson 2, Alif). The QR code printed in the book opens that page: tutorial video on top, a 5-question tap quiz with Bangla audio below.

- `assets/quiz.js`, `assets/quiz.css`: shared quiz engine and style
- `assets/a/`: shared feedback audio (correct, try again, finished)
- `k1/02/index.html`: lesson data (`window.LESSON`): YouTube id (or local `video.mp4`), questions, audio files
- `qr/`: QR code images for the book

Hosted free with GitHub Pages (Settings → Pages → Deploy from branch `main`, folder `/`).

Lessons are locked to book buyers: `assets/lock.js` asks for the access code printed with the book and gets the book key from the order Sheet's Apps Script.

Access-code lock: OFF since 31 Dec 2026 (all lessons open). To lock again, run access/encrypt_site.py from the project files.
