'use client'

import { useEffect, useRef, useState } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  Instagram,
  Pause,
  Play,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react'
import { ScrollReveal } from '@/components/ui/scroll-reveal'

interface ReelItem {
  id: string
  src: string
  title: string
}

const REELS: ReelItem[] = [
  {
    id: 'reel-1',
    src: '/insta/ram_rasoi_chywanprash_2026-10-07_15-26-36_4002598908215963694_67870744451.mp4',
    title: 'Pure Farm Heritage',
  },
  {
    id: 'reel-2',
    src: '/insta/ram_rasoi_chywanprash_2026-09-06_10-39-00_3979986106888591298_67870744451.mp4',
    title: 'Ayurvedic Craftsmanship',
  },
  {
    id: 'reel-3',
    src: '/insta/ram_rasoi_chywanprash_2026-02-03_09-47-24_3824133143481360131_67870744451.mp4',
    title: 'Ram Rasoi Chyawanprash',
  },
  {
    id: 'reel-4',
    src: '/insta/ram_rasoi_chywanprash_2025-08-11_17-35-31_3696808361502004403_67870744451.mp4',
    title: 'A2 Bilona Ghee Purity',
  },
  {
    id: 'reel-5',
    src: '/insta/ram_rasoi_chywanprash_2025-06-05_14-06-46_3648143008693764866_67870744451.mp4',
    title: 'Direct From Dhingsara',
  },
  {
    id: 'reel-6',
    src: '/insta/ram_rasoi_chywanprash_2025-05-15_18-15-56_3633048167186381816_67870744451.mp4',
    title: 'Natural Herbs & Pure Ghee',
  },
  {
    id: 'reel-7',
    src: '/insta/ram_rasoi_chywanprash_2024-08-25_15-56-19_3442359044772694076_67870744451.mp4',
    title: 'Handcrafted With Care',
  },
]

const VIDEO_RESTRICT_PROPS = {
  controlsList: 'nodownload noplaybackrate nofullscreen noremoteplayback',
  disablePictureInPicture: true,
  disableRemotePlayback: true,
} as const

