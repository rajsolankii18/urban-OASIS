const menu = document.querySelector('.menu')
const navigation = document.querySelector('#navigation')

function setMenu(open) {
  menu.setAttribute('aria-expanded', String(open))
  navigation.classList.toggle('open', open)
}

menu.addEventListener('click', () => setMenu(!navigation.classList.contains('open')))
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) setMenu(false)
})
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && navigation.classList.contains('open')) {
    setMenu(false)
    menu.focus()
  }
})

const links = Array.from(navigation.querySelectorAll('a[href^="#"]'))
const shortcuts = document.querySelector('.shortcuts')
const hostActions = document.querySelector('.welcome .actions')
const masthead = document.querySelector('header')
function markSection() {
  shortcuts.hidden = hostActions.getBoundingClientRect().bottom > masthead.offsetHeight
  const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2
  const current = atEnd ? links.at(-1) : links.findLast(link =>
    document.querySelector(link.hash).getBoundingClientRect().top <= 125
  )
  for (const link of links) {
    if (link === current) link.setAttribute('aria-current', 'location')
    else link.removeAttribute('aria-current')
  }
}
window.addEventListener('scroll', markSection, { passive: true })
window.addEventListener('resize', markSection)
markSection()

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
const enquiry = document.querySelector('#enquiry')
const arrival = document.querySelector('#arrival')
const departure = document.querySelector('#departure')
const party = document.querySelector('#party')
const panel = document.querySelector('#booking-panel')
const calendar = panel.querySelector('.calendar')
const guestOptions = panel.querySelector('.guest-options')
const days = panel.querySelector('.days')
const previousMonth = panel.querySelector('.back-month')
const firstDate = panel.querySelector('.first-date')
const indiaDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Kolkata' })
const dateFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC'
})
const monthFormat = new Intl.DateTimeFormat('en-GB', {
  month: 'long', year: 'numeric', timeZone: 'UTC'
})

let activeField = null
let monthStart

// Keep booking dates as calendar days in Jaipur, independent of the guest's time zone.
function isoDay(date) {
  return date.toISOString().slice(0, 10)
}

function addDays(day, count) {
  const date = new Date(day)
  date.setUTCDate(date.getUTCDate() + count)
  return isoDay(date)
}

function earliestDate(field) {
  const today = indiaDate.format(new Date())
  if (field === arrival) return today
  return addDays(arrival.value >= today ? arrival.value : today, 1)
}

function setDate(field, value) {
  field.value = value
  field.querySelector('.field-value').textContent = value ? dateFormat.format(new Date(value)) : 'Select date'
}

function refreshDates() {
  if (arrival.value < earliestDate(arrival)) setDate(arrival, '')
  if (departure.value < earliestDate(departure)) setDate(departure, '')
}

function changeMonth(offset) {
  return new Date(Date.UTC(monthStart.getUTCFullYear(), monthStart.getUTCMonth() + offset, 1))
}

function renderMonth(day) {
  const minimum = earliestDate(activeField)
  const today = indiaDate.format(new Date())
  monthStart = new Date(day)
  monthStart.setUTCDate(1)
  panel.querySelector('.month-name').textContent = monthFormat.format(monthStart)
  previousMonth.disabled = isoDay(monthStart) <= minimum
  firstDate.textContent = activeField === arrival ? 'Today' : 'Earliest checkout'
  panel.querySelector('.clear-date').disabled = !activeField.value
  const lastDay = new Date(changeMonth(1).getTime() - 1).getUTCDate()
  const buttons = document.createDocumentFragment()
  for (let n = 1; n <= lastDay; n++) {
    const date = new Date(monthStart)
    date.setUTCDate(n)
    const value = isoDay(date)
    const button = document.createElement('button')
    button.type = 'button'
    button.value = value
    button.textContent = n
    button.disabled = value < minimum
    button.tabIndex = value === day ? 0 : -1
    button.setAttribute('aria-label', dateFormat.format(date))
    button.setAttribute('aria-pressed', value === activeField.value)
    if (value === today) button.setAttribute('aria-current', 'date')
    if (value >= arrival.value && arrival.value && value <= departure.value) button.className = 'in-stay'
    if (n === 1) button.style.gridColumnStart = (date.getUTCDay() + 6) % 7 + 1
    buttons.append(button)
  }
  days.dataset.minimum = minimum
  days.replaceChildren(buttons)
}

function closePicker(restoreFocus = true) {
  if (!activeField) return
  const trigger = activeField
  activeField = null
  trigger.setAttribute('aria-expanded', 'false')
  panel.hidden = true
  if (restoreFocus) trigger.focus({ preventScroll: true })
}

