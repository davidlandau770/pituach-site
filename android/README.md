# אפליקציית מרכז הפניות

מסך הפניות (`https://pituach770.com/inbox`) כאפליקציית אנדרואיד, עם התראה על כל הודעה ותשובה מתוך ההתראה. מיועדת רק לבעלים.

- **המסך** הוא הדף הרגיל של האתר. שינוי בו (`client/src/inbox`) מגיע לאפליקציה בלי גרסה חדשה.
- **התראה:** השרת (`server/src/hub/hub.notify.ts`) שולח דרך Firebase את האתר, השם וההודעה, והאפליקציה בונה את ההתראה. הודעה שנקראה או נענתה במקום אחר נעלמת גם מהטלפון.
- **תשובה מההתראה** נשלחת ברקע. בלי רשת היא מחכה. אם היא נכשלת 6 פעמים, או שהשרת מסרב לה, מופיעה התראה עם מה שנכתב.
- **בחירת אתרים:** כפתור "התראות" במסך, מופיע רק באפליקציה. הבחירה נשמרת לכל טלפון בנפרד.
- יציאה מהחשבון מפסיקה את ההתראות בטלפון הזה. הכניסה מתחדשת לבד כל עוד משתמשים באפליקציה, ונגמרת אחרי 90 יום בלי שימוש.

## הגדרת Firebase (פעם אחת)

1. ב-https://console.firebase.google.com יוצרים פרויקט, בלי Google Analytics.
2. מוסיפים אפליקציית Android עם שם החבילה `com.pituach770.inbox`, ומורידים את `google-services.json` אל `android/app/`. הקובץ לא נכנס ל-git.
3. Project settings ← Service accounts ← Generate new private key. כל התוכן של הקובץ שירד נכנס ב-Render למשתנה `FIREBASE_SERVICE_ACCOUNT_JSON`. הקובץ הזה הוא סיסמה.

ב-`https://pituach-site.onrender.com/api/contact/status` השדה `hubNotifications` צריך להיות `true`.

## בנייה

`gradlew` לא עובד מתיקייה עם שם בעברית, לכן מריצים את Gradle 8.13 עצמו, למשל מ-Android Studio או מ-`~/.gradle/wrapper/dists`:

`gradle -p android :app:bundleRelease`

- הקובץ ל-Google Play: `app/build/outputs/bundle/release/app-release.aab`. לפני כל העלאה מגדילים את `versionCode`.
- מפתח החתימה והסיסמה שלו נמצאים בתיקייה `.pituach770` שבתיקיית המשתמש. כדאי לשמור עותק מחוץ למחשב. בלעדיהם הקובץ נבנה לא חתום.

## בדיקה באמולטור

גרסת debug פונה ל-`http://localhost:5190` (אחרי `adb reverse tcp:5190 tcp:5190`). בלי `google-services.json` היא נרשמת כ-`debug-phone`, ו-`DebugPush` מקבל הודעות במקום Firebase. בשרת מקומי `FCM_TEST_URL` מפנה את השליחה לכתובת בדיקה.
