import React, { useState, useMemo, useEffect } from "react";
import { useFinSight } from "../context/FinSightContext";
import { 
  Search, 
  Bookmark, 
  BookmarkCheck, 
  TrendingUp, 
  Clock, 
  Newspaper, 
  RefreshCcw, 
  ChevronRight, 
  Eye,
  FileText,
  BadgeAlert,
  Sparkles,
  Loader2
} from "lucide-react";
import { NewsArticle } from "../types";

export const NewsIntelligence: React.FC = () => {
  const { news, bookmarkArticle, refreshAllData, loadingNews } = useFinSight();

  // AI summarization dynamic state
  const [summaries, setSummaries] = useState<Record<string, string>>({});
  const [loadingSummaries, setLoadingSummaries] = useState<Record<string, boolean>>({});
  const [errorSummaries, setErrorSummaries] = useState<Record<string, string>>({});

  const handleSummarize = async (article: NewsArticle) => {
    if (summaries[article.id]) return; // already loaded

    setLoadingSummaries((prev) => ({ ...prev, [article.id]: true }));
    setErrorSummaries((prev) => ({ ...prev, [article.id]: "" }));

    try {
      const res = await fetch("/api/news/summarize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: article.title,
          summary: article.summary,
          content: article.content,
          source: article.source,
          category: article.category,
        }),
      });

      if (!res.ok) {
        throw new Error("Summarize node failed to respond.");
      }

      const data = await res.json();
      setSummaries((prev) => ({ ...prev, [article.id]: data.text }));
    } catch (err: any) {
      console.error(err);
      setErrorSummaries((prev) => ({ ...prev, [article.id]: err.message || "Failed to generate AI takeaways." }));
    } finally {
      setLoadingSummaries((prev) => ({ ...prev, [article.id]: false }));
    }
  };

  // Filter and Query states
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<string>("All");
  const [showBookmarksOnly, setShowBookmarksOnly] = useState(false);

  // Selected news article for overlay modal detail reading
  const [selectedArticle, setSelectedArticle] = useState<NewsArticle | null>(null);

  // Pagination bounds (Infinite Scroll client simulation)
  const [visibleCount, setVisibleCount] = useState(4);

  // Auto-refresh timer state (30 seconds)
  const [secondsToRefresh, setSecondsToRefresh] = useState(30);

  useEffect(() => {
    const timer = setInterval(() => {
      setSecondsToRefresh((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (secondsToRefresh <= 0) {
      refreshAllData();
      setSecondsToRefresh(30);
    }
  }, [secondsToRefresh, refreshAllData]);

  // Sync refresh counter visually
  useEffect(() => {
    if (loadingNews) {
      setSecondsToRefresh(30);
    }
  }, [loadingNews]);

  // Categories list
  const categories = ["All", "Markets", "Technology", "Crypto", "Policy", "Earnings"];

  // Filter computation
  const filteredArticles = useMemo(() => {
    let result = [...news];

    // Bookmark filter
    if (showBookmarksOnly) {
      result = result.filter((a) => a.bookmarked);
    }

    // Category filter
    if (activeCategory !== "All") {
      result = result.filter((a) => a.category.toLowerCase() === activeCategory.toLowerCase());
    }

    // Query search filter
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (a) =>
          a.title.toLowerCase().includes(q) ||
          a.summary.toLowerCase().includes(q) ||
          a.content.toLowerCase().includes(q)
      );
    }

    return result;
  }, [news, showBookmarksOnly, activeCategory, searchQuery]);

  // Splitting trending stories
  const trendingArticles = useMemo(() => {
    return news.filter((a) => a.trending).slice(0, 3);
  }, [news]);

  // Handle paginate "load more" (Infinite scroll simulation)
  const handleLoadMore = () => {
    setVisibleCount((prev) => prev + 3);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6">
      {/* LEFT SECTION: Search, Filters, and Articles (Span 8 out of 12) */}
      <div className="lg:col-span-8 bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between">
        <div>
          {/* Header controllers */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4 mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center">
                <Newspaper className="w-4.5 h-4.5 mr-1.5 text-indigo-500" />
                <span>Global Market Intelligence Stream</span>
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5">Real-time analytical journalism spanning macro policies and corporate earnings.</p>
            </div>

            {/* Auto refresh timer indication */}
            <div className="flex items-center space-x-2 text-[10px] font-mono text-slate-400">
              <span className="flex items-center space-x-1">
                <Clock className="w-3 h-3 text-indigo-400" />
                <span>Next update in {secondsToRefresh}s</span>
              </span>
              <button
                onClick={refreshAllData}
                disabled={loadingNews}
                className="hover:text-indigo-500 p-1 bg-slate-50 dark:bg-slate-900 border border-slate-200/50 dark:border-slate-850 rounded text-slate-500 cursor-pointer"
                title="Force Refresh News"
              >
                <RefreshCcw className={`w-3 h-3 ${loadingNews ? "animate-spin" : ""}`} />
              </button>
            </div>
          </div>

          {/* Filtering operations: Search and Bookmark Toggles */}
          <div className="flex flex-col sm:flex-row items-center gap-3 mb-4">
            {/* Search Input */}
            <div className="relative w-full sm:flex-grow">
              <Search className="absolute left-2.5 top-2.5 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search market intel, policy notes, consensus..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 py-2 pl-9 pr-4 rounded-lg text-xs outline-none focus:ring-1 focus:ring-indigo-500 text-slate-800 dark:text-slate-100 font-mono"
              />
            </div>

            {/* Bookmarks Toggle button */}
            <button
              onClick={() => setShowBookmarksOnly(!showBookmarksOnly)}
              className={`w-full sm:w-auto px-3.5 py-2 rounded-lg border text-xs font-semibold flex items-center justify-center space-x-1.5 cursor-pointer transition ${
                showBookmarksOnly
                  ? "bg-indigo-50 dark:bg-indigo-950/40 border-indigo-200 dark:border-indigo-900 text-indigo-600 dark:text-indigo-400"
                  : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-500"
              }`}
            >
              {showBookmarksOnly ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
              <span>{showBookmarksOnly ? "Bookmarked Items Only" : "Show Bookmarks"}</span>
            </button>
          </div>

          {/* Category Pills Scroller */}
          <div className="flex items-center space-x-1.5 overflow-x-auto pb-4 mb-2 dynamic-scrollbar text-xs font-mono">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => {
                  setActiveCategory(cat);
                  setVisibleCount(4); // Reset pagination view limit on category filter swap
                }}
                className={`py-1 px-3 rounded-full font-bold transition whitespace-nowrap cursor-pointer ${
                  activeCategory === cat
                    ? "bg-slate-800 dark:bg-white text-white dark:text-slate-900"
                    : "bg-slate-100 dark:bg-slate-900 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Main news loop */}
          {loadingNews ? (
            <div className="space-y-4 py-6">
              {[1, 2, 3].map((val) => (
                <div key={val} className="animate-pulse space-y-2">
                  <div className="h-4 bg-slate-100 dark:bg-slate-900 rounded w-1/4"></div>
                  <div className="h-4 bg-slate-100 dark:bg-slate-900 rounded w-3/4"></div>
                  <div className="h-3 bg-slate-100 dark:bg-slate-900 rounded w-5/6"></div>
                </div>
              ))}
            </div>
          ) : filteredArticles.length === 0 ? (
            <div className="text-center py-16 text-slate-400 font-mono text-xs border border-dashed border-slate-200 dark:border-slate-800 rounded-xl my-4">
              <span>No articles match query bounds.</span>
              <p className="text-[10px] mt-1 text-slate-500">Try adjusting your filters or category tabs.</p>
            </div>
          ) : (
            <div className="space-y-4 divide-y divide-slate-150 dark:divide-slate-850/30">
              {filteredArticles.slice(0, visibleCount).map((item, idx) => {
                const sentimentColor =
                  item.sentiment === "Bullish"
                    ? "text-emerald-500 bg-emerald-50 dark:bg-emerald-950/40"
                    : item.sentiment === "Bearish"
                    ? "text-rose-500 bg-rose-50 dark:bg-rose-950/40"
                    : "text-slate-500 bg-slate-50 dark:bg-slate-900";

                return (
                  <div key={item.id} className={`pt-4 ${idx === 0 ? "pt-0 border-none" : ""}`}>
                    {/* Upper row */}
                    <div className="flex items-center justify-between text-[10px] font-mono mb-2">
                      <div className="flex items-center space-x-2">
                        <span className="font-bold text-indigo-500 uppercase">{item.source}</span>
                        <span className="text-slate-400">•</span>
                        <span className="text-slate-400">
                          {new Date(item.date).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                        </span>
                        <span className="text-slate-400">•</span>
                        <span className="text-slate-500 font-semibold uppercase">{item.category}</span>
                      </div>

                      {/* Sentiment indication tag */}
                      <span className={`px-2 py-0.5 rounded font-bold text-[9px] uppercase ${sentimentColor}`}>
                        {item.sentiment}
                      </span>
                    </div>

                    {/* Mid row: Title click triggers detail view */}
                    <h4
                      onClick={() => setSelectedArticle(item)}
                      className="text-sm font-bold text-slate-900 dark:text-slate-100 hover:text-indigo-600 dark:hover:text-indigo-400 cursor-pointer transition leading-snug mt-1"
                    >
                      {item.title}
                    </h4>

                    {/* Summary row */}
                    <p className="text-xs text-slate-500 mt-1 pb-2 leading-relaxed truncate max-w-full">
                      {item.summary}
                    </p>

                    {/* AI Key Takeaways Box (Dynamic inline view) */}
                    {(loadingSummaries[item.id] || summaries[item.id] || errorSummaries[item.id]) && (
                      <div className="mt-1 mb-3.5 p-3.5 bg-indigo-50/30 dark:bg-indigo-950/20 border border-indigo-100/70 dark:border-indigo-900/40 rounded-xl text-xs leading-relaxed animate-in fade-in slide-in-from-top-1.5 duration-300">
                        <div className="flex items-center space-x-1.5 mb-2 text-[10px] font-mono font-extrabold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">
                          <Sparkles className="w-3.5 h-3.5 text-indigo-500 animate-pulse" />
                          <span>Gemini AI Key Takeaway Analysis</span>
                        </div>
                        
                        {loadingSummaries[item.id] && (
                          <div className="space-y-2 py-0.5">
                            <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded w-11/12 animate-pulse"></div>
                            <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded w-5/6 animate-pulse"></div>
                            <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded w-3/4 animate-pulse"></div>
                          </div>
                        )}

                        {errorSummaries[item.id] && (
                          <span className="text-rose-500 font-mono text-[10px]">{errorSummaries[item.id]}</span>
                        )}

                        {summaries[item.id] && (
                          <div className="text-slate-700 dark:text-slate-300 space-y-1.5 whitespace-pre-line font-semibold text-[11px] leading-relaxed">
                            {summaries[item.id]
                              .replace(/^###.*$/gm, '')
                              .split('\n')
                              .filter(line => line.trim())
                              .map((line, i) => (
                                <div key={i} className="flex items-start space-x-1.5 py-0.5">
                                  <span className="text-indigo-500 mt-1 select-none flex-shrink-0">•</span>
                                  <span dangerouslySetInnerHTML={{ 
                                    __html: line
                                      .replace(/^•\s*/, '')
                                      .replace(/^\-\s*/, '')
                                      .replace(/\*\*(.*?)\*\*/g, '<strong class="text-slate-900 dark:text-white font-bold">$1</strong>') 
                                  }} />
                                </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Lower actions footer */}
                    <div className="flex items-center justify-between text-xs pb-1 font-mono">
                      <div className="flex items-center space-x-3.5">
                        <button
                          onClick={() => setSelectedArticle(item)}
                          className="text-indigo-600 dark:text-indigo-400 font-semibold hover:underline flex items-center space-x-1 cursor-pointer"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          <span>Read Analysis</span>
                        </button>

                        <button
                          onClick={() => handleSummarize(item)}
                          disabled={loadingSummaries[item.id]}
                          className="text-emerald-600 dark:text-emerald-400 font-bold hover:underline flex items-center space-x-1 cursor-pointer disabled:opacity-50"
                        >
                          {loadingSummaries[item.id] ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Sparkles className="w-3.5 h-3.5 text-emerald-500" />
                          )}
                          <span>AI Summarize</span>
                        </button>
                      </div>

                      <div className="flex items-center space-x-4 text-[10px] text-slate-400">
                        <span>Read: {item.readTime}</span>
                        <button
                          onClick={() => bookmarkArticle(item.id)}
                          className="hover:text-amber-500 transition p-1 cursor-pointer"
                        >
                          {item.bookmarked ? (
                            <BookmarkCheck className="w-4.5 h-4.5 text-amber-500 fill-amber-500/20" />
                          ) : (
                            <Bookmark className="w-4.5 h-4.5" />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Load More Button (Simulating Infinite Scroll) */}
        {filteredArticles.length > visibleCount && !loadingNews && (
          <div className="border-t border-slate-150 dark:border-slate-800/60 pt-4 mt-1">
            <button
              onClick={handleLoadMore}
              className="w-full bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-850 border border-slate-200 dark:border-slate-800 py-2.5 rounded-lg text-xs font-bold font-mono text-slate-500 dark:text-slate-350 transition flex items-center justify-center space-x-1.5 cursor-pointer"
            >
              <span>Infinite Scroll - Fetch Historical Analytics Insights</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* RIGHT PANEL: Trending Feeds (Span 4 out of 12) */}
      <div className="lg:col-span-4 space-y-6">
        {/* Trending Stories module */}
        <div className="bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center mb-4 pb-2.5 border-b border-rose-100/50 dark:border-rose-950/20">
            <TrendingUp className="w-4.5 h-4.5 mr-1.5 text-rose-500 animate-bounce" />
            <span>High-Velocity Trending Alerts</span>
          </h3>

          <div className="space-y-4">
            {trendingArticles.map((article) => (
              <div
                key={article.id}
                onClick={() => setSelectedArticle(article)}
                className="group p-3 rounded-lg border border-slate-100 dark:border-slate-850 hover:border-indigo-400 dark:hover:border-indigo-600 bg-slate-50 dark:bg-slate-900/40 cursor-pointer transition"
              >
                <div className="flex items-center justify-between text-[9px] font-mono text-slate-400 mb-1">
                  <span className="font-bold text-rose-500 uppercase">TRENDING • {article.category}</span>
                  <span>{article.readTime}</span>
                </div>
                <h4 className="text-xs font-bold text-slate-850 dark:text-slate-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 leading-snug">
                  {article.title}
                </h4>
              </div>
            ))}
          </div>
        </div>

        {/* Informational Guidelines Card */}
        <div className="bg-[#0f111a] text-slate-300 rounded-xl p-5 border border-slate-800 relative overflow-hidden flex flex-col justify-between">
          <div className="absolute top-0 right-0 p-8 w-24 h-24 bg-indigo-500/10 rounded-full blur-2xl"></div>
          <div>
            <div className="flex items-center space-x-1.5 text-[10px] font-mono text-indigo-400 uppercase tracking-widest mb-2">
              <BadgeAlert className="w-3.5 h-3.5" />
              <span>QUANT CO-PILOT TERMINAL</span>
            </div>
            <h4 className="text-xs font-bold text-white mb-2 leading-snug">Empower Decisions with Server-side AI</h4>
            <p className="text-[10px] leading-relaxed text-slate-400">
              Your context, portfolios balances, and active stocks are mapped to our quantitative Gemini co-pilot assistant. Open the chat dialog below to obtain custom indicators.
            </p>
          </div>
        </div>
      </div>

      {/* ARTICLE READER LAYOUT MODAL (OVERLAY WINDOW) */}
      {selectedArticle && (
        <div className="fixed inset-0 bg-slate-950/60 dark:bg-black/80 backdrop-blur-sm z-[999] flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-800 rounded-xl max-w-2xl w-full p-6 shadow-2xl relative animate-in fade-in zoom-in-95 duration-200">
            {/* Upper Metadata */}
            <div className="flex items-center justify-between text-[10px] font-mono mb-2 pb-2.5 border-b border-slate-100 dark:border-slate-800">
              <span className="font-bold text-indigo-600 dark:text-indigo-400 uppercase">{selectedArticle.source} INTEL EXCLUSIVE</span>
              <span className="text-slate-400">
                {new Date(selectedArticle.date).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}
              </span>
            </div>

            {/* Title */}
            <h3 className="text-lg font-bold text-slate-900 dark:text-white leading-tight mb-3">
              {selectedArticle.title}
            </h3>

            {/* Tags line */}
            <div className="flex items-center space-x-3 mb-4 text-[10px] font-mono">
              <span className="bg-slate-100 dark:bg-slate-900 px-2 py-0.5 rounded text-slate-500 uppercase font-semibold">
                Category: {selectedArticle.category}
              </span>
              <span className="bg-slate-100 dark:bg-slate-900 px-2 py-0.5 rounded text-slate-500 font-semibold">
                Estimate size: {selectedArticle.readTime}
              </span>
            </div>

            {/* Content area */}
            <div className="max-h-72 overflow-y-auto my-4 pr-1 text-xs text-slate-600 dark:text-slate-350 leading-relaxed space-y-3 dynamic-scrollbar">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 bg-slate-50 dark:bg-slate-900 rounded border border-slate-100 dark:border-slate-850">
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  Summary threshold: {selectedArticle.summary}
                </span>

                <button
                  onClick={() => handleSummarize(selectedArticle)}
                  disabled={loadingSummaries[selectedArticle.id]}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white dark:bg-indigo-500 dark:hover:bg-indigo-600 py-1.5 px-3 rounded-lg text-[10px] font-mono font-bold flex items-center space-x-1 shadow-xs transition disabled:opacity-50 flex-shrink-0 cursor-pointer"
                >
                  {loadingSummaries[selectedArticle.id] ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5" />
                  )}
                  <span>AI Takeaways</span>
                </button>
              </div>

              {/* AI Key Takeaways inside Modal */}
              {(loadingSummaries[selectedArticle.id] || summaries[selectedArticle.id] || errorSummaries[selectedArticle.id]) && (
                <div className="p-3.5 bg-emerald-50/20 dark:bg-emerald-950/10 border border-emerald-100 dark:border-emerald-900/30 rounded-xl text-xs leading-relaxed animate-in fade-in duration-300">
                  <div className="flex items-center space-x-1.5 mb-2 text-[10px] font-mono font-bold text-emerald-600 dark:text-emerald-400">
                    <Sparkles className="w-3.5 h-3.5 animate-pulse text-emerald-500" />
                    <span>Gemini AI Key Takeaway List</span>
                  </div>

                  {loadingSummaries[selectedArticle.id] && (
                    <div className="space-y-1.5 py-1 animate-pulse">
                      <div className="h-2 bg-emerald-100/60 dark:bg-emerald-900/30 rounded w-11/12"></div>
                      <div className="h-2 bg-emerald-100/60 dark:bg-emerald-900/30 rounded w-11/12"></div>
                      <div className="h-2 bg-emerald-100/60 dark:bg-emerald-900/30 rounded w-4/5"></div>
                    </div>
                  )}

                  {errorSummaries[selectedArticle.id] && (
                    <span className="text-rose-500 font-mono text-[10px]">{errorSummaries[selectedArticle.id]}</span>
                  )}

                  {summaries[selectedArticle.id] && (
                    <div className="text-slate-700 dark:text-slate-300 space-y-1.5 whitespace-pre-line font-semibold text-[11px] leading-relaxed">
                      {summaries[selectedArticle.id]
                        .replace(/^###.*$/gm, '')
                        .split('\n')
                        .filter(line => line.trim())
                        .map((line, i) => (
                          <div key={i} className="flex items-start space-x-1.5 py-0.5">
                            <span className="text-emerald-500 mt-1 select-none flex-shrink-0">•</span>
                            <span dangerouslySetInnerHTML={{ 
                              __html: line
                                .replace(/^•\s*/, '')
                                .replace(/^\-\s*/, '')
                                .replace(/\*\*(.*?)\*\*/g, '<strong class="text-slate-900 dark:text-white font-bold">$1</strong>') 
                            }} />
                          </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div className="pt-2 font-sans space-y-2 whitespace-pre-wrap">
                {selectedArticle.content}
              </div>
            </div>

            {/* Action buttons */}
            <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-800 mt-2.5">
              <button
                onClick={() => bookmarkArticle(selectedArticle.id)}
                className="text-xs font-mono font-bold flex items-center space-x-1.5 text-slate-500 hover:text-amber-500 cursor-pointer"
              >
                {selectedArticle.bookmarked ? (
                  <>
                    <BookmarkCheck className="w-4.5 h-4.5 text-amber-500" />
                    <span>In Watchlist Bookmarked</span>
                  </>
                ) : (
                  <>
                    <Bookmark className="w-4.5 h-4.5" />
                    <span>Bookmark Article</span>
                  </>
                )}
              </button>

              <button
                onClick={() => setSelectedArticle(null)}
                className="bg-slate-800 dark:bg-white text-white dark:text-slate-900 py-1.5 px-4 rounded font-mono text-xs font-bold hover:opacity-90 cursor-pointer"
              >
                DISMISS READER
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
