import { Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { Button } from '../components/ui/button';
import { buttonVariants } from '../components/ui/button';

export function NotFound() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center" data-testid="not-found">
      <ShieldAlert className="h-14 w-14 text-amber-400" aria-hidden />
      <h1 className="mt-6 text-4xl font-bold text-white">404 — route not found</h1>
      <p className="mt-3 text-muted-foreground">
        This URL doesn&apos;t exist in the Blue Team Sentinel portal. (On GitHub Pages, unknown paths are served the
        app shell and this page renders.)
      </p>
      <div className="mt-8 flex gap-3">
        <Link to="/" className={buttonVariants()}>Back to base</Link>
        <Link to="/reader" className={buttonVariants({ variant: 'secondary' })}>Open the reader</Link>
      </div>
      <p className="mt-6 text-xs text-muted-foreground">
        <Button variant="ghost" size="sm" tabIndex={-1} aria-hidden={true} onClick={(e) => e.preventDefault()} className="hidden">
          hidden
        </Button>
      </p>
    </div>
  );
}
