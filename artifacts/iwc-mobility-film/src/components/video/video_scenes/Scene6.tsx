import { motion } from 'framer-motion';
import { ArabicSubtitle, EASE, FilmScreen, Locator, SourceTag } from '../FilmElements';

export function Scene6() {
  return (
    <motion.section
      className="film-scene is-light"
      style={{ background: '#e9e8e2' }}
      initial={{ opacity: 0, clipPath: 'inset(0 0 0 100%)' }}
      animate={{ opacity: 1, clipPath: 'inset(0 0 0 0)' }}
      exit={{ opacity: 0, clipPath: 'inset(0 0 100% 0)' }}
      transition={{ duration: .48, ease: EASE }}
    >
      <motion.div
        className="absolute inset-0"
        initial={{ opacity: 0, scale: 1.06, x: 18 }}
        animate={{ opacity: [0, 1, 1, 0], scale: [1.06, 1, 1, .96], x: [18, 0, 0, -18] }}
        transition={{ duration: 2.05, times: [0, .24, .76, 1], ease: EASE }}
      >
        <FilmScreen
          image="dashboard"
          className="left-[8%] top-[10%] h-[73%] w-[84%]"
          style={{ border: '1px solid rgba(35,37,31,.25)', boxShadow: '0 2.4vmin 8vmin rgba(32,33,30,.22)' }}
        />
      </motion.div>
      <motion.div
        className="absolute inset-0 z-10 flex flex-col justify-center bg-[#e9e8e2] px-[10%]"
        initial={{ opacity: 0, clipPath: 'inset(100% 0 0 0)' }}
        animate={{ opacity: [0, 1, 1, 0], clipPath: ['inset(100% 0 0 0)', 'inset(0 0 0 0)', 'inset(0 0 0 0)', 'inset(0 100% 0 0)'] }}
        transition={{ duration: 3.25, delay: 1.72, times: [0, .12, .78, 1], ease: EASE }}
      >
        <div className="film-kicker !text-[#74766d]">The evidence boundary</div>
        <h2 className="film-headline mt-[2vmin] max-w-[76%] text-[8vmin] text-[#282a24]">
          NOT A LIVE CITY<br /><span className="text-[#e86a4f]">DEPLOYMENT.</span>
        </h2>
        <p className="film-disclosure mt-[2.2vmin] max-w-[73%]">
          Cameras · phone sensors · emergency dispatch · signal controllers<br />
          <strong className="font-medium text-[#242722]">Not connected in this prototype.</strong>
        </p>
        <div className="mt-[2.8vmin] max-w-[74%] border-t border-[#bdbdb4] pt-[1.2vmin] font-mono text-[1.35vmin] leading-[1.5] text-[#666960]">
          Pilot planning allowance: US$200–$500 / month, software & cloud only. Not a supplier quote.
        </div>
        <motion.div
          className="absolute right-[10%] top-[22%] h-[55%] w-[.25vmin] bg-[#e86a4f]"
          initial={{ scaleY: 0 }}
          animate={{ scaleY: [0, 1, 1, 0] }}
          transition={{ duration: 3.05, delay: 1.85, times: [0, .2, .8, 1], ease: 'easeInOut' }}
        />
      </motion.div>
      <motion.div
        className="absolute right-[12%] top-[46%] z-20"
        initial={{ scale: .25, opacity: 0 }}
        animate={{ scale: [.25, 1, 1], opacity: [0, 1, 1] }}
        transition={{ duration: 5.1, times: [0, .12, 1], ease: EASE }}
      >
        <Locator />
      </motion.div>
      <SourceTag>SHARED APPLICATION RECORDS · DEMONSTRATION / SIMULATED</SourceTag>
      <ArabicSubtitle>ده نموذج تجريبي، مش تشغيل حي. الكاميرات والحساسات والطوارئ مش متصلة.</ArabicSubtitle>
    </motion.section>
  );
}
