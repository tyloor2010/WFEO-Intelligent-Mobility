import { motion } from 'framer-motion';
import { ArabicSubtitle, EASE, Locator, SourceTag } from '../FilmElements';

const domains = ['JOURNEYS', 'TRAFFIC', 'INCIDENTS', 'DRIVER SAFETY', 'ROAD CONDITIONS', 'FLEET'];

export function Scene7() {
  return (
    <motion.section
      className="film-scene is-light"
      style={{ background: '#e9e8e2' }}
      initial={{ opacity: 0, clipPath: 'circle(4% at 50% 50%)' }}
      animate={{ opacity: 1, clipPath: 'circle(145% at 50% 50%)' }}
      exit={{ opacity: 0, scale: 1.04 }}
      transition={{ duration: .55, ease: EASE }}
    >
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_48%,rgba(255,255,255,.68),transparent_62%)]" />
      {domains.map((domain, index) => (
        <motion.div
          key={domain}
          className="film-tag absolute z-10"
          style={{
            left: `${12 + (index % 3) * 32}%`,
            top: `${21 + Math.floor(index / 3) * 17}%`,
            background: 'rgba(233,232,226,.92)',
            color: '#3b3d36',
          }}
          initial={{ opacity: 0, y: -18, scale: .88 }}
          animate={{ opacity: [0, 1, 1, 0], y: [-18, 0, 0, 42], scale: [.88, 1, 1, .88] }}
          transition={{ duration: 1.55, delay: index * .13, times: [0, .2, .64, 1], ease: EASE }}
        >
          {domain}
        </motion.div>
      ))}
      <motion.div
        className="absolute left-0 right-0 top-[47%] z-10 text-center font-display text-[4.3vmin] font-medium tracking-[-.04em] text-[#44463f]"
        initial={{ opacity: 0, scale: .82 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: .78, duration: .48, ease: EASE }}
      >
        ONE SHARED VIEW.
      </motion.div>
      <motion.div
        className="absolute left-0 right-0 top-[55%] z-10 text-center"
        initial={{ opacity: 0, scale: .85, y: 14 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ delay: 1.52, duration: .5, ease: EASE }}
      >
        <div className="film-endmark">IWC</div>
        <div className="mt-[1.5vmin] font-mono text-[1.8vmin] tracking-[.15em] text-[#55574f]">MOHAMED · PROJECT PRESENTATION</div>
        <div className="mt-[1vmin] font-mono text-[1.25vmin] tracking-[.15em] text-[#82837c]">WFEO INTELLIGENT MOBILITY</div>
      </motion.div>
      <motion.div
        className="absolute right-[12%] top-[46%] z-20"
        initial={{ scale: .25, opacity: 0 }}
        animate={{ scale: [.25, 1, 1, 2.7], opacity: [0, 1, 1, 0] }}
        transition={{ duration: 4.8, times: [0, .08, .84, 1], ease: EASE }}
      >
        <Locator />
      </motion.div>
      <motion.div className="film-line left-[48%] top-[77%] z-10 w-[34%]" initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: 3.45, duration: .5, ease: 'easeInOut' }} />
      <SourceTag>IWC / MOHAMED</SourceTag>
      <ArabicSubtitle>دي رؤية فريق IWC. أنا محمد، شكرًا لمشاهدتكم.</ArabicSubtitle>
    </motion.section>
  );
}
