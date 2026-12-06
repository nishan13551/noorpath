import { notFound } from "next/navigation";
import Link from "next/link";
import { Leaf } from "lucide-react";
import Home from "@/components/Home";
import Reader from "@/components/Reader";
import { Browser, Saved } from "@/components/Library";
import Learn from "@/components/Learn";
import Profile from "@/components/Profile";
import { chapter, live } from "@/lib/provider";

export const dynamic = "force-dynamic";

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ path?: string[] }>;
  searchParams: Promise<{ word?: string }>;
}) {
  const path = (await params).path || [];
  const page = path.join("/");

  if (!page) return <Home demo={!live} seed={await chapter(1, "7").catch(() => [])} />;
  if (page === "quran") return <Browser />;
  if (page === "learn") {
    const target = (await searchParams).word;
    return <Learn key={target} target={target} />;
  }
  if (page === "saved") return <Saved />;
  if (page === "profile") return <Profile />;
  if (/^surah\/\d+$/.test(page) && +path[1] >= 1 && +path[1] <= 114)
    return <Reader key={path[1]} id={+path[1]} demo={!live} />;

  const pages: Record<string, { title: string; content: React.ReactNode }> = {
    about: {
      title: "নূরপাঠ পরিচিতি",
      content: (
        <div className="prose">
          <h2>কুরআন পড়তে পড়তেই কুরআনিক আরবি শিখুন।</h2>
          <p>নূরপাঠ বাংলা ভাষাভাষী পাঠকদের জন্য স্বাধীন একটি শিক্ষামূলক উদ্যোগ। শব্দের আক্ষরিক অর্থ ও আয়াতের সাবলীল অনুবাদ আলাদা করে দেখানো হয়।</p>
          <h2>উৎস ও স্বীকৃতি</h2>
          {live ? (
            <p>
              Quran data provided by <a href="https://quran.foundation/" className="link">Quran Foundation</a>। উসমানি আরবি পাঠ, বাংলা শব্দার্থ, সূরার তথ্য, লাতিন উচ্চারণ ও অডিও তাঁদের কনটেন্ট এপিআই থেকে নেওয়া।
            </p>
          ) : (
            <p>
              ডেমো পাঠ: <a href="https://github.com/risan/quran-json" className="link">Risan Bagja Pradana / quran-json 3.1.2</a> (CC BY-SA 4.0)। আরবি পাঠ: Noble Qur&apos;an Encyclopedia। অনুবাদ: মুহিউদ্দীন খান, তানযিল থেকে সংগৃহীত। বাংলা শব্দার্থ ও লাতিন উচ্চারণ: Khalid Hassan / al_quran।
            </p>
          )}
          <p>
            {live ? "বাংলা অনুবাদ: তাইসিরুল কুরআন, তাওহীদ পাবলিকেশন (১৬১)। " : ""}
            {live ? "ইয়াসার আল-দোসসারির তিলাওয়াত: " : "ডেমোর আয়াত তিলাওয়াত: "}
            <a href="https://everyayah.com/" className="link">EveryAyah</a>।
            {" "}শব্দের অডিও: <a href="https://quran.com/" className="link">Quran.com</a>।
          </p>
          <p>
            আল-ফাতিহার আয়াত-উচ্চারণ: <a href="https://github.com/Khalidhassan3011/al_quran" className="link">Khalid Hassan / al_quran</a>। শব্দের মূল ও ধরন: <a href="https://corpus.quran.com/" className="link">Quranic Arabic Corpus</a>। শব্দের বাংলা উচ্চারণ-সংকেত আরবি হরফ থেকে নিয়মভিত্তিকভাবে তৈরি (কৃত্রিম বুদ্ধিমত্তা নয়); এটি কেবল সহায়ক, শুদ্ধ উচ্চারণ ও তাজবীদের জন্য তিলাওয়াত শুনুন।
          </p>
          <p>
            {live ? "লাইভ কনটেন্ট সংযোগ সক্রিয়।" : "স্থানীয় ডেমো: ছয়টি সূরার উৎসনির্ভর নমুনা পাঠ রয়েছে।"} কোনো অনুবাদ, তাফসির বা শব্দমূল কৃত্রিম বুদ্ধিমত্তা দিয়ে তৈরি করা হয়নি।
          </p>
        </div>
      ),
    },
    privacy: {
      title: "গোপনীয়তা",
      content: (
        <div className="prose">
          <h2>আপনার পাঠের তথ্য</h2>
          <p>অতিথির বুকমার্ক, শেখা শব্দ, পাঠের অবস্থান, অনুশীলনের ফল ও পছন্দ এই ব্রাউজারের স্থানীয় স্টোরেজে থাকে। ব্রাউজারের সাইট ডেটা মুছলে এগুলোও মুছে যাবে। ভাগাভাগি করা ডিভাইসে অন্য ব্যবহারকারী এই তথ্য দেখতে পারেন।</p>
          <h2>ঐচ্ছিক সিঙ্ক</h2>
          <p>সাইন-ইন চালু থাকলে ইমেইল ও অ্যাকাউন্ট Supabase পরিচালনা করে। নিজে অনলাইনে রাখার বোতাম চাপলে অগ্রগতির একটি কপি আপনার অ্যাকাউন্টে রাখা হয়। অডিও শুনলে অডিও সরবরাহকারীর কাছে সংযোগের জন্য আইপি ঠিকানা যায়। কোনো বিজ্ঞাপন বা বিশ্লেষণ ট্র্যাকার নেই।</p>
        </div>
      ),
    },
    terms: {
      title: "ব্যবহারের শর্তাবলি",
      content: (
        <div className="prose">
          <h2>শিক্ষার উদ্দেশ্যে</h2>
          <p>নূরপাঠ শব্দ শেখা ও তিলাওয়াত শোনার সহায়ক। এটি ফতোয়া, তাফসির বা ব্যক্তিগত ধর্মীয় পরামর্শের সেবা নয়।</p>
          <h2>উৎসের অধিকার</h2>
          <p>অনুবাদ ও অডিওর অধিকার সংশ্লিষ্ট প্রকাশক ও উৎসের। এখানে শোনার সুযোগ পুনঃপ্রকাশের অনুমতি নয়। শব্দের অর্থ ব্যবহৃত আয়াতের প্রসঙ্গে পড়ুন। <Link href="/about" className="link">উৎস ও স্বীকৃতি দেখুন।</Link></p>
        </div>
      ),
    },
  };

  if (pages[page])
    return (
      <div className="container">
        <header className="page-header">
          <span style={{ fontSize: "12px", fontWeight: 500, color: "var(--primary)", textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: "6px", display: "block" }}>
            <Leaf size={14} style={{ marginRight: "6px" }} /> নূরপাঠ
          </span>
          <h1>{pages[page].title}</h1>
        </header>
        <article className="card card-padded" style={{ maxWidth: "720px" }}>{pages[page].content}</article>
      </div>
    );

  notFound();
}
