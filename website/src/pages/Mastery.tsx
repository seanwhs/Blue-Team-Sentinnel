import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Download, RefreshCcw, RotateCcw, Upload, XCircle } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Progress } from '../components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { QUIZ_ITEMS, scoreQuiz, type QuizAnswer } from '../lib/quiz';
import { DOCS } from '../lib/docs';
import {
  emptyMastery, exportMastery, importMastery, loadMastery, recordQuiz, resetMastery,
  summarize, type MasteryState
} from '../lib/mastery';

const LAB_DOCS = DOCS.filter((d) => d.kind === 'workbook' && /^lab/i.test(d.id));

/** Module-level quizzes: one attempt persisted per module. */
function QuizCard({ moduleId, onScored }: { moduleId: number; onScored: (r: { quizId: string; score: number; total: number }) => void }) {
  const items = useMemo(() => QUIZ_ITEMS.filter((q) => q.moduleId === moduleId), [moduleId]);
  const [answers, setAnswers] = useState<QuizAnswer[]>([]);
  const [submitted, setSubmitted] = useState(false);

  const submit = () => {
    const graded = scoreQuiz(answers);
    setSubmitted(true);
    onScored({ quizId: `module-${moduleId}`, score: graded.score, total: graded.total });
  };

  if (items.length === 0) {
    return <p className="text-sm text-muted-foreground">No quiz items for this module yet.</p>;
  }

  return (
    <div className="space-y-5" data-testid={`quiz-module-${moduleId}`}>
      {items.map((item, i) => {
        const answer = answers.find((a) => a.itemId === item.id);
        return (
          <Card key={item.id}>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-start gap-3 text-sm font-medium leading-6">
                <span className="text-muted-foreground">{i + 1}.</span> {item.stem}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {item.options.map((opt, oi) => {
                const chosen = answer?.chosen === oi;
                const isAnswer = item.answer === oi;
                return (
                  <button
                    key={oi}
                    disabled={submitted}
                    onClick={() => setAnswers((prev) => [...prev.filter((a) => a.itemId !== item.id), { itemId: item.id, chosen: oi, correct: oi === item.answer }])}
                    className={`flex w-full items-center gap-3 rounded-lg border px-3 py-2 text-left text-sm transition-colors ${
                      submitted
                        ? isAnswer
                          ? 'border-emerald-600/60 bg-emerald-900/20 text-emerald-200'
                          : chosen
                            ? 'border-red-700/60 bg-red-950/30 text-red-300'
                            : 'border-border text-muted-foreground'
                        : chosen
                          ? 'border-primary bg-primary/10 text-foreground'
                          : 'border-border text-muted-foreground hover:border-primary/40 hover:text-foreground'
                    }`}
                  >
                    <span className="font-mono text-xs">{String.fromCharCode(65 + oi)}</span>
                    <span>{opt}</span>
                    {submitted && isAnswer && <CheckCircle2 className="ml-auto h-4 w-4 text-emerald-400" aria-hidden />}
                    {submitted && chosen && !isAnswer && <XCircle className="ml-auto h-4 w-4 text-red-400" aria-hidden />}
                  </button>
                );
              })}
              {submitted && (
                <div className="rounded-lg border border-border bg-secondary px-3 py-2 text-sm">
                  <strong className="text-foreground">{answer?.chosen === item.answer ? 'Correct.' : 'Not quite.'}</strong>{' '}
                  <span className="text-muted-foreground">{item.rationale}</span>
                </div>
              )}
            </CardContent>
          </Card>
        );
      })}
      {!submitted ? (
        <Button onClick={submit} disabled={answers.length !== items.length}>
          Submit {answers.length}/{items.length} answered
        </Button>
      ) : (
        <Button
          variant="secondary"
          onClick={() => {
            setAnswers([]);
            setSubmitted(false);
          }}
        >
          <RefreshCcw className="h-4 w-4" aria-hidden /> Retake
        </Button>
      )}
    </div>
  );
}

