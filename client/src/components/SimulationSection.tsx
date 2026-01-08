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
      <div className="max-w-7xl mx-auto px-6">
        <div className={`grid lg:grid-cols-2 gap-12 items-center ${reversed ? 'lg:flex-row-reverse' : ''}`}>
          <motion.div
            initial={{ opacity: 0, x: reversed ? 30 : -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className={reversed ? 'lg:order-2' : ''}
          >
            <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full glass mb-6`}>
              <span className={iconColor}>{icon}</span>
              <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                {subtitle}
              </span>
            </div>

            <h2 className="font-display text-4xl md:text-5xl font-bold mb-6 tracking-tight">
              {title}
            </h2>

            <p className="text-lg text-muted-foreground mb-8 leading-relaxed">
              {description}
            </p>

            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-foreground uppercase tracking-wider">
                Physics Principles
              </h3>
              <ul className="space-y-3">
                {physics.map((principle, i) => (
                  <li key={i} className="flex items-start gap-3">
                    <div className={`w-1.5 h-1.5 rounded-full mt-2 ${iconColor.replace('text-', 'bg-')}`} />
                    <span className="text-sm text-muted-foreground">{principle}</span>
                  </li>
                ))}
              </ul>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: reversed ? -30 : 30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className={reversed ? 'lg:order-1' : ''}
          >
            {children}
          </motion.div>
        </div>
      </div>
    </section>
  );
}
