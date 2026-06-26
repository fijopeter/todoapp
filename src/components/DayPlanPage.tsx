import { useEffect, useRef, useState } from 'react'
import { BookOpen, Zap, Coffee, Navigation, Briefcase, Video, Monitor, Moon } from 'lucide-react'

const LEARNING_TOPIC: Record<number, string> = {
  0: 'Rest / Review', 1: 'PSC', 2: 'Trading', 3: 'Dropshipping',
  4: 'IT Learning',   5: 'Gaming Content', 6: 'Deep Dive',
}

const BLOCKS = [
  { id: 'learn',     startH: 5,  startM: 0,  endH: 6,  endM: 30, icon: <BookOpen size={14} />, label: (t: string) => `Learn: ${t}` },
  { id: 'gym',       startH: 6,  startM: 30, endH: 7,  endM: 30, icon: <Zap size={14} />,      label: () => 'Gym' },
  { id: 'breakfast', startH: 8,  startM: 0,  endH: 8,  endM: 30, icon: <Coffee size={14} />,   label: () => 'Breakfast' },
  { id: 'travel',    startH: 8,  startM: 30, endH: 9,  endM: 0,  icon: <Navigation size={14}/>,label: () => 'Travel to Office' },
  { id: 'office',    startH: 9,  startM: 0,  endH: 16, endM: 30, icon: <Briefcase size={14}/>, label: () => 'Office' },
  { id: 'upload',    startH: 16, startM: 30, endH: 18, endM: 0,  icon: <Video size={14} />,    label: () => 'Edit & Upload' },
  { id: 'wfh',       startH: 18, startM: 0,  endH: 20, endM: 30, icon: <Monitor size={14} />,  label: () => 'Work From Home' },
  { id: 'winddown',  startH: 20, startM: 30, endH: 22, endM: 0,  icon: <Moon size={14} />,     label: () => 'Wind Down' },
]

function toMins(h: number, m: number) { return h * 60 + m }
function fmt(h: number, m: number) {
  const p = h >= 12 ? 'PM' : 'AM'
  const hr = h > 12 ? h - 12 : h === 0 ? 12 : h
  return `${hr}:${String(m).padStart(2, '0')} ${p}`
}

// Cascade timing
const FILL_MS  = 950   // time for one tank to fill
const PIPE_MS  = 450   // time water travels through pipe to next tank

