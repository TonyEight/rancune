/** Small helpers to build the interface without ever writing HTML from text. */

/**
 * Creates an element.
 * @param {string} name tag, with optional classes: "p.line.big"
 * @param {Record<string, any>} props attributes; onx for events, class, text
 * @param {...any} children
 */
export function h(name, props = {}, ...children) {
  const [tag, ...classes] = name.split(".");
  const el = document.createElement(tag);
  if (classes.length) el.className = classes.join(" ");
  for (const [k, v] of Object.entries(props)) {
    if (v === false || v === null || v === undefined) continue;
    if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (k === "text") el.textContent = v;
    else if (k === "value" || k === "checked") el[k] = v;
    else if (k.startsWith("--")) el.style.setProperty(k, v);
    else el.setAttribute(k, v === true ? "" : v);
  }
  el.append(...children.flat().filter((c) => c !== null && c !== undefined && c !== false));
  return el;
}

/**
 * Finds an element of the page.
 * @param {string} selector
 */
export const $ = (selector) => document.querySelector(selector);

/**
 * Restarts an animation written in the style sheet.
 * @param {HTMLElement} el
 * @param {string} name class that carries it
 */
export function replay(el, name) {
  el.classList.remove(name);
  void el.offsetWidth;
  el.classList.add(name);
}

/**
 * Waits.
 * @param {number} s seconds
 */
export const pause = (s) => new Promise((done) => setTimeout(done, s * 1000));
