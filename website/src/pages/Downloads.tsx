import { useEffect, useState } from 'react';
import { FileText, Presentation, GraduationCap, BookOpenCheck, PackageCheck } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';

interface FileSpec {
  file: string;
  title: string;
  desc: string;
  icon: 'book' | 'workbook' | 'slides' | 'trainer' | 'student';
}

/** Artifact registry — verified at build time by scripts/audit (missing files fail the audit). */
const FILES: FileSpec[] = [
  { file: 'main-book.pdf', title: 'Main Book (PDF)', desc: 'The full course — Modules 0-6, appendices, figures and cartoons.', icon: 'book' },
  { file: 'main-book.docx', title: 'Main Book (DOCX)', desc: 'Word-safe edition with running Draft Edition headers/footers.', icon: 'book' },
  { file: 'companion-workbook.pdf', title: 'Companion Workbook (PDF)', desc: 'Hands-on labs with rubrics and the complete worked answer key.', icon: 'workbook' },
  { file: 'companion-workbook.docx', title: 'Companion Workbook (DOCX)', desc: 'Word edition of every lab and answer key.', icon: 'workbook' },
  { file: 'slide-deck.pptx', title: 'Workshop slide deck (PPTX)', desc: '2-day workshop deck with speaker notes and lab cues.', icon: 'slides' },
  { file: 'slide-deck.pdf', title: 'Workshop slide deck (PDF)', desc: 'Print-friendly version of the deck.', icon: 'slides' },
  { file: 'trainer-guide.pdf', title: 'Trainer Guide (PDF)', desc: 'Timetable, facilitation cues, misconception remediation, troubleshooting matrix.', icon: 'trainer' },
  { file: 'trainer-guide.docx', title: 'Trainer Guide (DOCX)', desc: 'Word edition for facilitators.', icon: 'trainer' },
  { file: 'student-guide.pdf', title: 'Student Guide (PDF)', desc: 'Prep checklist, summaries, checkpoints, glossary, action plan.', icon: 'student' },
  { file: 'student-guide.docx', title: 'Student Guide (DOCX)', desc: 'Word edition for learners.', icon: 'student' }
];

const ICONS = { book: BookOpenCheck, workbook: BookOpenCheck, slides: Presentation, trainer: GraduationCap, student: GraduationCap } as const;

function contentUrl(file: string): string {
  return `${import.meta.env.BASE_URL}content/files/${file}`;
}

export function Downloads() {
  const [present, setPresent] = useState<Record<string, boolean>>({});

  useEffect(() => {
    // HEAD-check each artifact so missing files show as "pending build" instead of dead links.
    let cancelled = false;
    const run = async () => {
      for (const f of FILES) {
        try {
          const res = await fetch(contentUrl(f.file), { method: 'HEAD' });
          if (cancelled) return;
          setPresent((p) => ({ ...p, [f.file]: res.ok }));
        } catch {
          if (!cancelled) setPresent((p) => ({ ...p, [f.file]: false }));
        }
      }
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="text-3xl font-bold text-white">Downloads</h1>
      <p className="mt-2 text-muted-foreground">
        Every artifact ships inside the repository <code className="rounded bg-secondary px-1">books/</code> and{' '}
        <code className="rounded bg-secondary px-1">training/</code> folders, and is mirrored here for offline study.
        All licensed MIT (code) / CC BY-SA 4.0 (docs).
      </p>
      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        {FILES.map((f) => {
          const Icon = ICONS[f.icon];
          const ok = present[f.file];
          return (
            <Card key={f.file} className={ok ? '' : 'opacity-75'}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-white">
                  <Icon className="h-5 w-5 text-primary" aria-hidden /> {f.title}
                  {ok === undefined ? null : (
                    <Badge variant={ok ? 'success' : 'outline'} className="ml-auto">{ok ? 'available' : 'pending build'}</Badge>
                  )}
                </CardTitle>
                <CardDescription>{f.desc}</CardDescription>
              </CardHeader>
              <CardContent>
                {ok ? (
                  <a href={contentUrl(f.file)} download className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline">
                    <PackageCheck className="h-4 w-4" aria-hidden /> Download {f.file}
                  </a>
                ) : (
                  <span className="inline-flex items-center gap-2 text-sm text-muted-foreground">
                    <FileText className="h-4 w-4" aria-hidden /> {f.file}
                  </span>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
