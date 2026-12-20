import type { ElementType } from "react";
import WebIcon from "@mui/icons-material/Web";
import StorageIcon from "@mui/icons-material/Storage";
import SmartphoneIcon from "@mui/icons-material/Smartphone";
import BoltIcon from "@mui/icons-material/Bolt";
import RocketLaunchIcon from "@mui/icons-material/RocketLaunch";
import EmojiEventsIcon from "@mui/icons-material/EmojiEvents";
import HeadsetMicIcon from "@mui/icons-material/HeadsetMic";
import LocalShippingIcon from "@mui/icons-material/LocalShipping";
import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import ShieldOutlinedIcon from "@mui/icons-material/ShieldOutlined";
import mehadrinetLogo from "../assets/mehadrinet.svg";

export const TYPEWRITER_PHRASES = [
  "אתרים שמרשימים",
  "אפליקציות שעובדות",
  "קוד שחי ונושם",
  "חוויות שלא נשכחות",
  "מערכות שמחזיקות",
];

export interface ServiceItem {
  icon: ElementType;
  title: string;
  description: string;
  features: string[];
  color: string;
  gradient: string;
}

export const SERVICES: ServiceItem[] = [
  {
    icon: WebIcon,
    title: "פיתוח Front-End",
    description:
      "ממשקי משתמש חיים, מהירים ונוחים לשימוש — כאלה שכיף להישאר בהם. חוויה חלקה, נגישה ומרשימה בכל מסך ובכל מכשיר.",
    features: [
      "React, Next.js & TypeScript",
      "אנימציות חלקות ומדויקות",
      "עיצוב רספונסיבי לכל מסך",
      "UX/UI מוקפד ומודרני",
    ],
    color: "#8578C4",
    gradient: "linear-gradient(135deg, #6B5FA0, #4A5D9A)",
  },
  {
    icon: StorageIcon,
    title: "פיתוח Back-End",
    description:
      "תשתית שורדת עומסים. APIs חזקים, מסדי נתונים יציבים ואבטחה מובנית — שלא נופלים תחת לחץ.",
    features: [
      "Node.js & Express",
      "PostgreSQL",
      "REST & WebSockets",
      "Python & Docker",
    ],
    color: "#5BA3C0",
    gradient: "linear-gradient(135deg, #3D7FA8, #2E6080)",
  },
  {
    icon: SmartphoneIcon,
    title: "אפליקציות מובייל",
    description:
      "אפליקציות נייטיב שנראות, מרגישות ומשיגות ביצועים ברמה מקצועית. קוד אחד, תוצאה שמדהימה.",
    features: [
      "React Native & Expo",
      "Kotlin & Jetpack Compose",
      "WebView",
      "העלאה ל־Google Play",
    ],
    color: "#C48A78",
    gradient: "linear-gradient(135deg, #9E5E48, #7E4888)",
  },
];

export interface StatItem {
  number: number;
  suffix: string;
  label: string;
  icon: ElementType;
  color: string;
}

export const STATS: StatItem[] = [
  {
    number: 6,
    suffix: "+",
    label: "שנות ניסיון",
    icon: BoltIcon,
    color: "#C4A86A",
  },
  {
    number: 4,
    suffix: "+",
    label: "פרויקטים הושלמו",
    icon: RocketLaunchIcon,
    color: "#7ABDD4",
  },
  {
    number: 100,
    suffix: "%",
    label: "שביעות רצון",
    icon: EmojiEventsIcon,
    color: "#7DC49A",
  },
  {
    number: 24,
    suffix: 'ש\'',
    label: "תמיכה וזמינות",
    icon: HeadsetMicIcon,
    color: "#BBA0E0",
  },
];

export interface ProjectItem {
  icon: ElementType;
  title: string;
  description: string;
  tech: string[];
  gradient: string;
  color: string;
  link?: string;
  /** Button text for the link. Defaults to "צפייה בפרויקט". */
  linkLabel?: string;
  /** Logo shown instead of the icon. */
  image?: string;
  /** Small label above the title, e.g. "הפרויקט המוביל". */
  badge?: string;
  /** Show this project on the home page (keep it to 3). */
  onHome?: boolean;
}

