import { Suspense, lazy } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Boxes, FlaskConical, Gamepad2, GraduationCap, ShieldCheck, Trophy, Upload } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { buttonVariants } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { Spinner } from '../components/Spinner';
import { DOCS, totalWords } from '../lib/docs';

// The 3D hero scene loads only when the home page mounts and renders inside
// an error boundary with a static fallback — never an infinite spinner.
const HeroScene = lazy(() => import('../components/HeroScene'));

const FEATURES = [
  {
    to: '/reader',
    icon: BookOpen,
    title: 'Online reader',
    desc: 'Main Book, Companion Workbook, tutorial series and training guides with search, filters, and rigor toggles.'
  },
  {
    to: '/live-demo',
    icon: FlaskConical,
    title: 'Embedded live app',
    desc: 'The sentinel-triage-kit sandbox runs real SOC triage — parse, detect, report — fully client-side.'
  },
  {
    to: '/game',
    icon: Gamepad2,
    title: 'Packet Defense 3D',
    desc: 'Defend the core server: quarantine malicious flows by port and protocol before they land.'
  },
  {
    to: '/uploads',
    icon: Upload,
    title: 'Dynamic library',
    desc: 'Drag in your own books, comics, slides or videos; stored locally in IndexedDB with manifest export.'
  },
  {
    to: '/mastery',
    icon: Trophy,
    title: 'Mastery tracker',
    desc: 'Visits, lab completions and scored quizzes persist locally; export/import your progress as JSON.'
  },
  {
    to: '/downloads',
    icon: Boxes,
    title: 'Full downloads',
    desc: 'Grab the DOCX/PDF books, slide deck, trainer and student guides — all FOSS-licensed.'
  }
];

export function Home() {
  const words = totalWords();
  return (
    <div>
      <section className="relative overflow-hidden border-b border-border">
        <div className="pointer-events-none absolute inset-0" aria-hidden>
          <ErrorBoundary variant="web3d">
            <Suspense fallback={null}>
              <HeroScene />
            </Suspense>
          </ErrorBoundary>
        </div>
        <div className="relative mx-auto max-w-7xl px-4 py-20 sm:py-28">
          <Badge variant="warning" className="mb-4">Draft Edition — complete content, actively refined</Badge>
          <h1 className="max-w-3xl text-4xl font-bold tracking-tight text-white sm:text-5xl">
            Blue Team Sentinel
            <span className="mt-2 block text-xl font-medium text-muted-foreground sm:text-2xl">
              SOC Operations &amp; AI-Augmented Defense — a hands-on, FOSS-only course
            </span>
          </h1>
          <p className="mt-5 max-w-2xl text-lg text-muted-foreground">
            Go from zero to junior SOC analyst competence: triage real-style alerts, dissect phishing, hunt in network
            telemetry, engineer detections, and put an AI advisor to work — the human still signs every verdict.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/reader" className={buttonVariants({ size: 'lg' })}>
              Start reading <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
            <Link to="/live-demo" className={buttonVariants({ variant: 'secondary', size: 'lg' })}>
              Try the live sandbox
            </Link>
          </div>
          <div className="mt-8 flex flex-wrap gap-6 text-sm text-muted-foreground">
            <span className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-emerald-400" aria-hidden /> {DOCS.length} documents · {words.toLocaleString()} words</span>
            <span className="flex items-center gap-2"><GraduationCap className="h-4 w-4 text-primary" aria-hidden /> 6-week self-paced · 2-day workshop ready</span>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16">
        <h2 className="text-2xl font-semibold text-white">The ecosystem</h2>
        <p className="mt-2 max-w-2xl text-muted-foreground">
          Everything is cross-linked: the books quote the app&apos;s API, the tutorials build it step by step, and the
          portal runs the result live.
        </p>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <Link key={f.to} to={f.to} className="group">
              <Card className="h-full transition-colors group-hover:border-primary/50">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <f.icon className="h-5 w-5 text-primary" aria-hidden /> {f.title}
                  </CardTitle>
                  <CardDescription>{f.desc}</CardDescription>
                </CardHeader>
                <CardContent>
                  <span className="text-sm text-primary">Open <ArrowRight className="inline h-3.5 w-3.5" aria-hidden /></span>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </section>

      <section className="border-t border-border bg-card/40">
        <div className="mx-auto max-w-7xl px-4 py-14">
          <div className="grid gap-8 md:grid-cols-2">
            <div>
              <h2 className="text-2xl font-semibold text-white">Built on the Four-Question Framework</h2>
              <p className="mt-3 text-muted-foreground">
                Every module answers <strong>What</strong>, <strong>Why</strong>, <strong>When</strong> and{' '}
                <strong>How</strong> — the same reasoning pattern SOC interviewers probe. Pitfall Trap labs rehearse the
                mistakes before they cost you a real shift.
              </p>
            </div>
            <div>
              <h2 className="text-2xl font-semibold text-white">Written by a practitioner-trainer</h2>
              <p className="mt-3 text-muted-foreground">
                Sean Wong is an Enterprise Architect, AI-Native Full-Stack Developer, and ACTA-certified Technical
                Trainer based in Singapore. He works at the intersection of agentic AI engineering and cybersecurity
                operations, designing secure, AI-augmented systems for high-stakes environments.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
