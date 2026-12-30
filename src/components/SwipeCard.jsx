import { motion, useMotionValue, useTransform } from 'framer-motion'
import PersonCard from './PersonCard.jsx'

const THRESHOLD = 120

export default function SwipeCard({ person, gym, index, onSwipe }) {
  const x = useMotionValue(0)
  const rotate = useTransform(x, [-250, 250], [-14, 14])
  const rollOpacity = useTransform(x, [30, THRESHOLD], [0, 1])
  const passOpacity = useTransform(x, [-THRESHOLD, -30], [1, 0])
  const isTop = index === 0

  return (
    <motion.div
      className={`absolute inset-0 select-none ${isTop ? 'cursor-grab touch-pan-y active:cursor-grabbing' : 'pointer-events-none'}`}
      style={{ x, rotate, zIndex: 10 - index }}
      drag={isTop ? 'x' : false}
      dragSnapToOrigin
      onDragEnd={(_, info) => {
        if (info.offset.x > THRESHOLD || info.velocity.x > 700) onSwipe(true)
        else if (info.offset.x < -THRESHOLD || info.velocity.x < -700) onSwipe(false)
      }}
      initial={{ scale: 0.9, y: 30, opacity: 0 }}
      animate={{ scale: 1 - index * 0.05, y: index * 14, opacity: 1 }}
      exit="exit"
      variants={{ exit: (dir) => ({ x: dir * 600, opacity: 0, transition: { duration: 0.3 } }) }}
      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
    >
      <PersonCard person={person} gym={gym} miles={person.miles} teammate={person.teammate} featured={person.featured} />
      <motion.span
        style={{ opacity: rollOpacity }}
        className="pointer-events-none absolute left-6 top-24 -rotate-12 rounded-xl border-4 border-blue-500 bg-black/60 px-4 py-1 font-display text-5xl tracking-widest text-blue-400 backdrop-blur"
      >
        ROLL
      </motion.span>
      <motion.span
        style={{ opacity: passOpacity }}
        className="pointer-events-none absolute right-6 top-24 rotate-12 rounded-xl border-4 border-slate-500 bg-black/60 px-4 py-1 font-display text-5xl tracking-widest text-slate-600 backdrop-blur"
      >
        PASS
      </motion.span>
    </motion.div>
  )
}
