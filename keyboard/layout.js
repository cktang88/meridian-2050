// World units are pixels of the reference at the orthographic detail camera.
// One switch pitch is 19.05 mm. The rear right switch is the registration point.
export const pitch = 82.05
export const center = 288.6 - 7.5 * pitch
const letters = s => [...s].map(c => ['Key' + c, c])
const pairs = (names, marks) => names.map((name, i) => [name, marks[i]])
const rows = [
  [
    ['Escape', '退出键', 1, 'orange'],
    ...pairs([...'1234567890'].map(n => 'Digit' + n).concat('Minus','Equal'),
      ['1!', '2@', '3#', '4$', '5%', '6^', '7&', '8*', '9(', '0)', '-_', '=+']),
    ['Backspace', 'NOT', 2, 'mint'], ['Home', 'HOME'],
  ],
  [
    ['Tab', 'TAB', 1.5], ...letters('QWERTYUIOP'),
    ['BracketLeft', '[{'], ['BracketRight', ']}'], ['Backslash', '\\|', 1.5],
    ['Delete', '删除键', 1, 'orange'],
  ],
  [
    ['CapsLock', 'CAPS LOCK', 1.75], ...letters('ASDFGHJKL'),
    ['Semicolon', ';:'], ['Quote', '\'"'], ['Enter', 'REPEATER', 2.25, 'mint'],
    ['PageUp', '上翻页', 1, 'orange'],
  ],
  [
    ['ShiftLeft', 'SHIFT', 2.25], ...letters('ZXCVBNM'),
    ['Comma', ',<'], ['Period', '.>'], ['Slash', '/?'], ['ShiftRight', 'SHIFT', 1.75],
    ['ArrowUp', '↑'], ['PageDown', '下翻页', 1, 'orange'],
  ],
  [
    ['ControlLeft', 'CTRL', 1.25], ['MetaLeft', 'NO', 1.25, 'mint'],
    ['AltLeft', 'ALT', 1.25], ['Space', 'THIS IS PLASTIC', 6.25, 'mint'],
    ['Fn', 'FN'], ['Bluetooth', 'BT'], ['ControlRight', 'CTRL'],
    ['ArrowLeft', '←'], ['ArrowDown', '↓'], ['ArrowRight', '→'],
  ],
]
export const keys = rows.flatMap((row, i) => {
  let u = 0
  const group = row.map(([code, label, units = 1, color = 'ivory']) => {
    const mid = u + units/2
    u += units
    return {
      code, label, color, units, row:i, width:units*pitch,
      x:center + (mid - 8)*pitch, z:199.7 + i*pitch,
      // 16 × 5 units laid out in the same order in the print atlas.
      uv:[mid/16, 1 - (i + .5)/5],
    }
  })
  if (u !== 16) throw new Error('Invalid switch spacing in row ' + (i+1))
  return group
})
