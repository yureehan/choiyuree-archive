"use client";

import React, { useEffect, useMemo, useState } from "react";
import Papa from "papaparse";

type TabId =
  | "home"
  | "profile"
  | "song"
  | "sns"
  | "schedule"
  | "activities"
  | "fancams"
  | "photo";

type SongSubTabId = "released" | "unreleased" | "featuring" | "credits";

interface ScheduleRow {
  id: string;
  date: string;
  display_date: string;
  badge_type: string;
  title: string;
  channel: string;
  link: string;
  is_new: string;
}

interface ArchiveRow {
  id: string;
  category: string; // SNS | Activities | Fancams | Photo
  date: string;
  title: string;
  source: string;
  url: string;
  thumbnail_url: string;
  tags: string;
  is_new: string;
}

interface ProfileRow {
  section: string; // bio | link | banner | profile_image
  date_or_key: string;
  title: string;
  url: string;
}

interface SongRow {
  category: string; // released(발매곡) | unreleased(미발매곡) | featuring(피처링) | credits(작사·작곡)
  date: string;
  title: string;
  album_or_artist: string;
  url: string;
}

const NAV_TABS: { id: TabId; label: string }[] = [
  { id: "home", label: "Home" },
  { id: "profile", label: "Profile" },
  { id: "song", label: "Song" },
  { id: "sns", label: "SNS" },
  { id: "schedule", label: "Schedule" },
  { id: "activities", label: "Activities" },
  { id: "fancams", label: "Fancams" },
  { id: "photo", label: "Photo" },
];

const SONG_SUB_TABS: {
  id: SongSubTabId;
  label: string;
  emptyText: string;
}[] = [
  {
    id: "released",
    label: "발매곡",
    emptyText:
      "등록된 발매곡이 없습니다. Song 시트의 category 칸에 released 또는 발매곡을 입력해 주세요.",
  },
  {
    id: "unreleased",
    label: "미발매곡",
    emptyText:
      "등록된 미발매곡이 없습니다. Song 시트의 category 칸에 unreleased 또는 미발매곡을 입력해 주세요.",
  },
  {
    id: "featuring",
    label: "피처링",
    emptyText:
      "등록된 피처링 곡이 없습니다. Song 시트의 category 칸에 featuring 또는 피처링을 입력해 주세요.",
  },
  {
    id: "credits",
    label: "작사·작곡",
    emptyText:
      "등록된 작사·작곡 참여곡이 없습니다. Song 시트의 category 칸에 credits 또는 작사작곡을 입력해 주세요.",
  },
];

function calculateDDay(targetIso: string): { label: string; isPast: boolean } {
  const target = new Date(targetIso);
  if (Number.isNaN(target.getTime())) {
    return { label: "예정", isPast: false };
  }
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const targetStart = new Date(
    target.getFullYear(),
    target.getMonth(),
    target.getDate()
  );
  const diffDays = Math.ceil(
    (targetStart.getTime() - todayStart.getTime()) / (1000 * 60 * 60 * 24)
  );
  if (diffDays === 0) return { label: "D-DAY", isPast: false };
  if (diffDays > 0) return { label: `D-${diffDays}`, isPast: false };
  return { label: `D+${Math.abs(diffDays)}`, isPast: true };
}

