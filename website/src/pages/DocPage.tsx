import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { DocReader } from '../components/DocReader';
import { getDoc, KIND_LABEL } from '../lib/docs';
import { loadMastery, recordLab, recordVisit, summarize } from '../lib/mastery';
import { NotFound } from './NotFound';

export function DocPage() {
  const { docId } = useParams();
  const doc = useMemo(() => getDoc(docId), [docId]);
  const [visited, setVisited] = useState(false);

  if (!doc) return <NotFound />;

  const isLab = doc.kind === 'workbook' && /^lab/i.test(doc.id);

  const markVisited = () => {
    if (visited) return;
    recordVisit(loadMastery(), doc.id);
    setVisited(true);
  };

  const markLabDone = () => {
    recordLab(loadMastery(), doc.id);
    setVisited(true);
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 no-print">
        <Button variant="ghost" size="sm">
          <Link to="/reader" className="flex items-center gap-2">
            <ArrowLeft className="h-4 w-4" aria-hidden /> All documents
          </Link>
        </Button>
        <div className="flex items-center gap-2">
          <Badge variant="secondary">{KIND_LABEL[doc.kind]}</Badge>
          <Badge variant="outline">{doc.words.toLocaleString()} words</Badge>
          {visited && <Badge variant="success">visited ✓</Badge>}
        </div>
      </div>

      {isLab && (
        <div className="mb-6 rounded-lg border border-emerald-800/60 bg-emerald-950/20 px-4 py-3 text-sm no-print">
          <span className="font-medium text-emerald-300">Workbook lab:</span>{' '}
          <span className="text-muted-foreground">attempt the tasks before opening the answer key. When done:</span>{' '}
          <Button size="sm" variant="secondary" className="ml-2" onClick={markLabDone}>
            <CheckCircle2 className="h-4 w-4" aria-hidden /> Mark lab completed
          </Button>
        </div>
      )}

      <DocReader markdown={doc.content} onOpen={markVisited} />
    </div>
  );
}