function fitPicker() {
  if (panel.hidden) return
  const top = masthead.offsetHeight + 10
  const bottom = window.innerHeight - 16
  const fieldTop = activeField.getBoundingClientRect().top
  // Measure the final position, independent of the slide-in animation.
  const anchor = panel.offsetParent
  const panelBottom = anchor.getBoundingClientRect().top + anchor.clientTop + panel.offsetTop + panel.offsetHeight
  const distance = Math.min(fieldTop - top, Math.max(0, panelBottom - bottom))
  if (distance) window.scrollBy({ top: Math.ceil(distance), behavior: reducedMotion.matches ? 'instant' : 'smooth' })
}

function focusChoice(group) {
  const choice = group.querySelector('[tabindex="0"]')
  choice.focus({ preventScroll: true })
  // In short landscape windows, keep the focused choice visible inside the panel.
  const top = choice.getBoundingClientRect().top - panel.getBoundingClientRect().top
  if (top < 0) panel.scrollTop += top
  else if (top + choice.offsetHeight > panel.clientHeight) {
    panel.scrollTop += top + choice.offsetHeight - panel.clientHeight
  }
}

function openPicker(field) {
  closePicker(false)
  refreshDates()
  activeField = field
  field.after(panel)
  field.setAttribute('aria-expanded', 'true')
  panel.querySelector('#picker-heading').textContent = field.querySelector('.field-label').textContent
  calendar.hidden = field === party
  guestOptions.hidden = field !== party
  if (field === party) {
    for (const option of guestOptions.children) {
      const selected = option.textContent === party.value
      option.setAttribute('aria-pressed', selected)
      option.tabIndex = selected ? 0 : -1
    }
  } else {
    renderMonth(field.value || earliestDate(field))
  }
  panel.hidden = false
  panel.scrollTop = 0
  focusChoice(field === party ? guestOptions : days)
  fitPicker()
}

function chooseDate(value) {
  const field = activeField
  setDate(field, value)
  refreshDates()
  if (field === arrival && arrival.value && !departure.value) openPicker(departure)
  else closePicker()
}

for (const field of [arrival, departure, party]) {
  field.addEventListener('click', () => {
    if (field === activeField) closePicker()
    else openPicker(field)
  })
  field.addEventListener('keydown', event => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      openPicker(field)
    }
  })
}
panel.querySelector('.dismiss').addEventListener('click', () => closePicker())
panel.querySelector('.clear-date').addEventListener('click', () => chooseDate(''))
firstDate.addEventListener('click', () => chooseDate(earliestDate(activeField)))
for (const [button, offset] of [[previousMonth, -1], [panel.querySelector('.next-month'), 1]]) {
  button.addEventListener('click', () => {
    const first = isoDay(changeMonth(offset))
    const minimum = earliestDate(activeField)
    renderMonth(first < minimum ? minimum : first)
    if (button.disabled) focusChoice(days)
    fitPicker()
  })
}
days.addEventListener('click', event => {
  if (event.target.value) chooseDate(event.target.value)
})
guestOptions.addEventListener('click', event => {
  if (event.target.tagName !== 'BUTTON') return
  party.value = event.target.textContent
  party.querySelector('.field-value').textContent = party.value
  closePicker()
})

enquiry.addEventListener('keydown', event => {
  if (!activeField) return
  if (event.key === 'Escape') {
    event.preventDefault()
    closePicker()
    return
  }
  const current = event.target
  if (current.parentElement === guestOptions) {
    const options = Array.from(guestOptions.children)
    const index = options.indexOf(current)
    const next = { ArrowUp: index - 1, ArrowDown: index + 1, Home: 0, End: options.length - 1 }[event.key]
    if (next === undefined) return
    event.preventDefault()
    if (options[next]) {
      current.tabIndex = -1
      options[next].tabIndex = 0
      focusChoice(guestOptions)
    }
  } else if (current.parentElement === days) {
    const offset = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[event.key]
    if (!offset) return
    event.preventDefault()
    const next = addDays(current.value, offset)
    if (next < earliestDate(activeField)) return
    renderMonth(next)
    focusChoice(days)
    fitPicker()
  }
})

function dismissOutside(event) {
  if (activeField && !panel.contains(event.target) && !activeField.contains(event.target)) closePicker(false)
}
document.addEventListener('pointerdown', dismissOutside)
document.addEventListener('focusin', dismissOutside)
window.addEventListener('resize', fitPicker)
window.addEventListener('pageshow', refreshDates)
window.addEventListener('focus', () => {
  refreshDates()
  if (activeField && activeField !== party && days.dataset.minimum !== earliestDate(activeField)) {
    openPicker(activeField)
  }
})
enquiry.addEventListener('submit', event => {
  event.preventDefault()
  refreshDates()
  if (!arrival.value || !departure.value) {
    openPicker(!arrival.value ? arrival : departure)
    return
  }
  closePicker(false)
  const start = dateFormat.format(new Date(arrival.value))
  const end = dateFormat.format(new Date(departure.value))
  const message = 'Hi Akhilesh, is Urban Oasis available for ' + party.value +
    ' from ' + start + ' to ' + end + '? Could you confirm the total price and check-in time?'
  window.location.href = 'https://wa.me/919784483800?text=' + encodeURIComponent(message)
})

