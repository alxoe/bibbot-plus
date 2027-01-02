import { COLOR, ICON } from './ui.js'

// Wie lange die Erfolgsmeldung stehen bleibt
const DONE_TIME = 4000
const CHECK_INTERVAL = 300

const CSS = `
:host {
  all: initial;
}
[role=status] {
  position: fixed;
  inset: 16px 16px auto auto;
  z-index: 2147483647;
  display: flex;
  gap: 10px;
  align-items: center;
  box-sizing: border-box;
  max-width: min(400px, calc(100vw - 32px));
  margin: 0;
  padding: 8px 4px 8px 14px;
  border: 2px solid ${COLOR};
  border-radius: 8px;
  background: #fff;
  box-shadow: 0 4px 16px rgb(0 0 0 / 30%);
  color: #1a2421;
  font-family: system-ui, sans-serif;
  font-size: 15px;
  line-height: 1.35;
}
[role=status][hidden] {
  display: none;
}
img {
  flex: none;
  width: 26px;
  height: 32px;
}
.busy img {
  animation: bibbot-look 1.6s ease-in-out infinite;
}
@keyframes bibbot-look {
  0%, 45% { transform: none; }
  50%, 95% { transform: scaleX(-1); }
}
@media (prefers-reduced-motion: reduce) {
  .busy img { animation: none; }
}
@media print {
  [role=status] { display: none; }
}
span {
  flex: 1;
  min-width: 0;
  /* Lange Wörter liefen auf dem Handy in den Knopf daneben */
  overflow-wrap: anywhere;
  hyphens: auto;
}
button {
  flex: none;
  min-height: 44px;
  padding: 0 8px;
  border: 0;
  background: none;
  color: #006349;
  font: inherit;
  font-weight: 600;
  text-decoration: underline;
  cursor: pointer;
}
button.close {
  width: 40px;
  color: #3d4a46;
  font-size: 22px;
  font-weight: normal;
  text-decoration: none;
}
`

// Kleine Anzeige oben rechts, solange der BibBot-Kasten im Artikel nicht zu
// sehen ist. Wo der Kasten steht, hängt von der Zeitung ab, oft ist es weit
// unten. Als Popover liegt sie über Kopfleisten und Bezahlschranken.
class ProgressBadge {
  box: HTMLElement
  host = document.createElement('div')
  panel = document.createElement('div')
  text = document.createElement('span')
  show = document.createElement('button')
  timer: number

  constructor(box: HTMLElement) {
    this.box = box
    this.host.className = 'bibbot-progress-host'
    const style = document.createElement('style')
    style.textContent = CSS
    const icon = document.createElement('img')
    icon.src = ICON
    icon.alt = ''
    this.show.type = 'button'
    this.show.textContent = 'Anzeigen'
    this.show.addEventListener('click', () => this.scrollToBox())
    const close = document.createElement('button')
    close.type = 'button'
    close.className = 'close'
    close.setAttribute('aria-label', 'BibBot-Anzeige schließen')
    close.textContent = '×'
    close.addEventListener('click', () => this.remove())
    this.panel.setAttribute('role', 'status')
    this.panel.lang = 'de'
    this.panel.setAttribute('popover', 'manual')
    this.panel.append(icon, this.text, this.show, close)
    this.host.attachShadow({ mode: 'open' }).append(style, this.panel)

    this.update('BibBot sucht den Artikel …')
    this.panel.hidden = this.isBoxVisible()
    // Nicht in den body, den manche Seiten beim Aufbau austauschen
    document.documentElement.append(this.host)
    this.panel.showPopover?.()
    this.timer = window.setInterval(() => {
      this.panel.hidden = this.isBoxVisible()
    }, CHECK_INTERVAL)
  }

  get busy() {
    return this.panel.classList.contains('busy')
  }

  update(text: string, busy = true) {
    this.text.textContent = text
    this.panel.classList.toggle('busy', busy)
  }

  succeed() {
    window.clearInterval(this.timer)
    // Wer den Kasten im Blick hat, sieht den Text erscheinen
    if (this.panel.hidden) {
      this.remove()
      return
    }
    this.update('Der Artikel ist jetzt lesbar.', false)
    this.show.remove()
    window.setTimeout(() => this.remove(), DONE_TIME)
  }

  remove() {
    window.clearInterval(this.timer)
    this.host.remove()
  }

  // Im Fenster und nicht von einer Bezahlschranke verdeckt
  isBoxVisible() {
    const { left, top, width, height } = this.box.getBoundingClientRect()
    const x = left + width / 2
    const y = top + height / 2
    if (height === 0 || y < 0 || y > window.innerHeight) {
      return false
    }
    const topmost = document
      .elementsFromPoint(x, y)
      .find((el) => el !== this.host)
    return topmost === this.box
  }

  scrollToBox() {
    const jump = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    this.box.scrollIntoView({
      behavior: jump ? 'instant' : 'smooth',
      block: 'center',
    })
  }
}

export default ProgressBadge
