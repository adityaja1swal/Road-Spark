import { motion } from 'framer-motion';
import { Zap, Users, Lightbulb, Target, User } from 'lucide-react';

const teamMembers = [
  { name: 'Jatin Sharma', role: 'Project Lead', color: 'from-blue-500 to-cyan-400' },
  { name: 'Adityaa Jaiswal', role: 'Research Engineer', color: 'from-purple-500 to-violet-400' },
  { name: 'Dhruv Adhikari', role: 'Systems Architect', color: 'from-emerald-500 to-green-400' },
  { name: 'Rahul Singh', role: 'Hardware Specialist', color: 'from-amber-500 to-orange-400' },
];

const teamValues = [
  {
    icon: <Lightbulb className="w-6 h-6" />,
    title: 'Innovation',
    description: 'Pushing the boundaries of sustainable energy harvesting technology.',
  },
  {
    icon: <Target className="w-6 h-6" />,
    title: 'Precision',
    description: 'Engineering solutions with scientific accuracy and reliability.',
  },
  {
    icon: <Users className="w-6 h-6" />,
    title: 'Collaboration',
    description: 'Combining diverse expertise to solve complex energy challenges.',
  },
  {
    icon: <Zap className="w-6 h-6" />,
    title: 'Impact',
    description: 'Creating real-world solutions for a sustainable future.',
  },
];

export default function TeamSection() {
  return (
    <section id="team" className="py-24 relative" data-testid="section-team">
      <div className="absolute inset-0 grid-bg opacity-30" />
      
      <div className="max-w-7xl mx-auto px-6 relative">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass mb-6">
            <Users className="w-4 h-4 text-primary" />
            <span className="text-sm font-medium text-muted-foreground">Our Team</span>
          </div>

          <h2 className="font-display text-4xl md:text-6xl font-bold mb-6 tracking-tight">
            Team <span className="text-gradient">Nano Sparks</span>
          </h2>

          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            A dedicated team of innovators committed to revolutionizing green energy 
            harvesting through cutting-edge nanotechnology and sustainable engineering.
          </p>
        </motion.div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
          {teamMembers.map((member, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="p-6 rounded-2xl glass glow-box group hover:border-primary/30 transition-all duration-300 text-center"
              data-testid={`card-member-${i}`}
            >
              <div className={`w-16 h-16 rounded-full bg-gradient-to-br ${member.color} flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform`}>
                <User className="w-8 h-8 text-white" />
              </div>
              <h3 className="font-display text-lg font-semibold mb-1">{member.name}</h3>
              <p className="text-sm text-muted-foreground">{member.role}</p>
            </motion.div>
          ))}
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {teamValues.map((value, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="p-6 rounded-2xl glass glow-box group hover:border-primary/30 transition-all duration-300"
              data-testid={`card-value-${i}`}
            >
              <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-4 group-hover:bg-primary/20 transition-colors">
                <span className="text-primary">{value.icon}</span>
              </div>
              <h3 className="font-display text-lg font-semibold mb-2">{value.title}</h3>
              <p className="text-sm text-muted-foreground">{value.description}</p>
            </motion.div>
          ))}
        </div>

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mt-16 p-8 rounded-2xl glass glow-box text-center"
        >
          <h3 className="font-display text-2xl font-bold mb-4">Our Mission</h3>
          <p className="text-muted-foreground max-w-3xl mx-auto leading-relaxed">
            To harness the untapped kinetic energy from everyday vehicular traffic, transforming 
            roads into smart, sustainable power generators. Through our innovative combination 
            of windmill dynamos, piezoelectric sensors, and triboelectric nanogenerators, we're 
            paving the way for a cleaner, greener future where every vehicle contributes to 
            renewable energy production.
          </p>
        </motion.div>
      </div>
    </section>
  );
}
