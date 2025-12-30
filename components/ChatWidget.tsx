"use client";

import { useState, useRef, useEffect } from "react";
import { usePathname, useParams } from "next/navigation"; // To detect context
import { MessageCircle, X, Send, Sparkles, Loader2 } from "lucide-react";
import ReactMarkdown from 'react-markdown';
import api from "@/lib/axios"; // Use your configured axios instance

// Type for chat messages
type Message = {
  id: string;
  sender: "user" | "bot";
  text: string;
};

export default function ChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    { id: "1", sender: "bot", text: "Welcome to StayNest Concierge. How may I assist in planning your journey today?" }
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  // --- Context Detection ---
  const pathname = usePathname();
  const params = useParams();

  // Auto-scroll to bottom
  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isOpen]);

  const sendMessage = async () => {
    if (!input.trim()) return;

    // 1. Add User Message
    const userMsg: Message = { id: Date.now().toString(), sender: "user", text: input };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      // 2. Determine Page Context
      let pageContext = "general";
      let listingId = null;

      if (pathname.startsWith('/listings/') && params.id) {
        pageContext = "listing";
        listingId = params.id;
      } else if (pathname.startsWith('/book')) {
        pageContext = "booking";
      }

      // 3. Call Node.js Backend (which calls Python)
      const response = await api.post("/ai/chat", {
        message: userMsg.text,
        page_context: pageContext,
        listing_id: listingId
      });

      // 4. Add Bot Response
      const botMsg: Message = {
        id: (Date.now() + 1).toString(),
        sender: "bot",
        text: response.data.response // Matching the Python response structure
      };
      setMessages((prev) => [...prev, botMsg]);

    } catch (error) {
      console.error("Chat Error:", error);
      setMessages((prev) => [...prev, { id: "error", sender: "bot", text: "I am currently unable to connect to the concierge service. Please try again in a moment." }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed bottom-6 right-6 z-[100] flex flex-col items-end font-sans">

      {/* Chat Window */}
      {isOpen && (
        <div className="mb-4 w-80 sm:w-96 h-[500px] bg-white rounded-xl shadow-2xl border border-gray-100 flex flex-col overflow-hidden animate-in slide-in-from-bottom-5 fade-in duration-300">

          {/* Header */}
          <div className="bg-deepNavy p-4 flex justify-between items-center text-white border-b-2 border-goldAccent">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-white/10 rounded-full flex items-center justify-center text-goldAccent border border-white/20">
                <Sparkles size={16} />
              </div>
              <div>
                <h3 className="font-serif font-bold tracking-wide text-lg">Concierge</h3>
                <p className="text-[10px] text-goldAccent uppercase tracking-widest font-bold">AI Assistant</p>
              </div>
            </div>
            <button onClick={() => setIsOpen(false)} className="hover:text-goldAccent transition-colors p-1">
              <X size={20} />
            </button>
          </div>

          {/* Messages Area */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-[#FAFAFA]">
            {messages.map((msg) => (
              <div key={msg.id} className={`flex ${msg.sender === "user" ? "justify-end" : "justify-start"}`}>
                <div
                  className={`max-w-[85%] p-3 text-sm leading-relaxed shadow-sm ${msg.sender === "user"
                      ? "bg-deepNavy text-white rounded-2xl rounded-tr-sm"
                      : "bg-white border border-gray-100 text-deepNavy rounded-2xl rounded-tl-sm"
                    }`}
                >
                  <ReactMarkdown
                    components={{
                      // Style Links to be Gold and Bold
                      a: ({ node, ...props }) => (
                        <a
                          {...props}
                          className="text-goldAccent font-bold hover:underline cursor-pointer"
                          target="_blank" // Opens in new tab, or remove for same tab
                        />
                      ),
                      // Style Lists
                      ul: ({ node, ...props }) => <ul {...props} className="list-disc pl-4 mt-2 space-y-1" />,
                      li: ({ node, ...props }) => <li {...props} />,
                      // Style Bold
                      strong: ({ node, ...props }) => <strong {...props} className="font-bold" />,
                      p: ({ node, ...props }) => <p {...props} className="mb-2 last:mb-0" />
                    }}
                  >
                    {msg.text}
                  </ReactMarkdown>
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex justify-start">
                <div className="bg-white border border-gray-100 text-xs p-3 rounded-2xl rounded-tl-sm text-mutedGrey shadow-sm flex gap-2 items-center">
                  <span className="font-serif italic">Thinking</span>
                  <div className="flex gap-1">
                    <div className="w-1 h-1 bg-goldAccent rounded-full animate-bounce"></div>
                    <div className="w-1 h-1 bg-goldAccent rounded-full animate-bounce delay-75"></div>
                    <div className="w-1 h-1 bg-goldAccent rounded-full animate-bounce delay-150"></div>
                  </div>
                </div>
              </div>
            )}
            <div ref={scrollRef} />
          </div>

          {/* Input Area */}
          <div className="p-4 bg-white border-t border-gray-100">
            <div className="flex gap-2 items-center bg-[#FAFAFA] rounded-full border border-gray-200 px-2 py-2 focus-within:border-deepNavy focus-within:ring-1 focus-within:ring-deepNavy/20 transition-all">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && sendMessage()}
                placeholder="Ask about our curated stays..."
                className="flex-1 text-sm bg-transparent px-3 text-deepNavy placeholder-gray-400 focus:outline-none"
              />
              <button
                onClick={sendMessage}
                disabled={loading || !input.trim()}
                className="h-8 w-8 bg-deepNavy text-white rounded-full flex items-center justify-center hover:bg-goldAccent hover:text-deepNavy transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-md"
              >
                {loading ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toggle Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`h-14 w-14 rounded-full shadow-2xl flex items-center justify-center transition-all duration-300 hover:scale-105 active:scale-95 border-2 z-[100] ${isOpen
            ? "bg-white text-deepNavy border-deepNavy rotate-90"
            : "bg-deepNavy text-goldAccent border-goldAccent hover:rotate-12"
          }`}
      >
        {isOpen ? <X size={24} /> : <MessageCircle size={28} />}
      </button>
    </div>
  );
}