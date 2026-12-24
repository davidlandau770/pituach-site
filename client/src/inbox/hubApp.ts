/** The Android app (android/) shows this page, and gives it these. Undefined in a browser. */
interface HubApp {
  /** Someone is signed in, so the app can report this phone for notifications */
  signedIn(): void;
  /** Opens the phone's own notification settings of the app */
  openNotificationSettings(): void;
}

declare global {
  interface Window {
    HubApp?: HubApp;
  }
}

export const hubApp = window.HubApp;
