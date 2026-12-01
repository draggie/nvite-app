import axios from 'axios'

// One id per page load, so the events of one visit can be read as a timeline.
const session = Math.random().toString(36).slice(2, 10)

// Fire and forget: logging must never break or slow down the app.
export const track = (event: string, info = '') => {
    axios.post('/event', { session, event, info }).catch(() => undefined)
}
