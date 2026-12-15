// Stage weights describe completed work. There is no simulated countdown.
const screen = document.getElementById('arrival')
const bar = screen.querySelector('#loading')
const caption = screen.querySelector('[role=status]')
const percentage = screen.querySelector('output')
const shader = screen.querySelector('#shader-name')
const count = screen.querySelector('#shader-number')
const previous = screen.querySelector('#shader-previous')
const paint = () =>
  document.hidden
    ? Promise.resolve()
    : new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))

export async function stage(percent, description, name = '', index, total) {
  previous.textContent = name ? shader.textContent : ''
  shader.textContent = name
  count.textContent = name ? `${index} / ${total}` : ''
  const status = name ? `${description}, ${name}, group ${index} of ${total}` : description
  bar.setAttribute('aria-valuetext', `${percent}%, ${status}`)
  caption.setAttribute('aria-label', status)
  bar.setAttribute('aria-valuenow', percent)
  bar.style.setProperty('--filled', percent + '%')
  percentage.value = percent + '%'
  caption.textContent = description
  await paint()
}

// Three can report shader link failures to the console and continue drawing
// the rest of the scene. Don't present a partial frame as a successful load.
export async function checkFirstRender(renderer, render) {
  if (renderer.backend.isWebGPUBackend) {
    const device = renderer.backend.device
    device.pushErrorScope('validation')
    try {
      await render()
    } finally {
      const error = await device.popErrorScope().catch((err) => err)
      if (error) {
        showFailure('gl')
        throw new Error(error.message)
      }
    }
  } else {
    const previous = renderer.debug.onShaderError
    renderer.debug.onShaderError = (gl, program, vertex, fragment) => {
      showFailure(navigator.gpu ? 'gpu' : null)
      throw new Error(
        [gl.getProgramInfoLog(program), gl.getShaderInfoLog(vertex), gl.getShaderInfoLog(fragment)].join(
          '\n',
        ),
      )
    }
    try {
      await render()
    } finally {
      renderer.debug.onShaderError = previous
    }
  }
}

export async function reveal(renderer, still) {
  if (renderer.backend.isWebGPUBackend) {
    await renderer.backend.device.queue.onSubmittedWorkDone()
  } else {
    // Returning from render() only means the frame was submitted.
    // Poll a GPU fence without blocking the main thread.
    const gl = renderer.getContext()
    const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
    if (!fence) throw new Error('Could not create the first frame fence')
    gl.flush()
    try {
      while (true) {
        const result = gl.clientWaitSync(fence, 0, 0)
        if (result === gl.WAIT_FAILED || gl.isContextLost()) throw new Error('Graphics context lost')
        if (result !== gl.TIMEOUT_EXPIRED) break
        await new Promise((resolve) => setTimeout(resolve, 16))
      }
    } finally {
      gl.deleteSync(fence)
    }
  }
  await stage(100, 'Ready')
  if (!still) {
    screen.classList.add('done')
    screen.addEventListener('transitionend', () => screen.remove(), { once: true })
    setTimeout(() => screen.remove(), 450)
  } else screen.remove()
}

export function showFailure(reason) {
  if (!bar.isConnected || screen.classList.contains('done')) return
  caption.removeAttribute('aria-label')
  caption.textContent = 'The scene couldn’t load.'
  shader.textContent = count.textContent = previous.textContent = ''
  bar.remove()
  const retry = document.createElement('a')
  const url = new URL(location.href)
  if (reason === 'gpu' || reason === 'gl') {
    url.searchParams.delete('gl')
    url.searchParams.delete('gpu')
    url.searchParams.set(reason, '')
    retry.textContent = reason === 'gpu' ? 'Try WebGPU' : 'Try WebGL 2'
  } else retry.textContent = 'Retry'
  retry.href = url.href
  percentage.replaceChildren(retry)
}