function buildGoogleCalendarUrl(item: ScheduleRow): string {
  const start = new Date(item.date);
  if (Number.isNaN(start.getTime())) {
    return "https://calendar.google.com/calendar/render?action=TEMPLATE";
  }
  const end = new Date(start.getTime() + 60 * 60 * 1000);
  const fmt = (d: Date) =>
    d.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: `[최유리] ${item.title}`,
    dates: `${fmt(start)}/${fmt(end)}`,
    details: `${item.channel}${item.link ? `\n관련 링크: ${item.link}` : ""}`,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

async function fetchSheetCsv<T>(url?: string): Promise<T[]> {
  if (!url) return [];
  const res = await fetch(url, { cache: "no-store" });
  const text = await res.text();
  const parsed = Papa.parse<T>(text, {
    header: true,
    skipEmptyLines: true,
  });
  return parsed.data;
}

export default function HomePage() {
  const [activeTab, setActiveTab] = useState<TabId>("home");
  const [activeSongSubTab, setActiveSongSubTab] =
    useState<SongSubTabId>("released");
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const [schedules, setSchedules] = useState<ScheduleRow[]>([]);
  const [archives, setArchives] = useState<ArchiveRow[]>([]);
  const [profiles, setProfiles] = useState<ProfileRow[]>([]);
  const [songs, setSongs] = useState<SongRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastLoadedAt, setLastLoadedAt] = useState<string>("");

  useEffect(() => {
    async function loadAllSheets() {
      setLoading(true);
      try {
        const [schData, arcData, proData, songData] = await Promise.all([
          fetchSheetCsv<ScheduleRow>(process.env.NEXT_PUBLIC_SHEET_SCHEDULE_URL),
          fetchSheetCsv<ArchiveRow>(process.env.NEXT_PUBLIC_SHEET_ARCHIVE_URL),
          fetchSheetCsv<ProfileRow>(process.env.NEXT_PUBLIC_SHEET_PROFILE_URL),
          fetchSheetCsv<SongRow>(process.env.NEXT_PUBLIC_SHEET_SONG_URL),
        ]);
        setSchedules(schData);
        setArchives(arcData);
        setProfiles(proData);
        setSongs(songData);

        const now = new Date();
        const pad = (n: number) => String(n).padStart(2, "0");
        setLastLoadedAt(
          `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(
            now.getDate()
          )} ${pad(now.getHours())}:${pad(now.getMinutes())}`
        );
      } catch (err) {
        console.error("Google Sheets 불러오기 오류:", err);
      } finally {
        setLoading(false);
      }
    }
    loadAllSheets();
  }, []);

  // Profile 시트에 section이 'banner'인 항목이 있으면 우선 사용하고, 없으면 public/banner.jpg 사용
  const bannerUrl = useMemo(() => {
    const customBanner = profiles.find(
      (p: ProfileRow) =>
        p.section?.trim().toLowerCase() === "banner" && p.url?.trim()
    );
    return customBanner ? customBanner.url.trim() : "/banner.jpg";
  }, [profiles]);

  // Profile 시트에 section이 'profile_image'인 항목이 있으면 우선 사용하고, 없으면 public/profile.jpg 사용
  const profileImageUrl = useMemo(() => {
    const customProfile = profiles.find(
      (p: ProfileRow) =>
        p.section?.trim().toLowerCase() === "profile_image" && p.url?.trim()
    );
    return customProfile ? customProfile.url.trim() : "/profile.jpg";
  }, [profiles]);

  // 새로 추가된(is_new === TRUE) 항목 체크
  const hasNewByTab = useMemo(() => {
    const check = (cat: string) =>
      archives.some(
        (a) =>
          a.category?.trim().toLowerCase() === cat.toLowerCase() &&
          a.is_new?.trim().toUpperCase() === "TRUE"
      );
    return {
      sns: check("SNS"),
      activities: check("Activities"),
      fancams: check("Fancams"),
      photo: check("Photo"),
      schedule: schedules.some((s) => s.is_new?.trim().toUpperCase() === "TRUE"),
    };
  }, [archives, schedules]);

  // 카테고리별 새 글 개수
  const newCounts = useMemo(() => {
    const countCat = (cat: string) =>
      archives.filter(
        (a) =>
          a.category?.trim().toLowerCase() === cat.toLowerCase() &&
          a.is_new?.trim().toUpperCase() === "TRUE"
      ).length;
    return {
      SNS: countCat("SNS"),
      Fancams: countCat("Fancams"),
      Photo: countCat("Photo"),
      Activities: countCat("Activities"),
      Schedule: schedules.filter((s) => s.is_new?.trim().toUpperCase() === "TRUE")
        .length,
    };
  }, [archives, schedules]);

  // 다가오는 일정 (오늘 이후 가까운 순)
  const upcomingSchedules = useMemo(() => {
    return [...schedules]
      .filter((item) => !calculateDDay(item.date).isPast)
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [schedules]);

  // 최신 업데이트 카드 (is_new === TRUE 우선, 없으면 최신순)
  const recentUpdates = useMemo(() => {
    const flagged = archives.filter(
      (a) => a.is_new?.trim().toUpperCase() === "TRUE"
    );
    const base = flagged.length > 0 ? flagged : archives;
    return [...base]
      .sort((a, b) => (b.date || "").localeCompare(a.date || ""))
      .slice(0, 3);
  }, [archives]);

  // Latest posts (썸네일 또는 최신 게시물 6개)
  const latestPosts = useMemo(() => {
    return [...archives]
      .sort((a, b) => (b.date || "").localeCompare(a.date || ""))
      .slice(0, 6);
  }, [archives]);

  // 검색 필터링
  const q = searchQuery.trim().toLowerCase();

  // Song 시트 카테고리별 분류 및 검색 (한글/영문 category 값 모두 지원)
  const songsBySubTab = useMemo(() => {
    const matchesCategory = (
      rawCat: string | undefined,
      targetCat: SongSubTabId
    ) => {
      const val = (rawCat || "").trim().toLowerCase();
      if (!val) return false;
      if (targetCat === "released") {
        return val === "released" || val === "발매곡";
      }
      if (targetCat === "unreleased") {
        return val === "unreleased" || val === "미발매곡";
      }
      if (targetCat === "featuring") {
        return val === "featuring" || val === "피처링";
      }
      return val === "credits" || val === "작사·작곡" || val === "작사작곡";
    };

    const filterAndSort = (targetCat: SongSubTabId) =>
      songs
        .filter((s) => {
          if (!matchesCategory(s.category, targetCat)) return false;
          if (!q) return true;
          return (
            s.title?.toLowerCase().includes(q) ||
            s.album_or_artist?.toLowerCase().includes(q) ||
            s.date?.toLowerCase().includes(q)
          );
        })
        .sort((a, b) => (b.date || "").localeCompare(a.date || ""));

    return {
      released: filterAndSort("released"),
      unreleased: filterAndSort("unreleased"),
      featuring: filterAndSort("featuring"),
      credits: filterAndSort("credits"),
    };
  }, [songs, q]);

  const filteredArchives = useMemo(() => {
    return archives
      .filter((item) => {
        if (
          activeTab !== "home" &&
          activeTab !== "profile" &&
          activeTab !== "song" &&
          activeTab !== "schedule"
        ) {
          if (item.category?.trim().toLowerCase() !== activeTab.toLowerCase()) {
            return false;
          }
        }
        if (!q) return true;
        return (
          item.title?.toLowerCase().includes(q) ||
          item.source?.toLowerCase().includes(q) ||
          item.tags?.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => (b.date || "").localeCompare(a.date || ""));
  }, [archives, activeTab, q]);

  const filteredSchedules = useMemo(() => {
    return [...schedules]
      .filter((item) => {
        if (!q) return true;
        return (
          item.title?.toLowerCase().includes(q) ||
          item.channel?.toLowerCase().includes(q) ||
          item.badge_type?.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => (b.date || "").localeCompare(a.date || ""));
  }, [schedules, q]);

  const currentSongMeta =
    SONG_SUB_TABS.find((t) => t.id === activeSongSubTab) || SONG_SUB_TABS[0];
  const currentSongList = songsBySubTab[activeSongSubTab];

  return (
    <div className="min-h-screen bg-white text-zinc-900">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-6 sm:pt-8 pb-20">
        {/* 0. 상단 커버 배너 이미지 영역 */}
        <div className="mb-6 sm:mb-8 w-full h-40 sm:h-56 md:h-64 rounded-2xl overflow-hidden bg-zinc-100 border border-zinc-200/80 relative">
          <img
            src={bannerUrl}
            alt="Choiyuree Archive Cover"
            className="w-full h-full object-cover object-center"
            onError={(e) => {
              e.currentTarget.style.display = "none";
            }}
          />
        </div>

        {/* 1. 상단 타이틀 & Updated 표기 */}
        <header className="flex flex-col gap-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h1
                onClick={() => setActiveTab("home")}
                className="text-2xl sm:text-3xl font-extrabold tracking-tight text-zinc-900 cursor-pointer"
              >
                CHOIYUREE ARCHIVE
              </h1>
              <p className="text-xs text-zinc-500 mt-1">
                Updated {lastLoadedAt || "불러오는 중..."}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveTab("schedule")}
                className="px-3.5 py-1.5 rounded-full bg-zinc-100 hover:bg-zinc-200 border border-zinc-200 text-xs font-medium text-zinc-700 transition"
              >
                📅 Content Calendar
              </button>
            </div>
          </div>

          {/* 2. 메인 내비게이션 탭 바 + 검색 */}
          <nav className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-1.5">
              {NAV_TABS.map((tab) => {
                const isActive = activeTab === tab.id;
                const showDot =
                  !isActive &&
                  ((tab.id === "sns" && hasNewByTab.sns) ||
                    (tab.id === "activities" && hasNewByTab.activities) ||
                    (tab.id === "fancams" && hasNewByTab.fancams) ||
                    (tab.id === "photo" && hasNewByTab.photo) ||
                    (tab.id === "schedule" && hasNewByTab.schedule));

                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`relative px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-medium transition ${
                      isActive
                        ? "bg-zinc-900 text-white font-semibold shadow-sm"
                        : "text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100"
                    }`}
                  >
                    {tab.label}
                    {showDot && (
                      <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-amber-500" />
                    )}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setSearchOpen((prev) => !prev)}
              aria-label="검색"
              className="p-2 rounded-full bg-zinc-100 hover:bg-zinc-200 border border-zinc-200 text-zinc-700 text-xs transition"
            >
              🔍
            </button>
          </nav>

          {searchOpen && (
            <div className="pt-1">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="제목, 곡명, 앨범, 출처, 태그로 검색..."
                className="w-full rounded-xl bg-zinc-50 border border-zinc-200 px-4 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-zinc-400"
              />
            </div>
          )}
        </header>

        {/* 3. 메인 콘텐츠 */}
        <main className="mt-8 space-y-8">
          {loading ? (
            <div className="rounded-2xl bg-zinc-50 border border-zinc-200 p-10 text-center text-sm text-zinc-500">
              Google Sheets에서 아카이브 데이터를 불러오는 중입니다...
            </div>
          ) : activeTab === "home" ? (
            <>
              {/* Updates 섹션 */}
              <section className="space-y-3">
                <h2 className="text-base font-bold text-zinc-900 flex items-center gap-2">
                  <span>🔔</span> Updates
                </h2>

                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="text-zinc-500 mr-1">새 업데이트</span>
                  {(
                    ["SNS", "Fancams", "Photo", "Activities", "Schedule"] as const
                  ).map((key) => (
                    <span
                      key={key}
                      className="px-2.5 py-1 rounded-full bg-zinc-100 border border-zinc-200 text-zinc-700"
                    >
                      {key}{" "}
                      <strong className="text-zinc-900 ml-1">
                        {newCounts[key]}
                      </strong>
                    </span>
                  ))}
                </div>

                {recentUpdates.length === 0 ? (
                  <div className="rounded-2xl bg-zinc-50 border border-zinc-200 p-5 text-xs text-zinc-500">
                    등록된 업데이트가 없습니다. Google Sheets의 Archive 시트에
                    데이터를 추가해 보세요.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {recentUpdates.map((item, idx) => (
                      <div
                        key={item.id || idx}
                        className="rounded-2xl bg-zinc-50 border border-zinc-200/90 p-5 space-y-2"
                      >
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="px-2.5 py-0.5 rounded-full bg-amber-400 text-zinc-950 text-xs font-bold">
                            {item.category}
                          </span>
                          <span className="text-sm sm:text-base font-bold text-zinc-900">
                            {item.title}
                          </span>
                        </div>
                        <p className="text-xs text-zinc-500">
                          {item.source} · {item.date}
                        </p>
                        {item.url && (
                          <div className="pt-1">
                            <a
                              href={item.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-xs font-medium text-zinc-700 hover:text-zinc-950"
                            >
                              원본 보러가기 ›
                            </a>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* Upcoming 섹션 */}
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-zinc-900 flex items-center gap-2">
                    <span>🕒</span> Upcoming
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab("schedule")}
                    className="text-xs text-zinc-500 hover:text-zinc-900"
                  >
                    전체 일정 ›
                  </button>
                </div>

                {upcomingSchedules.length === 0 ? (
                  <div className="rounded-2xl bg-zinc-50 border border-zinc-200 p-5 text-xs text-zinc-500">
                    예정된 다가오는 스케줄이 없습니다.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {upcomingSchedules.slice(0, 3).map((sch, idx) => {
                      const dday = calculateDDay(sch.date);
                      return (
                        <div
                          key={sch.id || idx}
                          className="rounded-2xl bg-zinc-50 border border-zinc-200/90 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                        >
                          <div className="space-y-1.5">
                            <h3 className="text-sm sm:text-base font-bold text-zinc-900">
                              {sch.title}
                            </h3>
                            <p className="text-xs text-zinc-500">
                              {sch.display_date} · {sch.channel}
                            </p>
                            <div className="pt-1 flex flex-wrap gap-2">
                              <a
                                href={buildGoogleCalendarUrl(sch)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center px-3 py-1 rounded-lg bg-white hover:bg-zinc-100 border border-zinc-300 text-xs font-medium text-zinc-800 transition"
                              >
                                📅 Google Calendar 추가
                              </a>
                              {sch.link && (
                                <a
                                  href={sch.link}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center px-3 py-1 rounded-lg bg-white hover:bg-zinc-100 border border-zinc-300 text-xs font-medium text-zinc-800 transition"
                                >
                                  관련 링크 ↗
                                </a>
                              )}
                            </div>
                          </div>

                          <div className="text-left sm:text-right shrink-0">
                            {sch.badge_type && (
                              <span className="inline-block px-2 py-0.5 rounded bg-amber-100 text-amber-800 text-[11px] font-bold">
                                {sch.badge_type}
                              </span>
                            )}
                            <p className="text-sm font-extrabold text-amber-600 mt-1">
                              {dday.label}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* Latest posts 섹션 */}
              <section className="space-y-3">
                <h2 className="text-base font-bold text-zinc-900 flex items-center gap-2">
                  <span>🖼️</span> Latest posts
                </h2>
                {latestPosts.length === 0 ? (
                  <div className="rounded-2xl bg-zinc-50 border border-zinc-200 p-5 text-xs text-zinc-500">
                    표시할 최신 게시물이 없습니다.
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
                    {latestPosts.map((post, idx) => (
                      <a
                        key={post.id || idx}
                        href={post.url || "#"}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group relative aspect-[4/5] rounded-xl bg-zinc-100 border border-zinc-200 overflow-hidden flex items-end p-2.5 hover:border-zinc-400 transition"
                      >
                        {post.thumbnail_url && (
                          <img
                            src={post.thumbnail_url}
                            alt={post.title}
                            className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition duration-300"
                          />
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-transparent" />
                        <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-white/95 border border-zinc-200 text-[11px] font-semibold text-zinc-800">
                          {post.date?.slice(5).replace("-", ".") || post.category}
                        </span>
                        <span className="relative z-10 text-xs font-medium text-white line-clamp-2">
                          {post.title}
                        </span>
                      </a>
                    ))}
                  </div>
                )}
              </section>
            </>
          ) : activeTab === "profile" ? (
            /* Profile 탭 (기본 프로필 + 프로필 사진 + 공식 채널) */
            <section className="space-y-6">
              <div className="rounded-2xl bg-zinc-50 border border-zinc-200 p-6 space-y-4">
                <h2 className="text-lg font-bold text-zinc-900">기본 프로필</h2>
                <div className="flex flex-col md:flex-row gap-6 items-start">
                  {/* 프로필 사진 영역 */}
                  <div className="w-40 sm:w-48 aspect-[3/4] rounded-xl overflow-hidden bg-zinc-200/70 border border-zinc-200 shrink-0 mx-auto md:mx-0">
                    <img
                      src={profileImageUrl}
                      alt="최유리 프로필 사진"
                      className="w-full h-full object-cover object-top"
                      onError={(e) => {
                        e.currentTarget.style.display = "none";
                      }}
                    />
                  </div>

                  {/* 프로필 텍스트 정보 영역 */}
                  <div className="flex-1 w-full divide-y divide-zinc-200">
                    {profiles
                      .filter((p) => p.section?.trim().toLowerCase() === "bio")
                      .map((item, idx) => (
                        <div
                          key={idx}
                          className="py-3 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:gap-6 text-sm"
                        >
                          <span className="w-28 font-semibold text-zinc-500 shrink-0">
                            {item.date_or_key}
                          </span>
                          <span className="text-zinc-900">{item.title}</span>
                        </div>
                      ))}
                  </div>
                </div>
              </div>

              <div className="rounded-2xl bg-zinc-50 border border-zinc-200 p-6 space-y-4">
                <h2 className="text-lg font-bold text-zinc-900">
                  공식 채널 &amp; SNS
                </h2>
                <div className="flex flex-wrap gap-2">
                  {profiles
                    .filter((p) => p.section?.trim().toLowerCase() === "link")
                    .map((item, idx) => (
                      <a
                        key={idx}
                        href={item.url || "#"}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-4 py-2 rounded-full bg-white hover:bg-zinc-100 border border-zinc-300 text-xs font-semibold text-zinc-800 transition"
                      >
                        {item.date_or_key} · {item.title} ↗
                      </a>
                    ))}
                </div>
              </div>
            </section>
          ) : activeTab === "song" ? (
            /* Song 탭 (Song 시트 전용: 발매곡 · 미발매곡 · 피처링 · 작사·작곡) */
            <section className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  {SONG_SUB_TABS.map((sub) => {
                    const isSubActive = activeSongSubTab === sub.id;
                    const count = songsBySubTab[sub.id].length;
                    return (
                      <button
                        key={sub.id}
                        type="button"
                        onClick={() => setActiveSongSubTab(sub.id)}
                        className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition border ${
                          isSubActive
                            ? "bg-zinc-900 text-white border-zinc-900"
                            : "bg-zinc-50 text-zinc-700 border-zinc-200 hover:bg-zinc-100"
                        }`}
                      >
                        {sub.label}{" "}
                        <span
                          className={`ml-1 ${
                            isSubActive ? "text-zinc-300" : "text-zinc-400"
                          }`}
                        >
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-2xl bg-zinc-50 border border-zinc-200 p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold text-zinc-900">
                    {currentSongMeta.label}
                    {activeSongSubTab === "released" && (
                      <span className="ml-2 text-xs font-normal text-zinc-500">
                        솔로 음반 디스코그래피
                      </span>
                    )}
                  </h2>
                  <span className="text-xs text-zinc-500">
                    총 {currentSongList.length}곡
                  </span>
                </div>

                {currentSongList.length === 0 ? (
                  <p className="text-xs text-zinc-500 py-4">
                    {currentSongMeta.emptyText}
                  </p>
                ) : (
                  <div className="divide-y divide-zinc-200">
                    {currentSongList.map((item, idx) => (
                      <div
                        key={idx}
                        className="py-3 flex items-center justify-between gap-4 text-sm"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-3">
                          <span className="text-xs text-zinc-400 font-mono shrink-0">
                            {item.date}
                          </span>
                          <span className="font-medium text-zinc-900">
                            {item.title}
                          </span>
                          {item.album_or_artist && (
                            <span className="text-xs text-zinc-500">
                              · {item.album_or_artist}
                            </span>
                          )}
                        </div>
                        {item.url && (
                          <a
                            href={item.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="shrink-0 px-3 py-1 rounded-full bg-white hover:bg-zinc-100 border border-zinc-300 text-xs font-medium text-zinc-700 transition"
                          >
                            듣기 ↗
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          ) : activeTab === "schedule" ? (
            /* Schedule 탭 */
            <section className="space-y-3">
              <h2 className="text-lg font-bold text-zinc-900">전체 스케줄</h2>
              {filteredSchedules.length === 0 ? (
                <div className="rounded-2xl bg-zinc-50 border border-zinc-200 p-8 text-center text-xs text-zinc-500">
                  표시할 스케줄이 없습니다.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {filteredSchedules.map((sch, idx) => {
                    const dday = calculateDDay(sch.date);
                    return (
                      <div
                        key={sch.id || idx}
                        className="rounded-2xl bg-zinc-50 border border-zinc-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            {sch.badge_type && (
                              <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 text-[11px] font-bold">
                                {sch.badge_type}
                              </span>
                            )}
                            <h3 className="text-sm sm:text-base font-bold text-zinc-900">
                              {sch.title}
                            </h3>
                          </div>
                          <p className="text-xs text-zinc-500">
                            {sch.display_date} · {sch.channel}
                          </p>
                        </div>

                        <div className="flex items-center gap-3">
                          <a
                            href={buildGoogleCalendarUrl(sch)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3 py-1 rounded-lg bg-white hover:bg-zinc-100 border border-zinc-300 text-xs font-medium text-zinc-800"
                          >
                            📅 캘린더 추가
                          </a>
                          <span
                            className={`text-sm font-extrabold ${
                              dday.isPast ? "text-zinc-400" : "text-amber-600"
                            }`}
                          >
                            {dday.label}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          ) : (
            /* SNS / Activities / Fancams / Photo 탭 */
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-zinc-900 uppercase">
                  {activeTab}
                </h2>
                <span className="text-xs text-zinc-500">
                  총 {filteredArchives.length}개
                </span>
              </div>

              {filteredArchives.length === 0 ? (
                <div className="rounded-2xl bg-zinc-50 border border-zinc-200 p-8 text-center text-xs text-zinc-500">
                  해당 카테고리에 등록된 항목이 없습니다.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                  {filteredArchives.map((item, idx) => (
                    <a
                      key={item.id || idx}
                      href={item.url || "#"}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group rounded-2xl bg-zinc-50 border border-zinc-200 overflow-hidden hover:border-zinc-400 transition flex flex-col"
                    >
                      {item.thumbnail_url && (
                        <div className="aspect-video w-full bg-zinc-200 overflow-hidden">
                          <img
                            src={item.thumbnail_url}
                            alt={item.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                          />
                        </div>
                      )}
                      <div className="p-4 flex-1 flex flex-col justify-between space-y-2">
                        <div>
                          <div className="flex items-center justify-between text-[11px] text-zinc-500 mb-1">
                            <span className="font-semibold text-zinc-700">
                              {item.source}
                            </span>
                            <span>{item.date}</span>
                          </div>
                          <h3 className="text-sm font-bold text-zinc-900 line-clamp-2">
                            {item.title}
                          </h3>
                        </div>

                        {item.tags && (
                          <div className="flex flex-wrap gap-1 pt-1">
                            {item.tags.split(",").map((tag, tIdx) => (
                              <span
                                key={tIdx}
                                className="px-2 py-0.5 rounded bg-white border border-zinc-200 text-[11px] text-zinc-600"
                              >
                                #{tag.trim()}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </a>
                  ))}
                </div>
              )}
            </section>
          )}
        </main>
      </div>
    </div>
  );
}