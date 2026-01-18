import { motion } from 'framer-motion';
import { Zap, Users, Lightbulb, Target, User, Mail, Linkedin, Github } from 'lucide-react';
import { Card } from '@/components/ui/card';

const teamMembers = [
  {
    name: 'Jatin Sharma',
    role: 'Project Lead',
    color: 'from-blue-500 to-cyan-400',
    shadowColor: 'hover:shadow-blue-500/20',
  },
  {
    name: 'Adityaa Jaiswal',
    role: 'Research Engineer',
    color: 'from-purple-500 to-violet-400',
    shadowColor: 'hover:shadow-purple-500/20',
  },
  {
    name: 'Dhruv Adhikari',
    role: 'Systems Architect',
    color: 'from-emerald-500 to-green-400',
    shadowColor: 'hover:shadow-emerald-500/20',
  },
  {
    name: 'Rahul Singh',
    role: 'Hardware Specialist',
    color: 'from-amber-500 to-orange-400',
    shadowColor: 'hover:shadow-amber-500/20',
  },
];

const teamValues = [
  {
    icon: <Lightbulb className="w-6 h-6" />,
    title: 'Innovation',
    description: 'Pushing the boundaries of sustainable energy harvesting technology.',
    color: 'text-yellow-400',
    bgColor: 'bg-yellow-400/10',
  },
  {
    icon: <Target className="w-6 h-6" />,
    title: 'Precision',
    description: 'Engineering solutions with scientific accuracy and reliability.',
    color: 'text-red-400',
    bgColor: 'bg-red-400/10',
  },
  {
    icon: <Users className="w-6 h-6" />,
    title: 'Collaboration',
    description: 'Combining diverse expertise to solve complex energy challenges.',
    color: 'text-blue-400',
    bgColor: 'bg-blue-400/10',
  },
  {
    icon: <Zap className="w-6 h-6" />,
    title: 'Impact',
    description: 'Creating real-world solutions for a sustainable future.',
    color: 'text-primary',
    bgColor: 'bg-primary/10',
  },
];

