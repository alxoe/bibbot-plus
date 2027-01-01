export const COLOR = '#029d74'
export const ICON =
  'data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20viewBox%3D%220%200%2072%2072%22%3E%3Cstyle%3E%3C%21%5BCDATA%5B.B%7Bstroke-linejoin%3Around%7D.C%7Bstroke-width%3A1.954%7D.D%7Bfill%3A%23029d74%7D.E%7Bstroke%3A%23029d74%7D%5D%5D%3E%3C/style%3E%3Cpath%20d%3D%22M51.2%2067.839c.2%200%20.4-.2.4-.4v-1.3c0-.2-.2-.4-.4-.4H15.9c-.2%200-.4-.2-.4-.4v-36.2c0-.1.1-.3.3-.4.2%200%2037.2-6.4%2040.5-7.6.1-.1.2%200%20.2.2v38.753c0%20.3.2.5.4.5h1.2a.47.47%200%200%200%20.5-.5V18.339c0-.2-.1-.3-.4-.2-4.1%201.6-44.5%209.2-44.5%209.2-.2.1-.3.2-.3.4v39.6c0%20.2.2.411.4.4h37.4z%22%20class%3D%22D%22/%3E%3Cg%20fill%3D%22none%22%20class%3D%22E%22%3E%3Cpath%20d%3D%22M19.958%2049.862h32.13v10.463h-32.13z%22%20class%3D%22B%20C%22/%3E%3Cpath%20d%3D%22M23.006%2052.876v4.756zm2.604%200v4.756zm2.603%200v4.756zm2.603%200v4.756zm2.604%200v4.756zm2.603%200v4.756zm2.604%200v4.756zm2.603%200v4.756zm2.604%200v4.756zm2.603%200v4.756zm2.604%200v4.756z%22%20stroke-width%3D%221.002%22/%3E%3Ccircle%20cx%3D%2226.982%22%20cy%3D%2237.291%22%20r%3D%224.518%22%20class%3D%22B%20C%22/%3E%3C/g%3E%3Cpath%20d%3D%22M28.843%2037.422a1.94%201.94%200%201%201-3.882.026%201.94%201.94%200%201%201%203.881-.079%22%20class%3D%22D%22/%3E%3Cellipse%20cx%3D%2245.018%22%20cy%3D%2237.291%22%20rx%3D%224.517%22%20ry%3D%224.518%22%20fill%3D%22none%22%20class%3D%22B%20C%20E%22/%3E%3Cpath%20d%3D%22M46.88%2037.422a1.94%201.94%200%201%201-3.882.026%201.94%201.94%200%201%201%203.881-.079%22%20class%3D%22D%22/%3E%3Cg%20transform%3D%22rotate%28349.739%2037.884%20157.84%29%22%20fill%3D%22none%22%20class%3D%22E%22%3E%3Ccircle%20cx%3D%2259.093%22%20cy%3D%2213.372%22%20r%3D%224.518%22%20class%3D%22B%20C%22/%3E%3Cpath%20d%3D%22M59.093%2025.018v-2.547-5.432z%22%20stroke-width%3D%222.891%22/%3E%3C/g%3E%3C/svg%3E'
export const MESSAGE_ID = 'bibbot-message'
export const ATTENTION_ID = 'bibbot-attention'
export const INFO_ID = 'bibbot-info'
export const DUPLICATE_ID = 'bibbot-duplicate'
export const BOT_ID = 'bibbot-loader'
export const LOADER_ID = 'bibbot-loading'

