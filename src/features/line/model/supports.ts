import type {Lane} from '../../../shared/document'

export type SupportId = 'D' | 'A' | 'B' | 'C' | 'G1' | 'G2'

export interface SupportDef {
  id: SupportId
  name: string
  column: number
  lane: Lane
  kiosk?: boolean
}

/** 六个给定支架：仓库 D、三个邮亭 A/B/C、两道闸架 G1/G2。 */
export const SUPPORT_DEFS: SupportDef[] = [
  {id: 'D', name: '仓库', column: 10, lane: 1},
  {id: 'A', name: '风屋', column: 2, lane: -1, kiosk: true},
  {id: 'B', name: '灯塔', column: 5, lane: 0, kiosk: true},
  {id: 'C', name: '礁站', column: 9, lane: 1, kiosk: true},
  {id: 'G1', name: '风闸架', column: 3, lane: -1},
  {id: 'G2', name: '灯闸架', column: 7, lane: 1},
]

/** 每个邮亭待运邮件的重量（kg），限重 10kg。 */
export const PARCEL_LOAD: Record<'A' | 'B' | 'C', number> = {A: 8, B: 6, C: 5}
export const WEIGHT_LIMIT = 10

/** 同一次安装选中的两个邮亭（仓库与两邮亭之间各架一条滑索）。 */
export const CHOSEN_KIOSKS: Array<'A' | 'C'> = ['A', 'C']

/** 物理参数（与环带投影同尺度）。 */
export const PHYSICS = {
  gravity: 2.0,
  rollFriction: 0.05,
  scrapeFriction: 0.7,
  mastHeight: 0.24,
  sagPerMetre: 0.04,
  sagPerKilo: 0.012,
  trayRadius: 0.075,
  trayWidth: 0.14,
  launchSpeed: 0.4,
  dt: 0.002,
  /** 共塔占用区：托盘距塔的索长比例 s 小于该值视为在塔区扫掠。 */
  pylonZone: 0.06,
  /** 两趟发车的安全时间间隔（秒）。 */
  safeSpacing: 0.6,
}
