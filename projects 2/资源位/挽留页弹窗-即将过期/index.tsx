/* eslint-disable*/
import React, { useLayoutEffect, useRef } from 'react'
import styles from './index.module.scss'
import { CUSTOM_SUBJECT_IMAGES } from '../主体素材'

export type IGeneratedComponent = {
  headlineText?: string
  headlineHighlightText?: string
  buttonText?: string
  mainVisualImage?: string
  textColor?: string
  accentColor?: string
  hueShift?: number
  cardHueShift?: number
  cardSaturate?: number
  cardStrength?: number
  cardTint?: string
  glowColor?: string
  buttonGradientStart?: string
  buttonGradientEnd?: string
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

export default function GeneratedComponent(props: IGeneratedComponent) {
  const {
    headlineText = '抽奖机会 即将过期',
    headlineHighlightText = '即将过期',
    buttonText = '立即抽奖',
    mainVisualImage = 'custom-1',
    textColor = '#2D2D2D',
    accentColor = '#FF134E',
    hueShift = 0,
    cardHueShift,
    cardSaturate,
    cardStrength,
    cardTint = '#FFA0B2',
    glowColor = '#FFD9E4',
    buttonGradientStart = '#FE4C5B',
    buttonGradientEnd = '#FE406F',
  } = props
  const lines = splitHeadlineLines(headlineText)
  const lineParts = splitHighlightParts(lines, headlineHighlightText)
  const effectiveSubject = CUSTOM_SUBJECT_IMAGES[mainVisualImage] ? mainVisualImage : 'custom-1'
  const buttonRef = useFitText(buttonText, 40, 20)
  const themeStyle = {
    '--checkout-text-color': textColor,
    '--checkout-accent-color': accentColor,
    '--checkout-hue': `${hueShift}deg`,
    ...(typeof cardHueShift === 'number' ? { '--checkout-card-hue': `${cardHueShift}deg` } : {}),
    ...(typeof cardSaturate === 'number' ? { '--checkout-card-saturate': String(cardSaturate) } : {}),
    ...(typeof cardStrength === 'number' ? { '--checkout-card-strength': String(cardStrength) } : {}),
    '--checkout-card-tint': cardTint,
    '--checkout-glow': glowColor,
    '--checkout-button-start': buttonGradientStart,
    '--checkout-button-end': buttonGradientEnd,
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
      <div className={styles.image}></div>
      <div className={styles.wrap}>
        <div className={styles.image1}></div>
        <div className={styles.container}>
          <div className={styles.image2}>
            <div className={styles.image3}></div>
            <div className={styles.main}>
              <div className={styles.section}>
                <div className={styles.text}>{renderLine(0)}</div>
                <div className={styles.text1}>{renderLine(1)}</div>
              </div>
              <div className={styles.image4}>
                <div ref={buttonRef} className={styles.buttonText}>{buttonText}</div>
              </div>
            </div>
          </div>
        </div>
        <div className={[styles.image5, effectiveSubject === 'custom-1' ? styles.image5Large : ''].filter(Boolean).join(' ')}>
          <img
            src={CUSTOM_SUBJECT_IMAGES[effectiveSubject]}
            className={styles.image6}
            alt=""
            draggable={false}
          />
        </div>
      </div>
    </div>
  )
}
