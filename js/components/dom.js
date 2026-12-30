export function h(tag, attrs = {}, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
        if (k.startsWith('on'))
            el.addEventListener(k.slice(2), v);
        else if (k === 'class')
            el.className = v;
        else if (k === 'html')
            el.innerHTML = v; // only ever used with the static icon strings
        else if (v !== false && v != null)
            el.setAttribute(k, v === true ? '' : String(v));
    }
    el.append(...kids.filter((c) => !!c));
    return el;
}
