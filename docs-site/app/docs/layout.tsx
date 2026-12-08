import Sidebar from '@/components/Sidebar';
import TableOfContents from '@/components/TableOfContents';

export default function DocsLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex w-full max-w-[1600px] mx-auto min-h-[calc(100vh-64px)]">
      {/* ── Left Sidebar ── */}
      <aside className="hidden lg:block w-[280px] shrink-0 border-r border-white/[0.04] sticky top-16 h-[calc(100vh-64px)] overflow-y-auto no-scrollbar">
        <div className="px-6 py-8">
          <Sidebar />
        </div>
      </aside>

      {/* ── Main Content ── */}
      <div className="flex-1 min-w-0 bg-[#060609]">
        <div className="mx-auto max-w-[1040px] px-6 lg:px-14 py-12 lg:py-16">
          <div className="prose prose-lg prose-invert prose-zinc max-w-none
            prose-headings:font-semibold prose-headings:tracking-tight prose-headings:text-white
            prose-p:text-zinc-300 prose-p:leading-[1.75] prose-p:font-normal
            [&_a:not([class*='bg-']):not([class*='border'])]:text-accent [&_a:not([class*='bg-']):not([class*='border'])]:hover:text-accent/80 prose-a:no-underline prose-a:font-medium
            prose-code:text-accent prose-code:bg-accent/5 prose-code:px-1.5 prose-code:py-0.5 prose-code:rounded-sm prose-code:before:content-none prose-code:after:content-none prose-code:border prose-code:border-accent/10
            prose-pre:bg-[#08080b] prose-pre:border prose-pre:border-white/[0.06] prose-pre:shadow-none prose-pre:rounded-none
            prose-strong:text-white prose-strong:font-semibold
            prose-ul:list-disc prose-li:text-zinc-300">
            {children}
          </div>
        </div>
      </div>

      {/* ── Right Inspector ── */}
      <aside className="hidden xl:block w-[250px] shrink-0 border-l border-white/[0.04] sticky top-16 h-[calc(100vh-64px)] overflow-y-auto no-scrollbar">
        <div className="px-5 py-8">
          <TableOfContents />
        </div>
      </aside>
    </div>
  );
}
