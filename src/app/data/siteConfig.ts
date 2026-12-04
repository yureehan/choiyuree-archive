export type LangCode = "ko" | "en" | "ja";

export type TabId =
  | "home"
  | "profile"
  | "sns"
  | "schedule"
  | "activities"
  | "fancams"
  | "photo";

export const LANGUAGES: { code: LangCode; label: string }[] = [
  { code: "ko", label: "KO" },
  { code: "en", label: "EN" },
  { code: "ja", label: "JA" },
];

export const NAV_TABS: {
  id: TabId;
  labels: Record<LangCode, string>;
  hasNewDot?: boolean;
}[] = [
  { id: "home", labels: { ko: "Home", en: "Home", ja: "Home" } },
  { id: "profile", labels: { ko: "Profile", en: "Profile", ja: "Profile" } },
  { id: "sns", labels: { ko: "SNS", en: "SNS", ja: "SNS" }, hasNewDot: true },
  { id: "schedule", labels: { ko: "Schedule", en: "Schedule", ja: "Schedule" } },
  { id: "activities", labels: { ko: "Activities", en: "Activities", ja: "Activities" } },
  { id: "fancams", labels: { ko: "Fancams", en: "Fancams", ja: "Fancams" }, hasNewDot: true },
  { id: "photo", labels: { ko: "Photo", en: "Photo", ja: "Photo" }, hasNewDot: true },
];

export const UI_TEXT: Record<
  LangCode,
  {
    siteTitle: string;
    updatedPrefix: string;
    searchPlaceholder: string;
    newHereTitle: string;
    newHereDesc: string;
    profileBtn: string;
  }
> = {
  ko: {
    siteTitle: "CHOIYUREE ARCHIVE",
    updatedPrefix: "Updated",
    searchPlaceholder: "제목, 활동명, 태그 검색...",
    newHereTitle: "최유리가 처음이신가요?",
    newHereDesc: "3분 만에 알아보는 최유리 프로필 & 대표곡 가이드",
    profileBtn: "Profile 보기 →",
  },
  en: {
    siteTitle: "CHOIYUREE ARCHIVE",
    updatedPrefix: "Updated",
    searchPlaceholder: "Search title, activity, or tags...",
    newHereTitle: "New here?",
    newHereDesc: "Get to know CHOIYUREE in 3 minutes",
    profileBtn: "View Profile →",
  },
  ja: {
    siteTitle: "CHOIYUREE ARCHIVE",
    updatedPrefix: "Updated",
    searchPlaceholder: "タイトル・活動・タグを検索...",
    newHereTitle: "初めての方へ",
    newHereDesc: "3分でわかるチェ・ユリのプロフィール＆代表曲",
    profileBtn: "Profileを見る →",
  },
};