import { lazy, Suspense } from 'react';
import { Card } from '@/components/ui/card';
import { useIntersectionObserver } from '@/hooks/useIntersectionObserver';

interface LazySimulationProps {
    children: React.ReactNode;
    minHeight?: string;
}

export default function LazySimulation({ children, minHeight = '600px' }: LazySimulationProps) {
    const [ref, isVisible] = useIntersectionObserver({
        threshold: 0.1,
        rootMargin: '200px' // Start loading before it's fully visible
    });

    return (
        <div ref={ref} style={{ minHeight }}>
            {isVisible ? (
                <Suspense
                    fallback={
                        <Card className="w-full bg-card/50 backdrop-blur border-0 flex items-center justify-center" style={{ minHeight }}>
                            <div className="flex flex-col items-center gap-3">
                                <div className="w-12 h-12 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
                                <p className="text-sm text-muted-foreground">Loading simulation...</p>
                            </div>
                        </Card>
                    }
                >
                    {children}
                </Suspense>
            ) : (
                <Card className="w-full bg-card/30 backdrop-blur border-0" style={{ minHeight }} />
            )}
        </div>
    );
}
