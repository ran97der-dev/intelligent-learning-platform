"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { listLocalPdfs, type LocalPdfDocument } from "../../lib/local-pdf-store";
import { Icon } from "../../components/icon";
import { loadLocalLearnerWorkspace, saveLocalLearnerWorkspace, type LocalLearnerWorkspace } from "../../lib/local-learner-store";
import { pickPdf } from "../../lib/pick-pdf";
import LearningProgressPanel from "../../components/LearningProgressPanel";
import AccountControl from "../../components/AccountControl";
import { Thumb } from "../../components/Thumb";
import { editorId, syncEditorNotebooks } from "../../lib/editor-library";
import { BoardPicker, type Board } from "./BoardPicker";
import "./dashboard.css";

const nav = [
  { href: "/dashboard", label: "الرئيسية", icon: "home" as const },
  { href: "/library", label: "دفاتري", icon: "book" as const },
  { href: "/gallery", label: "المعرض", icon: "image" as const },
  { href: "/curriculum", label: "المناهج", icon: "graduation-cap" as const },
];
const dateLabel = new Intl.DateTimeFormat("ar-IQ-u-nu-latn", { weekday: "long", day: "numeric", month: "long" });
const covers = [
  { id: "arabic", name: "عربي", color: "#a94e2c", glyph: "ض", template: "ruled" },
  { id: "english", name: "English", color: "#315fc0", glyph: "Aa", template: "english" },
  { id: "math", name: "رياضيات", color: "#6950b7", glyph: "π", template: "grid" },
  { id: "physics", name: "فيزياء", color: "#147d88", glyph: "∿", template: "grid" },
  { id: "chemistry", name: "كيمياء", color: "#25865e", glyph: "◇", template: "grid" },
  { id: "biology", name: "أحياء", color: "#658b35", glyph: "⌁", template: "ruled" },
  { id: "ruled", name: "مسطّر", color: "#59667e", glyph: "≡", template: "ruled" },
  { id: "grid", name: "مربعات", color: "#92712c", glyph: "▦", template: "grid" },
  { id: "blank", name: "فارغ", color: "#9a496c", glyph: "✎", template: "blank" },
] as const;

