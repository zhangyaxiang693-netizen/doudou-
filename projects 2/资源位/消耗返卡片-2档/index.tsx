/* eslint-disable*/
import React, {useLayoutEffect, useRef} from 'react'
import styles from './index.module.scss'
import ipBadge from './assets/ip_badge.png'
import redPacket from './assets/redpacket.png'
import watermark from './assets/watermark.png'
import arrow from './assets/arrow.png'

export type IGeneratedComponent = {
  pillText?: string
  headlineText?: string
  firstAmountText?: string
  secondAmountText?: string
  firstConsumeAmountText?: string
  secondConsumeAmountText?: string
  footerText?: string
  buttonText?: string
  amountTextColor?: string
  accentColor?: string
  cardTint?: string
  pillGradientStart?: string
  pillGradientEnd?: string
  hueShift?: number
  hideProgress?: boolean
  hideConsumeAmount?: boolean
}

const PACKET_LEFT = [204, 430]
const LABEL_LEFT = [147, 373]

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
        element.scrollWidth > element.clientWidth + 1
      ) {
        size = Math.round((size - 0.5) * 100) / 100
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
    pillText = 'DOU+限时福利',
    headlineText = '消耗达标赢流量券',
    firstAmountText = '20',
    secondAmountText = '20',
    firstConsumeAmountText = '',
    secondConsumeAmountText = '',
    footerText = '达成累计现金消耗门槛，流量券将自动下发',
    buttonText = '立即报名',
    amountTextColor = 'rgba(255, 84, 87, 1)',
    accentColor = '#FF5457',
    cardTint = 'rgba(255, 224, 225, 1)',
    pillGradientStart = '#FF4070',
    pillGradientEnd = '#FF4C5B',
    hueShift = 0,
    hideProgress = false,
    hideConsumeAmount = false,
  } = props
  const consumeAmountText = (value: string) => (hideConsumeAmount ? '' : value)

  const pillRef = useFitText(pillText, 25.37, 16)
  const headlineRef = useFitText(headlineText, 24.07, 16)
  const footerRef = useFitText(footerText, 24.07, 16)
  const buttonRef = useFitText(buttonText, 24.07, 16)

  const getAmountStyle = (value: string) => {
    const length = String(value || '').trim().length
    if (length >= 4) {
      return {
        left: '15px',
        transform: 'rotate(5.968584416983065deg) scale(0.78)',
        transformOrigin: 'left top',
      }
    }
    if (length === 3) return { left: '15px' }
    return { left: '25px' }
  }
  const amountStyle = { color: amountTextColor }
  const packets = [
    { amount: firstAmountText, prop: 'firstAmountText' },
    { amount: secondAmountText, prop: 'secondAmountText' },
  ]

  const themeStyle = {
    '--consume-accent': accentColor,
    '--consume-tint': cardTint,
    '--consume-pill-start': pillGradientStart,
    '--consume-pill-end': pillGradientEnd,
    '--consume-hue': `${hueShift}deg`,
  } as React.CSSProperties

  return (
    <div className={styles.page} style={themeStyle}>
      <div className={styles.wrap}>
        <div className={styles.container3}>
          <div className={styles.content3}>
            <div className={styles.main1}>
              <div className={styles.section}>
                <div className={styles.text7}>
                  <div
                    ref={pillRef}
                    className={styles.text7__listwrap}
                    data-react-edit-prop="pillText"
                  >
                    <span className={styles.text7__seg0}>{pillText}</span>
                  </div>
                </div>
              </div>
              <img src={ipBadge} className={styles.image3} />
            </div>
          </div>
          <div className={styles.content2}>
            <div
              ref={headlineRef}
              className={styles.text5}
              data-react-edit-prop="headlineText"
            >
              <span className={styles.text5__seg0}>{headlineText}</span>
            </div>
          </div>
          <div className={styles.content4}>
            <img src={watermark} className={styles.image6} />
          </div>
        </div>
        <div className={styles.packets}>
          {packets.map((packet, index) => (
            <div
              key={packet.prop}
              className={styles.packet}
              style={{left: `${PACKET_LEFT[index]}px`}}
            >
              <img src={redPacket} className={styles.packetImage} />
              <div
                className={styles.packetAmount}
                style={{...amountStyle, ...getAmountStyle(packet.amount)}}
                data-react-edit-prop={packet.prop}
              >
                {packet.amount}
              </div>
            </div>
          ))}
        </div>
        <div className={styles.container1}>
          {hideProgress ? null : <div className={styles.image1}></div>}
        </div>
        <div className={styles.container2}>
          {[firstConsumeAmountText, secondConsumeAmountText].map((consume, index) => (
            <div
              key={`label-${index}`}
              className={styles.label}
              style={{left: `${LABEL_LEFT[index]}px`}}
            >
              <div>现金消耗</div>
              <div>{'\u00A0'.repeat(8)}{consumeAmountText(consume)}元</div>
            </div>
          ))}
        </div>
        <div className={styles.container}>
          <div className={styles.content}>
            <div
              ref={footerRef}
              className={styles.text1}
              data-react-edit-prop="footerText"
            >
              <span className={styles.text1__seg0}>{footerText}</span>
            </div>
          </div>
          <div
            ref={buttonRef}
            className={styles.text}
            data-react-edit-prop="buttonText"
          >
            <span className={styles.text__seg0}>{buttonText}</span>
          </div>
          <img src={arrow} className={styles.image} />
        </div>
      </div>
    </div>
  )
}
