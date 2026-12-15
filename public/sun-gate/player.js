const film = document.getElementById('film');
const stage = document.getElementById('screen');
const cover = document.getElementById('cover');
const play = document.getElementById('play');
const expand = document.getElementById('expand');
const failure = document.querySelector('.failed');
const canExpand = (document.fullscreenEnabled && film.requestFullscreen) || film.webkitEnterFullscreen;
expand.hidden = !canExpand;

function view(active) {
  stage.classList.toggle('playing', active);
  cover.inert = active;
  film.inert = !active;
}
function isFull() {
  return document.fullscreenElement === film || film.webkitDisplayingFullscreen;
}
async function fullscreen() {
  // Use the native player on iPhone. Keep inline controls available if a
  // browser or embedded frame denies the request.
  try {
    if (document.fullscreenElement === film) await document.exitFullscreen();
    else if (film.webkitDisplayingFullscreen) film.webkitExitFullscreen();
    else if (document.fullscreenEnabled && film.requestFullscreen) await film.requestFullscreen();
    else film.webkitEnterFullscreen();
  } catch {
    film.controls = true;
  }
}
let resumeAt = 0;
function showCover(time) {
  resumeAt = time;
  play.querySelector('span').textContent = time ? 'Play scene' : 'Play film';
  expand.title = time ? 'Play scene in full screen' : 'Play in full screen';
  expand.setAttribute('aria-label', expand.title);
  view(false);
  play.focus({preventScroll:true});
}

// Safari can play HLS directly. Other browsers use the pinned hls.js light
// build if they support Media Source Extensions. A local copy needs only MP4.
const onlineSource = /^https?:$/.test(location.protocol);
const playlist = new URL('cinema/index.m3u8?v=288', location.href);
const compact = document.getElementById('compact');
let engine, source, requestedAt = 0, attempt = 0;

function useCompact() {
  if (source === 'mp4') return;
  const time = film.currentTime || requestedAt;
  const restart = stage.classList.contains('playing') && (!film.paused || film.error || !film.readyState);
  source = 'mp4';
  engine?.destroy();
  engine = null;
  film.src = compact.href;
  if (restart) run(time);
  else film.currentTime = time;
}
function chooseSource(time) {
  film.preload = 'metadata';
  // Chromium also reports “maybe” for the playlist MIME type. Prefer MSE
  // there so the same rendition works across desktop and mobile.
  if (onlineSource && navigator.vendor.startsWith('Apple') && film.canPlayType('application/vnd.apple.mpegurl')) {
    source = 'native';
    film.src = playlist.href;
  } else if (onlineSource && window.Hls?.isSupported()) {
    source = 'hls';
    engine = new Hls({
      startPosition:time,
      maxBufferLength:20, maxMaxBufferLength:32, backBufferLength:20,
      capLevelToPlayerSize:false
    });
    let failedRequests = 0;
    engine.on(Hls.Events.FRAG_BUFFERED, () => { failedRequests = 0; });
    engine.on(Hls.Events.ERROR, (event, error) => {
      // A missing segment can produce repeated nonfatal errors on the only
      // rendition. Avoid leaving the player stalled behind a blank frame.
      const network = error.type === Hls.ErrorTypes.NETWORK_ERROR;
      if (error.fatal || (network && (error.response?.code === 404 || ++failedRequests >= 2))) {
        useCompact();
      }
    });
    engine.loadSource(playlist.href);
    engine.attachMedia(film);
  } else {
    source = 'mp4';
    film.src = compact.href;
  }
}