const album = document.querySelector('#album')
const viewer = document.querySelector('#viewer')
const tour = document.querySelector('.tour')
const featured = tour.querySelector('.photo-link')
const photos = Array.from(album.querySelectorAll('.tile'))
const filters = album.querySelectorAll('.filters button')
const highlights = photos.filter(photo => photo.hasAttribute('data-highlight'))
const rotation = tour.querySelector('.rotation')
const counter = tour.querySelector('[aria-live]')
let playing = !reducedMotion.matches
let tourVisible = true
let slideTimer
let highlightIndex = 0
let viewing = photos
let current = 0

function displayPhoto(image, photo) {
  // Only request the full image when the guest opens the viewer.
  image.src = image === featured.querySelector('img') ? photo.querySelector('img').src : photo.href
  image.alt = photo.querySelector('img').alt
  if (!reducedMotion.matches) {
    image.animate([{opacity: .55}, {opacity: 1}], {duration: 280})
  }
}

function stepTour(step) {
  highlightIndex = (highlightIndex + step + highlights.length) % highlights.length
  const photo = highlights[highlightIndex]
  featured.href = photo.href
  displayPhoto(featured.querySelector('img'), photo)
  counter.textContent = (highlightIndex + 1) + ' / ' + highlights.length
  scheduleSlide()
}

function scheduleSlide() {
  clearTimeout(slideTimer)
  if (playing && tourVisible && !document.hidden && !viewer.open && !album.open) {
    slideTimer = setTimeout(() => stepTour(1), 4000)
  }
}

function setPlaying(active) {
  playing = active
  rotation.classList.toggle('paused', !playing)
  rotation.setAttribute('aria-label', playing ? 'Pause slideshow' : 'Play slideshow')
  counter.setAttribute('aria-live', playing ? 'off' : 'polite')
  scheduleSlide()
}

rotation.addEventListener('click', () => setPlaying(!playing))
tour.addEventListener('focusin', event => {
  if (event.target.matches(':focus-visible') && event.target !== rotation) setPlaying(false)
})
reducedMotion.addEventListener('change', () => setPlaying(!reducedMotion.matches))
document.addEventListener('visibilitychange', scheduleSlide)
if ('IntersectionObserver' in window) {
  new IntersectionObserver(([entry]) => {
    tourVisible = entry.isIntersecting
    scheduleSlide()
  }).observe(tour)
}
setPlaying(playing)

function showPhoto(index) {
  current = (index + viewing.length) % viewing.length
  const photo = viewing[current]
  displayPhoto(viewer.querySelector('img'), photo)
  viewer.querySelector('output').textContent = photo.querySelector('span').textContent +
    ' · ' + (current + 1) + ' / ' + viewing.length
  if (!viewer.open) {
    viewer.showModal()
    scheduleSlide()
  }
}

function filterAlbum(filter) {
  for (const button of filters) button.setAttribute('aria-pressed', String(button === filter))
  for (const photo of photos) {
    photo.hidden = filter.textContent !== 'All' && photo.dataset.room !== filter.textContent
  }
  const total = photos.filter(photo => !photo.hidden).length
  album.querySelector('#album-title small').textContent = total + ' photos'
  album.scrollTop = 0
}
for (const filter of filters) filter.addEventListener('click', () => filterAlbum(filter))
document.querySelector('.explore').addEventListener('click', () => {
  filterAlbum(filters[0])
  album.showModal()
  scheduleSlide()
})
for (const dialog of [album, viewer]) {
  dialog.addEventListener('close', scheduleSlide)
  dialog.querySelector('.close').addEventListener('click', () => dialog.close())
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return
    const rect = dialog.getBoundingClientRect()
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) dialog.close()
  })
}
for (const link of document.querySelectorAll('.tile,.photo-link')) {
  link.addEventListener('click', event => {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey) return
    const photo = photos.find(item => item.href === link.href)
    if (!photo) return
    event.preventDefault()
    viewing = album.open ? photos.filter(item => !item.hidden) : photos
    showPhoto(viewing.indexOf(photo))
  })
}

function enablePaging(region, surface, step) {
  region.querySelector('.prev').addEventListener('click', () => step(-1))
  region.querySelector('.next').addEventListener('click', () => step(1))
  region.addEventListener('keydown', event => {
    if (event.key === 'ArrowRight') step(1)
    if (event.key === 'ArrowLeft') step(-1)
  })
  let start
  surface.addEventListener('touchstart', event => {
    start = event.touches.length === 1 ? event.touches[0] : null
  }, {passive: true})
  surface.addEventListener('touchend', event => {
    if (!start) return
    const end = event.changedTouches[0]
    const dx = end.clientX - start.clientX
    const dy = end.clientY - start.clientY
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      event.preventDefault()
      step(dx < 0 ? 1 : -1)
    }
  }, {passive: false})
}
enablePaging(tour, featured, stepTour)
enablePaging(viewer, viewer.querySelector('img'), step => showPhoto(current + step))
