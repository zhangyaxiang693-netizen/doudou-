/* eslint-disable*/
import React from 'react'
import styles from './index.module.scss'
import subjectA from './assets/subject-a.png'
import subjectB from './assets/subject-b.png'
import subjectC from './assets/subject-c.png'
import subjectD from './assets/subject-d.png'
import { CUSTOM_SUBJECT_LAYERS } from './layers'

export const CUSTOM_SUBJECT_IMAGES: Record<string, string> = {
  'custom-1': subjectA,
  'custom-2': subjectB,
  'custom-3': subjectC,
  'custom-4': subjectD,
}

export const CUSTOM_SUBJECT_OPTIONS = [
  { label: '金币好券', value: 'custom-1' },
  { label: '蓝色礼盒', value: 'custom-2' },
  { label: '黄色券包', value: 'custom-3' },
  { label: '抽奖转盘', value: 'custom-4' },
]

export function isCustomSubject(value?: string) {
  return Boolean(value && CUSTOM_SUBJECT_IMAGES[value])
}

export default function CustomSubject(props: {
  name?: string
  className?: string
  style?: React.CSSProperties
  animated?: boolean
}) {
  const { name, className, style, animated = true } = props
  if (!name || !CUSTOM_SUBJECT_IMAGES[name]) return null
  const split = CUSTOM_SUBJECT_LAYERS[name]

  if (!split) {
    return (
      <div className={className} style={style}>
        <img src={CUSTOM_SUBJECT_IMAGES[name]} className={styles.image} alt="" draggable={false} />
      </div>
    )
  }

  return (
    <div className={className} style={style}>
      <svg
        className={[styles.svg, animated ? '' : styles.static].filter(Boolean).join(' ')}
        viewBox={`0 0 ${split.width} ${split.height}`}
        preserveAspectRatio="xMidYMid meet"
        aria-hidden="true"
      >
        {split.layers.map((layer, index) => (
          <image
            key={`${name}-${index}`}
            x={layer.left}
            y={layer.top}
            width={layer.width}
            height={layer.height}
            href={layer.src}
            preserveAspectRatio="none"
          />
        ))}
      </svg>
    </div>
  )
}