export default function TeamSection() {
  return (
    <section id="team" className="py-16 relative overflow-hidden" data-testid="section-team">
      {/* Animated background elements */}
      <div className="absolute inset-0 grid-bg opacity-30" />
      <div className="absolute top-1/4 -left-48 w-96 h-96 bg-primary/5 rounded-full blur-3xl" />
      <div className="absolute bottom-1/4 -right-48 w-96 h-96 bg-purple-500/5 rounded-full blur-3xl" />

      <div className="max-w-7xl mx-auto px-6 relative">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-12"
        >
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass mb-6">
            <Users className="w-4 h-4 text-primary" />
            <span className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Meet the Team</span>
          </div>

          <h2 className="font-display text-4xl md:text-6xl font-bold mb-6 tracking-tight">
            Team <span className="text-gradient">Nano Sparks</span>
          </h2>

          <p className="text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            A dedicated team of innovators committed to revolutionizing green energy
            harvesting through cutting-edge nanotechnology and sustainable engineering.
          </p>
        </motion.div>

        {/* Team Members Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {teamMembers.map((member, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1, duration: 0.6 }}
              data-testid={`card-member-${i}`}
            >
              <Card className={`p-8 bg-gradient-to-br from-background/50 to-muted/30 border-white/10 hover:border-primary/30 transition-all duration-500 hover:shadow-2xl ${member.shadowColor} group h-full`}>
                {/* Avatar with gradient background */}
                <div className="relative mb-6">
                  <div className={`w-20 h-20 rounded-2xl bg-gradient-to-br ${member.color} flex items-center justify-center mx-auto group-hover:scale-110 group-hover:rotate-6 transition-all duration-500 shadow-lg`}>
                    <User className="w-10 h-10 text-white" strokeWidth={2} />
                  </div>
                  {/* Glow effect */}
                  <div className={`absolute inset-0 w-20 h-20 rounded-2xl bg-gradient-to-br ${member.color} mx-auto blur-xl opacity-0 group-hover:opacity-50 transition-opacity duration-500`} />
                </div>

                {/* Name and Role */}
                <div className="text-center mb-4">
                  <h3 className="font-display text-xl font-bold mb-2">
                    {member.name}
                  </h3>
                  <p className="text-sm font-semibold text-primary/80 mb-3 uppercase tracking-wider">
                    {member.role}
                  </p>
                </div>

                {/* Social links placeholder */}
                <div className="flex items-center justify-center gap-3 pt-4 border-t border-white/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                  <div className="w-8 h-8 rounded-full bg-primary/10 hover:bg-primary/20 flex items-center justify-center cursor-pointer transition-colors">
                    <Mail className="w-4 h-4 text-primary" />
                  </div>
                  <div className="w-8 h-8 rounded-full bg-primary/10 hover:bg-primary/20 flex items-center justify-center cursor-pointer transition-colors">
                    <Linkedin className="w-4 h-4 text-primary" />
                  </div>
                  <div className="w-8 h-8 rounded-full bg-primary/10 hover:bg-primary/20 flex items-center justify-center cursor-pointer transition-colors">
                    <Github className="w-4 h-4 text-primary" />
                  </div>
                </div>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* Team Values */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mb-16 mt-16"
        >
          <h3 className="font-display text-3xl font-bold text-center mb-10">
            Our Core Values
          </h3>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {teamValues.map((value, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1, duration: 0.6 }}
                data-testid={`card-value-${i}`}
              >
                <Card className="p-6 bg-gradient-to-br from-background/50 to-muted/30 border-white/10 hover:border-primary/30 transition-all duration-300 group h-full">
                  <div className={`w-14 h-14 rounded-xl ${value.bgColor} flex items-center justify-center mb-5 group-hover:scale-110 transition-transform duration-300`}>
                    <span className={value.color}>{value.icon}</span>
                  </div>
                  <h4 className="font-display text-lg font-bold mb-3 group-hover:text-primary transition-colors">
                    {value.title}
                  </h4>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {value.description}
                  </p>
                </Card>
              </motion.div>
            ))}
          </div>
        </motion.div>

        {/* Mission Statement */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
        >
          <Card className="p-10 bg-gradient-to-br from-primary/10 via-purple-500/10 to-cyan-500/10 border-primary/20 relative overflow-hidden group">
            {/* Animated background */}
            <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />

            <div className="relative z-10 text-center">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/20 mb-6">
                <Zap className="w-8 h-8 text-primary" />
              </div>

              <h3 className="font-display text-3xl font-bold mb-6">
                Our Mission
              </h3>

              <p className="text-muted-foreground max-w-3xl mx-auto leading-relaxed text-base">
                To harness the untapped kinetic energy from everyday vehicular traffic, transforming
                roads into smart, sustainable power generators. Through our innovative combination
                of windmill dynamos, piezoelectric sensors, and triboelectric nanogenerators, we're
                paving the way for a cleaner, greener future where every vehicle contributes to
                renewable energy production.
              </p>

              {/* Stats */}
              <div className="grid grid-cols-3 gap-8 mt-10 pt-8 border-t border-white/10">
                <div>
                  <div className="font-display text-3xl font-bold text-primary mb-2">5+</div>
                  <div className="text-sm text-muted-foreground">Technologies</div>
                </div>
                <div>
                  <div className="font-display text-3xl font-bold text-primary mb-2">100%</div>
                  <div className="text-sm text-muted-foreground">Green Energy</div>
                </div>
                <div>
                  <div className="font-display text-3xl font-bold text-primary mb-2">∞</div>
                  <div className="text-sm text-muted-foreground">Possibilities</div>
                </div>
              </div>
            </div>
          </Card>
        </motion.div>

      </div>
    </section>
  );
}