/** All projects, newest first. The first 3 marked onHome appear on the home page. */
export const PROJECTS: ProjectItem[] = [
  {
    icon: ShieldOutlinedIcon,
    image: mehadrinetLogo,
    badge: "הפרויקט המוביל",
    title: "מהדרינט",
    description:
      "סינון אפליקציות וגלישה לטלפון, ניהול כל מכשירי המשפחה מחשבון אחד, וחנות אפליקציות שכל אחת מהן נסרקת ונבדקת לפני שהיא מתפרסמת.",
    tech: ["Next.js", "Kotlin", "PostgreSQL", "Python", "Docker"],
    gradient: "linear-gradient(135deg, #0B2A2A, #0F3D3A)",
    color: "#2BB3A3",
    link: "https://mehadrinet.com",
    linkLabel: "לאתר מהדרינט",
    onHome: true,
  },
  {
    icon: LocalShippingIcon,
    title: "מערכת ניהול הפלגות",
    description:
      "מערכת לניהול מסלולים והפלגות לחברת ספינות משא: שיוך הזמנות למסלולים לפי יעדים וקיבולת, חיבור למסד נתונים חיצוני ומפה חיה של הספינות.",
    tech: ["React", "Node.js", "PostgreSQL", "Mapbox"],
    gradient: "linear-gradient(135deg, #12152A, #1A2045)",
    color: "#8A9ECC",
    onHome: true,
  },
  {
    icon: SmartphoneIcon,
    title: "אפליקציית קהילה תורנית",
    description:
      "אפליקציה לאנציקלופדיה תורנית בעברית ובאנגלית: קריאה גם בלי אינטרנט, חזרה למקום שבו עצרתם, התראות על תוכן חדש ושיתוף קטעים.",
    tech: ["React Native", "Expo", "WebView", "OneSignal"],
    gradient: "linear-gradient(135deg, #0D1A28, #162438)",
    color: "#7ABDD4",
    link: "https://play.google.com/store/apps/details?id=il.co.chabadpedia.app",
    linkLabel: "צפייה ב-Google Play",
    onHome: true,
  },
  {
    icon: AutoAwesomeIcon,
    title: "משחק טריוויה",
    description:
      "משחק חידות אינטראקטיבי: בוחרים רמת קושי ועונים על שאלות ברצף, עם מעקב אחרי זמן הפתרון ושמירת שיא אישי לכל שחקן.",
    tech: ["Node.js", "MongoDB", "Supabase"],
    gradient: "linear-gradient(135deg, #0F1520, #1A1F35)",
    color: "#BBA0E0",
  },
];

export interface FeaturedPart {
  title: string;
  text: string;
}

export const HOME_PROJECTS = PROJECTS.filter((p) => p.onHome).slice(0, 3);

export const FEATURED_PROJECT = {
  title: "מהדרינט",
  tagline: "סינון לטלפון, בניהול שלך",
  description:
    "מערכת שלמה שפיתחנו מאפס: סינון אפליקציות וגלישה לטלפונים, ניהול של כל מכשירי המשפחה מחשבון אחד, וחנות אפליקציות שכל אחת מהן נסרקת ונבדקת לפני שהיא מתפרסמת.",
  parts: [
    {
      title: "סינון מהדרינט",
      text: "אפליקציה במכשיר המסונן. מסננת אפליקציות וגלישה לפי מסלול: סגור, מבוקר או פתוח. בלי סיסמת ההגנה אי אפשר לשנות או להסיר.",
    },
    {
      title: "ניהול מכל מקום",
      text: "אתר ואפליקציה למנהל החשבון. בוחרים מסלול לכל טלפון ומאשרים בקשות להתקנת אפליקציות, עם התראה מיידית.",
    },
    {
      title: "חנות אפליקציות בדוקה",
      text: "כל אפליקציה עוברת סריקה אוטומטית (וירוסים, הרשאות, ספריות פרסום) ובדיקה ידנית לפני הפרסום. כולל פורטל למפתחים.",
    },
  ] as FeaturedPart[],
  tech: [
    "Next.js",
    "TypeScript",
    "PostgreSQL",
    "Kotlin",
    "Jetpack Compose",
    "Python",
    "Docker",
    "סינון DNS",
  ],
  link: "https://mehadrinet.com",
  color: "#2BB3A3",
};

export const SKILLS = [
  { name: "פיתוח Front-End — React & TypeScript", level: 90, color: "#82B8CC" },
  { name: "פיתוח Back-End — Node.js & Express", level: 82, color: "#7EAF8A" },
  { name: "מסדי נתונים ותשתיות", level: 78, color: "#C4A86A" },
  { name: "אפליקציות מובייל — React Native", level: 72, color: "#A49AC8" },
  { name: "DevOps ופריסה לענן", level: 65, color: "#C08888" },
];

export const PARTICLES = [
  { id: 1,  left: 7,  delay: -5,  dur: 19, size: 3 },
  { id: 2,  left: 14, delay: -2,  dur: 20, size: 5 },
  { id: 3,  left: 24, delay: -9,  dur: 22, size: 2 },
  { id: 4,  left: 36, delay: -7,  dur: 18, size: 3 },
  { id: 5,  left: 46, delay: -13, dur: 21, size: 2 },
  { id: 6,  left: 55, delay: -11, dur: 22, size: 6 },
  { id: 7,  left: 63, delay: -4,  dur: 19, size: 2 },
  { id: 8,  left: 73, delay: -16, dur: 23, size: 4 },
  { id: 9,  left: 83, delay: -8,  dur: 20, size: 2 },
  { id: 10, left: 92, delay: -15, dur: 21, size: 3 },
];