export const CSS = `
#${LOADER_ID} {
  display: flex;
  font-size: 35px;
  animation: bibbot-working 2s ease-in-out 0s infinite;
}

@keyframes bibbot-working {
  0% {
    transform: translate(-60px, 0) rotateY(180deg);
  }
  40% {
    transform: translate(60px, 0) rotateY(180deg) ;
  }
  50% {
    transform: translate(60px, 0) rotateY(0deg) ;
  }
  90% {
    transform: translate(-60px, 0) rotateY(0deg);
  }
  100% {
    transform: translate(-60px, 0) rotateY(180deg);
  }
}
#${BOT_ID} {
  border: 5px solid ${COLOR};
  padding: 10px 10px 60px;
  margin: 20px auto;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-direction: column;
}
h2 {
  color: ${COLOR};
  font-family: sans-serif;
  font-size: 1.2rem;
}
#${MESSAGE_ID} {

  font-family: sans-serif;
  font-size: 0.9rem;
  color: ${COLOR};
  max-width: 400px;
}
.bibbot-attention {
  box-sizing: border-box;
  max-width: 440px;
  padding: 16px;
  border: 3px solid #c25700;
  border-radius: 6px;
  background: #fff4e5;
  color: #1a1a1a;
  font-family: sans-serif;
  font-size: 1rem;
  line-height: 1.4;
  text-align: center;
}
.bibbot-attention strong {
  display: block;
  margin-bottom: 8px;
  font-size: 1.2rem;
}
.bibbot-attention button {
  display: block;
  margin: 14px auto 0;
  padding: 10px 18px;
  border: 0;
  border-radius: 6px;
  background: #c25700;
  color: #fff;
  font-size: 1rem;
  font-weight: bold;
  cursor: pointer;
}
.bibbot-start {
  display: block;
  margin: 20px auto;
  padding: 12px 20px;
  border: 0;
  border-radius: 6px;
  background: #007a5a;
  color: #fff;
  font-family: sans-serif;
  font-size: 1rem;
  font-weight: bold;
  cursor: pointer;
}
#${INFO_ID} {
  box-sizing: border-box;
  max-width: 440px;
  margin: 0;
  padding: 0 16px;
  color: ${COLOR};
  font-family: sans-serif;
  font-size: 0.9rem;
  line-height: 1.4;
  text-align: center;
}
#${INFO_ID} button {
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  text-decoration: underline;
  cursor: pointer;
}
.bibbot-attention a, #${INFO_ID} a {
  color: inherit;
}
.bibbot-attention a {
  display: block;
  margin-top: 12px;
}
.bibbot-attention a.bibbot-button {
  margin: 14px 0 0;
  padding: 12px 18px;
  border-radius: 6px;
  background: #c25700;
  color: #fff;
  font-weight: bold;
  text-decoration: none;
}
.bibbot-attention ul {
  margin: 14px 0 0;
  padding-left: 1.2rem;
  font-size: 0.9rem;
  text-align: left;
}
#${MESSAGE_ID} a {
  color: inherit;
}
`

export const LOADER_HTML = `
<div id="${BOT_ID}">
  <h2>BibBot Plus</h2>
  <div id="${LOADER_ID}">
    <img src="${ICON}" alt="BibBot" height="40" width="30" style="width:30px;height:40px">
  </div>
  <p id="${MESSAGE_ID}">Pressedatenbank wird aufgerufen...</p>
  <p id="${INFO_ID}" hidden></p>
  <div id="${ATTENTION_ID}" class="bibbot-attention" role="alert" hidden></div>
  <div id="${DUPLICATE_ID}" class="bibbot-attention" hidden></div>
</div>`

export const STYLES = `
<style>${CSS}</style>
`

export const NOT_FOUND_HTML = `<ul>
<li>In der gedruckten Ausgabe heißt der Artikel oft anders. Suchen Sie mit einem Stichwort oder dem Namen des Autors.</li>
<li>Gedruckte Artikel erscheinen in der Datenbank manchmal erst später.</li>
<li>Manche Artikel gibt es nur online, oder Ihre Bibliothek hat die Zeitung nicht.</li>
</ul>`

// Quellenangabe über dem eingesetzten Text. Feste Farben und Größen, weil sie
// auf jeder Zeitungsseite lesbar sein muss.
export const SOURCE_ICON =
  '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#007a5a" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h16v14H4z"/><path d="M8 10l3 3 5-5"/></svg>'

export const SOURCE_CSS = `
:host {
  all: initial;
  display: block;
  grid-column: 1 / -1;
  margin: 0 0 20px;
}
aside {
  display: flex;
  gap: 12px;
  align-items: flex-start;
  box-sizing: border-box;
  padding: 12px 16px;
  border: 1px solid ${COLOR};
  border-radius: 6px;
  background: #f1faf7;
  color: #1a2421;
  font-family: system-ui, sans-serif;
  font-size: 15px;
  line-height: 1.5;
  text-align: left;
}
.icon {
  flex: none;
  height: 26px;
}
.text {
  flex: 1;
  min-width: 0;
  overflow-wrap: anywhere;
}
a {
  color: #006349;
  font-weight: 600;
}
button {
  flex: none;
  width: 44px;
  height: 44px;
  margin: -10px -12px -10px 0;
  border: 0;
  background: none;
  color: #3d4a46;
  font-size: 22px;
  line-height: 1;
  cursor: pointer;
}
`
