/* eslint-disable*/
import React, {useLayoutEffect, useRef} from 'react'
import styles from './index.module.scss'
import burstUrl from '../../头图/assets/爆炸 1.png'
import CustomSubject, { isCustomSubject } from '../主体素材'

export type IGeneratedComponent = {
  showSubtitle?: boolean
  campaignText?: string
  headlineText?: string
  headlineHighlightText?: string
  mainVisualImage?: string
  background?: string
  burstColor?: string
  textColor?: string
  headlineHighlightColor?: string
  buttonGradientStart?: string
  buttonGradientEnd?: string
  buttonText?: string
}

const CUSTOM_SUBJECTS = ['custom-1', 'custom-2', 'custom-3', 'custom-4']

const subjectStyles: Record<string, React.CSSProperties> = {
  'custom-1': {transform: 'translateY(16px) scale(1.08)'},
  'custom-2': {transform: 'scale(1.06)'},
  'custom-3': {transform: 'scale(1.04)'},
}

function useFitText(
  value: string,
  maxFontSize: number,
  minFontSize: number,
  fitHeight = true,
) {
  const ref = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const element = ref.current
    if (!element) return

    const fit = () => {
      let size = maxFontSize
      element.style.fontSize = `${size}px`
      while (
        size > minFontSize &&
        (element.scrollWidth > element.clientWidth + 1 ||
          (fitHeight && element.scrollHeight > element.clientHeight + 1))
      ) {
        size -= 1
        element.style.fontSize = `${size}px`
      }
    }

    fit()
    document.fonts?.ready.then(fit)
  }, [value, maxFontSize, minFontSize, fitHeight])

  return ref
}

function getHeadlineParts(value: string, highlightText: string) {
  const normalizedHighlight = highlightText.trim()
  if (!normalizedHighlight) return [{text: value, highlighted: false}]
  const start = value.indexOf(normalizedHighlight)
  if (start < 0) return [{text: value, highlighted: false}]
  return [
    {text: value.slice(0, start), highlighted: false},
    {text: normalizedHighlight, highlighted: true},
    {text: value.slice(start + normalizedHighlight.length), highlighted: false},
  ].filter((part) => part.text)
}

export default function GeneratedComponent(props: IGeneratedComponent) {
  const {
    showSubtitle = true,
    campaignText = 'DOU+双节狂欢投',
    headlineText = '完成任务 抽赢好礼',
    headlineHighlightText = '抽赢',
    mainVisualImage = 'custom-1',
    background = 'linear-gradient(90deg, #D39AFF 0%, #F7EBFF 73.03%)',
    burstColor = '#FF62B8',
    textColor = '#240939',
    headlineHighlightColor = '#8D16E8',
    buttonGradientStart = '#FF180E',
    buttonGradientEnd = '#FF166F',
    buttonText = '立即参与',
  } = props
  const campaignRef = useFitText(campaignText, 22, 14, false)
  const headlineRef = useFitText(headlineText, 34, 20, false)
  const buttonRef = useFitText(buttonText, showSubtitle ? 24 : 18, showSubtitle ? 16 : 13)
  const headlineParts = getHeadlineParts(headlineText, headlineHighlightText)
  const effectiveSubject = CUSTOM_SUBJECTS.includes(mainVisualImage) ? mainVisualImage : 'custom-1'
  const themeStyle = {
    '--profile-banner-background': background,
    '--profile-banner-burst-color': burstColor,
    '--profile-banner-text-color': textColor,
    '--profile-banner-highlight-color': headlineHighlightColor,
    '--profile-banner-button-start': buttonGradientStart,
    '--profile-banner-button-end': buttonGradientEnd,
  } as React.CSSProperties

  return (
    <div
      className={`${styles.page} ${!showSubtitle ? styles.pageNoSubtitle : ''}`}
      style={themeStyle}
    >
      <div
        className={styles.gridBurst}
        aria-hidden="true"
        style={{
          WebkitMaskImage: `url(${burstUrl})`,
          maskImage: `url(${burstUrl})`,
        }}
      />
      <div className={styles.copy}>
        {showSubtitle ? (
          <div
            ref={campaignRef}
            className={styles.campaignText}
            data-react-edit-prop="campaignText"
          >
            {campaignText}
          </div>
        ) : null}
        <div
          ref={headlineRef}
          className={styles.headline}
          data-react-edit-prop="headlineText"
        >
          {headlineParts.map((part, index) => (
            <span
              className={part.highlighted ? styles.headlineHighlight : undefined}
              key={`${part.text}-${index}`}
            >
              {part.text}
            </span>
          ))}
        </div>
      </div>
      <CustomSubject
        name={effectiveSubject}
        className={styles.mainVisual}
        style={subjectStyles[effectiveSubject]}
        animated={false}
      />
      <div className={styles.actionButton}>
        <div
          ref={buttonRef}
          className={styles.buttonText}
          data-react-edit-prop="buttonText"
        >
          {buttonText}
        </div>
      </div>
    </div>
  )
}