/** `visit` grows each time the screen is shown again; local data is re-read quietly. */
export default function DashboardScreen({ visit }: { visit: number }) {
  const router = useRouter();
  const [workspace, setWorkspace] = useState<LocalLearnerWorkspace | null>(null);
  const [query, setQuery] = useState("");
  const [pickerOpen, setPickerOpen] = useState(false);
  const [boardsOpen, setBoardsOpen] = useState(false);
  const [folderOpen, setFolderOpen] = useState(true);
  const [pdfs, setPdfs] = useState<LocalPdfDocument[]>([]);
  const [activeFolderId, setActiveFolderId] = useState<string | null>(null);
  useEffect(() => { try { setWorkspace(loadLocalLearnerWorkspace([])); } catch { /* Keep the home screen usable. */ } void syncEditorNotebooks().then(() => setWorkspace(loadLocalLearnerWorkspace([]))).catch(() => undefined); void listLocalPdfs().then(setPdfs).catch(() => undefined); }, [visit]);
  useEffect(() => { setActiveFolderId(new URLSearchParams(window.location.search).get("folder")); }, []);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") { setPickerOpen(false); setBoardsOpen(false); } };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  const notebooks = useMemo(() => workspace?.notebooks ?? [], [workspace?.notebooks]);
  const folders = useMemo(() => workspace?.folders ?? [], [workspace?.folders]);
  const shown = useMemo(() => notebooks.filter((item) => (activeFolderId ? item.folderId === activeFolderId : true) && `${item.title} ${item.subject} ${item.meta}`.toLowerCase().includes(query.trim().toLowerCase())), [notebooks, query, activeFolderId]);
  const shownPdfs = useMemo(() => pdfs.filter((item) => (activeFolderId ? item.folderId === activeFolderId : true) && item.name.toLowerCase().includes(query.trim().toLowerCase())), [pdfs, query, activeFolderId]);
  const last = notebooks.find((item) => item.id === workspace?.activeNotebookId) ?? notebooks[0];
  const recentItems = useMemo(() => {
    const notebookItems = shown.map((note) => ({
      id: note.id,
      title: note.title,
      detail: `${note.subject} · ${note.meta}`,
      href: `/notebooks?notebook=${encodeURIComponent(note.id)}`,
      stamp: note.lastActivityAt ?? note.createdAt ?? note.date,
      type: "notebook" as const,
    }));
    const pdfItems = shownPdfs.map((pdf) => ({
      id: pdf.id,
      title: pdf.name,
      detail: `PDF · ${pdf.pageCount} pages`,
      href: `/editor?pdf=${encodeURIComponent(pdf.id)}`,
      stamp: pdf.lastActivityAt ?? pdf.updatedAt,
      type: "pdf" as const,
    }));
    const activityTime = (stamp: string) => {
      const parsed = Date.parse(stamp);
      return Number.isFinite(parsed) ? parsed : 0;
    };
    return [...notebookItems, ...pdfItems]
      .sort((a, b) => activityTime(b.stamp) - activityTime(a.stamp))
      .slice(0, 12);
  }, [shown, shownPdfs]);
  function createFolder() {
    if (!workspace) return;
    const title = window.prompt("اسم المجلد");
    if (!title?.trim()) return;
    const folder = { id: `folder-${crypto.randomUUID()}`, title: title.trim(), color: ["#78a9f5", "#45a994", "#a17be7", "#d59b4a"][folders.length % 4], createdAt: new Date().toISOString(), parentId: null };
    const next = { ...workspace, folders: [...folders, folder] };
    try { saveLocalLearnerWorkspace(next); setWorkspace({ ...next, updatedAt: new Date().toISOString() }); }
    catch (error) { window.alert(error instanceof Error ? error.message : "تعذر حفظ المجلد على هذا الجهاز."); }
  }
  function createBoard(board: Board) {
    setBoardsOpen(false);
    const id = `note-${crypto.randomUUID()}`;
    const now = new Date().toISOString();
    try {
      const saved = loadLocalLearnerWorkspace([]);
      const note = { id, title: `سبورة ${board.name}`, subject: "سبورة", meta: "سبورة", date: "Today", template: `board-${board.id}`, pageCount: 1, folderId: saved.folders.some((folder) => folder.id === activeFolderId) ? activeFolderId : null, createdAt: now, lastActivityAt: now };
      saveLocalLearnerWorkspace({ ...saved, notebooks: [...saved.notebooks, note], activeNotebookId: id, currentPage: 1 });
    } catch (error) {
      window.alert(error instanceof Error ? error.message : "تعذر إنشاء السبورة على هذا الجهاز.");
      return;
    }
    router.push(`/notebooks?notebook=${encodeURIComponent(id)}`);
  }
  function createNotebook(item: typeof covers[number]) {
    setPickerOpen(false);
    router.push(`/notebooks?new=${item.template}&title=${encodeURIComponent(item.name === "فارغ" ? "دفتر جديد" : `دفتر ${item.name}`)}&subject=${encodeURIComponent(item.name)}${activeFolderId ? `&folderId=${encodeURIComponent(activeFolderId)}` : ""}`);
  }
  return (
    <main className="rander-home" dir="rtl">
      <aside className="rander-side">
        <div className="rander-side-top"><Link href="/dashboard" className="rander-brand"><span className="rander-brand-mark"><Icon name="brand" size={25}/></span><span><strong>راندَر</strong><small>مساحة التعلّم</small></span></Link><button className="rander-icon-button" aria-label="الإعدادات"><Icon name="more" size={19}/></button></div>
        <label className="rander-search"><Icon name="search" size={17}/><input value={query} onChange={(e)=>setQuery(e.target.value)} placeholder="بحث في المكتبة" aria-label="بحث في المكتبة"/></label>
        <nav className="rander-nav" aria-label="القائمة الرئيسية">{nav.map((item)=><Link key={item.href} href={item.href} className={item.href==="/dashboard"?"active":""}><Icon name={item.icon} size={19}/><span>{item.label}</span></Link>)}</nav>
        <div className="rander-folder-heading"><button onClick={()=>setFolderOpen(v=>!v)} aria-expanded={folderOpen}><Icon name="chevron-down" size={14}/> المجلدات</button><button className="rander-add-folder" onClick={createFolder} aria-label="إضافة مجلد"><Icon name="plus" size={19}/></button></div>
        {folderOpen && <div className="rander-folders">{folders.map((folder)=><Link className="rander-folder" key={folder.id} href={`/dashboard?folder=${encodeURIComponent(folder.id)}`} onClick={()=>setActiveFolderId(folder.id)}><i style={{background:folder.color}}/><span>{folder.title}</span></Link>)}{folders.length===0&&<p>لا توجد مجلدات بعد. اضغط + لإضافة أول مجلد.</p>}</div>}

      </aside>
      <section className="rander-main">
        <header className="rander-topbar"><span>المكتبة <b>/</b> الرئيسية</span><div className="rander-topbar-tools"><time>{dateLabel.format(new Date())}</time><AccountControl /></div></header>
        <div className="rander-content">
          <div className="rander-actions"><button onClick={()=>setBoardsOpen(true)}><Icon name="book-open" size={20}/> سبورة</button><button onClick={()=>router.push("/reader")}><Icon name="sparkles" size={20}/> تسجيل</button><button onClick={()=>pickPdf(router.push)}><Icon name="upload" size={20}/> استيراد</button><button onClick={()=>router.push("/curriculum")}><Icon name="book-open" size={20}/> إضافة المنهج</button></div>
          <div className="rander-welcome"><span>{activeFolderId ? folders.find((f)=>f.id===activeFolderId)?.title ?? "المجلد" : "مساحة التعلّم الخاصة بك"}</span><h1>{dateLabel.format(new Date())}</h1><p>كل ما تحتاجه لتبدأ جلسة دراسة مركّزة.</p><button className="rander-new-button" onClick={()=>setPickerOpen(true)}><Icon name="plus" size={18}/> جديد</button></div>
          <section className="rander-resume"><div className="rander-section-title"><h2>أكمل من حيث توقفت</h2>{last&&<Link href={`/notebooks?notebook=${encodeURIComponent(last.id)}`}>فتح الدفاتر <Icon name="arrow-up-right" size={15}/></Link>}</div>
            {last?<Link href={`/notebooks?notebook=${encodeURIComponent(last.id)}`} className="rander-last-card"><span className="rander-last-cover"><Icon name="book-open" size={27}/><Thumb id={editorId(last.id)} /></span><span className="rander-last-copy"><small>آخر ما فتحته</small><strong>{last.subject} · {last.title}</strong><span>{last.meta}</span></span><span className="rander-last-page">الصفحة {workspace?.currentPage ?? 1}</span><Icon name="arrow-left" size={19}/></Link>:<div className="rander-empty"><strong>مساحة دراستك جاهزة</strong><p>أنشئ دفتراً جديداً لتبدأ.</p><button onClick={()=>setPickerOpen(true)}>إنشاء أول دفتر</button></div>}
          </section>
          <section className="rander-recent"><div className="rander-section-title"><h2>آخر ما فتحته</h2><Link href="/library">عرض الكل <Icon name="arrow-left" size={15}/></Link></div>
            {recentItems.length > 0 ? <div className="rander-recent-list">{recentItems.map((item, index) => <Link key={`${item.type}-${item.id}`} href={item.href}><span className={`rander-recent-icon tone-${index % 4}`}><Icon name={item.type === "pdf" ? "file" : "file-text"} size={18} /><Thumb id={item.type === "pdf" ? `pdf-${item.id}` : editorId(item.id)} pdfId={item.type === "pdf" ? item.id : undefined} /></span><span><strong>{item.title}</strong><small>{item.detail}</small></span><Icon name="chevron-left" size={16} /></Link>)}</div> : <p className="rander-no-results">ستظهر دفاترك وملفات PDF هنا بعد فتحها أو إضافتها.</p>}
          </section>
          <section className="rander-progress-section" aria-label="تقدّمك الدراسي">
            <LearningProgressPanel />
          </section>
          <form className="rander-ask" onSubmit={(e)=>{e.preventDefault();router.push("/curriculum");}}><input placeholder="اسألني: ماذا أراجع اليوم؟" aria-label="اسألني"/><button aria-label="إرسال"><Icon name="arrow-up" size={18}/></button></form>
        </div>
      </section>
      {boardsOpen && <BoardPicker onPick={createBoard} onClose={() => setBoardsOpen(false)} />}
      {pickerOpen&&<div className="rander-picker-backdrop" onMouseDown={(e)=>{if(e.target===e.currentTarget)setPickerOpen(false);}}><section className="rander-picker" role="dialog" aria-modal="true" aria-labelledby="rander-picker-title"><header><div><small>أنشئ مساحة جديدة</small><h2 id="rander-picker-title">دفتر جديد</h2></div><button onClick={()=>setPickerOpen(false)} aria-label="إغلاق"><Icon name="x" size={20}/></button></header><div className="rander-cover-grid">{covers.map((item)=><button key={item.id} onClick={()=>createNotebook(item)}><svg viewBox="0 0 100 132" aria-hidden="true"><rect x="1" y="1" width="98" height="130" rx="10" fill={item.color}/><rect x="1" y="1" width="12" height="130" rx="5" fill="#000" opacity=".2"/><circle cx="55" cy="52" r="29" fill="#fff" opacity=".12"/><ellipse cx="55" cy="52" rx="39" ry="14" fill="none" stroke="#fff" opacity=".5" transform="rotate(-18 55 52)"/><text x="55" y="65" textAnchor="middle" fontSize={item.glyph.length>1?23:34} fill="#fff" fontWeight="600">{item.glyph}</text><rect x="25" y="99" width="61" height="7" rx="3" fill="#fff" opacity=".85"/><rect x="38" y="112" width="35" height="5" rx="2" fill="#fff" opacity=".55"/></svg><strong>{item.name}</strong></button>)}</div><button className="rander-pdf-button" onClick={()=>{setPickerOpen(false);pickPdf(router.push, activeFolderId);}}><Icon name="upload" size={20}/> رفع ملف PDF من جهازك</button></section></div>}
      </main>
  );
}
