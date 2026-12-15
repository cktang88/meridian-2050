// Positive yaw looks east of the street axis. Travel is expressed as
// physical key presses in metres on that axis, subject to collisions.
import { wide } from './calibration.js'
const mark = (wide.yaw * 180) / Math.PI
export const route = [
  { name: 'left', yaw: mark - 30, pitch: 1, moves: [] },
  { name: 'right', yaw: mark + 30, pitch: 1, moves: [] },
  {
    name: 'driver-side',
    yaw: 90,
    pitch: -11,
    moves: [
      ['KeyA', 3.23],
      ['KeyW', 11.5],
    ],
  },
  {
    name: 'front-quarter',
    yaw: 138,
    pitch: -10,
    moves: [
      ['KeyW', 5.9],
      ['KeyD', 1.37],
    ],
  },
  { name: 'looking-back', yaw: 188, pitch: -6, moves: [['KeyD', 5.43]] },
  { name: 'hatch', yaw: 82, pitch: -10, moves: [] },
  {
    name: 'house',
    yaw: 57,
    pitch: 3,
    moves: [
      ['KeyS', 3.3],
      ['KeyD', 1.14],
    ],
  },
  { name: 'passenger-side', yaw: -132, pitch: -13, moves: [['KeyD', 1.36]] },
  { name: 'headlamps', yaw: -24, pitch: -15, moves: [['KeyD', 5.23]] },
  {
    name: 'sidewalk',
    yaw: 174,
    pitch: -5,
    moves: [
      ['KeyA', 6.36],
      ['KeyS', 1.24],
    ],
  },
]