export default function DayPlanPage() {
  const [now, setNow]       = useState(new Date())
  const [fillStep, setFillStep] = useState(-1)
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])

  const cm = now.getHours() * 60 + now.getMinutes()
  const topic = LEARNING_TOPIC[now.getDay()]
  const isSleeping = cm < toMins(5, 0) || cm >= toMins(22, 0)
  const currentIndex = BLOCKS.findIndex(b => cm >= toMins(b.startH, b.startM) && cm < toMins(b.endH, b.endM))

  useEffect(() => {
    timers.current.forEach(clearTimeout)
    timers.current = []
    setFillStep(-1)

    const limit = currentIndex >= 0 ? currentIndex : cm >= toMins(22, 0) ? BLOCKS.length - 1 : -1
    let t = 250
    for (let i = 0; i <= limit; i++) {
      const s = i
      timers.current.push(setTimeout(() => setFillStep(s), t))
      t += FILL_MS + PIPE_MS
    }

    const tick = setInterval(() => setNow(new Date()), 30_000)
    return () => { timers.current.forEach(clearTimeout); clearInterval(tick) }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const dh = now.getHours() > 12 ? now.getHours() - 12 : now.getHours() === 0 ? 12 : now.getHours()
  const timeStr = `${dh}:${String(now.getMinutes()).padStart(2,'0')} ${now.getHours() >= 12 ? 'PM' : 'AM'}`

  return (
    <>
      <style>{`
        /* Water wave: two counter-rotating blobs at the surface */
        @keyframes blob-cw  { to { transform: rotate(360deg);  } }
        @keyframes blob-ccw { to { transform: rotate(-360deg); } }
        .bcw  { animation: blob-cw  4.5s linear infinite; transform-origin: center; }
        .bccw { animation: blob-ccw 6.5s linear infinite; transform-origin: center; }

        /* Bubbles rising through water */
        @keyframes rise {
          0%   { transform: translateY(0);     opacity: 0.7; }
          100% { transform: translateY(-80px); opacity: 0;   }
        }
        .b1 { animation: rise 2s ease-in infinite 0s; }
        .b2 { animation: rise 2s ease-in infinite 0.65s; }
        .b3 { animation: rise 2s ease-in infinite 1.3s; }

        /* Water dripping through copper pipe */
        @keyframes drip {
          0%   { transform: translateY(-100%); opacity:0;   }
          15%  { opacity: 0.9; }
          100% { transform: translateY(220%);  opacity:0.1; }
        }
        .dp1 { animation: drip 0.7s ease-in infinite 0s;    }
        .dp2 { animation: drip 0.7s ease-in infinite 0.23s; }
        .dp3 { animation: drip 0.7s ease-in infinite 0.46s; }

        /* Subtle glimmer on settled water */
        @keyframes glimmer {
          0%,100%{ opacity:0.85; } 50%{ opacity:1; }
        }
        .glimmer { animation: glimmer 3.5s ease-in-out infinite; }
      `}</style>

      <div className="flex-1 overflow-y-auto">

        {/* Clock */}
        <div className="px-4 pt-6 pb-4 text-center">
          <p className="text-5xl font-bold text-white tracking-tight tabular-nums">{timeStr}</p>
          <p className="text-gray-500 text-sm mt-1">
            {now.toLocaleDateString('en-IN', { weekday:'long', month:'long', day:'numeric' })}
          </p>
          {isSleeping && (
            <div className="mt-3 inline-flex items-center gap-2 bg-blue-950/60 text-blue-300 px-4 py-2 rounded-full text-sm">
              <Moon size={13} /> Sleep time — wake up at 5:00 AM
            </div>
          )}
        </div>

        <div className="px-4 pb-28">
          {BLOCKS.map((block, i) => {
            const startMins = toMins(block.startH, block.startM)
            const endMins   = toMins(block.endH,   block.endM)
            const isPast    = cm >= endMins
            const isCurrent = i === currentIndex
            const isLast    = i === BLOCKS.length - 1

            const progress = isCurrent
              ? Math.max(4, Math.round(((cm - startMins) / (endMins - startMins)) * 100))
              : 0

            const targetFill  = isPast ? 100 : isCurrent ? progress : 0
            const animActive  = fillStep === i       // currently filling this tank
            const animDone    = fillStep > i         // animation passed this tank
            const displayFill = (animActive || animDone) ? targetFill : 0

            // Pipe between this block and the next
            const pipeActive = !isLast && fillStep === i + 1  // water in transit
            const pipeFull   = !isLast && fillStep >  i + 1   // already passed through

            const label = block.label(topic)

            return (
              <div key={block.id}>

                {/* ── TANK ── */}
                <div style={{
                  position: 'relative',
                  overflow: 'hidden',
                  borderRadius: 12,
                  minHeight: 64,
                  // Glass look: dark interior, subtle blue-tinted border
                  background: 'rgba(4, 8, 20, 0.96)',
                  border: '1.5px solid rgba(147,197,253,0.18)',
                  boxShadow: animActive
                    ? '0 0 0 1.5px rgba(59,130,246,0.4), inset 0 0 20px rgba(59,130,246,0.05)'
                    : 'none',
                  transition: 'box-shadow 0.4s ease',
                }}>
                  {/* Glass left-edge highlight */}
                  <div style={{
                    position:'absolute', top:0, left:0, bottom:0, width:2, zIndex:5,
                    background:'linear-gradient(to bottom, rgba(255,255,255,0.08), rgba(255,255,255,0.03), transparent)',
                    borderRadius:'12px 0 0 12px',
                    pointerEvents:'none',
                  }} />
                  {/* Glass top-edge highlight */}
                  <div style={{
                    position:'absolute', top:0, left:0, right:0, height:1.5, zIndex:5,
                    background:'rgba(255,255,255,0.07)', pointerEvents:'none',
                  }} />

                  {/* ── Water fill ── rises from bottom */}
                  <div style={{
                    position:'absolute', bottom:0, left:0, right:0,
                    height: `${displayFill}%`,
                    transition: `height ${FILL_MS}ms cubic-bezier(0.3,0,0.4,1)`,
                    overflow:'hidden',
                  }}>
                    {/* Wave surface blobs (only while actively filling) */}
                    {animActive && (
                      <>
                        <div className="bcw" style={{
                          position:'absolute', top:-22, left:'-50%',
                          width:'200%', height:44, borderRadius:'45%',
                          background:'rgba(59,130,246,0.65)',
                        }} />
                        <div className="bccw" style={{
                          position:'absolute', top:-16, left:'-55%',
                          width:'210%', height:32, borderRadius:'42%',
                          background:'rgba(96,165,250,0.45)',
                        }} />
                      </>
                    )}

                    {/* Water body */}
                    <div className={!animActive && displayFill > 0 ? 'glimmer' : ''} style={{
                      position:'absolute',
                      top: animActive ? 20 : 0,
                      left:0, right:0, bottom:0,
                      background: isPast
                        ? 'linear-gradient(to top, rgba(29,78,216,0.75) 0%, rgba(59,130,246,0.55) 100%)'
                        : 'linear-gradient(to top, rgba(37,99,235,0.8) 0%, rgba(96,165,250,0.6) 100%)',
                      transition:'top 0.3s ease',
                    }} />

                    {/* Rising bubbles while filling */}
                    {animActive && (
                      <>
                        <div className="b1" style={{ position:'absolute', bottom:'15%', left:'22%', width:5, height:5, borderRadius:'50%', background:'rgba(186,230,253,0.75)' }} />
                        <div className="b2" style={{ position:'absolute', bottom:'8%',  left:'58%', width:4, height:4, borderRadius:'50%', background:'rgba(147,197,253,0.7)' }} />
                        <div className="b3" style={{ position:'absolute', bottom:'25%', left:'40%', width:6, height:6, borderRadius:'50%', background:'rgba(186,230,253,0.6)' }} />
                      </>
                    )}
                  </div>

                  {/* Content */}
                  <div style={{ position:'relative', zIndex:10, padding:'10px 12px 10px' }}>
                    <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                      <span style={{ color: animActive ? '#93c5fd' : displayFill > 0 ? '#60a5fa' : '#4b5563' }}>
                        {block.icon}
                      </span>
                      <span style={{
                        fontSize:13, fontWeight:600,
                        color: animActive ? '#fff' : displayFill > 0 ? '#e2e8f0' : '#9ca3af',
                      }}>
                        {label}
                      </span>
                      <span style={{ marginLeft:'auto', fontSize:11, color:'#6b7280', whiteSpace:'nowrap' }}>
                        {fmt(block.startH, block.startM)} – {fmt(block.endH, block.endM)}
                      </span>
                    </div>
                    {isCurrent && displayFill > 0 && (
                      <p style={{ fontSize:11, color:'rgba(147,197,253,0.75)', marginTop:3 }}>
                        {progress}% through
                        {animActive && <span className="ml-2 inline-block w-1.5 h-1.5 bg-blue-400 rounded-full animate-pulse align-middle" />}
                      </p>
                    )}
                    {isPast && displayFill === 100 && (
                      <p style={{ fontSize:11, color:'rgba(96,165,250,0.6)', marginTop:2 }}>Done ✓</p>
                    )}
                  </div>
                </div>

                {/* ── COPPER PIPE connecting this tank to the next ── */}
                {!isLast && (
                  <div style={{ display:'flex', justifyContent:'center', position:'relative', height:36 }}>
                    {/* Pipe body */}
                    <div style={{
                      width: 14,
                      height: '100%',
                      borderRadius: 3,
                      position:'relative',
                      overflow:'hidden',
                      // Copper metallic gradient
                      background:'linear-gradient(to right, #78350f 0%, #d97706 30%, #fbbf24 50%, #d97706 70%, #78350f 100%)',
                      border:'1px solid #451a03',
                      boxShadow:'inset 0 1px rgba(251,191,36,0.4), inset 0 -1px rgba(0,0,0,0.4)',
                    }}>
                      {/* Water dripping through pipe (active) */}
                      {pipeActive && (
                        <>
                          <div className="dp1" style={{ position:'absolute', top:0, left:'15%', width:'30%', height:'35%', borderRadius:'0 0 4px 4px', background:'rgba(59,130,246,0.95)' }} />
                          <div className="dp2" style={{ position:'absolute', top:0, left:'50%', width:'30%', height:'35%', borderRadius:'0 0 4px 4px', background:'rgba(96,165,250,0.9)' }} />
                          <div className="dp3" style={{ position:'absolute', top:0, left:'30%', width:'25%', height:'28%', borderRadius:'0 0 3px 3px', background:'rgba(147,197,253,0.8)' }} />
                        </>
                      )}
                      {/* Water filling static (passed through) */}
                      {pipeFull && (
                        <div className="glimmer" style={{
                          position:'absolute', inset:0,
                          background:'linear-gradient(to bottom, rgba(37,99,235,0.85), rgba(59,130,246,0.7))',
                        }} />
                      )}
                    </div>

                    {/* Pipe joint fittings (copper rings top & bottom) */}
                    <div style={{
                      position:'absolute', top:-3, left:'50%', transform:'translateX(-50%)',
                      width:22, height:6, borderRadius:2,
                      background:'linear-gradient(to right, #92400e, #f59e0b, #92400e)',
                      border:'1px solid #451a03',
                    }} />
                    <div style={{
                      position:'absolute', bottom:-3, left:'50%', transform:'translateX(-50%)',
                      width:22, height:6, borderRadius:2,
                      background:'linear-gradient(to right, #92400e, #f59e0b, #92400e)',
                      border:'1px solid #451a03',
                    }} />
                  </div>
                )}

              </div>
            )
          })}
        </div>
      </div>
    </>
  )
}
