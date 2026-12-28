# Exam with Arix — free deployment

## Website
Enable GitHub Pages: repository Settings → Pages → Deploy from a branch → main → /(root).
Website: https://ankusharya985.github.io/Exam-with-Arix/
Admin: https://ankusharya985.github.io/Exam-with-Arix/admin.html

## Firebase (Spark / free)
1. Enable Authentication → Sign-in method → Email/Password.
2. Create Firestore database.
3. Copy the rules from firestore.rules into Firebase Console → Firestore Database → Rules, then Publish.
4. Use admin.html with the authorized admin account to create tests and publish them.

## Important scoring limitation
This no-server version calculates scores in the student's browser. Correct answers are stored in published question documents, so a technically experienced student could inspect them; browser-based scores and leaderboard entries can also be manipulated. Do not use it for high-stakes exams. Secure, tamper-resistant scoring requires a trusted backend, which is not included in this Spark-only static-hosting setup.

Cloud Functions files are retained in the repository but are not required by the website.