function run(time, wide = false) {
  const sequence = ++attempt;
  requestedAt = time;
  failure.hidden = true;
  view(true);
  stage.scrollIntoView({block:'start'});
  film.focus({preventScroll:true});
  if (!source) {
    try {
      chooseSource(time);
    } catch {
      useCompact();
      return;
    }
  }
  // Reapply a queued seek once the live duration is available. This handles
  // early clicks and browsers that reject a seek until the manifest is read.
  const seekNow = () => {
    if (sequence === attempt) film.currentTime = time;
  };
  if (film.readyState) seekNow();
  else film.addEventListener('loadedmetadata', seekNow, {once:true});
  const playing = film.play();
  if (wide) fullscreen();
  playing.catch(error => {
    if (sequence !== attempt) return;
    // Keep the exact storyboard cut for the next user gesture.
    if (error.name === 'NotAllowedError') showCover(time);
    else if (error.name !== 'AbortError') {
      if (source !== 'mp4') useCompact();
      else failure.hidden = false;
    }
  });
}
film.addEventListener('error', () => {
  if (source === 'mp4') failure.hidden = false;
  else if (source) useCompact();
});
view(false);
play.onclick = () => run(resumeAt);
expand.onclick = () => run(resumeAt, true);
document.querySelectorAll('.shot').forEach(button => {
  button.onclick = () => run(Number(button.dataset.seek));
});
film.onended = () => {
  if (isFull()) fullscreen();
  showCover(0);
};
film.onplay = () => view(true);
film.onkeydown = event => {
  if (canExpand && !event.repeat && !event.altKey && !event.ctrlKey && !event.metaKey && event.key.toLowerCase() === 'f') {
    event.preventDefault();
    fullscreen();
  }
};
const seek = new URLSearchParams(location.search).get('at');
if (seek?.trim() && Number(seek) >= 0 && Number(seek) < 288) run(Number(seek));

// This film has one unencrypted, single-rendition fMP4 playlist. The segments
// already carry consecutive timestamps, so no browser transcoding is needed.
const original = document.getElementById('original');
const ready = document.getElementById('ready');
const statusLine = document.getElementById('downloadStatus');
const progress = document.getElementById('progress');
let downloading;
if (onlineSource && window.fetch && window.AbortController && URL.createObjectURL) {
  original.hidden = false;
  original.title = 'Download full-quality MP4';
  compact.querySelector('span').textContent = 'Download 99 MB MP4';
}
async function getFile(url, signal) {
  const response = await fetch(url, {signal});
  if (!response.ok) throw new Error('Missing film file');
  return response;
}
async function fullFilm(signal) {
  const manifest = await (await getFile(playlist, signal)).text();
  const names = manifest.split(/\r?\n/).map(s => s.trim()).filter(s => s && !s.startsWith('#'));
  if (!manifest.startsWith('#EXTM3U') || !manifest.includes('#EXT-X-ENDLIST') ||
      !manifest.includes('#EXT-X-MAP:URI="init.mp4"') || manifest.includes('#EXT-X-KEY:') ||
      !names.length || !names.every(name => /^part\d+\.m4s$/.test(name))) {
    throw new Error('Incomplete film playlist');
  }
  // Hold blob references, never an array of decoded segments in JS memory.
  // Read one response at a time to bound the in-flight data on mobile.
  const blobs = [];
  progress.max = names.length + 1;
  for (const name of ['init.mp4', ...names]) {
    const response = await getFile(new URL(name, playlist), signal);
    const piece = await response.blob();
    if (!piece.size) throw new Error('Empty film segment');
    blobs.push(piece);
    progress.value = blobs.length;
    original.querySelector('span').textContent =
      'Cancel · ' + Math.floor(100 * progress.value / progress.max) + '%';
  }
  return new Blob(blobs, {type:'video/mp4'});
}
original.onclick = async () => {
  if (downloading) {
    downloading.abort();
    return;
  }
  downloading = new AbortController();
  progress.removeAttribute('value');
  progress.hidden = false;
  statusLine.textContent = 'Preparing full-quality MP4…';
  original.querySelector('span').textContent = 'Cancel';
  try {
    const movie = await fullFilm(downloading.signal);
    const url = URL.createObjectURL(movie);
    ready.href = url;
    ready.hidden = false;
    original.hidden = true;
    statusLine.textContent = '';
    ready.click();
    // Keep a direct link for browsers that require a second gesture to save.
    setTimeout(() => {
      URL.revokeObjectURL(url);
      ready.removeAttribute('href');
      ready.hidden = true;
      original.hidden = false;
    }, 120000);
  } catch (error) {
    statusLine.textContent = error.name === 'AbortError' ? '' : 'Download failed. Try the smaller MP4.';
  } finally {
    downloading = null;
    progress.hidden = true;
    original.querySelector('span').textContent = 'Download full MP4';
  }
};
