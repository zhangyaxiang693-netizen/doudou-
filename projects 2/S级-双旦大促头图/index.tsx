import React from 'react'
import styles from './index.module.scss'
import mainVisualUrl from './assets/双旦大促主视觉.png'
import {
  getSHeaderTitleFontScale,
  normalizeSHeaderTitle,
  S_HEADER_TITLE_FONT_SIZE,
  S_HEADER_TITLE_NUMBER_FONT_SIZE,
} from '../src/s-header-title-layout'

export type DoubleFestivalSHeaderProps = {
  mainTitle?: string
  highlightText?: string
  subtitle?: string
  dateText?: string
}

function renderNumbers(value: string) {
  return value.split(/([0-9０-９]+)/g).map((segment, index) =>
    /^[0-9０-９]+$/.test(segment)
      ? <span key={index} className={styles.number}>{segment}</span>
      : segment,
  )
}

function renderTitle(value: string, highlightText: string) {
  const highlight = highlightText.trim()
  if (!highlight || !value.includes(highlight)) return renderNumbers(value)
  return value.split(highlight).map((segment, index, segments) => (
    <React.Fragment key={index}>
      {renderNumbers(segment)}
      {index < segments.length - 1
        ? <span className={styles.highlight}>{renderNumbers(highlight)}</span>
        : null}
    </React.Fragment>
  ))
}

export default function DoubleFestivalSHeader({
  mainTitle = '宠粉派对 抢万份豪礼',
  highlightText = '万份豪礼',
  subtitle = '双旦大促',
  dateText = '12月22日-1月3日',
}: DoubleFestivalSHeaderProps) {
  const title = normalizeSHeaderTitle(mainTitle)
  const scale = getSHeaderTitleFontScale(title)
  const titleStyle = {
    '--s-header-title-font-size': `${S_HEADER_TITLE_FONT_SIZE * scale}px`,
    '--s-header-title-number-font-size': `${S_HEADER_TITLE_NUMBER_FONT_SIZE * scale}px`,
  } as React.CSSProperties
  return (
    <div className={styles.page} data-s-header-campaign="double-festival">
      <div className={styles.heading}>
        {subtitle ? <div className={styles.subtitle} data-react-edit-prop="subtitle">{subtitle}</div> : null}
        <div className={styles.title} style={titleStyle} data-react-edit-prop="mainTitle">
          {renderTitle(title, highlightText)}
        </div>
        {dateText ? (
          <div className={styles.dateBar}>
            <span className={styles.date} data-react-edit-prop="dateText">{dateText}</span>
          </div>
        ) : null}
      </div>
      <div className={styles.visualFrame}>
        <img
          className={styles.visual}
          src={mainVisualUrl}
          width={817}
          height={582}
          alt=""
          draggable={false}
        />
      </div>
    </div>
  )
}
