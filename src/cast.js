export const cast=['Male_Adult_18.high','Female_Adult_07.mid','Male_Adult_04.mid','Female_Adult_09.mid',
  'Female_Adult_14.low','Business_Male_01.low','Male_Adult_07.low','Male_Adult_12.low','Construction_Female_01.low']
export const bundled = typeof __BUNDLED__!=='undefined' && __BUNDLED__
export function personURL(file){
  if (bundled) return './people/'+file
  return 'https://ch-bas.github.io/rocketbox-threejs/'+(file.startsWith('rocketbox-anims')?'animations/':'')+file.replace('.high.','.mid.')
}
