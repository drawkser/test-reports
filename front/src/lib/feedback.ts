import { h, icon } from "./dom";

type ToastKind = "success" | "info" | "error";

/** Shows a short message in the polite live region rendered by AppLayout. */
export function toast(message: string, kind: ToastKind = "success"): void {
	const region = document.getElementById("toasts");
	if (!region) return;
	const iconName = kind === "success" ? "check" : kind === "error" ? "alert" : "info";
	const el = h("div", { class: `toast toast--${kind}` }, icon(iconName, 16), h("span", null, message));
	region.appendChild(el);
	const lifetime = kind === "success" ? 2600 : 5000;
	setTimeout(() => {
		el.classList.add("is-leaving");
		setTimeout(() => el.remove(), 200);
	}, lifetime);
}

async function writeClipboard(text: string): Promise<boolean> {
	try {
		if (navigator.clipboard && window.isSecureContext) {
			await navigator.clipboard.writeText(text);
			return true;
		}
	} catch {
		// Permission denied or unsupported: fall through to the legacy path.
	}
	const previous = document.activeElement as HTMLElement | null;
	// Pinned to the viewport so selecting it can never scroll the page.
	const area = h("textarea", {
		readonly: true,
		"aria-hidden": "true",
		tabindex: "-1",
		style: "position:fixed;top:0;left:0;width:1px;height:1px;padding:0;border:0;opacity:0;",
	});
	area.value = text;
	document.body.appendChild(area);
	try {
		area.focus({ preventScroll: true });
		area.select();
		return document.execCommand("copy");
	} catch {
		return false;
	} finally {
		area.remove();
		previous?.focus({ preventScroll: true });
	}
}

export function selectContents(el: HTMLElement): void {
	const selection = window.getSelection();
	if (!selection) return;
	const range = document.createRange();
	range.selectNodeContents(el);
	selection.removeAllRanges();
	selection.addRange(range);
}

interface CopyButtonOptions {
	/** Visible label; omit for an icon-only button. */
	label?: string;
	/** Accessible name, e.g. "Copy File ID 3f2a…". */
	ariaLabel: string;
	class?: string;
	/** Element whose text is selected when the clipboard is unavailable. */
	fallbackTarget?: () => HTMLElement;
	what?: string;
}

/** A copy button with visible "Copied" feedback and a select-text fallback. */
export function copyButton(text: string, options: CopyButtonOptions): HTMLButtonElement {
	const { label, ariaLabel, fallbackTarget, what = "File ID" } = options;
	const labelEl = label ? h("span", { class: "copy-btn__label" }, label) : null;
	const iconSlot = h("span", { class: "copy-btn__icon" }, icon("copy", 16));
	const button = h(
		"button",
		{ type: "button", class: `copy-btn ${options.class ?? ""}`.trim(), "aria-label": ariaLabel, title: label ? null : ariaLabel },
		iconSlot,
		labelEl,
	);

	let resetTimer: ReturnType<typeof setTimeout> | undefined;
	button.addEventListener("click", async () => {
		const ok = await writeClipboard(text);
		if (!ok) {
			const target = fallbackTarget?.();
			if (target) {
				selectContents(target);
				toast(`Copying isn't available here. The ${what} is selected — press Ctrl+C to copy it.`, "info");
			} else {
				toast(`Copying isn't available in this browser.`, "error");
			}
			return;
		}
		button.classList.add("is-copied");
		iconSlot.replaceChildren(icon("check", 16));
		if (labelEl) labelEl.textContent = "Copied";
		toast(`${what} copied to clipboard`);
		clearTimeout(resetTimer);
		resetTimer = setTimeout(() => {
			button.classList.remove("is-copied");
			iconSlot.replaceChildren(icon("copy", 16));
			if (labelEl) labelEl.textContent = label ?? "";
		}, 2000);
	});
	return button;
}
