/* eslint-disable */
// 由原 PNG 透明通道自动拆层生成，请勿手改坐标
import custom1L0 from './assets/split/subject-a-l0.png'
import custom1L1 from './assets/split/subject-a-l1.png'
import custom1L2 from './assets/split/subject-a-l2.png'
import custom2L0 from './assets/split/subject-b-l0.png'
import custom2L1 from './assets/split/subject-b-l1.png'
import custom2L2 from './assets/split/subject-b-l2.png'
import custom3L0 from './assets/split/subject-c-l0.png'
import custom3L1 from './assets/split/subject-c-l1.png'
import custom3L2 from './assets/split/subject-c-l2.png'
import custom3L3 from './assets/split/subject-c-l3.png'
import custom4L0 from './assets/split/subject-d-l0.png'
import custom4L1 from './assets/split/subject-d-l1.png'
import custom4L2 from './assets/split/subject-d-l2.png'
import custom4L3 from './assets/split/subject-d-l3.png'

export type SubjectLayer = { src: string; left: number; top: number; width: number; height: number }
export type SubjectSplit = { width: number; height: number; layers: SubjectLayer[] }

export const CUSTOM_SUBJECT_LAYERS: Record<string, SubjectSplit> = {
  'custom-1': {
    width: 732, height: 514,
    layers: [
      { src: custom1L0, left: 164, top: 1, width: 403, height: 443 },
      { src: custom1L1, left: 18, top: 212, width: 240, height: 203 },
      { src: custom1L2, left: 596, top: 151, width: 134, height: 163 },
    ],
  },
  'custom-2': {
    width: 752, height: 468,
    layers: [
      { src: custom2L0, left: 178, top: 25, width: 396, height: 411 },
      { src: custom2L1, left: 616, top: 197, width: 134, height: 163 },
      { src: custom2L2, left: 0, top: 146, width: 146, height: 217 },
    ],
  },
  'custom-3': {
    width: 766, height: 498,
    layers: [
      { src: custom3L0, left: 191, top: 13, width: 390, height: 474 },
      { src: custom3L1, left: 616, top: 217, width: 145, height: 114 },
      { src: custom3L2, left: 14, top: 324, width: 132, height: 85 },
      { src: custom3L3, left: 535, top: 344, width: 69, height: 61 },
    ],
  },
  'custom-4': {
    width: 737, height: 468,
    layers: [
      { src: custom4L0, left: 184, top: 36, width: 410, height: 409 },
      { src: custom4L1, left: 623, top: 167, width: 98, height: 85 },
      { src: custom4L2, left: 25, top: 301, width: 133, height: 85 },
      { src: custom4L3, left: 608, top: 320, width: 69, height: 61 },
    ],
  },
}
