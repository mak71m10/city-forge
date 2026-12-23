import { makeCity } from './make.js'
onmessage = ({ data }) => { try { postMessage({ id: data.id, city: makeCity(data.options) }) } catch (e) { postMessage({ id: data.id, error: String(e?.message ?? e) }) } }
