# שירות הפניות המרכזי

השרת הזה מקבל את טופסי יצירת הקשר של כל האתרים. בכל פנייה הוא:

1. בודק שהאתר מוכר (לפי `clientId`).
2. מוסיף שורה ללשונית "כל הפניות" בגיליון המרכזי, עם שם האתר.
3. מוסיף שורה ללשונית "פניות" בגיליון של האתר, אם הוגדר לו גיליון.
4. שולח לבעל האתר מייל "פנייה חדשה". השבה למייל עונה ישירות לפונה.
5. שולח לפונה מייל תודה.

הפנייה נחשבת כהצלחה אם נשמרה בגיליון כלשהו או שהמייל לבעל האתר נשלח. כל כישלון נרשם בלוגים של Render עם הסיבה.

## הגדרה חד־פעמית

### 1. חשבון שירות ב-Google (לכתיבה לגיליונות)

1. נכנסים ל-https://console.cloud.google.com ויוצרים פרויקט, למשל `contact-hub`.
2. APIs & Services ← Library ← מחפשים **Google Sheets API** ← Enable.
3. IAM & Admin ← Service Accounts ← Create service account. שם: `contact-hub`. בלי תפקידים.
4. נכנסים לחשבון שנוצר ← Keys ← Add key ← Create new key ← JSON. קובץ יורד למחשב.
   הקובץ הזה הוא סיסמה: לא שולחים אותו לאף אחד ולא מכניסים אותו ל-git.
5. יוצרים Google Sheet מרכזי, למשל "פניות מכל האתרים".
   Share ← מוסיפים את כתובת חשבון השירות (`...@...iam.gserviceaccount.com`, מופיעה בקובץ תחת `client_email`) בתור **Editor**.
6. מזהה הגיליון הוא החלק בכתובת שבין `/d/` לבין `/edit`.

לשונית נפרדת לאתר מסוים: מכניסים את שם הלשונית ב-`sheetTab` של האתר. אם הלשונית בגיליון אחר, משתפים גם אותו עם חשבון השירות ומכניסים את המזהה שלו ב-`sheetId`.

השרת קורא את שורת הכותרות של כל לשונית וכותב כל ערך לעמודה ששמה מתאים: Client ID, אתר, שם, אימייל/מייל, טלפון/פלאפון, הודעה, תאריך/זמן (נקודתיים ורווחים לא משנים). עמודות אחרות נשארות ריקות. לשונית שלא קיימת נוצרת עם כותרות.
הלשוניות נוצרות לבד בפנייה הראשונה.

### 2. Resend (לשליחת מיילים)

1. נרשמים ב-https://resend.com.
2. Domains ← Add domain ← `pituach770.com`.
3. מוסיפים ב-Cloudflare את רשומות ה-DNS ש-Resend מציג, ומחכים ש-Resend יראה Verified.
4. API Keys ← Create API key, עם הרשאת Sending access.

### 3. משתנים ב-Render (שירות `pituach-site` ← Environment)

| משתנה | ערך |
|---|---|
| `GOOGLE_SERVICE_ACCOUNT_JSON` | כל התוכן של קובץ ה-JSON מסעיף 1 |
| `CENTRAL_SHEET_ID` | מזהה הגיליון המרכזי |
| `CENTRAL_SHEET_TAB` | שם הלשונית המרכזית (ברירת מחדל: כל הפניות) |
| `RESEND_API_KEY` | המפתח מ-Resend |
| `MAIL_FROM_ADDRESS` | `noreply@pituach770.com` |
| `CONTACT_SITES` | ראו למטה |
| `CORS_WHITE_LIST` | הכתובות של כל האתרים ששולחים פניות |

את `GOOGLE_SHEET_URL` ו-`SITE_URL` אפשר למחוק, הם כבר לא בשימוש.

`CONTACT_SITES` הוא JSON, לפי ה-`clientId` שכל אתר שולח (`VITE_CLID` באתר):

```json
{
  "pituach_770": {
    "name": "פיתוח 770",
    "url": "https://pituach770.com",
    "ownerEmail": "המייל-שלך@gmail.com"
  }
}
```

`sheetTab` אופציונלי: לשונית נוספת רק לפניות של האתר הזה. `sheetId` אופציונלי: הגיליון שבו נמצאת הלשונית הזו, אם הוא לא הגיליון המרכזי.

### 4. בדיקה

`https://pituach-site.onrender.com/api/contact/status` מציג מה מוגדר, בלי הערכים עצמם.
כל השדות צריכים להיות `true`, ו-`sites` צריך להיות מספר האתרים.

## הוספת אתר חדש

1. בוחרים לאתר `clientId`, ומגדירים אותו באתר כ-`VITE_CLID`.
2. מוסיפים אותו ל-`CONTACT_SITES` עם שם, כתובת ומייל בעל האתר.
3. מוסיפים את הכתובת שלו ל-`CORS_WHITE_LIST`.
4. בטופס באתר שולחים `POST` ל-`https://pituach-site.onrender.com/api/contact` עם `{ name, email, message, clientId }`.