export function Mastery() {
  const [state, setState] = useState<MasteryState>(emptyMastery);
  const [importStatus, setImportStatus] = useState('');

  useEffect(() => {
    setState(loadMastery());
  }, []);

  const summary = useMemo(() => summarize(state, DOCS.length, LAB_DOCS.length), [state]);

  const onScored = (r: { quizId: string; score: number; total: number }) => {
    setState((s) => recordQuiz(s, { ...r, at: new Date().toISOString() }));
  };

  const doExport = () => {
    const blob = new Blob([exportMastery(state)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'blue-team-sentinel-mastery.json';
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const doImport = async (file: File) => {
    try {
      setState(importMastery(await file.text()));
      setImportStatus('Progress imported.');
    } catch (e) {
      setImportStatus(`Import failed: ${(e as Error).message}`);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="text-3xl font-bold text-white">Mastery tracker</h1>
      <p className="mt-2 text-muted-foreground">
        Progress persists in <code className="rounded bg-secondary px-1">localStorage</code> — visited documents,
        completed labs, and best quiz scores. Export a JSON snapshot any time; nothing is sent anywhere.
      </p>

      <div className="mt-6 grid gap-4 sm:grid-cols-4" data-testid="mastery-summary">
        {[
          ['Docs visited', `${summary.docsVisited}/${DOCS.length}`, (summary.docsVisited / Math.max(DOCS.length, 1)) * 100],
          ['Labs completed', `${summary.labsCompleted}/${LAB_DOCS.length}`, (summary.labsCompleted / Math.max(LAB_DOCS.length, 1)) * 100],
          ['Quizzes taken', String(summary.quizzesTaken), Math.min(summary.quizzesTaken * 10, 100)],
          ['Quiz accuracy', `${Math.round(summary.quizAccuracy * 100)}%`, summary.quizAccuracy * 100]
        ].map(([label, value, pct]) => (
          <Card key={String(label)}>
            <CardHeader className="pb-2">
              <CardDescription>{label}</CardDescription>
              <CardTitle className="text-2xl text-white">{value}</CardTitle>
            </CardHeader>
            <CardContent>
              <Progress value={Number(pct)} aria-label={`${label} progress`} />
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="mt-6 flex flex-wrap gap-2 no-print">
        <Button variant="secondary" size="sm" onClick={doExport}><Download className="h-4 w-4" aria-hidden /> Export progress</Button>
        <label>
          <input type="file" accept="application/json" hidden onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void doImport(f);
            e.target.value = '';
          }} />
          <span className="inline-flex h-8 cursor-pointer items-center gap-2 rounded-md border border-border px-3 text-xs font-medium hover:bg-secondary">
            <Upload className="h-4 w-4" aria-hidden /> Import progress
          </span>
        </label>
        <Button variant="outline" size="sm" onClick={() => { setState(resetMastery()); setImportStatus('Progress reset.'); }}>
          <RotateCcw className="h-4 w-4" aria-hidden /> Reset
        </Button>
        {importStatus && <span className="self-center text-sm text-muted-foreground">{importStatus}</span>}
      </div>

      <Tabs defaultValue="labs" className="mt-8">
        <TabsList aria-label="Mastery sections">
          <TabsTrigger value="labs">Labs</TabsTrigger>
          <TabsTrigger value="quiz">Assessment</TabsTrigger>
          <TabsTrigger value="data">Raw data</TabsTrigger>
        </TabsList>

        <TabsContent value="labs">
          <div className="grid gap-3 sm:grid-cols-2">
            {LAB_DOCS.map((d) => {
              const done = Boolean(state.labs[d.id]);
              return (
                <Card key={d.id}>
                  <CardHeader className="py-4">
                    <CardTitle className="flex items-center gap-2 text-sm">
                      {done ? <CheckCircle2 className="h-4 w-4 text-emerald-400" aria-hidden /> : <span className="h-4 w-4 rounded-full border border-border" aria-hidden />}
                      <a href={`/reader/${d.id}`} className="text-white hover:underline">{d.title}</a>
                      {done && <Badge variant="success" className="ml-auto">completed</Badge>}
                    </CardTitle>
                  </CardHeader>
                </Card>
              );
            })}
          </div>
        </TabsContent>

        <TabsContent value="quiz">
          <div className="mb-4 flex flex-wrap gap-2">
            {[0, 1, 2, 3, 4, 5, 6].map((m) => {
              const r = state.quizzes.find((q) => q.quizId === `module-${m}`);
              return (
                <Badge key={m} variant={r ? (r.score === r.total ? 'success' : 'warning') : 'outline'}>
                  M{m}{r ? `: ${r.score}/${r.total}` : ''}
                </Badge>
              );
            })}
          </div>
          <Tabs defaultValue="m0">
            <TabsList className="flex-wrap" aria-label="Module quizzes">
              {[0, 1, 2, 3, 4, 5, 6].map((m) => (
                <TabsTrigger key={m} value={`m${m}`}>M{m}</TabsTrigger>
              ))}
            </TabsList>
            {[0, 1, 2, 3, 4, 5, 6].map((m) => (
              <TabsContent key={m} value={`m${m}`}>
                <QuizCard moduleId={m} onScored={onScored} />
              </TabsContent>
            ))}
          </Tabs>
        </TabsContent>

        <TabsContent value="data">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">localStorage snapshot (bts.mastery.v1)</CardTitle>
            </CardHeader>
            <CardContent>
              <pre data-testid="mastery-json" className="max-h-80 overflow-auto rounded-lg bg-card p-3 text-xs leading-5">
                {JSON.stringify(state, null, 2)}
              </pre>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
