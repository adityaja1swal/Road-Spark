import { motion } from 'framer-motion';
import { ReactNode } from 'react';

interface SimulationSectionProps {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  physics: string[];
  icon: ReactNode;
  iconColor: string;
  children: ReactNode;
  reversed?: boolean;
}

export default function SimulationSection({
  id,
  title,
  subtitle,
  description,
  physics,
  icon,
  iconColor,
  children,
  reversed = false,
}: SimulationSectionProps) {
  return (
    <section id={id} className="py-24 relative" data-testid={`section-${id}`}>
      <div className="flex flex-col gap-16">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8 }}
          className="max-w-4xl mx-auto px-6 text-center"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full glass mb-6">
            <span className={iconColor}>{icon}</span>
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
              {subtitle}
            </span>
          </div>

          <h2 className="font-display text-4xl md:text-5xl font-bold mb-6 tracking-tight">
            {title}
          </h2>

          <p className="text-lg text-muted-foreground mb-10 leading-relaxed max-w-2xl mx-auto">
            {description}
          </p>

          <div className="grid sm:grid-cols-2 gap-4 text-left bg-muted/20 p-6 rounded-2xl border border-white/5">
            {physics.map((principle, i) => (
              <div key={i} className="flex items-start gap-3">
                <div className={`w-1.5 h-1.5 rounded-full mt-2 ${iconColor.replace('text-', 'bg-')}`} />
                <span className="text-sm text-foreground/80">{principle}</span>
              </div>
            ))}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="w-full px-4 md:px-8"
        >
          {children}
        </motion.div>
      </div>
    </section>
  );
}
