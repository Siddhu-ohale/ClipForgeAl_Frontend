import Link from "next/link";
import {
  Captions,
  Download,
  FileText,
  Scissors,
  Sparkles,
  Smartphone,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";

const HOW_IT_WORKS = [
  {
    step: "1",
    title: "Upload your video",
    body: "Add a video you own. Pick how many Shorts, how long, and the language.",
  },
  {
    step: "2",
    title: "AI finds the best moments",
    body: "It transcribes the video, reads it and picks the strongest hooks, stories and facts.",
  },
  {
    step: "3",
    title: "Review and publish",
    body: "Preview each Short, trim it, change captions, then download or publish to YouTube.",
  },
];

const FEATURES = [
  {
    icon: Sparkles,
    title: "Auto detect all highlights",
    body: "Finds every good moment instead of forcing a number. Or choose 5, 10, 15 or 20.",
  },
  {
    icon: Captions,
    title: "Animated captions",
    body: "Word-by-word highlight with bold keywords, outline and shadow.",
  },
  {
    icon: Smartphone,
    title: "Vertical 9:16 in HD",
    body: "1080 by 1920 video with a blurred background so nothing looks stretched.",
  },
  {
    icon: Scissors,
    title: "Clip editor",
    body: "Trim start and end, rewrite the title and hashtags, then re-render.",
  },
  {
    icon: FileText,
    title: "Titles and descriptions",
    body: "Each clip gets a title, a hook, a category and a quality score.",
  },
  {
    icon: Download,
    title: "Download or publish",
    body: "Single download, one ZIP for everything, or upload to your YouTube channel after you approve.",
  },
];

const CAPTION_STYLES = [
  {
    name: "Bold Viral",
    bg: "bg-[#111111]",
    text: "text-white",
    pill: "bg-[#6D4AFF] text-white",
    border: "border-[#6D4AFF]",
  },
  {
    name: "Minimal White",
    bg: "bg-[#3f3f46]",
    text: "text-white",
    pill: "bg-[#52525b] text-white",
    border: "border-transparent",
  },
  {
    name: "Gaming",
    bg: "bg-[#1e1b4b]",
    text: "text-white",
    pill: "bg-[#7c3aed] text-white",
    border: "border-transparent",
  },
  {
    name: "Podcast",
    bg: "bg-[#e4e4e7]",
    text: "text-[#111111]",
    pill: "bg-[#111111] text-white",
    border: "border-transparent",
  },
  {
    name: "Cinematic",
    bg: "bg-[#3f3f46]",
    text: "text-white",
    pill: "bg-[#b45309] text-white",
    border: "border-transparent",
  },
];

const CREATORS = [
  "Podcasters",
  "Gamers",
  "Teachers",
  "Interviewers",
  "Storytellers",
  "Vloggers",
];

const FAQS = [
  {
    q: "Can I paste any YouTube link?",
    a: "No. YouTube links are used only to show the title and thumbnail. To make Shorts, upload a video you own or have permission to edit.",
  },
  {
    q: "How long does it take?",
    a: "It depends on the video length and your computer. Progress is shown live and you can leave the page.",
  },
  {
    q: "Will it publish without asking me?",
    a: "Never. Publishing to YouTube always needs your approval click.",
  },
  {
    q: "Which languages work?",
    a: "English, Hindi and Hinglish, with automatic language detection.",
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-[100dvh] bg-white text-[#111111] overflow-x-hidden">
      <div className="max-w-[1280px] mx-auto px-5 md:px-16">
        {/* Header */}
        <header className="flex items-center justify-between gap-4 h-[76px]">
          <BrandLogo href="/" size="md" />

          <nav
            aria-label="Landing sections"
            className="hidden md:flex items-center gap-6 text-[15px] text-[#52525b] flex-1 ml-6"
          >
            <a href="#features" className="hover:text-[#111111]">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-[#111111]">
              How it works
            </a>
            <a href="#faq" className="hover:text-[#111111]">
              FAQ
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <Link
              href="/login"
              className="cf-btn-primary md:hidden min-h-[42px] px-5 py-2.5 text-[14px]"
            >
              Log in
            </Link>
            <Link
              href="/login"
              className="cf-btn-secondary hidden md:inline-flex px-5 py-2.5 text-[14px]"
            >
              Log in
            </Link>
            <Link
              href="/projects/new"
              className="cf-btn-primary hidden md:inline-flex px-5 py-2.5 text-[14px]"
            >
              Start free
            </Link>
          </div>
        </header>

        {/* Hero */}
        <section className="pt-8 pb-6 md:pt-14 md:pb-10 flex flex-col md:flex-row md:items-center gap-10 md:gap-12">
          <div className="flex-1 min-w-0">
            <h1 className="text-[42px] md:text-[64px] font-extrabold tracking-[-1.5px] md:tracking-[-2px] leading-[1.03] text-[#111111]">
              One video.
              <br />
              Ten Shorts.
              <br />
              Zero editing.
            </h1>

            <p className="mt-5 text-[16px] md:text-[18px] text-[#52525b] leading-[1.5] max-w-[520px]">
              Upload a long video. AI finds the best moments, crops them vertical
              and adds animated captions in English, Hindi and Hinglish.
            </p>

            <div className="mt-7 flex flex-col md:flex-row gap-3">
              <Link
                href="/projects/new"
                className="cf-btn-primary w-full md:w-auto min-h-[46px]"
              >
                Upload a video
              </Link>
              <a
                href="#how-it-works"
                className="cf-btn-secondary w-full md:w-auto min-h-[46px]"
              >
                See how it works
              </a>
            </div>

            <p className="mt-3.5 text-[13px] text-[#52525b]">
              Only for videos you own or have permission to edit.
            </p>
          </div>

          {/* Three phone mockups */}
          <div className="flex items-center justify-center gap-2.5 sm:gap-4 shrink-0">
            <div className="w-[92px] h-[164px] sm:w-[150px] sm:h-[266px] rounded-[16px] sm:rounded-[18px] bg-[#EDE9FE] border-[4px] sm:border-[6px] border-[#111111] relative shrink-0">
              <span className="absolute top-2 left-2 sm:top-2.5 sm:left-2.5 bg-[#111111] text-white text-[10px] sm:text-[12px] font-bold px-1.5 sm:px-2 py-0.5 rounded-full">
                92
              </span>
              <div className="absolute left-1.5 right-1.5 sm:left-2 sm:right-2 bottom-5 sm:bottom-8 text-center font-extrabold text-[10px] sm:text-[15px] leading-tight">
                THIS{" "}
                <span className="inline-block bg-[#6D4AFF] text-white px-1 rounded-[4px]">
                  CHANGED
                </span>
              </div>
            </div>

            <div className="w-[104px] h-[186px] sm:w-[164px] sm:h-[290px] rounded-[16px] sm:rounded-[18px] bg-[#DDD6FE] border-[4px] sm:border-[6px] border-[#111111] relative shrink-0">
              <span className="absolute top-2 left-2 sm:top-2.5 sm:left-2.5 bg-[#111111] text-white text-[10px] sm:text-[12px] font-bold px-1.5 sm:px-2 py-0.5 rounded-full">
                88
              </span>
              <div className="absolute left-1.5 right-1.5 sm:left-2 sm:right-2 bottom-6 sm:bottom-9 text-center font-extrabold text-[10px] sm:text-[15px] leading-tight">
                NEVER{" "}
                <span className="inline-block bg-[#6D4AFF] text-white px-1 rounded-[4px]">
                  QUIT
                </span>
              </div>
            </div>

            <div className="w-[92px] h-[164px] sm:w-[150px] sm:h-[266px] rounded-[16px] sm:rounded-[18px] bg-[#EDE9FE] border-[4px] sm:border-[6px] border-[#111111] relative shrink-0">
              <span className="absolute top-2 left-2 sm:top-2.5 sm:left-2.5 bg-[#111111] text-white text-[10px] sm:text-[12px] font-bold px-1.5 sm:px-2 py-0.5 rounded-full">
                85
              </span>
              <div className="absolute left-1.5 right-1.5 sm:left-2 sm:right-2 bottom-5 sm:bottom-8 text-center font-extrabold text-[10px] sm:text-[15px] leading-tight">
                LET&apos;S{" "}
                <span className="inline-block bg-[#6D4AFF] text-white px-1 rounded-[4px]">
                  GO
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Language & Capabilities Strip */}
        <section aria-label="Supported capabilities" className="mt-8 md:mt-10">
          <div className="hidden md:flex items-center justify-center gap-7 py-4 px-6 bg-[#f4f4f5] rounded-2xl text-[14px] font-medium text-[#111111]">
            <span>English</span>
            <span>Hindi</span>
            <span>Hinglish</span>
            <span>9:16 vertical</span>
            <span>5 caption styles</span>
            <span>Download or publish</span>
          </div>
          <div className="flex md:hidden flex-wrap justify-center gap-2">
            {[
              "English",
              "Hindi",
              "Hinglish",
              "9:16",
              "5 caption styles",
            ].map((item) => (
              <span key={item} className="cf-chip text-[13px] py-1.5 px-3.5">
                {item}
              </span>
            ))}
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" className="mt-16 md:mt-24">
          <h2 className="text-[28px] md:text-[40px] font-extrabold tracking-[-0.8px] md:tracking-[-1px]">
            How it works
          </h2>
          <p className="mt-2 text-[15px] md:text-[17px] text-[#52525b]">
            Three steps, no editing skills needed.
          </p>

          <div className="mt-7 grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-5">
            {HOW_IT_WORKS.map((item) => (
              <div key={item.step} className="cf-card">
                <div className="w-8 h-8 rounded-full bg-[#111111] text-white text-[14px] font-bold flex items-center justify-center">
                  {item.step}
                </div>
                <h3 className="mt-4 text-[17px] font-bold">{item.title}</h3>
                <p className="mt-1.5 text-[14px] text-[#52525b] leading-relaxed">
                  {item.body}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Features */}
        <section id="features" className="mt-16 md:mt-24">
          <h2 className="text-[28px] md:text-[40px] font-extrabold tracking-[-0.8px] md:tracking-[-1px]">
            Everything you need to make Shorts
          </h2>
          <p className="mt-2 text-[15px] md:text-[17px] text-[#52525b]">
            From the raw video to a post-ready clip.
          </p>

          <div className="mt-7 grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-5">
            {FEATURES.map((feat) => {
              const Icon = feat.icon;
              return (
                <div key={feat.title} className="cf-card">
                  <div className="w-9 h-9 rounded-[10px] bg-[#EDE9FE] text-[#6D4AFF] flex items-center justify-center">
                    <Icon className="w-4 h-4" />
                  </div>
                  <h3 className="mt-4 text-[17px] font-bold">{feat.title}</h3>
                  <p className="mt-1.5 text-[14px] text-[#52525b] leading-relaxed">
                    {feat.body}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Caption styles */}
        <section className="mt-16 md:mt-24">
          <h2 className="text-[28px] md:text-[40px] font-extrabold tracking-[-0.8px] md:tracking-[-1px]">
            Caption styles
          </h2>
          <p className="mt-2 text-[15px] md:text-[17px] text-[#52525b]">
            Five original looks. Change any of them in the editor.
          </p>

          <div className="mt-7 flex gap-4 overflow-x-auto pb-2 md:grid md:grid-cols-5 md:overflow-visible">
            {CAPTION_STYLES.map((style) => (
              <div
                key={style.name}
                className="min-w-[165px] md:min-w-0 shrink-0"
              >
                <div
                  className={`h-[110px] rounded-[14px] border-2 ${style.bg} ${style.border} flex items-center justify-center font-extrabold text-[18px] ${style.text}`}
                >
                  WORD{" "}
                  <span
                    className={`ml-1.5 px-1.5 py-0.5 rounded-[5px] ${style.pill}`}
                  >
                    POP
                  </span>
                </div>
                <div className="mt-2 font-semibold text-[15px]">
                  {style.name}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Made for creators */}
        <section className="mt-16 md:mt-24">
          <h2 className="text-[28px] md:text-[40px] font-extrabold tracking-[-0.8px] md:tracking-[-1px]">
            Made for creators
          </h2>
          <div className="mt-6 flex flex-wrap gap-3">
            {CREATORS.map((creator) => (
              <span
                key={creator}
                className="cf-chip text-[15px] md:text-[16px] px-5 py-2.5"
              >
                {creator}
              </span>
            ))}
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="mt-16 md:mt-24 max-w-[760px]">
          <h2 className="text-[28px] md:text-[40px] font-extrabold tracking-[-0.8px] md:tracking-[-1px]">
            Questions
          </h2>

          <div className="mt-7 border-b border-[#e4e4e7]">
            {FAQS.map((item) => (
              <div
                key={item.q}
                className="border-t border-[#e4e4e7] py-[18px]"
              >
                <h3 className="text-[17px] font-bold">{item.q}</h3>
                <p className="mt-1.5 text-[15px] text-[#52525b] leading-relaxed">
                  {item.a}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Dark CTA block */}
        <section className="mt-16 md:mt-24 bg-[#111111] text-white rounded-[24px] px-7 py-12 md:p-14 text-center">
          <h2 className="text-[32px] md:text-[44px] font-extrabold tracking-[-1px] md:tracking-[-1.5px] leading-tight">
            Turn your next video into Shorts.
          </h2>
          <p className="mt-3 text-[16px] md:text-[17px] text-[#d4d4d8]">
            Upload once. Get your best moments back.
          </p>
          <div className="mt-6">
            <Link
              href="/projects/new"
              className="inline-flex items-center justify-center w-full md:w-auto min-h-[46px] rounded-full bg-white text-[#111111] font-semibold text-[15px] px-6 py-3 hover:bg-[#f4f4f5] transition-colors"
            >
              Upload a video
            </Link>
          </div>
        </section>

        {/* Footer */}
        <footer className="mt-14 pb-10 flex flex-col md:flex-row md:items-center justify-between gap-4 text-[14px] text-[#52525b]">
          <div className="font-bold text-[#111111]">
            ClipForge <span className="text-[#6D4AFF]">AI</span>
          </div>
          <div className="flex flex-wrap gap-6">
            <a href="#features" className="hover:text-[#111111]">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-[#111111]">
              How it works
            </a>
            <a href="#faq" className="hover:text-[#111111]">
              FAQ
            </a>
            <Link href="/login" className="hover:text-[#111111]">
              Log in
            </Link>
          </div>
        </footer>
      </div>
    </div>
  );
}
