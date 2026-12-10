import { motion } from 'framer-motion';
import { EASE, FilmScreen, FilmSubtitle, GuideCharacter, Locator, SourceTag } from '../FilmElements';

export function Scene6() {
  return (
    <motion.section
      className="film-scene"
      style={{ background: '#071e23' }}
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
        />
      </motion.div>
      <motion.div
        className="absolute inset-0 z-10 flex flex-col justify-center bg-[#071e23] px-[10%]"
        initial={{ opacity: 0, clipPath: 'inset(100% 0 0 0)' }}
        animate={{ opacity: [0, 1, 1, 0], clipPath: ['inset(100% 0 0 0)', 'inset(0 0 0 0)', 'inset(0 0 0 0)', 'inset(0 100% 0 0)'] }}
        transition={{ duration: 3.25, delay: 1.72, times: [0, .12, .78, 1], ease: EASE }}
      >
        <div className="film-kicker !text-[#8cff4f]">The evidence boundary</div>
        <h2 className="film-headline mt-[2vmin] max-w-[76%] text-[7.2vmin] text-[#e8f5df]">
          NOT A LIVE CITY<br /><span className="text-[#ffd058]">DEPLOYMENT.</span>
        </h2>
        <p className="film-disclosure mt-[2.2vmin] max-w-[73%]">
          Cameras · phone sensors · emergency dispatch · signal controllers<br />
          <strong className="font-medium text-[#8cff4f]">Not connected in this prototype.</strong>
        </p>
        <div className="mt-[2.8vmin] max-w-[74%] border-t border-[#8cff4f] pt-[1.2vmin] font-mono text-[1.45vmin] leading-[1.5] text-[#b7d6b4]">
          Pilot planning allowance: US$200–$500 / month, software & cloud only. Not a supplier quote.
        </div>
        <motion.div
          className="absolute right-[10%] top-[22%] h-[55%] w-[.42vmin] bg-[#8cff4f]"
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
      <GuideCharacter className="left-[1.2%] bottom-[15%]" />
      <SourceTag>SHARED APPLICATION RECORDS · DEMONSTRATION / SIMULATED</SourceTag>
      <FilmSubtitle>This is a demo, not a live deployment. Cameras, sensors, and emergency services are not connected.</FilmSubtitle>
    </motion.section>
  );
}
