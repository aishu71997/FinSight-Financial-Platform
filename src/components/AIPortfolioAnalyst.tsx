import React, { useState, useRef, useEffect } from "react";
import { useFinSight } from "../context/FinSightContext";
import { 
  Bot, 
  Send, 
  Sparkles, 
  Trash2, 
  ArrowUpRight, 
  HelpCircle,
  TrendingUp,
  BrainCircuit,
  MessageSquareDiff
} from "lucide-react";

interface ChatMessage {
  id: string;
  sender: "user" | "analyst";
  text: string;
  timestamp: string;
}

export const AIPortfolioAnalyst: React.FC = () => {
  const { getAIAnalysis, selectedSymbol, portfolio, balance } = useFinSight();

  const [promptInput, setPromptInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    return [
      {
        id: "msg-init",
        sender: "analyst",
        text: `### Welcome to the FinSight AI Analyst Terminal 🤖

I am your quantitative model assistant, powered by server-side **Gemini 3.5**.
I have access to your active sandbox balance (**$${balance.toLocaleString()}**), holdings, and current market data.

Select one of the quick research prompts below, or enter your own custom inquiries regarding stock trends, moving averages, or hedging designs.`,
        timestamp: new Date().toISOString()
      }
    ];
  });
  const [loading, setLoading] = useState(false);
  const chatBottomRef = useRef<HTMLDivElement>(null);

  // Auto-scroll chat to bottom
  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  // Pre-configured quant prompts
  const SUGGESTED_PROMPTS = [
    {
      title: "Portfolio Audit",
      prompt: "Identify risks in my portfolio allocation, verify diversification targets, and recommend hedging strategies based on current market indices."
    },
    {
      title: "AAPL Technical Scan",
      prompt: `Please perform a detailed 2026 forecast and momentum scan on ${selectedSymbol}. Analyze if the Relative Strength Index (RSI) is signaling optimal buy or sell entries, and mention the 50-day and 200-day Simple Moving Average trends.`
    },
    {
      title: "Defensive Rotate",
      prompt: "Outline a classical defensive rotation model suitable for a high interest-rate climate. Highlight major equities (such as NVDA or MSFT) which maintain wide cash boundaries."
    }
  ];

  // Helper custom markdown parser
  const renderMarkdown = (text: string) => {
    return text.split("\n").map((line, i) => {
      // Headers
      if (line.startsWith("### ")) {
        return <h4 key={i} className="text-sm font-bold text-white mt-4 mb-2 first:mt-0 font-sans tracking-tight text-indigo-400">{line.replace("### ", "")}</h4>;
      }
      if (line.startsWith("## ")) {
        return <h3 key={i} className="text-base font-extrabold text-[#fafafa] mt-5 mb-2 font-sans tracking-tight border-b border-slate-800 pb-1">{line.replace("## ", "")}</h3>;
      }
      if (line.startsWith("# ")) {
        return <h2 key={i} className="text-lg font-extrabold text-[#ffffff] mt-6 mb-2 font-sans tracking-tight">{line.replace("# ", "")}</h2>;
      }

      // Bold and highlighted bullet blocks
      let renderedLine: React.ReactNode = line;
      if (line.startsWith("- ") || line.startsWith("* ")) {
        const cleanContent = line.replace(/^[-*]\s+/, "");
        renderedLine = (
          <li className="list-disc ml-4 pl-1 mt-1 text-[11px] leading-relaxed text-slate-300">
            {parseBold(cleanContent)}
          </li>
        );
      } else {
        renderedLine = <p className="text-[11px] leading-relaxed text-slate-300 my-1">{parseBold(line)}</p>;
      }

      return <div key={i}>{renderedLine}</div>;
    });
  };

  // Inline bold string highlighter helper (**text**)
  const parseBold = (rawStr: string): React.ReactNode[] => {
    const parts = rawStr.split(/\*\*([^*]+)\*\*/g);
    return parts.map((part, index) => {
      if (index % 2 === 1) {
        return <strong key={index} className="text-white font-semibold font-sans">{part}</strong>;
      }
      return <span key={index}>{part}</span>;
    });
  };

  // Process message dispatch
  const handleSendMessage = async (textToSend: string) => {
    if (!textToSend.trim() || loading) return;

    const userMsg: ChatMessage = {
      id: `msg-${Date.now()}-u`,
      sender: "user",
      text: textToSend,
      timestamp: new Date().toISOString()
    };

    setMessages((prev) => [...prev, userMsg]);
    setPromptInput("");
    setLoading(true);

    try {
      const responseText = await getAIAnalysis(textToSend);
      
      const assistantMsg: ChatMessage = {
        id: `msg-${Date.now()}-a`,
        sender: "analyst",
        text: responseText,
        timestamp: new Date().toISOString()
      };

      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      console.error("AI prompt thread error:", err);
    } finally {
      setLoading(false);
    }
  };

  // Clear Chat log window
  const handleClearChat = () => {
    setMessages([
      {
        id: "msg-reset",
        sender: "analyst",
        text: "Analyst terminal history wiped. Ready for new quantitative inquiries.",
        timestamp: new Date().toISOString()
      }
    ]);
  };

  return (
    <div className="bg-[#0b0c10] border border-slate-800 text-slate-200 rounded-xl p-5 flex flex-col justify-between h-[510px] shadow-lg">
      {/* Header operations */}
      <div className="flex items-center justify-between border-b border-slate-850 pb-3 mb-4">
        <div className="flex items-center space-x-2.5">
          <div className="bg-indigo-950 p-1.5 rounded text-indigo-400 border border-indigo-900/40">
            <Bot className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white flex items-center space-x-1.5">
              <span>FinSight AI Quant Analyst</span>
              <span className="text-[9px] bg-indigo-500/10 text-indigo-400 font-mono px-1.5 rounded leading-none py-0.5 border border-indigo-500/20">GEMINI CLOUD</span>
            </h3>
            <p className="text-[10px] text-slate-400 mt-0.5">Automated prompt co-pilot aligned with open brokerage data.</p>
          </div>
        </div>

        <button
          onClick={handleClearChat}
          className="text-slate-500 hover:text-rose-400 transition cursor-pointer p-1"
          title="Clear History"
        >
          <Trash2 className="w-4.5 h-4.5" />
        </button>
      </div>

      {/* Messages dialogue body area */}
      <div className="flex-grow overflow-y-auto pr-1 space-y-4 mb-4 font-mono text-xs dynamic-scrollbar">
        {messages.map((msg) => {
          const isUser = msg.sender === "user";
          return (
            <div
              key={msg.id}
              className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}
            >
              <div className={`max-w-[85%] rounded-xl p-3.5 ${
                isUser 
                  ? "bg-indigo-600 text-white" 
                  : "bg-slate-900/60 border border-slate-850 text-slate-300"
              }`}>
                {isUser ? (
                  <p className="text-xs font-sans whitespace-pre-wrap">{msg.text}</p>
                ) : (
                  <div className="space-y-1">{renderMarkdown(msg.text)}</div>
                )}
              </div>
              <span className="text-[8px] text-slate-500 font-mono mt-1 px-1">
                {new Date(msg.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
              </span>
            </div>
          );
        })}

        {/* Streaming / processing loading animation */}
        {loading && (
          <div className="flex flex-col items-start animate-pulse">
            <div className="bg-slate-900/50 border border-slate-850 rounded-xl p-3 max-w-[80%] flex items-center space-x-2">
              <BrainCircuit className="w-4 h-4 text-indigo-500 animate-spin" />
              <span className="text-[11px] text-indigo-400 font-semibold font-mono animate-pulse">
                Model evaluating parameters...
              </span>
            </div>
          </div>
        )}
        <div ref={chatBottomRef} />
      </div>

      {/* Suggestion Prompt buttons (Only visible when chat isn't processing) */}
      {!loading && messages.length <= 2 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mb-3">
          {SUGGESTED_PROMPTS.map((item, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => handleSendMessage(item.prompt)}
              className="p-2.5 rounded-lg border border-slate-800 bg-slate-900/30 hover:bg-slate-900 text-left cursor-pointer transition text-[10px] group leading-tight"
            >
              <div className="flex items-center justify-between text-[8px] text-indigo-400 uppercase tracking-widest font-mono font-bold mb-1">
                <span>SCENARIO {idx + 1}</span>
                <ArrowUpRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-all text-indigo-400" />
              </div>
              <span className="font-bold text-slate-200 mt-1 block group-hover:text-indigo-400 transition">{item.title}</span>
            </button>
          ))}
        </div>
      )}

      {/* Input panel prompt box */}
      <div className="flex items-center space-x-2 border-t border-slate-850 pt-3">
        <input
          type="text"
          value={promptInput}
          onChange={(e) => setPromptInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") handleSendMessage(promptInput);
          }}
          placeholder="Ask AI Analyst: 'Should I hedge BTCUSD?'..."
          className="flex-grow bg-[#12141c] border border-slate-800 rounded-lg py-2 px-3 text-xs outline-none focus:ring-1 focus:ring-indigo-500 text-slate-200 font-mono"
        />
        <button
          onClick={() => handleSendMessage(promptInput)}
          disabled={!promptInput.trim() || loading}
          className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 p-2.5 rounded-lg text-white font-mono transition-all flex items-center justify-center cursor-pointer"
        >
          <Send className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
