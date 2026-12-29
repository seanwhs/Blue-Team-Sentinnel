import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw, MonitorOff } from 'lucide-react';
import { Button } from './ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';

interface Props {
  children: ReactNode;
  /** Renders a friendly non-crashing fallback for 3D/WebGL failures. */
  variant?: 'generic' | 'web3d';
}

interface State {
  error: Error | null;
  resetKey: number;
}

/**
 * Error boundary with explicit recovery UI — never an infinite spinner.
 * The web3d variant explains the fallback and offers a "try again" reset
 * plus a static alternative path (quiz / reader).
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null, resetKey: 0 };

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('[Blue Team Sentinel] boundary caught:', error.message, info.componentStack);
  }

  private reset = () => {
    this.setState((s) => ({ error: null, resetKey: s.resetKey + 1 }));
  };

  render() {
    const { error } = this.state;
    if (!error) return <div key={this.state.resetKey}>{this.props.children}</div>;

    if (this.props.variant === 'web3d') {
      return (
        <Card className="mx-auto my-10 max-w-xl border-amber-700/50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-amber-300">
              <MonitorOff className="h-5 w-5" aria-hidden /> 3D view unavailable — static fallback active
            </CardTitle>
            <CardDescription>
              WebGL could not start in this browser or context (hardware acceleration disabled, context lost, or driver
              blocked). Nothing crashed: here is what the 3D scene teaches, in plain text.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-muted-foreground">
            <p>
              The interactive scene visualizes the SOC operations loop and the Packet Defense game (ports, protocols, and
              quarantine decisions). The same learning goals are covered in Module 0 of the book and the Mastery quiz.
            </p>
            <div className="flex gap-2">
              <Button variant="secondary" onClick={this.reset}>
                <RotateCcw className="h-4 w-4" aria-hidden /> Retry 3D
              </Button>
            </div>
            <p className="text-xs">Technical detail: {error.message}</p>
          </CardContent>
        </Card>
      );
    }

    return (
      <Card className="mx-auto my-10 max-w-xl border-destructive/50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-red-300">
            <AlertTriangle className="h-5 w-5" aria-hidden /> Something broke — recoverable
          </CardTitle>
          <CardDescription>The section below failed to render. Your progress is safe (stored locally).</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <Button variant="secondary" onClick={this.reset}>
            <RotateCcw className="h-4 w-4" aria-hidden /> Try again
          </Button>
          <p className="text-xs text-muted-foreground">Technical detail: {error.message}</p>
        </CardContent>
      </Card>
    );
  }
}
