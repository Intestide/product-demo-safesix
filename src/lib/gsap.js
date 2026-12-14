import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import { useGSAP } from '@gsap/react'

gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText)

// Import from '@/lib/gsap' anywhere so plugins are only registered once.
export { gsap, ScrollTrigger, SplitText, useGSAP }