export function InstaReelsSection() {
  const sectionRef = useRef<HTMLElement | null>(null)
  const trackRef = useRef<HTMLDivElement | null>(null)
  const videoRefs = useRef<(HTMLVideoElement | null)[]>([])
  const modalVideoRef = useRef<HTMLVideoElement | null>(null)

  const [inView, setInView] = useState(false)
  const [unmutedIndex, setUnmutedIndex] = useState<number | null>(null)
  const [pausedMap, setPausedMap] = useState<Record<number, boolean>>({})

  const [activeModalIndex, setActiveModalIndex] = useState<number | null>(null)
  const [modalPlaying, setModalPlaying] = useState(true)
  const [modalMuted, setModalMuted] = useState(false)
  const [modalProgress, setModalProgress] = useState(0)

  useEffect(() => {
    const el = sectionRef.current
    if (!el) return

    const observer = new IntersectionObserver(
      (entries) => {
        setInView(entries[0].isIntersecting)
      },
      { threshold: 0.15 }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const activeAutoPlayIndex = unmutedIndex ?? 0
    videoRefs.current.forEach((video, idx) => {
      if (!video) return
      const isManuallyPaused = Boolean(pausedMap[idx])
      const shouldAutoPlay = idx === activeAutoPlayIndex
      if (activeModalIndex !== null || !inView || isManuallyPaused || !shouldAutoPlay) {
        video.pause()
        return
      }
      video.muted = unmutedIndex !== idx
      const playPromise = video.play()
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {})
      }
    })
  }, [inView, unmutedIndex, activeModalIndex, pausedMap])

  useEffect(() => {
    if (activeModalIndex === null) return
    setModalPlaying(true)
    setModalMuted(false)
    setModalProgress(0)

    const video = modalVideoRef.current
    if (video) {
      video.muted = false
      const playPromise = video.play()
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          video.muted = true
          setModalMuted(true)
          video.play().catch(() => {})
        })
      }
    }
  }, [activeModalIndex])

  useEffect(() => {
    if (activeModalIndex === null) return
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveModalIndex(null)
      } else if (e.key === 'ArrowRight') {
        setActiveModalIndex((prev) => (prev === null ? null : (prev + 1) % REELS.length))
      } else if (e.key === 'ArrowLeft') {
        setActiveModalIndex((prev) => (prev === null ? null : (prev - 1 + REELS.length) % REELS.length))
      } else if (e.key === ' ') {
        e.preventDefault()
        toggleModalPlay()
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [activeModalIndex])

  const scrollTrack = (direction: 'left' | 'right') => {
    const track = trackRef.current
    if (!track) return
    track.scrollBy({ left: direction === 'left' ? -300 : 300, behavior: 'smooth' })
  }

  const toggleCardPlay = (e: React.MouseEvent, idx: number) => {
    e.stopPropagation()
    setPausedMap((prev) => ({ ...prev, [idx]: !prev[idx] }))
  }

  const toggleCardMute = (e: React.MouseEvent, idx: number) => {
    e.stopPropagation()
    setUnmutedIndex((prev) => (prev === idx ? null : idx))
  }

  const toggleModalPlay = () => {
    const video = modalVideoRef.current
    if (!video) return
    if (video.paused) {
      video.play().catch(() => {})
      setModalPlaying(true)
    } else {
      video.pause()
      setModalPlaying(false)
    }
  }

  const toggleModalMute = (e: React.MouseEvent) => {
    e.stopPropagation()
    const video = modalVideoRef.current
    if (!video) return
    const nextMuted = !modalMuted
    video.muted = nextMuted
    setModalMuted(nextMuted)
  }

  const activeReel = activeModalIndex !== null ? REELS[activeModalIndex] : null

  return (
    <section
      ref={sectionRef}
      className="py-12 md:py-16 bg-[#f6f9f7] border-t border-[#1a5f48]/10 relative overflow-hidden"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <ScrollReveal direction="up">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7 md:mb-9">
            <div>
              <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#1a5f48]/10 text-[#1a5f48] text-xs font-semibold tracking-wide mb-2.5">
                <Instagram className="h-3.5 w-3.5" />
                @ram_rasoi_chywanprash
              </span>
              <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold font-serif text-[#1a5f48]">
                Reels From Our Farm
              </h2>
            </div>

            <div className="hidden md:flex items-center gap-2">
              <button
                type="button"
                onClick={() => scrollTrack('left')}
                className="p-2.5 rounded-full bg-white border border-gray-200 text-[#1a5f48] hover:bg-[#1a5f48] hover:text-white transition-colors shadow-sm"
                aria-label="Previous reels"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollTrack('right')}
                className="p-2.5 rounded-full bg-white border border-gray-200 text-[#1a5f48] hover:bg-[#1a5f48] hover:text-white transition-colors shadow-sm"
                aria-label="Next reels"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </ScrollReveal>

        {/* Instagram Post/Reel Carousel */}
        <div
          ref={trackRef}
          className="flex gap-4 sm:gap-5 overflow-x-auto snap-x snap-mandatory scroll-smooth pb-2 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {REELS.map((reel, idx) => {
            const isUnmuted = unmutedIndex === idx
            const isPaused = Boolean(pausedMap[idx])
            return (
              <div
                key={reel.id}
                onClick={() => setActiveModalIndex(idx)}
                onContextMenu={(e) => e.preventDefault()}
                className="group relative w-[210px] sm:w-[235px] md:w-[250px] shrink-0 snap-start rounded-2xl overflow-hidden bg-white border border-gray-200 shadow-sm hover:shadow-lg transition-all duration-300 cursor-pointer flex flex-col select-none"
              >
                {/* Instagram Post Header Bar */}
                <div className="flex items-center gap-2 px-3 py-2.5 bg-white border-b border-gray-100">
                  <div className="h-7 w-7 rounded-full bg-gradient-to-tr from-[#f58529] via-[#dd2a7b] to-[#8134af] p-[1.5px] shrink-0">
                    <div className="h-full w-full rounded-full bg-[#1a5f48] flex items-center justify-center text-white text-[10px] font-bold">
                      GK
                    </div>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-bold text-gray-900 truncate leading-tight">
                      ram_rasoi_chywanprash
                    </p>
                    <p className="text-[10px] text-gray-500 truncate leading-tight">
                      {reel.title}
                    </p>
                  </div>
                </div>

                {/* Vertical 9:16 Video Frame */}
                <div className="relative aspect-[9/15] w-full bg-black overflow-hidden">
                  <video
                    ref={(el) => {
                      videoRefs.current[idx] = el
                    }}
                    src={`${reel.src}#t=0.5`}
                    muted={!isUnmuted}
                    loop
                    playsInline
                    preload={inView ? 'metadata' : 'none'}
                    onContextMenu={(e) => e.preventDefault()}
                    {...VIDEO_RESTRICT_PROPS}
                    className="w-full h-full object-cover"
                  />

                  {/* Center Play indicator when paused */}
                  {isPaused && (
                    <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/25">
                      <div className="h-12 w-12 rounded-full bg-black/55 backdrop-blur-md flex items-center justify-center text-white border border-white/25">
                        <Play className="h-5 w-5 fill-white ml-0.5" />
                      </div>
                    </div>
                  )}

                  {/* Bottom controls: ONLY Play/Pause & Sound On/Off */}
                  <div className="absolute inset-x-0 bottom-0 p-2.5 pt-8 bg-gradient-to-t from-black/70 via-black/25 to-transparent flex items-center justify-between">
                    <button
                      type="button"
                      onClick={(e) => toggleCardPlay(e, idx)}
                      className="p-2 rounded-full bg-black/55 backdrop-blur-md text-white hover:bg-black/80 transition-colors"
                      aria-label={isPaused ? 'Play video' : 'Pause video'}
                    >
                      {isPaused ? (
                        <Play className="h-3.5 w-3.5 fill-white" />
                      ) : (
                        <Pause className="h-3.5 w-3.5 fill-white" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={(e) => toggleCardMute(e, idx)}
                      className="p-2 rounded-full bg-black/55 backdrop-blur-md text-white hover:bg-black/80 transition-colors"
                      aria-label={isUnmuted ? 'Mute sound' : 'Turn sound on'}
                    >
                      {isUnmuted ? (
                        <Volume2 className="h-3.5 w-3.5" />
                      ) : (
                        <VolumeX className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Instagram Reel Lightbox Player (Only Play/Pause & Sound, no download controls) */}
      {activeReel && activeModalIndex !== null && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 select-none"
          onClick={() => setActiveModalIndex(null)}
          onContextMenu={(e) => e.preventDefault()}
        >
          <div
            className="relative w-full max-w-[380px] aspect-[9/16] max-h-[88vh] rounded-2xl overflow-hidden bg-black shadow-2xl border border-white/15"
            onClick={(e) => {
              e.stopPropagation()
              toggleModalPlay()
            }}
          >
            <video
              ref={modalVideoRef}
              key={activeReel.id}
              src={activeReel.src}
              autoPlay
              loop
              playsInline
              muted={modalMuted}
              onTimeUpdate={(e) => {
                const vid = e.currentTarget
                if (vid.duration > 0) {
                  setModalProgress((vid.currentTime / vid.duration) * 100)
                }
              }}
              onPlay={() => setModalPlaying(true)}
              onPause={() => setModalPlaying(false)}
              onContextMenu={(e) => e.preventDefault()}
              {...VIDEO_RESTRICT_PROPS}
              className="w-full h-full object-contain bg-black"
            />

            {/* Top Instagram Header Bar */}
            <div
              className="absolute top-0 inset-x-0 p-3.5 bg-gradient-to-b from-black/75 to-transparent flex items-center justify-between"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center gap-2 min-w-0">
                <div className="h-7 w-7 rounded-full bg-gradient-to-tr from-[#f58529] via-[#dd2a7b] to-[#8134af] p-[1.5px] shrink-0">
                  <div className="h-full w-full rounded-full bg-[#1a5f48] flex items-center justify-center text-white text-[10px] font-bold">
                    GK
                  </div>
                </div>
                <div className="min-w-0">
                  <p className="text-white text-xs font-semibold truncate">ram_rasoi_chywanprash</p>
                  <p className="text-white/75 text-[11px] truncate">{activeReel.title}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveModalIndex(null)}
                className="p-2 rounded-full bg-black/55 text-white hover:bg-black/80 transition-colors"
                aria-label="Close reel"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Center Pause Indicator */}
            {!modalPlaying && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/20">
                <div className="h-16 w-16 rounded-full bg-black/55 backdrop-blur-md flex items-center justify-center text-white border border-white/25 shadow-xl">
                  <Play className="h-7 w-7 fill-white ml-1" />
                </div>
              </div>
            )}

            {/* Modal Prev / Next */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                setActiveModalIndex((activeModalIndex - 1 + REELS.length) % REELS.length)
              }}
              className="absolute left-2 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/50 text-white hover:bg-black/80 transition-colors"
              aria-label="Previous reel"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                setActiveModalIndex((activeModalIndex + 1) % REELS.length)
              }}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/50 text-white hover:bg-black/80 transition-colors"
              aria-label="Next reel"
            >
              <ChevronRight className="h-5 w-5" />
            </button>

            {/* Bottom Controls: ONLY Play/Pause & Sound On/Off + Thin Reel Progress Bar */}
            <div
              className="absolute bottom-0 inset-x-0 p-3.5 pt-10 bg-gradient-to-t from-black/80 via-black/30 to-transparent space-y-2.5"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={toggleModalPlay}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/55 backdrop-blur-md text-white text-xs font-medium hover:bg-black/80 transition-colors"
                  aria-label={modalPlaying ? 'Pause' : 'Play'}
                >
                  {modalPlaying ? (
                    <>
                      <Pause className="h-3.5 w-3.5 fill-white" />
                      <span>Pause</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5 fill-white" />
                      <span>Play</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={toggleModalMute}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/55 backdrop-blur-md text-white text-xs font-medium hover:bg-black/80 transition-colors"
                  aria-label={modalMuted ? 'Sound on' : 'Mute sound'}
                >
                  {modalMuted ? (
                    <>
                      <VolumeX className="h-3.5 w-3.5" />
                      <span>Sound On</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="h-3.5 w-3.5" />
                      <span>Mute</span>
                    </>
                  )}
                </button>
              </div>

              <div className="w-full h-1 rounded-full bg-white/25 overflow-hidden">
                <div
                  className="h-full bg-white transition-[width] duration-150"
                  style={{ width: `${modalProgress}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
