import {
  findLibrary,
  getLabel,
  getLibraries,
  LibraryEntry,
  searchLibraries,
} from './libraries.js'

// Suchfeld mit Vorschlagsliste für die eigene Bibliothek
export const setupLibrarySearch = (onSelect: (entry: LibraryEntry) => void) => {
  const input = <HTMLInputElement>document.getElementById('library-search')
  const list = document.getElementById('library-list')
  const empty = document.getElementById('library-empty')
  const libraries = getLibraries()
  let shown: LibraryEntry[] = []
  let active = -1
  let selected: LibraryEntry | undefined
  let selectedLabel = ''

  const setActive = (index: number) => {
    list.children[active]?.setAttribute('aria-selected', 'false')
    active = index
    const item = list.children[active]
    if (item) {
      item.setAttribute('aria-selected', 'true')
      item.scrollIntoView({ block: 'nearest' })
      input.setAttribute('aria-activedescendant', item.id)
    } else {
      input.removeAttribute('aria-activedescendant')
    }
  }

  const close = () => {
    list.hidden = true
    empty.hidden = true
    input.setAttribute('aria-expanded', 'false')
    input.removeAttribute('aria-activedescendant')
  }

  const choose = (entry: LibraryEntry) => {
    selected = entry
    selectedLabel = getLabel(entry)
    input.value = selectedLabel
    close()
    onSelect(entry)
  }

  const open = (query: string) => {
    shown = searchLibraries(libraries, query)
    active = -1
    list.replaceChildren(
      ...shown.map((entry, index) => {
        const item = document.createElement('li')
        item.id = `library-${index}`
        item.setAttribute('role', 'option')
        item.setAttribute('aria-selected', 'false')
        const place = document.createElement('strong')
        place.textContent = entry.place
        const name = document.createElement('span')
        name.textContent = entry.name
        item.append(place, name)
        if (entry.hint) {
          const hint = document.createElement('small')
          hint.textContent = entry.hint
          item.append(hint)
        }
        // mousedown kommt vor blur, sonst wäre die Liste schon zu
        item.addEventListener('mousedown', (e) => {
          e.preventDefault()
          choose(entry)
        })
        return item
      }),
    )
    list.hidden = shown.length === 0
    empty.hidden = shown.length > 0
    input.setAttribute('aria-expanded', String(shown.length > 0))
    setActive(query ? 0 : shown.indexOf(selected))
  }

  input.addEventListener('focus', () => {
    input.select()
    open('')
  })
  input.addEventListener('click', () => {
    if (list.hidden && empty.hidden) {
      open('')
    }
  })
  input.addEventListener('input', () => open(input.value))
  input.addEventListener('blur', () => {
    close()
    input.value = selectedLabel
  })
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      if (list.hidden) {
        open('')
      } else {
        const step = e.key === 'ArrowDown' ? 1 : -1
        setActive(
          Math.min(Math.max(active + step, 0), Math.max(shown.length - 1, 0)),
        )
      }
    } else if (e.key === 'Enter') {
      // Die Eingabetaste wählt aus und schickt nicht das Formular ab
      e.preventDefault()
      if (!list.hidden && shown[active]) {
        choose(shown[active])
      }
    } else if (e.key === 'Escape') {
      close()
      input.value = selectedLabel
    }
  })

  return {
    show(provider: string, city?: string) {
      selected = findLibrary(libraries, provider, city)
      selectedLabel = selected ? getLabel(selected) : city || ''
      input.value = selectedLabel
    },
  }
}
