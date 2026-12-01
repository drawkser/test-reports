type Child = Node | string | number | null | undefined | false;
type Attrs = Record<string, unknown> | null;

/** Tiny hyperscript helper: h("a", { class: "btn", href: "#" }, "Text"). */
export function h<K extends keyof HTMLElementTagNameMap>(
	tag: K,
	attrs?: Attrs,
	...children: Child[]
): HTMLElementTagNameMap[K] {
	const el = document.createElement(tag);
	if (attrs) {
		for (const [key, value] of Object.entries(attrs)) {
			if (value === null || value === undefined || value === false) continue;
			if (key.startsWith("on") && typeof value === "function") {
				el.addEventListener(key.slice(2).toLowerCase(), value as EventListener);
			} else if (key === "class") {
				el.className = String(value);
			} else {
				el.setAttribute(key, value === true ? "" : String(value));
			}
		}
	}
	append(el, children);
	return el;
}

export function append(parent: Node, children: Child[]): void {
	for (const child of children) {
		if (child === null || child === undefined || child === false) continue;
		parent.appendChild(child instanceof Node ? child : document.createTextNode(String(child)));
	}
}

const SVG_NS = "http://www.w3.org/2000/svg";

/** References a symbol from the inline sprite in AppLayout (ids are `i-<name>`). */
export function icon(name: string, size = 16): SVGSVGElement {
	const svg = document.createElementNS(SVG_NS, "svg");
	svg.setAttribute("class", "icon");
	svg.setAttribute("width", String(size));
	svg.setAttribute("height", String(size));
	svg.setAttribute("aria-hidden", "true");
	svg.setAttribute("focusable", "false");
	const use = document.createElementNS(SVG_NS, "use");
	use.setAttribute("href", `#i-${name}`);
	svg.appendChild(use);
	return svg;
}

export function byId<T extends HTMLElement = HTMLElement>(id: string): T {
	const el = document.getElementById(id);
	if (!el) throw new Error(`Missing element #${id}`);
	return el as T;
}

let uid = 0;
export function nextId(prefix: string): string {
	uid += 1;
	return `${prefix}-${uid}`;
}

export function prefersReducedMotion(): boolean {
	return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Scrolls the page so `el` sits just below the sticky top bar.
 * Deliberately avoids Element.scrollIntoView(), which also scrolls every
 * clipped ancestor and can leave the layout shifted in Safari.
 */
export function scrollToElement(el: HTMLElement): void {
	if (!el.isConnected) return;
	const topbar = document.querySelector<HTMLElement>(".topbar");
	const offset = (topbar?.offsetHeight ?? 0) + 16;
	const top = Math.max(0, el.getBoundingClientRect().top + window.scrollY - offset);
	window.scrollTo({ top, behavior: prefersReducedMotion() ? "auto" : "smooth" });
}

/** Focuses without letting the browser scroll; reveals the element itself only when asked. */
export function focusElement(el: HTMLElement | null | undefined, reveal = false): void {
	if (!el) return;
	el.focus({ preventScroll: true });
	if (!reveal) return;
	const rect = el.getBoundingClientRect();
	const topbar = document.querySelector<HTMLElement>(".topbar");
	const top = topbar?.offsetHeight ?? 0;
	if (rect.top < top + 8 || rect.bottom > window.innerHeight - 8) scrollToElement(el);
}
