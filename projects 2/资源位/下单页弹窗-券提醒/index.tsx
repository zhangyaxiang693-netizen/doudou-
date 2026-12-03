/* eslint-disable*/
import React, { useLayoutEffect, useRef } from 'react'
import styles from './index.module.scss'
import originalIp from './assets/ip.png'
import { CUSTOM_SUBJECT_IMAGES } from '../主体素材'

export type IGeneratedComponent = {
  headlineText?: string
  headlineHighlightText?: string
  buttonText?: string
  mainVisualImage?: string
  textColor?: string
  accentColor?: string
  hueShift?: number
  cardTint?: string
  frameColor?: string
  barGradientStart?: string
  barGradientEnd?: string
  pillTextColor?: string
}

function splitHeadlineLines(value: string) {
  const normalized = String(value || '').replace(/\r\n?/g, '\n').trim()
  if (!normalized) return ['']
  const manualLines = normalized.split('\n').filter((line) => line.trim() !== '')
  if (manualLines.length > 1) {
    return [
      manualLines[0].trim(),
      manualLines.slice(1).join(' ').replace(/\s+/g, ' ').trim(),
    ]
  }
  const spacedLine = normalized.replace(/\s+/g, ' ').trim()
  const spaceIndex = spacedLine.indexOf(' ')
  if (spaceIndex > 0 && spaceIndex < spacedLine.length - 1) {
    return [spacedLine.slice(0, spaceIndex), spacedLine.slice(spaceIndex + 1)]
  }
  const characters = Array.from(spacedLine)
  if (characters.length <= 6) return [characters.join('')]
  return [
    characters.slice(0, 6).join('').trimEnd(),
    characters.slice(6).join('').trimStart(),
  ]
}

function splitHighlightParts(lines: string[], highlightText: string) {
  const highlight = Array.from(String(highlightText || '').replace(/\s+/g, ''))
  const fullText = lines.join('')
  const start = highlight.length ? fullText.indexOf(highlight.join('')) : -1
  const end = start + highlight.length
  let offset = 0
  return lines.map((line) =>
    Array.from(line).map((character) => {
      const index = offset
      offset += 1
      return { character, highlighted: start >= 0 && index >= start && index < end }
    }),
  )
}

function useFitText(value: string, maxFontSize: number, minFontSize: number) {
  const ref = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const element = ref.current
    if (!element) return
    const fit = () => {
      let size = maxFontSize
      element.style.fontSize = `${size}px`
      while (
        size > minFontSize &&
        (element.scrollWidth > element.clientWidth + 1 || element.scrollHeight > element.clientHeight + 1)
      ) {
        size -= 1
        element.style.fontSize = `${size}px`
      }
    }
    fit()
    document.fonts?.ready.then(fit)
  }, [value, maxFontSize, minFontSize])
  return ref
}

const SUBJECT_OPTIONS = [
  'original',
  'custom-1',
  'custom-2',
  'custom-3',
  'custom-4',
]

export default function GeneratedComponent(props: IGeneratedComponent) {
  const {
    headlineText = '你有流量券 待使用',
    headlineHighlightText = '流量券',
    buttonText = '立即使用',
    mainVisualImage = 'original',
    textColor = '#2D2D2D',
    accentColor = '#FF134E',
    hueShift = 0,
    cardTint = '#FFD2D6',
    frameColor = 'rgba(255, 166, 189, 1)',
    barGradientStart = '#FF4666',
    barGradientEnd = '#FF4666',
    pillTextColor = '#FF134E',
  } = props
  const lines = splitHeadlineLines(headlineText)
  const lineParts = splitHighlightParts(lines, headlineHighlightText)
  const effectiveSubject = SUBJECT_OPTIONS.includes(mainVisualImage) ? mainVisualImage : 'original'
  const subjectClassName = [
    styles.image3,
    effectiveSubject === 'original' ? styles.image3Small : '',
    effectiveSubject === 'custom-1' ? styles.image3Coin : '',
  ].filter(Boolean).join(' ')
  const buttonRef = useFitText(buttonText, 40, 20)
  const themeStyle = {
    '--checkout-text-color': textColor,
    '--checkout-accent-color': accentColor,
    '--checkout-hue': `${hueShift}deg`,
    '--checkout-card-tint': cardTint,
    '--checkout-frame': frameColor,
    '--checkout-bar-start': barGradientStart,
    '--checkout-bar-end': barGradientEnd,
    '--checkout-pill-text': pillTextColor,
  } as React.CSSProperties
  const renderLine = (index: number) =>
    (lineParts[index] || []).map((part, characterIndex) => (
      <span
        className={part.highlighted ? styles.headlineHighlight : undefined}
        key={`${index}-${characterIndex}`}
      >
        {part.character}
      </span>
    ))

  return (
    <div className={styles.page} style={themeStyle}>
      <div className={styles.wrap}>
        <div className={styles.container}></div>
        <div className={styles.image}>
          <div className={styles.text}>{renderLine(0)}</div>
          <div className={styles.text1}>{renderLine(1)}</div>
        </div>
        <div className={styles.image1}>
          <div className={styles.image2}>
            <div ref={buttonRef} className={styles.buttonText}>{buttonText}</div>
          </div>
        </div>
      </div>
      {effectiveSubject === 'original' || !effectiveSubject ? (
        <img src={originalIp} className={subjectClassName} alt="" draggable={false} />
      ) : (
        <img
          src={CUSTOM_SUBJECT_IMAGES[effectiveSubject]}
          className={subjectClassName}
          alt=""
          draggable={false}
        />
      )}
    </div>
  )
}
